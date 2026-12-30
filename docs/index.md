# λORM Data Gateway

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: Elastic 2.0](https://img.shields.io/badge/License-Elastic%202.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Give your AI agents and your services access to your data, with permissions and without handing them the database.**

The Data Gateway is a **service that stands between those who use the data and the databases that hold it**. Services
written in any language, AI agents and people don't connect to the databases: they call the gateway, over REST,
WebSocket or [MCP](data-gateway/Mcp.md), and see **one domain** (`Customers`, `Orders`, `Products`) without knowing
which database keeps each entity, its dialect or its credentials. The gateway decides, in one place, who sees and
changes what, translates each query for each source and gives back the result.

!!! warning "Give each agent only the data it needs"
    An AI agent must reach the data **through a [view](schema/Views.md) and a [role](schema/Roles.md) made for it**,
    limited to what its task really needs. **Personal and sensitive data must not be exposed to agents**: take them out
    of the view, or mask them when the agent needs to recognise them. Everything an agent reads also goes to the
    provider of its model.

    **This is precisely why the Data Gateway has views and roles**: the view defines which entities and properties exist
    and which ones are masked; the role, which rows are read and what can be written. They are defined once, in the
    schema, and the gateway applies them to every query, whatever the agent asks for.

    With an example and graphics: [Views and roles](data-gateway/ViewsAndRoles.md).

![The Data Gateway between the AI agents and services that use the data and the databases and APIs that hold it](data-gateway/images/position-v4.svg)

In the example, two AI agents use MCP, and a Java service, a Go service, a web app and a report in C# use the REST and
WebSocket APIs. None of them has a connection to PostgreSQL, SQL Server, Oracle, MongoDB or the shipping API: only the
gateway does. For them it is a black box with a domain inside.

Inside, the gateway runs [λORM](data-gateway/LambdaOrm.md), its engine: λORM turns each query of the domain into
the queries of each source, joins their results and applies the views and roles. Its query language, its schemas and
its dialects are documented in this wiki: [Queries](queries/Query-Language.md) and [Schema](schema/Schema.md).

Why put a gateway between them, what it gives in security, performance and operation, and the same query from every
channel and over three databases: [Why a data gateway](data-gateway/Why.md).

## An agent on your data {#ai-agents}

The gateway speaks [MCP](data-gateway/Mcp.md): an agent explores the domain and queries it with the role of its user.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *"Which products cost more than 50?"*: the agent reads the domain of the schema from the tools and calls
> `orm_execute` with `Products.filter(p => p.price > 50).map(p => [p.name, p.price])`. With a role that only reads,
> it can't change anything.

An agent never does more than its role allows, so **what matters is which view and role you give it**:

- **Only what it needs.** The view lists the entities and properties of its task, and the role says which rows it reads
  and whether it can write. What the view doesn't include doesn't exist for the agent.
- **Without personal or sensitive data.** What the agent doesn't need is excluded (`exclude: true`); what it only needs to
  recognise is masked: `ana@example.com` is read as `a**@example.com`. Mark the personal data in the domain with `pii`:
  `pii: mask` in the view only masks what is marked.
- **Never the role `default.owner`**, that reads and writes the whole domain.

```yaml
infrastructure:
  views:
    - name: support
      pii: mask                                    # masks what the domain marks with pii
      entities:
        - name: Customers
          properties:
            - { name: "*" }
            - { name: taxId, exclude: true }       # it doesn't exist for the agent
        - { name: Orders }                         # and no other entity
      roles:
        - name: agent
          entities:
            - { name: Customers, read: true }      # it only reads
            - { name: Orders, read: true }
```

How to choose what each agent sees: [Roles and users of the agents](ai/Roles.md#view-or-role). What to take away and what
to mask: [Security with AI](ai/Security.md#mask). To connect one, and see its connection in the IDE: [AI](ai/index.md).

## On the products you already use {#known-products}

λORM comes with the schemas of **411 known products**, many of them open source: Keycloak, Grafana, Odoo, Moodle, Gitea… With one of
them, an agent or a service queries the data of a product you already have installed, with the roles you give it and
without modelling its tables: [Known products](schema/KnownSchemas.md). A complete example, step by
step: [An agent on Keycloak](ai/Keycloak.md).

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

- **You already know it.** If you use `filter` and `map` on an array, you know how to query your business
  ([what is the same and what changes](queries/Query-Language.md#what-changes)).
- **It is a text: it runs from anywhere.** You write it once, and the same text runs from the
  client libraries of Node.js, Java, Python, Go, C# and Rust, from [`dgw`](clients/cli/index.md), from plain HTTP
  (the [REST API](data-gateway/Rest.md), or [WebSocket](data-gateway/WebSocket.md)) and from [MCP](data-gateway/Mcp.md)
  for AI agents
  ([the same query, from everywhere](data-gateway/Why.md#the-same-query-from-everywhere)).
- **Written with help.** In TypeScript, the editor completes entities, properties and functions, and the compiler
  finds the mistakes. The [IDE](ide/Queries.md) completes and checks too, and its [wizard](ide/QueryWizard.md) writes
  the query from a diagram.
- **Simple.** No SQL in strings and no joins to write: `p.customer.country` follows a relation, and the join is
  deduced from the schema. The same query in Prisma, SQLAlchemy, Entity Framework Core or Hasura is longer
  ([Comparison](data-gateway/Comparison.md)).
- **Fast.** It is compiled once and kept; the database does the filters, joins, grouping and pages; a relation is one
  query per level, never one per row; a large read goes as a stream ([Performance](Performance.md)).
- **Over any database, or several.** λORM, the engine inside the gateway, turns it into SQL, into an aggregation
  pipeline of MongoDB, or into calls to an API, even when the entities of one query live in **different sources**.

It reaches relational databases, data warehouses, documents, key-value, time series, text search and APIs (REST, gRPC,
MCP). The dialects: [Engines](schema/Engines.md#dialects).

**λORM and the Data Gateway are written in Rust**: one binary in the Docker image
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), with λORM inside.

## Quick start {#quick-start}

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

## Is it for you? {#is-it-for-you}

**Yes, when** several applications, in several languages, or AI agents share data that lives in one or several
databases, and you want one model, one query language and one set of permissions for all of them.

**Probably not, when:**

- Your application is in one language, talks to one database, and you want the ORM of its ecosystem, its migrations
  and its community: an ORM.
- You want a GraphQL API with subscriptions, or a hosted platform with auth and storage: Hasura or Supabase.
- Your data is one PostgreSQL and its security is already its roles and row level security: PostgREST.
- You are on Azure with SQL Server or Cosmos DB: Data API builder.

## The ecosystem {#the-ecosystem}

| Project | Published as | What it is |
| --- | --- | --- |
| [Data Gateway](data-gateway/GettingStarted.md) | Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | the gateway in Rust, with [λORM](data-gateway/LambdaOrm.md) inside: the schemas over REST, MCP and WebSocket |
| [Data Gateway IDE](ide/index.md) | Docker [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) · [desktop: Linux, Windows, macOS](ide/Download.md) | the IDE of the gateways: connections, explorer, queries, diagrams, administration |
| [dgw](clients/cli/index.md) | [binaries for Linux, Windows, macOS](Downloads.md#dgw) · `go install` | the command line of a Data Gateway: terminals, scripts and pipelines |
| [Clients](clients/index.md) | npm, Maven Central, NuGet, PyPI, the Go proxy, crates.io ([Downloads](Downloads.md#clients)) | the client of a Data Gateway in Node.js, Java (and JPA), C#, Python, Go and Rust: one API over REST, WebSocket and MCP |
| [UI components](ide/Embedding.md) | [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) | React components: the query editor, results, explorer and diagrams |

Everything to install or download, in one page: [Downloads](Downloads.md). The source of the gateway, its IDE, its
clients and `dgw` is in [github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).

## Where to go next {#where-to-go-next}

| I want to… | Start here |
| --- | --- |
| understand why, and what it gives | [Why a data gateway](data-gateway/Why.md), [Features](Features.md) |
| run a gateway on a database, step by step | [Getting started](data-gateway/GettingStarted.md) |
| explore and administer the schemas from a browser or the desktop | [IDE](ide/index.md) |
| use the gateway from my code or a terminal | [Clients](clients/index.md) |
| learn the query language | [Queries](queries/Query-Language.md) |
| define the domain, the sources and the stages | [Schema](schema/Schema.md) |
| see complete examples, for each client | [Usage](usage/Usage.md) and the [labs](labs/index.md) |
| configure, secure and deploy the gateway | [Configuration](data-gateway/Configuration.md), [Security](data-gateway/Security.md), [Operations](data-gateway/Operations.md) |
| know what is tested, and how to get help | [Tests, versions and support](data-gateway/Support.md) |

## Community {#community}

Questions, ideas and feedback are welcome in [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions).
Problems and requests go in the
[issues](https://github.com/lambda-orm/data-gateway/issues): [Tests, versions and support](data-gateway/Support.md).

## License {#license}

The Data Gateway, its IDE and λORM are source-available under the [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2): you may use,
modify and redistribute them for free, also in commercial products and in production, but you may not provide them to
third parties as a hosted or managed service. To offer them as a managed service, write to the author in
[GitHub Discussions](https://github.com/lambda-orm/wiki/discussions). `dgw` is under the same license; the clients, under the Apache License 2.0. What the license allows: [License](usage/License.md).
