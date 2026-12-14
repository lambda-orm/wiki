# Streams e arquivos {#streams}

## Leituras em streaming {#stream}

```csharp
IAsyncEnumerable<T> StreamAsync<T>(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
IAsyncEnumerable<JsonArray> StreamBatchesAsync(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
```

Uma leitura em streaming dá suas linhas à medida que o gateway as lê, um lote por vez, sem o resultado inteiro em
memória de nenhum dos lados. `StreamAsync<T>` dá as linhas uma a uma, decodificadas em `T`; `StreamBatchesAsync` dá
cada lote como um `JsonArray`. `QueryOptions.BatchSize` são as linhas de cada lote (1 a 10 000; o padrão do gateway
quando null).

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
| Transportes | REST (`POST /execute` com `Accept: application/x-ndjson`, [streaming](../../data-gateway/Rest.md#streaming)) e WebSocket (`query.stream`); no MCP, `ErrorCode.Unsupported` |
| Só leituras | uma escrita falha com `ErrorCode.Invalid` |
| Parar | sair do `await foreach` antes do fim (um `break`, uma exceção, o `CancellationToken`) para a leitura no gateway: a requisição é abortada, ou `query.cancel` é enviado pelo socket |
| Erros | um erro depois das primeiras linhas chega dentro do laço com o mesmo código que o de `ExecuteAsync`; um stream cortado antes do fim é `ErrorCode.Transport` |

Um stream não precisa de transação e não guarda o resultado inteiro no gateway: use-o para exportações, relatórios e
cópias. Uma leitura de poucas linhas é mais simples com `ExecuteAsync`.

## Ainda não disponível {#not-yet}

O cliente tem estas operações, mas o gateway ainda não as serve: responde 501, e o cliente lança uma
`GatewayException` (com `ErrorCode.Internal` e `Status` 501, ou `ErrorCode.Unsupported` num transporte que não as
tem).

| Operação | Para que serve |
| --- | --- |
| `Files` | os arquivos de algumas propriedades, com URLs assinadas |
| `SubscribeAsync` | as mudanças de uma entidade, ou do resultado de uma consulta |
| `On` | as notificações do gateway |
| `ExecuteQueuedAsync` | uma consulta enfileirada para rodar em segundo plano |

Sua API, para que um programa escrito hoje continue funcionando quando o gateway as servir:

### Arquivos {#files}

`gw.Files` (REST e WebSocket) dá URLs assinadas de vida curta: os bytes vão entre o programa e o armazenamento, nunca
pelo gateway ([arquivos](../../data-gateway/Configuration.md#files)).

| `gw.Files` | Responde |
| --- | --- |
| `ListAsync()` | `List<FileProperty>`: as propriedades que guardam arquivos e que a credencial vê (`Entity`, `Property`, `Storage`, `MaxBytes`, `Types`) |
| `UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })` | `FileUpload`: uma URL para enviar o arquivo (`Url`, `Method`, `Headers`, `ExpiresAt`) e a `Key` a guardar na propriedade |
| `UrlAsync(entity, property, key)` | `FileUrl(Url, ExpiresAt)`: uma URL para ler o arquivo de uma linha |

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

Um arquivo de um tipo que seu armazenamento não aceita é `ErrorCode.Invalid` (status 415).

### Assinaturas e notificações {#notifications}

Só sobre WebSocket (em outro transporte, `ErrorCode.Unsupported`):

```csharp
Task<Subscription> SubscribeAsync(SubscribeTarget to, Action<GatewayEvent> listener, CancellationToken cancel = default)
IDisposable On(string @event, Action<JsonNode?> listener)
```

`SubscribeTarget` diz o que seguir: uma `Entity` (cada escrita: sua ação, as chaves que sua view vê, a quantidade),
uma `Query` com seus `Data` (seu resultado agora, em `Subscription.Result`, e de novo quando muda), ou uma consulta
nomeada pelo seu `Name`. O listener recebe um `GatewayEvent(Type, Subscription, Params)`, onde `Type` é
`Events.DataChanged`, `Events.QueryChanged` ou `Events.SubscriptionFailed`. Liberar a `Subscription` (ou
`UnsubscribeAsync()`) a encerra.

```csharp
await using var gw = await GatewayClient.ConnectAsync("ws://localhost:8083/northwind", options);
await using var sub = await gw.SubscribeAsync(new SubscribeTarget { Entity = "Orders" },
    e => Console.WriteLine($"{e.Type}: {e.Params["action"]} {e.Params["count"]}"));

using var off = gw.On(Events.SchemaStatusChanged, p => Console.WriteLine($"schema: {p?["status"]}"));
```

`On` escuta `Events.QueueCompleted` e `Events.QueueFailed` (terminou um `ExecuteQueuedAsync` desta conexão) e
`Events.SchemaStatusChanged`; liberar o que ele responde para de escutar. Os listeners de `On` e `SubscribeAsync`
rodam na thread que lê o socket: não devem bloquear (passe o trabalho para um `Channel` ou uma `Task`).

### Consultas enfileiradas {#queued}

```csharp
Task<JsonNode?> ExecuteQueuedAsync(string query, string topic, object? data = null, int? chunk = null, QueryOptions? options = null, CancellationToken cancel = default)
```

Enfileira uma consulta num topic para que o gateway a rode em segundo plano; num WebSocket, `queue.completed` e
`queue.failed` dizem quando termina. Um `chunk` null é o padrão do gateway.

Para seguir hoje as escritas dos dados, use os listeners do schema ([eventos de dados](../../usage/DataEvents.md)).
