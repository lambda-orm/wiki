# Errores {#errors}

Toda operación que falla lanza una `GatewayException` (no comprobada, una `RuntimeException`). Su `code()` es el mismo
en todos los transportes y en todos los clientes del Data Gateway ([Errores](../index.md#errors)): decide por él, no
por el mensaje.

```java
try {
	gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
} catch (GatewayException e) {
	if (e.is(ErrorCode.UNIQUE)) {
		System.out.println("it already exists");
	} else {
		System.out.println(e.code() + " " + e.status() + " " + e.name() + ": " + e.getMessage());
	}
}
```

## GatewayException {#exception}

| | |
| --- | --- |
| `code()` | el `ErrorCode`, el mismo en todos los transportes |
| `is(ErrorCode.UNIQUE)` | si tiene ese código |
| `getMessage()` | lo que pasó, como lo dijo el gateway |
| `name()` | el nombre que el gateway dio al error: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… (o null) |
| `status()` | el status HTTP con que lo responde el gateway (también en WebSocket y MCP); 0 cuando no hay |
| `dbCode()` | el código de la base de datos para un error de la base de datos (PostgreSQL `23505`, MySQL `ER_DUP_ENTRY`…), o null |
| `category()` | qué clase de fallo de la base de datos es, igual para todo dialecto: `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` (gateway ≥ 9.6; null cuando no lo es) |
| `entity()`, `action()` | la entidad y lo que hacía la sentencia que falló (`insert`, `update`, `delete`, `select`), o null |
| `suggestions()` | los nombres de la consulta que no existen, con los más cercanos (`Suggestion`: `name`, `didYouMean`) |
| `transport()` | el transporte por el que fue la operación |
| `operation()` | la operación de la API que falló: `execute`, `entities`… |

## Los códigos {#codes}

| `ErrorCode` | `text()` | Cuándo |
| --- | --- | --- |
| `INVALID` | `invalid` | 400, 415 o 422: la consulta, el modelo o un valor está mal (`SchemaError`, `SintaxisError`, `ValidationError`…); una cadena de conexión con una credencial; un archivo de un tipo que su almacenamiento no acepta |
| `UNAUTHORIZED` | `unauthorized` | 401: sin credencial, o una incorrecta |
| `FORBIDDEN` | `forbidden` | 403: a la credencial le falta el permiso (una entidad, una acción, un stage, una vista); una herramienta de management que escribe sin `mcp.adminWrites` |
| `NOT_FOUND` | `not_found` | 404: un nombre que el esquema no tiene, o un `throw { status: 404 }` de un script |
| `UNIQUE` | `unique` | 409: una clave única de la base de datos |
| `FOREIGN_KEY` | `foreign_key` | 409: una clave foránea de la base de datos |
| `CONFLICT` | `conflict` | cualquier otro 409 |
| `TIMEOUT` | `timeout` | 408 o 504, o la operación tardó más que el timeout de la conexión |
| `TOO_LARGE` | `too_large` | 413 |
| `RATE_LIMITED` | `rate_limited` | 429 |
| `UNAVAILABLE` | `unavailable` | 503: el esquema no está listo |
| `INTERNAL` | `internal` | cualquier otro status (también un `501` de lo que todavía no está disponible) |
| `TRUNCATED` | `truncated` | solo MCP: la lista se cortó en `mcp.maxRows` (ver `GatewayOptions.truncatedRows()`) |
| `UNSUPPORTED` | `unsupported` | la operación no existe en ese transporte (`stream` en MCP, `on` y `subscribe` fuera de WebSocket, `schemas` y `files()` en MCP, `AdminClient.request` por MCP) |
| `TRANSPORT` | `transport` | falló la conexión: rechazada, cerrada, un handshake rechazado, un stream cortado, un supplier de token que lanzó |

`code().text()` es el código como lo escriben los demás clientes. `ErrorCode.of(status, dbCode)` y
`ErrorCode.of(status, dbCode, category)` dan el código de un status, como hace el cliente: un 409 es `UNIQUE` o
`FOREIGN_KEY` por su `category` cuando el gateway la da, si no por el código de la base de datos.

## Qué reintentar {#retries}

El cliente no reintenta: no puede saber si una escritura que falló por el camino se hizo. Lo que cada código significa
para un reintento:

| Código | ¿Reintentar? |
| --- | --- |
| `TRANSPORT`, `UNAVAILABLE` | sí, tras una pausa (la conexión, o un esquema que está arrancando); una escritura, solo si puede correr dos veces (un `upsert`, un `merge`, una clave propia) |
| `TIMEOUT` | una lectura, sí; una escritura puede haberse hecho: comprobar antes de repetirla |
| `RATE_LIMITED` | sí, más despacio |
| `CONFLICT` con `category()` `deadlock`, `serialization` o `lock_timeout` | sí: toda la transacción o el script de nuevo |
| `UNIQUE`, `FOREIGN_KEY`, `INVALID`, `NOT_FOUND`, `FORBIDDEN`, `UNAUTHORIZED` | no: tienen que cambiar los datos, la consulta o la credencial |
| `TRUNCATED` | no: pagina la consulta, o toma las filas cortadas con `truncatedRows()` |
| `INTERNAL` | no, hasta saber por qué (el log del gateway, por el id de la traza) |

```java
static <T> T withRetry(Supplier<T> work) {
	for (int attempt = 1; ; attempt++) {
		try {
			return work.get();
		} catch (GatewayException e) {
			boolean again = e.is(ErrorCode.TRANSPORT) || e.is(ErrorCode.UNAVAILABLE) || e.is(ErrorCode.RATE_LIMITED)
				|| "deadlock".equals(e.category()) || "serialization".equals(e.category());
			if (!again || attempt == 3) throw e;
			try { Thread.sleep(200L * attempt); } catch (InterruptedException i) { Thread.currentThread().interrupt(); throw e; }
		}
	}
}

Country[] result = withRetry(() -> gw.executeScript(script, data, null, Country[].class));
```

## De dónde viene un error {#where}

- **Antes del gateway**: una cadena de conexión mal formada o con una credencial (`INVALID`), un gateway que no
  responde (`TRANSPORT`), el timeout de la conexión (`TIMEOUT`).
- **Del gateway**: la consulta contra el esquema (`INVALID`, `NOT_FOUND`, con `suggestions()`), los permisos
  (`FORBIDDEN`), los límites (`TOO_LARGE`, `RATE_LIMITED`, `TRUNCATED`).
- **De la base de datos**, a través del gateway: `UNIQUE`, `FOREIGN_KEY`, `CONFLICT`, con `dbCode()`, `category()`,
  `entity()` y `action()`.
- **De un script**: lo que lanza (`throw { status: 422, message: "…" }`), con ese status y ese mensaje.
- **En un stream**: un error después de las primeras filas viene de `nextBatch` ([Streams](Streams.md#stream)).
- **En management**: 412 `CONFLICT`, 428 `INVALID`, 501 `UNSUPPORTED`, y un job que falló
  ([Administración](Admin.md#errors)).

Los [proveedores JPA](Jpa.md#errors) convierten estos errores en las excepciones de JPA, con la `GatewayException`
como causa.
