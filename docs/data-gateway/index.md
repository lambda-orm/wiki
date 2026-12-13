# Data Gateway

![Data Gateway](images/overview.svg)

## Objective

Give applications, AI agents and people **governed access to the data of λORM schemas over the network**, by
configuration, without writing a backend for it.

A λORM schema already describes a domain (its entities, relations and rules) and where its data lives (one or many
databases of different engines). The Data Gateway publishes that schema so that:

- an **application** queries and writes it through a REST API (or a WebSocket connection), with the same lambda
  queries it would use in Node;
- an **AI agent** explores the domain and queries it through MCP, knowing the entities and the language;
- a **person** explores the schemas, reads each entity as a form, tries queries and draws diagrams in its IDE;

and so that **who can do what** is decided in one place, the same for all of them: each user has, in each schema, a
role of a view of λORM, which says what it reads and writes, the gateway adds to it its stages and actions, and every
change is audited.

## Scope

**What it does:**

- Serves **one or several λORM schemas** per instance, each at a route (`/iot/v1`, `/iot/v2`, `/accounts`).
- Exposes them by four data **transports**, each one only when it has a port: REST (`http`), MCP (`mcpHttp`,
  `mcpWebSocket`) and a JSON-RPC API over WebSocket (`webSocket`); and a fifth, `management`, for the IDE and the
  administration, kept on an internal network.
- Every operation of λORM: queries (`execute`, `plan`, `metadata`, `model`, `parameters`, `constraints`), scripts
  (several queries in one transaction), queued executions (Kafka), the schema and its model, and stages (export,
  import).
- **Authentication** (API key, bearer token, basic, the JWT of an identity provider), globally, per transport or per
  schema, and **authorization** by user: its [roles of the views of λORM](Security.md#roles) decide entities, rows and
  properties; the gateway adds stages and actions (`script`, `queue`, `stage.import`, …).
- **Administration** of the workspaces through `management`: schemas created, edited (as YAML or element by element)
  and removed, the variables of their connections, and the commands of the CLI (`push`, `pull`, `import`, …) with a
  preview, under permissions of their own; the schemas reload without restarting the gateway.
- **Isolation**: each schema runs in its own worker, with its own environment and connections; one that fails doesn't
  affect the others.
- **Audit** of writes, **metrics** (Prometheus), **health** (Kubernetes probes), limits (rate, concurrency, sizes,
  time).
- An **IDE** (its own image, reaching the gateway's `management` port): explorer, entity forms, query tabs with
  autocompletion, saved queries and diagrams of the domain.

**What it doesn't do:**

- It doesn't define the domain nor migrate the databases: that is the [schema](../schema/SchemaDefinition.md) and the
  [CLI](../clients/Cli.md) (`push`, `pull`, …).
- It doesn't accept SQL: only λORM queries, translated for each source.
- It doesn't replace your identity provider: who comes in is a [user](Security.md#users) of its configuration (a key,
  a password) or a token of your identity provider ([JWT / OIDC](Security.md#jwt)), and what each one may do, its
  [roles](Security.md#roles).
- Without the `workbench.write` action, the IDE keeps what is saved in each browser.

## Description

The Data Gateway is a Node application published as the Docker image
[`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node). It reads **one configuration file**
(`data-gateway.config.yaml`) that says where the schemas are, how they are exposed and who can use them; the schemas
themselves stay in their λORM workspaces (`lambdaORM.yaml`).

![Architecture](images/architecture.svg)

Inside, a **supervisor** starts and watches the workers. The **edge worker** listens on the ports of the transports,
authenticates each request and sends it, by a direct channel, to the **worker of the schema**, which checks the
role and its actions, runs the operation with λORM against its databases and audits it. A heavy query in one schema doesn't
slow down another; a schema whose database is down answers `503` and is retried, while the others keep working.

### Concepts

| Concept | What it is |
| --- | --- |
| **Schema** | a λORM workspace (a folder with `lambdaORM.yaml`): domain, sources, mappings, stages; served at a route |
| **Route** | where a schema is reached: `/iot/v1/execute`, `/iot/v1/mcp`, `ws://host/iot/v1`; a single schema can be at the root |
| **Transport** | a way in, on its own port: `http`, `mcpHttp`, `mcpWebSocket`, `webSocket`, and `management` (the IDE's) |
| **User** | a name with its **roles**, its context and its keys or password (or the claims of a token); the client sends its credential in each request |
| **Role** | in a schema, a role of a view of λORM (`crm.company`): what it reads and writes; the gateway adds its stages and its actions (`script`, `queue`, `stage.import`, `domain.write`, …); the administration has roles of its own (`roles`, `persist`, …) |
| **Stage** | a λORM scenario of a schema (which sources hold which entities); chosen with `options.stage` |
| **Worker** | where a schema runs: a thread or a process of its own; since 8.2.0 several (`runtime.workers`), each request going to the one with fewer in flight |

### A request, step by step

1. A client sends `POST /iot/v1/execute` with `X-Api-Key: …` and `{ "query": "Orders.filter(…)", "data": {…} }`.
2. The `http` transport finds the user (`agent`, whose role in `iot/v1` is `iot.reader`) and the schema `iot/v1`.
3. The schema's worker analyses the query: it only selects `Orders`, which its role reads.
4. λORM translates it for each source of the stage, runs it and joins the results.
5. The answer goes back as JSON. Had it written data, its role would have needed to write `Orders`, and the operation
   would have left an audit line.

## In this section

- [Getting started](GettingStarted.md): step by step, from an empty folder to the REST API, the IDE, MCP and WebSocket.
- [Configuration](Configuration.md): the configuration file, schemas, environment, runtime and every key.
- [Transports](Transports.md): the five transports (four of data and `management`, the IDE's), their routes and options.
- [REST API](Rest.md): every method of the `http` transport, with examples.
- [MCP](Mcp.md): the tools, resources and transports for AI agents.
- [WebSocket API](WebSocket.md): the JSON-RPC methods and the notifications.
- [Security](Security.md): authentication, users, roles and actions, audit, limits and errors.
- [Administration](Admin.md): the workspaces edited from the IDE, the commands, the concurrency.
- [UI](../ide/index.md): the IDE: connections, explorer, entity forms, queries, saved queries and diagrams.
- [Clients](../clients/index.md): Node, Go, Rust, C# and Java, [`dgw`](../clients/Cli.md) (the command line), and the OpenAPI document.
- [Operations](Operations.md): Docker, Kubernetes, health, metrics and logs.
- [Gateway on Rust](Rust.md): the same gateway on λORM written in Rust (experimental): what it serves and what not yet.
- [Change log](CHANGELOG.md)
