# Connection {#connection}

`GatewayClient.ConnectAsync(connection, options, cancel)` connects to one schema of a gateway and gives a
`GatewayClient`: safe to use from several threads, closed with `await using` (`DisposeAsync`).

```csharp
using LambdaOrm.DataGateway;

await using var gw = await GatewayClient.ConnectAsync("http://localhost:8080/northwind",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("GATEWAY_KEY") });
```

With `null` as the connection string, the client takes `DATA_GATEWAY_URL`; with neither, `ConnectAsync` fails with
`ErrorCode.Invalid`.

## The connection string {#string}

The scheme chooses the transport:

| Connection string | Transport (`Transport`) | Port of the gateway |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`Transport.Http`) | `transports.http` |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 over WebSocket (`Transport.WebSocket`) | `transports.webSocket` |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`Transport.McpHttp`) | `transports.mcpHttp` |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, the legacy one (`Transport.McpSse`) | of the Node gateway |
| `mcp+ws://…`, `mcp+wss://…` | MCP over WebSocket, not standard (`Transport.McpWebSocket`) | of the Node gateway |

The gateway in Rust serves REST, WebSocket and MCP Streamable HTTP ([Transports](../../data-gateway/Transports.md));
`mcp+sse` and `mcp+ws` are for a Node gateway.

- The path is the **route of the schema** (`northwind`, `iot/v1`, after a `basePath` if the gateway has one). A gateway
  that serves one schema at its root takes `http://localhost:8080/`.
- The URL can carry `?timeout=<ms>` and `?stage=<stage>`. Any other option is an error.
- A credential in the URL (`user:pass@`, `?apiKey=`, `?token=`) is an error: it goes in the options or in the
  environment.

`gw.Transport` tells the transport of a connection; `gw.Transport.Text()` gives its name as the other clients write it
(`http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`).

## Which transport {#choose}

| | REST | WebSocket | MCP |
| --- | --- | --- | --- |
| Queries, scripts, named queries, the schema, the stages | yes | yes | yes |
| [Interactive transactions](Transactions.md) | yes | yes | yes |
| [Reads in streaming](Streams.md) | yes (NDJSON) | yes (`query.stream`) | no: `Unsupported` |
| `General.SchemasAsync()` | yes | yes | no |
| A large list | whole | whole | cut at `mcp.maxRows`: `Truncated` |
| Connection | a request per operation | one socket for every operation | a POST of JSON-RPC per operation |

REST is the default choice. WebSocket keeps one connection open, useful for many small operations. MCP is the
transport of AI agents: the client can use it, but a list is cut at the `mcp.maxRows` of the gateway (see
`TruncatedRows` below).

## The credential {#auth}

| `GatewayOptions` | Environment | Sent as |
| --- | --- | --- |
| `ApiKey` | `DATA_GATEWAY_API_KEY` | `X-Api-Key`, or the header of `ApiKeyHeader` when the gateway uses another |
| `Token` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `TokenProvider` | | `Authorization: Bearer <token>`, asked for on every request and on opening a WebSocket |
| `User`, `Password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic`; a token goes before them |

