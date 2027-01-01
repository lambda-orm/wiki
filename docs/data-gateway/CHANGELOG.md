# Change log

The versions of the Docker image [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway): the
Data Gateway, written in Rust, with [λORM](LambdaOrm.md) inside. Each version is a tag of the image
([Downloads](../Downloads.md#data-gateway)); what it doesn't do yet is in [Not available yet](Comparison.md#not-yet).

## Versions

### 9.53.0 (2027-01-01)

- **The configuration can be kept in more places than git**: Spring Cloud Config (only read), S3, Azure Blob, Google Cloud Storage, FTP, SFTP
  or a directory (`repository.type`), compressed (`compress`) and encrypted (`encrypt`) if wanted.
- **The gateway can start from its repository**: with `repository.loadOnStart`, or without any file, with the variables `DATA_GATEWAY_REPOSITORY_*`
  of its deployment. If the repository doesn't answer, it starts with the last good copy.
- **The values of the variables in a vault** (`vault`): HashiCorp Vault or OpenBao, AWS Secrets Manager, Azure Key Vault or Google Secret Manager.
  It is opened first, so that the credential of the repository can be in it, and read again from time to time: a schema whose variable changed is
  loaded again, without a restart.
- **Queries of MySQL and MariaDB no longer connect each time** (λORM 0.4.0): the connections and the prepared statements are kept. In λORM alone, a
  query by key went from 487 to 43 µs in MySQL and from 423 to 46 µs in MariaDB. SQLite also keeps its prepared statements.
- Less time to compile a query and to evaluate the expressions that run in the gateway.
- **An integer that doesn't fit its column is an error** in PostgreSQL and Cassandra: before, the largest one of the column was written, and the answer
  had the one sent. Those of 64 bits over 2^53 no longer lose their last digits.
- **An import in MongoDB keeps the composite children inside their document**: before, they were documents of their own. Children whose parent is not in
  the data are an error.
- A text of a query that looks like a mark of a template (`{1}`) is still a text.
- `upsert` looks for the row by the key of its target in all the dialects with `MERGE`: before, only in SQL Server and Oracle.

### 9.52.2 (2026-12-30)

- λORM 0.3.12, without changes in what it does: the first version of λORM published by GitHub Actions, as the image of the gateway.

### 9.52.1 (2026-12-30)

- The image has the licenses of what it carries of others in `/licenses`: its crates, Oracle Instant Client, Debian.
- λORM 0.3.11: the logos of some known products whose license doesn't allow them here are now an icon of their own.

### 9.52.0 (2026-12-30)

- **The root of each transport, in a browser, is a page to try it**: Swagger UI in `http`; every method of `webSocket`, with its parameters, an example and
  its answer; and the tools, resources and prompts of each schema in `mcpHttp` and `mcpWebSocket`, as a list or as cards. The credential is written in the page, or the IDE that
  opened it gives it, and stays in its memory. Who doesn't accept `text/html` gets what it got before.
- **The MCP of management also by WebSocket and by HTTP+SSE**: `ws://…/admin/mcp`, and `GET /admin/sse` with
  `POST /admin/messages`, with the session of management; they close when it ends. `GET /admin` tells them (`mcp`).
- The page of `mcpHttp` with `?transport=sse` goes by its HTTP+SSE (`legacySse`).
- **Swagger shows the events of `subscribe` as they come**, in a panel that closes the stream: before, it waited for an end that never came. With
  `?tag=subscriptions` it has only that operation.
- **`transports.<t>.publicUrl`**: where who is outside reaches the transport. `GET /transports` tells it, with `page`, and the IDE opens it.
- `asyncapi.json` has the methods of the WebSocket with their parameters and an example (`x-methods`).
- **The documentation an agent reads** (`docs_search`, `docs_read`, `lambdaorm://docs/…`) is the one of the wiki of today: the options the gateway
  doesn't read yet are marked, the defaults are those of the code, and it has the procedures and functions, `POST /call`, the interactive transactions
  by REST and the methods of WebSocket that it lacked. Nine pages more: the domain and the infrastructure of the `lambdaORM.yaml`, views and roles, and
  the security, the RAG and the examples of the AI agents.
- **Fixed in the guides of the agents**: `upsert` goes by the primary key, the relation of an order to its customer is `oneToMany`, and a named query
  is the tool `query_[<namespace>__]<name>`.

### 9.51.0 (2026-12-30)

- **Limits by role**, besides `maxRows`: `maxTotalRows`, the rows of a read with those of its includes (`422 TooManyRowsError`); `maxBytes`, the largest answer (`413 ResponseTooLargeError`); `maxQueriesPerMinute`, of each user and by every
  transport together (`429 TooManyQueriesError`, with `Retry-After`); and `timeout`, the most time of a query (`504 TimeoutError`). `whoami` tells them.
- **Of several roles in a schema, the least restrictive limit applies**, also `maxRows`: before, that of the role it was working with. If one of its
  roles doesn't have a limit, the user has none.
- **A query that passes its time ends in the database too** (PostgreSQL, MySQL, MariaDB, SQL Server, Oracle): before, it went on to its end and
  kept its connection, and a few of them left the others without any.
- `Retry-After` says the seconds to wait when they are known.
- **Answers up to 40 ms sooner**: the last piece of an answer waited until the client acknowledged the one before, which Linux delays. The connections
  of the gateway now send each piece at once (`TCP_NODELAY`).
- λORM 0.3.10.

### 9.50.0 (2026-12-29)

- **A view can exclude the primary key, and any other key** (λORM 0.3.9): `{ name: id, exclude: true }`. λORM still uses it to join the
  includes, but it isn't returned and it can't be named in a query. A write by that key, or with includes joined by it, is an error. Who
  subscribes to that entity gets no notice of the writes that carry keys. Before, the whole schema was rejected.
- **The rows in binary** (`Accept: application/vnd.lambdaorm.rows`, `docs/ROWS_FORMAT.md`) of `execute`, `queries/{name}`, the reads in
  streaming and those of an interactive transaction: 100 000 rows of 16 columns are 11 MB instead of 37 of JSON, and they are sent while they are
  encoded. Only for who asks for it: the clients of Java, Go, C# and Rust do. Without that `Accept` nothing changes.
- **A large `execute` of PostgreSQL is encoded while its rows come from the database**, and each part of them is freed: they are no longer all in
  memory. In binary the client gets the first ones at once; in JSON the answer waits for the end, to keep its status, its `ETag` and its
  `Content-Length`. Not in the reads with includes, nor in the named queries and the transactions.
- A small answer in JSON is written without passing by another thread.

### 9.49.0 (2026-12-28)

- **The rows of a query to files of a storage, by MCP**: `export_storages` and `export_query`, for results too large for an agent to read. They need the
  action `export`, and the second one `mcp.workWrites`.

### 9.48.0 (2026-12-28)

- **Encrypted and signed backups**, the same for every engine (λORM 0.3.8): `encryption` of a storage, with the public keys, the key that signs and
  whether nothing is kept without encryption. `encrypt` when starting one; `identity`, its private key, when restoring it: it isn't kept.
- **The encryption by storage, by path or by source**: a path has its own `encryption`, or `false`; the `backup` of a source says `encrypt`; and each
  backup can change it. What the storage requires can't be loosened below.
- **The compression can be chosen**: `none`, `gzip` or `zstd`, with its level, by storage, path, source or backup. Without choosing it, gzip as before.
- **Each backup says with what it was made**: `compression`, and `encryption` with its algorithm and the reference of the keys that open it;
  `by`, who asked for it, and `elapsedMs`, how long it took.
- **The signature is checked before the database is touched**: a backup that was changed, or that somebody else made, isn't restored. In a storage with
  `encryption`, one from before needs `unsigned: true` and the action `destructive`.
- **The rows of a query to files of a storage** (`POST /{schema}/exports`): one or several, split by rows or by size, compressed and encrypted as the storage
  and its path say. The gateway writes them, without going through the browser. It needs the new action `export` of a role; those with `'*'` have it.
- By MCP the backups are started, encrypted or not; no tool takes a private key.

### 9.47.0 (2026-12-28)

- **Passwords that rotate without a restart**: a folder of secrets of the deployment (`DATA_GATEWAY_SECRETS_DIR`, `/run/secrets` by default), a file for each
  variable. When one changes, only the schemas that use it are loaded again; when a database refuses the password, the folder is read at once
  and a query is run again. The folder wins over the environment and the `.env`: **a gateway that already has a `/run/secrets` uses it**.
- **Where each variable has its value** (`GET /admin/settings/variables`), of the configuration and of each schema, never the value.
- **Storages** (`storages`): a folder, an FTP or an S3 with its paths, said once. A source says `backup: { storage, path, folder }`: a path of the storage, and a folder inside it, both optional.
- **The settings of the gateway** in the administration (`/admin/settings`): its configuration read and written, a git repository for it
  (`repository`), and `pull`, `push`, `download` and `upload` of all its files, showing first what changes.
- **The action `settings`** of a role of the administration. Its configuration whole also needs `roles`.
- The image has `git`.

### 9.46.0 (2026-12-28)

- **Where the backups of a source go is of the source** (`backup: { type: file | ftp | s3, … }`), beside its connection: it is said also when the
  connection is a variable. Its values can be variables of the `.env`. The `backup` of a connection still works.

### 9.45.0 (2026-12-28)

- **Backups of the sources**, and their restore: to a folder of the gateway, an FTP or an S3 (`backup` in the connection of the source), through
  its connection, without tools of the engine. Started, followed, stopped, resumed, cancelled, restored and deleted by REST
  (`/{schema}/sources/{source}/backups`, in the Swagger), by WebSocket (`backups.*`) and by MCP (`backup_*`).
- **Backups of a stage**: all its sources in parallel and with the same id, started, stopped, resumed and cancelled together
  (`/{schema}/stages/{stage}/backups`, `stageBackups.*`, `stage_backup_*`).
- **The actions `backup` and `restore`** of a role; what loses data also needs `destructive`. A role with all the actions (`'*'`) has them.
- The WebSocket of management tells `backup.started` and `backup.finished` (of a stage, `stageBackup.*`), and a listener of a project can be
  `on: [backup, restore, stageBackup]`.

### 9.44.0 (2026-12-28)

- **The roles of an identity provider with names of its own**: `principal.roles.map` of `adapter: jwt` says which roles of the gateway each one gives
  (`map: { shop_admin: [shop.shop.support, admin] }`). One that isn't in the map is taken with its own name, as before.
- **The keys of a provider reached at an internal address**: `jwksHost: issuer` asks `jwksUri` as the public address of the issuer, for one
  that answers no other.

### 9.43.0 (2026-12-27)

- **22 public sources among the known schemas**: databases (Ensembl, Rfam, RNAcentral, UCSC, FlyBase), APIs (World Bank, USGS, GBIF, UniProt,
  openFDA…) and MCP servers (Microsoft Learn, AWS Knowledge) that anyone can use, with their connection and without a mock.
  `GET /admin/known-schemas` marks them with `public`, and `GET /admin/known-schemas/{name}` gives their `connection`.
- **A known MCP server keeps its tools and parameters** when the wizard adds it: they were lost.
- λORM 0.3.4: `items` of a source takes a place in a list, for the APIs that answer `[page, rows]`.

### 9.42.0 (2026-12-27)

- **A source of an engine without tables to read** (`Redis`, `Cassandra`, `Elasticsearch`, `Prometheus`…) can be added by the wizard:
  `POST /admin/schema-wizard/preview` with `onlySource: true` adds it with its mapping and its place in the stage, without entities.
- **The test of a connection works with every engine**: one that isn't asked in SQL was sent a `SELECT 1`. Now its server is
  reached, by its url, its endpoint or its host; `FerretDB` is pinged as MongoDB.
- λORM 0.3.3, with the stores of telemetry (`Loki`, `Tempo`, `Prometheus`…), and the driver of `Cassandra` and `ScyllaDB`, that wasn't in it.

### 9.41.0 (2026-12-26)

- **The workbench is kept in a file for its root and one for each project** (`workbench/workbench.yaml`, `workbench/projects/<name>.yaml`), as the
  application of a schema and its projects; it was a file by item. What there is is still read, and the first change turns it into this, with
  the same ids: a gateway before this one doesn't read it then. A file with something that isn't understood is never written.
- **The performance tests are kept in the workbench**, and their reports in `workbench/.reports/` (`/admin/workbench/reports`): they were only in
  the browser. `GET /admin/workbench` says which `kinds` it keeps. In the MCP, `performanceTest` in `workbench_save`, `_list` and `_get`.
- A diagram saved keeps the order of its fields and the ones it hides: they were lost.

### 9.40.0 (2026-12-26)

- **A source removed with what is only its own**: `GET /admin/workspaces/{route}/sources/{source}/related` says which entities,
  mapping, views, roles and projects nothing else uses, and `POST …/remove` removes the source, its rules in the stages and
  what the body chooses (`views`, `projects`, `entities`, `mapping`), all in one write or nothing.

### 9.39.1 (2026-12-25)

- **Different queries, one after another, no longer wait for the state of the gateway**: each time a connection changed of query,
  what it was doing was written to the state before the answer (with the SQLite of the volume, some 12 ms each, one at a
  time). It is written apart, every 10 s at most, with the last one.

### 9.39.0 (2026-12-25)

- **The known products can be tried with their sample data (mock)**, without the product nor a connection: `known.dialect: "Mock"`
  in the routes of the wizard, and `POST /admin/workspaces/{schema}/known-mock`, which makes its SQLite in `data/mock` of the
  workspace. `/admin/known-schemas` says which have it (`Mock` in `dialects`), and with how many entities (`mock`). The IDE offers
  it from 1.39.0.

### 9.38.8 (2026-12-25)

- λORM 0.3.2.
- **`page`, `first` and `last` inside an include are a `400` that says so**: they would be of the rows of all the parents, not of each
  one.

### 9.38.7 (2026-12-25)

- λORM 0.3.1.
- **`Entity.bulkDelete()` deletes a list of rows by their keys** and answers how many: the clients and the IDE offered it, and it was
  always an error. With more than one row it runs in a transaction; it applies the filter of the writes of a role.
- **The text of `includes`, `startsWith` and `endsWith` is literal on SQL**: a `%` or a `_` in it was a wildcard. `like` doesn't change.
- **Deleting a row that others reference is a `409` with the category `foreign_key` on SQL Server too**: it was a `500`.
- What a dialect doesn't have is a `400`, not a `500`.
- **SQL Server: `push` creates `NVARCHAR` and `DATE` columns** (a character out of the code page of the database was lost, and a date
  after 2079 was an error). A table that already exists doesn't change.
- **An insert of a key that already exists is a `409`** on the engines that keep a document by row (Redis, etcd, CouchDB, Elasticsearch,
  Solr, DynamoDB, Couchbase, Cosmos DB): it replaced the row. On them, a script reads what it wrote, and `distinct`, `having` and
  the sort by an aggregate work.
- **A `bulkInsert` is split by the most parameters its engine takes** (MySQL, MariaDB, SQLite, libSQL, H2, CrateDB); on Oracle it takes
  a property with a reserved name.
- MongoDB: the relation of a relation (`p.product.category.name`) was empty; an aggregate of no rows is a row.
- libSQL: `push` creates the foreign keys, and a read can pass 10 MB. Dates up to 9999-12-31.
- A request that fails unexpectedly answers a `500` with its message, on every transport: the connection was cut, and a
  message of a WebSocket had no answer.

### 9.38.6 (2026-12-25)

- **λORM 0.3.0. It fixes a security failure in how an expression is read: updating is advisable.** An expression has a limit
  of nested levels and of chained operators; past it, it is a `400` (a list of values goes in an `in`).
- **A parenthesis, a bracket or a quote that is not closed is a `400`**: the query that ran was another one.
- **`!in(p.x, list)` with an empty list gives every row** on every engine; on SQLite, MySQL, MariaDB and H2 it gave none, and on
  SQL Server it was an error.
- **`between` includes its two ends** also on MongoDB and in memory.
- A boolean as a condition (`filter(p => p.active)`) on SQL Server and MongoDB; the values of an enum, `count(p.x)` and the texts
  that are null on MongoDB; `toNumber` with decimals on MySQL and MariaDB.
- **`pull` no longer changes the types of the model** when the column is the one its dialect creates: a `boolean` became an
  `integer` on MySQL and MariaDB, a `json` a text on MariaDB, SQL Server, H2 and Oracle, an `integer` a `decimal` on Oracle.
- **The import of a stage**: a cycle of relations is cut at an entity that is part of it, an id is translated only once when two
  relations share their column, and a counter that is not the key takes the number that the database generated.
- A query with a subquery over an entity with a `json` property was an error; the filter of a view that is only a boolean
  property works.
- `fetch` and `pull` on SQLite: the foreign keys it can't add are not differences, and its keys don't become `autoIncrement`.

### 9.38.5 (2026-12-24)

- **λORM 0.2.1. It fixes security failures: updating is advisable**, above all when some role has the action `script`, or
  writes to a source that is neither SQL nor MongoDB.
- **A script has the permissions of who runs it**: every sentence of it uses the view, the context and the limits of its
  role, and only the stages of its role (`403` with another). On another stage it also has its context, so a
  `writeValue: context.username` works there.
- **The filters of a role and a view apply whole to every write**, in every kind of source.
- **A query that is not well written is a `400`** (`SintaxisError`): a `sort` as in JavaScript, an operator without its operand.
- An update that leaves a row as it was, on MySQL and MariaDB, is no longer a `403` for a role with a filter.

### 9.38.4 (2026-12-24)

- **λORM 0.2.0**: the schemas of known products are in a library of their own, `lambdaorm-schemas`. `/admin/known-schemas` and
  the wizard of a source give the same ones.
- A source over Prometheus or VictoriaMetrics whose mapping has several metrics (`*`) can use `rate`, and Tempo and
  VictoriaTraces give the start of a span in nanoseconds (λORM 0.1.25).

### 9.38.3 (2026-12-24)

- **λORM 0.1.24. It fixes a security failure in the filters of the roles and the views: updating from an earlier version is
  advisable.**
- **A parameter a query uses and its `data` doesn't have is a `400`** (`ValidationError`) with its name and the similar one
  that came (`the parameter price … did you mean prize?`), by every transport: it was taken as a null, so an update emptied
  the property and a filter gave no rows. A null is given as null (`{ "price": null }`); an optional filter is
  `isNull(country) || p.country == country`, and its parameter goes in the `data` also when it is not used
  (`{ "country": null }`): a query that left it out has to give it. An insert and a whole entity (`update()`, `update(entity)`) can still leave an
  optional property out.
- **The filters of a role, a view and a mapping** compare the value of the row, also over a property the view hides or masks. A
  name in them that is neither a property nor `context.*` is an error when the schema loads.
- **`default`, `writeValue` and the constraints** apply to what `insert(entity)` and a parameter with another name write, and to a
  literal or an expression. What was stored before without its `writeValue` stays as it is until it is written again.
- **MongoDB**: an update with another property or an expression, a filter with `!`, and a value with a `$` in any place.
- **`bulkInsert` computes its expressions**, and the vectors as a parameter work on PostgreSQL and MariaDB.
- **The tools of the MCP of a schema** (`orm.schemas[].mcp.tools`) are the ones it offers and the ones it runs: its `include`
  takes the place of the global one, and its `exclude` is added to it.

### 9.38.2 (2026-12-23)

- **A `default` without quotes** (`default: 0`) in the `lambdaORM.yaml` is a string also for the wizard of a source, the
  project of a known product and the preview of `generate`, as λORM takes it when it reads the file: they answered
  "invalid type: integer `0`, expected a string".
- **Authorize of Swagger** (`/doc`) and `/openapi.json` offer the credentials the configuration takes: the API key in its
  header, a token, a user and its password. They always said a bearer token.
- **The documentation an agent reads** (`docs_search`, `docs_read`) is the wiki of today: the new IDE, the known products,
  the wizard of a source, and an MCP server as a source.

### 9.38.1 (2026-12-23)

- **The `description` of a stage** in the `lambdaORM.yaml` stays when pull, introspect or incorporate write it, as that of
  a source.

### 9.38.0 (2026-12-23)

- **A view with its roles in a file of its own** (`infrastructure.views: [{ name: crm, file: views/crm.yaml }]`, λORM ≥
  0.1.23), as the projects have theirs. A schema whose view has no file, or a wrong one, doesn't load. The changes of
  the model (`PATCH`, `model_patch`, `admin_schema_patch`) see each view complete and write it where it is: with a new
  `file` it moves there, without it it goes back to the `lambdaORM.yaml`. `GET …/schema?complete=true` and `model_get`
  give the views complete; `GET|PUT …/view-file?file=` is the text of one (`infrastructure.read`, `.write`). A copy of a
  workspace takes the files of its views. A file is of one view or of one project only: who edits the queries of a
  project can't change what a role reads.
- **An entity or a property renamed is renamed in the roles of the views too** (and a property in the views): the change was
  rejected, because the role named one that was not there. They are also in who uses it.
- **An MCP server as a source** (the dialect `Mcp`, λORM ≥ 0.1.22): its tools are the operations of the entities, and 16 known
  products are read that way (`gitea_mcp`, `grafana_mcp`, `netbox_mcp`…). A server by stdio needs `LAMBDAORM_MCP_STDIO=true`.
- **A schema from a database** (docs/SOURCE.md §11), for the wizard of the IDE: `POST /admin/schema-wizard/structure`
  (the tables of a connection that is not saved, or of a source) and `POST /admin/schema-wizard/preview` (the
  `lambdaORM.yaml` with the tables and columns chosen; nothing is written). `POST /admin/workspaces` takes `text` and
  `variables` (its `.env`).
- **A source of a REST API from its OpenAPI document** (or Swagger 2.0; docs/SOURCE.md §11.2): `openapi: { url }` or
  `{ text }` in the body of the wizard, also with emojis in its texts (that of GitHub). Its lists are the entities, with their fields, parameters, keys and routes (λORM ≥
  0.1.22).
- **A source of a known product** (docs/SOURCE.md §11): `GET /admin/known-schemas` and `/{name}`, `known` in the body of the
  wizard (its structure comes from the known schema, and its connection may be left for later), and
  `POST /admin/schema-wizard/project`: every query of its project planned on the entities and properties chosen, with why
  one can't be. `POST …/projects` takes the `content` of the project.
- **The command `test` also checks the queries** (`queries: true`): every query of the projects planned on the stage, without
  its database; the result is then `{ functions, queries }`. Without it, it answers as before.
- A copy of a schema (`copyOf`) has the files of its projects: without them it did not load.
- **`entityPrefix`** in the wizard: what the names of all the entities of a new source start with.
- **The `.env` of a schema without restarting**: a connection whose variable the gateway doesn't have in its environment
  takes it from the `.env` of the schema when the schema loads. One the environment has still wins.
- **`GET /admin/workspaces/{schema}/stages/{stage}/routing`** (it answered 501): each source of the stage with its
  condition and the entities it takes. Without it the IDE did not know the stages of a source: its commands were off,
  and there was no diagram of a stage.
- **Several changes of a schema in one write**: `PATCH /admin/workspaces/{schema}/schema` takes `{ patches: [ … ] }`, applied
  in order: all of them, or none.
- **The `description` of a source** in the `lambdaORM.yaml` stays when pull, introspect or incorporate write it (λORM
  does not have it and it was taken out).
- λORM 0.1.23 (from 0.1.20): a view with its roles in a file of its own; 389 known products, of them 169 read by their API
  and 16 by their MCP server; MySQL and SQLite quote more reserved words; in MySQL the date zero is read as null and only
  `TINYINT(1)` is a boolean.

### 9.37.1 (2026-12-21)

- **The workbench with a copy of an item**: two files of `workbench/` with the same id (a copy, or a seed copied again
  over a folder that was renamed) were two items with one id: the tree of the IDE showed them twice, brought back what
  had been moved, and a click on one opened the other. The second is now a problem of the workbench, not an item (a
  folder that is a copy, with what it holds).

### 9.37.0 (2026-12-21)

- **OpenTelemetry** (L73, L74), configured by the standard `OTEL_*` variables (the section `observability` is optional
  and they win over it); without an endpoint nothing is exported, `OTEL_SDK_DISABLED=true` turns it all off:
  - **traces by OTLP**: a `SERVER` span per HTTP request (`POST /{schema}/execute`, with `http.route`), WebSocket message
    (`query.execute`) and MCP call (`tools/call orm_execute`), child of the caller's `traceparent` (the header, or
    `params._meta.traceparent`); λORM's spans under it (`lambdaorm.execute` and a `CLIENT` span per sentence with
    `db.system.name`, `db.namespace`, `db.operation.name`, `db.collection.name`, `db.query.summary`, never the values
    of the parameters), the reads in streaming too. The sampler respects the caller's decision (`parentbased_*`);
  - **metrics by OTLP** and at **`/metrics`** (it answered empty): `http.server.request.duration` and λORM's
    (`db.client.operation.duration`, `lambdaorm.query.duration`…), in Prometheus as
    `http_server_request_duration_seconds`, `db_client_operation_duration_seconds`…;
  - **logs**: each line by OTLP linked to its span, and `logger.format: json`, the log data model of OpenTelemetry on
    stdout;
  - exporting never holds a query: bounded queues, sent from threads of their own; a collector that is down doesn't
    slow the requests.
