# Changelog

All notable changes to this project will be documented in this file.

## @lambdaorm/lib

### 7.2.0

#### Minor Changes

- cc9792d: PostgreSQL: `textDates: true` in the `connection` of a source gives a `DATE` as the text Postgres writes, `"1996-03-13"`,
  instead of a `Date` of its day in UTC (PF20 of docs/roadmap/PERFORMANCE.md). A date has no time nor zone, and as JSON it
  is ~7 times cheaper (1 M rows of 3 dates: 2.7 → 0.4 s), also in `executeStream`. A `TIMESTAMP` is still a `Date`; without
  the option nothing changes. It goes with `exactNumbers`.

### 7.1.3

#### Patch Changes

- 1acac92: `executeStream` with includes no longer blocks the pool (PF19 of docs/roadmap/PERFORMANCE.md). Each stream held the
  connection of its cursor while it waited for another one for its includes: with as many streams as connections in the
  pool (10 by default), none moved until the connection timeout. Now, in PostgreSQL, MongoDB and the adapters without a
  cursor, the includes of a stream run on the connection of its cursor (one connection less per stream); in MySQL,
  MariaDB, SQL Server and Oracle the stream takes its second connection only when the pool gives it without waiting. The
  pool of MySQL now says when it has a free connection, so its includes also run in parallel (PF6).

### 7.1.2

#### Patch Changes

- ad4bd1f: A second `push` (or `pull`) of a model whose entities have `constraints` failed with `key not found in constraints`:
  the comparison with the state looked for a key (`id`, `code`, `name`, `key`) in each list of objects, and a constraint
  has `message` and `condition`. Constraints make no DDL: push now leaves them out of the comparison.
- Updated dependencies [05761f9]
  - @lambdaorm/base@6.2.0

### 7.1.1

#### Patch Changes

- 7feb7db: PostgreSQL: a client of the pool connects within `connectionTimeoutMillis`, 10 s when the `connection` of the source
  doesn't say it (pg's default is no limit: a connect stalled by the network kept every execution behind it waiting
  forever). `0` in the source is pg's, no limit.

### 7.1.0

#### Minor Changes

- 29fe82a: A pool of connections on PostgreSQL and MongoDB (PF1 of docs/roadmap/PERFORMANCE.md). PostgreSQL uses a `pg.Pool` per
  source (`max: 10` by default; `max`, `idleTimeoutMillis`, `connectionTimeoutMillis`, … in the `connection` of the
  source) instead of a new client per execution, whose `connect()` wasn't awaited; a client that lost its connection or
  is still in a transaction is destroyed instead of going back to the pool, and an idle one that Postgres closes leaves
  it without ending the process. `-c TimeZone=UTC` now goes with the `options` of the connection instead of being
  replaced by them. MongoDB shares one `MongoClient` per source instead of connecting and closing per execution. In the
  neondatabase lab a query by its key went from 8 ms to 0.3 ms (117 → ~2 000 req/s; 50 at once 1 251 → ~7 200 req/s) and
  50 queries open no connection instead of 50.
- 1253465: The caches of compilation (PF10 of docs/roadmap/PERFORMANCE.md) keep at most 10 000 entries each and drop the least
  recently used (`LruCache`): they grew without limit with every distinct query. Their key is the text of the expression,
  not a 32-bit hash that could give two expressions the same compilation. The cache of queries keeps the compiled
  `Query` frozen instead of its JSON parsed again in each hit (~11 µs → ~1 µs per execution): a `Query` answered by
  `build` can't be changed, copy it to change it.
- 9f86488: Prepared statements on PostgreSQL (PF13 of docs/roadmap/PERFORMANCE.md): each sentence of a query goes with a name
  (a hash of its text) so that the client of the pool prepares it once, at most 200 per client. A sentence whose table
  changed after it was prepared (Postgres: cached plan must not change result type) runs again without a name, out of a
  transaction. `preparedStatements: false` in the connection of the source turns it off. The regex of `IN ($n)` is
  built once per parameter instead of in each execution.
- ef5ae4c: A faster bulk insert (PF14 of docs/roadmap/PERFORMANCE.md): the constraints, defaults, values and view check of a write
  of many rows are compiled once instead of once per row; a Date is written with the formats of the dialects without
  luxon; PostgreSQL inserts with `INSERT … SELECT * FROM unnest($1::type[], …)`, one parameter per column typed as the
  column in the database (VALUES as before with a point, a vector or an array column). 100 000 rows went from 2.1 s to
  0.85 s in the neondatabase lab.
- afa1b55: SQL Server (PF16 of docs/roadmap/PERFORMANCE.md): a pool of connections (tedious has none): at most `max` (10 by
  default) live between executions and an idle one closes after `idleTimeoutMillis` (30 s), both in the `connection` of
  the source; a connection broken or left in a transaction is closed instead of reused. `bulkInsert` sends the rows as
  one JSON parameter (`INSERT … SELECT … FROM OPENJSON(@rows) WITH (…)`, a `MERGE` whose OUTPUT gives each id with its
  row when the key is an identity), typed from `sys.columns`; VALUES as before with a point, a vector or another type.
  The small query went from 421 to 1 780 per second and a bulk insert of 10 000 rows from 4.3 s to 0.17 s.
- 3862654: MongoDB (PF17 of docs/roadmap/PERFORMANCE.md): `stage push` of a new collection creates the unique index of its primary
  key (`<collection>_PK`), so a read by the key no longer scans the collection (the small query went from 248 to 969 per
  second). A collection pushed before needs it once: `db.<collection>.createIndex({ <key>: 1 }, { name:
'<collection>_PK', unique: true })`.
- 8608945: Oracle (PF18 of docs/roadmap/PERFORMANCE.md): the pool gives its connections in order of arrival (oracledb let a request
  that arrives just as a connection is given back take it first, and the ones waiting were left until the burst ended:
  p99 45 → 9 ms with 50 at a time), `poolMax` is 10 by default (oracledb's is 4), `queueTimeout` of the connection applies
  to that queue (60 s by default), and `orm.end()` closes the pool so the process can exit.
- 0b163f1: PostgreSQL (PF4 of docs/roadmap/PERFORMANCE.md): `exactNumbers: true` in the `connection` of a source gives `INT8`,
  `NUMERIC` and `MONEY` as the exact text Postgres writes (by default they are still numbers, which lose precision beyond
  2^53); a `MONEY` is read with its currency and its separators (`$1,234.56`, `1.234,56 €`), it was `NaN`.
- add4702: The includes of a query in parallel, and one sentence at a time per connection (PF6 of docs/roadmap/PERFORMANCE.md).
  The chunks of ids of an include went at once on the same connection (pg warned it is deprecated and fails from pg@9):
  now one after the other. Out of a transaction, each include after the first runs on a connection of its own when the
  pool has one free at that moment (`ConnectionPool.tryAcquire`, which never waits, so no deadlock with a full pool;
  PostgreSQL only), else after the first on the connection of the execution. In the neondatabase lab a page of 100
  employees with four includes went from 9.7 to 7.8 ms (p50).
- 1b8b9c7: `options.maxRows` on every read of `orm.execute` (PF8 of docs/roadmap/PERFORMANCE.md): a read without a page gets
  `.page(1, maxRows + 1)`, so the database brings one row more at most before λORM builds the result, and more than
  `maxRows` rows is a `TooManyRowsError` (never a silent cut). `first`, `last` and a page of at most `maxRows` rows are left
  as they are; writes are not limited; without `maxRows` nothing changes. Before, it applied only to queries across
  sources: the `maxRows` of the roles the Data Gateway passes now holds on every read.
- 14a9f8c: `orm.executeStream(query, data, { batchSize })` (PF9 of docs/roadmap/PERFORMANCE.md): the rows of a read in batches of
  at most `batchSize` (1 000 by default), each as `execute` answers it (with its includes), with a cursor of the database
  (PostgreSQL `DECLARE CURSOR`/`FETCH`, the row streams of mysql2 and tedious, a result set of oracledb, the cursor of a
  MongoDB aggregation): the memory is of one batch. Stopping the iteration closes the cursor. A write, or a query across
  sources, is an error; inside a transaction it reads whole and gives batches. Oracle reads its rows a little faster too.
- c34b259: `orm.executeStream` with observability and listeners (PF9): a span `lambdaorm.executeStream` from its start to its end
  (with `lambdaorm.rows`, the sentences of each batch inside it, the trace rules applied) and `lambdaorm.query.duration`;
  the listeners of reads run `before` at its start and `after` at its end, also when it is stopped (`result` without the
  rows).
- a9efb61: A query of a project with a signature is called by its name: at the start of another query (`crm.byName(name).filter(…).include(…)`: its body with the arguments, its filters and includes added, a map, sort or page in the place of its own) and from a script (`count(crm.byName(name))`, also `orm.executeQuery` in 3xpr), in the script's transaction. Its signature may say its result, an entity of the domain (`crm.byName(name:string):Customers`), checked against the entity its body starts from. A query or a script can't have the name of a function.
- 05e7a69: A property with readValue (stored as its writeValue gives it, an email encrypted for one) in a filter, having or sort
  is an error that says why, instead of a query that finds nothing; whether it is null and count are as always.

#### Patch Changes

- d699ecc: MongoDB: `bulkInsert` of an entity with an autoIncrement key gives each row the value of its sequence, as `insert`
  does; it gave the `_id` (an ObjectId) of each document, so the rows of a bulk insert didn't get their id and the
  children inserted with them (`include`) pointed to an id that doesn't exist.
- 3b80ee7: PostgreSQL reads a DATE and a TIMESTAMP by their digits instead of parsing an ISO text (the same Date, ~3 times faster
  to read; PF4 of docs/roadmap/PERFORMANCE.md), and its parsers of the types go to the `types` of each pool of λORM
  instead of the global `pg.types`: another use of `pg` in the process keeps its own. 475 000 salaries read 3 % faster
  in the neondatabase lab.
- 81a22bf: The result of a read is built without `delete` (PF5 of docs/roadmap/PERFORMANCE.md): the fields that join the
  includes (`__<from>`, `LambdaOrmParentId`) and the properties null, '' and [] are left out by building copies of the
  rows, which keep the fast shape of V8. In the neondatabase lab a page of 50 000 employees with four includes went
  from 3.19 to 2.65 s, its heap from 1 035 to 727 MB and its JSON.stringify 13 % faster. `executeList` now answers its
  reads without empty properties too (it ignored what omitEmpty answered).
- Updated dependencies [a9efb61]
- Updated dependencies [1b8b9c7]
- Updated dependencies [a9efb61]
  - @lambdaorm/base@6.1.0

### 7.0.1

#### Patch Changes

- e5b8bca: An include merges its rows into their parents in linear time: by a Map of the children by the parent's keys (of
  several fields too, L34) instead of a scan of every child per parent, and the ids of the parents without repeats by a
  Set. The merge of 10 000 parents and 100 000 children went from 12.7 s to 18 ms; it was most of the 12 s of a page of
  10 000 employees with four includes, whose SQL takes 60 ms.

### 7.0.0

#### Major Changes

- f4ad0bd: A query or a function of a project is called by the name its signature says, with a namespace or global (breaking: it
  was always `<project>.<name>`). `geo.distance(a:Coordinates,b:Coordinates):number` is `geo.distance`;
  `distance(…)` is `distance`, global; a query without a signature is its name, global. The namespace is free (not the
  project's name), one identifier, and not an entity, an enum, a view or `orm`. A name is once in the application (the
  queries apart from the functions); a global function doesn't take the name of one of 3xpr. Listeners and tasks stay
  `<project>.<name>`; the errors of an element still say where it is (`<project>.<name>`).

  `parseSignature` gives `namespace`; `appCallName(element)`; `AppElementInfo.fullName` of a query or a function is its
  call name. `orm.executeQuery(name)` takes that name; `orm.executeTests({ functions })` takes functions, namespaces or
  projects. `lambdaorm build` writes `<Namespace>Queries` (and `Queries` for the global ones), and `QueryTypes` takes
  `fullName`.

  To migrate: write the project as the namespace in each signature (`fullName(…)` → `Crm.fullName(…)`), and a
  signature with it for each query called as `<project>.<name>`.

#### Minor Changes

- ca1519e: A `script` element of a project: a 3xpr script with a signature (`[namespace.]name(param:type, …)[:type]`), its
  `orm.execute` calls in one transaction, run by its name with `orm.executeQuery` (a query and a script don't share a
  name). It is blocked until its tests pass (`orm.executeTests`): each test (`name`, `data`, `expected`, `tolerance`)
  runs on the stage in a transaction that always rolls back (`ScriptOptions.rollback`); the results are kept in
  `<paths.state>/scripts-tests.json` with the hash of its definition. `appScripts(schema)`; `lambdaorm build` writes a
  method for each script with its parameters and its result (`QueryTypes.script`, `returns`).

#### Patch Changes

- Updated dependencies [f4ad0bd]
- Updated dependencies [ca1519e]
  - @lambdaorm/base@6.0.0

### 6.1.1

#### Patch Changes

- 5dac4b1: The MongoDB dialect runs on the driver `mongodb` 7 (checked with 7.9.1 on the engines lab, also MongoDB Atlas
  `$vectorSearch`); 4.x keeps working. The CLI installs `mongodb` 7.9.1 and `mysql2` 3.26.1. Under Jest, the driver 7
  needs `--experimental-vm-modules` (it loads `os` with a dynamic `import()`): without it the server rejects the
  connection with "Missing required sub-document 'driver' in the client metadata document".

### 6.1.0

#### Minor Changes

- f5bc961: What the Data Gateway found using λORM (docs/info/FEATURES.md §31). `bulkInsert` on PostgreSQL and SQL Server sends
  each value as a parameter (a `text` went without quotes into the sentence: SQL injection), in batches within the limit
  of the engine. A `text` property is a string in the expressions (it was `any`: a value that looked like a date was read
  as one); Oracle creates it as `CLOB`. `.page(page, size)` takes variables. `p.x == null` and `p.x != null` are
  `IS NULL` / `IS NOT NULL`. A property named `context` arrives with its value (`context.<name>` is still the context of
  who runs it). A `map` with an aggregate groups by the values it computes (`year(p.placedAt)`). SQLjs with a file writes
  each write out of a transaction and each commit to it, not only at `end()`. `IOrm` has `onDataChange`, `outbox` and
  `checkConnections({ stage?, sources?, timeout? })`. `stage.read()` gives each mapping its `dbSchema` (the schema of the
  database it read).

#### Patch Changes

- Updated dependencies [f5bc961]
  - @lambdaorm/base@5.1.0

### 6.0.0

#### Major Changes

- a61b698: The application is made of projects (docs/info/APPLICATION.md): `application.projects: [{ name, file }]`, each project
  in its own file (or inline) with folders, queries, listeners and tasks, named `<project>.<name>`. `orm.executeQuery(name,
data, options)` runs a query of a project by its name, and its optional `signature` must be the parameters of its body.
  `lambdaorm build` writes, in `queries.ts`, a class per project (`<Project>Queries`) whose methods call
  `orm.executeQuery`. Breaking: `application.queries`, `listeners`, `start` and `end` are gone (a schema with them is an
  error that says so): they are elements of a project (`type: query`, `listener`, `task` with `on: start | end`).
  An `expressionFunction` (`Geo.distance`: a signature and a 3xpr body, with its tests) is used in the expressions of the
  schema and of the projects, not inside a query; it is blocked until its tests pass: `orm.executeTests()` runs them and
  keeps the results in `<paths.state>/application-tests.json`.
  A `dialectFunction` (`Crm.fullName(p)`: a `base` of existing functions and/or a template by dialect) is used inside a
  query and solved by the database, with the paths of an object argument (a row, a relation, an object, a parameter); it
  is blocked on each dialect until its tests pass there: `orm.executeTests({ stage })` runs them on a source of each
  dialect (`others.selectExpression` of each dialect, `Connection.evaluate`).
  A `transformationFunction` (`Crm.User2Person(Users.filter(…))`, or in an include by the relation of the rows:
  `Invoices.include(p => Crm.User2Person(p.user))`) gives rows of an entity as rows of another (an abstract one): agnostic of
  the dialect and of the source, the databases bring the rows and λORM applies its body in memory, each value with the
  type of its property; its tests are queries, in 3xpr.
  `lambdaorm test [-s stage] [-f Crm.fullName,Crm] [-o json]` runs the tests of the functions of the projects (exit code
  1 when one fails).
  Depends on 3xpr ^5.5.0: a function that leaves the schema when it loads again is removed from 3xpr.

#### Patch Changes

- Updated dependencies [a61b698]
- Updated dependencies [b27813f]
  - @lambdaorm/base@5.0.0

### 5.4.0

#### Minor Changes

- 153dfbd: `pull({ write: false })` updates the model in memory and orm_state, and doesn't write the schema's file: whoever calls
  writes the schema pull leaves in `orm.state.originalSchema` (`SchemaState.match` takes `write`). `pull` with `columns`:
  a listed column the table no longer has removes its property (with `removeProperties`, on by default); one not listed
  stays, as before (docs/info/FEATURES.md §28).

#### Patch Changes

- Updated dependencies [153dfbd]
  - @lambdaorm/base@4.5.0

### 5.3.0

#### Minor Changes

- db17715: `read()` answers the precision of a column: `precision` and `scale` of a numeric/decimal, `precision` of a time (the
  digits of the fraction of a second), as the database has them. `pull` on SQLite of an `INTEGER PRIMARY KEY` no longer
  fails when the model doesn't declare its `autoIncrement`. A search by vector on MongoDB Atlas: a sort by a distance
  with its page is the stage `$vectorSearch`, over the vector search index that push creates (docs/JSON_VECTOR.md §3.1).
  A gRPC API as a source: the dialect `Grpc`, with the `.proto` of the API and the methods of Google's AIP
  (docs/GRPC_SOURCE.md); it needs `@grpc/grpc-js` and `@grpc/proto-loader`.
  read() of a database with views no longer fails on Oracle and SQL Server and reads them on PostgreSQL; identity columns
  of SQL Server and Oracle are autoIncrement; the length of a column is only a text's, in characters.

