# Connection {#connection}

`gateway.Connect(ctx, connection, options...)` connects to **one schema** of a Data Gateway and gives a `*Client`. The
`ctx` bounds only the opening; every operation takes its own `context.Context`. A `*Client` is safe for concurrent
use: open one and share it.

```go
gw, err := gateway.Connect(ctx, "http://localhost:8080/northwind", gateway.WithAPIKey(os.Getenv("GATEWAY_KEY")))
if err != nil {
	return err
}
defer gw.Close()
```

## The connection string {#connection-string}

The scheme of the URL chooses the transport:

| Connection string | Transport | `gw.Transport()` |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`transports.http`) | `gateway.TransportHTTP` (`http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 over WebSocket (`transports.webSocket`), with notifications | `gateway.TransportWebSocket` (`ws`) |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) | `gateway.TransportMCPHTTP` (`mcp+http`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, the legacy one | `gateway.TransportMCPSSE` (`mcp+sse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP over WebSocket, not standard | `gateway.TransportMCPWebSocket` (`mcp+ws`) |

- The **path** is the route of the schema (`iot/v1`, after the `basePath` of the gateway if it has one). A URL without
  a schema (`http://localhost:8080`) is a connection to the root of the gateway: `General.Schemas` lists its schemas.
- The URL can carry `?timeout=<ms>` and `?stage=<stage>`; any other parameter is an error.
- A **credential in the URL is an error**: `user:pass@`, `?apiKey=`, `?token=`, `?password=`… The credential goes in
  the options, or in the environment.
- `Connect(ctx, "")` takes the URL from `DATA_GATEWAY_URL`.

How to choose: **REST** is the default, stateless and easy to put behind a balancer; **WebSocket** keeps one connection
for many small requests (and is the one meant for notifications); **MCP** is the protocol of the agents of AI: the
client speaks it too, so a program can call the same tools an agent sees. Every operation of this section works the same
on the three, except where a page says otherwise ([Transports](../../data-gateway/Transports.md)).

## Authentication {#authentication}

| Option | Environment | Sent as |
| --- | --- | --- |
| `WithAPIKey(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>` |
| `WithAPIKeyHeader(header)` | | the header of the API key, when the gateway uses another one |
| `WithToken(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `WithTokenFunc(f)` | | `Authorization: Bearer <f(ctx)>`, asked on every request (and on opening a WebSocket) |
| `WithBasic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic` (a gateway with local authentication of type `basic`) |

- An option given wins over its variable of the environment.
- A token (fixed or of `WithTokenFunc`) goes before the user and password: with both, `Basic` is not sent.
- A user with a colon (`:`) is an error.
- Which credential the gateway takes, and what each role may do: [Security](../../data-gateway/Security.md).

```go
// an API key of another header
gw, err := gateway.Connect(ctx, "http://localhost:8080/northwind",
	gateway.WithAPIKey(os.Getenv("GATEWAY_KEY")), gateway.WithAPIKeyHeader("X-Northwind-Key"))

// a user of the gateway and its password
gw, err := gateway.Connect(ctx, "https://gw.example.com/northwind", gateway.WithBasic("ana", os.Getenv("ANA_PASSWORD")))
```

### Tokens of an identity provider (JWT / OIDC) {#oidc}

With a gateway that validates the tokens of an identity provider ([JWT / OIDC](../../data-gateway/Security.md#jwt)),
`WithTokenFunc` asks for the token when it is needed, so a token refreshed by your provider's library is always the
one sent. The client has no OIDC flow of its own: the function gives the token.

```go
gw, err := gateway.Connect(ctx, "https://gw.example.com/northwind",
	gateway.WithTokenFunc(func(ctx context.Context) (string, error) {
		token, err := tokenSource.Token() // e.g. an oauth2.TokenSource of your provider
		if err != nil {
			return "", err
		}
		return token.AccessToken, nil
	}))
```

Over WebSocket the token is asked once, on opening the socket.

## Options {#options}

| Option | Default | |
| --- | --- | --- |
| `WithTimeout(d)` | 30 s (`gateway.DefaultTimeout`), or `?timeout=<ms>` | how long each operation can take before it fails with the code `timeout`; the `ctx` of the call can end it before |
| `WithStage(stage)` | `?stage=` of the URL | the stage of every query, unless its options say another one |
| `WithHeader(name, value)` | | any other header, on every request (and on the handshake of a WebSocket) |
| `WithTraceparent(f)` | the span of OpenTelemetry in the `ctx` | the W3C context of the trace of each request ([below](#traceparent)) |
| `WithTruncatedRows()` | | MCP: a list cut at `mcp.maxRows` gives its cut rows (`{ rows, truncated, … }`) instead of the error `truncated` |
| `WithHTTPClient(client)` | one shared by all the connections | (0.14.0) an `http.Client` of the program: its proxy, its certificates or its pool. Its `Timeout` is for the whole answer, also of a stream: use `WithTimeout` |

### Stage, view and context {#stage-view-context}

The stage, the view (the `view.role` the user works with) and the context of a request go in the options of each
query, `*gateway.QueryOptions`; the connection gives only a default stage.

```go
rows, err := gw.Execute(ctx, "Orders.filter(p => p.customerId == id)", map[string]any{"id": "ALFKI"},
	&gateway.QueryOptions{Stage: "default", View: "shop.reader", Context: map[string]any{"tenant": "north"}})
```

- `Stage`: empty, the one of `WithStage` (or `?stage=`), else the default of the role.
- `View`: one of the views of the schema the credential can use (`gw.Schema.Views(ctx)`); empty, the first.
- `Context`: only the keys the schema lets the client choose ([the context](../../data-gateway/Security.md#context)).

The repositories (`RepositoryOptions{Stage, View}`) and the transactions (`TransactionOptions{Stage, View}`) take them
too. All the options of a query: [Queries](Queries.md#options).

### The trace of each request {#traceparent}

`WithTraceparent(func(ctx context.Context) string)` gives the W3C `traceparent` of each request, read from the `ctx`
of the operation; the gateway (≥ 9.6) continues the trace, and its log and its `traceresponse` carry its id. Over HTTP
(REST, MCP) it goes in the header `traceparent`; over a WebSocket, in the `params._meta.traceparent` of each message.
`""` is none, and a trace never fails a request. **With OpenTelemetry nothing is written**: without `WithTraceparent`,
the client sends the span of OpenTelemetry in the `ctx` of each operation (`gateway.ActiveTraceparent(ctx)`), so the
spans of the gateway are under the application's: pass the `ctx` of the span.

## The management address {#management}

The connection of this page is to a data port (`http`, `webSocket`, `mcpHttp`). The administration of the gateway
(workspaces, `lambdaORM.yaml`, `push`, `pull`, `build`…) is on another port, `management`, with its own sessions: the
package `admin` connects to it with `admin.New("http://localhost:9090")` ([Administration](Admin.md)).

## Lifecycle {#lifecycle}

- `Connect` opens the transport: for REST it only checks the URL; for WebSocket it opens the socket; for MCP it opens
  the session of MCP (`initialize`). A failure there is the code `transport` (or `unauthorized`).
- `gw.Close()` closes the socket or the session of MCP. Call it once, when the program ends (`defer gw.Close()`).
- One `*Client` serves every goroutine. A WebSocket carries the requests of all of them on one socket; the listeners of
  `On` and `Subscribe` run on the goroutine that reads it, and must not block.
- Over `http(s)://` it keeps up to 256 free connections for each gateway (since 0.14.0), so many calls at once use them again.
- If a WebSocket drops, its pending operations fail with the code `transport`: connect again.
