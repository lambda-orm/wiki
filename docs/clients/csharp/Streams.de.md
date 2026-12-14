# Streams und Dateien {#streams}

## Lesen im Streaming {#stream}

```csharp
IAsyncEnumerable<T> StreamAsync<T>(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
IAsyncEnumerable<JsonArray> StreamBatchesAsync(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
```

Ein Lesen im Streaming liefert seine Zeilen, während das Gateway sie liest, einen Batch nach dem anderen, ohne das
ganze Ergebnis auf einer der beiden Seiten im Speicher. `StreamAsync<T>` liefert die Zeilen einzeln, in `T` dekodiert;
`StreamBatchesAsync` liefert jeden Batch als `JsonArray`. `QueryOptions.BatchSize` ist die Zahl der Zeilen pro Batch
(1 bis 10 000; der Standard des Gateways, wenn null).

```csharp
await foreach (var order in gw.StreamAsync<Order>("Orders.include(p => p.details)", null,
    new QueryOptions { BatchSize = 500 }))
{
    Process(order);
}

await foreach (var batch in gw.StreamBatchesAsync("Products.sort(p => p.id)", null, new QueryOptions { BatchSize = 1000 }))
    Console.WriteLine($"{batch.Count} rows");
```

| | |
| --- | --- |
| Transporte | REST (`POST /execute` mit `Accept: application/x-ndjson`, [Streaming](../../data-gateway/Rest.md#streaming)) und WebSocket (`query.stream`); bei MCP `ErrorCode.Unsupported` |
| Nur Lesen | ein Schreibvorgang scheitert mit `ErrorCode.Invalid` |
| Anhalten | das `await foreach` vor seinem Ende verlassen (ein `break`, eine Ausnahme, das `CancellationToken`) stoppt das Lesen im Gateway: Die Anfrage wird abgebrochen oder `query.cancel` über den Socket gesendet |
| Fehler | ein Fehler nach den ersten Zeilen kommt in der Schleife, mit demselben Code wie bei `ExecuteAsync`; ein vor seinem Ende abgerissener Stream ist `ErrorCode.Transport` |

Ein Stream braucht keine Transaktion und hält das ganze Ergebnis nicht im Gateway: Nutzen Sie ihn für Exporte,
Berichte und Kopien. Ein Lesen weniger Zeilen ist mit `ExecuteAsync` einfacher.

## Noch nicht verfügbar {#not-yet}

Der Client hat diese Operationen, aber das Gateway bietet sie noch nicht an: Es antwortet 501, und der Client wirft
eine `GatewayException` (mit `ErrorCode.Internal` und `Status` 501, oder `ErrorCode.Unsupported` auf einem Transport,
der sie nicht hat).

| Operation | Wofür |
| --- | --- |
| `Files` | die Dateien einiger Eigenschaften, mit signierten URLs |
| `SubscribeAsync` | die Änderungen einer Entität oder des Ergebnisses einer Abfrage |
| `On` | die Benachrichtigungen des Gateways |
| `ExecuteQueuedAsync` | eine Abfrage, die in einer Warteschlange im Hintergrund läuft |

Ihre API, damit ein heute geschriebenes Programm weiter funktioniert, wenn das Gateway sie anbietet:

### Dateien {#files}

`gw.Files` (REST und WebSocket) liefert kurzlebige signierte URLs: Die Bytes gehen zwischen Programm und Speicher, nie
durch das Gateway ([Dateien](../../data-gateway/Configuration.md#files)).

| `gw.Files` | Antwortet |
| --- | --- |
| `ListAsync()` | `List<FileProperty>`: die Eigenschaften, die Dateien halten und die die Anmeldedaten sehen (`Entity`, `Property`, `Storage`, `MaxBytes`, `Types`) |
| `UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })` | `FileUpload`: eine URL zum Hochladen der Datei (`Url`, `Method`, `Headers`, `ExpiresAt`) und den `Key`, der in die Eigenschaft kommt |
| `UrlAsync(entity, property, key)` | `FileUrl(Url, ExpiresAt)`: eine URL zum Lesen der Datei einer Zeile |

```csharp
var bytes = await File.ReadAllBytesAsync("photo.jpg");
var upload = await gw.Files.UploadAsync("Employees", "photo",
    new FileUploadRequest { Name = "photo.jpg", Type = "image/jpeg", Size = bytes.Length });
using var request = new HttpRequestMessage(new HttpMethod(upload.Method), upload.Url) { Content = new ByteArrayContent(bytes) };
foreach (var (name, value) in upload.Headers ?? new Dictionary<string, string>())
    request.Content.Headers.TryAddWithoutValidation(name, value);
await http.SendAsync(request);
await gw.ExecuteAsync("Employees.updateAll(p => ({ photo: key })).filter(p => p.id == id)", new { key = upload.Key, id = 1 });
```

Eine Datei eines Typs, den ihr Speicher nicht annimmt, ist `ErrorCode.Invalid` (Status 415).

### Abonnements und Benachrichtigungen {#notifications}

Nur über WebSocket (auf einem anderen Transport `ErrorCode.Unsupported`):

```csharp
Task<Subscription> SubscribeAsync(SubscribeTarget to, Action<GatewayEvent> listener, CancellationToken cancel = default)
IDisposable On(string @event, Action<JsonNode?> listener)
```

`SubscribeTarget` sagt, was verfolgt wird: eine `Entity` (jeder Schreibvorgang: seine Aktion, die Schlüssel, die
seine View sieht, die Anzahl), eine `Query` mit ihren `Data` (ihr Ergebnis jetzt, in `Subscription.Result`, und erneut,
wenn es sich ändert) oder eine benannte Abfrage über ihren `Name`. Der Listener bekommt ein
`GatewayEvent(Type, Subscription, Params)`, wobei `Type` `Events.DataChanged`, `Events.QueryChanged` oder
`Events.SubscriptionFailed` ist. Das Freigeben der `Subscription` (oder `UnsubscribeAsync()`) beendet sie.

```csharp
await using var gw = await GatewayClient.ConnectAsync("ws://localhost:8083/northwind", options);
await using var sub = await gw.SubscribeAsync(new SubscribeTarget { Entity = "Orders" },
    e => Console.WriteLine($"{e.Type}: {e.Params["action"]} {e.Params["count"]}"));

using var off = gw.On(Events.SchemaStatusChanged, p => Console.WriteLine($"schema: {p?["status"]}"));
```

`On` hört auf `Events.QueueCompleted` und `Events.QueueFailed` (ein `ExecuteQueuedAsync` dieser Verbindung ist fertig)
und `Events.SchemaStatusChanged`; das Freigeben dessen, was es zurückgibt, beendet das Zuhören. Die Listener von `On`
und `SubscribeAsync` laufen auf dem Thread, der den Socket liest: Sie dürfen nicht blockieren (geben Sie die Arbeit an
einen `Channel` oder eine `Task` weiter).

### Abfragen in der Warteschlange {#queued}

```csharp
Task<JsonNode?> ExecuteQueuedAsync(string query, string topic, object? data = null, int? chunk = null, QueryOptions? options = null, CancellationToken cancel = default)
```

Stellt eine Abfrage in ein Topic, damit das Gateway sie im Hintergrund ausführt; auf einem WebSocket melden
`queue.completed` und `queue.failed`, wann sie fertig ist. Ein `chunk` null ist der Standard des Gateways.

Um die Schreibvorgänge der Daten heute zu verfolgen, nutzen Sie die Listener des Schemas
([Datenereignisse](../../usage/DataEvents.md)).
