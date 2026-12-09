# Changelog

All notable changes to this project will be documented in this file.

## @lambdaorm/cli

### 5.0.6

#### Patch Changes

- Updated dependencies [cc9792d]
  - @lambdaorm/lib@7.2.0

### 5.0.5

#### Patch Changes

- Updated dependencies [1acac92]
  - @lambdaorm/lib@7.1.3

### 5.0.4

#### Patch Changes

- Updated dependencies [05761f9]
- Updated dependencies [ad4bd1f]
  - @lambdaorm/base@6.2.0
  - @lambdaorm/lib@7.1.2

### 5.0.3

#### Patch Changes

- Updated dependencies [7feb7db]
  - @lambdaorm/lib@7.1.1

### 5.0.2

#### Patch Changes

- Updated dependencies [d699ecc]
- Updated dependencies [a9efb61]
- Updated dependencies [29fe82a]
- Updated dependencies [1253465]
- Updated dependencies [9f86488]
- Updated dependencies [ef5ae4c]
- Updated dependencies [afa1b55]
- Updated dependencies [3862654]
- Updated dependencies [8608945]
- Updated dependencies [0b163f1]
- Updated dependencies [3b80ee7]
- Updated dependencies [81a22bf]
- Updated dependencies [add4702]
- Updated dependencies [1b8b9c7]
- Updated dependencies [1b8b9c7]
- Updated dependencies [14a9f8c]
- Updated dependencies [c34b259]
- Updated dependencies [a9efb61]
- Updated dependencies [05e7a69]
  - @lambdaorm/lib@7.1.0
  - @lambdaorm/base@6.1.0

### 5.0.1

#### Patch Changes

- Updated dependencies [e5b8bca]
  - @lambdaorm/lib@7.0.1

### 5.0.0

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
  - @lambdaorm/lib@7.0.0

### 4.0.2

#### Patch Changes

- 5dac4b1: The MongoDB dialect runs on the driver `mongodb` 7 (checked with 7.9.1 on the engines lab, also MongoDB Atlas
  `$vectorSearch`); 4.x keeps working. The CLI installs `mongodb` 7.9.1 and `mysql2` 3.26.1. Under Jest, the driver 7
  needs `--experimental-vm-modules` (it loads `os` with a dynamic `import()`): without it the server rejects the
  connection with "Missing required sub-document 'driver' in the client metadata document".
- Updated dependencies [5dac4b1]
  - @lambdaorm/lib@6.1.1

### 4.0.1

#### Patch Changes

- f5bc961: What the Data Gateway found using λORM (docs/info/FEATURES.md §31). `bulkInsert` on PostgreSQL and SQL Server sends
  each value as a parameter (a `text` went without quotes into the sentence: SQL injection), in batches within the limit
  of the engine. A `text` property is a string in the expressions (it was `any`: a value that looked like a date was read
  as one); Oracle creates it as `CLOB`. `.page(page, size)` takes variables. `p.x == null` and `p.x != null` are
  `IS NULL` / `IS NOT NULL`. A property named `context` arrives with its value (`context.<name>` is still the context of
  who runs it). A `map` with an aggregate groups by the values it computes (`year(p.placedAt)`). SQLjs with a file writes
  each write out of a transaction and each commit to it, not only at `end()`. `IOrm` has `onDataChange`, `outbox` and
  `checkConnections({ stage?, sources?, timeout? })`. `stage.read()` gives each mapping its `dbSchema` (the schema of the
  database it read).
- Updated dependencies [f5bc961]
  - @lambdaorm/base@5.1.0
  - @lambdaorm/lib@6.1.0

### 4.0.0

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
  - @lambdaorm/lib@6.0.0

### 3.0.2

#### Patch Changes

- Updated dependencies [153dfbd]
  - @lambdaorm/base@4.5.0
  - @lambdaorm/lib@5.4.0

### 3.0.1

#### Patch Changes

- Updated dependencies [db17715]
  - @lambdaorm/base@4.4.0
  - @lambdaorm/lib@5.3.0

### 3.0.0

#### Major Changes

- b0b545a: `@lambdaorm/client` is removed from core (its last version is 1.0.4): the Node client of the Data Gateway is `@lambdaorm/data-gateway-client-node`, in lambda-orm/data-gateway. The CLI works on the library with a workspace: its REST mode (`-u <url>` of every command) and `lambdaorm build -l client-node` are removed.

### 2.2.0

#### Minor Changes

- 5c51137: The source view, after 5.1 (docs/LAMBDAORM_FEATURES.md §25): `pull` writes the column of a new property in a sparse mapping, removes the entities and properties of a sparse mapping that are gone (`MatchOptions.entitiesOf`), and each of its removals is on by default also when other options are given (`lambdaorm pull` now removes what the database no longer has). `read()` gives PostgreSQL's short type names as `dbType`. `fetch` answers `diff`, each difference as data, next to `differences`. `drop` drops the FKs the database has, by their names, without an `UPDATE … SET NULL`. `pull` takes `columns`, `names` and `tablePrefix` (some columns of a table, the names of new entities and properties); `lambdaorm pull --keep` removes nothing.

#### Patch Changes

- Updated dependencies [5c51137]
  - @lambdaorm/base@4.3.0
  - @lambdaorm/lib@5.2.0
  - @lambdaorm/client@1.0.4

### 2.1.0

#### Minor Changes