The options win over the environment. A token (`Token` or `TokenProvider`) leaves out `User` and `Password`; a
`TokenProvider` replaces `Token`. A user with a colon is an error. How the gateway checks each one:
[Security](../../data-gateway/Security.md#authentication).

**An API key** (a key of a user of the gateway):

```csharp
await using var gw = await GatewayClient.ConnectAsync("http://localhost:8080/northwind",
    new GatewayOptions { ApiKey = "backend-demo-key" });
```

**A user and its password** (a gateway with the local authentication of type `basic`):

```csharp
var options = new GatewayOptions { User = "ana", Password = Environment.GetEnvironmentVariable("ANA_PASSWORD") };
```

**A token (JWT)** of an identity provider ([JWT](../../data-gateway/Security.md#jwt)). A fixed one with `Token`; one
that expires with `TokenProvider`, a `Func<CancellationToken, Task<string>>` the client asks before each request, so
it can give the token refreshed. The client has no OIDC flow of its own: the provider is yours (MSAL, IdentityModel…).

```csharp
var options = new GatewayOptions
{
    TokenProvider = async cancel => await tokens.GetAccessTokenAsync(cancel),   // your code
};
```

## The other options {#options}

| `GatewayOptions` | Default | |
| --- | --- | --- |
| `Timeout` | 30 s, or `?timeout=<ms>` | how long each operation can take: past it, `ErrorCode.Timeout` |
| `Stage` | `?stage=` of the URL | the stage of every query, unless its options say another one |
| `Headers` | | any other header of every request (and of the handshake of a WebSocket) |
| `Traceparent` | | a `Func<string?>`: the W3C context of the trace of each request |
| `TruncatedRows` | `false` | MCP: a list cut at `mcp.maxRows` gives its cut rows instead of the error `Truncated` |
| `HttpClient` | one of the connection | the `HttpClient` of REST and MCP over HTTP |

`GatewayOptions.DefaultTimeout` is the 30 s. Every operation also takes a `CancellationToken`: a cancel of yours ends
it before the timeout and stays an `OperationCanceledException`.

The **view** (the role the queries see) and the **context** go with each query, in its `QueryOptions` (`View`,
`Context`), or with a repository or a transaction: [Queries](Queries.md#options) and
[the role and the stage](../../data-gateway/Security.md#choice).

### The trace {#trace}

The gateway (≥ 9.6) continues the trace of the caller: its log and its `traceresponse` carry the same trace id. The
client asks `Traceparent` on every request and sends it in the header `traceparent` over HTTP (REST and MCP, and the
handshake of a WebSocket), and in `params._meta.traceparent` of each message over a WebSocket. Null, empty, or an
exception sends none: a trace never fails a request. With `System.Diagnostics.Activity` (OpenTelemetry .NET is on it
too) no dependency is needed:

```csharp
using System.Diagnostics;

var options = new GatewayOptions
{
    Traceparent = () => Activity.Current is { IdFormat: ActivityIdFormat.W3C } a ? a.Id : null,
};
```

### Your own HttpClient {#httpclient}

By default the client creates an `HttpClient` that asks for its answers compressed (`gzip`, `br`) and uncompresses
them: a gateway that compresses (the Node gateway with `server.compression`; the gateway in Rust doesn't yet) sends a
large result several times smaller. One given in `HttpClient` is used as it is (set its `AutomaticDecompression` if
you want the same), for example one of `IHttpClientFactory`:

```csharp
var options = new GatewayOptions { ApiKey = key, HttpClient = factory.CreateClient("gateway") };
```

## The root of the gateway {#root}

A connection without the route of a schema (`http://localhost:8080`) reaches the gateway itself:
`General.SchemasAsync()` lists its schemas and their state (REST and WebSocket).

```csharp
await using var root = await GatewayClient.ConnectAsync("http://localhost:8080", new GatewayOptions { ApiKey = key });
foreach (var s in await root.General.SchemasAsync()) Console.WriteLine($"{s.Path} {s.Status}");
```

## The management port {#management}

`GatewayClient` goes to the data ports. The `management` port (the API of `dgw` and the IDE) is another client,
`AdminClient`, with its own address: `new AdminClient("http://localhost:9292")` ([Administration](Admin.md)).

## Lifecycle {#lifecycle}

- One `GatewayClient` per gateway and schema, shared by the whole application (register it as a singleton): it is safe
  from several threads.
- `await using` (or `DisposeAsync()`) closes the socket of a WebSocket, or the session of MCP.
- Over a WebSocket, the listeners of `On` and `SubscribeAsync` run on the thread that reads the socket: they must not
  block ([Streams and files](Streams.md#notifications)).
- The client doesn't retry: an operation that fails throws a `GatewayException` ([Errors](Errors.md#retries)).
