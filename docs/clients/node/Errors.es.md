# Errores {#errors}

Toda operación que falla lanza un `GatewayError`. Su `code` es el mismo en todos los transportes y en todos los
clientes del gateway: un programa decide por él, no por el mensaje ni por la base de datos.

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'

try {
	await gateway.execute('Categories.insert()', { name: 'Beverages' })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'unique') {
		// ya existe
	} else throw error
}
```

## GatewayError {#gateway-error}

| Campo | |
| --- | --- |
| `code` | el código: la tabla de abajo (`GatewayErrorCode`) |
| `message` | lo que pasó, en palabras |
| `errorName` | el nombre que el gateway dio al error: `ValidationError`, `ForbiddenError`, `NotFoundError`, `TooManyRowsError`, `NotImplementedError`… |
| `status` | el estado HTTP con el que respondió el gateway (también en WebSocket y MCP) |
| `dbCode` | para un error de la base de datos, su código (`23505` de PostgreSQL, `ER_DUP_ENTRY` de MySQL…) |
| `category` | para un error de la base de datos, de qué tipo es, el mismo en todos los dialectos: `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` (gateway ≥ 9.6) |
| `entity`, `action` | la entidad de la sentencia que falló y lo que hacía: `insert`, `update`, `delete`, `select` |
| `suggestions` | para un nombre de la consulta que no existe, los más cercanos: `[{ name: 'nme', didYouMean: ['name'] }]` |
| `details` | lo que el gateway añade a algunos errores: la versión y el texto de un archivo que cambió, los problemas de un esquema, el `maxRows` de una lectura |
| `transport` | el transporte por el que llegó: `http`, `ws`, `mcp+http`… |
| `operation` | la operación que falló: `execute`, `stream`, `transactionBegin`, `push`… |

## Los códigos {#codes}

| `code` | Estado | Cuándo | Qué hacer |
| --- | --- | --- | --- |
| `invalid` | 400, 415, 422, 428 | la consulta, el modelo o un valor está mal (`SchemaError`, `SintaxisError`, `ValidationError`, `TooManyRowsError`, un `throw { status: 422 }` de un script) | corregir la petición; `suggestions` tiene los nombres más cercanos; no reintentar |
| `unauthorized` | 401 | sin credencial, o una incorrecta o vencida | renovar el token (una función `token` lo hace en la próxima petición) o revisar la clave |
| `forbidden` | 403 | al rol de la credencial le falta el permiso, o la funcionalidad está apagada (`scripts.enabled`, `transactions.enabled`, `mcp.adminWrites`) | otra credencial o rol; no reintentar |
| `not_found` | 404 | un nombre que el esquema no tiene, una transacción que no existe, un `throw { status: 404 }` | no reintentar |
| `unique` | 409 | una clave única de la base de datos | la fila existe: leerla, o actualizar en su lugar |
| `foreign_key` | 409 | una clave foránea: un padre que no existe, o hijos que quedan | escribir primero el padre, o los hijos después |
| `conflict` | 409, 412 | cualquier otro conflicto: una versión del `lambdaORM.yaml` que cambió (412), un comando ya en curso, otra sentencia en la misma transacción | leer de nuevo y repetir |
| `timeout` | 408, 504 | la operación tardó más que el `timeout` de la conexión, o el del gateway | reintentar una lectura; una escritura puede haberse hecho |
| `too_large` | 413 | la petición o la respuesta es más grande de lo que acepta el gateway | pedir una página, o leer [en streaming](Streams.md) |
| `rate_limited` | 429 | demasiadas peticiones, o demasiadas transacciones abiertas | esperar y reintentar |
| `unavailable` | 503 | el esquema no está listo (está arrancando o recargándose) | esperar y reintentar |
| `internal` | 500, 501, cualquier otro | una falla del gateway; 501 (`NotImplementedError`) es una funcionalidad aún no disponible | no reintentar un 501 |
| `truncated` | | MCP: la lista se cortó en `mcp.maxRows` (ver `onTruncated`) | pedir una página, o usar REST |
| `unsupported` | | la operación no está en ese transporte (`stream`, `files` y `schemas` en MCP, `on` fuera de WebSocket, `request` del cliente de administración sobre MCP) | usar otro transporte |
| `transport` | | la conexión falló: rechazada, cerrada, cortada en medio de un stream | volver a conectar y reintentar |

`errorCode(status, dbCode?, category?)` da el código de un estado, como lo hace el cliente.

**Una falla de la base de datos.** Un `409` es `unique` o `foreign_key` por su `category` (o, sin ella, por el código
de la base de datos: `23505`, `ER_DUP_ENTRY`, `1062`, `ORA-00001`, `2627`, `2601`, `11000`…), y si no `conflict`. El
mismo `unique` sea cual sea la base de datos:

```ts
try {
	await gateway.execute('Orders.delete()', { id: 10248 })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'foreign_key') console.log(`${error.entity} ${error.action}: it has details`)
	else throw error
}
```

**Un rol que no puede.** Lo que el rol no lee o no escribe se rechaza antes de llegar a la base de datos, con lo que
falta: `forbidden: "reader" may not write Categories (shop.reader, stage default)`.

## Reintentos {#retries}

El cliente no reintenta por su cuenta: una escritura reintentada a ciegas puede hacerse dos veces. Una regla:

- **Reintentar** `transport`, `unavailable`, `rate_limited` y un `timeout` de una lectura, con una espera que crece.
- **No reintentar** `invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`, `truncated`,
  `unsupported`, ni un 501.
- **Una escritura que dio timeout** puede haberse hecho: reintentarla solo cuando es idempotente (un `update` o `merge`
  por clave, un `upsert`), o comprobar antes.
- En una [transacción interactiva](Transactions.md), un `conflict` de la base de datos (`deadlock`, `serialization` en
  `category`) significa que se reintenta toda la transacción, no la sentencia.

```ts
const RETRY = new Set(['transport', 'unavailable', 'rate_limited'])

export const withRetry = async <T>(work: () => Promise<T>, attempts = 3): Promise<T> => {
	for (let attempt = 1; ; attempt++) {
		try {
			return await work()
		} catch (error) {
			if (!(error instanceof GatewayError) || !RETRY.has(error.code) || attempt >= attempts) throw error
			await new Promise(resolve => setTimeout(resolve, 200 * 2 ** attempt))
		}
	}
}

const rows = await withRetry(() => gateway.execute('Products.filter(p => p.price > 50)'))
```

Los códigos son los de [todos los clientes](../index.md#errors) y de la [suite de conformidad](../index.md#conformance).
