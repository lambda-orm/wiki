# Errores {#errors}

Cada operación que falla devuelve un `lambdaorm_gateway::Error` (`lambdaorm_gateway::Result<T>` es
`Result<T, Error>`). Su `code` es el mismo en todos los transportes y en todos los clientes del Data Gateway: decida
según él, no según el mensaje.

```rust
use lambdaorm_gateway::ErrorCode;

match gw.execute("Categories.insert()", json!({ "name": "Beverages" }), None).await {
    Err(e) if e.is(ErrorCode::Unique) => println!("ya existe"),
    Err(e) => println!("{} {:?} {} {:?} {:?}", e.code, e.name, e.status, e.db_code, e.suggestions),
    Ok(inserted) => println!("{inserted}"),
}
```

`Error` implementa `std::error::Error` y `Display` (`<code> (<name>): <message>`), así que `?` lo lleva a un
`Box<dyn std::error::Error>`. Es `Clone` y `Debug`.

## Los códigos {#codes}

| `ErrorCode` | `as_str()` | Cuándo |
| --- | --- | --- |
| `Invalid` | `invalid` | 400, 415 o 422: la consulta, el modelo o un valor está mal (`SchemaError`, `SintaxisError`, `ValidationError`…); datos que no son JSON; un stream de una escritura; una transacción ya terminada; una cadena de conexión no válida |
| `Unauthorized` | `unauthorized` | 401: sin credencial, o una incorrecta o expirada |
| `Forbidden` | `forbidden` | 403: a la credencial le falta el permiso (el rol, la acción, `mcp.adminWrites`) |
| `NotFound` | `not_found` | 404: un nombre que el esquema no tiene, una transacción que no existe, o el `throw { status: 404 }` de un script |
| `Unique` | `unique` | 409: la base de datos rechazó una clave única repetida |
| `ForeignKey` | `foreign_key` | 409: la base de datos rechazó una clave foránea |
| `Conflict` | `conflict` | cualquier otro 409 |
| `Timeout` | `timeout` | 408 o 504, o se agotó el timeout de la conexión (`.timeout`, `?timeout=`) |
| `TooLarge` | `too_large` | 413 |
| `RateLimited` | `rate_limited` | 429: demasiadas peticiones, o demasiadas transacciones abiertas |
| `Unavailable` | `unavailable` | 503: el esquema no está listo (se está cargando, o falló al cargar) |
| `Internal` | `internal` | cualquier otro status (un 500); un resultado que no se decodifica en `T` |
| `Truncated` | `truncated` | MCP: la lista se cortó en `mcp.maxRows` ([`.truncated_rows()`](Connection.md#options)) |
| `Unsupported` | `unsupported` | la operación no está en ese transporte (`stream` y `files()` en MCP, `subscribe` y `on` fuera de WebSocket, `general().schemas()` en MCP); en `admin`, `send` por MCP o una ruta de management que responde 501; cualquier 501, de lo que el gateway todavía no tiene |
| `Transport` | `transport` | falló la conexión: rechazada, cerrada, un handshake rechazado, un stream cortado |

`ErrorCode::of(status, db_code)` da el código de un status (y, para un 409, del código de la base de datos), tal como lo
decide el cliente. `ErrorCode` es `Serialize`/`Deserialize` en snake case, como `as_str()`.

## Los campos {#fields}

| Campo | |
| --- | --- |
| `code` | el código de la tabla |
| `name` | `Option<String>`: el nombre que el gateway le dio al error: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `status` | `u16`: el status HTTP con el que lo responde el gateway (también por WebSocket y MCP); 0 si no hay |
| `message` | lo que pasó, para una persona |
| `db_code` | `Option<String>`: el código de la base de datos, para un error de la base de datos (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `category` | `Option<String>`: qué tipo de fallo de la base de datos es, el mismo para todos los dialectos (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `entity`, `action` | `Option<String>`: la entidad y lo que hacía la sentencia que falló (`insert`, `update`, `delete`, `select`) |
| `suggestions` | `Vec<Suggestion { name, did_you_mean }>`: para un nombre de la consulta que no existe, los más parecidos |
| `transport`, `operation` | `Option`: dónde pasó (`Transport::Http`, `Transport::WebSocket`…) y la operación (`execute`, `plan`…) |

```rust
if let Err(e) = gw.execute("Products.filter(p => p.nme == 'Chai')", (), None).await {
    for s in &e.suggestions {
        println!("{}? quizás {:?}", s.name, s.did_you_mean);
    }
}
```

## Límites de tiempo {#timeouts}

Cada operación está limitada por el timeout de la conexión (`Options::timeout`, 30 s por defecto, o `?timeout=<ms>`):
pasado, `ErrorCode::Timeout`. Una petición que cortó el propio gateway responde 408 o 504: el mismo código. Para un
límite más corto en una llamada, envuélvala en `tokio::time::timeout`; soltar el future abandona la petición del lado del
cliente.

## Reintentos {#retries}

El cliente no reintenta: una operación se envía una vez, y una escritura puede haberse hecho aunque se perdiera su
respuesta. Lo que vale la pena reintentar, y solo si la operación se puede repetir sin riesgo (una lectura, o una
escritura idempotente):

| | |
| --- | --- |
| `Unavailable` | el esquema se está cargando: espere y reintente |
| `RateLimited` | espere más cada vez |
| `Timeout`, `Transport` | reintente una lectura; para una escritura, compruebe antes si se hizo |
| `category` `deadlock`, `serialization`, `lock_timeout` | la base de datos abandonó la transacción: reintente toda ella (el script, o el trabajo de `transaction`) |

Nunca reintente `Invalid`, `Unauthorized`, `Forbidden`, `NotFound`, `Unique`, `ForeignKey`, `Conflict`: la misma
petición recibe la misma respuesta.

```rust
use std::time::Duration;
use lambdaorm_gateway::{Error, ErrorCode};

async fn with_retry<T, F, Fut>(mut call: F) -> Result<T, Error>
where
    F: FnMut() -> Fut,
    Fut: std::future::Future<Output = Result<T, Error>>,
{
    let mut attempt = 1u32;
    loop {
        match call().await {
            Err(e) if attempt < 4
                && (matches!(e.code, ErrorCode::Unavailable | ErrorCode::RateLimited)
                    || matches!(e.category.as_deref(), Some("deadlock" | "serialization"))) =>
            {
                tokio::time::sleep(Duration::from_millis(200 * u64::from(attempt * attempt))).await;
                attempt += 1;
            }
            other => return other,
        }
    }
}

let products = with_retry(|| gw.execute("Products.page(1, 10)", (), None)).await?;
```

## MCP {#mcp}

En MCP un error llega como el resultado de una herramienta marcado `isError`, con su nombre, status y código en su
`structuredContent`: el cliente lo lee en el mismo `Error`. Un error JSON-RPC del servidor es `Unauthorized` cuando no
está autenticado e `Invalid` en otro caso (una herramienta desconocida, argumentos inválidos).

Los códigos de todos los clientes, y los status de cada transporte: [Clientes](../index.md#errors).
