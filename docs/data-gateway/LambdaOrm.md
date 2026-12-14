# λORM

λORM is the engine inside the Data Gateway. It reads the schema of each workspace (`lambdaORM.yaml`), turns each
query into the language of each source (SQL, a MongoDB pipeline, calls to an API), runs it and joins the results. It
is written in Rust and ships in the gateway: the image [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway)
has one binary, `data-gateway`, with λORM inside. There is nothing else to install.

```text
  a query (text)            the schema (lambdaORM.yaml)             the sources of the stage
  Orders.filter(…)   ──►   parse · check against the domain   ──►   PostgreSQL · MySQL · MongoDB · …
  .include(…)              · apply the role of the view            one sentence per source and level
                           · plan per source · cache               │
                                                                   ▼
                     ◄──  one JSON tree (or NDJSON, in streaming) ◄── join the results
```

## The query language {#query-language}

A query is a **lambda expression** over the entities of the domain, the code you would write over an array of
objects: `filter`, `map`, `sort`, `page`, `include`, `groupBy`, and the writes `insert`, `update`, `delete`,
`bulkInsert`, `upsert`. Relations are followed by their name (`p.customer.name`): the join is deduced from the schema.
The values travel as variables, always as parameters of the sentence.

```typescript
Products
  .filter(p => p.price > minPrice && p.category.name == category)
  .map(p => ({ name: p.name, price: p.price }))
  .sort(p => desc(p.price))
  .page(1, 10)
```

The same query is the text of `POST /execute`, of `dgw execute`, of `orm_execute` in MCP, of `execute` in every
client, and the query the IDE completes as you type. The whole language is in [Queries](../queries/Query-Language.md):
[select](../queries/Select.md), [join](../queries/Join.md), [grouping](../queries/Grouping.md),
[include](../queries/Include.md), [insert](../queries/Insert.md), [update](../queries/Update.md),
[delete](../queries/Delete.md), [across sources](../queries/CrossSource.md) and the
[operators and functions](../queries/operatorsAndFunctions/OperatorsAndFunctions.md).

Without running a query, λORM answers what it would do: `plan` (the sentence of each source), `model` (the shape of
its result), `parameters`, `constraints` and `metadata` ([Metadata](../queries/Metadata.md)). Over the gateway they are
methods of the [REST API](Rest.md), of [WebSocket](WebSocket.md) and tools of [MCP](Mcp.md).

## The schema {#schema}

A schema is a YAML (or JSON) file, `lambdaORM.yaml`, in the folder of its workspace. It separates **what** the data is
from **where** it is stored:

| Section | What it says | See |
| --- | --- | --- |
| `domain` | the entities, their properties, keys, indexes, relations, constraints and default values; enums; abstract entities and `extends` | [Definition](../schema/SchemaDefinition.md), [composite](../schema/SchemaDefinition-Composite.md) |
| `infrastructure.mappings` | how each entity and property is named in a database (`Products` → `Products`, `price` → `UnitPrice`) | [Definition](../schema/SchemaDefinition.md) |
| `infrastructure.sources` | each database or API: its dialect, its mapping and its connection (usually a variable, `${NORTHWIND_DB}`) | [Engines](../schema/Engines.md), [variables](../schema/SchemaDefinition-EnvironmentVariables.md) |
| `infrastructure.stages` | which sources hold which entities: one stage for development, another for production, a write side and a read side | [multiple stages](../schema/SchemaExample-MultiplesStages.md), [multiple sources](../schema/SchemaExample-StageMultiplesSources.md) |
| `infrastructure.views` | what each caller sees: entities, properties, masks, and the **roles** of each view (what each one reads and writes, which rows) | [Views](../schema/Views.md), [Roles](../schema/Roles.md), [Context](../schema/Context.md) |
| `application` | projects with named queries, scripts, listeners, tasks and functions | [Application](../schema/SchemaDefinition-Application.md), [listeners](../schema/SchemaExample-Listener.md) |

