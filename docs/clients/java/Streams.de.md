# Streams und Dateien {#streams}

## Zeilen im Streaming {#stream}

`execute` bringt das ganze Ergebnis auf einmal. Für ein großes Lesen gibt `stream(query, data, options)` einen
`RowStream`: seine Zeilen Batch für Batch, so wie das Gateway sie liest, nie das ganze Ergebnis im Speicher einer der
beiden Seiten ([Lesen im Streaming](../index.md#stream)).

| | |
| --- | --- |
| `gw.stream(query, data, options)` → `RowStream` | startet das Lesen; `QueryOptions.batchSize(n)` Zeilen pro Batch (1 bis 10 000; ohne Angabe der Standard des Gateways) |
| `stream.nextBatch()` → `ArrayNode` | wartet auf den nächsten Batch; `null` am Ende |
| `stream.nextBatch(Order.class)` → `List<Order>` | der nächste Batch in eine Klasse dekodiert; `null` am Ende |
| `stream.close()` | hält ihn an: vor seinem Ende hält auch das Lesen im Gateway an |

`gw.forEachRow(query, data, options, row -> …)` (0.11.0) führt eine Abfrage aus und gibt ihre Zeilen einzeln, ohne das
ganze Ergebnis als JSON im Speicher. Die Antwort ist vor der ersten Zeile vollständig, ein Fehler kommt also vor jeder
Zeile; auch eine Transaktion hat es.

`gw.readRows(query, data, options, row -> …)` (0.12.0) tut dasselbe, gibt aber jede Zeile, während die anderen ankommen: am schnellsten für ein
großes Ergebnis. Ein Fehler der Abfrage kommt weiterhin vor jeder Zeile; einer der Verbindung kann nach einigen kommen. In einer Transaktion:
`tx.readRows(query, data, row -> …)`.

```java
try (RowStream s = gw.stream("Orders.include(p => p.details)", null, new QueryOptions().batchSize(500))) {
	for (List<Order> batch; (batch = s.nextBatch(Order.class)) != null; ) {
		process(batch);
	}
}
```

Als JSON:

```java
try (RowStream s = gw.stream("Products.filter(p => p.price > min)", Map.of("min", 10), null)) {
	for (ArrayNode batch = s.nextBatch(); batch != null; batch = s.nextBatch()) {
		batch.forEach(row -> System.out.println(row.get("name").asText()));
	}
}
```

- **Transporte**: REST (`POST /execute` mit `Accept: application/x-ndjson`, eine Zeile pro Batch) und WebSocket
  (`query.stream`, die Batches als `query.rows`). Auf MCP ist es `UNSUPPORTED`.
- **Nur Lesen**: ein Schreiben ist `INVALID` (`StreamNotSupportedError`).
- **Fehler**: einer vor den ersten Zeilen kommt aus `stream`; einer danach (mit demselben Code wie bei `execute`)
  kommt aus `nextBatch`. Ein vor seinem Ende abgebrochener Stream ist `TRANSPORT`.
- **Anhalten**: die Schleife verlassen und den Stream schließen (try-with-resources) hält das Lesen im Gateway an:
  über REST wird der Body geschlossen, über WebSocket sendet der Client `query.cancel`.

## Dateien von Eigenschaften {#files}

Eine Eigenschaft kann eine Datei in einem Speicher halten (`files.properties` des Gateways): das Gateway signiert
kurzlebige URLs, und die Bytes gehen zwischen Aufrufer und Speicher ([Dateien](../../data-gateway/Rest.md#files)).
REST und WebSocket.

| `gw.files()` | |
| --- | --- |
| `.list()` → `List<FileProperty>` | die Eigenschaften mit Dateien, die die Anmeldedaten sehen: `entity`, `property`, `storage`, `maxBytes`, `types` |
| `.upload(entity, property, new FileUploadRequest(name, type, size))` → `FileUpload` | eine signierte URL zum Hochladen einer Datei (Schreibrecht auf die Entität; Typ und Größe innerhalb dessen, was der Speicher annimmt): `key`, `url`, `method`, `headers`, `expiresAt` |
| `.url(entity, property, key)` → `FileUrl` | eine signierte URL zum Lesen der Datei einer Zeile: `url`, `expiresAt` |

```java
FileUpload up = gw.files().upload("Products", "photo", new FileUploadRequest("mate.png", "image/png", bytes.length));
HttpRequest.Builder put = HttpRequest.newBuilder(URI.create(up.url())).method(up.method(), BodyPublishers.ofByteArray(bytes));
up.headers().forEach(put::header);
http.send(put.build(), BodyHandlers.discarding());
gw.execute("Products.update(p => ({ photo: key })).filter(p => p.id == id)", Map.of("key", up.key(), "id", 1), null);
FileUrl read = gw.files().url("Products", "photo", up.key());
```

Eine Datei eines Typs, den ihr Speicher nicht annimmt, ist `INVALID` (Status 415).

## Benachrichtigungen und Abonnements {#notifications}

!!! note "Noch nicht verfügbar"
    Das Gateway antwortet `501` auf eingereihte Ausführungen (`executeQueued`), daher kommen `QUEUE_COMPLETED` und
    `QUEUE_FAILED` noch nicht an. Die Abonnements ([Datenänderungen](../../data-gateway/Changes.md)) und
    `SCHEMA_STATUS_CHANGED` funktionieren.

Über einen WebSocket (`ws://`, `wss://`) kann das Gateway Benachrichtigungen senden; auf den anderen Transporten sind
`on` und `subscribe` `UNSUPPORTED`. Die Listener laufen im Thread, der den Socket liest: sie dürfen nicht blockieren
(geben Sie die Arbeit an einen Executor ab).

| | |
| --- | --- |
| `gw.on(event, listener)` → `AutoCloseable` | hört auf eine Benachrichtigung: `GatewayClient.QUEUE_COMPLETED`, `QUEUE_FAILED` (ein `executeQueued` dieser Verbindung ist fertig), `SCHEMA_STATUS_CHANGED`; `close()` hört auf |
| `gw.subscribe(SubscribeTarget.entity("Orders"), listener)` → `Subscription` | die Schreibvorgänge einer Entität: jeder Schreibvorgang, seine Aktion, die Schlüssel, die seine View sieht, die Anzahl |
| `gw.subscribe(SubscribeTarget.query(query, data), listener)` | das Ergebnis einer Abfrage, jetzt und erneut, wenn es sich ändert |
| `gw.subscribe(SubscribeTarget.named(name, data), listener)` | dasselbe mit einer benannten Abfrage |
| `subscription.id()`, `.result()`, `.unsubscribe()`, `.close()` | seine ID, das aktuelle Ergebnis (einer Abfrage), das Ende |

Der Listener von `subscribe` bekommt nur die `GatewayEvent`s dieses Abonnements (`type`: `data.changed`,
`query.changed`, `subscription.failed`; `subscription`; `params`).

```java
try (Subscription s = gw.subscribe(SubscribeTarget.entity("Orders"),
		e -> executor.submit(() -> refresh(e.params())))) {
	// … while the application runs
}
```