- 24c8242: Stage commands of one source (docs/SOURCE_PENDINGS.md S1–S5). `QueryOptions.sources` and `QueryOptions.entities` limit `read`, `fetch`, `push`, `drop`, `truncate` and `pull`: what is out of the scope is not read nor changed and keeps its `orm_state`. `read()` answers each column's `dbType` and its real `length` (80 included) as enumerable properties. MySQL and MariaDB read each table's own primary and unique keys, in order. Relations read from the database are named by their columns or by the entity they reference, never twice. An index can be `unique: true`: each unique key other than the entity's `uniqueKey` is read, pulled and pushed as one. Also fixed: MySQL index DDL, the index queries of MySQL, MariaDB and Oracle, Oracle's DROP INDEX, and `pull` (entities whose table is gone, duplicated properties, keys). The CLI has `lambdaorm read` (`-o json|yaml`), and `read` and `fetch` take `--sources` and `--entities`. `stage.pull({ dryRun: true })` answers the schema pull would write and writes nothing. `stage.introspect(data, name, { dryRun: true })` answers the schema, the rows and the push plan; introspect and incorporate push only the entities they create or change, infer a key only from a name that says so or 100 values or more, give rows without a key an `id`, and keep an object without a key as `json`. `drop` and `truncate` plan from what the databases have, not from `orm_state`. `fetch` compares the FKs, the unique key and the indexes by their columns, and on MongoDB the fields of the documents; `read()` on MongoDB gives each collection's fields, and SQL Server and Oracle read FKs right.

#### Patch Changes

- Updated dependencies [24c8242]
  - @lambdaorm/base@4.2.0
  - @lambdaorm/lib@5.1.0
  - @lambdaorm/client@1.0.3

### 2.0.2

#### Patch Changes

- Updated dependencies [25bd075]
- Updated dependencies [50d8410]
  - @lambdaorm/base@4.1.0
  - @lambdaorm/lib@5.0.0
  - @lambdaorm/client@1.0.2

### 2.0.1

#### Patch Changes

- 3d0e9b7: **License:** from this version, the PolyForm Noncommercial License 1.0.0 instead of the Business Source License 1.1
  (LICENSE): free for any noncommercial purpose (personal use, research, education, hobby projects, and use by
  charitable, educational, public research and government organizations); any commercial or enterprise use needs a
  commercial license (flaviolrita@proton.me).
- Updated dependencies [3d0e9b7]
  - @lambdaorm/base@4.0.1
  - @lambdaorm/lib@4.0.1
  - @lambdaorm/client@1.0.1

### 2.0.0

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

- Updated dependencies [41be21f]
- Updated dependencies [08ed59d]
  - @lambdaorm/lib@4.0.0
  - @lambdaorm/base@4.0.0
  - @lambdaorm/client@1.0.0

### 1.10.1

#### Patch Changes

- Updated dependencies [649d34d]
  - @lambdaorm/lib@3.15.1

### 1.10.0

#### Minor Changes

- 90bb3fb: `lambdaorm build -l client-node` writes `queries.ts` for `application.queries`: the types of each named query come from the `/model` and `/parameters` of the data gateway.

#### Patch Changes

- Updated dependencies [516e631]
- Updated dependencies [731e117]
- Updated dependencies [7e658ea]
- Updated dependencies [f969159]
- Updated dependencies [0b29da7]
- Updated dependencies [5f66694]
- Updated dependencies [ac7c7eb]
  - @lambdaorm/lib@3.15.0
  - @lambdaorm/base@3.11.1
  - @lambdaorm/client@0.10.13

### 1.9.1

#### Patch Changes

- Updated dependencies [bdbb432]
  - @lambdaorm/lib@3.14.0

### 1.9.0

#### Minor Changes

- 664671b: `lambdaorm push --allow-destructive` and `lambdaorm migrate --list | --to <version>` (docs/MIGRATIONS.md).

#### Patch Changes

- Updated dependencies [5f7ae4a]
- Updated dependencies [5f7ae4a]
- Updated dependencies [55ab035]
- Updated dependencies [55ab035]
- Updated dependencies [664671b]
- Updated dependencies [664671b]
  - @lambdaorm/base@3.11.0
  - @lambdaorm/lib@3.13.0
  - @lambdaorm/client@0.10.12

### 1.8.0

#### Minor Changes

- 4996771: `lambdaorm build` writes `queries.ts` next to `model.ts` when the schema has `application.queries`: the type of the
  result of each query, the one of its parameters, and a typed method that runs it (docs/RESULT_TYPES.md).
- 2da3500: `lambdaorm seed -s <stage>` and `lambdaorm push --seed` (docs/SEED.md): insert the data the stage starts with, the rows
  that aren't there yet.

#### Patch Changes

- Updated dependencies [4996771]
- Updated dependencies [4996771]
- Updated dependencies [b18265a]
- Updated dependencies [b18265a]
- Updated dependencies [15a625e]
- Updated dependencies [15a625e]
- Updated dependencies [2da3500]
- Updated dependencies [2da3500]
  - @lambdaorm/base@3.10.0
  - @lambdaorm/lib@3.12.0
  - @lambdaorm/client@0.10.11

### 1.7.2

#### Patch Changes

- Updated dependencies [1ef679f]
- Updated dependencies [1ef679f]
- Updated dependencies [060d103]
- Updated dependencies [060d103]
- Updated dependencies [b3edb1a]
- Updated dependencies [b3edb1a]
- Updated dependencies [798f307]
- Updated dependencies [798f307]
  - @lambdaorm/base@3.9.0
  - @lambdaorm/lib@3.11.0
  - @lambdaorm/client@0.10.10

### 1.7.1

#### Patch Changes

- Updated dependencies [ff38499]
  - @lambdaorm/lib@3.10.1

### 1.7.0

#### Minor Changes

- 1f5bfdc: `lambdaorm build --view <name>` generates the model and the repositories of a view: only its entities and properties,
  with its new ones, and repositories that use it. The repositories that `lambdaorm build` generates take a view:
  `new CustomersRepository(stage, orm, view)`.

#### Patch Changes

- 25ebb75: `lambdaorm init` adds the folder of the logs of λORM (`infrastructure.paths.logs`, `logs/` by default: the history of
  the schema, `changes.jsonl` and `schema.hash`) to the `.gitignore` of the workspace, creating it if there is none.
- Updated dependencies [6a4dfa8]
- Updated dependencies [6a4dfa8]
- Updated dependencies [3345fb7]
- Updated dependencies [2a0e720]
  - @lambdaorm/base@3.8.0
  - @lambdaorm/lib@3.10.0
  - @lambdaorm/client@0.10.9

