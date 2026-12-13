# The Data Gateway on Rust

**data-gateway** is the Data Gateway on **λORM written in Rust**
([lambdaorm-rust](https://github.com/lambda-orm/lambdaorm-rust): the crates `lambdaorm`, `lambdaorm-base`, `expr3`,
`h3lp`) instead of `@lambdaorm/lib` on Node. It reads the same [configuration](Configuration.md), listens on the same
ports and serves the same transports, so the [IDE](../ide/index.md) and every [client](../clients/index.md) (Node, Go, Rust, C#,
Java, `dgw`) connect to either one without a change.

**It is experimental.** Its image is [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), from
9.0.0 (`docker pull flaviorita/data-gateway:9.0.1`; up to 8.2.1 that image was the gateway on Node, now
[`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node)), built from
`packages/data-gateway` of the [Data Gateway repository](https://github.com/lambda-orm/data-gateway); the crates of λORM
in Rust are not on crates.io yet. It already serves enough for the IDE to connect, browse and query a schema and edit its
`lambdaORM.yaml`, and for the clients and MCP; what it doesn't do yet is listed [below](#not-yet).

## Why

The same queries, a fraction of the time: λORM in Rust compiles a query 7 to 11 times faster, reads nested includes
without copying shared rows, spreads the reads of a level over several connections and decodes them on other cores.
A page of 10 000 customers with their orders, lines, parts and suppliers (2.7 million rows read, 690 MB of NDJSON)
takes **12 s** through the gateway on Node and **5.3 s** through the one on Rust. See
[Performance](../Performance.md#the-data-gateway-on-node-and-on-rust).

## What it serves

| Transport | What |
| --- | --- |
| `http` | `/schemas`, `/transports`, `/openapi.json`, `/doc`; per schema: `version`, `health`, `ping`, `whoami`, `typings`, `execute` (JSON with ETag, or [NDJSON](Rest.md#streaming) with `Accept: application/x-ndjson`), `plan`, `metadata`, `model`, `parameters`, `constraints`, `queries` and the [named queries](Rest.md#named-queries), `script`, the schema and its elements, `search`, `describe`, and the stages (`exists`, `export`, `import`) |
| `webSocket` | JSON-RPC 2.0 per schema, with the methods of the gateway on Node (`query.stream` with `query.rows` and `query.cancel`); the root answers `general.*` and `gateway.schemas`; the notifications `schema.statusChanged` and `workspace.changed`; the credential also in the subprotocols |
| `mcpHttp` | MCP Streamable HTTP, stateless, at `/{schema}/mcp`: the tools, resources and prompts of the gateway on Node |
| `management` | the routes of `http` behind a [session](Transports.md#sessions), `/sessions`, what the IDE needs of `/admin` (who you are, the workspaces, the `lambdaORM.yaml` read, validated and written with its version, files of `data/` and `src/`, variables, the state of the UI), `/observability` and the WebSocket of events |

Authentication `none` and `local` (an API key in a header, Bearer, Basic with plain passwords), and the
[authorization](Security.md) of `authorization.roles` and `users` and of `orm.schemas[].authorization.roles` with the
views and roles of λORM, as the gateway on Node does it. Every port comes from its variable (`port:
$DATA_GATEWAY_HTTP_PORT`), and a transport whose variable isn't defined is not exposed, as on Node.

## Differences with the gateway on Node

- **One process.** Every schema runs in the same process (one λORM each), not in workers: the variables of their `.env`
  and of `orm.schemas[].env` share one environment (a variable with different values in two schemas is warned about).
- **No state database.** Sessions, the state of the UI and the workbench live in memory: they are lost when it
  restarts.
- **What it doesn't support is warned about when it starts**: a section of the configuration it ignores says so in the
  log.

## Not yet {#not-yet}

| Area | Not yet |
| --- | --- |
| Transports | `mcpWebSocket`, the legacy SSE of MCP and stateful MCP; `subscribe` (501); `/metrics` and the traces (OTLP); `trustedProxies`, `rateLimit`, `server.maxConcurrent`, `server.maxStreams` and compression |
| Authentication | `jwt`; passwords hashed with scrypt; the expiry of keys; the administration of roles and users |
| Administration | creating and removing workspaces; the forms of the projects; the commands (`push`, `pull`, `migrate`…) with their preview; `build`; the history; saving the workbench; writing files |
| Runtime | `state` and `cluster` (everything in memory); `queue`, `outbox`, approvals, `files`, `cache`; watching the workspaces (only a write through `/admin` reloads a schema) |

## Run it

From a checkout of the Data Gateway repository, with a checkout of
[lambdaorm-rust](https://github.com/lambda-orm/lambdaorm-rust) next to it:

```bash
cd packages/data-gateway
cargo build --release
DATA_GATEWAY_CONFIG_PATH=../data-gateway-node/dev/data-gateway.config.yaml cargo run --release

scripts/docker-build.sh       # the image flaviorita/data-gateway:local
```

The configuration is mounted at `/config/data-gateway.config.yaml` (`DATA_GATEWAY_CONFIG_PATH`), as in the image on
Node. Two labs run both gateways side by side, each on its own ports, with one IDE connected to both:

| Lab | What |
| --- | --- |
| `lab/two-gateways` | Northwind in PostgreSQL, the two gateways from one configuration, and the IDE with a connection to each |
| `lab/tpch` | TPC-H (scale factor 1 or 10) in PostgreSQL 17, the two gateways, the IDE and Grafana (`npm run ide`) |
