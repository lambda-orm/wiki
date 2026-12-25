# dgw: schema and stages {#schema}

The work on a schema goes to the `management` port of the gateway (`--admin-url`), with a session
([`dgw login`](index.md#sessions), or in a pipeline the API key or the token, which opens one for the command). The
gateway does it: it edits the `lambdaORM.yaml` of the workspace, runs the commands of λORM on the databases of a stage
as jobs, and keeps their result. Each one needs an action of the credential in that schema (`config.write`, `ddl`,
`stage.import`…): [Security](../../data-gateway/Security.md#permissions).

| Flag | |
| --- | --- |
| `--admin-url` | the URL of management (`DATA_GATEWAY_ADMIN_URL`, or `adminUrl` of the profile) |
| `--schema` | the route of the schema (`DATA_GATEWAY_SCHEMA`); by default, the path of `--url`: with `--url http://localhost:9291/lab` it is `lab` |
| `--stage` | the stage of a command (by default, the `default` stage of the schema) |

## The workspaces {#workspaces}

A workspace is the folder of a schema in the gateway: its `lambdaORM.yaml`, its `.env`, its state.

| Command | |
| --- | --- |
| `schema list` | the workspaces of the gateway: their route, state and version |
| `schema create <route>` | creates a workspace under `orm.workspacePath` and serves its schema (the action `schema.admin`) |
| `schema delete <route> --confirm <route>` | moves a workspace to `.trash` and stops serving its schema; nothing is deleted |

| `schema create` flag | |
| --- | --- |
| `--name`, `--description` | the name and the description of the schema, for people |
| `--template` | the template of the new schema (`empty`) |
| `--copy-of <route>` | a copy of another schema |
| `--dialect`, `--connection-var` | together: a source of that dialect ([the dialects](#dialects)) whose connection is `${VAR}`, in the stage `default`; the value of `VAR`, if dgw has it in its environment, goes to the `.env` of the workspace |
| `--source` | the name of that source (default `main`) |

```sh
dgw schema list -o table
dgw schema create shop --name Shop --description "The shop"
NORTHWIND_DB=postgres://… dgw schema create northwind --dialect PostgreSQL --connection-var NORTHWIND_DB
dgw schema create shop/v2 --copy-of shop
dgw schema delete shop --confirm shop
```

### The dialects {#dialects}

The values of `--dialect`, the `dialect` of a source:

| Kind | Dialects |
| --- | --- |
| Relational SQL (server) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`, `DB2`\*, `DB2zOS`\*, `DB2iSeries`\*, `Informix`\*, `Firebird`\*, `MaxDB`\*, `Virtuoso`\*, `CrateDB` |
| Relational SQL in the cloud | `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analytical / data warehouse | `Greenplum`, `Exasol`\*, `Vertica`\*, `Teradata`\*, `SapHana`\*, `Netezza`\*, `Databricks`\*, `Ocient`\*, `Kylin`\* |
| Embedded | `SQLite` (alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`\*, `Derby`\*, `Access`\*, `Dbf`\* |
| Distributed columnar (CQL) | `Cassandra`\*, `ScyllaDB`\* |
| Time series, with SQL | `TimescaleDB`, `GreptimeDB`, `DolphinDB`\* |
| Time series, over HTTP | `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream`\* |
| Documents, with the MongoDB protocol | `MongoDB`, `FerretDB`, `CosmosDB`\* (its MongoDB API) |
| Documents, over HTTP | `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Key-value | `Redis`, `Valkey`, `Etcd` |
| Text search | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc` |

\* In development: see [the state of each dialect](../../schema/Engines.md#dialects).

## The lambdaORM.yaml {#file}

`dgw schema file` reads and writes the `lambdaORM.yaml` of a schema whole
([the definition of a schema](../../schema/SchemaDefinition.md)):

| Command | |
| --- | --- |
| `schema file get [-f <file>]` | its text, to stdout or a file; its version goes to stderr and is remembered (`versions.yaml`, next to the profiles) for `put` |
| `schema file put -f <file>` | writes it if the gateway still has the version read (the action `config.write`); `-f -` reads stdin |
| `schema file validate [-f <file>]` | the issues of a `lambdaORM.yaml`, with their line (exit 1 with any); by default `./lambdaORM.yaml` |

`put` takes the version of the last `get` of that schema, or `--if-version <version>`; `--force` writes over whatever
there is. If the file changed in the gateway since it was read (by the IDE, another person, a `pull`), nothing is
written: dgw prints the diff (`-` what is there, `+` the file) and exits with 1.

```sh
dgw schema file get -f lambdaORM.yaml --schema northwind
vi lambdaORM.yaml
dgw schema file validate -f lambdaORM.yaml
dgw schema file put -f lambdaORM.yaml --schema northwind
```

## An element of the lambdaORM.yaml {#patch}

Instead of the whole file, an element by its path: the names from the root, with dots
(`domain.entities.Products.properties.price`), or as a JSON list when a name has a dot
(`'["domain","entities","Products"]'`). The value is JSON or YAML: the argument, `@file` or `-`. The gateway changes only
that element, keeping the rest of the file and its comments.

| Command | |
| --- | --- |
| `schema set <at> <value>` | sets an element |
| `schema add <at> <value>` | adds an item to a list (an entity, a property, a source…) |
| `schema remove <at>` | removes an element |
| `schema rename <at> <name>` | renames an element (an entity, a property, a source…) and what points to it |
| `schema references <at>` | what uses an element: what removing it would leave pointing to nothing |

`--expected <value>` (on `set`, `remove`, `rename`) is the element as it was read: if it is another now, nothing
changes and dgw exits with 1.

```sh
dgw schema add domain.entities '{name: Products, primaryKey: [id], properties: [{name: id, type: integer}]}' --schema shop
dgw schema add domain.entities.Products.properties '{name: description, type: string, length: 200}'
dgw schema set domain.entities.Products.properties.price '{name: price, type: decimal, precision: 10}'
dgw schema set application @application.yaml
dgw schema references domain.entities.Products
dgw schema rename domain.entities.Products Items
dgw schema remove domain.entities.Items.properties.description
```

## The variables {#variables}

The variables of a workspace are the ones its schema names (`${NORTHWIND_DB}`) and its `.env` defines: dgw shows their
names, never their values.

| Command | |
| --- | --- |
| `schema variables` | the variables: the ones its schema names and the ones its `.env` defines |
| `schema variables set NAME[=value]…` | sets variables of the `.env`; a `NAME` alone takes its value from the environment of dgw, so it stays out of the history of the shell; the schema reloads with them |
| `schema variables remove NAME…` | removes variables of the `.env` |

```sh
dgw schema variables --schema northwind -o table
NORTHWIND_DB=postgres://… dgw schema variables set NORTHWIND_DB
dgw schema variables set LOG_LEVEL=debug
dgw schema variables remove OLD_DB
```

How a schema uses variables: [Environment variables](../../schema/SchemaDefinition-EnvironmentVariables.md).

## The commands of a stage {#commands}

The commands of λORM on the databases of a stage run in the gateway as jobs. What each one does:
[Schema synchronization](../../schema/SchemaSynchronization.md).

| Command | What it does | Action | Preview |
| --- | --- | --- | --- |
| [`push`](#push) | brings the databases of the stage to the schema | `ddl` (`destructive` with `--allow-destructive`) | yes |
| [`pull`](#pull) | brings what the databases have to the `lambdaORM.yaml` | `config.write` | yes |
| [`fetch`](#fetch) | what the databases have that the schema doesn't, and the other way round | | no |
| [`read`](#read) | what λORM reads of the databases: tables, columns, keys, relations | `infrastructure.read` | no |
| [`drop`](#drop) | drops the tables of the stage | `ddl` | yes |
| [`import`](#import-export) | imports data into the stage | `stage.import` | yes |
| [`export`](#import-export) | exports all the data of the stage | `stage.export` (`workbench.write` with `--save`) | no |
| [`introspect`](#introspect) | puts in the `lambdaORM.yaml` the entities of some data, and creates their tables | `config.write`, `ddl` | yes |
| [`incorporate`](#introspect) | as `introspect`, and imports the data | `config.write`, `ddl`, `stage.import` | yes |
| [`migrate`](#migrate) | the migrations of the stage (`--list`), or goes back to one (`--to`) | `ddl` | `--to` |
| [`seed`](#seed) | imports the seed files of the stage | `stage.import` | yes |
| [`test`](#test) | runs the tests of the functions and scripts of the schema | `config.write` | no |
| [`jobs [id]`](#jobs) | the last jobs of the schema, or one with its result | | |

### The preview and the confirmation {#preview}

A command that changes something asks the gateway first what it would do: the sentences it would run (and which ones
can lose data), the diff of the `lambdaORM.yaml`, the rows by entity, the seed files, the migrations to undo. dgw prints
that preview to stderr and asks `Run push on the stage default of lab? [y/N]`. With nothing to do, it says
`nothing to do` and runs nothing.

| Flag | |
| --- | --- |
| `--yes`, `-y` | runs it without asking (a pipeline) |
| `--dry-run` | prints the preview (with `-o json`, as the gateway gives it) and runs nothing |
| `--wait` | if the schema is running another command, waits for it to finish instead of failing |
| `--source` | only this source of the stage (`push`, `pull`, `fetch`, `drop`) |
| `--entities a,b` | only these entities, or tables of the database (`push`, `pull`, `fetch`, `drop`) |

Without a terminal and without `--yes`, a command with a preview exits with 2. Without `-o` (nor an `output` in the
profile, nor `DGW_OUTPUT`), dgw says in words what the job did; with `-o json` (`yaml`, `table`…) it prints the result
of the gateway, for a script. A job that failed says which sentence, where and why, and dgw exits with 1.

```text
$ dgw push
push on the stage default:
-- source test
CREATE TABLE IF NOT EXISTS Countries (name VARCHAR(80) NOT NULL ,iso3 VARCHAR(3) NOT NULL ,CONSTRAINT Countries_PK PRIMARY KEY (iso3));
…
Run push on the stage default of lab? [y/N] y
✓ pushed on the stage default of lab: 5 sentences run in 47 ms
  ✓ create table Countries
  ✓ add addUk Countries_UK
  ✓ create table States
  ✓ add addUk States_UK
  ✓ add foreign key States_country_FK
```

### push {#push}

Creates and alters the tables, indexes and keys of the databases of the stage as the schema says, and keeps the model
of the stage in the state of the workspace. A sentence that can lose data (dropping a column, narrowing a type) is
marked in the preview and is run only with `--allow-destructive` (the action `destructive`).

```sh
dgw push
dgw push --stage prod --yes --allow-destructive
dgw push --entities Orders,OrderDetails --dry-run -o json
```

[Push](../../schema/SchemaSynchronization-Push.md).

### pull {#pull}

Brings what the databases of the stage have to the `lambdaORM.yaml`: the entities in the domain, their columns in the
mapping. The preview is the diff of the file; the gateway writes only what changed, keeping its comments, and leaves
the model of the stage in its state (a `push` after it has nothing to do). `--keep` keeps the entities, properties and
relations the databases don't have.

```sh
dgw pull
dgw pull --entities customers,orders --keep
```

[Pull](../../schema/SchemaSynchronization-Pull.md).

### fetch {#fetch}

The differences between the databases of the stage and the schema, by entity. It exits with 1 when they differ and 0
when they are the same: a check for a pipeline that a database didn't drift from its schema.

```sh
dgw fetch; echo "exit code: $?"
dgw fetch --source main -o json
```

[Fetch](../../schema/SchemaSynchronization-Fetch.md).

### read {#read}

What λORM reads of the databases of the stage: by table, its columns with their type and length, its keys and its
relations, written as a mapping. `--source` reads one source (every source of the stage by default).

```sh
dgw read -o yaml > mapping.yaml
dgw read --source main --stage prod -o yaml
```

### drop {#drop}

Drops the tables of the stage. dgw asks to write the name of the stage; `--confirm <stage>` gives it (a pipeline).

```sh
dgw drop --confirm default
dgw drop --stage dev --confirm dev
```

### import and export {#import-export}

`dgw export` writes all the data of the stage to stdout, as `import` takes it; `--save` also keeps it in `data/` of the
workspace. `dgw import -d <data>` loads it (JSON, `@file` or `-`); its preview is the rows by entity.

```sh
dgw export > default-export.json
dgw export --stage prod --save > data.json
dgw import -d @default-export.json
dgw import -d @stage1-export.json --stage stage2 --yes
```

Between two stages: `dgw export --stage stage1 > data.json && dgw import -d @data.json --stage stage2`. The same over the
data port, without a session: [`dgw stage export|import`](Data.md#stage).

### introspect and incorporate {#introspect}

`dgw introspect -d <data> -n <entity>` reads some data (a JSON object or a list, `@file` or `-`) and puts in the
`lambdaORM.yaml` the entities it infers, with their properties, keys and relations, and creates their tables; the data
itself is not imported. `dgw incorporate` does the same and also imports the data. `-n` names the entity of the data.
The preview shows the diff of the `lambdaORM.yaml`, the rows of each entity and the sentences.

```sh
dgw introspect -d @countries.json -n Countries
dgw incorporate -d @countries.json -n Countries --yes
```

[Introspect](../../schema/SchemaSynchronization-Introspect.md),
[Incorporate](../../schema/SchemaSynchronization-Incorporate.md).

### migrate {#migrate}

`dgw migrate --list` lists the migrations of the stage, the newest first (version, source, status). `--to <version>`
goes back to that version: the preview shows the sentences that undo each migration; `--allow-destructive` runs those
that can lose data.

```sh
dgw migrate --list -o table
dgw migrate --to 261210120000 --yes
```

[Migrations](../../schema/SchemaSynchronization-Migrations.md).

### seed {#seed}

Imports the seed files of the stage (`stages[].seed` of the schema); the preview lists the files.

```sh
dgw seed --stage dev
```

[Seed](../../schema/SchemaSynchronization-Seed.md).

### test {#test}

Runs the tests of the functions and scripts of the schema, on the dialects of the stage, and says which passed and
which failed (exit 1 with a failure). `-f` takes only these functions, namespaces or projects. A script of a project
is blocked until its tests pass.

```sh
dgw test
dgw test -f Crm.fullName,Crm --stage dev
dgw test -f Shop.renameCustomer --stage default
```

### jobs {#jobs}

Each command of a stage is a job of the gateway, kept in the state of the workspace. `dgw jobs` lists the last ones of
the schema; `dgw jobs <id>` gives one with its result.

```sh
dgw jobs -o table
dgw jobs 7c1e… -o yaml
```
