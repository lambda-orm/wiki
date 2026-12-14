# Errores {#errors}

Toda operación que falla lanza un `GatewayError`, en cualquier transporte. Decide por su `code`, un `ErrorCode`: es el
mismo en REST, WebSocket y MCP, y en todos los clientes del Data Gateway ([los códigos](../index.md#errors)). Una
cadena de conexión mal escrita lanza `ValueError` en su lugar.

```python
from lambdaorm_gateway import ErrorCode, GatewayError

try:
    gw.execute("Categories.insert()", {"name": "Beverages"})
except GatewayError as error:
    if error.code is ErrorCode.UNIQUE:
        print(f"already exists ({error.category} on {error.entity}, database code {error.db_code})")
    elif error.code is ErrorCode.FORBIDDEN:
        print("not allowed:", error.message)
    else:
        print(error)   # "invalid (SchemaError): …": the code, the name and the message
```

## GatewayError {#exception}

| Atributo | |
| --- | --- |
| `code` | el `ErrorCode`, el mismo en todo transporte; su `value` es el código como texto (`"not_found"`) |
| `message` | lo que dijo el gateway |
| `name` | el nombre que el gateway le dio al error: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `status` | el status HTTP que respondió el gateway (también en WebSocket y MCP); 0 cuando no hay |
| `db_code` | el código de la base de datos para un error de la base de datos (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `category` | qué tipo de falla de la base de datos es, la misma para todo dialecto (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `entity`, `action` | la entidad y la acción (`insert`, `update`, `delete`, `select`) de la sentencia que falló |
| `suggestions` | para nombres de la consulta que no existen: `Suggestion(name, did_you_mean)`, con los más cercanos del schema |
| `details` | lo que el gateway agrega a algunos errores (el puerto de management, una herramienta de MCP), tal como lo envió |
| `transport` | el transporte por el que fue la operación (`http`, `ws`, `mcp+http`…) |
| `operation` | la operación de la API que falló: `execute`, `entities`, … |

`is_code(error, code)` dice si cualquier excepción es un `GatewayError` con ese código; `code_of(status, db_code)` es
la regla de un status a un código.

## Los códigos {#codes}

| `ErrorCode` | `value` | Cuándo |
| --- | --- | --- |
| `INVALID` | `invalid` | 400, 415, 422 o 428: la consulta, el modelo o un valor está mal (`SchemaError`, `SintaxisError`, `ValidationError`…); un stream de una escritura; una sentencia en una transacción que terminó |
| `UNAUTHORIZED` | `unauthorized` | 401: sin credencial, o una incorrecta |
| `FORBIDDEN` | `forbidden` | 403: a la credencial le falta el permiso; transacciones interactivas deshabilitadas; una herramienta de management que escribe sin `mcp.adminWrites` |
| `NOT_FOUND` | `not_found` | 404: un nombre que el schema no tiene, una transacción que no existe, o un `throw { status: 404 }` de un script |
| `UNIQUE` | `unique` | 409: una clave única |
| `FOREIGN_KEY` | `foreign_key` | 409: una clave foránea |
| `CONFLICT` | `conflict` | cualquier otro 409, y el 412 de management: una transacción ocupada, un comando mientras corre otro, un `lambdaORM.yaml` escrito mientras tanto |
| `TIMEOUT` | `timeout` | 408 o 504, o la operación tardó más que el `timeout` de la conexión |
| `TOO_LARGE` | `too_large` | 413 |
| `RATE_LIMITED` | `rate_limited` | 429: demasiadas peticiones, o demasiadas transacciones abiertas |
| `UNAVAILABLE` | `unavailable` | 503: el schema no está listo (está cargando, o falló) |
| `INTERNAL` | `internal` | cualquier otro status (500, 501 de lo que [todavía no está disponible](Streams.md#not-yet)) |
| `TRUNCATED` | `truncated` | MCP: la lista se cortó en `mcp.maxRows` (ver [`truncated_rows`](Connection.md#options)) |
| `UNSUPPORTED` | `unsupported` | la operación no está en ese transporte (un stream en MCP, `on` y `subscribe` fuera de WebSocket, `general.schemas()` y `files` en MCP, `do` de un cliente de administración sobre MCP), o una ruta de management que el gateway todavía no tiene (501) |
| `TRANSPORT` | `transport` | falló la conexión: rechazada, cerrada, un handshake rechazado, un stream cortado antes de su fin |

`UNIQUE` y `FOREIGN_KEY` salen de la `category` que da el gateway; sin ella, de los códigos de las bases de datos. El
mensaje de `UNSUPPORTED` dice dónde está la operación (`use a ws(s):// connection`).

## Timeout {#timeout}

Cuando se agota el `timeout` de la conexión (30 s por defecto), el cliente lanza el código `TIMEOUT`
(`"execute took longer than 30s"`). El cliente es síncrono: para dejar de esperar antes, da un `timeout=` menor a
`connect`, o corre la llamada en un hilo y déjala.

## Un nombre que no existe {#suggestions}

Una consulta con una entidad o una propiedad que el schema no tiene falla con `INVALID` o `NOT_FOUND`, y `suggestions`
da los nombres más cercanos:

```python
except GatewayError as error:
    for s in error.suggestions:
        print(f"{s.name}? did you mean {', '.join(s.did_you_mean)}")
```

## Reintentos {#retries}

El cliente no reintenta: un reintento es una decisión del programa, porque una escritura que falló puede haberse
hecho.

| Código | ¿Reintentar? |
| --- | --- |
| `UNAVAILABLE`, `RATE_LIMITED`, `TRANSPORT` | sí, con una espera que crece: el gateway o la red volverán |
| `TIMEOUT` | una lectura, sí; una escritura, solo si es idempotente (un `upsert`, un `merge`), o después de leer si se hizo |
| `CONFLICT` con `category` `deadlock`, `serialization` o `lock_timeout` | sí, la transacción o el script entero otra vez |
| `INVALID`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `UNIQUE`, `FOREIGN_KEY`, `TOO_LARGE`, `TRUNCATED`, `UNSUPPORTED` | no: la misma petición vuelve a fallar |

```python
import time

RETRY = {ErrorCode.UNAVAILABLE, ErrorCode.RATE_LIMITED, ErrorCode.TRANSPORT}

def with_retry(call, attempts=4):
    for i in range(1, attempts + 1):
        try:
            return call()
        except GatewayError as error:
            if i == attempts or error.code not in RETRY:
                raise
            time.sleep(0.2 * 2 ** i)

products = with_retry(lambda: gw.execute("Products.sort(p => p.name)"))
```

Con [tenacity](https://tenacity.readthedocs.io) la misma regla es un `retry_if_exception` sobre el `code`.

## Errores del cliente de administración {#admin}

`AdminClient` lanza el mismo `GatewayError`. `command` convierte un job que falló en uno, con el status y el mensaje
del job, el nombre del comando como `operation` y el job en `details`. Un `write_schema` de un archivo que cambió es
`CONFLICT` (412), con la versión y el texto que hay ahora en `details`; una vista previa vencida es `CONFLICT` (409):
pídela de nuevo.

```python
from lambdaorm_gateway import ErrorCode, GatewayError

try:
    admin.write_schema("lab", text, version)
except GatewayError as error:
    if error.code is ErrorCode.CONFLICT and error.details:
        current = error.details   # the version and the text there are now
```
