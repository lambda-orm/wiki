# Streams and files {#streams}

## Rows in streaming {#stream}

`execute` brings the whole result at once. For a large read, `stream(query, data, options)` gives a `RowStream`: its
rows a batch at a time as the gateway reads them, never the whole result in memory on either side
([Reading in streaming](../index.md#stream)).

| | |
| --- | --- |
| `gw.stream(query, data, options)` → `RowStream` | starts the read; `QueryOptions.batchSize(n)` rows each batch (1 to 10 000; the gateway's default when not given) |
| `stream.nextBatch()` → `ArrayNode` | waits for the next batch; `null` at the end |
| `stream.nextBatch(Order.class)` → `List<Order>` | the next batch decoded into a class; `null` at the end |
| `stream.close()` | stops it: before its end, the read in the gateway stops too |

`gw.forEachRow(query, data, options, row -> …)` (0.11.0) runs a query and gives its rows one at a time, without the whole
result in memory as JSON. The answer is complete before the first row, so an error comes before any of them; it is also of
a transaction.

`gw.readRows(query, data, options, row -> …)` (0.12.0) does the same, but gives each row while the others arrive: the fastest for a large
result. An error of the query still comes before any row; one of the connection may come after some of them. Of a transaction:
`tx.readRows(query, data, row -> …)`.

```java
try (RowStream s = gw.stream("Orders.include(p => p.details)", null, new QueryOptions().batchSize(500))) {
	for (List<Order> batch; (batch = s.nextBatch(Order.class)) != null; ) {
		process(batch);
	}
}
```

As JSON:

```java
try (RowStream s = gw.stream("Products.filter(p => p.price > min)", Map.of("min", 10), null)) {
	for (ArrayNode batch = s.nextBatch(); batch != null; batch = s.nextBatch()) {
		batch.forEach(row -> System.out.println(row.get("name").asText()));
	}
}
```

- **Transports**: REST (`POST /execute` with `Accept: application/x-ndjson`, a line per batch) and WebSocket
  (`query.stream`, the batches as `query.rows`). On MCP it is `UNSUPPORTED`.
- **Only reads**: a write is `INVALID` (`StreamNotSupportedError`).
- **Errors**: one before the first rows comes from `stream`; one after them (with the same code as `execute`'s)
  comes from `nextBatch`. A stream cut before its end is `TRANSPORT`.
- **Stopping**: leaving the loop and closing the stream (try-with-resources) stops the read in the gateway: over REST
  the body is closed, over WebSocket the client sends `query.cancel`.

## Files of properties {#files}

A property can keep a file in a storage (`files.properties` of the gateway): the gateway signs short-lived URLs and
the bytes go between the caller and the storage ([Files](../../data-gateway/Rest.md#files)). REST and WebSocket.

| `gw.files()` | |
| --- | --- |
| `.list()` → `List<FileProperty>` | the properties that keep files the credential sees: `entity`, `property`, `storage`, `maxBytes`, `types` |
| `.upload(entity, property, new FileUploadRequest(name, type, size))` → `FileUpload` | a URL signed to upload a file (write on the entity; its type and size within what the storage takes): `key`, `url`, `method`, `headers`, `expiresAt` |
| `.url(entity, property, key)` → `FileUrl` | a URL signed to read the file of a row: `url`, `expiresAt` |

```java
FileUpload up = gw.files().upload("Products", "photo", new FileUploadRequest("mate.png", "image/png", bytes.length));
HttpRequest.Builder put = HttpRequest.newBuilder(URI.create(up.url())).method(up.method(), BodyPublishers.ofByteArray(bytes));
up.headers().forEach(put::header);
http.send(put.build(), BodyHandlers.discarding());
gw.execute("Products.update(p => ({ photo: key })).filter(p => p.id == id)", Map.of("key", up.key(), "id", 1), null);
FileUrl read = gw.files().url("Products", "photo", up.key());
```

A file of a type its storage doesn't take is `INVALID` (status 415).

## Notifications and subscriptions {#notifications}

!!! note "Not available yet"
    The gateway answers `501` to queued executions (`executeQueued`), so `QUEUE_COMPLETED` and `QUEUE_FAILED` don't
    arrive yet. The subscriptions ([Data changes](../../data-gateway/Changes.md)) and `SCHEMA_STATUS_CHANGED` work.

Over a WebSocket (`ws://`, `wss://`) the gateway can send notifications; on the other transports `on` and `subscribe`
are `UNSUPPORTED`. The listeners run on the thread that reads the socket: they must not block (hand the work to an
executor).

| | |
| --- | --- |
| `gw.on(event, listener)` → `AutoCloseable` | listens to a notification: `GatewayClient.QUEUE_COMPLETED`, `QUEUE_FAILED` (an `executeQueued` of this connection ended), `SCHEMA_STATUS_CHANGED`; `close()` stops listening |
| `gw.subscribe(SubscribeTarget.entity("Orders"), listener)` → `Subscription` | the writes of an entity: each write, its action, the keys its view sees, the count |
| `gw.subscribe(SubscribeTarget.query(query, data), listener)` | the result of a query, now and again when it changes |
| `gw.subscribe(SubscribeTarget.named(name, data), listener)` | the same with a named query |
| `subscription.id()`, `.result()`, `.unsubscribe()`, `.close()` | its id, the result now (of a query), the end |

The listener of `subscribe` gets the `GatewayEvent`s of that subscription only (`type`: `data.changed`,
`query.changed`, `subscription.failed`; `subscription`; `params`).

```java
try (Subscription s = gw.subscribe(SubscribeTarget.entity("Orders"),
		e -> executor.submit(() -> refresh(e.params())))) {
	// … while the application runs
}
```
