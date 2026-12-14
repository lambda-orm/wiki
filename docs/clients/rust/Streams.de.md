# Streams und Dateien {#streams}

## Lesen im Streaming {#stream}

```rust
pub async fn stream(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<RowStream>
```

`stream` liest eine Abfrage Batch für Batch, so wie das Gateway sie liest: Das ganze Ergebnis liegt nie im Speicher,
weder im Gateway noch im Programm.

| `RowStream` | |
| --- | --- |
| `next_batch().await -> Result<Option<Vec<Value>>>` | der nächste Batch; `None` am Ende |
| `next_batch_as::<T>().await -> Result<Option<Vec<T>>>` | dasselbe, seine Zeilen in `T` dekodiert |
| `close().await` | stoppt den Stream; vor seinem Ende stoppt auch das Lesen im Gateway |

```rust
use lambdaorm_gateway::QueryOptions;

let options = QueryOptions { batch_size: Some(500), ..Default::default() };
let mut s = gw.stream("Orders.include(p => p.details)", (), Some(&options)).await?;
while let Some(orders) = s.next_batch_as::<Order>().await? {
    process(orders);
}
```

- `QueryOptions::batch_size` sind die Zeilen jedes Batches, 1 bis 10 000 (`None`: der Standard des Gateways).
- Über REST ist es `POST /execute` mit `Accept: application/x-ndjson` ([REST](../../data-gateway/Rest.md#streaming));
  über WebSocket `query.stream` ([WebSocket](../../data-gateway/WebSocket.md#streaming)). Über MCP schlägt es mit
  `ErrorCode::Unsupported` fehl.
- Nur Lesen: Ein Schreiben schlägt mit `ErrorCode::Invalid` fehl.
- Ein Fehler nach den ersten Zeilen (der des Gateways, mit demselben Code wie bei `execute`) kommt von `next_batch`; ein
  vor dem Ende abgebrochener Stream ist `ErrorCode::Transport`. Ein Batch, der sich nicht in `T` dekodieren lässt, ist
  `ErrorCode::Internal`.
- Das `RowStream` vor seinem Ende fallen zu lassen (die Schleife mit `break` oder `?` verlassen) stoppt das Lesen im
  Gateway ebenfalls.

## Dateien der Eigenschaften {#files}

`gw.files()` ist für die Eigenschaften, deren Wert der Schlüssel einer Datei in einem Speicher ist (`files.properties`
des Gateways, [Dateien von Eigenschaften](../../data-gateway/Configuration.md#files)). Das Gateway signiert kurzlebige
URLs, und die Bytes gehen zwischen Programm und Speicher, nie über das Gateway. REST und WebSocket (über MCP
`Unsupported`).

!!! note
    Die Dateien sind im Gateway noch nicht verfügbar: Diese Methoden antworten mit 501 (`ErrorCode::Internal`,
    Status 501).

| Methode | Liefert |
| --- | --- |
| `files().list()` | `Vec<FileProperty { entity, property, storage, max_bytes, types }>`: die Eigenschaften mit Dateien, die die Anmeldedaten sehen |
| `files().upload(entity, property, &FileUploadRequest { name, kind, size })` | `FileUpload { key, url, method, headers, expires_at }`: eine signierte URL zum Hochladen einer Datei (Schreibrecht auf der Entität; Typ und Größe innerhalb dessen, was ihr Speicher annimmt) |
| `files().url(entity, property, key)` | `FileUrl { url, expires_at }`: eine signierte URL zum Lesen der Datei, die eine Zeile hält |

`FileUploadRequest`: `name` (`Option`, für die Endung seines Schlüssels), `kind` (`Option`, sein MIME-Typ) und `size`
in Bytes.

```rust
use lambdaorm_gateway::FileUploadRequest;

let up = gw.files().upload("Products", "photo", &FileUploadRequest {
    name: Some("mate.jpg".into()),
    kind: Some("image/jpeg".into()),
    size: bytes.len() as u64,
}).await?;
// eine Anfrage mit up.method und up.headers an up.url, die Bytes als Body; dann up.key mit einem Update speichern
gw.execute("Products.update(p => ({ photo: key })).filter(p => p.id == id)", json!({ "key": up.key, "id": 77 }), None).await?;
let link = gw.files().url("Products", "photo", &up.key).await?;
```

## Benachrichtigungen und Abonnements {#on}

!!! note
    Die Abonnements auf Datenänderungen und die Benachrichtigungen sind im Gateway noch nicht verfügbar: Es antwortet
    mit 501 ([Änderungen](../../data-gateway/Changes.md)). Die API des Clients ist schon da, über WebSocket.

Sie brauchen eine `ws://`- oder `wss://`-Verbindung; auf jedem anderen Transport schlagen sie mit
`ErrorCode::Unsupported` fehl.

```rust
pub async fn subscribe(&self, to: SubscribeTarget, listener: impl Fn(Event) + Send + Sync + 'static) -> Result<Subscription>
pub fn on(&self, event: &str, listener: impl Fn(Value) + Send + Sync + 'static) -> Result<Off>
```

- `SubscribeTarget::Entity("Orders".into())` folgt den Schreibvorgängen einer Entität (je Schreiben: die Aktion, die
  Schlüssel, die ihre View sieht, die Anzahl); `SubscribeTarget::Query { query, data }` dem Ergebnis einer Abfrage und
  `SubscribeTarget::Name { name, data }` dem einer benannten Abfrage (ihr jetziges Ergebnis in `Subscription::result`,
  und erneut, wenn es sich ändert).
- Der Listener bekommt `Event { kind, subscription, params }`; `kind` ist `events::DATA_CHANGED` (`data.changed`),
  `events::QUERY_CHANGED` (`query.changed`) oder `events::SUBSCRIPTION_FAILED` (`subscription.failed`).
- `subscription.unsubscribe().await` beendet ein Abonnement.
- `on` hört auf eine Benachrichtigung des Gateways: `events::QUEUE_COMPLETED` und `events::QUEUE_FAILED` (wenn ein
  `execute_queued` dieser Verbindung endet), `events::SCHEMA_STATUS_CHANGED`. Es liefert ein `Off`: `off.off()` beendet
  das Zuhören.
- Die Listener laufen auf dem Task, der den Socket liest: Sie dürfen nicht blockieren (Arbeit an einen Channel
  übergeben).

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
