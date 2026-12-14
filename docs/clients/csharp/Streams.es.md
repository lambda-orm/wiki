# Streams y archivos {#streams}

## Lecturas en streaming {#stream}

```csharp
IAsyncEnumerable<T> StreamAsync<T>(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
IAsyncEnumerable<JsonArray> StreamBatchesAsync(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
```

Una lectura en streaming da sus filas a medida que el gateway las lee, un lote a la vez, sin el resultado entero en
memoria de ningún lado. `StreamAsync<T>` da las filas de a una, decodificadas en `T`; `StreamBatchesAsync` da cada lote
como un `JsonArray`. `QueryOptions.BatchSize` son las filas de cada lote (1 a 10 000; el valor por defecto del gateway
cuando es null).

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
| Transportes | REST (`POST /execute` con `Accept: application/x-ndjson`, [streaming](../../data-gateway/Rest.md#streaming)) y WebSocket (`query.stream`); en MCP, `ErrorCode.Unsupported` |
| Solo lecturas | una escritura falla con `ErrorCode.Invalid` |
| Parar | salir del `await foreach` antes de su fin (un `break`, una excepción, el `CancellationToken`) detiene la lectura en el gateway: se aborta la petición, o se envía `query.cancel` por el socket |
| Errores | un error después de las primeras filas llega dentro del bucle con el mismo código que el de `ExecuteAsync`; un stream cortado antes de su fin es `ErrorCode.Transport` |

Un stream no necesita transacción y no guarda el resultado entero en el gateway: úsalo para exportaciones, informes y
copias. Una lectura de pocas filas es más simple con `ExecuteAsync`.

## Todavía no disponible {#not-yet}

El cliente tiene estas operaciones, pero el gateway todavía no las sirve: responde 501, y el cliente lanza una
`GatewayException` (con `ErrorCode.Internal` y `Status` 501, o `ErrorCode.Unsupported` en un transporte que no las
tiene).

| Operación | Para qué es |
| --- | --- |
| `Files` | los archivos de algunas propiedades, con URLs firmadas |
| `SubscribeAsync` | los cambios de una entidad, o del resultado de una consulta |
| `On` | las notificaciones del gateway |
| `ExecuteQueuedAsync` | una consulta encolada para correr en segundo plano |

Su API, para que un programa escrito hoy siga funcionando cuando el gateway las sirva:

### Archivos {#files}

`gw.Files` (REST y WebSocket) da URLs firmadas de vida corta: los bytes van entre el programa y el almacenamiento,
nunca a través del gateway ([archivos](../../data-gateway/Configuration.md#files)).

| `gw.Files` | Responde |
| --- | --- |
| `ListAsync()` | `List<FileProperty>`: las propiedades que guardan archivos y la credencial ve (`Entity`, `Property`, `Storage`, `MaxBytes`, `Types`) |
| `UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })` | `FileUpload`: una URL para subir el archivo (`Url`, `Method`, `Headers`, `ExpiresAt`) y la `Key` a guardar en la propiedad |
| `UrlAsync(entity, property, key)` | `FileUrl(Url, ExpiresAt)`: una URL para leer el archivo de una fila |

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

Un archivo de un tipo que su almacenamiento no acepta es `ErrorCode.Invalid` (status 415).

### Suscripciones y notificaciones {#notifications}

Solo sobre WebSocket (en otro transporte, `ErrorCode.Unsupported`):

```csharp
Task<Subscription> SubscribeAsync(SubscribeTarget to, Action<GatewayEvent> listener, CancellationToken cancel = default)
IDisposable On(string @event, Action<JsonNode?> listener)
```

`SubscribeTarget` dice qué seguir: una `Entity` (cada escritura: su acción, las claves que ve su view, la cantidad),
una `Query` con su `Data` (su resultado ahora, en `Subscription.Result`, y de nuevo cuando cambia), o una consulta con
nombre por su `Name`. El listener recibe un `GatewayEvent(Type, Subscription, Params)`, donde `Type` es
`Events.DataChanged`, `Events.QueryChanged` o `Events.SubscriptionFailed`. Liberar la `Subscription` (o
`UnsubscribeAsync()`) la termina.

```csharp
await using var gw = await GatewayClient.ConnectAsync("ws://localhost:8083/northwind", options);
await using var sub = await gw.SubscribeAsync(new SubscribeTarget { Entity = "Orders" },
    e => Console.WriteLine($"{e.Type}: {e.Params["action"]} {e.Params["count"]}"));

using var off = gw.On(Events.SchemaStatusChanged, p => Console.WriteLine($"schema: {p?["status"]}"));
```

`On` escucha `Events.QueueCompleted` y `Events.QueueFailed` (terminó un `ExecuteQueuedAsync` de esta conexión) y
`Events.SchemaStatusChanged`; liberar lo que responde deja de escuchar. Los listeners de `On` y `SubscribeAsync` corren
en el hilo que lee el socket: no deben bloquear (pasa el trabajo a un `Channel` o a una `Task`).

### Consultas encoladas {#queued}

```csharp
Task<JsonNode?> ExecuteQueuedAsync(string query, string topic, object? data = null, int? chunk = null, QueryOptions? options = null, CancellationToken cancel = default)
```

Encola una consulta en un topic para que el gateway la corra en segundo plano; en un WebSocket, `queue.completed` y
`queue.failed` dicen cuándo termina. Un `chunk` null es el valor por defecto del gateway.

Para seguir hoy las escrituras de los datos, usa los listeners del schema ([eventos de datos](../../usage/DataEvents.md)).
