# Connection {#connection}

`Client::connect(connection, options)` connects to **one schema** of a Data Gateway and gives a `Client`. Every
operation is `async`. A `Client` can be cloned and used from several tasks: the clones share the connection.

```rust
use lambdaorm_gateway::{Client, Options};

let gw = Client::connect("http://localhost:8080/northwind", Options::new().api_key(std::env::var("GATEWAY_KEY")?)).await?;
// …
gw.close().await;
```

## The connection string {#connection-string}

The scheme of the URL chooses the transport:

| Connection string | Transport | `gw.transport()` |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`transports.http`) | `Transport::Http` (`http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 over WebSocket (`transports.webSocket`), with notifications | `Transport::WebSocket` (`ws`) |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) | `Transport::McpHttp` (`mcp+http`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, the legacy one | `Transport::McpSse` (`mcp+sse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP over WebSocket, not standard | `Transport::McpWebSocket` (`mcp+ws`) |

`transport.as_str()` (and `Display`) give the name in parentheses, as the other clients write it.

- The **path** is the route of the schema (`iot/v1`, after the `basePath` of the gateway if it has one). A URL without
  a schema (`http://localhost:8080`) is a connection to the root of the gateway: `general().schemas()` lists its
  schemas.
- The URL can carry `?timeout=<ms>` and `?stage=<stage>`; any other parameter is an error.
- A **credential in the URL is an error**: `user:pass@`, `?apiKey=`, `?token=`, `?password=`… The credential goes in
  the options, or in the environment.
- `Client::connect("", …)` takes the URL from `DATA_GATEWAY_URL`.

How to choose: **REST** is the default, stateless and easy to put behind a balancer; **WebSocket** keeps one connection
for many small requests (and is the one meant for notifications); **MCP** is the protocol of the agents of AI: the
client speaks it too, so a program can call the same tools an agent sees. Every operation of this section works the same
on the three, except where a page says otherwise ([Transports](../../data-gateway/Transports.md)).

## Authentication {#authentication}

`Options` is a builder: `Options::new()` and one method per option.

| `Options` | Environment | Sent as |
| --- | --- | --- |
| `.api_key(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>` |
| `.api_key_header(header)` | | the header of the API key, when the gateway uses another one |
| `.token(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `.token_fn(\|\| async { … })` | | `Authorization: Bearer <token>`, asked on every request (and on opening a WebSocket) |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic` (a gateway with local authentication of type `basic`) |

- An option given wins over its variable of the environment.
- A token (fixed or of `.token_fn`) goes before the user and password: with both, `Basic` is not sent.
- A user with a colon (`:`) is an error.
- Which credential the gateway takes, and what each role may do: [Security](../../data-gateway/Security.md).

```rust
// an API key of another header
let gw = Client::connect("http://localhost:8080/northwind",
    Options::new().api_key(std::env::var("GATEWAY_KEY")?).api_key_header("X-Northwind-Key")).await?;

// a user of the gateway and its password
let gw = Client::connect("https://gw.example.com/northwind",
    Options::new().basic("ana", std::env::var("ANA_PASSWORD")?)).await?;
```

### Tokens of an identity provider (JWT / OIDC) {#oidc}

With a gateway that validates the tokens of an identity provider ([JWT / OIDC](../../data-gateway/Security.md#jwt)),
`.token_fn` asks for the token when it is needed, so the token your provider's library refreshed is always the one
sent. The client has no OIDC flow of its own: the function gives the token. It is `Fn() -> Future<Output =
Result<String, String>>`, `Send + Sync + 'static`:

```rust
let gw = Client::connect("https://gw.example.com/northwind", Options::new().token_fn(|| async {
    // e.g. the access token your OIDC library keeps fresh
    std::env::var("TOKEN").map_err(|e| e.to_string())
})).await?;
```

Over WebSocket the token is asked once, on opening the socket.

## Options {#options}

| `Options` | Default | |
| --- | --- | --- |
| `.timeout(Duration)` | 30 s (`lambdaorm_gateway::DEFAULT_TIMEOUT`), or `?timeout=<ms>` | how long each operation can take before it fails with `ErrorCode::Timeout` |
| `.stage(stage)` | `?stage=` of the URL | the stage of every query, unless its options say another one |
| `.header(name, value)` | | any other header, on every request (and on the handshake of a WebSocket) |
| `.traceparent(\|\| …)` | the span of OpenTelemetry (feature `opentelemetry`) | the W3C context of the trace of each request ([below](#traceparent)) |
| `.truncated_rows()` | | MCP: a list cut at `mcp.maxRows` gives its cut rows (`{ rows, truncated, … }`) instead of the error `Truncated` |

### Stage, view and context {#stage-view-context}

The stage, the view (the `view.role` the user works with) and the context of a request go in the options of each
query, `QueryOptions`; the connection gives only a default stage. Its fields are `Option`s: fill the ones you need and
`..Default::default()` the rest.

```rust
use lambdaorm_gateway::QueryOptions;

let options = QueryOptions {
    stage: Some("default".into()),
    view: Some("shop.reader".into()),
    context: Some(serde_json::from_value(json!({ "tenant": "north" }))?),
    ..Default::default()
};
let rows = gw.execute("Orders.filter(p => p.customerId == id)", json!({ "id": "ALFKI" }), Some(&options)).await?;
```

- `stage`: `None`, the one of `.stage` (or `?stage=`), else the default of the role.
- `view`: one of the views of the schema the credential can use (`gw.schema().views()`); `None`, the first.
- `context`: only the keys the schema lets the client choose ([the context](../../data-gateway/Security.md#context)).

The repositories (`RepositoryOptions { stage, view }`) and the transactions (`TransactionOptions { stage, view }`) take
them too. All the options of a query: [Queries](Queries.md#options).

### The trace of each request {#traceparent}

`.traceparent(|| -> Option<String>)` gives the W3C `traceparent` of each request: the gateway (≥ 9.6) continues the
trace, and its log carries its id. Over HTTP (REST, MCP) it goes in the header `traceparent` (and in the handshake of a
WebSocket); over a WebSocket, in the `params._meta.traceparent` of each message. `None`, an empty value, one that is not
a valid header, or a function that panics send nothing: a trace never fails a request. The function takes no
arguments: read the current span of your tracing library in it.

```rust
let options = Options::new().traceparent(|| std::env::var("TRACEPARENT").ok());
```

**With OpenTelemetry nothing is written** (the feature `opentelemetry` of the crate, on `opentelemetry` 0.33): without
`.traceparent`, the client sends the span of `opentelemetry::Context::current()` (`active_traceparent()`): the one of a
future run `.with_context(cx)`, or of a span made current.

## The management address {#management}

The connection of this page is to a data port (`http`, `webSocket`, `mcpHttp`). The administration of the gateway
(workspaces, `lambdaORM.yaml`, `push`, `pull`, `build`…) is on another port, `management`, with its own sessions: the
module `admin` connects to it with `AdminClient::new("http://localhost:9090")?` ([Administration](Admin.md)).

## Lifecycle {#lifecycle}

- `connect` opens the transport: for WebSocket it opens the socket; for MCP it opens the session of MCP
  (`initialize`). A failure there is `ErrorCode::Transport` (or `Unauthorized`).
- `gw.close().await` closes the socket or the session of MCP. Call it once, when the program ends.
- One `Client` (and its clones) serves every task. A WebSocket carries the requests of all of them on one socket; the
  listeners of `on` and `subscribe` run on the task that reads it, and must not block.
- If a WebSocket drops, its pending operations fail with `ErrorCode::Transport`: connect again.