### 1.6.19

#### Patch Changes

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

- Updated dependencies [17d67b0]
- Updated dependencies [93698de]
- Updated dependencies [50d4164]
  - @lambdaorm/base@3.7.0
  - @lambdaorm/lib@3.9.0
  - @lambdaorm/client@0.10.8

### 1.6.18

#### Patch Changes

- 37a1e21: `NodeCodeBuilder`: the code of a domain for Node (model.ts and a repository per entity), as `lambdaorm build -l node`
  writes it, as text. The CLI uses it (the same files as before) and so does the data gateway.
- Updated dependencies [37a1e21]
  - @lambdaorm/base@3.6.0
  - @lambdaorm/client@0.10.7
  - @lambdaorm/lib@3.8.1

### 1.6.17

#### Patch Changes

- Updated dependencies [5edab28]
- Updated dependencies [e7b8ea8]
- Updated dependencies [2923a57]
- Updated dependencies [d1decf3]
- Updated dependencies [8ecbb98]
  - @lambdaorm/lib@3.8.0
  - @lambdaorm/base@3.5.0
  - @lambdaorm/client@0.10.6

### 1.6.16

#### Patch Changes

- Updated dependencies [f81cbee]
  - @lambdaorm/client@0.10.5

### 1.6.15

#### Patch Changes

- Updated dependencies [41bba54]
  - @lambdaorm/base@3.4.0
  - @lambdaorm/lib@3.7.0
  - @lambdaorm/client@0.10.4

### 1.6.14

#### Patch Changes

- Updated dependencies [ffcca6f]
- Updated dependencies [714d30b]
  - @lambdaorm/lib@3.6.0

### 1.6.13

#### Patch Changes

- 67cd58c: READMEs: the one of `@lambdaorm/lib` is about the library (installation, getting started, queries across databases,
  dialects, stages), with the CLI, the Data Gateway, the client and the UI as related projects at the end; no emojis,
  and only the npm and license badges.
- Updated dependencies [67cd58c]
  - @lambdaorm/lib@3.5.6
  - @lambdaorm/base@3.3.4
  - @lambdaorm/client@0.10.3

### 1.6.12

#### Patch Changes

- da5162e: `lambdaorm build` waits for the generation to end, so an error in it is reported and sets the exit code (it ran
  without `await`). `lambdaorm script -u` and the client's `executeScript` say what the data gateway needs to run
  scripts — `scripts.enabled: true` in its configuration and a credential with the `script` permission — instead of
  the former service's `SCRIPT_ENABLED=true`.
- Updated dependencies [8be132e]
- Updated dependencies [da5162e]
- Updated dependencies [d31eee9]
- Updated dependencies [4b7e3dc]
- Updated dependencies [bec918f]
  - @lambdaorm/base@3.3.3
  - @lambdaorm/lib@3.5.5
  - @lambdaorm/client@0.10.2

### 1.6.11

#### Patch Changes

- Updated dependencies [054ba46]
- Updated dependencies [f22f330]
- Updated dependencies [cd0044e]
- Updated dependencies [877dfa7]
- Updated dependencies [9554ac8]
- Updated dependencies [cff14a4]
- Updated dependencies [317b5f5]
- Updated dependencies [0deeb1a]
  - @lambdaorm/lib@3.5.4
  - @lambdaorm/base@3.3.2
  - @lambdaorm/client@0.10.1

### 1.6.10

#### Patch Changes

- Updated dependencies [7f754d1]
  - @lambdaorm/lib@3.5.3

### 1.6.9

#### Patch Changes

- Updated dependencies [49a04a1]
  - @lambdaorm/lib@3.5.2

### 1.6.8

#### Patch Changes

- Updated dependencies [e378532]
  - @lambdaorm/lib@3.5.1

### 1.6.7

#### Patch Changes

- Updated dependencies [3205b48]
  - @lambdaorm/client@0.10.0

### 1.6.6

#### Patch Changes

- Updated dependencies [32397a9]
  - @lambdaorm/lib@3.5.0

### 1.6.5

#### Patch Changes

- f788508: 3xpr 5.3.1: in scripts, an empty list literal (`names = [];`) and a query result indexed directly
  (`orm.execute(…)[0].name`) work.
- Updated dependencies [f788508]
  - @lambdaorm/base@3.3.1
  - @lambdaorm/lib@3.4.1
  - @lambdaorm/client@0.9.4

### 1.6.4

#### Patch Changes

- 7096f5b: `orm.executeScript(script, data, options)`: the script's limits go in its options, with the stage —
  `{ stage, timeout, maxIterations }` (`ScriptOptions extends QueryOptions`, in base). There is no fourth argument any
  more: up to lib 3.3.0 the limits were `executeScript(script, data, options, { timeout, maxIterations })`. The REST service takes them from
  the request's `options` too, never above its own limits (SCRIPT_TIMEOUT_MS, SCRIPT_MAX_ITERATIONS).
- Updated dependencies [7096f5b]
- Updated dependencies [1667900]
  - @lambdaorm/base@3.3.0
  - @lambdaorm/lib@3.4.0
  - @lambdaorm/client@0.9.3

### 1.6.3

#### Patch Changes

- 41a9651: Every command exits with code 1 when it fails (only `fetch` did, on drift). Commands on a service (`-u`) send
  `SERVICE_TOKEN` from the environment as `Authorization: Bearer`, for a service started with a token.
- 407d832: 3xpr 5.3.0. `executeScript(script, data, options, { timeout, maxIterations })`: `maxIterations` limits the loop
  iterations of the script (all loops together; past it the script fails and rolls back), and the timeout now also stops
  the script's loops — a `while (true) {}` no longer blocks the process.
- Updated dependencies [407d832]
- Updated dependencies [91dc97b]
  - @lambdaorm/lib@3.3.0
  - @lambdaorm/base@3.2.2
  - @lambdaorm/client@0.9.2

