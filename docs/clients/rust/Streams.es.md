# Streams y archivos {#streams}

## Lectura en streaming {#stream}

```rust
pub async fn stream(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<RowStream>
```

`stream` lee una consulta un lote a la vez, a medida que el gateway la lee: el resultado entero nunca está en memoria,
ni en el gateway ni en el programa.

| `RowStream` | |
| --- | --- |
| `next_batch().await -> Result<Option<Vec<Value>>>` | el lote siguiente; `None` al final |
| `next_batch_as::<T>().await -> Result<Option<Vec<T>>>` | lo mismo, sus filas decodificadas en `T` |
| `close().await` | detiene el stream; antes de su final, también se detiene la lectura en el gateway |

```rust
use lambdaorm_gateway::QueryOptions;

let options = QueryOptions { batch_size: Some(500), ..Default::default() };
let mut s = gw.stream("Orders.include(p => p.details)", (), Some(&options)).await?;
while let Some(orders) = s.next_batch_as::<Order>().await? {
    process(orders);
}
```

- `QueryOptions::batch_size` son las filas de cada lote, de 1 a 10 000 (`None`: el predeterminado del gateway).
- Por REST es `POST /execute` con `Accept: application/x-ndjson` ([REST](../../data-gateway/Rest.md#streaming)); por
  WebSocket, `query.stream` ([WebSocket](../../data-gateway/WebSocket.md#streaming)). En MCP falla con
  `ErrorCode::Unsupported`.
- Solo lecturas: una escritura falla con `ErrorCode::Invalid`.
- Un error después de las primeras filas (el del gateway, con el mismo código que el de `execute`) viene de
  `next_batch`; un stream cortado antes de su final es `ErrorCode::Transport`. Un lote que no se decodifica en `T` es
  `ErrorCode::Internal`.
- Soltar el `RowStream` antes de su final (salir del bucle con `break` o `?`) también detiene la lectura en el gateway.

## Archivos de las propiedades {#files}

`gw.files()` es para las propiedades cuyo valor es la clave de un archivo en un almacenamiento (`files.properties` del
gateway, [Archivos de propiedades](../../data-gateway/Configuration.md#files)). El gateway firma URLs de vida corta y
los bytes van entre el programa y el almacenamiento, nunca por el gateway. REST y WebSocket (en MCP, `Unsupported`).

!!! note
    Los archivos todavía no están disponibles en el gateway: estos métodos responden 501 (`ErrorCode::Internal`,
    status 501).

| Método | Responde |
| --- | --- |
| `files().list()` | `Vec<FileProperty { entity, property, storage, max_bytes, types }>`: las propiedades que guardan archivos que ve la credencial |
| `files().upload(entity, property, &FileUploadRequest { name, kind, size })` | `FileUpload { key, url, method, headers, expires_at }`: una URL firmada para subir un archivo (escritura sobre la entidad; su tipo y tamaño dentro de lo que acepta su almacenamiento) |
| `files().url(entity, property, key)` | `FileUrl { url, expires_at }`: una URL firmada para leer el archivo que guarda una fila |

`FileUploadRequest`: `name` (`Option`, para la extensión de su clave), `kind` (`Option`, su tipo MIME) y `size` en
bytes.

```rust
use lambdaorm_gateway::FileUploadRequest;

let up = gw.files().upload("Products", "photo", &FileUploadRequest {
    name: Some("mate.jpg".into()),
    kind: Some("image/jpeg".into()),
    size: bytes.len() as u64,
}).await?;
// una petición con up.method y up.headers a up.url, con los bytes como cuerpo; luego guardar up.key con un update
gw.execute("Products.update(p => ({ photo: key })).filter(p => p.id == id)", json!({ "key": up.key, "id": 77 }), None).await?;
let link = gw.files().url("Products", "photo", &up.key).await?;
```

## Notificaciones y suscripciones {#on}

!!! note
    Las suscripciones a los cambios de los datos y las notificaciones todavía no están disponibles en el gateway:
    responde 501 ([Cambios](../../data-gateway/Changes.md)). La API del cliente ya está, por WebSocket.

Necesitan una conexión `ws://` o `wss://`; en cualquier otro transporte fallan con `ErrorCode::Unsupported`.

```rust
pub async fn subscribe(&self, to: SubscribeTarget, listener: impl Fn(Event) + Send + Sync + 'static) -> Result<Subscription>
pub fn on(&self, event: &str, listener: impl Fn(Value) + Send + Sync + 'static) -> Result<Off>
```

- `SubscribeTarget::Entity("Orders".into())` sigue las escrituras de una entidad (cada escritura: su acción, las claves
  que ve su vista, la cantidad); `SubscribeTarget::Query { query, data }` el resultado de una consulta, y
  `SubscribeTarget::Name { name, data }` el de una consulta con nombre (su resultado ahora en `Subscription::result`, y
  de nuevo cuando cambia).
- El listener recibe `Event { kind, subscription, params }`; `kind` es `events::DATA_CHANGED` (`data.changed`),
  `events::QUERY_CHANGED` (`query.changed`) o `events::SUBSCRIPTION_FAILED` (`subscription.failed`).
- `subscription.unsubscribe().await` termina una suscripción.
- `on` escucha una notificación del gateway: `events::QUEUE_COMPLETED` y `events::QUEUE_FAILED` (cuando termina un
  `execute_queued` de esta conexión), `events::SCHEMA_STATUS_CHANGED`. Responde un `Off`: `off.off()` deja de
  escuchar.
- Los listeners se ejecutan en la tarea que lee el socket: no deben bloquear (pase el trabajo a un canal).

```rust
use lambdaorm_gateway::{events, SubscribeTarget};

let gw = Client::connect("ws://localhost:8083/northwind", Options::new().api_key(key)).await?;
let (tx, mut rx) = tokio::sync::mpsc::unbounded_channel();
let subscription = gw.subscribe(SubscribeTarget::Entity("Orders".into()), move |e| {
    let _ = tx.send(e);
}).await?;
let off = gw.on(events::SCHEMA_STATUS_CHANGED, |params| println!("{params}"))?;
// …
subscription.unsubscribe().await?;
off.off();
```
