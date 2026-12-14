# Conexão {#connection}

`GatewayClient.ConnectAsync(connection, options, cancel)` conecta a um schema de um gateway e dá um `GatewayClient`:
pode ser usado por várias threads e é fechado com `await using` (`DisposeAsync`).

```csharp
using LambdaOrm.DataGateway;

await using var gw = await GatewayClient.ConnectAsync("http://localhost:8080/northwind",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("GATEWAY_KEY") });
```

Com `null` como string de conexão, o cliente pega `DATA_GATEWAY_URL`; sem nenhuma das duas, `ConnectAsync` falha com
`ErrorCode.Invalid`.

## A string de conexão {#string}

O esquema escolhe o transporte:

| String de conexão | Transporte (`Transport`) | Porta do gateway |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`Transport.Http`) | `transports.http` |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket (`Transport.WebSocket`) | `transports.webSocket` |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`Transport.McpHttp`) | `transports.mcpHttp` |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, o antigo (`Transport.McpSse`) | do gateway Node |
| `mcp+ws://…`, `mcp+wss://…` | MCP sobre WebSocket, não padrão (`Transport.McpWebSocket`) | do gateway Node |

O gateway em Rust serve REST, WebSocket e MCP Streamable HTTP ([Transportes](../../data-gateway/Transports.md));
`mcp+sse` e `mcp+ws` são para um gateway Node.

- O path é a **rota do schema** (`northwind`, `iot/v1`, depois de um `basePath` se o gateway tiver um). Um gateway
  que serve um schema na sua raiz recebe `http://localhost:8080/`.
- A URL pode levar `?timeout=<ms>` e `?stage=<stage>`. Qualquer outra opção é um erro.
- Uma credencial na URL (`user:pass@`, `?apiKey=`, `?token=`) é um erro: ela vai nas opções ou no ambiente.

`gw.Transport` diz o transporte de uma conexão; `gw.Transport.Text()` dá seu nome como os outros clientes o escrevem
(`http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`).

## Qual transporte {#choose}

| | REST | WebSocket | MCP |
| --- | --- | --- | --- |
| Consultas, scripts, consultas nomeadas, o schema, os stages | sim | sim | sim |
| [Transações interativas](Transactions.md) | sim | sim | sim |
| [Leituras em streaming](Streams.md) | sim (NDJSON) | sim (`query.stream`) | não: `Unsupported` |
| `General.SchemasAsync()` | sim | sim | não |
| Uma lista grande | inteira | inteira | cortada em `mcp.maxRows`: `Truncated` |
| Conexão | uma requisição por operação | um socket para todas as operações | um POST de JSON-RPC por operação |

REST é a escolha padrão. WebSocket mantém uma conexão aberta, útil para muitas operações pequenas. MCP é o transporte
dos agentes de IA: o cliente pode usá-lo, mas uma lista é cortada no `mcp.maxRows` do gateway (veja `TruncatedRows`
abaixo).

## A credencial {#auth}

| `GatewayOptions` | Ambiente | Enviada como |
| --- | --- | --- |
| `ApiKey` | `DATA_GATEWAY_API_KEY` | `X-Api-Key`, ou o cabeçalho de `ApiKeyHeader` quando o gateway usa outro |
| `Token` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `TokenProvider` | | `Authorization: Bearer <token>`, pedido a cada requisição e ao abrir um WebSocket |
| `User`, `Password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic`; um token vai antes deles |

