# Performance

λORM is meant to cost little over the driver of each database: a query is compiled once, the database does all the work
it can, relations are read with one query per level, never one per row, and the result is built in one pass. This page
explains what makes it fast, shows what was measured, and lists the options that change it.

The figures come from two labs that anyone can run (see [Measure it yourself](#measure-it-yourself)) and are those of
`@lambdaorm/lib` 7.1. They are medians of three runs on one machine (Node 24, the databases in Docker on the same
host): they compare λORM with itself, before and after a change, and the engines under the same λORM. They are not a
promise of what each engine gives in production.

## At a glance

| What | Measured |
| --- | --- |
| A read by its key (PostgreSQL, one at a time) | **0.2 ms** p50, ~2 600 queries per second |
| The same, 50 at a time | ~8 100 queries per second, p99 9 ms, **no new connection** |
| A page of 10 000 employees with four includes (~120 000 rows, 15 MB of JSON) | **0.55 s** |
| A page of 50 000 employees with four includes (~600 000 rows, 77 MB) | 2.7 s, 704 MB of heap |
| Bulk insert of 100 000 rows (PostgreSQL) | **0.78 s** |
| Bulk insert of 10 000 rows (SQL Server) | **0.17 s** |
| The first 1 000 rows of a read of 10 000 with `executeStream` | **7–14 ms**, the memory of one batch |
| A read of more than `maxRows` rows | an error in 2–12 ms, before the rows are built |

## What makes it fast

### A query is compiled once

A query (a lambda or its text) is parsed, checked against the domain and turned into the sentences of each source
once. The compiled query is kept in a cache keyed by its text, its stage, its view and the version of the functions,
so the next execution only binds its values: a hit costs about **1 µs**.

- The values always travel as **parameters**, never inside the sentence: `Customers.filter(p => p.id == id)` is one
  compiled sentence for every `id` and every caller. The [context](schema/Context.md) of who runs the query is a
  parameter too, so a row filter by tenant doesn't multiply the compilations.
- The caches keep at most 10 000 entries each and drop the least recently used one: a client that writes its values
  as literals can't make them grow without end.
- The compiled query is frozen and shared, not copied in each execution.

Write the values as variables (`p.id == id` with `{ id: 10 }`), not as literals (`p.id == 10`), so that every
execution hits the cache.

### The database does the work

Filters, joins, grouping, aggregates, sorting and pages go into the SQL of each engine, or into the aggregation pipeline
of MongoDB: λORM doesn't bring rows to filter or sort them in memory. Only a query that sorts or groups by fields of
[another source](queries/CrossSource.md) is solved partly in memory, and then it brings at most `maxRows` rows and
pushes the sort and the page down to the database whenever it can. [`orm.plan`](queries/Metadata.md) shows the
sentence of each source and what runs in memory, without running the query.

### One query per relation, never one per row

An [include](queries/Include.md) reads the keys of the level above with an `IN`: a page of 10 000 orders with their
customer and their lines is three queries, not 20 001 (the "N+1" problem of many ORMs). Many keys are split into
chunks (at most 999 on Oracle, 7 000 on the others).

The rows of each include are put under their parents in **linear time**, with an index of the children by the keys of
their parent (also keys of several fields): merging 10 000 parents with 100 000 children takes 18 ms.

### Includes in parallel, one sentence at a time per connection

Out of a transaction, the includes of a query run at the same time, each on a connection of its own when the pool has
one free at that moment, so the latency of several includes is about that of the slowest one. λORM never waits for a
connection to do it (no deadlock with a full pool): when none is free, the include runs after the first one, on the
connection of the execution. A connection never gets a second sentence while one is running. This applies to
PostgreSQL, the only driver that says whether its pool has a free connection; on the other engines the includes run one
after the other.

### Pools of connections

An execution takes a connection from the pool of its source and gives it back when it ends: no TCP handshake, login
nor session start per query. A transaction keeps its connection until the commit or the rollback; a connection that
broke, or that was left in a transaction, is closed instead of going back to the pool.

| Engine | Pool | Default size |
| --- | --- | --- |
| PostgreSQL | a `pg.Pool` per source | `max: 10`; a client connects within `connectionTimeoutMillis` (10 s) |
| MySQL, MariaDB | the pool of mysql2 | that of mysql2 (`connectionLimit: 10`) |
| SQL Server | a pool of λORM over tedious (which has none) | `max: 10`, an idle one closes after 30 s |
| Oracle | the pool of oracledb, with a queue in order of arrival | `poolMax: 10`, `queueTimeout: 60 s` |
| MongoDB | one `MongoClient` per source, shared | its `maxPoolSize` |
| SQLite (SQLjs) | in the process: no connection | — |

With PostgreSQL, the pool took a read by its key from 8 ms to 0.3 ms: most of those 8 ms were opening a connection. With
SQL Server it went from 421 to 1 780 queries per second. The Oracle queue gives a connection to the one that waited
first (oracledb let a request that arrived just then take it): with 50 queries at a time, the p99 went from 45 to 9 ms.
See [Connections and pools](schema/Engines.md#connections-and-pools) for the options.

### Prepared statements on PostgreSQL

Each sentence goes with a name, so each client of the pool prepares it once and then only sends its values: Postgres
doesn't parse nor plan it again (about 20 µs less per sentence). At most 200 per client. If a table changes after a
client prepared a sentence on it (a migration), λORM runs it again without a name. `preparedStatements: false` in the
connection turns it off, for a column whose values are so uneven that a generic plan would be worse.

### Reading values fast

- On PostgreSQL a `DATE` and a `TIMESTAMP` are read by their digits instead of parsing an ISO text (about three times
  faster), and the parsers of the types belong to the pools of λORM, not to the global `pg.types`: another use of `pg`
  in the same process keeps its own.
- `exactNumbers: true` gives a `BIGINT`, a `NUMERIC` and a `MONEY` as their exact text, for whoever needs more than the
  53 bits of a JavaScript number (see [Engines](schema/Engines.md#types)).
- `textDates: true` (since `@lambdaorm/lib` 7.2.0) gives a `DATE` as its text, `"1996-03-13"`, without parsing it: a
  date has no time nor zone, and as JSON it is about seven times cheaper than a `Date` (a million rows with three dates:
  2.7 → 0.4 s).

### Results built for the JavaScript engine

The result is built in one pass, by copying each row without the fields λORM uses to join the includes and without
the properties `null`, `""` and `[]` ([Null and empty values](queries/Select.md#null-and-empty-values)). It never uses
`delete`, which turns an object into a slow dictionary in V8: the page of 50 000 employees with four includes became
17 % faster and takes 30 % less memory, and its `JSON.stringify` 13 % less time. Leaving out the empty properties also
makes the JSON smaller.

### Bulk writes

[`bulkInsert`](queries/BulkInsert.md) compiles the defaults, the constraints and the checks of the view once and
evaluates them on each row, and sends the rows in few sentences, always as parameters:

| Engine | How the rows travel |
| --- | --- |
| PostgreSQL | `INSERT … SELECT * FROM unnest($1::type[], …)`: one parameter per column, the array of its values, without the limit of 65 535 parameters |
| SQL Server | `INSERT … SELECT … FROM OPENJSON(@rows)`: the rows as one JSON parameter; with an identity, each row gets its id |
| MySQL, MariaDB, Oracle, SQLite | a `VALUES` of many rows per chunk |
| MongoDB | `insertMany` |

100 000 rows on PostgreSQL went from 2.1 to 0.78 s; 10 000 on SQL Server from 4.3 to 0.17 s. A `Date` is written with
the formats of each dialect, without a date library. With a point, a vector or an array column, PostgreSQL and SQL Server
use `VALUES` as the other engines.

### Memory bounded by design

- **`maxRows`** (an option of `orm.execute`): a read without a page asks the database for `maxRows + 1` rows at most,
  and more than `maxRows` is a `TooManyRowsError`, raised before the rows are built and never a silent cut. The
  [Data Gateway](data-gateway/Security.md#roles) passes the `maxRows` of each role, so no client can ask for a whole
  table by mistake.
- **`orm.executeStream`** gives the rows of a read in batches, with a cursor of the database: the memory is that of one
  batch, and the first batch arrives before the whole result is read. A read of 2.8 million salaries through the Data
  Gateway gave its first byte in 55 ms and kept the process at ~850 MB, where a whole read peaked at 2.4 GB.
  Since `@lambdaorm/lib` 7.1.3 several streams with includes at once no longer block the pool: on PostgreSQL and
  MongoDB the includes of each batch run on the connection of the cursor, and on MySQL, MariaDB, SQL Server and Oracle
  a stream takes a second connection only when the pool has one free.

See [Large reads](queries/Select.md#large-reads).

### Observability that costs what you ask for

[Traces](schema/Observability.md) are a span per expression and per sentence, and trace rules decide which ones are
recorded (`write || durationMs > 500`). Without the `observability` section of the schema there are no traces nor
metrics.

## Measurements

### PostgreSQL: λORM alone

The neondatabase lab: Postgres 17 with the `employees` database of Neon (300 024 employees, 2.8 million salaries,
443 308 titles). λORM from its source, without the Data Gateway. Before: `@lambdaorm/lib` 7.0.1; after: the changes of
7.1.

| Query | 7.0.1 | 7.1 |
| --- | --- | --- |
| `Employees.filter(p => p.id == id).include(p => p.titles)`, one at a time | 117 per second, p50 8 ms | **2 593 per second, p50 0.2 ms** |
| The same, 10 at a time | 839 per second, p50 12 ms | **6 314 per second, p50 1.2 ms** |
| The same, 50 at a time | 1 251 per second, p99 58 ms | **8 136 per second, p99 9.1 ms** |
| New connections to Postgres for 50 queries | 50 | **0** |
| A page of 10 000 employees with salaries, departments, managed departments and titles | 719 ms | **546 ms** |
| The same, 50 000 employees | 3.1 s, heap 1 041 MB | **2.7 s, heap 704 MB** |
| A page of 100 employees with four includes, p50 | 9.7 ms | **7.3 ms** |
| Bulk insert of 100 000 rows | 2.1 s | **0.78 s** |

The page of 10 000 employees with four includes took **12 s** in 7.0.0: the merge of the includes was quadratic. With
the linear merge of 7.0.1 it took 0.64 s.

### Six engines

The engines lab: the same model (customers, orders and their lines) and the same queries on the six engines, in Docker
on one machine, with `@lambdaorm/lib` 7.1.

| Query | PostgreSQL | MySQL | MariaDB | SQL Server | Oracle | MongoDB |
| --- | --- | --- | --- | --- | --- | --- |
| A read by its key, one at a time (per second) | 3 449 | 3 782 | 4 414 | 1 800 | 3 177 | 1 050 |
| The same, 50 at a time (per second) | 11 581 | 7 934 | 8 554 | 4 286 | 7 305 | 2 964 |
| The same, 50 at a time, p99 | 5.9 ms | 7.7 ms | 7 ms | 15.6 ms | 9 ms | 41.8 ms |
| Bulk insert of 10 000 customers | 194 ms | 265 ms | 104 ms | 226 ms | 386 ms | 350 ms |
| Bulk insert of 2 000 orders with 10 000 lines | 218 ms | 152 ms | 88 ms | 267 ms | 143 ms | 204 ms |
| A page of 10 000 customers | 31 ms | 29 ms | 26 ms | 55 ms | 117 ms | 104 ms |
| 2 000 orders with their lines and customer | 43 ms | 38 ms | 39 ms | 102 ms | 114 ms | 83 ms |
| `updateAll` of 2 000 rows | 14 ms | 14 ms | 8 ms | 11 ms | 8 ms | 17 ms |

What the 7.1 changes gave on each engine:

| Engine | Change | Before | After |
| --- | --- | --- | --- |
| SQL Server | a pool of connections | 421 reads by key per second | 1 780 |
| SQL Server | bulk insert with `OPENJSON` | 10 000 rows in 4.3 s | 0.17 s |
| MongoDB | `push` creates the index of the primary key | 248 reads by key per second | 969 |
| Oracle | a queue in order of arrival, `poolMax` 10 | p99 of 50 at a time: 45 ms | 9 ms |
| PostgreSQL | a pool, prepared statements, faster dates, results without `delete`, `unnest` | see the table above | |

### Through the Data Gateway

The same PostgreSQL queries through the [Data Gateway](data-gateway/index.md) (HTTP, its authentication and its
worker), with the same gateway on both sides and only λORM changing:

| Query | λORM 7.0.1 | λORM 7.1 |
| --- | --- | --- |
| A read by its key, one at a time | 106 per second, p50 9.3 ms | **795 per second, p50 1.1 ms** |
| The same, 50 at a time | 1 086 per second, p99 77 ms | **4 376 per second, p99 23 ms** |
| A page of 10 000 employees with four includes (15 MB) | 616 ms | **485 ms** |
| The same, 50 000 employees (77 MB) | 3.0 s | **2.3 s** |

## Tuning

| Option | Where | Default | What it changes |
| --- | --- | --- | --- |
| `max`, `idleTimeoutMillis`, `connectionTimeoutMillis` | the `connection` of a PostgreSQL source | 10, 10 s (pg), 10 s | the size of the pool, when an idle client closes, how long a connect may take |
| `preparedStatements` | the `connection` of a PostgreSQL source | `true` | prepared statements |
| `exactNumbers` | the `connection` of a PostgreSQL source | `false` | `BIGINT`, `NUMERIC` and `MONEY` as exact text |
| `textDates` | the `connection` of a PostgreSQL source | `false` | `DATE` as its text `YYYY-MM-DD` |
| `max`, `idleTimeoutMillis` | the `connection` of a SQL Server source | 10, 30 s | the size of the pool, when an idle connection closes |
| `poolMax`, `queueTimeout` | the `connection` of an Oracle source | 10, 60 s | the size of the pool, how long a request waits for a connection |
| `connectionLimit` | the `connection` of a MySQL or MariaDB source | 10 (mysql2) | the size of the pool |
| `maxPoolSize` | the `connection` of a MongoDB source (in the URL) | that of the driver | the size of the pool |
| `maxRows` | `orm.execute(query, data, { maxRows })` | no limit | the most rows of a read |
| `batchSize` | `orm.executeStream(query, data, { batchSize })` | 1 000 | the rows of each batch |
| `chunkSize` | `orm.execute(query, data, { chunkSize })` | depends on the engine | the rows of each sentence of a bulk insert |
| `infrastructure.crossSource.maxRows` | the schema | 10 000 | the most rows a query across sources brings to memory |
| trace rules | `infrastructure.observability` | every sentence, when traces are on | which spans are recorded |

Some advice:

- **Give the pool the size the database can take.** Several processes (or Data Gateway workers) each have their own
  pool: their sum must stay below the connections of the database.
- **Page, limit or stream big reads.** A page (`.page(1, 100)`) is read and sent by the database; `maxRows` protects
  against a read that would bring too much; `executeStream` keeps the memory of a batch for an export.
- **Use variables, not literals.** Each distinct text is a compilation and an entry of the cache.
- **Use `bulkInsert` for loads**, not one `insert` per row.
- **Index what you filter by.** λORM writes the filter as it is; the indexes of the schema
  (`indexes` of each entity) are created by `push`.
- **Look at the plan.** `orm.plan(query)` shows the sentences before they run.

## Limits

- **A Node process runs JavaScript in one thread.** While it builds and serializes a very large result, it doesn't
  answer other queries: a page of 50 000 employees with four includes holds the process for about a second. Read big
  results with `executeStream` or by pages, and give heavy loads processes of their own; the Data Gateway can run
  several workers per schema (`runtime.workers`), so one heavy query doesn't hold the rest.
- **Serializing a huge result costs more than reading it.** `JSON.stringify` of the 77 MB of the page of 50 000 takes
  about 1.5 s of its 2.7 s.
- **SQLite runs inside the process** (sql.js): no network, but its file is read and written whole.
- **A REST or gRPC source** has the speed of its API, and `executeStream` reads it whole and gives it in batches.

## Measure it yourself

Both labs are in the [core repository](https://github.com/lambda-orm/core), under `packages/lib/src/dev/labs`, and need
Docker:

```bash
cd packages/lib
# PostgreSQL with the employees database of Neon (the first time it downloads and restores it)
npm run lab:neondatabase:up
npm run lab:neondatabase:test
npm run lab:neondatabase:down

# the six engines
npm run lab:engines:up
npm run lab:engines:bench
npm run lab:engines:down
```

Each run writes its figures in a `results/<date>.json` of its lab. Every version of `@lambdaorm/lib` is measured there
before it is published. See [Labs](labs/index.md).
