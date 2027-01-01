# Connection {#connection}

A `GatewayClient` is a connection to **one schema** of a Data Gateway. `GatewayClient.connect(url, options)` opens it;
`close()` ends it. Everything else (queries, scripts, transactions, the schema) goes through it.

```java
import io.github.lambdaorm.gateway.GatewayClient;
import io.github.lambdaorm.gateway.GatewayOptions;
import java.time.Duration;

GatewayOptions options = GatewayOptions.builder()
	.apiKey(System.getenv("SHOP_API_KEY"))
	.timeout(Duration.ofSeconds(10))
	.build();
try (GatewayClient gw = GatewayClient.connect("http://localhost:8080/northwind", options)) {
	System.out.println(gw.transport());          // http
	System.out.println(gw.general().version());  // VersionInfo[version=9.53.0]
}
```

| | |
| --- | --- |
| `GatewayClient.connect(url, options)` | opens a connection; `options` null is `GatewayOptions.defaults()` (the credential of the environment) |
| `GatewayClient.connect(url)` | the same, with the credential of the environment |
| `GatewayClient.connect(null)` | the URL of `DATA_GATEWAY_URL` |
| `gw.transport()` | the `Transport` of the connection: `HTTP`, `WEBSOCKET`, `MCP_HTTP`, `MCP_SSE`, `MCP_WEBSOCKET` (`text()`: `http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`) |
| `gw.close()` | closes the socket or the MCP session; with `try (…)` |

## The connection string {#connection-string}

The scheme of the URL chooses the transport; the path is the route of the schema.

