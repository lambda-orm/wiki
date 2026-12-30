# Connection {#connection}

`connect(connection?, options?)` opens a connection to one schema of a gateway and gives a `DataGatewayClient`. The
scheme of the connection string chooses the transport; the credential and the rest go in the options, or in the
environment, never in the URL.

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('http://localhost:8080/', { apiKey: process.env.GATEWAY_KEY })
console.log(gateway.transportName)   // http
// … the queries
await gateway.close()
```

## The connection string {#connection-string}

`<scheme>://host[:port][/basePath]/<schema>[?timeout=<ms>&stage=<stage>]`

| Scheme | Transport | Port of the gateway |
| --- | --- | --- |
| `http://`, `https://` | REST | `transports.http` |
| `ws://`, `wss://` | JSON-RPC 2.0 over WebSocket | `transports.webSocket` |
| `mcp+http://`, `mcp+https://` | MCP Streamable HTTP | `transports.mcpHttp` |
| `mcp+sse://`, `mcp+sses://` | MCP HTTP+SSE, the legacy one | `transports.mcpHttp` (with `legacySse`) |
| `mcp+ws://`, `mcp+wss://` | MCP over WebSocket (not standard) | `transports.mcpWebSocket` |

- **The path** is the route of the schema (`northwind`, `iot/v1`), after the `basePath` of the gateway if it has one.
  A gateway that serves one schema at its root takes `http://localhost:8080/`. A connection to the root of a gateway
  with several schemas can still call `general.schemas()`, `general.version()` and `general.health()`.
- **`?timeout=<ms>`** and **`?stage=<stage>`** are the only parameters: any other is an error (`unknown option of the
  connection string`). The options of `connect` win over them.
- **A credential in the URL is an error**: `user:password@`, `?apiKey=`, `?token=`, `?password=`… The connection
  string can be logged or shown; the credential can't.
- Without a connection string, `connect()` takes `DATA_GATEWAY_URL`; without either, it throws.

`parseConnection(connection, options?, env?)` gives what `connect` would use (the transport, the URL, the headers, the
timeout, the stage) without connecting: useful to check a configuration in a test.

## Choosing a transport {#transports}

The API is the same on every transport; what changes is what each one can do:

| | REST `http://` | WebSocket `ws://` | MCP `mcp+http://`, `mcp+sse://`, `mcp+ws://` |
| --- | --- | --- | --- |
| `execute`, scripts, named queries, plan, metadata, schema, stages | yes | yes | yes |
| `stream()` | yes (NDJSON) | yes (`query.stream`) | no: `unsupported` |
| Interactive transactions | yes | yes | yes |
| `whoami()`, `typings()`, `queries()` | yes | gateway ≥ 9.6 | gateway ≥ 9.6 |
| `general.schemas()`, `files` | yes | yes | no: `unsupported` |
| Notifications, `on()`, `subscribe()` | no | yes | no |
| A list of more than `mcp.maxRows` rows | whole | whole | cut: the error `truncated` |
| Connection | one request per operation | one socket, opened by `connect` | `initialize` of MCP, sent by `connect` |

- **REST** is the default choice: stateless, every proxy and load balancer understands it, and `connect` sends
  nothing (the first request is the first operation).
- **WebSocket** keeps one connection: less overhead for many small queries, and its transaction belongs to the
  connection. `connect` opens the socket and fails if the gateway refuses it.
- **MCP** is the transport of AI agents: the same tools an agent sees ([MCP](../../data-gateway/Mcp.md)). A
  program uses it when the gateway only publishes MCP. A list cut at `mcp.maxRows` is an error by default (see
  `onTruncated`), so a program never gets incomplete data without knowing it.

## The credential {#authentication}