- **The audit of the writes** (`audit.enabled`, now on by default; `audit.includeData`): a JSON line `type: audit` on
  stdout for each `execute` that writes (named queries and interactive transactions too), script and stage import, with
  the credential, the actions and entities, the rows, the time, the result and the `traceId`; with an endpoint, a log
  record `audit` in the trace of its request.
- `observability.exporter.headers` in the file stops the start: the tokens of the exporter go only in
  `OTEL_EXPORTER_OTLP_HEADERS`.
- **λORM 0.1.20**: the endpoint of each signal, the sampler, the resource and the interval of the metrics of the
  configuration; `db.query.summary`; the names of Prometheus with the suffix of their unit.

### 9.36.0 (2026-12-19)

- **λORM 0.1.19**: a grouped query that sorts or filters by the alias of an aggregate of its map
  (`map(p => ({ total: sum(p.total) })).sort(p => desc(p.total))`, `having(p => p.total > 10)`) works: the sort used the
  property of the entity with the alias' name (an error in Postgres, the wrong order in SQLite), and the having named
  the alias, which Postgres doesn't see there.

### 9.35.0 (2026-12-19)

- **λORM 0.1.18**: many queries with several includes at once no longer hang until they time out: with every connection
  of the pool held by a query that waited for another to read its includes, none ended. A query now takes another
  connection only if one is free, and reads its includes one after the other otherwise.