### 1.6.2

#### Patch Changes

- e4ce3af: 3xpr 5.2.0 in every package (one copy of it). lib builds each Orm's 3xpr instance with the `ExpressionsBuilder` 3xpr
  now exports, instead of importing it from one of its files.
- b22e580: `lambdaorm --version` and `lambdaorm version` print this CLI's version (they printed the version of the project's
  package.json in the current directory, or looked for the old `lambdaorm-cli` package).
- Updated dependencies [e4ce3af]
  - @lambdaorm/base@3.2.1
  - @lambdaorm/lib@3.2.2
  - @lambdaorm/client@0.9.1

### 1.6.1

#### Patch Changes

- Updated dependencies [2dc1ac1]
- Updated dependencies [68faedb]
  - @lambdaorm/lib@3.2.1

### 1.6.0

#### Minor Changes

- 0e683c6: Scripts: several queries in one transaction.

  - client: `orm.executeScript(script, data, options)` calls the service's `POST /script` (the service must run with
    `SCRIPT_ENABLED=true`).
  - cli: new `lambdaorm script` command, with the script inline (`-x`) or in a file (`-f`), its variables in `-d`; local
    with the workspace or on a service with `-u`.

- d16b60a: `stage.push().sentencesBySource()`: the DDL grouped per source (one script per database). cli: `lambdaorm push -o <dir>`
  writes one script per source that changes, `<stage>.<source>.sql` (deterministic names, to rename into a versioned
  migration); `-o` without a folder prints the DDL grouped by source — L19.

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

- Updated dependencies [2ee8930]
- Updated dependencies [0e683c6]
- Updated dependencies [77496b5]
- Updated dependencies [7c18bef]
- Updated dependencies [38e7d3b]
- Updated dependencies [3f3e1cc]
- Updated dependencies [ee1e7ac]
- Updated dependencies [c2be59f]
- Updated dependencies [d16b60a]
- Updated dependencies [e961817]
- Updated dependencies [b1dcd8b]
- Updated dependencies [8b8f470]
- Updated dependencies [907074b]
- Updated dependencies [7c8edd7]
- Updated dependencies [de140f3]
- Updated dependencies [6319468]
  - @lambdaorm/base@3.2.0
  - @lambdaorm/lib@3.2.0
  - @lambdaorm/client@0.9.0

### 1.5.0

#### Minor Changes

- 14d7c93: ci test

#### Patch Changes

- Updated dependencies [14d7c93]
  - @lambdaorm/client@0.8.0
  - @lambdaorm/base@3.1.0
  - @lambdaorm/lib@3.1.0

All notable changes to this project will be documented in this file.

### Versions

### 1.4.9 (2026-03-11)

**Bug Fixes:**