Which one the gateway takes is its [authentication](../../data-gateway/Security.md#authentication). The client
sends one of these:

**An API key**, as the header `X-Api-Key`, or the one `apiKeyHeader` names:

```ts
const gateway = await connect('http://localhost:8080/', { apiKey: process.env.GATEWAY_KEY })
const other = await connect('http://localhost:8080/', { apiKey: key, apiKeyHeader: 'X-Shop-Key' })
```

**A token** (a JWT of an identity provider: [JWT / OIDC](../../data-gateway/Security.md#jwt)), as
`Authorization: Bearer <token>`. A function gives it when it is needed: on every request of REST and of MCP over
HTTP, and on opening a WebSocket, so a token that expires can be refreshed. The client has no OIDC flow of its own: the
function asks the library of the identity provider.

```ts
const gateway = await connect('https://gateway.example.com/shop', {
	token: async () => (await idp.getAccessToken()).value   // asked on every request
})
```

**A user and its password**, as `Authorization: Basic` (a gateway with the authentication `local` of `type: basic`).
The user can't have a colon; a user without its password is an error. When there is also a token, the token goes and
the user doesn't.

```ts
const gateway = await connect('http://localhost:8080/', { user: 'basic-reader', password: process.env.GATEWAY_PASSWORD })
```

The same from the environment, which is the way to keep them out of the code:

| Option | Environment |
| --- | --- |
| — | `DATA_GATEWAY_URL`: the connection string when `connect()` gets none |
| `apiKey` | `DATA_GATEWAY_API_KEY` |
| `token` | `DATA_GATEWAY_TOKEN` |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` |

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

```ts
const gateway = await connect()   // DATA_GATEWAY_URL and DATA_GATEWAY_API_KEY
```

`whoami()` tells who the credential is for the gateway: `{ name, permissions, schema, scripts }`.

## The options {#options}

`ConnectOptions`, all optional:

| Option | Default | |
| --- | --- | --- |
| `apiKey` | `DATA_GATEWAY_API_KEY` | the API key |
| `apiKeyHeader` | `X-Api-Key` | the header of the API key, when the gateway uses another one |
| `token` | `DATA_GATEWAY_TOKEN` | a token, or a function that gives it (`() => string \| Promise<string>`) |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | a user of the gateway and its password (Basic) |
| `headers` | | any other header of every request (and of the handshake of a WebSocket) |
| `timeout` | `?timeout=`, or 30000 | the milliseconds an operation can take before it fails with the code `timeout` |
| `stage` | `?stage=` | the stage of every query, unless the options of the query say another one |
| `onTruncated` | `'error'` | MCP: a list cut at `mcp.maxRows` is the error `truncated`; `'return'` gives the cut result, `{ rows, truncated, … }` |
| `traceparent` | the active span of OpenTelemetry | a function that gives the W3C context of the trace of each request ([the trace](#trace)) |

The **stage** and the **view** (the role of the user) of each query go in its options too
([Queries](Queries.md#options)); a stage in `connect` is the default of every query, of a script, of a transaction and of
a repository.

The **timeout** is per operation: a request of REST or MCP, a message of a WebSocket, the opening of a WebSocket. For a
stream it is the wait for its first rows, not for the whole read.

## The trace {#trace}

`traceparent` is a function the client asks on every request, in the context of the caller. Its value (W3C Trace
Context) goes in the header `traceparent` over HTTP (REST, MCP, the handshake of a WebSocket) and in
`params._meta.traceparent` of each message over a WebSocket. The gateway (≥ 9.6) continues the trace, and its log
carries its trace id. When the function gives nothing, or throws, nothing is sent: a trace never fails a request.

**With OpenTelemetry nothing is written**: without `traceparent`, the client sends the one of the active span when
`@opentelemetry/api` is installed (an optional peer dependency, the one of the application's SDK), so the spans of the
gateway are under the application's. `activeTraceparent()` gives it; a function that gives nothing (`() => undefined`)
sends none.

## The management address {#management}

A `DataGatewayClient` reaches the data ports of the gateway (`http`, `webSocket`, `mcpHttp`). The `management` port
(the workspaces, the `lambdaORM.yaml`, the commands of λORM) has a client of its own, with its own session:
`createAdmin('http://localhost:9090')` ([Administration](Admin.md)).

## Lifecycle {#lifecycle}

- **One connection for the application**, opened once and shared: a `DataGatewayClient` can run many operations at
  once, on any transport. The [first program](index.md#step-by-step) opens it the first time it is needed.
- **Over `http(s)://` the calls keep their connections open** (`node:http`, since 0.14.0). They still go by `fetch` for a stream, to follow
  a redirection, with `NODE_USE_ENV_PROXY`, and when the program changed `fetch` or its dispatcher (a proxy, its certificates, a mock of the
  tests). An instrumentation of OpenTelemetry sees them as calls of `http`.
- **`close()`** ends it: it closes the socket of a WebSocket, and ends the session of MCP when the server kept one (REST holds nothing). Close it when
  the application ends.
- **A WebSocket that closes is not opened again**: the operations fail with the code `transport` (`the connection was
  closed`), and the operations that were waiting too. The application connects again:

```ts
import { connect, DataGatewayClient, GatewayError } from '@lambdaorm/data-gateway-client-node'

let client: Promise<DataGatewayClient> | undefined

export const gateway = (): Promise<DataGatewayClient> =>
	(client ??= connect('ws://localhost:8083/', { apiKey: process.env.GATEWAY_KEY }).catch(error => { client = undefined; throw error }))

export const execute = async <T>(query: string, data?: unknown): Promise<T> => {
	try {
		return await (await gateway()).execute<T>(query, data)
	} catch (error) {
		if (error instanceof GatewayError && error.code === 'transport') client = undefined   // the next call connects again
		throw error
	}
}
```

- `transportName` says the transport of the connection: `http`, `ws`, `mcp+http`, `mcp+sse` or `mcp+ws`.