### 9.34.0 (2026-12-19)

- **λORM 0.1.17**: an `update` with an include inside an include of compositions
  (`Properties.update().include(p => p.thresholdBands.include(b => b.values))`) saves the children of the children too;
  it lost them without an error.

### 9.33.0 (2026-12-18)

- **Queries across sources**: a `map`, a `sort`, a `having` or a `filter` with a field of a relation of another source
  (`p.country.name`) no longer fails with *Not exists entity* or *not found mapping*: the gateway built it as a JOIN to
  know if it reads or writes, before λORM split it. `plan` gives the sentence of each source and `inMemory`.
- The prompts `from-sql` and `mock-stage` ask for the mapping of one entity, not for all of them.

### 9.32.0 (2026-12-18)

- **Prompts of the MCP of a schema**, one for each job that repeats, for any schema: `ask`, `explore-entity`, `from-sql`,
  `model-change`, `case-queries` and `mock-stage`, besides `start`. Each one is a file of `assets/prompts/` (a header and
  a template): a new prompt is a new file. `prompts/list` gives the ones whose tools the credential has; `prompts/get`
  answers `-32602` when a required argument or a tool is missing.

### 9.31.0 (2026-12-18)

- **λORM 0.1.16**: `stage import` leaves out the rows of an entity the schema doesn't have, as before 0.1.15 (it
  failed with *Entity Employees not found*; 9.30.0 had no image because of it).

### 9.30.0 (2026-12-18)