#### Patch Changes

- Updated dependencies [db17715]
  - @lambdaorm/base@4.4.0

### 5.2.0

#### Minor Changes

- 5c51137: The source view, after 5.1 (docs/LAMBDAORM_FEATURES.md §25): `pull` writes the column of a new property in a sparse mapping, removes the entities and properties of a sparse mapping that are gone (`MatchOptions.entitiesOf`), and each of its removals is on by default also when other options are given (`lambdaorm pull` now removes what the database no longer has). `read()` gives PostgreSQL's short type names as `dbType`. `fetch` answers `diff`, each difference as data, next to `differences`. `drop` drops the FKs the database has, by their names, without an `UPDATE … SET NULL`. `pull` takes `columns`, `names` and `tablePrefix` (some columns of a table, the names of new entities and properties); `lambdaorm pull --keep` removes nothing.

#### Patch Changes

- Updated dependencies [5c51137]
  - @lambdaorm/base@4.3.0

### 5.1.0

#### Minor Changes

- 24c8242: Stage commands of one source (docs/SOURCE_PENDINGS.md S1–S5). `QueryOptions.sources` and `QueryOptions.entities` limit `read`, `fetch`, `push`, `drop`, `truncate` and `pull`: what is out of the scope is not read nor changed and keeps its `orm_state`. `read()` answers each column's `dbType` and its real `length` (80 included) as enumerable properties. MySQL and MariaDB read each table's own primary and unique keys, in order. Relations read from the database are named by their columns or by the entity they reference, never twice. An index can be `unique: true`: each unique key other than the entity's `uniqueKey` is read, pulled and pushed as one. Also fixed: MySQL index DDL, the index queries of MySQL, MariaDB and Oracle, Oracle's DROP INDEX, and `pull` (entities whose table is gone, duplicated properties, keys). The CLI has `lambdaorm read` (`-o json|yaml`), and `read` and `fetch` take `--sources` and `--entities`. `stage.pull({ dryRun: true })` answers the schema pull would write and writes nothing. `stage.introspect(data, name, { dryRun: true })` answers the schema, the rows and the push plan; introspect and incorporate push only the entities they create or change, infer a key only from a name that says so or 100 values or more, give rows without a key an `id`, and keep an object without a key as `json`. `drop` and `truncate` plan from what the databases have, not from `orm_state`. `fetch` compares the FKs, the unique key and the indexes by their columns, and on MongoDB the fields of the documents; `read()` on MongoDB gives each collection's fields, and SQL Server and Oracle read FKs right.

#### Patch Changes

- Updated dependencies [24c8242]
  - @lambdaorm/base@4.2.0

### 5.0.0

#### Major Changes

- 25bd075: A read no longer answers the properties whose value is null, an empty string "" or an empty array [] (also in the rows of its includes), to return less data. The new options `includeNull` and `includeEmpty` of `QueryOptions` keep them (orm.execute, transaction.execute, executeList).

#### Minor Changes

- 50d8410: Inheritance of entities (L45–L53): `extends` is resolved before the defaults (a child that redeclares part of an inherited property or relation keeps the rest), a child without `primaryKey`/`uniqueKey` takes its base's, `constraints`, `indexes` and `required` are inherited, `extends` can be a list, a list written `null` is empty, the entity of a mapping takes the mapping of the entities it extends, the inherited properties go first, `domain.abstracts` holds the abstract entities, and the completed entity keeps its `extends` and says where each inherited property and relation comes from (`inheritedFrom`).

  Views and roles: an update by key with a literal (`p.id == 2`) is by key too (the same AuthorizationError); `*` on an empty domain is valid; `childs` on a pattern includes the children of each entity it matches; `getSchemaViewRoles()` gives the views with their roles; a property of a role can have `readExp` (the mask of the role) and `writeExp` (the rows in which the role writes it).

#### Patch Changes

- Updated dependencies [25bd075]
- Updated dependencies [50d8410]
  - @lambdaorm/base@4.1.0

### 4.0.1

#### Patch Changes

- 3d0e9b7: **License:** from this version, the PolyForm Noncommercial License 1.0.0 instead of the Business Source License 1.1
  (LICENSE): free for any noncommercial purpose (personal use, research, education, hobby projects, and use by
  charitable, educational, public research and government organizations); any commercial or enterprise use needs a
  commercial license (flaviolrita@proton.me).
- Updated dependencies [3d0e9b7]
  - @lambdaorm/base@4.0.1

### 4.0.0

#### Major Changes

- 08ed59d: **License:** from this version, the Business Source License 1.1 instead of MIT (LICENSE): free for non-production
  use and for non-commercial open-source, non-profit, educational and research projects; a commercial production use
  needs a commercial license. Each version changes to the Apache License 2.0 on 2030-11-29 or four years after it is
  published, whichever comes first.

  Views with roles (docs/VIEWS.md, docs/VIEWS_AUTHORIZATION.md). A view lists the entities it **includes** (names,
  patterns with `*`, `childs: true` for its children) and, when it lists `properties`, the ones it includes (`"*"` for all
  of them). A view can have `roles`, each with the entities it reads and writes (`read`, `write`), the filters of the rows
  (`readExp`, `writeExp`, with the context), its properties and `extends`; a query names `options.view: 'view.role'`. The
  filters of the role are added when the sentence is built (they are in `orm.plan`); `Authorization` checks the action
  and the properties (`AuthorizationError`, a `ViewError`); an insert out of the `writeExp` is checked in memory, an
  update in memory or in its sentence, and an update by key that the role leaves without rows is an `AuthorizationError`.
  With a filter of the rows it writes (of the role or of the view), `upsert`, `merge`, `bulkMerge`, `bulkDelete` and
  `insertConditional` are an `AuthorizationError` (their sentence can't apply it).
  Every view and role is resolved when the schema is loaded. A listener runs with `default.owner` (with the stage, context
  and transaction of the sentence that fires it): what it writes is the schema's, not the role's. The view `default` has the entities `"*"` and the role
  `owner` with everything: a schema is generated with it, it is assumed (or completed) when the schema doesn't have it,
  and a query without a view (or with `default`) uses `default.owner`. `lambdaorm build --view view.role` generates the
  `model.ts` and the repositories of the role (what it doesn't write, `readonly`; an entity it only reads, a
  `ReadRepository`; one it only writes, a `WriteRepository`), and `--all-roles` one folder per role. `bulkMerge`
  (`Repository.bulkMerge`) was compiled as a select and no connection implemented it: it is the upsert of each row.
  Fixed on the way: on SQL Server, a filter with the context (`context.x`, of a view or a role) sent its parameter as
  NULL (no rows); on MySQL, MariaDB, SQL Server and Oracle, a string without length (created as `VARCHAR(80)`) was a
  difference for `fetch` and an `ALTER` for every `push`. **Changes of behaviour:** an entity not listed in a view
  isn't in it (`exclude: true` on an entity is a `SchemaError`), and `properties` of a view is the list of the ones it
  includes (add `{ name: "*" }` to keep the others); `Entity.viewFilter` is `readFilter` / `writeFilter`;
  `getSchemaViews()` lists the names a query can use (`default.owner`, `crm.admin`...).

#### Patch Changes

- 41be21f: A query across sources checks the names it reads after a relation: `Areas.map(p => p.areaType.nme)` with `AreaTypes` in
  another source is again `nme is neither a property nor a relation of AreaTypes (areaType); did you mean name?` (since
  lib 3.13 it ran in memory and gave an empty field). `IOrm` has `observeWith`. The `Queryable` declarations have the
  functions of json (`jsonValue`, `jsonHas`, `jsonIncludes`, `jsonSet`), vectors (`cosineDistance`, `l2Distance`,
  `innerProduct`) and points (`point`, `distance`, `within`, `inside`), so an editor knows them.
- Updated dependencies [41be21f]
- Updated dependencies [08ed59d]
  - @lambdaorm/base@4.0.0

### 3.15.1

#### Patch Changes

- 649d34d: `merge()` (and `Repository.merge()`) is the upsert: it ran a select and wrote nothing. A MongoDB sequence starts at 1 (its first id was 2). SQLite (sql.js) has its own date, text and number functions in its YAML instead of MySQL's, which SQLite rejected.

### 3.15.0

#### Minor Changes

- 731e117: A query across sources reads relations at any level (`p.customer.country.name`): they come by a nested include and are mapped, grouped and sorted in memory.
- 7e658ea: `inside(p.location, area)`: a point inside a GeoJSON polygon, on PostgreSQL, MySQL, MariaDB, SQL Server, Oracle and MongoDB. Oracle has points (`SDO_GEOMETRY`), `distance` and `within`. Fixed: the bulk insert of points on SQL Server and of json, points and vectors on Oracle, and PostgreSQL reading the type of a `geography` or `vector` column (a second `push` failed).
- f969159: A source Http authenticates with OAuth2 client credentials (`connection.auth`: the token is kept until it expires and renewed after a 401) and forwards headers from the context of the query (`connection.forward`: header → 3xpr on `context`).
- 0b29da7: `jsonSet(json, path, value)` writes a path of a json without rewriting it (`Customers.update(p => { meta: jsonSet(p.meta, "address.city", city) })`), on PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, SQLite and MongoDB. Text constants are written as each dialect escapes them (`others.escapeString`): they were escaped as MySQL's everywhere, and so were the lists of an `in` on SQL Server and Oracle.
- ac7c7eb: SQLite with sql.js works: the connection is a file (`{ file }` or its path) or memory; real transactions; `push` reads the tables from `sqlite_master` and the pragmas; a unique key is a unique index. A DDL template with `{table}` is the whole sentence, and the value an upsert writes when the row exists is `others.upsertValue` of each dialect's YAML.

#### Patch Changes

- 516e631: `push` changes a column right on MySQL, MariaDB and SQL Server: MySQL's `MODIFY` takes the whole definition of the column (it wrote Oracle's `MODIFY (x NOT NULL)`), SQL Server's `ALTER COLUMN` the type and the nullability. Each dialect's template, in its YAML, can use `{name}`, `{type}`, `{required}` and `{column}`. SQL Server's `sysname` is a string.
- 5f66694: MongoDB sorts by an expression (`sort(p => upper(p.name))`, `p.price * 2`): the expression is a field of an `$addFields` before the `$project` of the map.
- Updated dependencies [ac7c7eb]
  - @lambdaorm/base@3.11.1

### 3.14.0

#### Minor Changes

- bdbb432: Points (docs/GEO.md): the type `point` as GeoJSON, `point(lng, lat)`, `distance` in meters and `within`, functions of
  3xpr added by the orm and translated by the YAML of PostgreSQL (PostGIS), MySQL, MariaDB, SQL Server and MongoDB, with
  `writePoint`/`readPoint` and a spatial index. A template a dialect cancels with null is one it doesn't have.

### 3.13.0

#### Minor Changes

- 5f7ae4a: Queries across sources (docs/CROSS_SOURCE.md): a map, sort or having with fields of a relation in another source,
  which sent a JOIN to a table that database doesn't have, runs as the root with an include of the other source and then
  maps, groups, sorts and pages in memory; a sort of the root's fields goes to its database with the page; at most
  `maxRows` rows to sort or group in memory (`CrossSourceError`). `orm.plan` shows what runs in memory.
- 55ab035: A REST API as a source (docs/HTTP_SOURCE.md): the dialect `Http` reads by key (`GET /x/{id}`), lists with the
  parameters the API filters by and does the rest in memory (the engine of the queries across sources), writes with
  `POST`/`PATCH`/`DELETE`, and in a transaction sends its writes at the commit, before the databases.
- 664671b: Migrations (docs/MIGRATIONS.md): push stops the changes that can lose data (a type that narrows, a shorter text)
  unless `allowDestructive`, writes the undo of each push (`U<version>__push.sql`) and, with `infrastructure.migrations`,
  records each push in the database; `orm.stage.migrations.list()` and `orm.stage.migrate(version)` go back. An absolute
  `paths.state` is used as it is.

#### Patch Changes

- Updated dependencies [5f7ae4a]
- Updated dependencies [55ab035]
- Updated dependencies [664671b]
  - @lambdaorm/base@3.11.0

### 3.12.0

#### Minor Changes

- 4996771: The queries with a name of the schema (`application.queries`) are compiled when the orm starts: one that doesn't is an
  `Invalid application.queries` error then, not when it runs (docs/RESULT_TYPES.md).
- b18265a: The outbox (docs/OUTBOX.md): the changes of the data that `infrastructure.outbox` chooses are written in
  `LambdaOrmOutbox` in the same transaction, before its commit (a write on its own runs in a transaction); a rollback
  writes nothing. `orm.outbox.pending`, `done`, `failed` (retries with a growing wait, dead after `maxAttempts`) and
  `dispatch(handler)`.
- 15a625e: `orm.model` says, for each field that reads a property of the domain as it is, whether it always has a value
  (`required`: required or of the primary key) and its `enum` (docs/RESULT_TYPES.md); it no longer carries the internal
  column `LambdaOrmParentId` of the includes.
- 2da3500: `orm.stage.seed(options).execute()` (docs/SEED.md): of each file of `stages[].seed`, in order, the rows whose key
  (primary, or unique) is not in the database yet; a row that is there is left as it is, so it can run again.

#### Patch Changes

- Updated dependencies [4996771]
- Updated dependencies [b18265a]
- Updated dependencies [15a625e]
- Updated dependencies [2da3500]
  - @lambdaorm/base@3.10.0

### 3.11.0

#### Minor Changes

- 1ef679f: The context of who runs it (`options.context`, docs/CONTEXT.md): the expressions of the schema read it as `context`
  (filters, `default`, `writeValue`, `constraints`, conditions of listeners, `readExp`) as a parameter that the data
  can't replace; a transaction passes it on. The filter of the rows of a view is added to every select, update and
  delete, to the joins and the includes, and a write can't leave it (`ViewError`); a value of the context a filter
  needs and doesn't come is a `ContextError`.

  Fixes: a `filter` of the mapping with a variable gets its parameter; the filters and keys of a joined entity apply
  also when the root has none, with its alias; in MongoDB the `filter` of the mapping of the root reads its fields; the
  cache of the sentences keeps their `values` and `defaults`.

- 060d103: The changes of the data (docs/DATA_EVENTS.md): `orm.onDataChange(listener)` receives a `DataChange` per sentence that
  writes, after its commit (the ones of a transaction or a script together, with its id; a rollback emits nothing), with
  its keys when they are known (an insert, a write by key) and never the values. The listeners aren't awaited and their
  error goes to the log. `QueryExecutor.changes` is optional.
- b3edb1a: JSON paths and vectors (docs/JSON_VECTOR.md), every translation in the YAML of each dialect: `p.meta.address.zip`
  reads, filters and sorts by a path of a json property (a number compares as a number), `includes` on a list of the
  json and `jsonHas`; the type `vector`, `cosineDistance`, `l2Distance` and `innerProduct` (functions of 3xpr added by
  the orm) on PostgreSQL (pgvector), SQL Server 2025, Oracle 23ai and MariaDB 11.7, and vector indexes created by push.
  A template can be for a number of arguments (`name/n`) and take a path as `{n:raw}`; a function a dialect doesn't have
  is `Function X is not supported by <dialect>`. Fixes: the `toNumber` of PostgreSQL is NUMERIC (a decimal failed),
  SQLite has its own `toNumber`/`toString`, and the bulk insert of PostgreSQL writes a json property as its text.
- 798f307: Masks (docs/MASKING.md): λORM adds to 3xpr `maskLeft`, `maskRight`, `maskEmail` and `hash(x, key?)` and translates them,
  with `left` and `right`, to every engine with the result of the memory. `mask` has a new rule, the same in memory and in
  the database: a quarter of each side visible (3 at most), the rest `*`, all `*` under 4 characters (before, 3 + `***` +
  3, and a short value was all visible). `hash` with a key only in PostgreSQL (`pgcrypto`); `hash` isn't in MongoDB.

#### Patch Changes

- Updated dependencies [1ef679f]
- Updated dependencies [060d103]
- Updated dependencies [b3edb1a]
- Updated dependencies [798f307]
  - @lambdaorm/base@3.9.0

### 3.10.1

#### Patch Changes

- ff38499: The `readExp` of a property (the one of the domain, and the mask or the new property of a view) is applied when the
  property is read through a relation: `Orders.map(p => p.customer.email)` and `Orders.filter(p => p.customer.email ==
x)` read and filter the email of Customers as its view shows it. Before, they read the real value when the root entity
  had no `readExp` of its own.

### 3.10.0

#### Minor Changes

- 6a4dfa8: The trace condition of an entity (`observability.trace`) decides for its expressions instead of `traces.rules`: met,
  the trace is kept; not met, it isn't. Before running when it uses only the sentence (no span is created), when the
  expression ends when it uses the result. `orm.observeWith(config)` applies a configuration from outside (an
  application or a gateway with its own SDK) with those conditions.