- dependences ([bfb86ad](https://github.com/lambda-orm/lambdaorm-cli/commit/bfb86adb0c9702bab3d4fee05082e577e6463977))
- solve lint fix ([3c97c7e](https://github.com/lambda-orm/lambdaorm-cli/commit/3c97c7ec411955c3203cd87a328234f87952115c))

### [1.4.8](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.7...v1.4.8) (2025-05-31)

### [1.4.7](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.6...v1.4.7) (2025-05-31)

### [1.4.6](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.5...v1.4.6) (2025-05-30)

### [1.4.5](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.4...v1.4.5) (2024-06-01)

### [1.4.4](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.3...v1.4.4) (2024-05-13)

### [1.4.3](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.2...v1.4.3) (2024-05-11)

### [1.4.2](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.1...v1.4.2) (2024-05-11)

### [1.4.1](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.0...v1.4.1) (2024-05-09)

### [1.4.0](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.10...v1.4.0) (2024-05-09)

**Features:**

- show result in stages commands ([3dd4e71](https://github.com/lambda-orm/lambdaorm-cli/commit/3dd4e71487d712defd5e9b16aec23b71ec8cb5c4)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)

### [1.3.10](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.9...v1.3.10) (2024-05-08)

### [1.3.9](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.8...v1.3.9) (2024-05-08)

### [1.3.8](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.7...v1.3.8) (2024-05-08)

### [1.3.7](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.6...v1.3.7) (2024-05-08)

### [1.3.6](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.5...v1.3.6) (2024-05-07)

### [1.3.5](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.4...v1.3.5) (2024-05-07)

### [1.3.4](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.3...v1.3.4) (2024-05-04)

### [1.3.3](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.2...v1.3.3) (2024-05-03)

### [1.3.2](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.1...v1.3.2) (2024-05-02)

### [1.3.1](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.0...v1.3.1) (2024-05-02)

### [1.3.0](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.6...v1.3.0) (2024-05-01)

**Features:**

- add match command ([94ec9d1](https://github.com/lambda-orm/lambdaorm-cli/commit/94ec9d1f8b81f6b4ae4a7409478ad6a2a53b5d17)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)

### [1.2.6](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.5...v1.2.6) (2024-05-01)

### [1.2.5](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.4...v1.2.5) (2024-05-01)

### [1.2.4](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.3...v1.2.4) (2024-05-01)

### [1.2.3](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.2...v1.2.3) (2024-05-01)

### [1.2.2](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.1...v1.2.2) (2024-04-30)

### [1.2.1](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.0...v1.2.1) (2024-04-29)

### [1.2.0](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.1.0...v1.2.0) (2024-04-18)

**Features:**

- add fetch, match, incorporate and introspect commands ([900ce02](https://github.com/lambda-orm/lambdaorm-cli/commit/900ce023968e46fc83e0f297bcdd7c7cc027624c)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)
- add introspect and incorporate ([a6147ee](https://github.com/lambda-orm/lambdaorm-cli/commit/a6147ee02cd2fb5a492da7e5ac6abc4b0595e847)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)

### [1.1.0](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.34...v1.1.0) (2024-04-17)

**Features:**

- adjust for update dependences ([49f4585](https://github.com/lambda-orm/lambdaorm-cli/commit/49f4585d4bf96cb51e0244298e55cb0d45555a08)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)
- update lib local schema ([28e2a3b](https://github.com/lambda-orm/lambdaorm-cli/commit/28e2a3b89c46bb863a4f422bc081a7c4d74baed3)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)

### [0.9.34](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.33...v0.9.34) (2024-04-14)

### [0.9.33](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.32...v0.9.33) (2024-01-01)

**Features:**

- add schema command ([5395a39](https://github.com/lambda-orm/lambdaorm-cli/commit/5395a393ccbe73421b138b861cfe4c9691c502ff)), closes [#223](https://github.com/lambda-orm/lambdaorm-cli/issues/223)

### [0.9.32](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.31...v0.9.32) (2023-12-28)

### [0.9.31](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.30...v0.9.31) (2023-12-28)

### [0.9.30](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.29...v0.9.30) (2023-12-27)

**Bug Fixes:**

- parameters command ([022d635](https://github.com/lambda-orm/lambdaorm-cli/commit/022d635a91817efee93f74cfd432ac5268d238e4)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [0.9.29](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.28...v0.9.29) (2023-12-27)

**Bug Fixes:**

- **plan:** method without await ([ab0e697](https://github.com/lambda-orm/lambdaorm-cli/commit/ab0e697c46bbdc599134bb98905f58df9c9e4eea)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [0.9.28](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.27...v0.9.28) (2023-12-27)

**Bug Fixes:**

- **orm:** solve rest adapter ([38fc82c](https://github.com/lambda-orm/lambdaorm-cli/commit/38fc82c78bf99a604a02c4eb1026c905c1ed807f)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [0.9.27](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.26...v0.9.27) (2023-12-27)

### [0.9.26](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.25...v0.9.26) (2023-12-27)

**Bug Fixes:**

- add url parameter in commands ([10110f1](https://github.com/lambda-orm/lambdaorm-cli/commit/10110f1994a104ca826134ecca864135fd96af67)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [0.9.25](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.24...v0.9.25) (2023-12-26)

**Bug Fixes:**

- solve init and build commands with client ([0ad94fd](https://github.com/lambda-orm/lambdaorm-cli/commit/0ad94fd559a9a7e7ab906e510b409c5aaee4b809)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [0.9.24](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.23...v0.9.24) (2023-12-26)

**Bug Fixes:**

- solve import ([8cc5ecb](https://github.com/lambda-orm/lambdaorm-cli/commit/8cc5ecb91233e98b7789115722103588a7ac42d0)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [0.9.23](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.22...v0.9.23) (2023-12-26)

**Features:**

- refactoring cli ([c3b9b54](https://github.com/lambda-orm/lambdaorm-cli/commit/c3b9b54d2d24220297be6fdc5948ea256300aaf3)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)
- reorganize ([660ef5f](https://github.com/lambda-orm/lambdaorm-cli/commit/660ef5f3d9ffaea4e25a1a6d8073481a6a388c08)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [0.9.22](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.21...v0.9.22) (2023-12-17)

**Features:**

- add usage on readme ([0fbf2e6](https://github.com/lambda-orm/lambdaorm-cli/commit/0fbf2e6b6c4a8d6ff3791144aeaf58095e7db4f6)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.21](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.20...v0.9.21) (2023-12-16)

**Features:**

- **dependencies:** update lambdaorm dependence ([c1cb788](https://github.com/lambda-orm/lambdaorm-cli/commit/c1cb78803072dd81971350a69111f8b03f178c50)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.20](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.19...v0.9.20) (2023-12-16)

**Features:**

- update dependencies ([84fc365](https://github.com/lambda-orm/lambdaorm-cli/commit/84fc36529f4d958215b83290372f9be892e7a311)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.19](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.18...v0.9.19) (2023-12-16)

### [0.9.18](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.17...v0.9.18) (2023-12-02)

### [0.9.17](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.16...v0.9.17) (2023-12-01)

### [0.9.16](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.15...v0.9.16) (2023-12-01)

**Bug Fixes:**

- solve plan command ([770da35](https://github.com/lambda-orm/lambdaorm-cli/commit/770da35fe694142ca506c4cea9f4418cacaaea57)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.15](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.14...v0.9.15) (2023-11-30)

**Bug Fixes:**

- **commands:** duplicate execute name command ([abfd6c6](https://github.com/lambda-orm/lambdaorm-cli/commit/abfd6c632a35d6aac5fb8c366fc73bb42364deda)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.14](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.13...v0.9.14) (2023-11-30)

### [0.9.13](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.12...v0.9.13) (2023-11-29)

**Features:**

- complete wiki and readme ([dc472e0](https://github.com/lambda-orm/lambdaorm-cli/commit/dc472e065664f1ac9be95e68389dcdcb493b629c)), closes [#169](https://github.com/lambda-orm/lambdaorm/issues/169)

### [0.9.12](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.11...v0.9.12) (2023-11-29)

**Features:**

- complete wiki and readme ([d4bb448](https://github.com/lambda-orm/lambdaorm-cli/commit/d4bb44875a398b745dd1daf1cd7cf55e34221d55)), closes [#169](https://github.com/lambda-orm/lambdaorm/issues/169)

### [0.9.11](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.10...v0.9.11) (2023-11-28)

**Bug Fixes:**

- **build:** ignore build composite entity ([e3b402f](https://github.com/lambda-orm/lambdaorm-cli/commit/e3b402ff345d564b80234e19da21622f37259a06)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
- **build:** solve entities name with dot ([9933620](https://github.com/lambda-orm/lambdaorm-cli/commit/9933620495595bb61e400030d8ea907290c8958f)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.10](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.9...v0.9.10) (2023-11-28)

**Features:**

- **deps:** update lambdaorm dependencie ([0f48305](https://github.com/lambda-orm/lambdaorm-cli/commit/0f483055d866c9f538c292bfb2b947037b2ba57a)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.9](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.8...v0.9.9) (2023-11-26)

### [0.9.8](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.7...v0.9.8) (2023-11-26)

### [0.9.7](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.6...v0.9.7) (2023-11-26)

### [0.9.6](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.5...v0.9.6) (2023-11-26)

### [0.9.5](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.4...v0.9.5) (2023-11-23)

**Features:**

- refactorize init and build command and remove update command ([d682324](https://github.com/lambda-orm/lambdaorm-cli/commit/d68232410435d93f395073a60df42dd2e3d03494)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.4](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.3...v0.9.4) (2023-11-22)

**Bug Fixes:**

- solve data path ([60f2f1d](https://github.com/lambda-orm/lambdaorm-cli/commit/60f2f1db0880f9ecb1f59145ad470f1f8553a31c)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.3](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.2...v0.9.3) (2023-11-22)

**Bug Fixes:**

- solve domain path ([767930c](https://github.com/lambda-orm/lambdaorm-cli/commit/767930c7d03d13dab8ce05e6fa43b9bc073cc7a7)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.2](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.1...v0.9.2) (2023-11-22)

### [0.9.1](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.12...v0.9.1) (2023-11-22)

### [0.8.12](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.11...v0.8.12) (2023-11-22)

### [0.8.11](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.10...v0.8.11) (2023-11-22)

### [0.8.10](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.9...v0.8.10) (2023-11-21)

### [0.8.9](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.8...v0.8.9) (2023-11-21)

**Bug Fixes:**

- **lab:** remove client-node lab ([a160a7d](https://github.com/lambda-orm/lambdaorm-cli/commit/a160a7de42f4806c2713471221f2b35a9b4d2e34)), closes [#202](https://github.com/lambda-orm/lambdaorm/issues/202)

### [0.8.8](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.7...v0.8.8) (2023-11-21)

### [0.8.7](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.6...v0.8.7) (2023-11-21)

### [0.8.6](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.5...v0.8.6) (2023-11-21)

### [0.8.5](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.4...v0.8.5) (2023-11-21)

### [0.8.4](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.3...v0.8.4) (2023-11-21)

**Features:**

- **build:** refactorize update and build model ([77e2297](https://github.com/lambda-orm/lambdaorm-cli/commit/77e2297ac03daa2dff6436334a042eeb054d3709)), closes [#202](https://github.com/lambda-orm/lambdaorm/issues/202)
- **build:** refactorize update and build model ([8aabe01](https://github.com/lambda-orm/lambdaorm-cli/commit/8aabe01c62b14dbd20fa65e8c9e3cebe7a9003d7)), closes [#202](https://github.com/lambda-orm/lambdaorm/issues/202)

### [0.8.3](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.2...v0.8.3) (2023-11-15)

### [0.8.2](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.1...v0.8.2) (2023-11-15)

### [0.8.1](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.7.10...v0.8.1) (2023-11-15)

**Features:**

- **syntax:** remove creation of syntax and update model ([4c4c6a8](https://github.com/lambda-orm/lambdaorm-cli/commit/4c4c6a8b6a073601007c193c76dfe1d63e0fe169)), closes [#189](https://github.com/lambda-orm/lambdaorm/issues/189)

### [0.7.10](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.7.9...v0.7.10) (2023-11-09)

**Features:**

- **dependencies:** add dependabot ([4f68120](https://github.com/lambda-orm/lambdaorm-cli/commit/4f6812006a8444610a9ab3fd5d7b982de32ef094)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.7.9](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.7.8...v0.7.9) (2023-11-09)

**Features:**

- **changelog:** define header changelog ([7fd4333](https://github.com/lambda-orm/lambdaorm-cli/commit/7fd433369c788d9985ca74b01094481a032468ad)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)
- **release:** refactoring github workflow ([2789d9c](https://github.com/lambda-orm/lambdaorm-cli/commit/2789d9c5ce71a69a152039ec6ee788cf15191715)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.7.8](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.7.7...v0.7.8) (2023-11-06)

**Features:**

- adjust release workflow ([d3940ab](https://github.com/lambda-orm/lambdaorm-cli/commit/d3940ab6aef744746abe89e170ffa47be3e3ad1f)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### 0.7.7 (2023-11-05)

## Earlier versions (lambdaorm-cli)

### [1.4.8](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.7...v1.4.8) (2025-05-31)

### [1.4.7](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.6...v1.4.7) (2025-05-31)

### [1.4.6](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.5...v1.4.6) (2025-05-30)

### [1.4.5](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.4...v1.4.5) (2024-06-01)

### [1.4.4](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.3...v1.4.4) (2024-05-13)

### [1.4.3](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.2...v1.4.3) (2024-05-11)

### [1.4.2](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.1...v1.4.2) (2024-05-11)

### [1.4.1](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.4.0...v1.4.1) (2024-05-09)

## [1.4.0](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.10...v1.4.0) (2024-05-09)

**Features:**

* show result in stages commands ([3dd4e71](https://github.com/lambda-orm/lambdaorm-cli/commit/3dd4e71487d712defd5e9b16aec23b71ec8cb5c4)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)

### [1.3.10](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.9...v1.3.10) (2024-05-08)

### [1.3.9](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.8...v1.3.9) (2024-05-08)

### [1.3.8](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.7...v1.3.8) (2024-05-08)

### [1.3.7](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.6...v1.3.7) (2024-05-08)

### [1.3.6](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.5...v1.3.6) (2024-05-07)

### [1.3.5](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.4...v1.3.5) (2024-05-07)

### [1.3.4](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.3...v1.3.4) (2024-05-04)

### [1.3.3](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.2...v1.3.3) (2024-05-03)

### [1.3.2](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.1...v1.3.2) (2024-05-02)

### [1.3.1](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.3.0...v1.3.1) (2024-05-02)

## [1.3.0](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.6...v1.3.0) (2024-05-01)

**Features:**

* add match command ([94ec9d1](https://github.com/lambda-orm/lambdaorm-cli/commit/94ec9d1f8b81f6b4ae4a7409478ad6a2a53b5d17)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)

### [1.2.6](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.5...v1.2.6) (2024-05-01)

### [1.2.5](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.4...v1.2.5) (2024-05-01)

### [1.2.4](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.3...v1.2.4) (2024-05-01)

### [1.2.3](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.2...v1.2.3) (2024-05-01)

### [1.2.2](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.1...v1.2.2) (2024-04-30)

### [1.2.1](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.2.0...v1.2.1) (2024-04-29)

## [1.2.0](https://github.com/lambda-orm/lambdaorm-cli/compare/v1.1.0...v1.2.0) (2024-04-18)

**Features:**

* add fetch, match, incorporate and introspect commands ([900ce02](https://github.com/lambda-orm/lambdaorm-cli/commit/900ce023968e46fc83e0f297bcdd7c7cc027624c)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)
* add introspect and incorporate ([a6147ee](https://github.com/lambda-orm/lambdaorm-cli/commit/a6147ee02cd2fb5a492da7e5ac6abc4b0595e847)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)

## [1.1.0](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.34...v1.1.0) (2024-04-17)

**Features:**

* adjust for update dependences ([49f4585](https://github.com/lambda-orm/lambdaorm-cli/commit/49f4585d4bf96cb51e0244298e55cb0d45555a08)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)
* update lib local schema ([28e2a3b](https://github.com/lambda-orm/lambdaorm-cli/commit/28e2a3b89c46bb863a4f422bc081a7c4d74baed3)), closes [#0](https://github.com/lambda-orm/lambdaorm-cli/issues/0)

### [0.9.34](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.33...v0.9.34) (2024-04-14)

### [0.9.33](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.32...v0.9.33) (2024-01-01)

**Features:**

* add schema command ([5395a39](https://github.com/lambda-orm/lambdaorm-cli/commit/5395a393ccbe73421b138b861cfe4c9691c502ff)), closes [#223](https://github.com/lambda-orm/lambdaorm-cli/issues/223)

### [0.9.32](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.31...v0.9.32) (2023-12-28)

### [0.9.31](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.30...v0.9.31) (2023-12-28)

### [0.9.30](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.29...v0.9.30) (2023-12-27)

**Bug Fixes:**

* parameters command ([022d635](https://github.com/lambda-orm/lambdaorm-cli/commit/022d635a91817efee93f74cfd432ac5268d238e4)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [0.9.29](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.28...v0.9.29) (2023-12-27)

**Bug Fixes:**

* **plan:** method without await ([ab0e697](https://github.com/lambda-orm/lambdaorm-cli/commit/ab0e697c46bbdc599134bb98905f58df9c9e4eea)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [0.9.28](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.27...v0.9.28) (2023-12-27)

**Bug Fixes:**

* **orm:** solve rest adapter ([38fc82c](https://github.com/lambda-orm/lambdaorm-cli/commit/38fc82c78bf99a604a02c4eb1026c905c1ed807f)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [0.9.27](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.26...v0.9.27) (2023-12-27)

### [0.9.26](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.25...v0.9.26) (2023-12-27)

**Bug Fixes:**

* add url parameter in commands ([10110f1](https://github.com/lambda-orm/lambdaorm-cli/commit/10110f1994a104ca826134ecca864135fd96af67)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [0.9.25](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.24...v0.9.25) (2023-12-26)

**Bug Fixes:**

* solve init and build commands with client ([0ad94fd](https://github.com/lambda-orm/lambdaorm-cli/commit/0ad94fd559a9a7e7ab906e510b409c5aaee4b809)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [0.9.24](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.23...v0.9.24) (2023-12-26)

**Bug Fixes:**

* solve import ([8cc5ecb](https://github.com/lambda-orm/lambdaorm-cli/commit/8cc5ecb91233e98b7789115722103588a7ac42d0)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)

### [0.9.23](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.22...v0.9.23) (2023-12-26)

**Features:**

* refactoring cli ([c3b9b54](https://github.com/lambda-orm/lambdaorm-cli/commit/c3b9b54d2d24220297be6fdc5948ea256300aaf3)), closes [#224](https://github.com/lambda-orm/lambdaorm/issues/224)
* reorganize ([660ef5f](https://github.com/lambda-orm/lambdaorm-cli/commit/660ef5f3d9ffaea4e25a1a6d8073481a6a388c08)), closes [#223](https://github.com/lambda-orm/lambdaorm/issues/223)

### [0.9.22](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.21...v0.9.22) (2023-12-17)

**Features:**

* add usage on readme ([0fbf2e6](https://github.com/lambda-orm/lambdaorm-cli/commit/0fbf2e6b6c4a8d6ff3791144aeaf58095e7db4f6)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.21](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.20...v0.9.21) (2023-12-16)

**Features:**

* **dependencies:** update lambdaorm dependence ([c1cb788](https://github.com/lambda-orm/lambdaorm-cli/commit/c1cb78803072dd81971350a69111f8b03f178c50)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.20](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.19...v0.9.20) (2023-12-16)

**Features:**

* update dependencies ([84fc365](https://github.com/lambda-orm/lambdaorm-cli/commit/84fc36529f4d958215b83290372f9be892e7a311)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.19](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.18...v0.9.19) (2023-12-16)

### [0.9.18](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.17...v0.9.18) (2023-12-02)

### [0.9.17](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.16...v0.9.17) (2023-12-01)

### [0.9.16](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.15...v0.9.16) (2023-12-01)

**Bug Fixes:**

* solve plan command ([770da35](https://github.com/lambda-orm/lambdaorm-cli/commit/770da35fe694142ca506c4cea9f4418cacaaea57)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.15](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.14...v0.9.15) (2023-11-30)

**Bug Fixes:**

* **commands:** duplicate execute name command ([abfd6c6](https://github.com/lambda-orm/lambdaorm-cli/commit/abfd6c632a35d6aac5fb8c366fc73bb42364deda)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.14](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.13...v0.9.14) (2023-11-30)

### [0.9.13](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.12...v0.9.13) (2023-11-29)

**Features:**

* complete wiki and readme ([dc472e0](https://github.com/lambda-orm/lambdaorm-cli/commit/dc472e065664f1ac9be95e68389dcdcb493b629c)), closes [#169](https://github.com/lambda-orm/lambdaorm/issues/169)

### [0.9.12](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.11...v0.9.12) (2023-11-29)

**Features:**

* complete wiki and readme ([d4bb448](https://github.com/lambda-orm/lambdaorm-cli/commit/d4bb44875a398b745dd1daf1cd7cf55e34221d55)), closes [#169](https://github.com/lambda-orm/lambdaorm/issues/169)

### [0.9.11](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.10...v0.9.11) (2023-11-28)

**Bug Fixes:**

* **build:** ignore build composite entity ([e3b402f](https://github.com/lambda-orm/lambdaorm-cli/commit/e3b402ff345d564b80234e19da21622f37259a06)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)
* **build:** solve entities name with dot ([9933620](https://github.com/lambda-orm/lambdaorm-cli/commit/9933620495595bb61e400030d8ea907290c8958f)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.10](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.9...v0.9.10) (2023-11-28)

**Features:**

* **deps:** update lambdaorm dependencie ([0f48305](https://github.com/lambda-orm/lambdaorm-cli/commit/0f483055d866c9f538c292bfb2b947037b2ba57a)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.9](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.8...v0.9.9) (2023-11-26)

### [0.9.8](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.7...v0.9.8) (2023-11-26)

### [0.9.7](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.6...v0.9.7) (2023-11-26)

### [0.9.6](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.5...v0.9.6) (2023-11-26)

### [0.9.5](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.4...v0.9.5) (2023-11-23)

**Features:**

* refactorize init and build command and remove update command ([d682324](https://github.com/lambda-orm/lambdaorm-cli/commit/d68232410435d93f395073a60df42dd2e3d03494)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.4](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.3...v0.9.4) (2023-11-22)

**Bug Fixes:**

* solve data path ([60f2f1d](https://github.com/lambda-orm/lambdaorm-cli/commit/60f2f1db0880f9ecb1f59145ad470f1f8553a31c)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.3](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.2...v0.9.3) (2023-11-22)

**Bug Fixes:**

* solve domain path ([767930c](https://github.com/lambda-orm/lambdaorm-cli/commit/767930c7d03d13dab8ce05e6fa43b9bc073cc7a7)), closes [#201](https://github.com/lambda-orm/lambdaorm/issues/201)

### [0.9.2](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.9.1...v0.9.2) (2023-11-22)

### [0.9.1](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.12...v0.9.1) (2023-11-22)

### [0.8.12](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.11...v0.8.12) (2023-11-22)

### [0.8.11](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.10...v0.8.11) (2023-11-22)

### [0.8.10](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.9...v0.8.10) (2023-11-21)

### [0.8.9](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.8...v0.8.9) (2023-11-21)

**Bug Fixes:**

* **lab:** remove client-node lab ([a160a7d](https://github.com/lambda-orm/lambdaorm-cli/commit/a160a7de42f4806c2713471221f2b35a9b4d2e34)), closes [#202](https://github.com/lambda-orm/lambdaorm/issues/202)

### [0.8.8](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.7...v0.8.8) (2023-11-21)

### [0.8.7](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.6...v0.8.7) (2023-11-21)

### [0.8.6](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.5...v0.8.6) (2023-11-21)

### [0.8.5](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.4...v0.8.5) (2023-11-21)

### [0.8.4](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.3...v0.8.4) (2023-11-21)

**Features:**

* **build:** refactorize update and build model ([77e2297](https://github.com/lambda-orm/lambdaorm-cli/commit/77e2297ac03daa2dff6436334a042eeb054d3709)), closes [#202](https://github.com/lambda-orm/lambdaorm/issues/202)
* **build:** refactorize update and build model ([8aabe01](https://github.com/lambda-orm/lambdaorm-cli/commit/8aabe01c62b14dbd20fa65e8c9e3cebe7a9003d7)), closes [#202](https://github.com/lambda-orm/lambdaorm/issues/202)

### [0.8.3](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.2...v0.8.3) (2023-11-15)

### [0.8.2](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.8.1...v0.8.2) (2023-11-15)

### [0.8.1](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.7.10...v0.8.1) (2023-11-15)

**Features:**

* **syntax:** remove creation of syntax and update model ([4c4c6a8](https://github.com/lambda-orm/lambdaorm-cli/commit/4c4c6a8b6a073601007c193c76dfe1d63e0fe169)), closes [#189](https://github.com/lambda-orm/lambdaorm/issues/189)

### [0.7.10](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.7.9...v0.7.10) (2023-11-09)

**Features:**

* **dependencies:** add dependabot ([4f68120](https://github.com/lambda-orm/lambdaorm-cli/commit/4f6812006a8444610a9ab3fd5d7b982de32ef094)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.7.9](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.7.8...v0.7.9) (2023-11-09)

**Features:**

* **changelog:** define header changelog ([7fd4333](https://github.com/lambda-orm/lambdaorm-cli/commit/7fd433369c788d9985ca74b01094481a032468ad)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)
* **release:** refactoring github workflow ([2789d9c](https://github.com/lambda-orm/lambdaorm-cli/commit/2789d9c5ce71a69a152039ec6ee788cf15191715)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### [0.7.8](https://github.com/lambda-orm/lambdaorm-cli/compare/v0.7.7...v0.7.8) (2023-11-06)

**Features:**

* adjust release workflow ([d3940ab](https://github.com/lambda-orm/lambdaorm-cli/commit/d3940ab6aef744746abe89e170ffa47be3e3ad1f)), closes [#176](https://github.com/lambda-orm/lambdaorm/issues/176)

### 0.7.7 (2023-11-05)
