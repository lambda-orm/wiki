# Streams and files {#streams}

## Reading in streaming {#stream}

```rust
pub async fn stream(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<RowStream>
```

`stream` reads a query a batch at a time, as the gateway reads it: the whole result is never in memory, neither in the
gateway nor in the program.

| `RowStream` | |
| --- | --- |
| `next_batch().await -> Result<Option<Vec<Value>>>` | the next batch; `None` at the end |
| `next_batch_as::<T>().await -> Result<Option<Vec<T>>>` | the same, its rows decoded into `T` |
| `close().await` | stops the stream; before its end, the read in the gateway stops too |

```rust
use lambdaorm_gateway::QueryOptions;

let options = QueryOptions { batch_size: Some(500), ..Default::default() };
let mut s = gw.stream("Orders.include(p => p.details)", (), Some(&options)).await?;
while let Some(orders) = s.next_batch_as::<Order>().await? {
    process(orders);
}
```

- `QueryOptions::batch_size` is the rows of each batch, 1 to 10 000 (`None`: the default of the gateway).
- Over REST it is `POST /execute` with `Accept: application/x-ndjson` ([REST](../../data-gateway/Rest.md#streaming));
  over WebSocket, `query.stream` ([WebSocket](../../data-gateway/WebSocket.md#streaming)). On MCP it fails with
  `ErrorCode::Unsupported`.
- Only reads: a write fails with `ErrorCode::Invalid`.
- An error after the first rows (the gateway's, with the same code as `execute`'s) comes from `next_batch`; a stream
  cut before its end is `ErrorCode::Transport`. A batch that doesn't decode into `T` is `ErrorCode::Internal`.
- Dropping the `RowStream` before its end (leaving the loop with `break` or `?`) also stops the read in the gateway.

## Files of the properties {#files}

`gw.files()` is for the properties whose value is the key of a file in a storage (`files.properties` of the gateway,
[Files of properties](../../data-gateway/Configuration.md#files)). The gateway signs short-lived URLs and the bytes go
between the program and the storage, never through the gateway. REST and WebSocket (on MCP, `Unsupported`).

!!! note
    The files are not available yet in the gateway: these methods answer 501 (`ErrorCode::Internal`, status 501).

| Method | Answers |
| --- | --- |
| `files().list()` | `Vec<FileProperty { entity, property, storage, max_bytes, types }>`: the properties that keep files the credential sees |
| `files().upload(entity, property, &FileUploadRequest { name, kind, size })` | `FileUpload { key, url, method, headers, expires_at }`: a signed URL to upload a file (write on the entity; its type and size within what its storage takes) |
| `files().url(entity, property, key)` | `FileUrl { url, expires_at }`: a signed URL to read the file a row keeps |

`FileUploadRequest`: `name` (`Option`, for the extension of its key), `kind` (`Option`, its MIME type) and `size` in
bytes.

```rust
use lambdaorm_gateway::FileUploadRequest;

let up = gw.files().upload("Products", "photo", &FileUploadRequest {
    name: Some("mate.jpg".into()),
    kind: Some("image/jpeg".into()),
    size: bytes.len() as u64,
}).await?;
// a request with up.method and up.headers to up.url, the bytes as its body; then keep up.key with an update
gw.execute("Products.update(p => ({ photo: key })).filter(p => p.id == id)", json!({ "key": up.key, "id": 77 }), None).await?;
let link = gw.files().url("Products", "photo", &up.key).await?;
```

## Notifications and subscriptions {#on}

!!! note
    The subscriptions to the changes of the data and the notifications are not available yet in the gateway: it
    answers 501 ([Changes](../../data-gateway/Changes.md)). The API of the client is already there, over WebSocket.

They need a `ws://` or `wss://` connection; on any other transport they fail with `ErrorCode::Unsupported`.

```rust
pub async fn subscribe(&self, to: SubscribeTarget, listener: impl Fn(Event) + Send + Sync + 'static) -> Result<Subscription>
pub fn on(&self, event: &str, listener: impl Fn(Value) + Send + Sync + 'static) -> Result<Off>
```

- `SubscribeTarget::Entity("Orders".into())` follows the writes of an entity (each write: its action, the keys its view
  sees, the count); `SubscribeTarget::Query { query, data }` the result of a query, and `SubscribeTarget::Name { name,
  data }` that of a named query (its result now in `Subscription::result`, and again when it changes).
- The listener gets `Event { kind, subscription, params }`; `kind` is `events::DATA_CHANGED` (`data.changed`),
  `events::QUERY_CHANGED` (`query.changed`) or `events::SUBSCRIPTION_FAILED` (`subscription.failed`).
- `subscription.unsubscribe().await` ends a subscription.
- `on` listens to a notification of the gateway: `events::QUEUE_COMPLETED` and `events::QUEUE_FAILED` (when an
  `execute_queued` of this connection ends), `events::SCHEMA_STATUS_CHANGED`. It answers an `Off`: `off.off()` stops
  listening.
- The listeners run on the task that reads the socket: they must not block (send the work to a channel).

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
