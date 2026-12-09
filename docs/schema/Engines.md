# Engines

This page lists the differences between the database engines supported by λORM. Read it when you choose an engine, move a model from one engine to another, or run the same model on several engines.

λORM runs the same queries and stage commands on PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, MongoDB and SQLite (dialect `SQLjs`, with [sql.js](https://www.npmjs.com/package/sql.js)).
The same model gives the same results on every engine, except for the differences below.
These differences are checked by the [engines lab](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/engines), which runs the same tests on PostgreSQL 17, MySQL 8.4, MariaDB 11.4, SQL Server 2022, Oracle 23 Free and MongoDB 7; SQLite is checked by the unit tests of `@lambdaorm/lib` on a real sql.js.

The drivers are dependencies of your application: `pg`, `mysql2`, `tedious`, `oracledb`, `mongodb` and `sql.js`. MongoDB runs on the driver `mongodb` 7 (since `@lambdaorm/lib` 6.1.1, also MongoDB Atlas `$vectorSearch`), and 4.x keeps working; the CLI installs `mongodb` 7.9.1 and `mysql2` 3.26.1. Under Jest, the driver 7 needs `node --experimental-vm-modules` (it loads `os` with a dynamic `import()`): without it the server rejects the connection with "Missing required sub-document 'driver' in the client metadata document".

A REST API can also be a source, with the dialect `Http`: see [A REST API as a source](HttpSource.md). And a gRPC API, with the dialect `Grpc`: see [A gRPC API as a source](GrpcSource.md).

## Summary

| | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | SQLite (SQLjs) | MongoDB |
| --- | --- | --- | --- | --- | --- | --- |
| string without `length` | `TEXT` | `VARCHAR(80)` | `VARCHAR(80)` | `VARCHAR2(80)` | `VARCHAR(80)` | — |
| `json` | `JSONB` | `JSON` | `NVARCHAR(MAX)` | `CLOB` | `JSON` (text) | native |
| `text` | `TEXT` | `TEXT` | `TEXT` | `CLOB` | `TEXT` | string |
| `point` | `geography` (PostGIS) | `POINT` | `geography` | `SDO_GEOMETRY` (Spatial) | `TEXT`, no geo functions | GeoJSON |
| `vector` | `vector` (pgvector) | MariaDB 11.7 only | SQL Server 2025 | Oracle 23ai | no | Atlas (`$vectorSearch`) |
| `''` (empty string) | `''` | `''` | `''` | **NULL** | `''` | `''` |
| `upsert()` | yes | yes | yes (`MERGE`) | yes (`MERGE`) | yes | not yet (clear error) |
| `update().include()` of a composite relation | yes | yes | yes | yes | yes | yes (children are embedded) |
| composite children | own table | own table | own table | own table | own table | embedded in the parent's document |
| push / fetch of columns | yes | yes | yes | yes | yes; a column's type or nullability can't be changed | schemaless: the collections, and the fields the model doesn't have |
| unique key | constraint | constraint | constraint | constraint | unique index | — |
| foreign keys | yes | yes | yes | yes | not created | — |
| column rename (`previousMapping`) | `RENAME COLUMN` | `RENAME COLUMN` | `sp_rename` | `RENAME COLUMN` | `RENAME COLUMN` | — |
| `hash(x)` / `hash(x, key)` | yes / yes (`pgcrypto`) | yes / no | yes / no | yes / no | no / no | no / no |
| transactions | yes | yes | yes | yes | yes | needs a replica set |
| pool of connections | `pg.Pool` | mysql2 | λORM's | oracledb | in the process | `MongoClient` |
| bulk insert | `unnest` | `VALUES` | `OPENJSON` | `VALUES` | `VALUES` | `insertMany` |
| `executeStream` cursor | `DECLARE CURSOR` | row stream | row stream | result set | read whole | aggregation cursor |

## Types

- **String without length**: unbounded (`TEXT`) only on PostgreSQL; on the other engines it is `VARCHAR(80)`. Set `length` for longer values, or `dbType` in the property mapping.
- **json**: objects and lists are written and read as such on every engine; the column type changes (see the table). A path inside it (`p.meta.address.city`) can be read, filtered and written on every engine.
- **text**: `TEXT`, and `CLOB` on Oracle. It is a string in the expressions: a text that looks like a date comes back as it was written (since `@lambdaorm/lib` 6.1.0).
- **point**: a GeoJSON point on every engine that has it. PostgreSQL needs PostGIS (`CREATE EXTENSION postgis`); Oracle needs Spatial (the `slim` images of Oracle Free do not have it), and push does not create its spatial index. SQL Server and Oracle measure `distance` on the ellipsoid, so their meters differ a little from the other engines. SQLite stores the point as text but has none of the functions (`distance`, `within`, `inside`).
- **vector**: PostgreSQL with pgvector, MariaDB 11.7, SQL Server 2025 and Oracle 23ai. MySQL, SQLite and MongoDB without Atlas do not have it; on MongoDB Atlas a nearest-neighbor query is `$vectorSearch` (see [Vectors](../queries/JsonVectorsPoints.md#vectors)). `innerProduct` is not available on MariaDB.
- **dateTime**: PostgreSQL writes it with milliseconds and offset, so a `timestamptz(3)` column (`dbType`) keeps the exact instant. On the other engines the precision depends on the column type (`DATETIME` keeps at least the seconds).
- **boolean** and **json** on SQLite are stored as `0`/`1` and text, and come back as the model has them.
- **BIGINT, NUMERIC and MONEY on PostgreSQL**: they come as numbers, which lose precision beyond 2^53 or with many
  decimals. `exactNumbers: true` in the `connection` of the source gives them as the exact text Postgres writes
  (`"12345678901234567890"`, `"1234.56"`), for money or ids of 64 bits. A `MONEY` is read with its currency and its
  separators (`$1,234.56`, `1.234,56 €`); before `@lambdaorm/lib` 7.1.0 it was `NaN`.
- **DATE on PostgreSQL**: it comes as a `Date` of its day in UTC. `textDates: true` in the `connection` of the source
  gives it as the text Postgres writes (`"1996-03-13"`), cheaper to give as JSON; a `TIMESTAMP` is still a `Date`, and
  writing or filtering with the text works with and without it (since `@lambdaorm/lib` 7.2.0).
- **Empty string**: `''`, `0` and `false` are values, never NULL. Oracle is the exception: it has no empty string and stores `''` as NULL, so a value written as `''` comes back as `null` and a filter `p.email == ""` finds nothing.

See [Property types](SchemaDefinition.md#property-types) and [JSON, vectors and points](../queries/JsonVectorsPoints.md).

## Writes

- `update` and `delete` return the number of affected rows on every engine.
- [`upsert()`](../queries/Insert.md#upsert) uses `ON CONFLICT … DO UPDATE` on PostgreSQL and SQLite, `ON DUPLICATE KEY UPDATE` on MySQL and MariaDB, and `MERGE` on SQL Server and Oracle (from @lambdaorm/lib 3.5.0). On MongoDB it fails with a "not supported yet" error.
- [`update().include()` of a composite relation](../queries/Update.md#update-an-aggregate-composite-relation) inserts, updates and deletes the children with upsert, so it has the same support. On MongoDB the composite children are embedded in the parent's document, so the update replaces them there.
- An `autoIncrement` key is `AUTO_INCREMENT` on MySQL and MariaDB, `IDENTITY` on SQL Server, and the rowid on SQLite (an `INTEGER` primary key).
- [`bulkInsert`](../queries/BulkInsert.md) sends each value as a parameter on every engine. Since `@lambdaorm/lib` 7.1.0 PostgreSQL sends one parameter per column, the array of its values (`INSERT … SELECT * FROM unnest($1::type[], …)`), and SQL Server the rows as one JSON parameter (`OPENJSON`), typed as the columns in the database; with a point, a vector or an array column both use `VALUES`, within the parameters the engine accepts (65535 and 2000). See [Performance](../Performance.md#bulk-writes).

## Masking

The mask functions of the [views](Views.md#mask-functions) (`mask`, `maskLeft`, `maskRight`, `maskEmail`) are translated to every engine. `hash(x)` (SHA-256) exists on PostgreSQL, MySQL, MariaDB, SQL Server and Oracle; `hash(x, key)` (HMAC) only on PostgreSQL, with `pgcrypto`. Where a function is missing, the query fails when it is compiled, instead of being computed in memory.

## Stage commands

- `push` and `fetch` compare tables, columns, keys and indexes on every SQL engine; `fetch` compares the foreign keys, the unique key and the indexes by their columns.
- `read()` gives the native type of each column in `dbType`, as the engine names it (on PostgreSQL the short name: `varchar`, `int4`, `timestamptz`, `bpchar`), its length and, when the type has them, `precision` and `scale` (Oracle's `NUMBER(19,4)` → 19 and 4; PostgreSQL's `timestamp` → 6, MySQL's `datetime` → 0, SQL Server's `datetime2(3)` → 3; an integer, a text, Oracle's `DATE` and SQL Server's `datetime` have none).
- `read()` gives each mapping, in `dbSchema`, the schema of the database it read: `current_schema()` on PostgreSQL, the database on MySQL, MariaDB and MongoDB, `SCHEMA_NAME()` on SQL Server and the current schema on Oracle; SQLite has none (since `@lambdaorm/lib` 6.1.0).
- MySQL and MariaDB read the primary and unique keys of each table in their order, and create, read and drop indexes; a lone unique index of an entity without `uniqueKey` reads back as its `uniqueKey`, because there a unique index is a unique constraint. Oracle reads and drops its normal indexes.
- On SQLite, an `INTEGER PRIMARY KEY` is the rowid, which numbers itself: `pull` works whether or not the model declares it `autoIncrement`.
- `push` changes the type, length or nullability of a column with the syntax of each engine: `MODIFY` with the whole definition on MySQL and MariaDB (it keeps `AUTO_INCREMENT`), `ALTER COLUMN` with the type and the nullability on SQL Server, `ALTER COLUMN … SET DATA TYPE` / `SET NOT NULL` on PostgreSQL, and `MODIFY` on Oracle.
- SQLite does not add constraints to an existing table nor change a column: the unique key is a unique index, foreign keys are not created (SQLite does not check them by default), and changing the type or the nullability of a column is a clear error. Push reads its structure from `sqlite_master`.
- PostgreSQL reads the type of `geography` and `vector` columns, so a second push or a fetch finds no difference in them.
- On MongoDB, `push` of a new collection creates the unique index of its primary key, `<collection>_PK` (since
  `@lambdaorm/lib` 7.1.0; not when the key is mapped to `_id`, which has its own), so a read by the key doesn't scan
  the collection. A collection pushed before needs it once:
  `db.<collection>.createIndex({ <key>: 1 }, { name: '<collection>_PK', unique: true })`.
- MongoDB is schemaless: its fields are whatever its documents have. `read()` gives the fields of each collection, and `fetch` reports the ones the model doesn't have.

See [Push](SchemaSynchronization-Push.md) and [Fetch](SchemaSynchronization-Fetch.md).

## Connections and pools

Since `@lambdaorm/lib` 7.1.0 every engine with a server keeps its connections in a pool: an execution takes one and
gives it back when it ends, and a transaction keeps its own until the commit or the rollback. A connection that broke,
or that was left in a transaction, is closed instead of going back to the pool. The options go in the `connection` of
the source, next to those of the driver:

| Engine | Pool | Options (default) |
| --- | --- | --- |
| PostgreSQL | a `pg.Pool` per source | `max` (10), `idleTimeoutMillis` (10 s), `connectionTimeoutMillis` (10 s; `0` no limit), `preparedStatements` (`true`), `exactNumbers` (`false`), `textDates` (`false`) and the other options of `pg.Pool` |
| MySQL, MariaDB | the pool of mysql2 | `connectionLimit` (10) and the other options of `createPool` |
| SQL Server | a pool of λORM (tedious has none) | `max` (10), `idleTimeoutMillis` (30 s) |
| Oracle | the pool of oracledb, with a queue in order of arrival | `poolMax` (10), `queueTimeout` (60 s; `0` no limit) and the other options of `createPool` |
| MongoDB | one `MongoClient` per source, shared by its executions | `maxPoolSize` and the other options in the `url` |
| SQLite (SQLjs) | in the process: no pool | — |

```yaml
sources:
  - name: Crm
    dialect: PostgreSQL
    connection:
      host: ${PG_HOST}
      user: ${PG_USER}
      password: ${PG_PASSWORD}
      database: crm
      max: 20
      connectionTimeoutMillis: 5000
```

- **PostgreSQL**: a client connects within `connectionTimeoutMillis`, 10 s when the connection doesn't say it (pg's
  default is no limit: a connect stalled by the network kept every execution behind it waiting forever; since
  `@lambdaorm/lib` 7.1.1). Each sentence is a prepared statement (at most 200 per client); if a table changed after a
  client prepared a sentence on it, λORM runs it again without a name. The session is in UTC (`-c TimeZone=UTC` goes
  with the `options` of the connection). The includes of a query run in parallel on free connections of the pool.
- **Oracle**: a connection given back goes to the request that waited first, and `queueTimeout` applies to that queue.
  `orm.end()` closes the pool, so the process can exit.
- **SQL Server**: at most `max` connections live between executions; an idle one closes after `idleTimeoutMillis`.

Several processes each have their own pools: keep the sum of their sizes below the connections the database accepts.
See [Performance](../Performance.md).

## Transactions

- On every SQL engine a transaction uses one connection per source and commits or rolls back source by source (there is no two-phase commit).
- SQLite has real transactions (`BEGIN`, `COMMIT`, `ROLLBACK`). All its connections share the same database in memory, which is read from the file when the first connection opens and written to it at each write out of a transaction, at each commit and when the ORM ends (`orm.end()`).
- MongoDB transactions need a replica set.
- An Http or Grpc source has no rollback: inside a transaction its writes wait for the commit, which it does before the databases (see [A REST API as a source](HttpSource.md)).