As opções ganham do ambiente. Um token (`Token` ou `TokenProvider`) deixa de fora `User` e `Password`; um
`TokenProvider` substitui `Token`. Um usuário com dois-pontos é um erro. Como o gateway verifica cada um:
[Segurança](../../data-gateway/Security.md#authentication).

**Uma API key** (uma chave de um usuário do gateway):

```csharp
await using var gw = await GatewayClient.ConnectAsync("http://localhost:8080/northwind",
    new GatewayOptions { ApiKey = "backend-demo-key" });
```

**Um usuário e sua senha** (um gateway com a autenticação local do tipo `basic`):

```csharp
var options = new GatewayOptions { User = "ana", Password = Environment.GetEnvironmentVariable("ANA_PASSWORD") };
```

**Um token (JWT)** de um provedor de identidade ([JWT](../../data-gateway/Security.md#jwt)). Um fixo com `Token`; um
que expira com `TokenProvider`, um `Func<CancellationToken, Task<string>>` que o cliente consulta antes de cada
requisição, para que ele possa dar o token renovado. O cliente não tem um fluxo OIDC próprio: o provedor é seu (MSAL,
IdentityModel…).

```csharp
var options = new GatewayOptions
{
    TokenProvider = async cancel => await tokens.GetAccessTokenAsync(cancel),   // your code
};
```

## As outras opções {#options}

| `GatewayOptions` | Padrão | |
| --- | --- | --- |
| `Timeout` | 30 s, ou `?timeout=<ms>` | quanto cada operação pode demorar: passado, `ErrorCode.Timeout` |
| `Stage` | `?stage=` da URL | o stage de toda consulta, a não ser que suas opções digam outro |
| `Headers` | | qualquer outro cabeçalho de cada requisição (e do handshake de um WebSocket) |
| `Traceparent` | | um `Func<string?>`: o contexto W3C do trace de cada requisição |
| `TruncatedRows` | `false` | MCP: uma lista cortada em `mcp.maxRows` dá suas linhas cortadas em vez do erro `Truncated` |
| `HttpClient` | um da conexão | o `HttpClient` de REST e de MCP sobre HTTP |

`GatewayOptions.DefaultTimeout` são os 30 s. Cada operação também recebe um `CancellationToken`: um cancelamento seu a
termina antes do timeout e continua sendo uma `OperationCanceledException`.

A **view** (o papel que as consultas veem) e o **contexto** vão com cada consulta, nas suas `QueryOptions` (`View`,
`Context`), ou com um repositório ou uma transação: [Consultas](Queries.md#options) e
[o papel e o stage](../../data-gateway/Security.md#choice).

### O trace {#trace}

O gateway (≥ 9.6) continua o trace de quem chama: seu log e seu `traceresponse` levam o mesmo id de trace. O cliente
consulta `Traceparent` a cada requisição e o envia no cabeçalho `traceparent` sobre HTTP (REST e MCP, e o handshake
de um WebSocket), e em `params._meta.traceparent` de cada mensagem sobre um WebSocket. Null, vazio ou uma exceção não
enviam nada: um trace nunca faz uma requisição falhar. Com `System.Diagnostics.Activity` (o OpenTelemetry .NET também
está sobre ele) não é preciso nenhuma dependência:

```csharp
using System.Diagnostics;

var options = new GatewayOptions
{
    Traceparent = () => Activity.Current is { IdFormat: ActivityIdFormat.W3C } a ? a.Id : null,
};
```

### Seu próprio HttpClient {#httpclient}

Por padrão o cliente cria um `HttpClient` que pede suas respostas comprimidas (`gzip`, `br`) e as descomprime: um
gateway que comprime (o Node com `server.compression`; o gateway em Rust ainda não) envia um resultado grande várias
vezes menor. Um dado em `HttpClient` é usado como está (configure seu `AutomaticDecompression` se quiser o mesmo), por
exemplo um de `IHttpClientFactory`:

```csharp
var options = new GatewayOptions { ApiKey = key, HttpClient = factory.CreateClient("gateway") };
```

## A raiz do gateway {#root}

Uma conexão sem a rota de um schema (`http://localhost:8080`) chega ao próprio gateway: `General.SchemasAsync()` lista
seus schemas e seu estado (REST e WebSocket).

```csharp
await using var root = await GatewayClient.ConnectAsync("http://localhost:8080", new GatewayOptions { ApiKey = key });
foreach (var s in await root.General.SchemasAsync()) Console.WriteLine($"{s.Path} {s.Status}");
```

## A porta de management {#management}

`GatewayClient` vai às portas de dados. A porta `management` (a API do `dgw` e da IDE) é outro cliente, `AdminClient`,
com seu próprio endereço: `new AdminClient("http://localhost:9292")` ([Administração](Admin.md)).

## Ciclo de vida {#lifecycle}

- Um `GatewayClient` por gateway e schema, compartilhado por toda a aplicação (registre-o como singleton): pode ser
  usado por várias threads.
- `await using` (ou `DisposeAsync()`) fecha o socket de um WebSocket, ou a sessão de MCP.
- Sobre um WebSocket, os listeners de `On` e `SubscribeAsync` rodam na thread que lê o socket: não devem bloquear
  ([Streams e arquivos](Streams.md#notifications)).
- O cliente não repete: uma operação que falha lança uma `GatewayException` ([Erros](Errors.md#retries)).