- **λORM 0.1.15**: `stage import` (and the seed) inserts each entity in its own step, composite children too (taken
  out of their parent's rows, once even when they come under two parents), ordered by what they reference, and only the
  entities that bring rows; so a cycle through composite children is ordered or cut like a direct one (it failed with
  *cannot be sorted by their relations*).
- The example of the MCP tool `stage_import` gives the data as `stage_export` returns it
  (`{ "entities": [{ "entity", "rows" }] }`; it said `{ "Countries": [] }`, which failed with *missing field entities*).

### 9.29.0 (2026-12-18)

- **λORM 0.1.14**: `stage import` (and the seed) imports entities whose relations make a cycle: the optional relations
  that cut it are inserted null and set once every row is in (it failed with *cannot be sorted by their relations*); a
  cycle of required relations fails naming each relation once. `stage delete` uses the same order.

### 9.28.0 (2026-12-18)

- **λORM 0.1.13**: a string in a `json` property that is not JSON text is written as the JSON string it is (`dry` →
  `"dry"`; it failed in Postgres with *invalid input syntax for type json*), so what is read from a json column can be
  written back; the check of the `enum` of an optional property with no value passes (it failed with *invalid value for
  property*).

### 9.27.0 (2026-12-18)

- **`context.username` is the name of the user**: the context of λORM of every request carries `username` (who calls,
  unless its identity already says it), as the documentation said: a `default: context.username` or
  `writeValue: context.username` of the schema (the audited `createdBy` / `updatedBy`) was left null, and an insert
  into an entity with `updatedBy` required failed (`Cannot be null property updatedBy`).

### 9.26.0 (2026-12-17)

- **A way in for an agent that knows nothing of λORM**: the guide `lambdaorm://guide/start` (what λORM and the gateway
  are, the first five calls, the query language in one box with SQL → λORM, where everything else is, the rules), first
  in the resources and in `docs_search`; the instructions of the MCP send the agent to it first.
- **The prompt `start`** in the MCP of each schema (`prompts/list`, `prompts/get`; capability `prompts`): the guide, the
  names of the entities of the schema and, with the argument `task`, the task. In Claude Code, `/mcp__<server>__start`.

### 9.25.0 (2026-12-17)

- The documentation for the agent synced with the wiki (the IDE's AI › MCP › Resources).

### 9.24.0 (2026-12-17)

- **The documentation of the AI agents** for the agent itself: the pages of the new section *AI agents* of the wiki
  (connecting an agent, its tools, the roles and users of the agents, sessions, how to work) served as
  `lambdaorm://docs/ai/<page>`, in `docs_search` and `docs_read` (`section: "ai"`).

### 9.23.0 (2026-12-17)

- **Every connection among the sessions** (docs/DATA_GATEWAY_SESSIONS_PLAN.md §7.1): besides the logins of management,
  every client that connects with its credential to REST, WebSocket or MCP (an AI agent too) is listed in
  `GET /sessions?all=true` while it is active, with its user, its roles, its transport, its client (the `clientInfo`
  of MCP's initialize), its key and what it called last. Its token is random and never given; the limit of sessions
  per credential doesn't count them.

### 9.22.0 (2026-12-17)

- **The AI agents come with every gateway** (docs/AI_MCP_TOOL_WORK.md §10, docs/DATA_GATEWAY_AUTHORIZATION.md §3.4.1):
  in each schema the roles `agents.security`, `agents.modeler`, `agents.developer`, `agents.performance` and
  `agents.analyst`; the role of the administration `agent_admin`; and the users `agent-<role>` and `agent-admin`,
  without a key unless `DATA_GATEWAY_AGENT_<ROLE>_KEY` gives one (or it is created in the administration). The
  configuration overrides one by naming it; `authorization.agents: false` and `orm.schemas[].authorization.agents:
  false` turn them off. A schema created in management gets them.
- **The view `agents`** (every entity, read only, `pii: mask`, one role per kind of agent): a new workspace is born with
  it; `model_agents_view` and `POST /admin/workspaces/{path}/agents-view` add it to one without. A role of a view the
  schema doesn't have reads nothing but keeps its actions (before: every call failed, "View: agents not found").
- **`model_review` warns of a view that masks the personal data when no property is marked `pii`** (`piiUnmarked`).

### 9.21.0 (2026-12-17)

- **Every MCP tool in the permissions**: `GET /admin/access` gains `tools` (every tool of the MCP of a schema and of
  management: its server, title, the permissions that show it, whether it writes and what the configuration must say
  too: `mcp.workWrites`, `mcp.adminWrites`, `scripts.enabled`, `transactions.enabled`, `freeQueries`) and
  `toolsByPermission`. The IDE lists them on its page of permissions.
- **Roles for AI agents** (docs/AI_MCP_TOOL_WORK.md §10): the template of a view `agents` (`pii: mask`) and five
  roles (security, modeler, developer, performance, analyst) with what each may do besides reading.
- `command_preview` no longer says that `fetch` has a preview: its `command` lists only the ones that change the
  databases or the model; the ones that only read (`fetch`, `version`, `export`, `migrations`, `test`) run with
  `command_run`.

### 9.20.0 (2026-12-17)

- **The tools of work in the MCP of a schema** (docs/AI_MCP_TOOL_WORK.md): what the IDE does with a connection, for an
  agent with only the schema's MCP (its key in a header, no session): its workbench (`workbench_list`, `workbench_get`,
  `workbench_save`, `workbench_remove`: folders, queries, scripts, diagrams, panels), its model (`model_get`,
  `model_patch`, `model_references`, `model_validate`, `model_history`), its projects (`project_list`, `project_get`,
  `project_create`, `project_element_save`, `project_element_rename`, `project_element_remove`,
  `project_function_test`) and the commands on its databases (`command_list`, `command_preview`, `command_run` with the
  preview's `previewId`, `job_list`, `job_get`). They run the code of management: the same permissions, versions (412)
  and audit. Each with examples and its `outputSchema`. The ones that write only with **`mcp.workWrites: true`** (off by
  default).
- **The documentation for an agent, in the MCP of a schema**: short guides (`lambdaorm://guide/work`, `…/schema`,
  `…/scripts`, next to `…/expressions`) and the English pages of the wiki (`lambdaorm://docs/<section>/<page>`:
  queries, schema, usage, gateway, IDE), embedded in the binary (offline, of the version that answers;
  `scripts/sync-docs.py` copies them). As resources and as two read-only tools for every credential: `docs_search`
  (the best pages for a text, with the lines where it is) and `docs_read` (a whole page).
- **`model_review`**: a deterministic checklist of the domain, each finding with its place (`at`) and severity —
  relations to entities or properties that don't exist, unknown enums (error); no primary key, empty enums (warning);
  no description, texts without a length, relations without a target, unused enums (info).

### 9.19.1 (2026-12-17)

- **The output schemas of the MCP tools are flat**: every definition written in place (no `$ref` / `$defs`) and no
  `anyOf` / `allOf`, so that any client reads every field without resolving references (the IDE showed none for
  `schema_entities`, `schema_enums`, `schema_sources`, `schema_mappings`, `schema_stages`, `orm_plan`, `admin_job`,
  `admin_command_run`, nor the fields of a list of definitions). A tool that answers all or one by name has both in
  one object: the list under its key and the fields of one item. A test checks every schema is flat.

### 9.19.0 (2026-12-17)

- **Every tool of both MCPs (a schema's and the administration's) declares its `outputSchema`** in `tools/list`: what it
  answers, each field described, with `examples`, so that an agent knows what it gets before it calls. A named query's
  comes from its model (its fields and those of its includes). The schemas are open (never `additionalProperties:
  false`) and require only what is always there.
- A tool with an output schema always answers `structuredContent` in that shape, whatever its size (MCP asks for it): a
  value that is not an object goes under a key of its own (`orm_execute` and named queries `{ rows }` / `{ row }`,
  `orm_execute_script` `{ rows }` / `{ value }`, `orm_model` `{ fields }`, `schema_views` `{ views }`, a list of
  `schema_entities` `{ entities }`, `admin_jobs` `{ jobs }`, …). The text content is unchanged (the value as REST gives
  it): the clients keep reading it. Tests check that every tool has one and that its examples fit it.

### 9.18.0 (2026-12-17)

- **Every tool of both MCPs (a schema's and the administration's) has several examples** in its input schema: JSON
  Schema `examples` (the requests) and `x-examples` (`[{ name, description, request }]`), over the entities of the schema
  (its first entity, its key, a text field, a relation, an enum) and, in the administration, the first schema the
  credential reads. A named query has one, with a value for each parameter. A test checks that every example fits the
  input schema of its tool.

### 9.17.0 (2026-12-17)

- `GET /transports` tells `mcpWebSocket` too (as the gateway in Node) and, on `mcpHttp`, `legacySse`: the IDE lists
  them in its Endpoints.
- The OpenAPI documents `GET /{schema}/subscribe` (tag `subscriptions`): its parameters and its events
  (`text/event-stream`); `GET /transports` says `ssePath` on `http`.

### 9.16.0 (2026-12-16)

- **The connections and the transaction of an execution** (λORM 0.1.12): `options.maxConnections` and
  `options.maxConnectionsPerSource`, the connections it takes at once (of all its sources, of each one: the first of
  each source always; more, to read the includes in parallel, only if they fit); `options.transactional`, `true` in a
  transaction (a read too), `false` without one (each sentence commits on its own, a script too); without it, as
  before.
- **A script takes its `timeout`, `maxIterations` and `rollback`** from its options (`POST /script`): the first two
  never more than `scripts.timeoutMs` / `scripts.maxIterations`; before, the gateway always used its limits.

### 9.15.0 (2026-12-16)

- **The trace of an execution** (`options.trace`, docs/TRACE.md, λORM 0.1.11): `execute` also gives what λORM did for
  it, as a tree of spans with their times (the expression, its compilation, the connections, each sentence with its
  includes, the transactions, the cursor of a read in streaming): as JSON `{ result, trace }` (a failure, in
  `details.trace`), in streaming the lines `{"@trace": event}` among the rows as they happen, by WebSocket the
  notifications `query.trace`. Without `options.trace` nothing changes.

### 9.14.0 (2026-12-15)

- **The users and the roles from the administration** (docs/DATA_GATEWAY_AUTHORIZATION.md §8), as the IDE manages
  them: `GET /admin/users`, `PUT /admin/users/{name}`, `POST …/keys` (a new API key, its value shown once),
  `DELETE` and `POST …/revert`; the same for `/admin/roles/{name}` (of the administration) and
  `/admin/schemas/{schema}/roles/{view.role}` (what the gateway adds to a role of λORM of a schema); `GET /admin/access`,
  `/admin/scopes`, `/admin/changes` and `/admin/state`. They are kept in the state of the gateway over those of the
  YAML (a removed one of the YAML stays removed, revert goes back to it), with passwords and keys only as their
  hashes, every change recorded with who, when, before, after and its reason (never a secret). Nobody gives itself
  what it doesn't have, and some role of the administration keeps the action `roles`. Every replica reads them again
  when they change (`state.refresh`, 30 s by default). The creator of a workspace keeps `default` of it.
- Fix: forgetting the state of the IDE of one credential (`PUT /admin/session` with `state: null`) removed the one
  of every credential: the delete of the state of the gateway had no filter.

### 9.13.0 (2026-12-15)

- **The history of a schema**: every change of the administration (the whole `lambdaORM.yaml`, an element of it, the
  `.env`, the file of a project, a new project, an element of a project) goes to `<paths.logs>/changes.jsonl` as an
  event `schema.change` with who, the target, the element before and after, the JSON Patch and the versions, the
  format of λORM and of the gateway of Node; `GET /admin/workspaces/{schema}/history` reads it, the newest first
  (`since`, `target`, `kind`, `limit`, `cursor`), the changes the gateway of Node wrote too. A change of the
  `lambdaORM.yaml` leaves its version in `schema.hash`, for λORM not to take it as a change from outside.
- **The state of the IDE survives a restart**: `GET|PUT /admin/session` (the tabs of each credential, with their
  drafts) keeps it in the state of the gateway (`dg_ui_states`, created by the push of the start), where the sessions
  are: SQLite in the volume, or `state.source` shared by every replica. Without a state (sessions in memory), in
  memory as before.
- **The projects of the application** in the administration, as the explorer of the IDE uses them:
  `GET|POST /admin/workspaces/{schema}/projects` (a new one in its file and in `application.projects`),
  `GET|PUT …/projects/{name}` and `GET|PUT …/project-file?file=` (the file of a project, with `If-Match`: 412 when it
  changed), `POST|PUT|DELETE …/project-elements` and `POST …/project-elements/rename` (a folder, a query, a script, a
  listener, a task or a function added, changed, renamed or removed, keeping the comments of the file; a renamed one
  takes the new name in its signature and in the calls of its tests) and `POST …/function-tests`. A change is kept
  only if the schema starts with it and, of a function or a script, its tests pass: else the file is put back and the
  answer is 422 (`SchemaStartError`, `FunctionTestsError` with the reports).

### 9.12.0 (2026-12-15)

- **The workbench**: `GET /admin/workbench` reads what is saved in each workspace (`workbench/`: folders, queries,
  scripts, diagrams and panels, one file each) and `PUT /admin/workbench` and `POST /admin/workbench/remove` save, move,
  rename and delete them, with the version of each item (412 when it changed since it was read) and the lock of the
  workspace (`.lambdaorm.lock`, the one of the gateway of Node). The files are the ones the gateway of Node writes, so
  the IDE shows the queries and diagrams saved with it. A new workspace has its `workbench/`.

### 9.11.0 (2026-12-15)

- **The whole metadata of a query** (λORM 0.1.10, `Orm::describe`): `POST /{schema}/metadata` (`query.metadata` of the
  WebSocket, `orm_metadata` of MCP) gives, besides what it gave, by sentence its source, mapping and table, the sentence
  it runs, its clauses as written and as resolved, the filters the mapping and the view add (with their origin), and
  how each field is read and written (`column`, `readMappingExp`, `readExp`, the mask of the view, `writeExp`,
  `default`), for reads and writes. It needs the new action **`metadata.read`** of a role (`'*'` and `default` have
  it); `plan`, `model`, `parameters` and `constraints` stay as they were, with `read` (docs/pending/METADATA.md).

### 9.10.2 (2026-12-15)

- λORM 0.1.9: `push` on tables that already exist adds what the model has and they don't: their unique key (unless
  the database has it as a unique index), their indexes and their foreign keys, compared by their columns as `fetch`
  does; an entity with `constraints` no longer stops it. On PostgreSQL the reading of a database sees a unique index
  that a foreign key of another table uses, and on MongoDB the indexes of an empty collection.

### 9.10.1 (2026-12-15)

- λORM 0.1.8: an enum and each of its values have `description` (an enum that extends another inherits its values, each
  with its own, not the one of the enum). The typings (`/{schema}/typings`) and the `model.ts` of `build` have them as
  JSDoc, and the models of the other languages as their doc comments.

### 9.10.0 (2026-12-15)

- The descriptions of the domain as JSDoc in the typings (`/{schema}/typings`): the editor of queries shows them on
  hover over an entity, a property or a relation.
- λORM 0.1.7: the code of `build` has them as the doc comments of each language: JSDoc in `model.ts` (the class, its
  `Qry` interface and its `Queryable`), and the comments of Go, C#, Java, Kotlin, Rust and Python in their models.

### 9.9.0 (2026-12-15)

- λORM 0.1.6: **descriptions**. An entity, a property and a relation of the domain have `description`, and so do a view
  and a role. A view gives its own to an entity (`entities[].description`), a property (by its name) or a relation
  (`entities[].relations: [{ name, description }]`); what it doesn't say keeps the one of the domain. The domain of a
  view (`/entities`, MCP `schema_domain`, `schema_entities`) has them. A role gives none (a schema error), and a view
  that only describes reads and writes as the domain.

### 9.8.2 (2026-12-15)

- λORM 0.1.5: a member of the entity written without the variable of the arrow (`part.name` for `r.part.name`) is a
  `SintaxisError` that suggests the variable (`did you mean r.part.name?`); before, it was a parameter that read null,
  with no join.

### 9.8.1 (2026-12-14)

- λORM 0.1.4: the SQLite it bundles is 3.54 (rusqlite 0.41), without CVE-2026-119375 (a database file with its `-wal`
  written by a less trusted party).

### 9.8.0 (2026-12-14)

- λORM 0.1.3 (lambdaorm, lambdaorm-base, expr3, h3lp, lambdaorm-cli): a to-one include is read once per query (a cache
  in memory per read, `options.includeCacheSize`, default 200 000, 0 = off), and rows are decoded and joined with
  fewer copies (tpch lab: C1 14.9 → 10.0 s, the same answers byte by byte).
- The answer of a read (`execute`, `query`) is written in pieces of 1 MB and sent as they are, with its
  `Content-Length`; its ETag is hashed while it is written and the result is freed after answering, not before (a read
  of 2 M rows: seconds less).
- It passes the conformance suite (`packages/conformance`) on its five transports, with the subscriptions and every
  client; `data-gateway-image.yml` runs it before pushing the image.
- **Files** (docs/FILES_AND_PANELS.md): `files` (global or `orm.schemas[].files`) with storages `s3` (SigV4 in the query
  string: AWS, MinIO, R2…) and `azureBlob` (service SAS), and the properties that keep their keys. `GET /files`,
  `POST /files/{entity}/{property}/upload` (`{ name, type, size }`: its type and its size within what the storage
  takes, `FileTypeError` 415, `FileTooLargeError` 413; the key made by the gateway) and
  `GET /files/{entity}/{property}/url?key=` (only a key a row of its view has); over WebSocket `files.list`,
  `files.upload`, `files.url`.
- **Subscriptions** (docs/SUBSCRIPTIONS.md): `GET /subscribe?entity=… | ?query=…&data=… | ?name=…` as Server-Sent
  Events, and `subscribe.entity`, `subscribe.query`, `unsubscribe` over WebSocket: `data.changed` of an entity (its
  keys, only those the view of who subscribed sees), `query.changed` with the new result (run again at most once per
  200 ms, sent only when it changed), `subscription.failed`.
- The transports `mcpWebSocket` (MCP on a WebSocket at `{schema}/mcp`) and, with `transports.mcpHttp.legacySse`, the
  HTTP+SSE of MCP (`GET {schema}/sse`, `POST {schema}/messages?sessionId=`).
- The keys of the context a client chooses (`orm.schemas[].authorization.context`: `{ query, ttl }`) in
  `options.context`: checked by their query (as default.owner, with the context of the identity), kept ttl seconds;
  403 `ForbiddenError` for a value that is not of who calls.
- A write with a credential that only reads is 403 `ForbiddenError` (the permission it lacks), as in the Node gateway;
  a refusal within its permission (a row out of its `writeExp`) stays λORM's `AuthorizationError`.
- `options.batchSize` of a read in streaming out of 1..10000 is 400 `ValidationError` (it was clamped).
- The named queries on an entity the view of who calls excludes are not listed (nor tools of MCP).

### 9.7.0 (2026-12-13)

- **Test of the connections** (docs/SOURCE.md §10), for the form of a source in the IDE:
  `POST {basePath}/admin/workspaces/{schema}/sources/check` (`{ stage?, sources?, timeout? }`) opens a connection of
  the sources of the schema with the pools it serves with (λORM's `check_connections`) and answers
  `{ checks: [{ source, ok, ms, error? }] }` (`infrastructure.read`);
  `POST {basePath}/admin/workspaces/{schema}/sources/test` (`{ dialect, connection, name?, timeout? }`) opens once a
  connection that is not saved, with its `${VARIABLES}` solved as λORM solves those of the schema (and from the `.env`
  of the schema, saying when the gateway doesn't have one yet), asks the server something (`SELECT 1`, MongoDB's
  `ping`, a TCP connection to the host of an API) and closes it: `{ ok, ms, dialect, error?, note? }`
  (`infrastructure.write`: it opens a connection where it is told). The timeout is 10 s by default, 60 s at most; a
  missing SQLite file is not created. The MCP of management has them as `admin_sources_check` and
  `admin_connection_test` (this one only with `mcp.adminWrites`).

### 9.6.0 (2026-12-13)

- `build -l java` writes the metamodel of each entity (`QProduct.java`: its properties as expressions of their type,
  its relations as methods) for the typed queries of the Java client (`repository.query(QProduct::new)`); not with
  `jpa`. `build -l csharp` writes `Metamodel.cs`, the metamodels of the C# client (`repository.Query(p => new
  QProduct(p))`), and `build -l go` writes `metamodel.go`, those of the Go client (`gateway.Typed(repository,
  NewQProduct)`).
- `build -l kotlin` writes `Metamodel.kt` (not with `jpa`): the metamodels of the typed queries of the Java client
  from Kotlin (`repository.query(::QProduct)`).
- `build -l python`: the code of the Python client, `model.py` (a dataclass per entity, with `from_json` and `to_json`
  for the names of the JSON, and its metamodel for the typed queries), a `<entity>_repository.py` per entity and
  `__init__.py`.
- `build -l rust`: the code of the Rust client, `model.rs` (a serde struct per entity and its metamodel for the typed
  queries, the one of `lambdaorm build -l rust` on `lambdaorm_gateway::typed`), a `<entity>_repository.rs` per entity
  on the `Repository` of the client, and `mod.rs`; the MCP of management (`admin_build`) takes it too.
- The MCP of management: `POST {basePath}/admin/mcp` on the `management` port (with the session of `/sessions`), each
  endpoint of `/admin` a tool with the same permissions (`admin_workspaces`, `admin_schema_get`, `admin_commands`,
  `admin_command_preview`, `admin_build`, `admin_structure`, `admin_validate`, …). The tools that write
  (`admin_schema_put`, `admin_schema_patch`, `admin_variables_set`, `admin_command_run`, the workspaces) only with
  `mcp.adminWrites: true`: by default an agent proposes a change and a person applies it.

- Every operation of a schema is a tool of its MCP: `orm_call` (the procedures), `transaction_begin`,
  `transaction_commit`, `transaction_rollback` (and `transaction` in `orm_execute` and `orm_execute_script`, with
  `transactions.enabled`), `queries_list`, `schema_typings`, `gateway_whoami`, `gateway_ping`. `general.whoami` over
  WebSocket, as `GET /whoami`.

- The procedures and functions of the databases the schema declares (G3, L10 of λORM): `POST /call/{name}`
  (`{ parameters, options }` → `{ out, rows, value }`) and `procedure.call` over WebSocket, with the action `call` of a
  role (a new one: the others don't change), on the source the stage says, by the names of its mapping. A declared
  function is also usable in a query, by its name. No SQL of the client: only what the schema declares.

- The schema a client generates (G10, for the schema generation of JPA): the command `generate`
  (`POST /admin/workspaces/{schema}/commands/generate/preview` with `{ stage, view?, schema: { entities, mappings },
  action }`, then its run with the `previewId`) puts the entities in the domain of the `lambdaORM.yaml` and their
  mappings in the mapping of each source of the stage, and applies their DDL there (`create` push, `drop`,
  `drop-and-create`); its preview gives the diff and the SQL (`create`, `drop`: the whole DDL of the entities; `push`,
  `dropExisting`: what running it does). `action: none` only shows. Only the owner role of the schema
  (`<schema>.default.owner`) runs it. A command added: the others don't change.

- Interactive transactions (G1): with `transactions: { enabled: true }` (off by default; `idleTimeout` 30s,
  `maxLifetime` 5m, `maxPerCredential` 5, `maxTotal` 100) and the action `transaction` of a role, `POST /transactions`
  (`{ stage?, view? }` → `{ id, stage, view, expiresAt }`) opens one; `execute` and `script` run in it with the header
  `X-Data-Gateway-Transaction` (on WebSocket, `params.transaction`; `transaction.begin`, `.commit`, `.rollback`), and
  `POST /transactions/{id}/commit` or `/rollback` end it. Only the credential that opened it sees it (another: 404);
  its stage and view are those of its begin (another: 400); one statement at a time (another meanwhile: 409); idle
  or too old, rolled back. Not on MCP. On λORM's own transaction (L11).

- The context of a trace of W3C (G9): each request is a span under the `traceparent` of who calls (the HTTP header,
  also of the handshake of a WebSocket, or the `params._meta.traceparent` of a JSON-RPC or MCP message) or of a new
  trace; HTTP answers it in `traceresponse`, and the log lines of the request end with `trace=<trace id>`. With
  `logger.level: debug`, each HTTP request is a line with its method, path, status and time.

- `GET /sources` (and `schema.sources`, `schema_sources`) gives what the engine of each source can do,
  `capabilities: { transactions, locks, joins, sequences }` (from its dialect), and the `entities` the stage of who
  calls reads from it: a client checks an operation the source can't do before sending it (the provider of JPA, a
  pessimistic lock on MongoDB) and says why, instead of the opaque error of the source.

- An error of the database has its `category`, the same for every dialect (`unique`, `foreign_key`, `not_null`,
  `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout`), and the `entity` and `action` (`insert`,
  `update`, `delete`, `select`) of the sentence that failed: in the body of REST, the `data` of JSON-RPC and the
  `structuredContent` of MCP. The category comes from the code of the database, or from its message when the code
  doesn't say it (MySQL `23000`, SQLite) or there is none: an error inside a script, which λORM gives as text (L16),
  is classified too, with the status of its category (409, 400 for `not_null` and `check`, 504 for `query_timeout`)
  instead of 500.

- `GET /sources` (and `schema.sources`, `schema_sources`) gives the `mapping` of each source with its name and dialect
  (never its connection): with `/mappings/{mapping}/{entity}`, a client knows the tables and columns of the entities of
  its stage (the provider of JPA maps classes of `@Table` and `@Column` to them).

- `GET /entities`, `/entities/{entity}` and `/domain` (and `schema.entities`, `schema.entity`, `schema.domain` over
  WebSocket) take a `view` (`?view=public.writer`): the domain of that view, if the credential may use it (the
  entities it has, the properties it shows), not only the one of the connection. A client that works in a view (an
  EntityManager of JPA) reads by it what it can include.

### 9.4.0 (2026-12-11)

- `build` with `jpa` (`dgw build -l java --jpa`, java and kotlin): the classes carry the annotations of JPA that
  the providers `data-gateway-jpa-3.1` and `-3.2` read (`@Entity(name)`, `@Id`, `@GeneratedValue`, `@OneToMany`,
  `@ManyToOne`, `@OneToOne`; a relation `composite` with `cascade = ALL` and `orphanRemoval`, EAGER if it is a list).
  On lambdaorm-rust #5.
- The wildcards of the actions of a role (`['*']`, `['stage.*']`) are expanded among the actions of its kind of role
  (of the administration or of a schema): a role with `*` had none of them. `/admin/me` shows the actions they give.
- A session of management opened by the anonymous (when management had no authentication) is revoked when it asks
  for a credential: it kept working, with none of the actions of the administration.

### 9.3.0 (2026-12-11)

- `build` (and `dgw build -l`) generates the code for the clients of Go, C#, Java and Kotlin (`language` go, csharp,
  java, kotlin): the model of the domain (a struct or a class per entity, with its relations, and the values of the
  enums as constants) and a repository per entity on the `Repository` of the client, in the package or namespace of
  `namespace` (by default, the one of `paths.domain`). On lambdaorm-rust #4.
- A script that throws a status (`throw { status: 422, message: "…" }`) answers that status, its message and its
  `name` (`ScriptError` by default): it was a 500 whose message was the JSON of the value.

### 9.2.0 (2026-12-10)

- `build` (and `dgw build`) generates the code of an application that consumes the gateway: `model.ts` imports from
  `@lambdaorm/data-gateway-client-node`, the repositories take its `DataGatewayClient`
  (`new CountryRepository(client)`) and the queries of `queries.ts` run by their name with `client.query`. It was the
  code of `@lambdaorm/lib`, deprecated (lambdaorm-rust #3).

### 9.1.1 (2026-12-10)

On λORM in Rust with two fixes the labs of dgw found (lambdaorm-rust #2):

- A query across sources lost the includes of a composite child: the details of an order in MongoDB came without
  their product, in another database.
- An import whose listeners write (`orm.execute`, such as the replication of a stage in another) failed with
  "orm.execute runs inside a script or a transaction": they write in the transaction of the import now.

### 9.1.0 (2026-12-10)

- **The state of the gateway** (docs/GATEWAY_STATE.md): a schema of λORM of its own, `state.source` (`dialect`:
  SQLite, PostgreSQL, MySQL, MariaDB, SqlServer, Oracle; `connection`), by default SQLite in
  `<orm.workspacePath>/.data-gateway/state.sqlite`; its tables (`dg_…`) created on start by `push`.
- **The sessions of management in the state**: they survive a restart, and every replica on the same database (a
  PostgreSQL) shares them: a revocation is seen at once by HTTP in any replica, and by a WebSocket of events within
  5 s; `connected` is a socket in any replica. `transports.management.sessions.store: memory` keeps them in the
  replica as before (also without `state.source` nor `orm.workspacePath`).
- **Passwords as scrypt hashes** (`scrypt$<salt>$<hash>`, the format of `@lambdaorm/data-gateway-node`), verified once
  and remembered (Basic sends the password on every request).
- Fixed: an `authentication` with `methods:` and without `adapter: methods` (as the documentation writes it) was read
  as `adapter: none`, so every request came in as anonymous.
- **Workspaces in management**: `POST /admin/workspaces` (template `empty` or `copyOf`, `name`, `description`)
  creates one under `orm.workspacePath` and serves its schema at once; `DELETE /admin/workspaces/{schema}?confirm=`
  moves it to `.trash` and stops serving it (the action `schema.admin`). Its creator gets the sections of its schema
  until a restart.
- **One element at a time**: `PATCH /admin/workspaces/{schema}/schema` (`set`, `add`, `remove`, `rename` with what
  points to the element, `expected` for two people on one schema), `POST …/references`; the `lambdaORM.yaml` is written
  only where it changed, keeping its comments, order and style (byte-identical when nothing changes).
- `PUT /admin/workspaces/{schema}/variables`: sets and removes variables of the `.env` (never answers a value) and
  reloads the schema.
- **The commands of λORM as jobs** (docs/CLI.md §3.2): `GET /admin/workspaces/{schema}/commands`, `POST
  …/commands/{command}/preview`, `POST …/commands/{command}` (202 and the job), `GET …/jobs`, `GET …/jobs/{id}`:
  `version`, `fetch`, `export` (`save` in `data/`), `import`, `push`, `drop`, `migrations`, `migrate`, `seed`, `test`,
  `pull` (`keep`, `columns`, `names`, `tablePrefix`), `introspect`, `incorporate`, with `source` and `entities` where
  they apply. Those that change the databases or the `lambdaORM.yaml` run only what their preview showed (`previewId`,
  once, 10 minutes, the same file); `allowDestructive` needs the action `destructive`. One at a time per schema (409
  `BusyError`); `job.started` and `job.finished` on the events of management; the record of each one in
  `orm_state/jobs/`. `pull`, `introspect` and `incorporate` write the `lambdaORM.yaml` only where it changed.
- **The code of a schema**: `POST /admin/workspaces/{schema}/build` (`language: node`, `model`, `repositories`, `view`,
  `allRoles`; `content`: the text of each file; `write`: in the workspace, the model rewritten and a repository only
  when it is not there) and `GET …/build.zip`, under `<paths.src>/node/<paths.domain>`, as `lambdaorm build`
  (`sourceCode.write`). No package is installed.
- **`adapter: jwt`** (also among `methods`): the tokens of an identity provider, as `@lambdaorm/data-gateway-node`
  (`issuer`, `audience`, `jwksUri` or its discovery, `secret` for HS256, `algorithms`, `clockTolerance`,
  `principal.name`, `principal.roles.claim`, `context`); RS, PS, ES256/384, HS and EdDSA, the JWKS cached and read
  again for a new `kid`; an issuer that doesn't answer is a 503. A session opened with a JWT lasts as long as the token;
  `POST /sessions/current/renew` with a new token of the same user extends it (same id, token and sockets).
- `GET /admin/workspaces/{schema}/sources/{source}/structure` and `GET …/structure` (every source of the stage): what
  λORM reads of the databases, in a stage (`infrastructure.read`).

### 9.0.1 (2026-12-10)

- On lambdaorm-rust after its hexagonal architecture (ports and adapters by context, as `@lambdaorm/lib`): the same
  behavior and API; the image is now built by `data-gateway-image.yml` from a checkout of lambdaorm-rust's `main`.

### 9.0.0 (2026-12-10)

The λORM Data Gateway on λORM in Rust (`lambdaorm`, `lambdaorm-base`, `expr3` 0.1.0 from a local checkout of
lambdaorm-rust). It takes the name `data-gateway` (`packages/data-gateway`, image `flaviorita/data-gateway`) and
continues its versions from 9.0.0; the gateway on Node, up to 8.2.1 published as `flaviorita/data-gateway`, becomes
`packages/data-gateway-node` (`@lambdaorm/data-gateway-node`, image `flaviorita/data-gateway-node`).

The configuration of `@lambdaorm/data-gateway-node` and its transports `http`, `webSocket`, `mcpHttp` and
`management` (sessions, `/admin` for the data-gateway-ide, `/events`), authentication `none` and `local`, the
authorization by roles and views of λORM. What is not done yet: docs/pending/DATA_GATEWAY.md.

- The rows of a read go straight from λORM's values to JSON bytes (no `serde_json` tree in between), off the runtime.
- A read in streaming serializes each batch in a task of its own while λORM reads the next one (two batches ahead).
- mimalloc as the allocator: on a read of 270 000 rows, −120 ms, and freeing the result 149 → 62 ms.
- Every port of a transport from a variable (`$DATA_GATEWAY_*_PORT`), as in `@lambdaorm/data-gateway-node`, so that
  the two gateways run side by side (`lab/two-gateways`, `lab/tpch`).

## Before 9.0.0 (history) {#before-9-0-0}

The versions before 9.0.0, kept as the history of the project.

### 8.3.0 (2026-12-10)

- **Renamed**: the image is `flaviorita/data-gateway-node` (and its tags `data-gateway-node-v<version>`).
- **`server.maxStreams`**: the reads in streaming open at once in each worker of a schema (global or per schema; `0`,
  the default, is no limit). Over it, `429 TooManyRequestsError` with `Retry-After` at once, counted in
  `data_gateway_throttled_total`. Set it below the `max` of the pool ([Configuration](Configuration.md)).
- **A few reads in streaming with includes no longer block the pool of their schema** (`@lambdaorm/lib` 7.1.3).
- **`textDates: true`** in the `connection` of a PostgreSQL source (`@lambdaorm/lib` 7.2.0): a `DATE` comes as the text
  Postgres writes, `"1996-03-13"`, ~7 times cheaper as JSON, also in streaming.

### 8.2.1 (2026-12-07)

- **A read in streaming whose client leaves no longer hangs** ([NDJSON](Rest.md#streaming) compressed with `br` or
  `gzip`): after each batch the answer waited for the flush of its compressor, which never comes once the client is
  gone, so the request hung, and with it the stop of the gateway (`server.timeout` of grace). Every wait of the answer
  now ends when the client leaves, and the compressor is discarded.
- **A worker that doesn't stop in its grace is named**: on [shutdown](Operations.md#kubernetes) each worker gets
  `server.timeout` to finish what is in flight and is then terminated; the log now says which one didn't stop (the
  edge, a schema), as an error.

### 8.2.0 (2026-12-06)

With `@lambdaorm/base` 6.1.0 and `@lambdaorm/lib` 7.1.1: a real pool of connections in PostgreSQL (one MongoClient,
pools in SQL Server and Oracle), includes in parallel, faster parsers, bulk insert and prepared statements.

- **The `maxRows` of a role holds for every read** ([roles of a schema](Security.md#roles); before, only across
  sources): the database brings at most `maxRows + 1` rows and one more is **`422 TooManyRowsError`**
  (`details: { entity, maxRows }`), never a cut in silence. A read of such a role that answered every row now answers
  `422`: ask for a page (`.page(1, n)`).
- **[Reads in streaming](Rest.md#streaming):** `POST /execute` with `Accept: application/x-ndjson` sends one row per
  line as λORM reads them (a cursor of the database in PostgreSQL, MySQL and MongoDB), then `{"@end":{"rows":n}}`; an
  error after the first row is the last line, `{"@error":{…}}`. `options.batchSize` (1–10 000) is the size of the
  batches; the next one is read when the client took the one before. A write, or a query λORM solves in memory, is
  `422 StreamNotSupportedError`. Over [WebSocket](WebSocket.md#streaming), `query.stream` (its rows in `query.rows`
  notifications) and `query.cancel`.
- **[MCP](Mcp.md#results-and-errors):** `orm_execute` reads at most `mcp.maxRows + 1` rows (in streaming) and cuts
  there, without reading the rest: its `total` is then what it read, with `atLeast: true`.
- The `maxRows` of a [named query](Rest.md#named-queries) goes to λORM: the database brings at most `maxRows + 1` rows
  instead of all of them to be counted; its `422 TooManyRowsError` names the query (`details: { query, maxRows }`).
- `server.maxResponseBytes` is checked while a result is serialized, row by row: a result too large is `413` where it
  goes past the limit, before the whole JSON exists.
- The `details` of an error of λORM (`AuthorizationError`, `ViewError`, `TooManyRowsError`…) are kept across the
  channel to the schema worker: before, a request that ran in a worker lost them.
- **[Several workers per schema](Configuration.md#runtime):** `runtime.workers` (and `orm.schemas[].runtime.workers`,
  1 to 64; default 1) starts that many workers of a schema, in threads or processes. The edge sends each request to the
  one with fewer in flight: a heavy query no longer holds back the light ones of the same schema, and a schema uses
  more than one core. The first worker does what only one may do (the outbox, the consumers of the queue); a write of
  one worker drops the cached results of the others; `/metrics` sums them. The supervisor sees them as one: if one
  falls or hangs, all start again. Memory and pools are per worker.
- **[Compression](Configuration.md#reference):** the answers of `http` and `management` from
  `server.compression.threshold` (8 KB) go compressed when the client sends `Accept-Encoding`: `br` (else `gzip`) at
  their fastest level, out of the thread of the transport. `server.compression.enabled: false` turns it off.
- **Defaults for production** ([Transports](Transports.md#http), [Operations](Operations.md#kubernetes)):
  `server.keepAliveTimeout` (65 s) and `server.headersTimeout` (+1 s) for the servers of every transport (Node's 5 s cut
  connections a balancer still used). The rate limit goes by the address of the client:
  `transports.http.trustedProxies` / `transports.mcpHttp.trustedProxies` say whose `X-Forwarded-For` to believe (behind
  a balancer every client shared its address). **`rateLimit.max` defaults to 600** per 30 s (it was 30).
- **PostgreSQL connects within 10 s** (lib 7.1.1): a connect stalled by the network left every `execute` of the schema
  waiting forever. `connectionTimeoutMillis` in the `connection` of the source changes it (`0`: no limit).
- MongoDB: λORM's `stage push` creates the index of the primary key (`<collection>_PK`); a collection created before
  needs it once: `db.<collection>.createIndex({ <key>: 1 }, { name: '<collection>_PK', unique: true })`.
- Faster: the edge sends the JSON bytes the schema worker made without serializing them again (the same `ETag`); Basic
  verifies a password out of the thread of the transport, and not again for 60 s; an API key is found by its hash; the
  subscribers to the same query with the same identity share one run of it per write.

### 8.1.1 (2026-12-05)

- With `@lambdaorm/lib` 7.0.1: the rows of an include go into their parents in linear time. A page of 10 000 rows with
  four includes (15.3 MB) went from 8.4 s to 0.83 s, with the same result.

### 8.1.0 (2026-12-04)

- **`admin.model`** ([configuration](Configuration.md#reference)): the `model.ts` of each workspace (`src/node/domain`,
  the one of `lambdaorm build`) kept in step with the domain of its schema. Each time a version of the schema starts,
  the gateway generates it from the domain it serves and writes it if it changed: `update` (the default) rewrites the
  one there, `create` also writes it when there is none, `off` never. A version that doesn't start changes nothing.
- **[`GET /queries`](Rest.md#named-queries)** also gives the `signature` of a query and the `entity` of its rows, as
  the [IDE](../ide/index.md) 1.10.0 uses them to complete and run a query of a project.

### 8.0.0 (2026-12-04)

**Breaking (λORM 7):** a query, a script or a function is called by the name its signature says, `[namespace.]name`,
global without a namespace; it was always `<project>.<name>`.

- **[Named queries](Rest.md#named-queries) by that name:** `signature: Northwind.customersOf(country:string)` keeps
  `Northwind.customersOf` (`POST /queries/Northwind.customersOf`, the [MCP](Mcp.md#named-queries) tool
  `query_Northwind__customersOf`); a query without a signature, or with one without a namespace, is global:
  `customersOf`, `query_customersOf`. The limits of `orm.schemas[].queries`, the subscriptions and the approvals go by
  that name. The Northwind workspaces of the repository give their queries the namespace `Northwind`: their names
  don't change.
- **[Rename and remove an element of a project](Admin.md#projects):** `POST /admin/workspaces/{route}/project-elements/rename`
  `{ project, folders?, name, to, expected? }` (the name of its signature too, its namespace kept, and the calls of its
  own tests) and `DELETE …/project-elements` `{ project, folders?, name, expected? }` (a folder with what it has); `412`
  when it changed since it was read, `409` when the new name is taken. When the schema doesn't start, or a function or
  a script renamed fails its tests, the file is put back and the answer is `422` (`SchemaStartError` or
  `FunctionTestsError`).
- **A function or a script is tested by that name** when it is saved and in `function-tests`. **A script**
  (`type: script`: a signature, a body of 3xpr with `orm.execute`, tests with their `data`) is an element of a project
  too, saved only if its tests pass (they run in a transaction that is rolled back). REST, WebSocket and MCP don't serve
  the scripts of the projects yet.
- **[A function is saved only if its tests pass](Admin.md#projects):** `POST` / `PUT …/project-elements` of a function
  writes it, waits for the schema to reload, runs its tests and answers them in `tests`; when one fails, the file is put
  back and the answer is `422 FunctionTestsError` with `details.tests`. Without `orm.watch` it is only saved.
- **A new project, a new element:** `POST …/projects` creates a project in its own file (`projects/<name>.yaml`) and
  its reference in the `lambdaORM.yaml`; `POST` / `PUT …/project-elements` adds or changes a folder, a query, a script,
  a listener, a task or a function, keeping the comments (`application.write`).
- **The tests of the functions:** `POST …/function-tests` `{ functions?, stage? }` runs λORM's `executeTests` and
  answers its results by dialect; a function is blocked until they pass (`application.write`).
- **The files of the projects:** `GET` / `PUT …/project-file?file=` read and write the file of a project by the path
  the `lambdaORM.yaml` declares (`config.read`, `config.write`, `If-Match`).
- The structure of a source (`GET …/sources/{source}/structure`) has `dbSchema`, the schema of the database that was
  read. The state of the gateway on λORM keeps its JSON in `text` columns (on MySQL its `VARCHAR` columns widen at the
  next push; on Oracle a `VARCHAR2` column can't become `CLOB`).
- With `@lambdaorm/base` 6.0.0 and `@lambdaorm/lib` 7.0.0. With it, the [IDE](../ide/index.md) 1.9.0.

### 7.0.0 (2026-12-02)

The application made of projects (λORM 6) and the view of a source.

- **Breaking — the queries of the projects:** the [named queries](Rest.md#named-queries) are those of the projects of
  the schema (`application.projects`, each in its own file), by their full name `<project>.<query>`
  (`POST /queries/Northwind.categoryByName`, WebSocket, approvals, subscriptions, the audit); over MCP the tool
  `query_<project>__<query>` (a tool name has no dot). The limits of `orm.schemas[].queries` are by the full name. A
  schema with `application.queries`, `listeners`, `start` or `end` doesn't load with λORM 6: they are elements of a
  project.
- **[The command `test`](Admin.md#the-commands)** (`config.write`, audited as `stageTest`): the tests of the functions
  of the projects (λORM's `orm.executeTests`); a function is blocked until they pass.
- **[The files of the projects](Admin.md#projects):** `GET /admin/workspaces/{route}/projects` and `GET` / `PUT
  …/projects/{name}` (its text with its version, `If-Match`, `412` / `428`, checked as λORM checks a project: `422`
  with its issues), with `config.read` / `config.write`. A change to the file of a project reloads its schema, as its
  `lambdaORM.yaml`.
- **The commands of one source:** `fetch`, `push`, `drop`, `pull`, `introspect` and `incorporate` take `source` and
  `entities`: only that source of the stage, and those entities, are read or changed. A source that is not in the
  stage, `400`.
- **`GET /admin/workspaces/{route}/sources/{source}/structure?stage=`:** the database of a source as it is (its tables
  and views with `dbType`, `length`, `precision` and `scale`, keys, indexes and relations), with
  `infrastructure.read`.
- **`pull` takes some columns, with given names:** its preview takes `columns`, `names` and `tablePrefix`. `fetch`
  answers each difference as data in `diff` too.
- The previews of `pull`, `introspect` and `incorporate` are λORM's dry runs; `incorporate` pushes only the entities it
  creates or changes.
- **`@lambdaorm/client` is gone**: the build of the administration has no language `client-node` any more (`400`),
  only `node`. λORM's Node client is [`@lambdaorm/data-gateway-client-node`](../clients/node/index.md).
- The jobs of a schema and the retry of an event of the outbox check the actions of the user with its roles of the
  schema, as the other commands.
- With `@lambdaorm/base` 5.0.0, `@lambdaorm/lib` 6.0.0 and 3xpr 5.5.0. With it, the [IDE](../ide/index.md) 1.8.0.

### 6.0.1 (2026-12-01)

- The command `export` of the administration needs `stage.export`, as an export over REST, WebSocket or MCP (it needed
  only `read`).

### 6.0.0 (2026-11-30)

**Breaking:** what a user reads and writes is said by the **roles of the views of λORM**. The model of 5.0.0 (roles
with `permissions`, `views` and `schemas`; keys in the methods) stops the gateway, saying where each thing goes
([From 5.0](Security.md#from-5-0)).

- **[Users](Security.md#users)** (`authorization.users`): their `roles`, of each schema as `<schema>.<view>.<role>` of
  λORM (`acme.crm.company`; `acme.default`, everything), one or several by schema, or of the administration
  (`admin`); the wildcards `<schema>.<view>.*` (every role of a view) and `<schema>.*` (every view and role of the
  schema). Their `context`, a `password` and their API `keys`. A JWT brings its user and its roles
  (`principal.roles.claim`).
- **[The roles of a schema](Security.md#roles)** (`orm.schemas[].authorization.roles`, by `view.role` or by view): what
  the gateway adds to a role of λORM, its `stages` (`'*'` every one), its `actions`, `maxRows` and `approval`. λORM
  decides the entities, the rows (`readExp`, `writeExp`) and the properties; its `AuthorizationError` is a `403` with
  what was refused.
- **[The actions](Security.md#permissions)** as `resource.action`: `script`, `queue`, `stage.export`, `stage.import`,
  `ddl`, `destructive`, `approve`, `workbench.write`; the sections of the schema `config`, `domain`, `infrastructure`,
  `application` (`.read`, `.write`), `state.read`, `sourceCode` (`.read`, `.write`), a write giving its read; of the
  administration `roles`, `observability`, `persist`, `schema.admin`, `session.admin`. `'*'` every one of the kind of
  role and `<prefix>.*` those that start so. The names of before (`schemaRead`, `schemaWrite`, `build`,
  `stageImport`…) stop the gateway, saying the new one.
- **[The role a request works with](Security.md#choice):** the one it asks for (`options.view`, among its own), the one
  its session of `management` chose (`PUT /sessions/current/schemas/{schema}` `{ view, stage }`), else the first by
  name. `whoami` says its role and stage, and every role and stage it may choose.
- **[The context chosen by the client](Security.md#context)** (`orm.schemas[].authorization.context.<key>: { query,
  ttl }`): a key the schema declares, checked with its query against the identity of who calls.
- **[The administration](Admin.md#roles):** `/admin/users` (a new key with `POST /admin/users/{name}/keys`, shown once;
  passwords and keys kept as hashes), `/admin/roles`, `/admin/schemas/{path}/roles`, `…/revert` back to the YAML,
  `/admin/changes`; each section of the schema read and changed with its action.
- **λORM 5:**
    - **Breaking:** a read no longer answers the properties whose value is `null`, `""` or `[]` (in the rows of its
      includes neither). The options [`includeNull` and `includeEmpty`](Rest.md#execute) keep them, on every
      transport and in the [clients](../clients/index.md#options) (0.2.0).
    - An update by key with a literal (`.filter(p => p.id == 2)`) out of the `writeExp` of the role is a `403`, as with
      a parameter.
    - A schema without entities loads: a new workspace of the empty template too.
    - `/domain` keeps `extends` (a name or a list), says `inheritedFrom` of each inherited property and relation, and
      has `domain.abstracts`.
- With `@lambdaorm/base` 4.1.0, `@lambdaorm/lib` 5.0.0 and `@lambdaorm/client` 1.0.2. With it, the
  [IDE](../ide/index.md) 1.6.0.

### 5.0.0

**Breaking:** what a credential may do is said only by its roles. One way, not two.

- **[Only roles](Security.md#roles):** a key, a token or a user names its `roles` of `authorization.roles`
  (**required**); a method `jwt` says only the claim of the roles. A credential with its own `permissions`, `view` or
  `approval`, the `roles` of a method `jwt` or `orm.schemas[].roles` stop the gateway, saying where each one goes.
  [From 4.x](Security.md#from-4x): each set of permissions of a key becomes a role, and the key names it.
- **A role is of the gateway and says its `schemas`** (none, every schema), and by schema the views and stages it uses
  there and the defaults of who doesn't choose (`schemas: { shop: { views, view, stages, stage } }`). From the
  [administration](Admin.md#roles) too; `GET /admin/scopes` tells the views and stages of each schema.
- **[The context of a key](Security.md#context):** a key, a token or a user may say its `context`
  (`{ username: ana@acme.com }`), the context of λORM of its requests as a token gives it from its claims: it fills a
  `default: context.username` or a `writeValue` of the schema, and the client can't replace it.
- **The administration of the gateway:** `GET /admin/me` (who I am and what my roles give me here), `GET /admin/access`
  (who may come in, never a secret), [`/admin/observability`](Admin.md#observability) (permission `observability`:
  what is sent, the exporter and where it is seen, saved and applied at once in every replica) and
  [`/admin/state`, `/admin/persist/*`](Admin.md#persist) (permission `persist`: another database or another mapping for
  the state, copied there with λORM).
- **[`observability.explore`](Configuration.md#observability):** where the traces, the metrics and the logs are seen
  (Grafana and its Tempo, Prometheus and Loki), of the installation and not of each IDE; `GET /observability` of
  `management` tells it.
- **Clients:** [Node](../clients/node/index.md) (`@lambdaorm/data-gateway-client-node`) and [Go](../clients/go/index.md)
  (`github.com/lambda-orm/data-gateway-client-go`), the same API over the five transports, step by step.
- With `@lambdaorm/base` 3.11.1 and `@lambdaorm/lib` 3.15.0. With it, the [IDE](../ide/index.md) 1.5.0: the
  [administration](../ide/Connections.md#administration) in the tree of each connection and the
  [abstract entities](../ide/Entities.md#abstract).

### 4.4.0

Who may do what, and where: roles with their views and stages, and the state of the gateway in a database.

- **[Roles](Security.md#roles):** `authorization.roles` says, for each role, the views and the stages of λORM it may
  use and its permissions there; the client chooses `options.view` and `options.stage` only among them, and a request
  gets the permissions of the roles that allow what it chose. `orm.schemas[].roles` extends them in a schema; the
  [administration](Admin.md#roles) adds or extends them at run time (`/admin/roles`, permission `roles`), each
  change recorded.
- **[The state of the gateway](Configuration.md#state):** `state.source` keeps the sessions, the writes that wait and
  the roles in a SQLite (one instance) or in PostgreSQL, MySQL, MariaDB, SQL Server or Oracle (several replicas).
- **Breaking:** a stage the roles don't name can't be chosen (`authorization.stages: open` keeps the old behavior for
  this version); a push or a migration that loses data needs the permission `destructive`; several replicas with the
  state in SQLite are an error.

### 4.3.0 (2026-11-26)

The replicas together, files of properties, writes that wait for a person and a real identity provider.

- **[Replicas together](Configuration.md#cluster):** with `cluster.valkey`, the cache and the subscriptions of every
  replica hear the writes of all of them, and one replica dispatches the outbox.
- **[Files of properties](Configuration.md#files):** `files.storages` (S3, Azure Blob) and `files.properties`: the
  gateway signs short-lived URLs to upload and read; the bytes never go through it.
- **[Writes that wait for a person](Security.md#approvals):** `mcp.approval: writes`, or `approval: writes` on a key or
  a role, and the permission `approve`.
- **Keycloak** tested on the five transports, and the IDE signs in with OpenID Connect (PKCE).

### 4.2.0 (2026-11-26)

The changes of the data: reads that don't go back to the database, clients and other systems that learn that something
changed, and the IDE as a backoffice.

- **[The cache of the reads](Configuration.md#cache):** `cache.enabled` (off by default) keeps the results of the reads
  in memory, per view and context of who asks, dropped by every write of what they read and after their `ttl`; REST
  answers `ETag` and `304`.
- **[Subscriptions](Changes.md#subscriptions):** over WebSocket (`subscribe.entity`, `subscribe.query`) and SSE (`GET
  /subscribe`): the writes of an entity, or the new result of a query; with the view of who subscribes, so a change it
  can't see doesn't reach it. `gateway.subscribe` in the Node client.
- **[The outbox](Changes.md#the-outbox):** the events λORM writes with each change go to signed webhooks and Kafka,
  retried; the dead ones are listed and retried in the [administration](Admin.md#since-4-2-0).
- **The IDE 1.2.0:** the [Data](../ide/Entities.md#data) of an entity is sorted, filtered, edited with `write` and
  exported as CSV, JSON or Excel.
- `view`, `queries` (and now `cache`, `outbox`) of a schema are no longer warned about as unknown keys.

### 4.1.0 (2026-11-25)

Security: who calls is the user of an identity provider, sees its view of the domain, and an agent can be left with
curated queries.

- **[JWT / OIDC](Security.md#jwt):** `authentication.adapter: jwt` (the tokens of an issuer, its roles mapped to
  permissions, its claims to the context of λORM) and `authentication.methods` (tokens for the users, keys for the
  services). A refused token says why (`401` with `WWW-Authenticate`); a session or a connection doesn't outlive it.
- **[The view of each caller](Security.md#views):** the gateway chooses the view of λORM by the key, the role of the
  token or the schema; queries, metadata, the domain, the typings and MCP are in it. A `view` or a `context` sent by a
  client is dropped.
- **[Named queries](Rest.md#named-queries):** the queries of `application.queries` by their name (`GET /queries`,
  `POST /queries/{name}`, `queries.*` by WebSocket, the MCP tools `query_<name>`), with their limits; `mcp.freeQueries:
  false` leaves an agent only with them.
- **λORM 3.15:** its errors have their status (`ContextError` 400, `ViewError` 403, `CrossSourceError` 422,
  `DestructiveChangeError` 409); the [administration](Admin.md#the-commands) has `migrations`, `migrate`, `seed`, and a
  `push` that can lose data runs only when allowed.
- The image installs the exact versions of λORM it was tested with; it needs Node 22.12 or later (it runs 24).
- `GET /transports` gives `/{schema}/mcp` for `mcpWebSocket`; the Northwind data keeps its letters.

### 4.0.0 (2026-11-23)

The UI becomes the [data-gateway-ide](../ide/index.md), an image of its own, and the gateway gains a port for it.

**Breaking changes:**

- **The `management` transport** ([Transports](Transports.md#management)): the API of the IDE on its own port, the
  routes of `http` for every schema and the [administration](Admin.md) at `/admin`, with the same credentials and
  permissions. Without its port there is no administration and no IDE: a production gateway whose schemas come in its
  volumes leaves it out. The `admin_*` tools of MCP are there when it is exposed.
- **`/admin` is no longer on `http`**, and `admin.enabled` is gone (warned about and ignored): the administration is on
  when `management` has a port. `admin.allowAnonymous`, `maxFileBytes` and `commandTimeoutMs` stay.
- **The gateway serves no UI:** `/ui` and `transports.http.ui` (warned about and ignored) are gone.
- **No CORS on any transport:** a web application that called the gateway from the browser calls it from its backend.
- **`management` works with sessions** ([Transports](Transports.md#sessions)): `POST /sessions` with the credential
  answers a token that every other request carries in `X-Data-Gateway-Session`; a credential sent directly answers
  `401 SessionRequiredError`.

| 3.x | 4.0.0 |
| --- | --- |
| `admin: { enabled: true }` | `transports.management.port` |
| `transports.http.ui: { enabled: true }`, the UI at `/ui` | the data-gateway-ide, with a connection to `management` |
| a browser calling the gateway (CORS) | through a backend of its own (the IDE's, or the application's) |

**Features:**

- **Sessions of `management`:** listed (one's own; all with the new `sessionAdmin` permission), revoked at once (one, or
  every one of a credential), ended after `sessions.idleTimeout` (30 min) without requests or `sessions.maxLifetime`
  (12 h); kept, hashed, in the `state.sqlite` of the volume, shared by the replicas; audited. `trustedProxies` takes
  the browser's address from the IDE.
- **The WebSocket of events of `management`** (`/events`): `session.revoked`, `session.expiring`,
  `schema.statusChanged` and `workspace.changed`; a session with its socket open is *connected*.
- `GET /transports`: the transports of the gateway (port, base path, how a schema is reached, its document), and
  `GET /openapi.json`.
- A WebSocket from a browser authenticates with the credential in its subprotocols (`lambdaorm`,
  `lambdaorm.headers.<base64url>`). Also the MCP over WebSocket.
- `GET /admin/workspaces/{path}/files` and `…/files/content`: the files of `data/` and `src/` of a workspace.
- `GET /admin/expressions` and `POST /admin/expressions/check`: the language of the expressions and the variables of
  the condition of a source of a stage, and one expression checked.
- `GET`/`PUT /admin/session`: where the UI of each credential was, so that a reload or another browser starts there.

### 3.2.0 (2026-11-22)

Uses `@lambdaorm/lib` 3.8.1 and `@lambdaorm/ui` 0.5.0. The administration of the workspaces (phases 1 to 6 of
`docs/DATA_GATEWAY_ADMIN_PLAN.md`). Nothing to change in the configuration: `orm.watch` is on by default, `admin` off.

**Features:**

- **The workspaces are watched while the gateway runs** (`orm.watch`): a folder with a `lambdaORM.yaml` that appears
  is a new schema, served on every transport without restarting the gateway; a folder that goes takes its schema (its
  routes answer `404`, its WebSocket connections are closed with `4404`).
- **A `lambdaORM.yaml` or `.env` whose content changed reloads its schema blue-green**: the new worker starts next to
  the current one, which keeps serving until the new one is ready, without a moment out of service. If the new
  version doesn't start (an invalid YAML), the last one that did keeps serving, and the state of the schema says why
  in `pending` (`GET /schemas`, `schema.statusChanged`).
- WebSocket notification `workspace.changed` (`{ path, kind, files?, at }`; `added`, `removed`, `schema`, `env`,
  `files`), on the connections to that schema and to the root.
- With `orm.watch`, an empty volume starts and waits for its first schema, and an `orm.schemas` adjustment of a schema
  not there yet is a warning, applied when it appears.
- **The administration of the workspaces** (`admin.enabled`, off by default; `docs/DATA_GATEWAY.md` §11), on
  `/admin` of the http transport, with new permissions never given by default (`schemaRead`, `schemaWrite`,
  `schemaAdmin`, `workbenchWrite`): workspaces created (empty or a copy) and removed (to `.trash`), the
  `lambdaORM.yaml` read and written with its version (`If-Match`; `412` with what there is now, `428` without it), its
  validation with the line of each issue (without running `application.start`), and what the UI saves as files in
  `workbench/` of each workspace. Writes to a workspace go one at a time (a lock file, also across replicas) and are
  atomic; the monitor of the workspaces serves what is written.
- **The commands of a workspace as jobs** (`DATA_GATEWAY.md` §11.3): `version`, `fetch`, `export` (also saved in
  `data/`), `push`, `drop` and `import`, run by the worker of the schema, one at a time per schema. The ones that change
  the databases first show what they will do (the sentences by source, the rows of each entity) and run exactly that
  preview, only with the same `lambdaORM.yaml`. New permission `ddl`; `admin.commandTimeoutMs`.
- `pull`, `introspect` and `incorporate` from the gateway: their preview is the diff of the `lambdaORM.yaml`, and it is
  written keeping its comments, order and style (only what changed is new; λORM writes it with js-yaml, which loses
  them). `pull` updates the state of the stage as λORM does; `incorporate` waits for the new schema, pushes it and
  imports the data.
- **One element of a schema at a time** (`DATA_GATEWAY.md` §11.4): `PATCH /admin/workspaces/{path}/schema` with `set`,
  `add`, `remove` or `rename` of an element named by names; a rename renames what names it (relations, keys, indexes,
  mappings, stages…). Concurrency per element: someone else's change to another element doesn't collide. Written
  keeping the comments and the rest of the file. The validation rejects a name repeated in a list.
- **The connections and the code** (`DATA_GATEWAY.md` §11.5): the variables of the connections in the `.env` of a
  workspace, listed (defined or not, used by which sources) and set or removed keeping the rest of the file, never
  answered; and `build` of the model and repositories (node, client-node) in `src/` of the workspace or as a `.zip`.
  New permission `build`.
- **The administration over MCP, read only** (`DATA_GATEWAY.md` §11.6): `admin_schema_get`, `admin_schema_validate` and
  `admin_stage_fetch`, for credentials with `schemaRead` when `admin.enabled`. Writing is not offered over MCP.
- The UI at `/ui` (`@lambdaorm/ui` 0.5.0), with those permissions: the `lambdaORM.yaml` of each schema editable in Monaco
  (validated while typed, saved with Ctrl+S, a conflict shown side by side), new and removed schemas, what is saved
  shared in the workspaces, the panel of commands, the schema as forms with
  its variables, the code of the domain and the completion of the keys and values of the lambdaORM.yaml.
- The UI at `/ui` reads the schemas again every 5 s: a schema added, removed or reloaded shows without reloading the
  page (its domain and typings are read again), and a version that didn't start is marked ⚠ with its reason.

**Bug Fixes:**

- After a blue-green reload, the new worker was terminated 30 s later (its pongs were not counted) and its fall didn't
  restart the schema: it is now a worker of the schema like any other.

### 3.1.0 (2026-11-21)

Uses `@lambdaorm/lib` 3.8.0 and `@lambdaorm/ui` 0.4.0. Nothing to change in the configuration; the API gains routes,
tools and fields, and some answers change status (below).

**Features:**

- **Large schemas** (192 entities, the domain 389 KB as JSON):
    - MCP: a domain that doesn't fit in the description of `orm_execute` gives the names of its entities and points to
      two new tools, `schema_search { text }` (entities, properties and relations by part of their name, compact;
      `Areas.type` only in Areas; the closest names when nothing matches) and `schema_describe { entities }` (some
      entities in two lines each). It used to cut the domain and point to reading it whole.
    - The same on REST, `GET /{schema}/search?q=` and `GET /{schema}/describe?entities=A,B`, and on WebSocket,
      `schema.search` and `schema.describe`.
- **The errors of a query say what is there instead** (from `@lambdaorm/lib` 3.8.0): `nam is neither a property nor
  a relation of Areas; did you mean name?`, `entity Area not found; did you mean Areas?`, or the key of the entity;
  and as data, `suggestions: [{ name, didYouMean }]`, in the body of REST, `error.data` of WebSocket and
  `structuredContent` of MCP.
- **MCP errors** carry `structuredContent` with the name, status and database code that REST and WebSocket answer.
- **From `@lambdaorm/lib` 3.8.0:** relations of several fields (`from: [locationId, areaId]`), and a large model:
  reads with includes without a transaction and MongoDB `transactions: false` (FerretDB), includes by a `uuid` key
  with several parents, UUIDs read from MongoDB as text, `fetch` with `uuid` and `character(n)` columns and the
  PostgreSQL catalog across schemas and partitions.
- **The UI at `/ui`** (from `@lambdaorm/ui` 0.4.0): a filter of the entities in the explorer, "use name" on an error
  with a suggestion, the width of the explorer kept and fitted to the names, and the schemas that didn't start
  shown with their reason.

**Changes of status:**

- A name that doesn't exist (an entity, an enum, a source, a mapping, a stage, `GET /entities/Nope`) answers `404`; it
  answered `204` without a body.
- A query error that answered `500` answers `400`: an unknown entity, a missing required property (λORM kept the
  class of the error), an include of a relation that doesn't exist, a function that doesn't exist.
- A route that doesn't exist answers a `404` in JSON (`{ error: "NotFoundError", message }`) with the closest routes;
  it was the HTML page of Express.
- `ConnectionError` (a source the gateway can't reach, or whose connection variable is not set) answers `503`, not
  `500`.

**Bug Fixes:**

- A connection whose environment variable is not set (`${ORM_SALES_DOCUMENTS_CNX}`) failed with `Cannot read
  properties of undefined (reading 'startsWith')`. With `runtime.checkConnections`, the schema now doesn't start and
  its reason lists every variable that is missing and where to give it, before connecting to anything; without it, the
  first query to that source answers `503` naming the variable.

### 3.0.3 (2026-11-20)

Uses `@lambdaorm/lib` 3.7.0 and `@lambdaorm/ui` 0.3.4. Nothing changes in the configuration or the API.

**Bug Fixes:**

- From `@lambdaorm/ui` 0.3.4, in the UI at `/ui`: a new query tab picks the schema by itself when only one is ready
  (it asked even with one), and the checkboxes of the diagram dialog sit next to their names.

### 3.0.2 (2026-11-20)

Uses `@lambdaorm/lib` 3.7.0 and `@lambdaorm/ui` 0.3.3. Nothing changes in the configuration or the API.

**Bug Fixes:**

- From `@lambdaorm/lib` 3.7.0: dates are stored in UTC on every engine, whatever the time zone of the gateway
  (`TZ`). On PostgreSQL, MySQL, MariaDB and Oracle they were written in the time zone of the process (12:34Z was
  stored as 13:34 by a gateway in Madrid), so the functions of the database (`hour`, `dateToString`, a comparison with
  `now()`) and other applications saw a different time. Dates already stored in the local time of the gateway are
  read shifted by its offset.

### 3.0.1 (2026-11-19)

Uses `@lambdaorm/lib` 3.6.0 and `@lambdaorm/ui` 0.3.3. Nothing changes in the configuration or the API.

**Bug Fixes:**

- From `@lambdaorm/lib` 3.6.0, checked by the engines lab on the six engines:
    - **MongoDB:** dates are stored and compared as BSON dates (the `Date` of MongoDB), not ISO text: the values of
      inserts and updates, and the dates of filters. `distinct` applies `sort` and `page` (they were ignored, and the
      rows came nested in one list), also as a function of the map. `<<` and `>>` work.
    - **Oracle:** a date written in the query is a `DATE` / `TIMESTAMP` literal (`ORA-01861`), a variable named as a
      reserved word works (`to`, `from`, `date`: `ORA-01745`), and `<<` and `>>` work.

### 3.0.0 (2026-11-19)

The first stable version: it moves `latest`. Uses `@lambdaorm/lib` 3.5.5 and `@lambdaorm/ui` 0.3.2. Nothing changes in
the configuration or the API since `3.0.0-rc.4`; the queries the gateway runs are translated right on more engines.

**Bug Fixes:**

- From `@lambdaorm/lib` 3.5.4 and 3.5.5, every engine checked against a real database by the engines lab:
    - **MongoDB:** `sort` by a column, names with spaces (`Order Details`), `like` / `startsWith` / `includes` /
      `isNull` in filters, the date functions on stored dates, comparisons of an expression in a filter
      (`year(p.date) == 2026`), `log`, `trunc` and a map of one expression.
    - **SQL Server:** the functions are T-SQL (they were Oracle's: 52 of 62 failed).
    - **Oracle:** the date functions are Oracle's (they were MySQL's: 20 of 56 failed).
    - **Every engine:** `includes` of a list is an `IN` and of a text a contains (on SQL Server a list was a `LIKE`);
      an `include` with its own filter keeps the condition on the parents; `first` / `last` as aggregates are a clear
      error on SQL databases, which have no such aggregate.
- UI: the autocompletion of the query editor offers the functions the language has (`hour`, `addHour`, `dayDiff`, …),
  not names that don't exist (`hours`, `addHours`).
- Swagger (`/doc`): `POST /script` says what scripts need, `scripts.enabled: true` and a credential with the `script`
  permission, instead of the former service's `SCRIPT_ENABLED`.

### 3.0.0-rc.4 (2026-11-18)

Prerelease: it doesn't move `latest`. Uses `@lambdaorm/lib` 3.5.3.

**Bug Fixes:**

- Swagger (`/doc`): Authorize offers the credential the served schemas are configured with (an API key in its header,
  a bearer token or basic); it offered a fixed bearer token, so it didn't work with an API key. Each http transport
  serves its own document.
- From `@lambdaorm/lib` 3.5.3: a PostgreSQL `bytea` column is read as `buffer` (`lambdaorm pull`, `fetch` and
  `introspect` failed with `error with type: bytea`), and a `buffer` property is created as `BYTEA`.

### 3.0.0-rc.3 (2026-11-18)

Prerelease: it doesn't move `latest`. Uses `@lambdaorm/lib` 3.5.2.

**Features** (the UI at `/ui`, built on `@lambdaorm/ui`):

- Named Data Gateway: a home page with what it is and the schemas, a login page (show / hide the secret) and the
  query page, with logout; the theme (system / light / dark) and the language (English, Español, Português,
  Français, Italiano, Deutsch, Nederlands, Català, Galego, Euskara) are chosen at the top and kept in the browser. The
  credential is never kept.
- An explorer of the schemas on the left. For each schema: its domain as YAML, read only (only `GET /{schema}/domain`:
  never the sources nor the connections); its entities with their properties and relations, and the form of each
  entity (properties, relations and references, keys, indexes and constraints, rows read only by pages, diagram).
- Folders, queries and diagrams saved with a name and a description, moved by dragging; queries in tabs with Save,
  Save as… and Ctrl+S. Saved diagrams: the chosen entities laid out by themselves, boxes and lines moved by hand,
  boxes taken out with their ×, the names of the relations, export to SVG and PNG.
- What is saved stays in the browser (IndexedDB, per gateway and user of the credential) and is exported to and
  imported from a JSON file.
- Results: a copy icon and an export menu (JSON, YAML, tab-separated text).
- The Swagger page says Data Gateway and the version of the instance.

### 3.0.0-rc.2 (2026-11-18)

Prerelease: it doesn't move `latest`.

Uses `@lambdaorm/lib` 3.5.2.

**Bug Fixes (from `@lambdaorm/lib` 3.5.1 / 3.5.2):**

- `like(p.name, 'Ch%')` with the pattern written in the query, `p.name.includes('ch')` ("contains"), and
  `startsWith` / `includes` with the value in a variable work on every SQL engine.
- The date functions (`year`, `month`, `day`, `addDay`, `dayDiff`, …) on a column work on PostgreSQL.
- The MCP guide (`lambdaorm://guide/expressions`) and the description of `orm_execute` teach them; the evaluation set
  has two more questions (contains, `like` with `_`).

### 3.0.0-rc.1 (2026-11-18)

First release of the Data Gateway, published as the Docker image `flaviorita/data-gateway`. Prerelease: it doesn't
move `latest`. Uses `@lambdaorm/lib` 3.5.0.

**Features:**

- One mandatory configuration file (`DATA_GATEWAY_CONFIG_PATH`, default `/config/data-gateway.config.yaml`), with
  environment variables anywhere in it.
- Transports by configuration, each on its own port, none by default: `http` (the REST API), `mcpHttp` (MCP Streamable
  HTTP, stateless or stateful, plus the deprecated HTTP+SSE), `mcpWebSocket` and `webSocket` (JSON-RPC with
  notifications).
- MCP: 22 tools (one per operation, writes included) listed by the credential's permissions, with `readOnlyHint` /
  `destructiveHint`, the domain in the description of `orm_execute`, resources (`lambdaorm://guide/expressions`,
  the domain, each entity) and `mcp.maxRows`.
- Several schemas: discovered under `orm.workspacePath` (the folder is the route: `/iot/v1`) and declared in
  `orm.schemas`, with overrides per schema (transports, authentication, env, scripts, mcp, server, runtime). Each
  schema worker receives only its own variables.
- Runtime: a supervisor, an edge worker with the transports and a worker per schema (`thread` or `process`); heartbeat,
  restarts with a growing wait, `server.maxConcurrent` (429) and `server.maxResponseBytes` (413). A schema that
  doesn't start or falls doesn't affect the others; at start each schema checks a connection of each source.
- Credentials with permissions (`read`, `write`, `script`, `queue`, `stageImport`) for bearer, API key and basic; a
  write with only `read` is refused before connecting.
- Audit of writes, scripts, queued executions and stage imports (a JSON line `"type":"audit"` on stdout).
- The query UI at `/ui` (`transports.http.ui.enabled`, off by default), built on `@lambdaorm/ui`; `GET /typings` and
  `GET /whoami` per schema.
- Metrics of every worker in `/metrics` (and `/{schema}/metrics`); logs labeled by worker.
- The image runs `node index.js` (it stops on `SIGTERM`).

**Known limits** (of `@lambdaorm/lib`, avoided by the MCP guide): `like` with a literal pattern, `includes` over
text, grouping by an expression, the `sql.js` adapter. Fixed in rc.2.
