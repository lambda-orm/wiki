# Connection {#connection}

`connect(connection, …)` connects to one schema of a gateway and gives a `Client`: a context manager that closes the
connection, safe to use from several threads.

```python
import os
from lambdaorm_gateway import connect

with connect("http://localhost:8080/northwind", api_key=os.environ["GATEWAY_KEY"]) as gw:
    print(gw.general.ping())
```

Without a connection string, `connect()` takes `DATA_GATEWAY_URL`. A connection string that is wrong raises
`ValueError`; a connection that fails (a WebSocket that doesn't open, the `initialize` of MCP), `GatewayError`.

## The connection string {#string}

The scheme chooses the transport:

| Connection string | Transport (`Transport`) | Port of the gateway |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`Transport.HTTP`) | `transports.http` |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 over WebSocket (`Transport.WEBSOCKET`) | `transports.webSocket` |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`Transport.MCP_HTTP`) | `transports.mcpHttp` |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, the legacy one (`Transport.MCP_SSE`) | `transports.mcpHttp` (with `legacySse`) |
| `mcp+ws://…`, `mcp+wss://…` | MCP over WebSocket, not standard (`Transport.MCP_WEBSOCKET`) | `transports.mcpWebSocket` |

The gateway serves the five ([Transports](../../data-gateway/Transports.md)); `mcp+sse` and `mcp+ws` since 9.8.

- The path is the **route of the schema** (`northwind`, `iot/v1`, after a `basePath` if the gateway has one). A gateway
  that serves one schema at its root takes `http://localhost:8080/`.
- The URL can carry `?timeout=<ms>` and `?stage=<stage>`. Any other option is an error.
- A credential in the URL (`user:pass@`, `?apiKey=`, `?token=`) is an error: it goes in the arguments of `connect`
  or in the environment.

`gw.transport` tells the transport of a connection: a `Transport`, a `str` enum whose value is its name as the other
clients write it (`http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`).

## Which transport {#choose}

| | REST | WebSocket | MCP |
| --- | --- | --- | --- |
| Queries, scripts, named queries, procedures, the schema, the stages | yes | yes | yes |
| [Interactive transactions](Transactions.md) | yes | yes | yes |
| [Reads in streaming](Streams.md) | yes (NDJSON) | yes (`query.stream`) | no: `UNSUPPORTED` |
| `general.schemas()` | yes | yes | no |
| A large list | whole | whole | cut at `mcp.maxRows`: `TRUNCATED` |
| Connection | a request per operation | one socket for every operation | a POST of JSON-RPC per operation |

REST is the default choice. WebSocket keeps one connection open, useful for many small operations. MCP is the
transport of AI agents: the client can use it, but a list is cut at the `mcp.maxRows` of the gateway (see
`truncated_rows` below).

## The credential {#auth}

| `connect(…)` | Environment | Sent as |
| --- | --- | --- |
| `api_key=` | `DATA_GATEWAY_API_KEY` | `X-Api-Key`, or the header of `api_key_header=` when the gateway uses another |
| `token=` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `token_fn=` | | `Authorization: Bearer <token>`: a function without arguments asked for the token on every request and on opening a WebSocket |
| `basic=(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic`; a token goes before them |

An argument given wins over the environment; `api_key=None`, `token=None` or `basic=None` leave out that variable of
the environment too. A token (`token` or `token_fn`) leaves out the user and the password; a `token_fn` replaces
`token`. A user with a colon is an error. How the gateway checks each one:
[Security](../../data-gateway/Security.md#authentication).

**An API key** (a key of a user of the gateway):

```python
gw = connect("http://localhost:8080/northwind", api_key="backend-demo-key")
```

**A user and its password** (a gateway with the local authentication of type `basic`):

```python
gw = connect("http://localhost:8080/northwind", basic=("ana", os.environ["ANA_PASSWORD"]))
```

**A token (JWT)** of an identity provider ([JWT](../../data-gateway/Security.md#jwt)). A fixed one with `token=`; one
that expires with `token_fn=`, asked before each request, so it can give the token refreshed. The client has no OIDC
flow of its own: the provider is yours (Authlib, MSAL, google-auth…).

```python
gw = connect("https://gateway.example.com/northwind", token_fn=lambda: tokens.access_token())   # your code
```

## The other arguments {#options}

| `connect(…)` | Default | |
| --- | --- | --- |
| `timeout=` | 30 s (`DEFAULT_TIMEOUT`), or `?timeout=<ms>` | the seconds each operation can take: past them, the code `TIMEOUT` |
| `stage=` | `?stage=` of the URL | the stage of every query, unless its options say another one |
| `headers=` | | any other header of every request (and of the handshake of a WebSocket) |
| `traceparent=` | the active span of OpenTelemetry | a function that gives the W3C context of the trace of each request; `""` for none |
| `truncated_rows=True` | `False` | MCP: a list cut at `mcp.maxRows` gives its cut rows (`{ rows, truncated, … }`) instead of the error `TRUNCATED` |

The **view** (the role the queries see) and the **context** go with each query, in its options (`QueryOptions(view=…,
context=…)`), or with a repository or a transaction: [Queries](Queries.md#options) and
[the role and the stage](../../data-gateway/Security.md#choice).

### The trace {#trace}

The gateway (≥ 9.6) continues the trace of the caller: its log and its `traceresponse` carry the same trace id. The
client asks `traceparent()` on every request and sends it in the header `traceparent` over HTTP (REST and MCP, and the
handshake of a WebSocket), and in `params._meta.traceparent` of each message over a WebSocket. A trace never fails a
request. **With OpenTelemetry nothing is written**: without `traceparent`, the client sends the one of the active span
when `opentelemetry-api` is installed (`pip install "lambdaorm-data-gateway-client[opentelemetry]"`, or already in the
application), so the spans of the gateway are under the application's. `active_traceparent()` gives it; a function that
gives `""` sends none.

## The root of the gateway {#root}

A connection without the route of a schema (`http://localhost:8080`) reaches the gateway itself:
`general.schemas()` lists its schemas and their state (REST and WebSocket).

```python
with connect("http://localhost:8080", api_key=key) as root:
    for schema in root.general.schemas():
        print(schema["path"], schema["status"])
```

## The management port {#management}

`Client` goes to the data ports. The `management` port (the API of `dgw` and the IDE) is another client,
`lambdaorm_gateway.admin.AdminClient`, with its own address: `AdminClient("http://localhost:9292")`
([Administration](Admin.md)).

## Lifecycle {#lifecycle}

- One `Client` per gateway and schema, shared by the whole program: it is safe from several threads. Its operations
  block the thread that calls them; from `asyncio`, run them with `asyncio.to_thread`.
- Over `http(s)://` the connections stay open and are used again (since 0.6.0; REST, MCP and the administration). They are of the process: up
  to 64 free for each host, for 30 seconds. A proxy of the environment is used as before.
- `with connect(…) as gw:` (or `gw.close()`) closes the socket of a WebSocket, or the session of MCP.
- Over a WebSocket, the listeners of `on` and `subscribe` run on the thread that reads the socket: they must not
  block ([Streams and files](Streams.md#notifications)).
- The client doesn't retry: an operation that fails raises a `GatewayError` ([Errors](Errors.md#retries)).
