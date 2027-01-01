# Features

An overview of what the Data Gateway does today (gateway 9.53.0), with links to the pages that describe each feature.
The Data Gateway and λORM, its engine, are written in Rust: one binary in a Docker image. What is not available yet is
at the [end](#not-yet).

## Transports and APIs

- [REST](data-gateway/Rest.md) with its OpenAPI document (`/openapi.json`) and Swagger UI (`/doc`): queries, scripts,
  named queries, the schema and its elements, the stages; a read as JSON with an `ETag`, or
  [in streaming as NDJSON](data-gateway/Rest.md#streaming).
- [WebSocket](data-gateway/WebSocket.md): JSON-RPC 2.0, the same methods, `query.stream` with cancellation, and the
  notifications of the gateway (`schema.statusChanged`, `workspace.changed`).
- [Subscriptions](data-gateway/Changes.md#subscriptions) to the changes of the data, over WebSocket and SSE: the keys
  written in an entity, or the new result of a query when it changes, only what the role of who subscribed sees.
- [MCP](data-gateway/Mcp.md) for AI agents (Streamable HTTP, the older HTTP+SSE, and over WebSocket): every operation
  of a schema is a tool, with the domain in their descriptions; the [administration](data-gateway/Admin.md) has an MCP
  of its own, whose tools that write are off by default.
- [Files of properties](data-gateway/Rest.md#files): URLs signed for S3 (AWS, MinIO, R2…) and Azure Blob, to upload and
  read a file straight from the storage.
- [Several schemas per instance](data-gateway/Configuration.md), each at its own route, with its own variables and
  connections; a single schema can be at the root.
- [The rows of a query to files](data-gateway/Rest.md#exports) of a storage of the gateway (a folder, an FTP or an S3): JSON Lines,
  split, compressed and encrypted.
- Each [transport](data-gateway/Transports.md) on its own port, which can come from a variable: a transport without a
  port is not exposed.

## Security

- [Authentication](data-gateway/Security.md#authentication): API keys, Bearer, Basic (passwords as scrypt hashes), and
  the [tokens of an identity provider](data-gateway/Security.md#jwt) (JWT, OIDC discovery, JWKS); globally, per
  transport or per schema.
- [Users and their roles](data-gateway/Security.md#roles): in each schema, a role of a view of λORM (entities,
  properties, rows); the gateway adds its [actions](data-gateway/Security.md#permissions) (`script`, `transaction`,
  `call`, `stage.export`, `stage.import`, `ddl`, the sections of the schema).
- [Limits by role](data-gateway/Security.md#roles): the rows of a read, those with its includes, the size of an answer, the queries
  per minute and the time of a query.
- [The keys of the context a client chooses](data-gateway/Security.md#context) (`options.context`), checked by a query of
  the schema.
- [Users and roles](data-gateway/Admin.md#roles) managed from the administration, over those of the configuration, with
  every change recorded (who, when, before, after, why).
- [Sessions](data-gateway/Transports.md#sessions) of `management` kept in the state of the gateway (SQLite by default,
  or a database shared by its replicas), so they survive a restart.
- Errors of the databases with a `category` that is the same on every engine (`unique`, `foreign_key`, `not_null`,
  `deadlock`, `query_timeout`…), and the entity and action that failed.

## Administration

- [Workspaces](data-gateway/Admin.md) created, edited and removed from the [IDE](ide/Administration.md) or `dgw`: the
  `lambdaORM.yaml` as YAML or element by element (its comments, order and style kept), the variables of its `.env`;
  the schema reloads without a restart.
- The commands of λORM (`push`, `pull`, `fetch`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`,
  `seed`, `test`) as jobs, each running only what its preview showed.
- The code of a domain for the clients: Node, Java (also with the annotations of JPA), Kotlin, C#, Python, Go and Rust
  (`dgw build -l <language>`).
- [A source added step by step](ide/SourceWizard.md): from the database of a [known product](schema/KnownSchemas.md) (411 of
  them: Keycloak, Grafana, Odoo…), any other database, or a REST API with its OpenAPI document, choosing its entities and
  properties. Some products come with sample data, and some are public sources, ready to be queried.
- [Backups](data-gateway/Rest.md#backups) of a source or of a whole [stage](data-gateway/Rest.md#stage-backups), to a
  [storage](data-gateway/Configuration.md#storages): stopped and resumed, compressed, encrypted and signed, and restored in the
  same source or in another one.
- The [settings of the gateway](data-gateway/Admin.md#settings): its configuration seen and changed, and kept in a git repository.
- The connections of the sources tested before they are saved, and the structure of the databases as λORM reads it.
- The [history of a schema](data-gateway/Admin.md#history): every change of the administration, with who, before, after
  and its JSON Patch.
- The [projects of the application](data-gateway/Admin.md#projects): their files and their elements (queries, scripts,
  functions…), a function or a script saved only if its tests pass.
- The [workbench](data-gateway/Admin.md#workbench) of each workspace (projects, folders, queries, scripts, diagrams, panels,
  performance tests), and
  the state of the IDE of each user, kept by the gateway.

## Operations

- One binary in the Docker image [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), with
  the client of Oracle inside; the configuration mounted, never baked in.
- [The secrets of the deployment](data-gateway/Configuration.md#secrets) in a folder: a password that rotates is used without a restart.
- [Health probes](data-gateway/Operations.md) for Kubernetes.
- [OpenTelemetry](data-gateway/Operations.md#opentelemetry): traces, metrics (by OTLP and at `/metrics` for Prometheus) and
  logs, with the standard `OTEL_*` variables; the trace of the caller (`traceparent`) goes on in the gateway and in λORM.
- [The audit of the writes](data-gateway/Security.md#audit): a JSON line for each one, with who, what and its trace.
- [The trace of an execution](data-gateway/Rest.md#trace) (`options.trace`): what λORM did for a query, as a tree of
  spans with their times (its compilation, the connections, each sentence and its includes).
- A section of the configuration that it doesn't support yet is warned about when it starts, never silently ignored.

## Sources

- Every [dialect of λORM](schema/Engines.md#dialects), by kind:
  - Relational SQL (server): MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, DB2\*, DB2zOS\*, DB2iSeries\*, Informix\*, Firebird\*, MaxDB\*, Virtuoso\*, CrateDB
  - Relational SQL in the cloud: AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW
  - Analytical / data warehouse: Greenplum, Exasol\*, Vertica\*, Teradata\*, SapHana\*, Netezza\*, Databricks\*, Ocient\*, Kylin\*
  - Embedded: SQLite (alias SqlLite), SQLjs, LibSQL, H2, HSQLDB\*, Derby\*, Access\*, Dbf\*
  - Distributed columnar (CQL): Cassandra\*, ScyllaDB\*
  - Time series, with SQL: TimescaleDB, GreptimeDB, DolphinDB\*
  - Time series, over HTTP: InfluxDB, TDengine, Machbase, IoTDB, TimechoDB, Timestream\*
  - Documents, with the MongoDB protocol: MongoDB, FerretDB, CosmosDB\* (its MongoDB API)
  - Documents, over HTTP: CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB
  - Key-value: Redis, Valkey, Etcd
  - Text search: Elasticsearch, OpenSearch, Solr
  - APIs: Http (REST), Grpc
  - \* In development: see [the state of each dialect](schema/Engines.md#dialects).
- [A REST API as a source](schema/HttpSource.md): the dialect `Http`, with OAuth2 client credentials and headers
  forwarded from the context of the caller.
- [A gRPC API as a source](schema/GrpcSource.md): the dialect `Grpc`, with the `.proto` of the API and the methods of
  Google's AIP.
- One query can involve several sources, even of different engines; the
  [stages](schema/SchemaExample-MultiplesStages.md) decide where each entity is stored.
- [Engines](schema/Engines.md): what differs between them (types, empty strings, `upsert`, …).

## Query language

- A [query language](queries/Query-Language.md) based on JavaScript lambda expressions, the same text on every
  channel.
- [Select](queries/Select.md), [insert](queries/Insert.md), [bulk insert](queries/BulkInsert.md),
  [update](queries/Update.md) and [delete](queries/Delete.md).
- Implicit [joins](queries/Join.md) and [grouping](queries/Grouping.md).
- Eager loading of relations with [include](queries/Include.md), also across databases: one query per relation, never
  one per row.
- [Queries across sources](queries/CrossSource.md): filter, map, group and sort by fields of relations stored in other
  sources.
- [JSON paths, vectors and points](queries/JsonVectorsPoints.md): `p.meta.address.zip` and `jsonSet`;
  `cosineDistance`, `l2Distance` and `innerProduct` for similarity search (RAG); `distance`, `within` and `inside` for
  geography.
- [Operators and functions](queries/operatorsAndFunctions/OperatorsAndFunctions.md).
- [Query metadata](queries/Metadata.md): the parameters, model, constraints and execution plan of a query, without
  running it; and its whole [metadata](data-gateway/Rest.md#metadata) (the source, mapping and table of each sentence,
  its clauses as written and as resolved, the filters of the mapping and the view, how each field is read and
  written), with the action `metadata.read`.

## Writes and transactions

- Inserts with their children (`Orders.insert().include(p => p.details)`), [bulk insert](queries/BulkInsert.md),
  `upsert`, `bulkMerge` and `bulkDelete`.
- `update` and `delete` answer the number of affected rows: 0 means not found, or a conflict with optimistic locking.
- `update().include()` of a composite relation saves the whole aggregate.
- [Scripts](usage/Script.md): a whole use case (variables, conditions, loops and several queries) in one transaction
  and one call.
- [Interactive transactions](usage/Transaction.md): begin, several requests, commit or rollback, with limits of time
  and number.
- The procedures and functions of the databases that the schema declares, called by their name.

## Schema

- A [schema](schema/Schema.md) in YAML or JSON that decouples the domain from the infrastructure.
- [Mappings](schema/SchemaDefinition.md) between the domain and the databases, and
  [entity inheritance](schema/SchemaExample-Extend.md) (`extends`, of one or several entities; the abstract ones in
  `domain.abstracts`).
- [Environment variables](schema/SchemaDefinition-EnvironmentVariables.md) for connections and secrets.
- Indexes, unique keys, constraints, default values and computed properties, written as
  [expressions](schema/SchemaDefinition-Expressions.md).
- [Stages](schema/SchemaExample-MultiplesStages.md): several infrastructures for the same domain (development,
  production, CQRS).
- [Listeners](schema/SchemaExample-Listener.md), run in the transaction of the sentence that triggers them.
- [Application](schema/SchemaDefinition-Application.md): projects with named queries, scripts and functions.

## Access control

- [Views](schema/Views.md): restrict entities and properties, mask them, add computed ones, mark personal data (PII).
- [Roles](schema/Roles.md): what each role of a view reads and writes, which rows and which properties; checked when
  the sentence is built, and visible in its plan.
- [Context and row filters](schema/Context.md): who runs a query, and the rows each view sees.

## Synchronization and migrations

- [Synchronization](schema/SchemaSynchronization.md) between the schema and the databases:
  [push](schema/SchemaSynchronization-Push.md), [pull](schema/SchemaSynchronization-Pull.md),
  [fetch](schema/SchemaSynchronization-Fetch.md) (the drift), [introspect](schema/SchemaSynchronization-Introspect.md)
  and [incorporate](schema/SchemaSynchronization-Incorporate.md), from the IDE or `dgw`, each with its preview.
- Stage commands on [some sources or entities](schema/SchemaSynchronization.md#some-sources-or-entities).
- [Migrations](schema/SchemaSynchronization-Migrations.md): the changes that can lose data stop `push` unless they are
  allowed, each change is written with its undo, and `migrate` goes back to a version.
- [Seed](schema/SchemaSynchronization-Seed.md): the data a stage starts with, inserted only where it is missing.

## Performance

- [Performance](Performance.md): what makes it fast and what was measured.
- Queries compiled once and cached, with their values as parameters.
- Includes that read the keys of each level with `IN`; the reads of a level spread over several connections, and
  decoded on other cores.
- Pools of connections on every engine; reads in streaming, with the memory of a batch.

## Tools and clients

- The [IDE](ide/index.md) of the Data Gateway, in a browser (Docker) or as a [desktop app](ide/Download.md):
  connections, explorer, entity forms, queries with autocompletion, the query wizard, the wizard of a new source,
  diagrams and administration; its
  React components are [`@lambdaorm/ui`](ide/Embedding.md).
- [`dgw`](clients/cli/index.md), the command line: queries, scripts, the schema, the commands of a stage and the code of a
  domain, for terminals and pipelines.
- [Clients](clients/index.md) in Node.js, Java, C#, Python, Go and Rust: one API over REST, WebSocket and MCP,
  repositories, typed queries and transactions; in Java also two providers of JPA (3.1 and 3.2) and the starters of
  Spring Boot.
- Any other language: the OpenAPI document of the gateway.

## Not available yet {#not-yet}

The gateway doesn't do these yet: queued executions (Kafka) and the delivery of the outbox, writes that wait for a person, the cache of results, rate limits by address,
stateful MCP and the replicas together (Valkey). A queued execution or an approval is answered with `501`
([Not available yet](data-gateway/Comparison.md#not-yet)).