- 2a0e720: The views (docs/VIEWS.md): an expression is compiled against the domain of its view, so a view restricts the entities
  (`ViewError` for one it excludes, also in an `include`) and the properties (not in "all the fields", not found when
  named), adds new properties computed by `readExp` (read only, also in filters and sorts) and masks properties with an
  expression (read through it, written with the real value). Each view compiles with its own caches.

  Fixes, with or without views: a property of the domain computed by `readExp` (`view: true`) is no longer written by an
  insert; a `readExp` that is only a name works; in MongoDB the fields of a `readExp` are the ones of the document, not of
  a join; `+` of texts is the concatenation of the engine (`||`, `CONCAT`, `$concat`; in MySQL it was a numeric sum).

  `orm.metadata`, `model`, `parameters` and `constraints` take `options` (its `view`); a transaction, and the scripts
  and listeners inside it, inherit its view; a `Repository` takes a view (`new Repository(name, stage, orm, view)`).

  A property a view hides with a `default` is written by every insert and bulk insert in the view with that value,
  whatever the data brings; naming it is an error. Without a view, the view `default`: the domain.

#### Patch Changes

- Updated dependencies [6a4dfa8]
- Updated dependencies [3345fb7]
  - @lambdaorm/base@3.8.0

### 3.9.0

#### Minor Changes

- 93698de: Observability, phase 2a: spans and metrics of OpenTelemetry, configured by `infrastructure.observability`.
  `lambdaorm.execute` for each expression, a database span for each sentence (with the attributes of the conventions:
  `db.system.name`, `db.collection.name`, `db.namespace`, `server.address`…, and `lambdaorm.dialect`),
  `lambdaorm.transaction` and `lambdaorm.stage.<action>`; the metrics `db.client.operation.duration`,
  `db.client.response.returned_rows`, `db.client.connection.count`/`wait_time`, `lambdaorm.query.duration`,
  `lambdaorm.query.compile.duration`, `lambdaorm.constraint.violations`, `lambdaorm.transaction.duration`,
  `lambdaorm.stage.operation.duration` and `lambdaorm.schema.load.duration`. `db.query.text` and `lambdaorm.expression`
  go without the values written in the expression (`queryText: sanitized`, the default). Without an SDK registered and
  with an exporter configured, λORM starts one (once per process, released by the last `orm.end()`): its packages are
  optional peer dependencies. The errors keep their data out of the spans. `ObservabilitySdk.prometheusMetrics()` gives
  the text of Prometheus without a server of its own. The logger of `observability.logs` replaces the default one when
  no logger is given to the `Orm`.

  Phase 2b, the trace rules: `traces.rules` decide which expressions are traced, the first one met decides. The ones
  that use only the sentence (`entity`, `action`, `write`…) decide before running, and then no span is created; the ones
  that use the result (`durationMs`, `rows`, `error`, `sources`) decide when the expression ends, and the new
  `RuleBasedSpanProcessor` (exported, for an application or a gateway with its own SDK; the SDK of λORM puts it before
  its batch) keeps or discards its spans from the attribute `lambdaorm.trace.record`.

  Phase 2c, the events of the schema: with `infrastructure.observability`, the stage commands that change something
  (push, pull, drop, truncate, delete, import) leave a `schema.change` in the logger (and in `logs/changes.jsonl` with a
  file adapter), with the DDL they wrote in `orm_state`, the hash of the `lambdaORM.yaml` before and after, the actor and
  the result, and count `lambdaorm.schema.changes`; `schema.file` when the `lambdaORM.yaml` changed since the last time
  (its hash is kept in `logs/schema.hash`). `QueryOptions.actor` gives who runs an expression (`enduser.id`, the variable
  `user` of the trace rules) or a command; the CLI passes `lambdaorm-cli <version>` and the user of the system. `ObservabilitySdk.collectMetrics()` gives
  the metrics as the SDK has them, for whoever renders them with others (a gateway that adds those of its workers).

#### Patch Changes

- Updated dependencies [17d67b0]
- Updated dependencies [93698de]
- Updated dependencies [50d4164]
  - @lambdaorm/base@3.7.0

### 3.8.1

#### Patch Changes

- Updated dependencies [37a1e21]
  - @lambdaorm/base@3.6.0

### 3.8.0

#### Minor Changes

