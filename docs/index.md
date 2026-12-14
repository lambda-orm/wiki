# λORM Data Gateway

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Your data, one model, every channel: REST, MCP and WebSocket, by configuration.**

The Data Gateway publishes the schemas of [λORM](data-gateway/LambdaOrm.md) over the network. You describe your
**domain** once (entities, relations, rules) and where its data lives (one or several databases of different engines);
the gateway serves it to applications, AI agents and people, with users and roles, and no backend to write:

- an **application**, in any language, queries and writes it through a REST API or a WebSocket connection, with the
  [clients](clients/index.md) of the gateway (Node.js, Java, C#, Python, Go, Rust) or plain HTTP;
- an **AI agent** explores the domain and queries it through [MCP](data-gateway/Mcp.md), with the role of its user,
  never more;
- a **person** explores the schemas, reads each entity as a form, writes queries and draws diagrams in the
  [IDE](ide/index.md), and runs them from a terminal or a pipeline with [`dgw`](clients/cli/index.md).

## One query language {#query-language}

A query is a **lambda expression** over the domain: the code you would write over an array of objects, with the
relations followed by their name. The orders of the customers of a country, with the name of the customer and the
lines of each order with their product, the newest first:

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

- **Simple.** No SQL in strings and no joins to write: `p.customer.country` follows a relation, and the join is
  deduced from the schema. The same query in Prisma, SQLAlchemy, Entity Framework Core or Hasura is longer
  ([Comparison](data-gateway/Comparison.md)).
- **One language for every client language and transport.** The query is a text, and the same text runs from the
  client libraries of Node.js, Java, Python, Go, C# and Rust, from [`dgw`](clients/cli/index.md), from plain HTTP
  (the [REST API](data-gateway/Rest.md), or [WebSocket](data-gateway/WebSocket.md)) and from [MCP](data-gateway/Mcp.md)
  for AI agents.
- **Fast.** It is compiled once and kept; the database does the filters, joins, grouping and pages; a relation is one
  query per level, never one per row; a large read goes as a stream ([Performance](Performance.md)).
- **Over any database, or several.** λORM, the engine inside the gateway, turns it into SQL, into an aggregation
  pipeline of MongoDB, or into calls to an API, even when the entities of one query live in **different sources**.

The dialects of λORM, by kind (the `dialect:` of a source):

| Kind | Dialects |
| --- | --- |
| Relational SQL (server) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`; `DB2`, `DB2zOS`, `DB2iSeries`, `Informix`, `Firebird`, `MaxDB`, `Virtuoso`, `CrateDB`; in the cloud: `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analytical, data warehouse | `Greenplum`, `Exasol`, `Vertica`, `Teradata`, `SapHana`, `Netezza`, `Databricks`, `Ocient`, `Kylin` |
| Embedded | `SQLite` (alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`, `Derby`, `Access`, `Dbf` |
| Distributed columnar (CQL) | `Cassandra`, `ScyllaDB` |
| Time series | with SQL: `TimescaleDB`, `GreptimeDB`, `DolphinDB`; over HTTP: `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream` |
| Documents | with the MongoDB protocol: `MongoDB`, `FerretDB`, `CosmosDB` (its MongoDB API); over HTTP: `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Key-value | `Redis`, `Valkey`, `Etcd` |
| Text search | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc` |

**λORM and the Data Gateway are written in Rust**: one binary in the Docker image
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), with λORM inside.

![Data Gateway](data-gateway/images/architecture.svg)

## Why the Data Gateway

- **One model, any database.** Queries talk about `Orders` and `Customers`, not about tables, dialects or where each
  entity is stored. The same domain on one SQLite in development and over three engines in production is a matter of
  [stages](schema/SchemaExample-MultiplesStages.md), not of code.
- **One query across several databases.** Orders in MongoDB, customers in PostgreSQL, products in MySQL: one query,
  one result. λORM splits it per source and joins the results, with one query per relation, never one per row.
- **One query language, every client.** The same text from Node.js, Java, Python, Go, C# and Rust, from `dgw`, from
  HTTP and from MCP; the IDE and the typed clients complete it ([why it matters](queries/Query-Language.md#javascript-over-your-domain)).
- **Every channel, one set of roles.** REST (with OpenAPI), WebSocket (JSON-RPC) and MCP serve the same schemas with
  the same [roles of the views of λORM](data-gateway/Security.md#roles): an agent whose role only reads can query,
  never write, by any transport.
- **Several schemas per instance**, each at its own route (`/crm`, `/iot/v2`), with its own variables and connections.
- **Administration without a restart.** The schemas are edited from the IDE or `dgw` (as YAML or element by element),
  and the commands of λORM (`push`, `pull`, `import`, `migrate`…) run after a preview of what they will do.
- **Fast, in Rust.** λORM and the gateway are written in Rust: a query compiled once, the work done by the database,
  one query per relation, streams with the memory of one batch ([Performance](Performance.md)).

See the [features](Features.md) for a complete list.

## Architecture

![Inside the Data Gateway: the layers of the gateway (ports and adapters), one λORM per schema, and its components](data-gateway/images/internals.svg)

The gateway reads **one configuration file** (`data-gateway.config.yaml`) that says where the schemas are, how they
are exposed and who can use them; each schema stays in its λORM workspace (a folder with its `lambdaORM.yaml`). Each
transport listens only when it has a port. A request comes in by a transport, is authenticated, reaches the schema of
its route and is checked against the role of its user there; then λORM translates the query for each source of the
stage, runs it and joins the results.

### Inside {#inside}

The Data Gateway and λORM are **written in Rust**: one binary (on `axum` and `tokio`), without a runtime to install.

- **Clean architecture, ports and adapters.** The gateway and λORM are split the same way: the **domain** (the
  configuration, the users and roles, the schema, the types of queries and sentences), the **application** (the use
  cases: execute, stream, transactions, scripts, the administration) and the **infrastructure** (the adapters: the
  transports in, the connections out). The application only talks to ports: a transport or a database is an adapter
  behind one, and adding one doesn't touch the rest.
- **SOLID.** Each component has one responsibility and depends on abstractions, not on a database or a transport: a
  new dialect, transport or credential is a new implementation of a port, not a change of the ones there.
- **One λORM per schema.** Each schema the gateway serves loads its own λORM from its workspace (`lambdaORM.yaml`),
  with its own variables and connection pools: schemas are isolated from each other and are reloaded one by one.
- **The dialects are configuration.** Each dialect is a YAML file that extends the one of its family (SQL, NoSQL,
  Http): its reserved words, its types, the templates of its DDL and DML, its operators and functions. A new database
  of a known family is mostly a new YAML; the adapter of its connection is the only code.
- **The query, step by step.** `expr3` parses and types the lambda; λORM plans it per source, writes the sentence of
  each dialect, runs them (in parallel when they can) and joins the results in memory.

The components:

| Component | What it does |
| --- | --- |
| `data-gateway` | the gateway: the transports (REST, WebSocket, MCP, management), the security, the administration, the schemas it serves |
| `lambdaorm` | the engine: the query language, the plans, the dialects, the execution and the connections to each source |
| `lambdaorm-base` | the schema (domain, mapping, sources, stages, views) and the types of queries and sentences |
| `expr3` | the expressions: parse, type and evaluate the lambdas |
| `typ3s` | the types of the data: infer, describe and validate them |
| `h3lp` | dynamic values and helpers shared by the others |

### Concepts

| Concept | What it is |
| --- | --- |
| **Schema** | a λORM workspace (a folder with `lambdaORM.yaml`): domain, sources, mappings, stages, views; served at a route |
| **Route** | where a schema is reached: `/iot/v1/execute`, `/iot/v1/mcp`, `ws://host/iot/v1`; a single schema can be at the root |
| **Transport** | a way in, on its own port: `http`, `mcpHttp`, `webSocket`, and `management` (the administration, for the IDE and `dgw`) |
| **User** | a name with its **roles** and its keys or password (or the claims of a token); the client sends its credential in each request |
| **Role** | in a schema, a role of a view of λORM (`shop.reader`): what it reads and writes; the gateway adds its actions (`script`, `transaction`, `stage.import`, `ddl`, …) |
| **Stage** | a λORM scenario of a schema (which sources hold which entities); chosen with `options.stage` |

### A request, step by step

1. A client sends `POST /iot/v1/execute` with `X-Api-Key: …` and `{ "query": "Orders.filter(…)", "data": {…} }`.
2. The `http` transport finds the user (`agent`, whose role in `iot/v1` is `iot.reader`) and the schema `iot/v1`.
3. The query only selects `Orders`, which its role reads.
4. λORM translates it for each source of the stage, runs it and joins the results.
5. The answer goes back as JSON (or NDJSON, in streaming). Had it written data, its role would have needed to write
   `Orders`.

What it doesn't do: it doesn't accept SQL, only λORM queries, translated for each source; and it doesn't replace your
identity provider: a user is a key or a password of its configuration, or a token of your provider
([JWT / OIDC](data-gateway/Security.md#jwt)).

## Quick start

With Docker (and Docker Compose), the northwind example of [Getting started](data-gateway/GettingStarted.md):
PostgreSQL, the gateway and its IDE.

```sh
mkdir -p northwind/workspace && cd northwind
W=https://lambda-orm.github.io/wiki/data-gateway/northwind
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/data.json
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
docker compose up -d
```

Create the tables with [`dgw`](clients/cli/index.md#install) and import the data:

```sh
export BACKEND_KEY=backend-demo-key
dgw profile set northwind --url http://localhost:8080 --admin-url http://localhost:9090 --api-key-env BACKEND_KEY
dgw profile use northwind && dgw login
dgw push --schema /
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: $BACKEND_KEY" \
  -H "Content-Type: application/json" -d @data.json
```

And query it, from anywhere:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])", "data": {"minPrice": 50}}'
```

The IDE is at `http://localhost:8090`. The guide explains each step, MCP and WebSocket:
[Getting started](data-gateway/GettingStarted.md).

## The same query, from everywhere

The expression `Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])` is the same in every channel.

### A client of the gateway

One API over REST, WebSocket and MCP, the transport chosen by the scheme of the URL, in
[Node.js](clients/node/index.md), [Java](clients/java/index.md), [C#](clients/csharp/index.md), [Python](clients/python/index.md),
[Go](clients/go/index.md) and [Rust](clients/rust/index.md). In Node.js:

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('ws://gateway:8083/northwind', { apiKey: key })
const products = await gateway.execute('Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])', { minPrice: 50 })
```

### The command line

[`dgw`](clients/cli/index.md), for terminals, scripts and pipelines:

```sh
dgw execute 'Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])' --var minPrice=50 -o table
```

### REST, from any language

See [REST API](data-gateway/Rest.md); the OpenAPI document is at `/openapi.json`.

```python
import requests

products = requests.post("http://gateway:8080/northwind/execute", headers={"X-Api-Key": key}, json={
    "query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])",
    "data": {"minPrice": 50},
}).json()
```

### AI agents

The gateway speaks [MCP](data-gateway/Mcp.md): an agent explores the domain and queries it with the role of its user.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *"Which products cost more than 50?"*: the agent reads the domain of the schema from the tools and calls
> `orm_execute` with `Products.filter(p => p.price > 50).map(p => [p.name, p.price])`. With a role that only reads,
> it can't change anything.

### The IDE

The [IDE](ide/index.md), in the browser or as a [desktop app](ide/Download.md): connect to gateways, browse the
schemas, read each entity as a form, write queries with autocompletion, draw diagrams and administer the schemas.

![The IDE of the Data Gateway](ide/images/ide-query.png)

## One query, three databases

A stage that keeps the catalog in MySQL, the customers in PostgreSQL and the orders in MongoDB:

```yaml
stages:
  - name: default
    sources:
      - name: Catalog                                   # MySQL
        condition: entity.in(["Categories","Products"])
      - name: Crm                                       # PostgreSQL
        condition: entity.in(["Address","Customers"])
      - name: Ordering                                  # MongoDB
        condition: entity.in(["Orders","Orders.details"])
```

The application doesn't know it. It asks for the orders of a customer with the name of the customer and, for each
line, the product and its category:

```typescript
Orders
  .filter(p => p.customerId == customerId)
  .include(p => [
    p.customer.map(c => c.name),
    p.details
      .include(d => d.product.include(pr => pr.category.map(c => c.name)).map(pr => pr.name))
      .map(d => [d.quantity, d.unitPrice])
  ])
```

and `plan` shows what λORM will run, without running it (abridged):

```text
Orders            MongoDB     Ordering   aggregate [{ $match: { CustomerID: … } }, { $project: … }]
├─ Customers      PostgreSQL  Crm        SELECT c.CompanyName AS "name", … FROM Customers c WHERE c.CustomerID IN ($1)
└─ Orders.details MongoDB     Ordering   aggregate [{ $unwind: … }, { $match: { OrderID: { $in: … } } }, …]
   └─ Products    MySQL       Catalog    SELECT p.ProductName AS name, … FROM Products p WHERE p.ProductID IN (?)
      └─ Categories MySQL     Catalog    SELECT c1.CategoryName AS name, … FROM Categories c1 WHERE c1.CategoryID IN (?)
```

**One query per relation, never one per row:** each level reads the keys of the level above with an `IN`. The result
is one JSON tree, as if everything were in one database. See [include](queries/Include.md) and the
[lab of several sources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources).

## Governed access

```yaml
authorization:
  users:
    agent:   { roles: [ northwind.shop.reader ],  keys: [ { name: agent,   value: $AGENT_KEY } ] }
    backend: { roles: [ northwind.shop.backend ], keys: [ { name: backend, value: $BACKEND_KEY } ] }
authentication:
  adapter: local
  type: apikey
transports:
  http:       { port: 8080 }    # REST, OpenAPI
  mcpHttp:    { port: 8081 }    # AI agents
  management: { port: 9090 }    # the administration, for the IDE and dgw (internal network only)
```

- The same roles on every transport: what each one reads and writes is the [role of λORM](schema/Roles.md) of its
  view, which can also filter rows and mask properties; the gateway adds the actions (`script`, `transaction`,
  `stage.import`, `ddl`…).
- Every port comes from the configuration (or a variable): a transport without a port is not exposed.
- Health probes for Kubernetes, and the context of a W3C trace continued in each request
  ([Operations](data-gateway/Operations.md)).

## The ecosystem

| Project | Published as | What it is |
| --- | --- | --- |
| [Data Gateway](data-gateway/GettingStarted.md) | Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | the gateway in Rust, with [λORM](data-gateway/LambdaOrm.md) inside: the schemas over REST, MCP and WebSocket |
| [Data Gateway IDE](ide/index.md) | Docker [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) · [desktop: Linux, Windows, macOS](ide/Download.md) | the IDE of the gateways: connections, explorer, queries, diagrams, administration |
| [dgw](clients/cli/index.md) | [binaries for Linux, Windows, macOS](Downloads.md#dgw) · `go install` | the command line of a Data Gateway: terminals, scripts and pipelines |
| [Clients](clients/index.md) | npm, Maven Central, NuGet, PyPI, the Go proxy, crates.io ([Downloads](Downloads.md#clients)) | the client of a Data Gateway in Node.js, Java (and JPA), C#, Python, Go and Rust: one API over REST, WebSocket and MCP |
| [UI components](ide/Embedding.md) | [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) | React components: the query editor, results, explorer and diagrams |

Everything to install or download, in one page: [Downloads](Downloads.md). The source of the gateway, its IDE, its
clients and `dgw` is in [github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).

## Where to go next

| I want to… | Start here |
| --- | --- |
| run a gateway on a database, step by step | [Getting started](data-gateway/GettingStarted.md) |
| explore and administer the schemas from a browser or the desktop | [IDE](ide/index.md) |
| use the gateway from my code or a terminal | [Clients](clients/index.md) |
| learn the query language | [Queries](queries/Query-Language.md) |
| define the domain, the sources and the stages | [Schema](schema/Schema.md) |
| see complete examples, for each client | [Usage](usage/Usage.md) and the [labs](labs/index.md) |
| configure, secure and deploy the gateway | [Configuration](data-gateway/Configuration.md), [Security](data-gateway/Security.md), [Operations](data-gateway/Operations.md) |

## In this section

- [Getting started](data-gateway/GettingStarted.md): from an empty folder to the REST API, the IDE, MCP and WebSocket.
- [Features](Features.md): everything the gateway and λORM do, with links.
- [λORM](data-gateway/LambdaOrm.md): the engine inside the gateway: the query language, the schema, the dialects.
- [Configuration](data-gateway/Configuration.md): the configuration file, schemas, environment and every key.
- [Transports](data-gateway/Transports.md): the transports, their routes and options.
- [REST API](data-gateway/Rest.md), [MCP](data-gateway/Mcp.md), [WebSocket API](data-gateway/WebSocket.md).
- [Security](data-gateway/Security.md): authentication, users, roles and actions, limits and errors.
- [Administration](data-gateway/Admin.md): the workspaces edited from the IDE and `dgw`, the commands.
- [Operations](data-gateway/Operations.md): Docker, Kubernetes, health and logs.
- [Comparison](data-gateway/Comparison.md): λORM and the Data Gateway against ORMs and data gateways of the market.
- [Performance](Performance.md), [Downloads](Downloads.md), [Change log](data-gateway/CHANGELOG.md).

## Community

Questions, ideas and feedback are welcome in [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions) and
on [Discord](https://discord.com/invite/yXT6XBX2); issues and pull requests in
[github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).