The gateway takes the roles of the views as they are: a user of the gateway has, in each schema, a role of a view of
λORM, and the gateway only adds the actions λORM doesn't know (`script`, `transaction`, `stage.import`, `ddl`…). See
[Security](Security.md#roles).

The schema is edited in the IDE ([Administration](../ide/Administration.md)), with `dgw schema …`, or as a file in its
workspace. Everything about it is in [Schema](../schema/Schema.md).

## The dialects {#dialects}

Each source of a schema has a `dialect`. The gateway's λORM, with its own drivers in Rust, runs these:

| Dialect | Source | Transactions | Locks | Joins in the database | Sequences |
| --- | --- | --- | --- | --- | --- |
| `PostgreSQL` | PostgreSQL | yes | yes | yes | yes |
| `MySQL` | MySQL | yes | yes | yes | no |
| `MariaDB` | MariaDB | yes | yes | yes | yes |
| `SqlServer` | SQL Server | yes | yes | yes | yes |
| `Oracle` | Oracle (the image has its client) | yes | yes | yes | yes |
| `SQLjs` | SQLite, a file in the workspace | yes | no | yes | no |
| `MongoDB` | MongoDB | no | no | no | no |
| `Http` | a REST API ([REST API source](../schema/HttpSource.md)) | no | no | no | no |
| `Grpc` | a gRPC API ([gRPC API source](../schema/GrpcSource.md)) | no | no | no | no |

The table is what `GET /sources` answers for each source (`capabilities`), so that a client checks an operation
before sending it: a pessimistic lock on MongoDB fails with a clear message instead of the error of the source. The
details of each engine (types, empty strings, `upsert`, keys) are in [Engines](../schema/Engines.md).

One query can involve several sources, even of different dialects: λORM splits it by source and joins the results
([across sources](../queries/CrossSource.md)).

## What λORM does in the gateway {#in-the-gateway}

| What | How you reach it |
| --- | --- |
| queries and writes | `POST /execute` (JSON, or NDJSON in streaming), `query.execute` over WebSocket, `orm_execute` in MCP, `execute` in the clients, `dgw execute` |
| named queries of the projects | `POST /queries/{name}`, `dgw query`, the repositories of the clients |
| scripts: several queries in one transaction | `POST /script` with `scripts.enabled` ([Script](../usage/Script.md)) |
| interactive transactions | `POST /transactions` with `transactions.enabled` ([Transaction](../usage/Transaction.md)) |
| procedures and functions the schema declares | `POST /call/{name}` |
| the stage: export and import its data | `/stages/{stage}/export`, `/stages/{stage}/import`, `dgw stage …` |
| the commands: `push`, `pull`, `fetch`, `drop`, `introspect`, `incorporate`, `migrate`, `seed`, `test` | the IDE ([Administration](../ide/Administration.md)) and `dgw`, each with a preview ([Synchronization](../schema/SchemaSynchronization.md)) |
| the code of a domain for a client: Node, Java, Kotlin, C#, Python, Go, Rust | `dgw build -l <language>`, the IDE ([Typed queries](../usage/TypedQueries.md)) |

## Queries and Schema, in this wiki {#queries-and-schema}

The sections [Queries](../queries/Query-Language.md) and [Schema](../schema/Schema.md) describe the language and the
schema of λORM, the same through the gateway. Some of their examples come from the time of the Node library and call
`orm.execute(query, data)`: through the gateway, that is `execute` of a [client](../clients/index.md), `POST /execute`
of the [REST API](Rest.md) or `dgw execute`, with the same query and the same data. A command such as `lambdaorm push`
is `dgw push` or **push** in the IDE.

## The Node library and its CLI are deprecated {#deprecated}

λORM started as a Node library, [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib), with a command line,
[`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) (the `lambdaorm` command). Both are **deprecated**, and
the gateway built on them, `flaviorita/data-gateway-node`, is archived. λORM goes on in Rust, inside the gateway:

| Before (Node) | Now |
| --- | --- |
| `orm.execute(query, data)` in your process | `execute(query, data)` of a [client](../clients/index.md) of the gateway, in Node.js, Java, C#, Python, Go or Rust |
| `lambdaorm execute`, `lambdaorm push`, `pull`, `import`, `export`… | [`dgw`](../clients/cli/index.md) (`dgw execute`, `dgw push`…), or the IDE |
| `lambdaorm build` (the model and repositories in TypeScript) | `dgw build -l node` (and `java`, `kotlin`, `csharp`, `python`, `go`, `rust`) |
| `flaviorita/data-gateway-node` | `flaviorita/data-gateway` ([Node and Rust](Rust.md)) |

The schemas (`lambdaORM.yaml`) and the queries don't change.
