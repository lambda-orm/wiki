# λORM Data Gateway

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: Elastic 2.0](https://img.shields.io/badge/License-Elastic%202.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**One access point to the data of the organization, for every service and every AI agent.**

The Data Gateway is a **service that stands between those who use the data and the databases that hold it**. Services
written in any language, AI agents and people don't connect to the databases: they call the gateway, over REST,
WebSocket or [MCP](data-gateway/Mcp.md), and see **one domain** (`Customers`, `Orders`, `Products`) without knowing
which database keeps each entity, its dialect or its credentials. The gateway decides, in one place, who sees and
changes what, translates each query for each source and gives back the result.

![The Data Gateway between the services and AI agents that use the data and the databases and APIs that hold it](data-gateway/images/position.svg)

In the example, a Java service, a Go service, a web app and a report in C# use the REST and WebSocket APIs, and two AI
agents use MCP. None of them has a connection to PostgreSQL, SQL Server, Oracle, MongoDB or the shipping API: only the
gateway does. For them it is a black box with a domain inside.

Inside, the gateway runs [λORM](data-gateway/LambdaOrm.md), its engine: λORM turns each query of the domain into
the queries of each source, joins their results and applies the views and roles. Its query language, its schemas and
its dialects are documented in this wiki: [Queries](queries/Query-Language.md) and [Schema](schema/Schema.md).

## Why a data gateway {#why-the-data-gateway}

### One domain for the whole organization {#domain}

- **One model over many databases.** The entities of PostgreSQL, SQL Server, Oracle, MongoDB… and of REST or gRPC
  APIs are seen as one domain, with their relations, enums and rules. A query brings an order with its customer and
  the product of each line even when each one is in a different engine: λORM splits it per source and joins the
  results ([One query, three databases](#one-query-three-databases)).
- **The names of the domain, not those of the tables.** Renaming a column, moving an entity to another database or
  splitting a table changes the mappings and the [stages](schema/SchemaExample-MultiplesStages.md) of the schema, not
  the code of each consumer. The same domain runs on one SQLite in development and over three engines in production.
- **One query language, from any language.** The same query from the [clients](clients/index.md) of Node.js, Java, C#,
  Python, Go and Rust, from [`dgw`](clients/cli/index.md), from plain HTTP and from MCP
  ([One query language](#query-language)).
- **AI agents without a backend.** An agent discovers the entities, their relations and the query language through
  [MCP](data-gateway/Mcp.md), and queries the data with the role of its user, never more.

### Security {#security}

- **A view of the domain for each role.** Each user has, in each schema, a [role](data-gateway/Security.md#roles) of a
  [view](schema/Views.md): the orders service reads and writes `Orders`, the support agent sees `Customers` with
  their personal data masked, the reports read and never write. What isn't in its view doesn't exist for that user:
  not in its queries, not in the metadata, not in what an AI agent discovers through MCP.
- **Permissions on entities, properties and rows.** A [role](schema/Roles.md) says which entities it reads and which
  it writes, which properties it sees and which it may change, and filters the rows by the
  [context](data-gateway/Security.md#context) of who asks (its tenant, its country, its id): a filter no application
  can forget.
- **Masks and encryption.** A view reads a property through a mask (`maskEmail`, `maskLeft`…), or masks, hashes or
  excludes all the [personal data](schema/Views.md#personal-data-pii) at once; a masked value is also what is filtered
  and sorted, so a filter can't reveal it. A property can be stored [encrypted](schema/SchemaDefinition-Expressions.md),
  with a key only the gateway knows, and be read decrypted only by the views that decrypt it.
- **The credentials of the sources never leave the gateway.** The services and the agents hold a key or a token of the
  gateway, or one of your identity provider ([JWT / OIDC](data-gateway/Security.md#jwt)), never the user and password
  of a database. A key is revoked in the gateway, and no consumer can open a connection to a database nor run SQL on
  it.
- **No SQL from outside.** The gateway only accepts λORM queries: each one is checked against the role before it
  runs, and its values travel as parameters, never inside the sentence.
- **Limits per role.** Each role has its `maxRows`, so no consumer reads a whole table by mistake
  ([Security](data-gateway/Security.md)).

### Performance {#performance}

A gateway adds a network hop: between a service and its database there is one HTTP call more. That hop is small and
fixed, while what the gateway saves grows with the data:

- **The fewest queries, in parallel.** A query with its relations is one sentence per level, never one per row (no
  "N+1"): a page of 10 000 orders with their customer and their lines is three sentences, not 20 001. The reads of a
  level, and those of different sources, run at the same time.
- **Results as they are read.** A large read goes in streaming (NDJSON over REST, `query.stream` over WebSocket, the
  streams of each client): the gateway sends the rows in batches as it reads them, and the consumer works on the first
  ones while the rest arrive. On PostgreSQL it reads with a cursor of the database, with the memory of one batch.
- **The gateway builds the JSON.** Joining the rows of each level, putting them under their parents (an order, its
  lines, the product of each line, its customer) and writing the JSON is done by the gateway, straight from the rows
  to the bytes of the answer. Each service receives the document it needs, ready to use, instead of building it in
  its own process.
- **In Rust.** The gateway and λORM are one binary in Rust, on an asynchronous runtime over all the cores and without
  a garbage collector: a large read takes one thread while the small queries of other callers go on in others. A
  query is compiled once and kept; the next executions only bind its values.
- **One pool instead of one per service.** Ten services with pools of 10 are 100 connections to the database; the
  gateway has its pool, sized once.
- **It scales horizontally.** REST, WebSocket and stateless MCP need no session affinity: more replicas behind a load
  balancer give more throughput ([Operations](data-gateway/Operations.md)).

What was measured, how to measure it yourself and how to tune it: [Performance](Performance.md).

### One place to operate {#operations}

- **Several schemas per instance**, each at its own route (`/crm`, `/iot/v2`), with its own variables and
  connections: two versions of a domain can be served side by side.
- **Administration without a restart.** The schemas are edited from the [IDE](ide/index.md) or `dgw` (as YAML or
  element by element), and the commands of λORM (`push`, `pull`, `import`, `migrate`…) run after a preview of what
  they will do.
- **Observability in one component.** Health probes for Kubernetes, metrics, logs and the trace of each query come
  out of one place ([Operations](data-gateway/Operations.md)).
- **Data changes for everyone.** A consumer subscribes to the writes of an entity or to the result of a query
  ([Data changes](data-gateway/Changes.md)).

See the [features](Features.md) for a complete list.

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

## Architecture

The gateway reads **one configuration file** (`data-gateway.config.yaml`) that says where the schemas are, how they
are exposed and who can use them; each schema stays in its λORM workspace (a folder with its `lambdaORM.yaml`). Each
transport listens only when it has a port. A request comes in by a transport, is authenticated, reaches the schema of
its route and is checked against the role of its user there; then λORM translates the query for each source of the
stage, runs it and joins the results.

The inside of the gateway, its two configuration files and its components: [Architecture](data-gateway/Architecture.md).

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
  ([Operations](data-gateway/Operations.md)); the [trace of an execution](data-gateway/Rest.md#trace) shows what λORM
  did for a query, span by span.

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

## License

The Data Gateway, its IDE and λORM are source-available under the [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2): you may use,
modify and redistribute them for free, also in commercial products and in production, but you may not provide them to
third parties as a hosted or managed service. To offer them as a managed service, contact the author
(flaviolrita@proton.me). The clients and `dgw` are under the MIT License. What the license allows: [License](usage/License.md).