- d1decf3: What Ilusor's whole Cloud model (192 entities, 7 PostgreSQL schemas, FerretDB) needed (docs/LAMBDAORM_PENDING.md
  L34–L40):

  - PostgreSQL `stage.fetch` / `push` read the catalog of the current schema only, with `pg_catalog`: partitions are not
    tables of their own (the partitioned table is), and primary, unique and foreign keys and indexes keep their schema
    and the order of their columns (a composite foreign key pairs each column with its referenced one) — L40.
  - A column whose model gives a `dbType` is compared with the database's type: `uuid`, `inet`, `jsonb`,
    `timestamptz(3)`, `char(3)` are no longer reported as drift (a length only when the dbType has one; an 80 long
    varchar keeps its length in the comparison) — L38. `character`, `inet`, `cidr`, `macaddr` columns are read as
    strings — L39.
  - PostgreSQL: `col IN ($n)` with a list binds as `col = ANY($n)`, typed as the column, so an include by a `uuid`
    column with several parents works — L36.
  - A read with includes runs without a transaction (a write of an aggregate still has one). MongoDB connection option
    `transactions: false` for a server without transactions (FerretDB): each write stands alone — L35.
  - MongoDB: a UUID (binary subtype 4) and a Decimal128 are read as text (like PostgreSQL `uuid` and `numeric`); with
    the connection options `uuid: "binary"` and `decimal: "decimal128"`, UUID-looking strings are written as binary
    subtype 4 (any version, UUIDv7 included) and decimals as Decimal128 — L37. Fetch types a document's objects and
    lists as `json`.
  - A relation of several fields (L34): `from: [locationId, areaId]`, `to: [locationId, code]` — joins, includes and
    their inverse, composite children (saved with the parent's whole key, pruned within it), the foreign key of several
    columns that push creates, and fetch/pull read such a foreign key as one relation. `Relation.keys` and
    `relationKeys()` in `@lambdaorm/base`. Not yet to MongoDB nor in a filter across sources (a clear error).

#### Patch Changes

- 5edab28: A connection whose environment variable is not set (`${ORM_MAIN_CNX}`) fails with a ConnectionError that names the
  variable (`source main: its connection needs the environment variable ORM_MAIN_CNX, which is not set`), instead of the
  driver failing on undefined (L43).
- e7b8ea8: An error of the query keeps its name, so a client can tell it from a failure (the data gateway answers it 400, not
  500):

  - An entity that doesn't exist (`Nope.map(p => p.name)`) is a `SchemaError`, with the expression in its message. It
    was a plain `Error`.
  - A value that breaks a constraint of the model (a required property without value, a value out of its enum) is a
    `ValidationError`. It was wrapped in an `ExecutionError`.

- 2923a57: The errors of a query for a name that doesn't exist carry the closest names as data, `suggestions: [{ name: 'nme',
didYouMean: ['name'] }]` (SchemaError and SintaxisError), for a client to offer them. The data gateway answers them on
  REST, WebSocket and MCP, and the Node client's GatewayError has them.
- 8ecbb98: The errors of a query say what is there instead (L41): `nam is neither a property nor a relation of Areas; did you
mean name?`, `entity Area not found; did you mean Areas?`, `relation zone not found in Areas; did you mean
zoneVertices?`, or the key of the entity when no name is close. An include of a relation that doesn't exist and a
  function that doesn't exist are now a SchemaError and a SintaxisError (the data gateway answers them 400, not 500).
  base exports `suggestion`, `closestNames` and `nameDistance`.
- Updated dependencies [2923a57]
- Updated dependencies [d1decf3]
- Updated dependencies [8ecbb98]
  - @lambdaorm/base@3.5.0

### 3.7.0

#### Minor Changes

- 41bba54: Dates are stored in UTC on every engine, whatever the time zone of the process. They were written in the time zone of
  the process on PostgreSQL, MySQL, MariaDB and Oracle (12:34Z was stored as 13:34 by an application in Madrid), so the
  database's functions (`hour`, `dateToString`, a comparison with `now()`), other applications and two applications in
  different zones saw different times; λORM itself read them back right.

  - `@lambdaorm/base`: `dateFormat` formats in UTC, and a text without a time zone (`"2026-03-04 10:00:00"`) is UTC.
  - MySQL and MariaDB: the driver reads and writes `DATETIME` as UTC, and the session's time zone is UTC.
  - PostgreSQL: a `timestamp` or `date` without a time zone is read as UTC, and the session's time zone is UTC.
  - Oracle: the session is UTC with fixed date formats; dates are bound as UTC text (the driver would send a `Date` in
    the process's zone) and read as UTC.
  - SQL Server: the parameters are the UTC instant (the driver was already UTC).

  Dates already stored in the local time of the process are read shifted by its offset. The engines lab checks it on the
  six engines, with the process in `Europe/Madrid` and in `UTC`.

#### Patch Changes

- Updated dependencies [41bba54]
  - @lambdaorm/base@3.4.0

### 3.6.0

#### Minor Changes

- 714d30b: MongoDB stores dates as BSON dates (the `Date` of MongoDB): `date` and `dateTime` values of inserts, bulk inserts and
  updates, and the dates of filters (a variable, or a date written in the query and compared with a date field, such as
  `p.createdAt >= "2026-04-01"`). Before, they were ISO text: other applications and Compass saw text and ranges were
  compared as text. Documents written before keep their text dates; filters by date only match BSON dates.

  Oracle:

  - A date written in the query and compared with (or assigned to) a date field is a `DATE` or `TIMESTAMP` literal; Oracle
    read the text with the format of the session and failed (`ORA-01861`).
  - A variable whose name is a reserved word of Oracle (`to`, `from`, `date`, `level`, …) works: the binds get a suffix
    (`ORA-01745`).
  - The insert used the sentence before its list variables were expanded.

  The engines lab checks dates filtered and updated by a constant and by a variable on every engine.

#### Patch Changes

- ffcca6f: `distinct`:

  - As a function of the map (`Orders.map(p => distinct(p.customerId))`) it is the same as the `distinct` clause: on SQL
    the column has the field's key (`customerId`), and on MongoDB the pipeline was invalid JSON.
  - On MongoDB it is a `$group` by the fields, with the fields out of the `_id`, so `sort` (by the field or by a field of
    a relation) and `page` apply to its rows: before, they were ignored, and the rows came nested in one list
    (`[[…]]`).

  The bit shifts `<<` and `>>` work on MongoDB and Oracle, which have no operator for them: they are a multiplication or
  a division by a power of 2. With a negative number each engine shifts its own way (arithmetically on PostgreSQL,
  Oracle and MongoDB, over unsigned integers on MySQL, MariaDB and SQL Server).

  An operator a dialect doesn't have is a clear error (`the operator … is not supported on …`) instead of
  `Cannot read properties of undefined`.

### 3.5.6

#### Patch Changes

- 67cd58c: READMEs: the one of `@lambdaorm/lib` is about the library (installation, getting started, queries across databases,
  dialects, stages), with the CLI, the Data Gateway, the client and the UI as related projects at the end; no emojis,
  and only the npm and license badges.
- Updated dependencies [67cd58c]
  - @lambdaorm/base@3.3.4

### 3.5.5

#### Patch Changes

- 8be132e: The declarations of the query functions (the types of typed queries and the autocompletion of the UI's editor) match
  the language: `hour`, `minute`, `second`, `addHour`, `addMinute`, `addSecond` instead of `hours`, `minutes`, `seconds`,
  `addHours`, `addMinutes`, `addSeconds`, which don't exist; the differences (`dayDiff`, …) return a number;
  `millisecond`, `addMillisecond`, `subtractTime`, `dayDiff`, `hourDiff`, `secondDiff`, `millisecondDiff`, the
  `…ToDate` functions, `dateToString`, `log10`, `length`, `strCount` and `mask` are declared (`length` not in the lib's global `syntax.d.ts`, where it would clash with the DOM's `length`); `toDateTime`, `toTime`, `toJson`,
  `user`, `source`, `dateDiff` and `timeDiff`, which the language doesn't have (or no SQL engine translates), are not.
- d31eee9: A map of one expression gets a key, as the items of a list do: `Orders.map(p => upper(p.name))` is
  `{ upper: upper(p.name) }`, and any other expression (`p.price * 2`) is `{ value: … }`. On SQL the column was named
  after the expression, differently on each engine, and `orm.model` couldn't describe it; on MongoDB the `$project` was
  invalid JSON.
- 4b7e3dc: MongoDB: the date functions work on the stored dates. Dates are stored as ISO text, and `$year`, `$dateAdd`,
  `$dateDiff`, … need a BSON date, so they failed on every column ("can't convert from BSON type string to Date"); a
  date argument now goes through `$toDate`, which takes both. `day` is `$dayOfMonth` (`$day` doesn't exist), `today` is
  `$dateTrunc` of now (`$currentDate` isn't an aggregation operator), `dayDiff(a, b)` and the other differences are
  `a - b` as on SQL (the sign was inverted), `log(base, value)` and `trunc(value, decimals)` take their arguments as on
  SQL, and `time`, `dateTime`, `subtractTime`, `…ToDate`, `dateToString`, `remainder`, `strCount` and `mask` exist.
  In a filter, a comparison whose left side is an expression (`year(p.date) == 2026`) or whose right side is another
  field (`p.a > p.b`) goes in a `$expr`; it was invalid JSON. Checked on MongoDB 7: 54 of 56 functions (`chr` and
  `lpad` have no MongoDB equivalent).
- bec918f: Oracle: the date functions are Oracle's. The dialect had MySQL's (`DATEDIFF`, `TIMESTAMPDIFF`, `ADDTIME`, `SUBTIME`,
  `DATE_FORMAT`, `LEFT`/`RIGHT`), an invalid `DAY(DAY FROM …)`, `EXTRACT(HOUR …)` of a `DATE` (not allowed) and a `TIME`
  type Oracle doesn't have: 20 of 56 functions failed on Oracle 23. Now `day`, `hour`, `minute`, `second`,
  `millisecond`, `curTime`, `time`, `date`, the `add…` functions (`NUMTODSINTERVAL`, `ADD_MONTHS`, also with a
  variable), the differences (`dayDiff`, `hourDiff`, `secondDiff`, `millisecondDiff`), `…ToDate`, `dateToString`,
  `dateTime` (a timestamp, not a text) and `mask` work.
- Updated dependencies [8be132e]
  - @lambdaorm/base@3.3.3

### 3.5.4

#### Patch Changes

- 054ba46: `first(x)` and `last(x)` as aggregates were written as `FIRST(...)` / `LAST(...)`, which no SQL database has, so the
  query failed in the database. On SQL they are now an error when the query is built, which says why (the order of the
  rows of a group is not defined) and what to use instead (`min` / `max`, or the `.first()` / `.last()` clause of the
  query). MongoDB keeps `$first` / `$last`. The `.first()` / `.last()` clauses don't change.
- f22f330: An `include` with a filter of its own (`Orders.filter(…).include(p => p.details.filter(d => d.quantity > 5))`) kept only its filter and lost the condition on the parents, so it read the children of every parent; now both apply (`WHERE Quantity > 5 AND OrderID IN (…)`).
- cd0044e: `includes` has two meanings, as in JavaScript: a list includes a value (`["USA", "Mexico"].includes(p.country)`, an
  `IN`) and a text includes a text (`p.name.includes("fre")`, contains). Which one applied depended on the order of the
  functions in the configuration of each dialect: on SQL Server a list became a `LIKE`, and on MongoDB the pipeline was
  invalid. Now the type of the first operand decides, on every engine: a list, or a variable, is an `IN`; a text (a
  column or any expression of text, such as `upper(p.name)`) is a contains. On MongoDB the text is searched literally
  (`$indexOfCP`), not as a regular expression. The declaration of `includes` for lists is `includes(list, value)`, as it
  works and as the wiki documents.
- 877dfa7: MongoDB: `startsWith`, `like`, `isNull` and `isNotNull` work in filters (`$match`, and the filters of updates and
  deletes), where they go in a `$expr`, and in maps. `startsWith` and `like` produced invalid JSON (regular expression
  literals), and `isNull`/`isNotNull` an aggregation expression where a query was expected. `like` translates the SQL
  pattern (`%`, `_`, the rest literal) to a regular expression, also when the pattern is a parameter. `addTime` produced
  invalid JSON too; it adds seconds.
- 9554ac8: MongoDB: functions and operators in a projection that produced invalid pipelines now work — `&`, `|`, `^` and `~` (`$bitAnd`, `$bitOr`, `$bitXor`, `$bitNot`), `trim`, `ltrim`, `rtrim`, `replace`, `substr` / `substring` (1-based, as in SQL), `addYear`, `addMonth`, `addDay`, `addHour`, `addMinute`, `addSecond`, `dayDiff` and the other differences, `toNumber`, `nvl`, `nvl2`, `isNull`, `isNotNull` — and `curTime`, `hour`, `minute`, `second` and `millisecond` exist with the names of the other engines. `includes` on a text in a filter is a regular expression on the field.
- cff14a4: MongoDB: field, index and sequence names are written as they are, without the SQL delimiters. A composite relation
  whose mapping has a space, is a reserved word or starts with `_` (`Order Details`) was embedded in a field whose name
  included the quotes (`"Order Details"`); it is now embedded in `Order Details`. Index names, the fields of indexes and
  keys, and the `_id` of sequences with those names lose the quotes too, so a sequence with such a name is the one the
  inserts look for. Documents written before with the quoted field must be migrated (rename the field).
- 317b5f5: MongoDB: a `sort` by a column goes before the `$project` of the map, which removes the columns, so the rows come
  sorted (`Products.map(p => ({ name: p.name })).sort(p => desc(p.price))`); a sort by an alias of the map stays after
  it, with the projected columns by their alias.
- 0deeb1a: SQL Server: the functions are T-SQL. The dialect had copied Oracle's — `SYSTIMESTAMP`, `TRUNC(SYSDATE)`, `EXTRACT`,
  `ADD_MONTHS`, `interval`, `TO_CHAR`, `NVL`, `NVL2`, `SUBSTR`, `LENGTH`, `LPAD`, `CHR`, `VARCHAR2`, `CAST AS NUMBER`,
  `COSH`, `REMAINDER`, … — which SQL Server doesn't have, so 52 of the 62 functions failed on it. Dates use
  `SYSDATETIME`, `DATEPART`, `DATEADD` and `DATEDIFF`; texts `SUBSTRING`, `LEN`, `REPLICATE`, `CHAR`; nulls `ISNULL` and
  `CASE`. Checked against SQL Server 2022.
- Updated dependencies [cd0044e]
  - @lambdaorm/base@3.3.2

### 3.5.3

#### Patch Changes

- 7f754d1: PostgreSQL: a `bytea` column is read as `buffer` (`pull`, `fetch` and `introspect` failed with `error with type: bytea`), and a `buffer` property is created as `BYTEA` (it was `BLOB`, which PostgreSQL doesn't have).

### 3.5.2

#### Patch Changes

- 49a04a1: Text matching on the SQL engines:

  - `like(p.name, 'Ch%')` with the pattern written in the query generated `LIKE Ch%` (without quotes); now `LIKE 'Ch%'`.
  - `startsWith(p.name, prefix)` and `includes(p.name, text)` with the value in a variable put the parameter inside a quoted pattern (`LIKE '$1%'`), so it was never used; now the pattern is concatenated (`LIKE $1 || '%'`).
  - `p.name.includes('ch')` / `includes(p.name, text)` on a column generated `'ch' IN (p.name)`; now it means "contains" (`LIKE '%ch%'`). `includes` of a list (`[1, 2].includes(p.id)`, `ids.includes(p.id)`) is still `IN`.
  - SQL Server: `concat` generated `||`, which SQL Server doesn't have (now `CONCAT`), and a parameter whose type the query doesn't say takes the type of its value instead of failing.

### 3.5.1

#### Patch Changes

- e378532: PostgreSQL: the date functions (`year`, `month`, `day`, `weekday`, `hour`, `minute`, `second`, `millisecond`, `addYear` … `addMillisecond`, `addTime`, `subtractTime`, `dayDiff`, `hourDiff`, `secondDiff`, `millisecondDiff`) work on a column: they generated `timestamp c.createdAt`, a syntax error (that form only takes a string literal); now `(c.createdAt)::timestamp`.

### 3.5.0

#### Minor Changes

- 32397a9: `upsert()` on SQL Server and Oracle: `MERGE … ON (primary key)` — update the row with that key, or insert it. With it,
  `update().include()` of a composite relation saves the aggregate on every SQL engine. The "delete the children not
  sent" sentence binds named parameters (SQL Server, Oracle) with their types.

### 3.4.1

#### Patch Changes

- f788508: 3xpr 5.3.1: in scripts, an empty list literal (`names = [];`) and a query result indexed directly
  (`orm.execute(…)[0].name`) work.
- Updated dependencies [f788508]
  - @lambdaorm/base@3.3.1

### 3.4.0

#### Minor Changes

- 7096f5b: `orm.executeScript(script, data, options)`: the script's limits go in its options, with the stage —
  `{ stage, timeout, maxIterations }` (`ScriptOptions extends QueryOptions`, in base). There is no fourth argument any
  more: up to lib 3.3.0 the limits were `executeScript(script, data, options, { timeout, maxIterations })`. The REST service takes them from
  the request's `options` too, never above its own limits (SCRIPT_TIMEOUT_MS, SCRIPT_MAX_ITERATIONS).

#### Patch Changes

- 1667900: SQL Server: decimal and number parameters keep their decimals (tedious's default scale is 0, so 10.5 was written as 11).
- Updated dependencies [7096f5b]
  - @lambdaorm/base@3.3.0

### 3.3.0

#### Minor Changes

- 407d832: 3xpr 5.3.0. `executeScript(script, data, options, { timeout, maxIterations })`: `maxIterations` limits the loop
  iterations of the script (all loops together; past it the script fails and rolls back), and the timeout now also stops
  the script's loops — a `while (true) {}` no longer blocks the process.
- 91dc97b: A transaction (orm.transaction, orm.executeScript) can span stages: an execution with another stage
  (`orm.execute(query, data, { stage })`, `tr.execute(query, data, { stage })`) joins it on the same connections, one per
  source, and commits or rolls back with the rest; before it failed. `toBase64`/`getBase64` return strings (they returned
  a crypto-js object), and `encrypt`/`decrypt` declare their `key` parameter.

#### Patch Changes

- Updated dependencies [407d832]
  - @lambdaorm/base@3.2.2

### 3.2.2

#### Patch Changes

- e4ce3af: 3xpr 5.2.0 in every package (one copy of it). lib builds each Orm's 3xpr instance with the `ExpressionsBuilder` 3xpr
  now exports, instead of importing it from one of its files.
- Updated dependencies [e4ce3af]
  - @lambdaorm/base@3.2.1

### 3.2.1

#### Patch Changes

- 2dc1ac1: Fixes found running the same checks on every engine (engines lab, docs/PLAN.md B7):

  - `stage.fetch` / `push` compare a column the way the dialect creates it: no false drift (and no needless `ALTER`) for
    MySQL/MariaDB booleans, Oracle numbers and nullability, SQL Server and MariaDB json; MariaDB `LONGTEXT` is read.
  - MySQL/MariaDB, SQL Server, Oracle: `in(p.x, list)` with the list in a variable.
  - `json` columns are read as objects also where the driver answers text (MariaDB, Oracle `CLOB`); SQL Server writes them.
  - SQL Server: `delete` with a filter (`DELETE c FROM t c`).
  - Oracle: `autoIncrement` columns are identity columns; booleans are written as `Y`/`N`.
  - MongoDB: transactions commit and roll back (the session was not used), update/delete answer the matched/deleted
    documents, `autoIncrement` keys, string literals and `''` in filters, `json` values, `in` with a list, include of a
    composite relation, and `update().include()` of a composite saves the embedded children.
  - `upsert` on SQL Server, Oracle and MongoDB says it is not supported yet.

- 68faedb: Each `Orm` has its own 3xpr instance. With the shared one, every `new Orm()` replaced `orm.execute` (and the other
  `orm.*` functions): the listeners and scripts of an earlier `Orm` ran their queries on the last one created, outside
  their own transaction.

### 3.2.0

#### Minor Changes

- 7c18bef: - A filter by a field of a relation whose entity lives in another source works (L15):
  `QuoteLines.filter(p => p.deviceModel.name == name)` first queries `DeviceModels` on its source and then filters
  `QuoteLines` with `in(p.deviceModelId, …)`. Each comparison is solved on its own (`&&`, `||`, `!` keep their meaning);
  the other side must be a value (a clear error otherwise) and only one level of relation is supported.
  - PostgreSQL: `in(p.x, list)` / `p.x.in(list)` with the list in a variable works — the parameter was typed as its
    elements and the array was sent as a Postgres array literal (L33).
- 38e7d3b: New `orm.executeScript(script, data, options)`: evaluates a 3xpr script whose `orm.execute(query, data, options)`
  calls all run in one transaction, also across sources. The script can use variables, `if`, `for`, `for … in`,
  `throw`, `try`/`catch` and `return`; it commits when it ends and rolls back and rejects when anything fails (a query, a
  function or a `throw`). It works on a copy of `data`, cannot read environment variables, and its `orm.execute` calls
  without a stage run on the script's stage. Returns the value of the last statement (or of `return`).

  ```js
  const quoteId = await orm.executeScript(
    `
    orm.execute("Quotes.insert()", { id: quoteId, accountId: accountId, status: "draft" });
    for (line in lines) {
      orm.execute("QuoteLines.insert()", { id: line.id, quoteId: quoteId, deviceModelId: line.modelId, quantity: line.qty });
    }
    orm.execute("Accounts.update(p => ({ lastQuoteAt: now() })).filter(p => p.id == accountId)", { accountId: accountId });
    quoteId
  `,
    { quoteId, accountId, lines }
  );
  ```

- 3f3e1cc: Listeners (`application.listeners`) are awaited one after the other and run in the sentence's transaction: their
  `orm.execute` calls use the same connections, an error in `before` prevents the sentence, an error in `after` fails it,
  and a rollback undoes what they wrote. A sentence with listeners that runs on its own opens a transaction for itself
  and its listeners. They used to run detached (`forEach(async …)`): `execute` could return before them, their errors
  escaped as uncaught exceptions and they wrote outside the transaction — L10.

  New listener option `transactional: false` (base `ListenerConfig`): the listener runs outside the transaction, and what
  it writes is kept even if the sentence's transaction rolls back.

- c2be59f: `push` compares the model with the databases (as `fetch` reads them), not with `orm_state` — L19: a new environment
  or a CI runner without the last push's `orm_state` no longer gets `CREATE TABLE` for tables that exist. Tables missing
  in the database are created with their keys, FKs and indexes; in existing tables, missing columns are added
  (`ADD COLUMN`, L27), columns with another type, length or nullability are altered, and a property mapping with
  `previousMapping: <old column>` renames the column (`ALTER TABLE … RENAME COLUMN`, L20; SqlServer `sp_rename`).
  Nothing that exists only in the database is dropped (`stage.fetch()` reports it). `orm_state` is still written by
  `push` as a record.
- d16b60a: `stage.push().sentencesBySource()`: the DDL grouped per source (one script per database). cli: `lambdaorm push -o <dir>`
  writes one script per source that changes, `<stage>.<source>.sql` (deterministic names, to rename into a versioned
  migration); `-o` without a folder prints the DDL grouped by source — L19.
- e961817: `update().include(p => p.children)` on a composite relation saves the aggregate: the children sent are inserted or
  updated (upsert by primary key, with the parent's key), and the parent's children that were not sent are deleted.
  Children absent from the data are not touched. It used to update only the existing children that were sent — L17.
  Supported where upsert is (PostgreSQL, MySQL, MariaDB); SqlServer, Oracle and SQLjs report it as not supported yet
  (MongoDB keeps composite children embedded). An explicit `include(p => p.children.update(…))` keeps updating only.
- 8b8f470: Stage commands:

  - push/DDL: a stage's last source without condition is a catch-all, as in DML: it gets only the entities no other
    source took (it used to receive every entity) — L25.
  - fetch/pull on PostgreSQL work with reserved words as column names (`order`): the metadata query quoted the column
    twice — L6, L21.
  - `stage.fetch()` reports the drift: per mapping, the entities that differ from the model (present in one side only,
    different columns, types, lengths, required, primary key), each with its `differences`; no entities when in step.
    `stage.read()` returns the databases' mappings as `fetch` did (pull uses it) — L22.
  - cli: `lambdaorm fetch` exits with code 1 when there are differences (for CI). `fetch`, `pull`, `schema`,
    `introspect` and `incorporate` load the `--envfile` they declared (it was ignored).

- 907074b: Transactions:

  - `orm.transaction` now waits for the transaction: it resolves after the commit and rejects with the callback's error
    after the rollback (the error used to escape as an uncaught exception and the promise resolved `undefined`) — L26.
    If the rollback itself fails, the callback's error is still the one reported.
  - Everything executed inside `orm.transaction` joins it, also when it doesn't go through `tr`: `orm.execute`,
    repositories, the `orm.execute` function of an expression. It runs on the transaction's connections (one per
    source), so a rollback undoes it — L31. A nested `orm.transaction` joins the outer one, a query with `include` no
    longer opens a second transaction, and an execution on another stage inside a transaction fails with a clear error.
    Each `Orm` instance keeps its own transaction context.

- 7c8edd7: Types and values:

  - New property type `json` (L1): objects and lists are written as JSON and come back as objects and lists. Column
    type: PostgreSQL `JSONB`, MySQL/MariaDB `JSON`, SqlServer `NVARCHAR(MAX)`, Oracle `CLOB`, others `TEXT`. A list is
    no longer sent as a Postgres array literal.
  - The mapping's `dbType` reaches the DDL when a table or column is created or altered (it was used in one place only)
    — e.g. `dbType: timestamptz(3)` (L1, L2).
  - PostgreSQL writes `dateTime` with milliseconds and the offset (`yyyy-MM-dd HH:mm:ss.SSSZZ`): milliseconds are kept and
    a `timestamptz` column stores the exact instant; `timestamp` columns keep storing the local time (L2).
  - `''`, `0` and `false` parameters are values: only `undefined` becomes NULL (an empty string used to be written as
    NULL, and so were `0` and `false`) — L3. (The `""` literal needs 3xpr 5.1.1.)
  - A string property without `length` is no longer given length 80 in the model: PostgreSQL creates `TEXT`, the other
    dialects keep `VARCHAR(80)` — L24. On PostgreSQL, the next push of an existing model widens those columns to TEXT.

- de140f3: `update` answers the number of affected rows (as `delete` does, and as the repositories' `update(): Promise<number>`
  always declared); it answered `{ data: <parameters> }`. Lets callers detect "not found" (0) and optimistic-lock
  conflicts (`filter(p => p.id == id && p.version == version)` → 0) — L4. SQLjs `update`/`delete` now return the
  modified rows too.
- 6319468: `Entity.upsert()`: insert, or update the row with the same primary key, in one sentence — PostgreSQL
  `INSERT … ON CONFLICT (pk) DO UPDATE SET c = EXCLUDED.c`, MySQL/MariaDB `ON DUPLICATE KEY UPDATE c = VALUES(c)`
  (other dialects: a clear "not supported" error). Written like an insert (`upsert()`, `upsert(entity)`,
  `upsert({ … })`); answers the data like `insert` — L18. It used to fail with `function: upsert not found`.

#### Patch Changes

- 2ee8930: Upgrade the data7expressions dependencies to their latest major: `3xpr` from 1.x to `^5.1.1`, `h3lp` and `typ3s` to
  `^5.0.0` (and `json-light` to `^5.0.0` in the CLI). No API changes were needed. Behaviour inherited from 3xpr:

  - `<=` now has the same precedence as the other comparison operators (`a <= b == true` used to evaluate as
    `a <= (b == true)`).
  - 3xpr 5.1.0 evaluates async expressions statement by statement (listeners, `orm.execute` inside expressions), never
    runs an async function while building an expression, and adds `throw`, `try`/`catch`, `return`, `break` and
    `continue`; 3xpr 5.1.1 parses the empty string literal `""` (it used to swallow the rest of the expression).

- ee1e7ac: Packaging:

  - The published `exports` pointed to `./build/lib/index.js`, a path the package doesn't have: `require('@lambdaorm/lib')`
    (and base, client) failed for everyone installing from npm. dist now rewrites `exports` (and `bin`) like `main` — L7.
  - cli: declares `bin: lambdaorm`, so `npm i -g @lambdaorm/cli` installs the `lambdaorm` command — L29.
  - Every package's dist is smoke-tested before it can be released: required by its name (so `exports` applies) and,
    for the CLI, `lambdaorm --help`.

- b1dcd8b: - `orm.executeScript(script, data, options, { timeout })`: when the timeout passes the script's transaction rolls back
  and the promise rejects.
  - A finished transaction (committed or rolled back) refuses any later execution, so work that outlives it (a script
    that timed out, a kept `tr`) never reaches the database.
  - `ExecutionError` keeps the database's error code (`error.code`, e.g. Postgres `23505`); it used to be lost.
- Updated dependencies [2ee8930]
- Updated dependencies [3f3e1cc]
- Updated dependencies [ee1e7ac]
- Updated dependencies [c2be59f]
- Updated dependencies [7c8edd7]
  - @lambdaorm/base@3.2.0

### 3.1.0

#### Minor Changes

- 14d7c93: ci test

#### Patch Changes

- Updated dependencies [14d7c93]
  - @lambdaorm/base@3.1.0

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### [3.0.30](https://github.com/lambda-orm/core/compare/lib-v3.0.29...lib-v3.0.30) (2026-03-11)

### [3.0.29](https://github.com/lambda-orm/core/compare/lib-v3.0.28...lib-v3.0.29) (2026-03-11)

### 3.0.28 (2026-03-11)

**Bug Fixes:**

- dependences ([bfb86ad](https://github.com/lambda-orm/core/commit/bfb86adb0c9702bab3d4fee05082e577e6463977))
- solve lint fix ([3c97c7e](https://github.com/lambda-orm/core/commit/3c97c7ec411955c3203cd87a328234f87952115c))

### [3.0.27](https://github.com/lambda-orm/core/compare/v3.0.26...v3.0.27) (2026-03-11)

### [3.0.26](https://github.com/lambda-orm/core/compare/v3.0.25...v3.0.26) (2026-03-11)

### [3.0.24](https://github.com/lambda-orm/core/compare/v3.0.25...v3.0.24) (2026-03-11)

### [2.3.15](https://github.com/lambda-orm/lambdaorm/compare/v2.3.14...v2.3.15) (2025-06-02)

### [2.3.14](https://github.com/lambda-orm/lambdaorm/compare/v2.3.13...v2.3.14) (2025-06-02)

### [2.3.13](https://github.com/lambda-orm/lambdaorm/compare/v2.3.12...v2.3.13) (2025-06-02)

### [2.3.12](https://github.com/lambda-orm/lambdaorm/compare/v2.3.11...v2.3.12) (2025-06-02)

### [2.3.11](https://github.com/lambda-orm/lambdaorm/compare/v2.3.10...v2.3.11) (2025-06-02)

### [2.3.10](https://github.com/lambda-orm/lambdaorm/compare/v2.3.9...v2.3.10) (2025-06-02)

### [2.3.9](https://github.com/lambda-orm/lambdaorm/compare/v2.3.8...v2.3.9) (2025-05-31)

### [2.3.8](https://github.com/lambda-orm/lambdaorm/compare/v2.3.7...v2.3.8) (2025-05-31)

### [2.3.7](https://github.com/lambda-orm/lambdaorm/compare/v2.3.6...v2.3.7) (2025-05-31)

### [2.3.6](https://github.com/lambda-orm/lambdaorm/compare/v2.3.5...v2.3.6) (2025-05-31)

### [2.3.5](https://github.com/lambda-orm/lambdaorm/compare/v2.3.4...v2.3.5) (2025-05-30)

### [2.3.4](https://github.com/lambda-orm/lambdaorm/compare/v2.3.3...v2.3.4) (2025-05-30)

### [2.3.3](https://github.com/lambda-orm/lambdaorm/compare/v2.3.2...v2.3.3) (2025-05-30)

### [2.3.2](https://github.com/lambda-orm/lambdaorm/compare/v2.3.1...v2.3.2) (2024-06-10)

### [2.3.1](https://github.com/lambda-orm/lambdaorm/compare/v2.3.0...v2.3.1) (2024-06-01)

### [2.3.0](https://github.com/lambda-orm/lambdaorm/compare/v2.2.9...v2.3.0) (2024-06-01)

**Features:**

- change format state file as flyway ([ab10fb3](https://github.com/lambda-orm/lambdaorm/commit/ab10fb384c2d6085dd4fd7c03b28ba24f70cde83)), closes [#2](https://github.com/lambda-orm/lambdaorm/issues/2)

### [2.2.9](https://github.com/lambda-orm/lambdaorm/compare/v2.2.8...v2.2.9) (2024-05-18)

### [2.2.8](https://github.com/lambda-orm/lambdaorm/compare/v2.2.7...v2.2.8) (2024-05-13)

**Bug Fixes:**

- bugfix in dates lab ([1ee61a4](https://github.com/lambda-orm/lambdaorm/commit/1ee61a49337aee336b72a3ede70316cdada260eb)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.2.7](https://github.com/lambda-orm/lambdaorm/compare/v2.2.6...v2.2.7) (2024-05-13)

### [2.2.6](https://github.com/lambda-orm/lambdaorm/compare/v2.2.5...v2.2.6) (2024-05-13)

**Bug Fixes:**

- bugfix in dates lab ([f8c82a2](https://github.com/lambda-orm/lambdaorm/commit/f8c82a2cc7a2807ec58a8f880e271d3fde41079e)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.2.5](https://github.com/lambda-orm/lambdaorm/compare/v2.2.4...v2.2.5) (2024-05-13)

### [2.2.4](https://github.com/lambda-orm/lambdaorm/compare/v2.2.3...v2.2.4) (2024-05-12)

### [2.2.3](https://github.com/lambda-orm/lambdaorm/compare/v2.2.2...v2.2.3) (2024-05-12)

### [2.2.2](https://github.com/lambda-orm/lambdaorm/compare/v2.2.1...v2.2.2) (2024-05-11)

**Bug Fixes:**

- comment dates lab ([d3091fc](https://github.com/lambda-orm/lambdaorm/commit/d3091fcee159ea28f1f31cae156d6b1e1cec840e)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.2.1](https://github.com/lambda-orm/lambdaorm/compare/v2.2.0...v2.2.1) (2024-05-11)

### [2.2.0](https://github.com/lambda-orm/lambdaorm/compare/v2.1.0...v2.2.0) (2024-05-09)

**Features:**

- stage actions return ExecuteResult[] ([e088a13](https://github.com/lambda-orm/lambdaorm/commit/e088a13668d4c76ed97a2e183e8be7b4067f2f34)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.1.0](https://github.com/lambda-orm/lambdaorm/compare/v2.0.7...v2.1.0) (2024-05-09)

**Features:**

- add descripion in ExecuteResult ([2cf6131](https://github.com/lambda-orm/lambdaorm/commit/2cf61312276d569f6a73ea73b37f46a3cafdcc80)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.0.7](https://github.com/lambda-orm/lambdaorm/compare/v2.0.6...v2.0.7) (2024-05-08)

**Bug Fixes:**

- bugfix with drop entity in mongo and refactorize workspace ([e670f29](https://github.com/lambda-orm/lambdaorm/commit/e670f29deee53901d3cd9b9d9a3c1955d023eb4b)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.0.6](https://github.com/lambda-orm/lambdaorm/compare/v2.0.5...v2.0.6) (2024-05-08)

**Bug Fixes:**

- bugfix listeners args ([ae41e9f](https://github.com/lambda-orm/lambdaorm/commit/ae41e9f29a20e534dbb23bd57233d0aca1040204)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.0.5](https://github.com/lambda-orm/lambdaorm/compare/v2.0.4...v2.0.5) (2024-05-08)

**Bug Fixes:**

- bugfix on build ddl, omited alter table ([8a01b53](https://github.com/lambda-orm/lambdaorm/commit/8a01b53f47623b9bd9ec972811e7799ca3c023c6)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.0.4](https://github.com/lambda-orm/lambdaorm/compare/v2.0.3...v2.0.4) (2024-05-08)

### [2.0.3](https://github.com/lambda-orm/lambdaorm/compare/v2.0.2...v2.0.3) (2024-05-07)

### [2.0.2](https://github.com/lambda-orm/lambdaorm/compare/v2.0.1...v2.0.2) (2024-05-07)

### [2.0.1](https://github.com/lambda-orm/lambdaorm/compare/v1.13.9...v2.0.1) (2024-05-07)

### [1.13.9](https://github.com/lambda-orm/lambdaorm/compare/v1.13.8...v1.13.9) (2024-05-06)

### [1.13.8](https://github.com/lambda-orm/lambdaorm/compare/v1.13.7...v1.13.8) (2024-05-06)

### [1.13.7](https://github.com/lambda-orm/lambdaorm/compare/v1.13.6...v1.13.7) (2024-05-06)

### [1.13.6](https://github.com/lambda-orm/lambdaorm/compare/v1.13.5...v1.13.6) (2024-05-06)

### [1.13.5](https://github.com/lambda-orm/lambdaorm/compare/v1.13.4...v1.13.5) (2024-05-05)

### [1.13.4](https://github.com/lambda-orm/lambdaorm/compare/v1.13.3...v1.13.4) (2024-05-05)

### [1.13.3](https://github.com/lambda-orm/lambdaorm/compare/v1.13.2...v1.13.3) (2024-05-05)

### [1.13.2](https://github.com/lambda-orm/lambdaorm/compare/v1.13.1...v1.13.2) (2024-05-04)

### [1.13.1](https://github.com/lambda-orm/lambdaorm/compare/v1.13.0...v1.13.1) (2024-05-04)

### [1.13.0](https://github.com/lambda-orm/lambdaorm/compare/v1.12.2...v1.13.0) (2024-05-02)

**Features:**

- add introspect in stage facade ([d7a65b1](https://github.com/lambda-orm/lambdaorm/commit/d7a65b14ba051bd82543c932810f2aec6bef3373)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.12.2](https://github.com/lambda-orm/lambdaorm/compare/v1.12.1...v1.12.2) (2024-05-02)

**Bug Fixes:**

- bugfix in bulkinsert mysql ([a325a8b](https://github.com/lambda-orm/lambdaorm/commit/a325a8bfd247476a2a5a3858f703e67cd5d370c3)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.12.1](https://github.com/lambda-orm/lambdaorm/compare/v1.12.0...v1.12.1) (2024-05-01)

**Bug Fixes:**

- modify orm constructor ([c8a0e53](https://github.com/lambda-orm/lambdaorm/commit/c8a0e534c9d6eda9a8e27bfb1f14f4ac43be5ecf)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- modify ORM constructor ([06a11ea](https://github.com/lambda-orm/lambdaorm/commit/06a11ea492c5f77db7b0a99e394db73837656794)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.12.0](https://github.com/lambda-orm/lambdaorm/compare/v1.11.3...v1.12.0) (2024-05-01)

**Features:**

- add dbTypes LONG and TEXT ([8022ee3](https://github.com/lambda-orm/lambdaorm/commit/8022ee3bce9daa6285e0a90cb60d21de8b6aa8b6)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.11.3](https://github.com/lambda-orm/lambdaorm/compare/v1.11.2...v1.11.3) (2024-04-30)

**Bug Fixes:**

- bugfix initialize ([a0d8ab2](https://github.com/lambda-orm/lambdaorm/commit/a0d8ab272b532eb88386058135e414ac521ad4dd)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.11.2](https://github.com/lambda-orm/lambdaorm/compare/v1.11.1...v1.11.2) (2024-04-29)

### [1.11.1](https://github.com/lambda-orm/lambdaorm/compare/v1.11.0...v1.11.1) (2024-04-29)

### [1.11.0](https://github.com/lambda-orm/lambdaorm/compare/v1.10.7...v1.11.0) (2024-04-29)

**Features:**

- add mongodb fetch ([67078a5](https://github.com/lambda-orm/lambdaorm/commit/67078a5e714f5a8c3d9963fa6101897a518eaa1a)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

**Bug Fixes:**

- bugfix fetch ([41da0f8](https://github.com/lambda-orm/lambdaorm/commit/41da0f89a1058111cefd572d5f6d903eabd70833)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.10.7](https://github.com/lambda-orm/lambdaorm/compare/v1.10.6...v1.10.7) (2024-04-27)

**Bug Fixes:**

- advance in bugfix mongodb queries ([0218050](https://github.com/lambda-orm/lambdaorm/commit/02180500eafeb13491b72d22d5779c231c2be4ad)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **mongo:** solve literal in project clause ([dd4fc39](https://github.com/lambda-orm/lambdaorm/commit/dd4fc39f9d2c26132db7708bf48314831a5a6ba5)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- solve literal in project on mongodb lamguage ([3e979b3](https://github.com/lambda-orm/lambdaorm/commit/3e979b310a75f5b64a04da70990e0e1fd6feb453)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.10.6](https://github.com/lambda-orm/lambdaorm/compare/v1.10.5...v1.10.6) (2024-04-23)

**Bug Fixes:**

- **mongo:** solve any value of parameter ([eea0ea6](https://github.com/lambda-orm/lambdaorm/commit/eea0ea6aa81c217ba44fd7ff66a56721998cb5fa)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.10.5](https://github.com/lambda-orm/lambdaorm/compare/v1.10.4...v1.10.5) (2024-04-22)

**Bug Fixes:**

- **test:** bugfix in generate test ([38a3b3f](https://github.com/lambda-orm/lambdaorm/commit/38a3b3fd8601d2b144e87924095663d3e9c0d4e4)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **test:** set toEqual in metadata test ([3a79940](https://github.com/lambda-orm/lambdaorm/commit/3a79940e5d210908a3ae425c5f0e458704e6a47a)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.10.4](https://github.com/lambda-orm/lambdaorm/compare/v1.10.3...v1.10.4) (2024-04-18)

### [1.10.3](https://github.com/lambda-orm/lambdaorm/compare/v1.10.2...v1.10.3) (2024-04-17)

### [1.10.2](https://github.com/lambda-orm/lambdaorm/compare/v1.10.1...v1.10.2) (2024-04-17)

### [1.10.1](https://github.com/lambda-orm/lambdaorm/compare/v1.10.0...v1.10.1) (2024-04-15)

### [1.10.0](https://github.com/lambda-orm/lambdaorm/compare/v1.9.1...v1.10.0) (2024-04-14)

**Features:**

- change on OrmH3lp ([6a9e7c6](https://github.com/lambda-orm/lambdaorm/commit/6a9e7c63aa1833b63c113d350d6e0a15d73f40ad)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.9.1](https://github.com/lambda-orm/lambdaorm/compare/v1.9.0...v1.9.1) (2024-04-14)

### [1.9.0](https://github.com/lambda-orm/lambdaorm/compare/v1.8.0...v1.9.0) (2024-04-10)

**Features:**

- **language:** begin working in upsert, insertConditonal and bulkMerge ([2a89d7c](https://github.com/lambda-orm/lambdaorm/commit/2a89d7cd7cbe7413c229e534c91a03daaa0ba527)), closes [#167](https://github.com/lambda-orm/lambdaorm/issues/167)
- **language:** begin working in upsert, insertConditonal and bulkMerge ([694c8c0](https://github.com/lambda-orm/lambdaorm/commit/694c8c0ec7ddb517e455515cd4aca68e7a064512)), closes [#167](https://github.com/lambda-orm/lambdaorm/issues/167)
- **language:** working in no case sensitive ([ee7c62c](https://github.com/lambda-orm/lambdaorm/commit/ee7c62cdfcd88210bd1a1a025fe46b099c5c2c4e)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **log:** add logger ([0f8ae68](https://github.com/lambda-orm/lambdaorm/commit/0f8ae6806463b72012b18925feb072efd3f01065)), closes [#164](https://github.com/lambda-orm/lambdaorm/issues/164)
- rename Helper for OrmH3lp ([f39561e](https://github.com/lambda-orm/lambdaorm/commit/f39561e57ff4620f6d277265dfde16890475ab2c)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **schema:** adjust in ddl scripts ([e4a4f67](https://github.com/lambda-orm/lambdaorm/commit/e4a4f67d24534d3202feee051012ca2877dc9092)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **schema:** complete match multiples lab ([f514f0d](https://github.com/lambda-orm/lambdaorm/commit/f514f0df8c2e1f49a8f96856501d73de452138b3)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **sentences:** add upsert, bulkMerge and bulkDelete clausules ([14bde00](https://github.com/lambda-orm/lambdaorm/commit/14bde00a9c10285d2b7e776ce9bdc854b9f91fe2)), closes [#167](https://github.com/lambda-orm/lambdaorm/issues/167)
- **sql:** adjust ddl info ([2ae8121](https://github.com/lambda-orm/lambdaorm/commit/2ae812111fd60e8ec5e27049304674a22615976f)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.8.0](https://github.com/lambda-orm/lambdaorm/compare/v1.7.0...v1.8.0) (2024-04-07)

**Features:**

- **queries:** add metadata queries ([eb20164](https://github.com/lambda-orm/lambdaorm/commit/eb20164236736cab502eb891374d75a206771545)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

**Bug Fixes:**

- **schema:** bugfix match schema ([cce4c9e](https://github.com/lambda-orm/lambdaorm/commit/cce4c9e7f3796f5278e27e266a8355b6ae832cf4)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.7.0](https://github.com/lambda-orm/lambdaorm/compare/v1.6.0...v1.7.0) (2024-04-04)

**Features:**

- **schema:** test match with postgres ([b927db0](https://github.com/lambda-orm/lambdaorm/commit/b927db0b8eaab1facac2bf38e88d06454725b270)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **schema:** test schema match ([2f1a445](https://github.com/lambda-orm/lambdaorm/commit/2f1a445cdbfa755384e48eeddc144bd11e861705)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **schema:** test schema match ([106c0f7](https://github.com/lambda-orm/lambdaorm/commit/106c0f7c9beb80491d0722c921aa47dc5d7af594)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **schema:** test schema match ([001ed30](https://github.com/lambda-orm/lambdaorm/commit/001ed30969012a5fa5137aa88a777fc2b2ad40b5)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **stage:** add match usecase ([1b45586](https://github.com/lambda-orm/lambdaorm/commit/1b45586c18df94f453b9a2a0a63d722a31023ab6)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.6.0](https://github.com/lambda-orm/lambdaorm/compare/v1.5.0...v1.6.0) (2024-03-31)

**Features:**

- add schema update from data ([d92bf3e](https://github.com/lambda-orm/lambdaorm/commit/d92bf3e1c5c30734c21ace5454e2b7dcaa22bd9a)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.5.0](https://github.com/lambda-orm/lambdaorm/compare/v1.4.0...v1.5.0) (2024-03-25)

**Features:**

- **ddl-builder:** update h3lp dependence and adjusts for delta ([18796ae](https://github.com/lambda-orm/lambdaorm/commit/18796aeb817f393bed170345ae221044e0169435)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **schema:** complete sync from data ([de3ec08](https://github.com/lambda-orm/lambdaorm/commit/de3ec08694525cbf8c8f6cb23495bd31af506536)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

**Bug Fixes:**

- **sync:** bugfix in sync ([4700706](https://github.com/lambda-orm/lambdaorm/commit/4700706c05a60951bf8bf1d1db14ece581dde3ab)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
- **sync:** bugfix sync from data ([ce4c795](https://github.com/lambda-orm/lambdaorm/commit/ce4c7956a7574dd98a7eebeedca16b0c4c25cd26)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.4.0](https://github.com/lambda-orm/lambdaorm/compare/v1.3.2...v1.4.0) (2024-03-20)

**Features:**

- **sentence:** remove sentence service ([4320540](https://github.com/lambda-orm/lambdaorm/commit/432054010c945f1c91317649de7a46a50a72070c)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.3.2](https://github.com/lambda-orm/lambdaorm/compare/v1.3.1...v1.3.2) (2024-01-01)

### [1.3.1](https://github.com/lambda-orm/lambdaorm/compare/v1.3.0...v1.3.1) (2023-12-28)

### [1.3.0](https://github.com/lambda-orm/lambdaorm/compare/v1.2.0...v1.3.0) (2023-12-27)

**Features:**

- move repository to organization ([842eebf](https://github.com/lambda-orm/lambdaorm/commit/842eebf593d406f1aef572519a662195a7b973e3)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [1.1.5](https://github.com/lambda-orm/lambdaorm/compare/v1.1.4...v1.1.5) (2023-12-27)

### [1.1.4](https://github.com/lambda-orm/lambdaorm/compare/v1.1.3...v1.1.4) (2023-12-27)

### [1.1.3](https://github.com/lambda-orm/lambdaorm/compare/v1.1.2...v1.1.3) (2023-12-26)

=======

### [1.2.0](https://github.com/lambda-orm/lambdaorm/compare/v1.1.5...v1.2.0) (2023-12-27)

**Features:**

- move repository to org ([73ae43d](https://github.com/lambda-orm/lambdaorm/commit/73ae43da1fd6f3cf50e8163c929fe0e027f6bb28)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [1.1.5](https://github.com/lambda-orm/lambdaorm/compare/v1.1.4...v1.1.5) (2023-12-27)

### [1.1.4](https://github.com/lambda-orm/lambdaorm/compare/v1.1.3...v1.1.4) (2023-12-27)

### [1.1.3](https://github.com/lambda-orm/lambdaorm/compare/v1.1.2...v1.1.3) (2023-12-26)

> > > > > > > release/1.2.0

### [1.1.2](https://github.com/lambda-orm/lambdaorm/compare/v1.1.1...v1.1.2) (2023-12-26)

**Bug Fixes:**

- solve undefined schema.infrastructure.paths properties ([8667a6d](https://github.com/lambda-orm/lambdaorm/commit/8667a6d5ef0b22ce08c904332c8b380d7de71bc5)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [1.1.1](https://github.com/lambda-orm/lambdaorm/compare/v1.1.0...v1.1.1) (2023-12-26)

### [1.1.0](https://github.com/lambda-orm/lambdaorm/compare/v1.0.2...v1.1.0) (2023-12-23)

**Features:**

- remove workspace for schemaFacade and update lambdaorm-base ([7147e97](https://github.com/lambda-orm/lambdaorm/commit/7147e97df60d1a570b182a6c12ca0d4646dbe3c6)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [1.0.2](https://github.com/lambda-orm/lambdaorm/compare/v1.0.1...v1.0.2) (2023-12-23)

### [1.0.1](https://github.com/lambda-orm/lambdaorm/compare/v0.9.11...v1.0.1) (2023-12-23)

### [0.9.11](https://github.com/lambda-orm/lambdaorm/compare/v0.9.10...v0.9.11) (2023-12-22)

### [0.9.10](https://github.com/lambda-orm/lambdaorm/compare/v0.9.9...v0.9.10) (2023-12-22)

### [0.9.9](https://github.com/lambda-orm/lambdaorm/compare/v0.9.8...v0.9.9) (2023-12-22)

### [0.9.8](https://github.com/lambda-orm/lambdaorm/compare/v0.9.7...v0.9.8) (2023-12-22)

**Features:**

- update lambdaorm-base and remove QueryOptions for lambdaorm ([27a00d3](https://github.com/lambda-orm/lambdaorm/commit/27a00d30f842f63f5106dd70fae641798133bd48)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [0.9.7](https://github.com/lambda-orm/lambdaorm/compare/v0.9.6...v0.9.7) (2023-12-22)

### [0.9.6](https://github.com/lambda-orm/lambdaorm/compare/v0.9.5...v0.9.6) (2023-12-21)

### [0.9.5](https://github.com/lambda-orm/lambdaorm/compare/v0.9.4...v0.9.5) (2023-12-21)

### [0.9.4](https://github.com/lambda-orm/lambdaorm/compare/v0.9.3...v0.9.4) (2023-12-19)

### [0.9.3](https://github.com/lambda-orm/lambdaorm/compare/v0.9.2...v0.9.3) (2023-12-19)

### [0.9.2](https://github.com/lambda-orm/lambdaorm/compare/v0.9.1...v0.9.2) (2023-12-19)

### [0.9.1](https://github.com/lambda-orm/lambdaorm/compare/v0.8.100...v0.9.1) (2023-12-19)

### [0.8.100](https://github.com/lambda-orm/lambdaorm/compare/v0.8.99...v0.8.100) (2023-12-19)

### [0.8.99](https://github.com/lambda-orm/lambdaorm/compare/v0.8.98...v0.8.99) (2023-12-19)

### [0.8.98](https://github.com/lambda-orm/lambdaorm/compare/v0.8.97...v0.8.98) (2023-12-16)

**Features:**

- solve async expressions ([6310c38](https://github.com/lambda-orm/lambdaorm/commit/6310c38e7cb24458c4cf6000993ce5a7ce8701a3)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.97](https://github.com/lambda-orm/lambdaorm/compare/v0.8.96...v0.8.97) (2023-12-16)

**Bug Fixes:**

- **library:** solve orm.execute async method ([3a7cdff](https://github.com/lambda-orm/lambdaorm/commit/3a7cdffca7ae94d5e92afbcc17b2c19eca6d90a6)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.96](https://github.com/lambda-orm/lambdaorm/compare/v0.8.95...v0.8.96) (2023-12-02)

**Features:**

- **wiki:** complete definition and examples of schema ([ade761b](https://github.com/lambda-orm/lambdaorm/commit/ade761b96b9c91b0941346cb2450d4d570804d98)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.95](https://github.com/lambda-orm/lambdaorm/compare/v0.8.94...v0.8.95) (2023-12-02)

**Features:**

- **listener:** rename action property for on ([5d57f9a](https://github.com/lambda-orm/lambdaorm/commit/5d57f9ad7e93a9ead9da4ed152194512e49a81f4)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
- **wiki:** add schema examples ([9d75e95](https://github.com/lambda-orm/lambdaorm/commit/9d75e951249eb92cc4017b5efb170d920f2e57de)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.94](https://github.com/lambda-orm/lambdaorm/compare/v0.8.93...v0.8.94) (2023-12-01)

### [0.8.93](https://github.com/lambda-orm/lambdaorm/compare/v0.8.92...v0.8.93) (2023-12-01)

### [0.8.92](https://github.com/lambda-orm/lambdaorm/compare/v0.8.91...v0.8.92) (2023-12-01)

### [0.8.91](https://github.com/lambda-orm/lambdaorm/compare/v0.8.90...v0.8.91) (2023-12-01)

### [0.8.90](https://github.com/lambda-orm/lambdaorm/compare/v0.8.89...v0.8.90) (2023-12-01)

**Features:**

- **expressions:** add orm library ([1410aa2](https://github.com/lambda-orm/lambdaorm/commit/1410aa2ddca05ff68def1e3f861650734d2c8cdb)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

**Bug Fixes:**

- working cqrs ([4fd91e7](https://github.com/lambda-orm/lambdaorm/commit/4fd91e7ec8af46479385899b011552896e9564c1)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
- working in bugfix listeners ([29f5423](https://github.com/lambda-orm/lambdaorm/commit/29f5423a2bf9769e9f06bb7c30e24a94afaca6e3)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.89](https://github.com/lambda-orm/lambdaorm/compare/v0.8.88...v0.8.89) (2023-11-30)

**Bug Fixes:**

- **schema:** bugfix on load source without connection ([889020d](https://github.com/lambda-orm/lambdaorm/commit/889020d7dbd2834450411b5caf7540175b996e8c)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.88](https://github.com/lambda-orm/lambdaorm/compare/v0.8.87...v0.8.88) (2023-11-30)

**Features:**

- add ormLibrary with method execute ([b409f8e](https://github.com/lambda-orm/lambdaorm/commit/b409f8e34ab095313e1231acd77a4d9b034c5af3)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.87](https://github.com/lambda-orm/lambdaorm/compare/v0.8.86...v0.8.87) (2023-11-30)

**Features:**

- update readme and refactoring wiki ([46f4537](https://github.com/lambda-orm/lambdaorm/commit/46f453736382c51bdbdcfa0efbd45d2d1285faf0)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.86](https://github.com/lambda-orm/lambdaorm/compare/v0.8.85...v0.8.86) (2023-11-30)

**Features:**

- update readme and refactoring wiki ([35522f7](https://github.com/lambda-orm/lambdaorm/commit/35522f756b6074d7de084d0ba9704795d6a86702)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.85](https://github.com/lambda-orm/lambdaorm/compare/v0.8.84...v0.8.85) (2023-11-28)

### [0.8.84](https://github.com/lambda-orm/lambdaorm/compare/v0.8.83...v0.8.84) (2023-11-28)

### [0.8.83](https://github.com/lambda-orm/lambdaorm/compare/v0.8.82...v0.8.83) (2023-11-28)

**Features:**

- **query:** solve children of composite ([058b6e8](https://github.com/lambda-orm/lambdaorm/commit/058b6e80f24d823524ee11b39acce6b0a9997e8f)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
- **query:** solve compose include with children ([0a0af85](https://github.com/lambda-orm/lambdaorm/commit/0a0af856edade4e368efb1272cebbb7ac8ede803)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
- **sentence:** rename getInfo for plan ([6fce97d](https://github.com/lambda-orm/lambdaorm/commit/6fce97d515d719a7bce00f4aa594fc2be6e20b75)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
- **stage:** rename stage.clean for stage.drop ([e55ef63](https://github.com/lambda-orm/lambdaorm/commit/e55ef63c372b9378b0a881738e5560c707a118f3)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.82](https://github.com/lambda-orm/lambdaorm/compare/v0.8.81...v0.8.82) (2023-11-26)

### [0.8.81](https://github.com/lambda-orm/lambdaorm/compare/v0.8.80...v0.8.81) (2023-11-26)

**Bug Fixes:**

- **language:** solve second parameter on startsWith and like functions ([d07a0a4](https://github.com/lambda-orm/lambdaorm/commit/d07a0a4f05e27f58b6172cbfebdfbc559e4a3874)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.80](https://github.com/lambda-orm/lambdaorm/compare/v0.8.79...v0.8.80) (2023-11-26)

### [0.8.79](https://github.com/lambda-orm/lambdaorm/compare/v0.8.78...v0.8.79) (2023-11-26)

**Features:**

- **language:** add like, startsWith and includes function ([55f1abc](https://github.com/lambda-orm/lambdaorm/commit/55f1abcce634a0f0d7e035f52eac2f2aa9fc25e1)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

**Bug Fixes:**

- solve bug with includes in mongo ([2894c4f](https://github.com/lambda-orm/lambdaorm/commit/2894c4f31fcaf674ec212327251e977b7b3db44d)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
- **test:** add syntax.d.ts for dev code ([594d8bb](https://github.com/lambda-orm/lambdaorm/commit/594d8bb2ca5cc2480ccbf221afaa6f90298e9a4c)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
- **test:** regenerate unit-test ([65e6d80](https://github.com/lambda-orm/lambdaorm/commit/65e6d804b2a9c2151dd8ce314b02c885219af09f)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.78](https://github.com/lambda-orm/lambdaorm/compare/v0.8.77...v0.8.78) (2023-11-24)

**Bug Fixes:**

- solve bug with oracle dbTypes and bug in sequence in mongodb ([afffa10](https://github.com/lambda-orm/lambdaorm/commit/afffa105ffb05c52f485681bed1b5757c0a15ab9)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.77](https://github.com/lambda-orm/lambdaorm/compare/v0.8.76...v0.8.77) (2023-11-21)

**Features:**

- **schema:** set infrastructure and application properties in schema as nullables ([0c231c6](https://github.com/lambda-orm/lambdaorm/commit/0c231c6f59c983af49da9b438d3ea105a83854ff)), closes [#202](https://github.com/lambda-orm/lambdaorm/issues/202)

### [0.8.76](https://github.com/lambda-orm/lambdaorm/compare/v0.8.75...v0.8.76) (2023-11-21)

### [0.8.75](https://github.com/lambda-orm/lambdaorm/compare/v0.8.74...v0.8.75) (2023-11-21)

### [0.8.74](https://github.com/lambda-orm/lambdaorm/compare/v0.8.73...v0.8.74) (2023-11-21)

**Features:**

- **schema:** add version to schema ([283a24b](https://github.com/lambda-orm/lambdaorm/commit/283a24b98e9f896ee48328d63bf6f234d7564c75)), closes [#202](https://github.com/lambda-orm/lambdaorm/issues/202)

### [0.8.73](https://github.com/lambda-orm/lambdaorm/compare/v0.8.72...v0.8.73) (2023-11-17)

**Features:**

- on execute and getInfo , parse data and options if is serialized ([d21f27f](https://github.com/lambda-orm/lambdaorm/commit/d21f27febe8c83792e979c91d1e1ccfaa5486e6f)), closes [#198](https://github.com/lambda-orm/lambdaorm/issues/198)

### [0.8.72](https://github.com/lambda-orm/lambdaorm/compare/v0.8.71...v0.8.72) (2023-11-15)

### [0.8.71](https://github.com/lambda-orm/lambdaorm/compare/v0.8.70...v0.8.71) (2023-11-15)

### [0.8.70](https://github.com/lambda-orm/lambdaorm/compare/v0.8.69...v0.8.70) (2023-11-15)

### [0.8.69](https://github.com/lambda-orm/lambdaorm/compare/v0.8.68...v0.8.69) (2023-11-15)

### [0.8.68](https://github.com/lambda-orm/lambdaorm/compare/v0.8.67...v0.8.68) (2023-11-15)

### [0.8.67](https://github.com/lambda-orm/lambdaorm/compare/v0.8.63...v0.8.67) (2023-11-15)

### [0.8.66](https://github.com/lambda-orm/lambdaorm/compare/v0.8.65...v0.8.66) (2023-11-15)

### [0.8.65](https://github.com/lambda-orm/lambdaorm/compare/v0.8.64...v0.8.65) (2023-11-15)

### [0.8.64](https://github.com/lambda-orm/lambdaorm/compare/v0.8.63...v0.8.64) (2023-11-15)

### [0.8.63](https://github.com/lambda-orm/lambdaorm/compare/v0.8.62...v0.8.63) (2023-11-15)

**Features:**

- **syntax:** move sintaxis to .ts files ([ae0d205](https://github.com/lambda-orm/lambdaorm/commit/ae0d205631f4155b4188a43789dac9bc67cbd301)), closes [#189](https://github.com/lambda-orm/lambdaorm/issues/189)

### [0.8.62](https://github.com/lambda-orm/lambdaorm/compare/v0.8.61...v0.8.62) (2023-11-13)

**Features:**

- **release:** remove syntax.d.ts to types on package.json and add types on repository/domain/queryable ([6e46e7a](https://github.com/lambda-orm/lambdaorm/commit/6e46e7a1dcfdb82e13c856bac97357910eea5037)), closes [#189](https://github.com/lambda-orm/lambdaorm/issues/189)
- **syntax:** refactoring queryable ([e5a8783](https://github.com/lambda-orm/lambdaorm/commit/e5a878321f26d3d9e82182bbff3c8959c68acbd2)), closes [#189](https://github.com/lambda-orm/lambdaorm/issues/189)

### [0.8.61](https://github.com/lambda-orm/lambdaorm/compare/v0.8.60...v0.8.61) (2023-11-13)

**Features:**

- **release:** add syntax.d.ts to types on package.json ([11da720](https://github.com/lambda-orm/lambdaorm/commit/11da72085ff540d5c7d5060ecf58f0d62683e495)), closes [#189](https://github.com/lambda-orm/lambdaorm/issues/189)

### [0.8.60](https://github.com/lambda-orm/lambdaorm/compare/v0.8.59...v0.8.60) (2023-11-10)

**Bug Fixes:**

- **security:** update dependencies ([f496198](https://github.com/lambda-orm/lambdaorm/commit/f496198b6f9871e6eeaa1142bac51e1031208bf7)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.8.59](https://github.com/lambda-orm/lambdaorm/compare/v0.8.58...v0.8.59) (2023-11-10)

### [0.8.58](https://github.com/lambda-orm/lambdaorm/compare/v0.8.57...v0.8.58) (2023-11-10)

### [0.8.57](https://github.com/lambda-orm/lambdaorm/compare/v0.8.56...v0.8.57) (2023-11-10)

**Bug Fixes:**

- **types:** solve shared types ([d65e38b](https://github.com/lambda-orm/lambdaorm/commit/d65e38bcf43e3958ecbffb447f9b3f86fafaa780)), closes [#179](https://github.com/lambda-orm/lambdaorm/issues/179)

### [0.8.56](https://github.com/lambda-orm/lambdaorm/compare/v0.8.55...v0.8.56) (2023-11-09)

### [0.8.55](https://github.com/lambda-orm/lambdaorm/compare/v0.8.54...v0.8.55) (2023-11-09)

### [0.8.54](https://github.com/lambda-orm/lambdaorm/compare/v0.8.53...v0.8.54) (2023-11-09)

### [0.8.53](https://github.com/lambda-orm/lambdaorm/compare/v0.8.52...v0.8.53) (2023-11-09)

**Features:**

- **dependencies:** configure dependabot target to develop ([b66289f](https://github.com/lambda-orm/lambdaorm/commit/b66289f3be82019e6f62065bd9943e680e4a2663)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.8.52](https://github.com/lambda-orm/lambdaorm/compare/v0.8.51...v0.8.52) (2023-11-09)

**Features:**

- **dependencies:** add dependabot ([45e3c40](https://github.com/lambda-orm/lambdaorm/commit/45e3c40a5f39628b0046b97678563443b1726ff9)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.8.51](https://github.com/lambda-orm/lambdaorm/compare/v0.8.50...v0.8.51) (2023-11-09)

### [0.8.50](https://github.com/lambda-orm/lambdaorm/compare/v0.8.49...v0.8.50) (2023-11-09)

**Features:**

- **changelogs:** define header ([c53028a](https://github.com/lambda-orm/lambdaorm/commit/c53028aec123abbf451229284eb02b714b4fd41b)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.8.49](https://github.com/lambda-orm/lambdaorm/compare/v0.8.48...v0.8.49) (2023-11-09)

### [0.8.48](https://github.com/lambda-orm/lambdaorm/compare/v0.8.47...v0.8.48) (2023-11-09)

### [0.8.47](https://github.com/lambda-orm/lambdaorm/compare/v0.8.46...v0.8.47) (2023-11-09)

## Earlier versions (lambdaorm)

### [2.3.9](https://github.com/lambda-orm/lambdaorm/compare/v2.3.8...v2.3.9) (2025-05-31)

### [2.3.8](https://github.com/lambda-orm/lambdaorm/compare/v2.3.7...v2.3.8) (2025-05-31)

### [2.3.7](https://github.com/lambda-orm/lambdaorm/compare/v2.3.6...v2.3.7) (2025-05-31)

### [2.3.6](https://github.com/lambda-orm/lambdaorm/compare/v2.3.5...v2.3.6) (2025-05-31)

### [2.3.5](https://github.com/lambda-orm/lambdaorm/compare/v2.3.4...v2.3.5) (2025-05-30)

### [2.3.4](https://github.com/lambda-orm/lambdaorm/compare/v2.3.3...v2.3.4) (2025-05-30)

### [2.3.3](https://github.com/lambda-orm/lambdaorm/compare/v2.3.2...v2.3.3) (2025-05-30)

### [2.3.2](https://github.com/lambda-orm/lambdaorm/compare/v2.3.1...v2.3.2) (2024-06-10)

### [2.3.1](https://github.com/lambda-orm/lambdaorm/compare/v2.3.0...v2.3.1) (2024-06-01)

## [2.3.0](https://github.com/lambda-orm/lambdaorm/compare/v2.2.9...v2.3.0) (2024-06-01)

**Features:**

* change format state file as flyway ([ab10fb3](https://github.com/lambda-orm/lambdaorm/commit/ab10fb384c2d6085dd4fd7c03b28ba24f70cde83)), closes [#2](https://github.com/lambda-orm/lambdaorm/issues/2)

### [2.2.9](https://github.com/lambda-orm/lambdaorm/compare/v2.2.8...v2.2.9) (2024-05-18)

### [2.2.8](https://github.com/lambda-orm/lambdaorm/compare/v2.2.7...v2.2.8) (2024-05-13)

**Bug Fixes:**

* bugfix in dates lab ([1ee61a4](https://github.com/lambda-orm/lambdaorm/commit/1ee61a49337aee336b72a3ede70316cdada260eb)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.2.7](https://github.com/lambda-orm/lambdaorm/compare/v2.2.6...v2.2.7) (2024-05-13)

### [2.2.6](https://github.com/lambda-orm/lambdaorm/compare/v2.2.5...v2.2.6) (2024-05-13)

**Bug Fixes:**

* bugfix in dates lab ([f8c82a2](https://github.com/lambda-orm/lambdaorm/commit/f8c82a2cc7a2807ec58a8f880e271d3fde41079e)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.2.5](https://github.com/lambda-orm/lambdaorm/compare/v2.2.4...v2.2.5) (2024-05-13)

### [2.2.4](https://github.com/lambda-orm/lambdaorm/compare/v2.2.3...v2.2.4) (2024-05-12)

### [2.2.3](https://github.com/lambda-orm/lambdaorm/compare/v2.2.2...v2.2.3) (2024-05-12)

### [2.2.2](https://github.com/lambda-orm/lambdaorm/compare/v2.2.1...v2.2.2) (2024-05-11)

**Bug Fixes:**

* comment dates lab ([d3091fc](https://github.com/lambda-orm/lambdaorm/commit/d3091fcee159ea28f1f31cae156d6b1e1cec840e)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.2.1](https://github.com/lambda-orm/lambdaorm/compare/v2.2.0...v2.2.1) (2024-05-11)

## [2.2.0](https://github.com/lambda-orm/lambdaorm/compare/v2.1.0...v2.2.0) (2024-05-09)

**Features:**

* stage actions return ExecuteResult[] ([e088a13](https://github.com/lambda-orm/lambdaorm/commit/e088a13668d4c76ed97a2e183e8be7b4067f2f34)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

## [2.1.0](https://github.com/lambda-orm/lambdaorm/compare/v2.0.7...v2.1.0) (2024-05-09)

**Features:**

* add descripion in ExecuteResult ([2cf6131](https://github.com/lambda-orm/lambdaorm/commit/2cf61312276d569f6a73ea73b37f46a3cafdcc80)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.0.7](https://github.com/lambda-orm/lambdaorm/compare/v2.0.6...v2.0.7) (2024-05-08)

**Bug Fixes:**

* bugfix with drop entity in mongo and refactorize workspace ([e670f29](https://github.com/lambda-orm/lambdaorm/commit/e670f29deee53901d3cd9b9d9a3c1955d023eb4b)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.0.6](https://github.com/lambda-orm/lambdaorm/compare/v2.0.5...v2.0.6) (2024-05-08)

**Bug Fixes:**

* bugfix listeners args ([ae41e9f](https://github.com/lambda-orm/lambdaorm/commit/ae41e9f29a20e534dbb23bd57233d0aca1040204)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.0.5](https://github.com/lambda-orm/lambdaorm/compare/v2.0.4...v2.0.5) (2024-05-08)

**Bug Fixes:**

* bugfix on build ddl, omited alter table ([8a01b53](https://github.com/lambda-orm/lambdaorm/commit/8a01b53f47623b9bd9ec972811e7799ca3c023c6)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [2.0.4](https://github.com/lambda-orm/lambdaorm/compare/v2.0.3...v2.0.4) (2024-05-08)

### [2.0.3](https://github.com/lambda-orm/lambdaorm/compare/v2.0.2...v2.0.3) (2024-05-07)

### [2.0.2](https://github.com/lambda-orm/lambdaorm/compare/v2.0.1...v2.0.2) (2024-05-07)

### [2.0.1](https://github.com/lambda-orm/lambdaorm/compare/v1.13.9...v2.0.1) (2024-05-07)

### [1.13.9](https://github.com/lambda-orm/lambdaorm/compare/v1.13.8...v1.13.9) (2024-05-06)

### [1.13.8](https://github.com/lambda-orm/lambdaorm/compare/v1.13.7...v1.13.8) (2024-05-06)

### [1.13.7](https://github.com/lambda-orm/lambdaorm/compare/v1.13.6...v1.13.7) (2024-05-06)

### [1.13.6](https://github.com/lambda-orm/lambdaorm/compare/v1.13.5...v1.13.6) (2024-05-06)

### [1.13.5](https://github.com/lambda-orm/lambdaorm/compare/v1.13.4...v1.13.5) (2024-05-05)

### [1.13.4](https://github.com/lambda-orm/lambdaorm/compare/v1.13.3...v1.13.4) (2024-05-05)

### [1.13.3](https://github.com/lambda-orm/lambdaorm/compare/v1.13.2...v1.13.3) (2024-05-05)

### [1.13.2](https://github.com/lambda-orm/lambdaorm/compare/v1.13.1...v1.13.2) (2024-05-04)

### [1.13.1](https://github.com/lambda-orm/lambdaorm/compare/v1.13.0...v1.13.1) (2024-05-04)

## [1.13.0](https://github.com/lambda-orm/lambdaorm/compare/v1.12.2...v1.13.0) (2024-05-02)

**Features:**

* add introspect in stage facade ([d7a65b1](https://github.com/lambda-orm/lambdaorm/commit/d7a65b14ba051bd82543c932810f2aec6bef3373)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.12.2](https://github.com/lambda-orm/lambdaorm/compare/v1.12.1...v1.12.2) (2024-05-02)

**Bug Fixes:**

* bugfix in bulkinsert mysql ([a325a8b](https://github.com/lambda-orm/lambdaorm/commit/a325a8bfd247476a2a5a3858f703e67cd5d370c3)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.12.1](https://github.com/lambda-orm/lambdaorm/compare/v1.12.0...v1.12.1) (2024-05-01)

**Bug Fixes:**

* modify orm constructor ([c8a0e53](https://github.com/lambda-orm/lambdaorm/commit/c8a0e534c9d6eda9a8e27bfb1f14f4ac43be5ecf)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* modify ORM constructor ([06a11ea](https://github.com/lambda-orm/lambdaorm/commit/06a11ea492c5f77db7b0a99e394db73837656794)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

## [1.12.0](https://github.com/lambda-orm/lambdaorm/compare/v1.11.3...v1.12.0) (2024-05-01)

**Features:**

* add dbTypes LONG and TEXT ([8022ee3](https://github.com/lambda-orm/lambdaorm/commit/8022ee3bce9daa6285e0a90cb60d21de8b6aa8b6)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.11.3](https://github.com/lambda-orm/lambdaorm/compare/v1.11.2...v1.11.3) (2024-04-30)

**Bug Fixes:**

* bugfix initialize ([a0d8ab2](https://github.com/lambda-orm/lambdaorm/commit/a0d8ab272b532eb88386058135e414ac521ad4dd)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.11.2](https://github.com/lambda-orm/lambdaorm/compare/v1.11.1...v1.11.2) (2024-04-29)

### [1.11.1](https://github.com/lambda-orm/lambdaorm/compare/v1.11.0...v1.11.1) (2024-04-29)

## [1.11.0](https://github.com/lambda-orm/lambdaorm/compare/v1.10.7...v1.11.0) (2024-04-29)

**Features:**

* add mongodb fetch ([67078a5](https://github.com/lambda-orm/lambdaorm/commit/67078a5e714f5a8c3d9963fa6101897a518eaa1a)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

**Bug Fixes:**

* bugfix fetch ([41da0f8](https://github.com/lambda-orm/lambdaorm/commit/41da0f89a1058111cefd572d5f6d903eabd70833)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.10.7](https://github.com/lambda-orm/lambdaorm/compare/v1.10.6...v1.10.7) (2024-04-27)

**Bug Fixes:**

* advance in bugfix mongodb queries ([0218050](https://github.com/lambda-orm/lambdaorm/commit/02180500eafeb13491b72d22d5779c231c2be4ad)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **mongo:** solve literal in project clause ([dd4fc39](https://github.com/lambda-orm/lambdaorm/commit/dd4fc39f9d2c26132db7708bf48314831a5a6ba5)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* solve literal in project on mongodb lamguage ([3e979b3](https://github.com/lambda-orm/lambdaorm/commit/3e979b310a75f5b64a04da70990e0e1fd6feb453)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.10.6](https://github.com/lambda-orm/lambdaorm/compare/v1.10.5...v1.10.6) (2024-04-23)

**Bug Fixes:**

* **mongo:** solve any value of parameter ([eea0ea6](https://github.com/lambda-orm/lambdaorm/commit/eea0ea6aa81c217ba44fd7ff66a56721998cb5fa)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.10.5](https://github.com/lambda-orm/lambdaorm/compare/v1.10.4...v1.10.5) (2024-04-22)

**Bug Fixes:**

* **test:** bugfix in generate test ([38a3b3f](https://github.com/lambda-orm/lambdaorm/commit/38a3b3fd8601d2b144e87924095663d3e9c0d4e4)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **test:** set toEqual in metadata test ([3a79940](https://github.com/lambda-orm/lambdaorm/commit/3a79940e5d210908a3ae425c5f0e458704e6a47a)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.10.4](https://github.com/lambda-orm/lambdaorm/compare/v1.10.3...v1.10.4) (2024-04-18)

### [1.10.3](https://github.com/lambda-orm/lambdaorm/compare/v1.10.2...v1.10.3) (2024-04-17)

### [1.10.2](https://github.com/lambda-orm/lambdaorm/compare/v1.10.1...v1.10.2) (2024-04-17)

### [1.10.1](https://github.com/lambda-orm/lambdaorm/compare/v1.10.0...v1.10.1) (2024-04-15)

## [1.10.0](https://github.com/lambda-orm/lambdaorm/compare/v1.9.1...v1.10.0) (2024-04-14)

**Features:**

* change on OrmH3lp ([6a9e7c6](https://github.com/lambda-orm/lambdaorm/commit/6a9e7c63aa1833b63c113d350d6e0a15d73f40ad)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.9.1](https://github.com/lambda-orm/lambdaorm/compare/v1.9.0...v1.9.1) (2024-04-14)

## [1.9.0](https://github.com/lambda-orm/lambdaorm/compare/v1.8.0...v1.9.0) (2024-04-10)

**Features:**

* **language:** begin working in upsert, insertConditonal and bulkMerge ([2a89d7c](https://github.com/lambda-orm/lambdaorm/commit/2a89d7cd7cbe7413c229e534c91a03daaa0ba527)), closes [#167](https://github.com/lambda-orm/lambdaorm/issues/167)
* **language:** begin working in upsert, insertConditonal and bulkMerge ([694c8c0](https://github.com/lambda-orm/lambdaorm/commit/694c8c0ec7ddb517e455515cd4aca68e7a064512)), closes [#167](https://github.com/lambda-orm/lambdaorm/issues/167)
* **language:** working in no case sensitive ([ee7c62c](https://github.com/lambda-orm/lambdaorm/commit/ee7c62cdfcd88210bd1a1a025fe46b099c5c2c4e)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **log:** add logger ([0f8ae68](https://github.com/lambda-orm/lambdaorm/commit/0f8ae6806463b72012b18925feb072efd3f01065)), closes [#164](https://github.com/lambda-orm/lambdaorm/issues/164)
* rename Helper for OrmH3lp ([f39561e](https://github.com/lambda-orm/lambdaorm/commit/f39561e57ff4620f6d277265dfde16890475ab2c)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **schema:** adjust in ddl scripts ([e4a4f67](https://github.com/lambda-orm/lambdaorm/commit/e4a4f67d24534d3202feee051012ca2877dc9092)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **schema:** complete match multiples lab ([f514f0d](https://github.com/lambda-orm/lambdaorm/commit/f514f0df8c2e1f49a8f96856501d73de452138b3)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **sentences:** add upsert, bulkMerge and bulkDelete clausules ([14bde00](https://github.com/lambda-orm/lambdaorm/commit/14bde00a9c10285d2b7e776ce9bdc854b9f91fe2)), closes [#167](https://github.com/lambda-orm/lambdaorm/issues/167)
* **sql:** adjust ddl info ([2ae8121](https://github.com/lambda-orm/lambdaorm/commit/2ae812111fd60e8ec5e27049304674a22615976f)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

## [1.8.0](https://github.com/lambda-orm/lambdaorm/compare/v1.7.0...v1.8.0) (2024-04-07)

**Features:**

* **queries:** add metadata queries ([eb20164](https://github.com/lambda-orm/lambdaorm/commit/eb20164236736cab502eb891374d75a206771545)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

**Bug Fixes:**

* **schema:** bugfix match schema ([cce4c9e](https://github.com/lambda-orm/lambdaorm/commit/cce4c9e7f3796f5278e27e266a8355b6ae832cf4)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

## [1.7.0](https://github.com/lambda-orm/lambdaorm/compare/v1.6.0...v1.7.0) (2024-04-04)

**Features:**

* **schema:** test match with postgres ([b927db0](https://github.com/lambda-orm/lambdaorm/commit/b927db0b8eaab1facac2bf38e88d06454725b270)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **schema:** test schema match ([2f1a445](https://github.com/lambda-orm/lambdaorm/commit/2f1a445cdbfa755384e48eeddc144bd11e861705)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **schema:** test schema match ([106c0f7](https://github.com/lambda-orm/lambdaorm/commit/106c0f7c9beb80491d0722c921aa47dc5d7af594)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **schema:** test schema match ([001ed30](https://github.com/lambda-orm/lambdaorm/commit/001ed30969012a5fa5137aa88a777fc2b2ad40b5)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **stage:** add match usecase ([1b45586](https://github.com/lambda-orm/lambdaorm/commit/1b45586c18df94f453b9a2a0a63d722a31023ab6)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

## [1.6.0](https://github.com/lambda-orm/lambdaorm/compare/v1.5.0...v1.6.0) (2024-03-31)

**Features:**

* add schema update from data ([d92bf3e](https://github.com/lambda-orm/lambdaorm/commit/d92bf3e1c5c30734c21ace5454e2b7dcaa22bd9a)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

## [1.5.0](https://github.com/lambda-orm/lambdaorm/compare/v1.4.0...v1.5.0) (2024-03-25)

**Features:**

* **ddl-builder:** update h3lp dependence and adjusts for delta ([18796ae](https://github.com/lambda-orm/lambdaorm/commit/18796aeb817f393bed170345ae221044e0169435)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **schema:** complete sync from data ([de3ec08](https://github.com/lambda-orm/lambdaorm/commit/de3ec08694525cbf8c8f6cb23495bd31af506536)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

**Bug Fixes:**

* **sync:** bugfix in sync ([4700706](https://github.com/lambda-orm/lambdaorm/commit/4700706c05a60951bf8bf1d1db14ece581dde3ab)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)
* **sync:** bugfix sync from data ([ce4c795](https://github.com/lambda-orm/lambdaorm/commit/ce4c7956a7574dd98a7eebeedca16b0c4c25cd26)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

## [1.4.0](https://github.com/lambda-orm/lambdaorm/compare/v1.3.2...v1.4.0) (2024-03-20)

**Features:**

* **sentence:** remove sentence service ([4320540](https://github.com/lambda-orm/lambdaorm/commit/432054010c945f1c91317649de7a46a50a72070c)), closes [#0](https://github.com/lambda-orm/lambdaorm/issues/0)

### [1.3.2](https://github.com/lambda-orm/lambdaorm/compare/v1.3.1...v1.3.2) (2024-01-01)

### [1.3.1](https://github.com/lambda-orm/lambdaorm/compare/v1.3.0...v1.3.1) (2023-12-28)

## [1.3.0](https://github.com/lambda-orm/lambdaorm/compare/v1.2.0...v1.3.0) (2023-12-27)

**Features:**

* move repository to organization ([842eebf](https://github.com/lambda-orm/lambdaorm/commit/842eebf593d406f1aef572519a662195a7b973e3)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [1.1.5](https://github.com/lambda-orm/lambdaorm/compare/v1.1.4...v1.1.5) (2023-12-27)

### [1.1.4](https://github.com/lambda-orm/lambdaorm/compare/v1.1.3...v1.1.4) (2023-12-27)

### [1.1.3](https://github.com/lambda-orm/lambdaorm/compare/v1.1.2...v1.1.3) (2023-12-26)

=======
## [1.2.0](https://github.com/lambda-orm/lambdaorm/compare/v1.1.5...v1.2.0) (2023-12-27)

**Features:**

* move repository to org ([73ae43d](https://github.com/lambda-orm/lambdaorm/commit/73ae43da1fd6f3cf50e8163c929fe0e027f6bb28)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [1.1.5](https://github.com/lambda-orm/lambdaorm/compare/v1.1.4...v1.1.5) (2023-12-27)

### [1.1.4](https://github.com/lambda-orm/lambdaorm/compare/v1.1.3...v1.1.4) (2023-12-27)

### [1.1.3](https://github.com/lambda-orm/lambdaorm/compare/v1.1.2...v1.1.3) (2023-12-26)

>>>>>>> release/1.2.0
### [1.1.2](https://github.com/lambda-orm/lambdaorm/compare/v1.1.1...v1.1.2) (2023-12-26)

**Bug Fixes:**

* solve undefined schema.infrastructure.paths properties ([8667a6d](https://github.com/lambda-orm/lambdaorm/commit/8667a6d5ef0b22ce08c904332c8b380d7de71bc5)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [1.1.1](https://github.com/lambda-orm/lambdaorm/compare/v1.1.0...v1.1.1) (2023-12-26)

## [1.1.0](https://github.com/lambda-orm/lambdaorm/compare/v1.0.2...v1.1.0) (2023-12-23)

**Features:**

* remove workspace for schemaFacade and update lambdaorm-base ([7147e97](https://github.com/lambda-orm/lambdaorm/commit/7147e97df60d1a570b182a6c12ca0d4646dbe3c6)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [1.0.2](https://github.com/lambda-orm/lambdaorm/compare/v1.0.1...v1.0.2) (2023-12-23)

### [1.0.1](https://github.com/lambda-orm/lambdaorm/compare/v0.9.11...v1.0.1) (2023-12-23)

### [0.9.11](https://github.com/lambda-orm/lambdaorm/compare/v0.9.10...v0.9.11) (2023-12-22)

### [0.9.10](https://github.com/lambda-orm/lambdaorm/compare/v0.9.9...v0.9.10) (2023-12-22)

### [0.9.9](https://github.com/lambda-orm/lambdaorm/compare/v0.9.8...v0.9.9) (2023-12-22)

### [0.9.8](https://github.com/lambda-orm/lambdaorm/compare/v0.9.7...v0.9.8) (2023-12-22)

**Features:**

* update lambdaorm-base and remove QueryOptions for lambdaorm ([27a00d3](https://github.com/lambda-orm/lambdaorm/commit/27a00d30f842f63f5106dd70fae641798133bd48)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [0.9.7](https://github.com/lambda-orm/lambdaorm/compare/v0.9.6...v0.9.7) (2023-12-22)

### [0.9.6](https://github.com/lambda-orm/lambdaorm/compare/v0.9.5...v0.9.6) (2023-12-21)

### [0.9.5](https://github.com/lambda-orm/lambdaorm/compare/v0.9.4...v0.9.5) (2023-12-21)

### [0.9.4](https://github.com/lambda-orm/lambdaorm/compare/v0.9.3...v0.9.4) (2023-12-19)

### [0.9.3](https://github.com/lambda-orm/lambdaorm/compare/v0.9.2...v0.9.3) (2023-12-19)

### [0.9.2](https://github.com/lambda-orm/lambdaorm/compare/v0.9.1...v0.9.2) (2023-12-19)

### [0.9.1](https://github.com/lambda-orm/lambdaorm/compare/v0.8.100...v0.9.1) (2023-12-19)

### [0.8.100](https://github.com/lambda-orm/lambdaorm/compare/v0.8.99...v0.8.100) (2023-12-19)

### [0.8.99](https://github.com/lambda-orm/lambdaorm/compare/v0.8.98...v0.8.99) (2023-12-19)

### [0.8.98](https://github.com/lambda-orm/lambdaorm/compare/v0.8.97...v0.8.98) (2023-12-16)

**Features:**

* solve async expressions ([6310c38](https://github.com/lambda-orm/lambdaorm/commit/6310c38e7cb24458c4cf6000993ce5a7ce8701a3)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.97](https://github.com/lambda-orm/lambdaorm/compare/v0.8.96...v0.8.97) (2023-12-16)

**Bug Fixes:**

* **library:** solve orm.execute async method ([3a7cdff](https://github.com/lambda-orm/lambdaorm/commit/3a7cdffca7ae94d5e92afbcc17b2c19eca6d90a6)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.96](https://github.com/lambda-orm/lambdaorm/compare/v0.8.95...v0.8.96) (2023-12-02)

**Features:**

* **wiki:** complete definition and examples of schema ([ade761b](https://github.com/lambda-orm/lambdaorm/commit/ade761b96b9c91b0941346cb2450d4d570804d98)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.95](https://github.com/lambda-orm/lambdaorm/compare/v0.8.94...v0.8.95) (2023-12-02)

**Features:**

* **listener:** rename action property for on ([5d57f9a](https://github.com/lambda-orm/lambdaorm/commit/5d57f9ad7e93a9ead9da4ed152194512e49a81f4)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
* **wiki:** add schema examples ([9d75e95](https://github.com/lambda-orm/lambdaorm/commit/9d75e951249eb92cc4017b5efb170d920f2e57de)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.94](https://github.com/lambda-orm/lambdaorm/compare/v0.8.93...v0.8.94) (2023-12-01)

### [0.8.93](https://github.com/lambda-orm/lambdaorm/compare/v0.8.92...v0.8.93) (2023-12-01)

### [0.8.92](https://github.com/lambda-orm/lambdaorm/compare/v0.8.91...v0.8.92) (2023-12-01)

### [0.8.91](https://github.com/lambda-orm/lambdaorm/compare/v0.8.90...v0.8.91) (2023-12-01)

### [0.8.90](https://github.com/lambda-orm/lambdaorm/compare/v0.8.89...v0.8.90) (2023-12-01)

**Features:**

* **expressions:** add orm library ([1410aa2](https://github.com/lambda-orm/lambdaorm/commit/1410aa2ddca05ff68def1e3f861650734d2c8cdb)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

**Bug Fixes:**

* working cqrs ([4fd91e7](https://github.com/lambda-orm/lambdaorm/commit/4fd91e7ec8af46479385899b011552896e9564c1)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
* working in bugfix listeners ([29f5423](https://github.com/lambda-orm/lambdaorm/commit/29f5423a2bf9769e9f06bb7c30e24a94afaca6e3)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.89](https://github.com/lambda-orm/lambdaorm/compare/v0.8.88...v0.8.89) (2023-11-30)

**Bug Fixes:**

* **schema:** bugfix on load source without connection ([889020d](https://github.com/lambda-orm/lambdaorm/commit/889020d7dbd2834450411b5caf7540175b996e8c)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.88](https://github.com/lambda-orm/lambdaorm/compare/v0.8.87...v0.8.88) (2023-11-30)

**Features:**

* add ormLibrary with method execute ([b409f8e](https://github.com/lambda-orm/lambdaorm/commit/b409f8e34ab095313e1231acd77a4d9b034c5af3)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.87](https://github.com/lambda-orm/lambdaorm/compare/v0.8.86...v0.8.87) (2023-11-30)

**Features:**

* update readme and refactoring wiki ([46f4537](https://github.com/lambda-orm/lambdaorm/commit/46f453736382c51bdbdcfa0efbd45d2d1285faf0)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.86](https://github.com/lambda-orm/lambdaorm/compare/v0.8.85...v0.8.86) (2023-11-30)

**Features:**

* update readme and refactoring wiki ([35522f7](https://github.com/lambda-orm/lambdaorm/commit/35522f756b6074d7de084d0ba9704795d6a86702)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.85](https://github.com/lambda-orm/lambdaorm/compare/v0.8.84...v0.8.85) (2023-11-28)

### [0.8.84](https://github.com/lambda-orm/lambdaorm/compare/v0.8.83...v0.8.84) (2023-11-28)

### [0.8.83](https://github.com/lambda-orm/lambdaorm/compare/v0.8.82...v0.8.83) (2023-11-28)

**Features:**

* **query:** solve children of composite ([058b6e8](https://github.com/lambda-orm/lambdaorm/commit/058b6e80f24d823524ee11b39acce6b0a9997e8f)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
* **query:** solve compose include with children ([0a0af85](https://github.com/lambda-orm/lambdaorm/commit/0a0af856edade4e368efb1272cebbb7ac8ede803)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
* **sentence:** rename getInfo for plan ([6fce97d](https://github.com/lambda-orm/lambdaorm/commit/6fce97d515d719a7bce00f4aa594fc2be6e20b75)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
* **stage:** rename stage.clean for stage.drop ([e55ef63](https://github.com/lambda-orm/lambdaorm/commit/e55ef63c372b9378b0a881738e5560c707a118f3)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.82](https://github.com/lambda-orm/lambdaorm/compare/v0.8.81...v0.8.82) (2023-11-26)

### [0.8.81](https://github.com/lambda-orm/lambdaorm/compare/v0.8.80...v0.8.81) (2023-11-26)

**Bug Fixes:**

* **language:** solve second parameter on startsWith and like functions ([d07a0a4](https://github.com/lambda-orm/lambdaorm/commit/d07a0a4f05e27f58b6172cbfebdfbc559e4a3874)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.80](https://github.com/lambda-orm/lambdaorm/compare/v0.8.79...v0.8.80) (2023-11-26)

### [0.8.79](https://github.com/lambda-orm/lambdaorm/compare/v0.8.78...v0.8.79) (2023-11-26)

**Features:**

* **language:** add like, startsWith and includes function ([55f1abc](https://github.com/lambda-orm/lambdaorm/commit/55f1abcce634a0f0d7e035f52eac2f2aa9fc25e1)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

**Bug Fixes:**

* solve bug with includes in mongo ([2894c4f](https://github.com/lambda-orm/lambdaorm/commit/2894c4f31fcaf674ec212327251e977b7b3db44d)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
* **test:** add syntax.d.ts for dev code ([594d8bb](https://github.com/lambda-orm/lambdaorm/commit/594d8bb2ca5cc2480ccbf221afaa6f90298e9a4c)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
* **test:** regenerate unit-test ([65e6d80](https://github.com/lambda-orm/lambdaorm/commit/65e6d804b2a9c2151dd8ce314b02c885219af09f)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.78](https://github.com/lambda-orm/lambdaorm/compare/v0.8.77...v0.8.78) (2023-11-24)

**Bug Fixes:**

* solve bug with oracle dbTypes and bug in sequence in mongodb ([afffa10](https://github.com/lambda-orm/lambdaorm/commit/afffa105ffb05c52f485681bed1b5757c0a15ab9)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.8.77](https://github.com/lambda-orm/lambdaorm/compare/v0.8.76...v0.8.77) (2023-11-21)

**Features:**

* **schema:** set infrastructure and application properties in schema as nullables ([0c231c6](https://github.com/lambda-orm/lambdaorm/commit/0c231c6f59c983af49da9b438d3ea105a83854ff)), closes [#202](https://github.com/lambda-orm/lambdaorm/issues/202)

### [0.8.76](https://github.com/lambda-orm/lambdaorm/compare/v0.8.75...v0.8.76) (2023-11-21)

### [0.8.75](https://github.com/lambda-orm/lambdaorm/compare/v0.8.74...v0.8.75) (2023-11-21)

### [0.8.74](https://github.com/lambda-orm/lambdaorm/compare/v0.8.73...v0.8.74) (2023-11-21)

**Features:**

* **schema:** add version to schema ([283a24b](https://github.com/lambda-orm/lambdaorm/commit/283a24b98e9f896ee48328d63bf6f234d7564c75)), closes [#202](https://github.com/lambda-orm/lambdaorm/issues/202)

### [0.8.73](https://github.com/lambda-orm/lambdaorm/compare/v0.8.72...v0.8.73) (2023-11-17)

**Features:**

* on execute and getInfo , parse data and options if is serialized ([d21f27f](https://github.com/lambda-orm/lambdaorm/commit/d21f27febe8c83792e979c91d1e1ccfaa5486e6f)), closes [#198](https://github.com/lambda-orm/lambdaorm/issues/198)

### [0.8.72](https://github.com/lambda-orm/lambdaorm/compare/v0.8.71...v0.8.72) (2023-11-15)

### [0.8.71](https://github.com/lambda-orm/lambdaorm/compare/v0.8.70...v0.8.71) (2023-11-15)

### [0.8.70](https://github.com/lambda-orm/lambdaorm/compare/v0.8.69...v0.8.70) (2023-11-15)

### [0.8.69](https://github.com/lambda-orm/lambdaorm/compare/v0.8.68...v0.8.69) (2023-11-15)

### [0.8.68](https://github.com/lambda-orm/lambdaorm/compare/v0.8.67...v0.8.68) (2023-11-15)

### [0.8.67](https://github.com/lambda-orm/lambdaorm/compare/v0.8.63...v0.8.67) (2023-11-15)

### [0.8.66](https://github.com/lambda-orm/lambdaorm/compare/v0.8.65...v0.8.66) (2023-11-15)

### [0.8.65](https://github.com/lambda-orm/lambdaorm/compare/v0.8.64...v0.8.65) (2023-11-15)

### [0.8.64](https://github.com/lambda-orm/lambdaorm/compare/v0.8.63...v0.8.64) (2023-11-15)

### [0.8.63](https://github.com/lambda-orm/lambdaorm/compare/v0.8.62...v0.8.63) (2023-11-15)

**Features:**

* **syntax:** move sintaxis to .ts files ([ae0d205](https://github.com/lambda-orm/lambdaorm/commit/ae0d205631f4155b4188a43789dac9bc67cbd301)), closes [#189](https://github.com/lambda-orm/lambdaorm/issues/189)

### [0.8.62](https://github.com/lambda-orm/lambdaorm/compare/v0.8.61...v0.8.62) (2023-11-13)

**Features:**

* **release:** remove syntax.d.ts to types on package.json and add types on repository/domain/queryable ([6e46e7a](https://github.com/lambda-orm/lambdaorm/commit/6e46e7a1dcfdb82e13c856bac97357910eea5037)), closes [#189](https://github.com/lambda-orm/lambdaorm/issues/189)
* **syntax:** refactoring queryable ([e5a8783](https://github.com/lambda-orm/lambdaorm/commit/e5a878321f26d3d9e82182bbff3c8959c68acbd2)), closes [#189](https://github.com/lambda-orm/lambdaorm/issues/189)

### [0.8.61](https://github.com/lambda-orm/lambdaorm/compare/v0.8.60...v0.8.61) (2023-11-13)

**Features:**

* **release:** add syntax.d.ts to types on package.json ([11da720](https://github.com/lambda-orm/lambdaorm/commit/11da72085ff540d5c7d5060ecf58f0d62683e495)), closes [#189](https://github.com/lambda-orm/lambdaorm/issues/189)

### [0.8.60](https://github.com/lambda-orm/lambdaorm/compare/v0.8.59...v0.8.60) (2023-11-10)

**Bug Fixes:**

* **security:** update dependencies ([f496198](https://github.com/lambda-orm/lambdaorm/commit/f496198b6f9871e6eeaa1142bac51e1031208bf7)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.8.59](https://github.com/lambda-orm/lambdaorm/compare/v0.8.58...v0.8.59) (2023-11-10)

### [0.8.58](https://github.com/lambda-orm/lambdaorm/compare/v0.8.57...v0.8.58) (2023-11-10)

### [0.8.57](https://github.com/lambda-orm/lambdaorm/compare/v0.8.56...v0.8.57) (2023-11-10)

**Bug Fixes:**

* **types:** solve shared types ([d65e38b](https://github.com/lambda-orm/lambdaorm/commit/d65e38bcf43e3958ecbffb447f9b3f86fafaa780)), closes [#179](https://github.com/lambda-orm/lambdaorm/issues/179)

### [0.8.56](https://github.com/lambda-orm/lambdaorm/compare/v0.8.55...v0.8.56) (2023-11-09)

### [0.8.55](https://github.com/lambda-orm/lambdaorm/compare/v0.8.54...v0.8.55) (2023-11-09)

### [0.8.54](https://github.com/lambda-orm/lambdaorm/compare/v0.8.53...v0.8.54) (2023-11-09)

### [0.8.53](https://github.com/lambda-orm/lambdaorm/compare/v0.8.52...v0.8.53) (2023-11-09)

**Features:**

* **dependencies:** configure dependabot target to develop ([b66289f](https://github.com/lambda-orm/lambdaorm/commit/b66289f3be82019e6f62065bd9943e680e4a2663)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.8.52](https://github.com/lambda-orm/lambdaorm/compare/v0.8.51...v0.8.52) (2023-11-09)

**Features:**

* **dependencies:** add dependabot ([45e3c40](https://github.com/lambda-orm/lambdaorm/commit/45e3c40a5f39628b0046b97678563443b1726ff9)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.8.51](https://github.com/lambda-orm/lambdaorm/compare/v0.8.50...v0.8.51) (2023-11-09)

### [0.8.50](https://github.com/lambda-orm/lambdaorm/compare/v0.8.49...v0.8.50) (2023-11-09)

**Features:**

* **changelogs:** define header ([c53028a](https://github.com/lambda-orm/lambdaorm/commit/c53028aec123abbf451229284eb02b714b4fd41b)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.8.49](https://github.com/lambda-orm/lambdaorm/compare/v0.8.48...v0.8.49) (2023-11-09)

### [0.8.48](https://github.com/lambda-orm/lambdaorm/compare/v0.8.47...v0.8.48) (2023-11-09)

### [0.8.47](https://github.com/lambda-orm/lambdaorm/compare/v0.8.46...v0.8.47) (2023-11-09)