| Connection string | Transport of the gateway |
| --- | --- |
| `http://host:8080/northwind`, `https://…` | REST API (`transports.http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 over WebSocket (`transports.webSocket`), with notifications |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, the legacy one (`transports.mcpHttp` with `legacySse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP over WebSocket (`transports.mcpWebSocket`, not standard) |

- **The path** is the route of the schema (`northwind`, `iot/v1`), after the `basePath` of the gateway if it has one
  (`https://api.example.com/data/iot/v1`). A URL without a schema (`http://host:8080`) is the root of the gateway: what
  `general().schemas()` reads ([Queries](Queries.md#gateway)).
- **Its options**: `?timeout=<ms>` (the time of each operation) and `?stage=<stage>` (the stage of every query). Any
  other option is an error.
- **No credential in the URL**: `user:password@`, `?apiKey=`, `?token=` (and `key`, `password`, `secret`…) are an
  error `INVALID` that says where to put it. The credential goes in the options or in the environment.

The gateway serves `http`, `webSocket`, `mcpHttp` (Streamable HTTP, and the legacy SSE of MCP with `legacySse`) and
`mcpWebSocket`; the legacy SSE and `mcpWebSocket` since 9.8. The ports are those of its configuration ([Transports](../../data-gateway/Transports.md)).

### Which transport {#which-transport}

The API is the same on every transport, and the same query gives the same result, and the same error the same code.
What changes:

| | REST (`http`) | WebSocket (`ws`) | MCP (`mcp+http`) |
| --- | --- | --- | --- |
| When | the default: one request per operation, any proxy, any replica | one connection for everything; notifications | the tools of the schema, as an agent sees them |
| `connect` | opens nothing: the first operation is the first request | opens the socket (a handshake with the headers) | opens the MCP session (`initialize`) |
| `stream` | yes (NDJSON) | yes (`query.stream`) | `UNSUPPORTED` |
| `on`, `subscribe` | `UNSUPPORTED` | yes | `UNSUPPORTED` |
| `general().schemas()`, `files()` | yes | yes | `UNSUPPORTED` |
| `whoami`, `queries`, `schema().typings()` | yes | gateway ≥ 9.6 | gateway ≥ 9.6 (`queries` lists the tools `query_<name>`) |
| A list cut at `mcp.maxRows` | — | — | the error `TRUNCATED`, or its rows with `truncatedRows()` |
| Compression | `Accept-Encoding: gzip` (a gateway with `server.compression`) | — | — |

REST asks for its answers compressed with gzip (the JDK has no brotli) and uncompresses them.

## Credentials {#credentials}

The gateway knows who calls by a header ([Authentication](../../data-gateway/Security.md#authentication)). The
client takes it from the options or, when they don't say it, from the environment:

| `GatewayOptions.builder()` | Environment | Sent as |
| --- | --- | --- |
| `.apiKey(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>`, or the header of `.apiKeyHeader(name)` when the gateway uses another one |
| `.token(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `.tokenSupplier(() -> …)` | | `Authorization: Bearer <token>`, asked on every request (and on opening a WebSocket) |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic …`: a user of the gateway and its password (local authentication of type `basic`) |

A token (fixed or supplied) goes before a user and password: with both, the request carries the token. A user with
a colon is an error.

**An API key** is the usual credential of a backend:

```java
GatewayOptions.builder().apiKey(System.getenv("SHOP_API_KEY")).build()
```

**A token of an identity provider** (JWT, OIDC: [Tokens](../../data-gateway/Security.md#jwt)) expires: give a supplier
that answers the token of the moment, refreshed by your library of OAuth. It is asked on the thread that calls, before
each request; if it throws, the operation fails with `TRANSPORT`.

```java
GatewayOptions.builder().tokenSupplier(() -> tokens.current().accessToken()).build()
```

**A user and its password**:

```java
GatewayOptions.builder().basic("ana", System.getenv("ANA_PASSWORD")).build()
```

## The options of a connection {#options}

| `GatewayOptions.builder()` | Default | |
| --- | --- | --- |
| `.apiKey(key)`, `.apiKeyHeader(header)`, `.token(token)`, `.tokenSupplier(supplier)`, `.basic(user, password)` | the environment | the credential (above) |
| `.header(name, value)` | | another header of every request (and of the handshake of a WebSocket); it goes after the credential, so it can replace it |
| `.timeout(duration)` | `?timeout=` of the URL, else 30 s (`GatewayOptions.DEFAULT_TIMEOUT`) | how long each operation can take before it fails with `TIMEOUT` |
| `.stage(stage)` | `?stage=` of the URL, else the one the gateway chooses | the stage of every query, unless its options say another one |
| `.truncatedRows()` | off | MCP: a list cut at the `mcp.maxRows` of the gateway gives its rows (`{ rows, truncated, … }`) instead of the error `TRUNCATED`. Off by default: a program never gets incomplete data without knowing it |
| `.traceparent(supplier)` | the current span of OpenTelemetry | the context of the trace of each request ([below](#trace)) |
| `.httpClient(client)` | one of the connection, HTTP/1.1 | the `java.net.http.HttpClient` of REST, MCP and the WebSockets: a proxy, an `SSLContext`, an executor of your own |
| `.objectMapper(mapper)` | the one of the client, which knows `java.time` | (0.12.0) a mapper of Jackson of your own, to read and write your classes |
| `.sharedObjects()` | only the records | (0.12.0) an object that is in several rows is one in all of them ([How the rows arrive](Queries.md#rows)) |
| `.build()` | | the options |

`GatewayOptions.defaults()` is `builder().build()`: the credential of the environment and nothing else.

## Stage, view and context {#stage-view}

A user of the gateway works with **one** of its roles (its *view* of the schema) and a stage of that role
([The role and the stage of a request](../../data-gateway/Security.md#choice)). Without asking, the gateway chooses
them: the first role by name and the first stage of that role. To ask for others:

- **The stage**: `GatewayOptions.builder().stage("prod")` for the whole connection, `?stage=prod` in the URL, or
  `new QueryOptions().stage("prod")` for one query.
- **The view** (a `view.role` of the schema): `new QueryOptions().view("shop.seller")` for one query, or
  `RepositoryOptions.view("shop.seller")` for a repository. A view that is not one of the user's roles changes nothing.
- **The context**: `new QueryOptions().context(Map.of("locationId", 7))`, the keys the schema lets a client choose
  ([The context](../../data-gateway/Security.md#context)) (gateway ≥ 9.8).

`gw.whoami()` says the role and the stage the gateway chose, and those the credential may choose; `gw.schema().views()`
lists the views it can use ([Queries](Queries.md#gateway)).

## The trace {#trace}

`traceparent(supplier)` sends the W3C context of the trace with each request: over HTTP in the header `traceparent`
(and in the handshake of a WebSocket), over a WebSocket in the `params._meta.traceparent` of each message. The gateway
(≥ 9.6) continues it: its log and its `traceresponse` carry the trace id. The supplier is asked on the thread that
calls; null or empty sends nothing, and a supplier that fails never fails the request. **With OpenTelemetry nothing is
written**: without `traceparent(…)`, the client sends the one of `Span.current()` when `opentelemetry-api` is on the
class path (an optional dependency, the application's), so the spans of the gateway are under the application's.
`GatewayOptions.activeTraceparent()` gives it.

## Threads and lifecycle {#lifecycle}

- A `GatewayClient` is safe to use from several threads. Open one per schema and keep it: over REST it holds no
  connection of its own (the `HttpClient` pools them); over WebSocket and MCP it is one socket or one session for all.
- The operations block until the gateway answers or the timeout runs out. With virtual threads (Java 21) as many
  calls at once as you need: the WebSocket transport locks with `ReentrantLock`, so a virtual thread waiting doesn't
  pin its carrier.
- The listeners of `on` and `subscribe` run on the thread that reads the socket: they must not block
  ([Streams](Streams.md#notifications)).
- Over `http://`, without a proxy or an `HttpClient` of yours, the requests of up to 16 KB go on sockets the client keeps open (since 0.12.0):
  a read by key takes about half the time. The others go by `java.net.http`.
- `close()` closes the socket or the MCP session (try-with-resources). An open `Transaction` or `RowStream` should
  be closed first.

## The management address {#management}

The `management` port of the gateway (sessions, workspaces, commands, `build`) is not a schema: it has its own client,
`AdminClient`, with its own URL (`http://host:9292`) and a session ([Administration](Admin.md)).
