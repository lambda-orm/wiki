# Node and Rust

The Data Gateway is the gateway on **λORM written in Rust**: the image
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) (from 9.0.0; 9.7.0 is the last one),
built from `packages/data-gateway` of the [Data Gateway repository](https://github.com/lambda-orm/data-gateway). It is
the gateway this wiki describes.

The gateway on **Node**, on [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib), is **archived**: its
image is [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) (its last version is
8.3.0; up to 8.2.1 it was published as `flaviorita/data-gateway`). It gets no new versions. `@lambdaorm/lib` and its
command line `@lambdaorm/cli` are deprecated too ([λORM](LambdaOrm.md#deprecated)).

## Why Rust

The same queries, a fraction of the time: λORM in Rust compiles a query 7 to 11 times faster, reads nested includes
without copying shared rows, spreads the reads of a level over several connections and decodes them on other cores.
A page of 10 000 customers with their orders, lines, parts and suppliers (2.7 million rows read, 690 MB of NDJSON)
takes **12 s** through the gateway on Node and **5.3 s** through the one on Rust. See
[Performance](../Performance.md#the-data-gateway-on-node-and-on-rust).

## Moving from the gateway on Node {#migration}

The gateway on Rust reads the same [configuration](Configuration.md), listens on the same ports and serves the same
transports, so the [IDE](../ide/index.md), [`dgw`](../clients/cli/index.md) and every [client](../clients/index.md) connect to
it without a change. The schemas (`lambdaORM.yaml`) and the queries don't change.

1. Change the image: `flaviorita/data-gateway-node:8.3.0` → `flaviorita/data-gateway:9.7.0`. The configuration is
   mounted at the same place, `/config/data-gateway.config.yaml` (`DATA_GATEWAY_CONFIG_PATH`), and the workspaces at
   `/workspace`; it runs as the user `1000`.
2. Start it and read its log: a section of the configuration it doesn't support yet is warned about
   (`"queue" is not supported by data-gateway yet: ignored`), never silently ignored. Each warning is a feature of the
   [list below](#not-yet).
3. The image has no `lambdaorm` command: the commands of a stage (`push`, `pull`, `import`, `migrate`…) run from the
   IDE ([Administration](../ide/Administration.md)) or with `dgw` (`dgw push`), through `management`; a role needs the
   action `ddl` for `push`, `drop` and `migrate`.
4. The state of the gateway (the sessions of `management`) is kept by default in SQLite, under
   `<orm.workspacePath>/.data-gateway/state.sqlite`; `state.source` puts it in PostgreSQL, MySQL, MariaDB, SQL Server or
   Oracle, so that several replicas share it.
5. The code generated for an application: `dgw build -l node` writes it for
   `@lambdaorm/data-gateway-client-node`, not for `@lambdaorm/lib` (and `-l java|kotlin|csharp|python|go|rust` for the
   other clients).

## Differences {#differences}

- **One process.** Every schema runs in the same process (one λORM each), not in workers: the variables of their `.env`
  and of `orm.schemas[].env` share one environment (a variable with different values in two schemas is warned about).
  `runtime` (workers, threads or processes) is ignored.
- **The state.** Only the sessions of `management` are in the database of the state; the state of the UI, the
  workbench and the history live in memory and are lost when it restarts.
- **Watching the workspaces.** A change of `lambdaORM.yaml` on disk is not picked up: a write through the
  administration (the IDE, `dgw`) reloads the schema.
- **New in Rust:** interactive transactions, procedures and functions of the databases (`/call`), the categories of the
  errors of the databases, the MCP of the administration, the test of the connections, and the code of a domain for
  every client language.

## Not yet {#not-yet}

What the gateway on Node did and the one on Rust (9.7.0) doesn't do yet:

| Area | Not yet |
| --- | --- |
| Transports | `mcpWebSocket`, the legacy SSE of MCP and stateful MCP; `subscribe` (it answers 501): the subscriptions to the changes of the data; `/metrics` (it answers an empty text) and exporting the traces (the context of a trace is continued, not exported); `trustedProxies`, `rateLimit`, `server.maxStreams` and compression |
| Security | the audit lines of the writes; the expiry of keys (`expiresAt`); the administration of roles and users (`/admin/roles`) |
| Administration | the forms of the projects of the application; the history; saving the workbench; writing files of `data/` and `src/` |
| Runtime | `queue` (queued executions, Kafka: 501), the dispatcher of the `outbox` (λORM still writes its events, and listeners work), approvals of writes, `files`, `cache`, `cluster`, `observability`, `metrics` |

CQRS with a [listener](../schema/SchemaExample-Listener.md) works on Rust; [CQRS with Kafka](../usage/CqrsKafka.md) and
the [subscriptions](Changes.md) are of the gateway on Node, not yet in Rust: the clients have `subscribe`, and the
gateway on Rust refuses it.

## Labs {#labs}

Two labs of the [Data Gateway repository](https://github.com/lambda-orm/data-gateway) run both gateways side by side,
each on its own ports, with one IDE connected to both:

| Lab | What |
| --- | --- |
| `lab/two-gateways` | Northwind in PostgreSQL, the two gateways from one configuration, and the IDE with a connection to each |
| `lab/tpch` | TPC-H (scale factor 1 or 10) in PostgreSQL 17, the two gateways, the IDE and Grafana (`npm run ide`) |
