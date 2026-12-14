# Streams and files {#streams}

## Reads in streaming {#stream}

```csharp
IAsyncEnumerable<T> StreamAsync<T>(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
IAsyncEnumerable<JsonArray> StreamBatchesAsync(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
```

A read in streaming gives its rows as the gateway reads them, a batch at a time, without the whole result in memory on
either side. `StreamAsync<T>` gives the rows one at a time, decoded into `T`; `StreamBatchesAsync` gives each batch
as a `JsonArray`. `QueryOptions.BatchSize` is the rows of each batch (1 to 10 000; the default of the gateway when
null).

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
| Transports | REST (`POST /execute` with `Accept: application/x-ndjson`, [streaming](../../data-gateway/Rest.md#streaming)) and WebSocket (`query.stream`); on MCP, `ErrorCode.Unsupported` |
| Only reads | a write fails with `ErrorCode.Invalid` |
| Stopping | leaving the `await foreach` before its end (a `break`, an exception, the `CancellationToken`) stops the read in the gateway: the request is aborted, or `query.cancel` is sent on the socket |
| Errors | an error after the first rows comes inside the loop with the same code as `ExecuteAsync`'s; a stream cut before its end is `ErrorCode.Transport` |

A stream needs no transaction and doesn't keep the whole result in the gateway: use it for exports, reports and
copies. A read of a few rows is simpler with `ExecuteAsync`.

## Not available yet {#not-yet}

The client has these operations, but the gateway doesn't serve them yet: it answers 501, and the client throws a
`GatewayException` (with `ErrorCode.Internal` and `Status` 501, or `ErrorCode.Unsupported` on a transport that hasn't
them).

| Operation | What it is for |
| --- | --- |
| `Files` | the files of some properties, with signed URLs |
| `SubscribeAsync` | the changes of an entity, or of the result of a query |
| `On` | the notifications of the gateway |
| `ExecuteQueuedAsync` | a query queued to run in the background |

Their API, so that a program written today keeps working when the gateway serves them:

### Files {#files}

`gw.Files` (REST and WebSocket) gives short-lived signed URLs: the bytes go between the program and the storage,
never through the gateway ([files](../../data-gateway/Configuration.md#files)).

| `gw.Files` | Answers |
| --- | --- |
| `ListAsync()` | `List<FileProperty>`: the properties that keep files and the credential sees (`Entity`, `Property`, `Storage`, `MaxBytes`, `Types`) |
| `UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })` | `FileUpload`: a URL to upload the file (`Url`, `Method`, `Headers`, `ExpiresAt`) and the `Key` to keep in the property |
| `UrlAsync(entity, property, key)` | `FileUrl(Url, ExpiresAt)`: a URL to read the file of a row |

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

A file of a type its storage doesn't take is `ErrorCode.Invalid` (status 415).

### Subscriptions and notifications {#notifications}

Over WebSocket only (on another transport, `ErrorCode.Unsupported`):

```csharp
Task<Subscription> SubscribeAsync(SubscribeTarget to, Action<GatewayEvent> listener, CancellationToken cancel = default)
IDisposable On(string @event, Action<JsonNode?> listener)
```

`SubscribeTarget` says what to follow: an `Entity` (each write: its action, the keys its view sees, the count), a
`Query` with its `Data` (its result now, in `Subscription.Result`, and again when it changes), or a named query by its
`Name`. The listener gets a `GatewayEvent(Type, Subscription, Params)`, where `Type` is `Events.DataChanged`,
`Events.QueryChanged` or `Events.SubscriptionFailed`. Disposing the `Subscription` (or `UnsubscribeAsync()`) ends it.

```csharp
await using var gw = await GatewayClient.ConnectAsync("ws://localhost:8083/northwind", options);
await using var sub = await gw.SubscribeAsync(new SubscribeTarget { Entity = "Orders" },
    e => Console.WriteLine($"{e.Type}: {e.Params["action"]} {e.Params["count"]}"));

using var off = gw.On(Events.SchemaStatusChanged, p => Console.WriteLine($"schema: {p?["status"]}"));
```

`On` listens to `Events.QueueCompleted` and `Events.QueueFailed` (an `ExecuteQueuedAsync` of this connection ended) and
`Events.SchemaStatusChanged`; disposing what it answers stops listening. The listeners of `On` and `SubscribeAsync`
run on the thread that reads the socket: they must not block (hand the work to a `Channel` or a `Task`).

### Queued queries {#queued}

```csharp
Task<JsonNode?> ExecuteQueuedAsync(string query, string topic, object? data = null, int? chunk = null, QueryOptions? options = null, CancellationToken cancel = default)
```

Queues a query to a topic for the gateway to run in the background; on a WebSocket, `queue.completed` and
`queue.failed` tell when it ends. A null `chunk` is the default of the gateway.

To follow the writes of the data today, use the listeners of the schema ([data events](../../usage/DataEvents.md)).
