# Performance {#performance}

λORM and the Data Gateway are written in **Rust**: one binary, on all the cores, without a garbage collector. They are
meant to cost little over the driver of each database: a query is compiled once, the database does all the work it
can, relations are read with one query per level, never one per row, and a large read goes as a stream with the
memory of one batch. This page explains what makes it fast, shows what was measured and how to measure it yourself,
and how to tune it.

## What makes it fast {#what-makes-it-fast}

### A query is compiled once {#compiled-once}

A query is parsed, checked against the domain and turned into the sentences of each source once. The compiled query is
kept in a cache keyed by its text, its stage, its view and the version of the functions, so the next execution only
binds its values. The cache keeps at most 1 000 compiled queries: a client that writes its values as literals can't
make it grow without end.

- The values always travel as **parameters**, never inside the sentence: `Customers.filter(p => p.id == id)` is one
  compiled query for every `id` and every caller. The [context](schema/Context.md) of who runs the query is a
  parameter too, so a row filter by tenant doesn't multiply the compilations.
- On PostgreSQL each sentence is prepared once per connection and then only its values are sent: the database
  doesn't parse nor plan it again. `preparedStatements: false` in the connection turns it off.

Write the values as variables (`p.id == id` with `{ "id": 10 }`), not as literals (`p.id == 10`), so that every
execution hits the cache.

### The database does the work {#the-database-does-the-work}

Filters, joins, grouping, aggregates, sorting and pages go into the SQL of each engine, or into the aggregation pipeline
of MongoDB: λORM doesn't bring rows to filter or sort them in memory. Only a query that sorts or groups by fields of
[another source](queries/CrossSource.md) is solved partly in memory, and then it brings at most
`infrastructure.crossSource.maxRows` rows (10 000 by default). [`plan`](queries/Metadata.md) shows the sentence of each
source, without running the query.

### One query per relation, never one per row {#one-query-per-relation}

An [include](queries/Include.md) reads the keys of the level above in one sentence (an `IN`, or `= ANY($1)` on
PostgreSQL): a page of 10 000 orders with their customer and their lines is three sentences, not 20 001 (the "N+1"
problem). Many keys are split into chunks (at most 999 on Oracle, 7 000 on the others). The rows of each level are
put under their parents with an index by the keys of the parent, in linear time.

Each level drops the fields it used to join while its rows still have one owner: a part or a supplier shared by
thousands of lines is never copied to remove a field.

An include of one (a line's part, an order's customer) reads each key once per query: the children it already read are
kept in memory for that read, so a part shared by thousands of lines across chunks, batches of a stream or levels is
read and decoded once. The cache lives as long as the read and holds at most `includeCacheSize` children (200 000 by
default, `0` turns it off); when it is full it stops storing and the read goes on as without it. On the TPC-H lab, a
page of 50 000 customers with their nation and their orders, each with its lines and their part, dropped from 14.9 s to
9.2 s with the same answer byte by byte.

### The reads of a level in parallel {#parallel-reads}

Out of a transaction, the chunks of ids of a level run on the connection of the query and on up to two more that the
pool has free at that moment, from 1 000 parent rows on (PostgreSQL). λORM never waits for a connection to do it, and
always leaves one free, so a full pool doesn't block. On PostgreSQL, a read of 2 000 rows or more is decoded on another
thread, so the reads of a level use other cores. In a transaction, everything runs on its connection.

### Pools of connections {#pools}

A source has a pool of connections: no TCP handshake, login nor session start per query. A transaction keeps its
connection until the commit or the rollback.

| Engine | Pool | Default size |
| --- | --- | --- |
| PostgreSQL | a pool per source; `connectionTimeoutMillis` (10 s) to connect | `max: 10` |
| MySQL, MariaDB | a pool per source | `connectionLimit: 10` |
| SQL Server | a pool per source | `max: 10` |
| Oracle | a pool of sessions per source | 10 |
| MongoDB | one client per source, with the pool of the driver | that of the driver |
| SQLite | a file of the workspace | — |

See [Connections and pools](schema/Engines.md#connections-and-pools) for the options of each engine.

### Bulk writes {#bulk-writes}

[`bulkInsert`](queries/BulkInsert.md) compiles the defaults, the constraints and the checks of the view once and
evaluates them on each row, and sends the rows in few sentences, always as parameters:

| Engine | How the rows travel |
| --- | --- |
| PostgreSQL | `COPY … FROM STDIN BINARY` when no generated id has to come back; otherwise `INSERT … SELECT * FROM unnest($1::type[], …)`: one parameter per column, the array of its values |
| SQL Server | `INSERT … SELECT … FROM OPENJSON(@rows)`: the rows as one JSON parameter; with an identity, each row gets its id |
| MySQL, MariaDB, Oracle, SQLite | a `VALUES` of many rows per chunk |
| MongoDB | `insertMany` |

With a point, a vector or an array column, PostgreSQL and SQL Server use `VALUES` as the other engines.

### Memory bounded by design {#memory-bounded-by-design}

- **`maxRows`.** A read without a page asks the database for `maxRows + 1` rows at most, and more than `maxRows` is
  an error, raised before the rows are built and never a silent cut. The gateway takes the `maxRows` of the role of
  the caller ([Security](data-gateway/Security.md#roles)), so no client can ask for a whole table by mistake.
- **Streaming.** A read in streaming (NDJSON over REST, `query.stream` over WebSocket, the streams of the clients)
  gives its rows in batches (1 000 by default, `batchSize` up to 10 000). On PostgreSQL it reads with a cursor of the
  database: the memory is that of one batch, and the first batch arrives before the rest is read; the includes of each
  batch run on the connection of the cursor. On the other engines the read is brought whole before the first batch.
- **From the rows to the answer.** The gateway writes the rows of a read straight from the values of λORM to the bytes
  of the JSON, without an intermediate tree; in streaming it serializes each batch in a task of its own while λORM
  reads the next one.
- **The allocator.** The gateway uses mimalloc, which frees a large result faster than the allocator of the system.

See [Large reads](queries/Select.md#large-reads).

### Many requests at once {#concurrency}

Every schema runs in one process, on an asynchronous runtime over all the cores: a large read takes one thread while
the small queries of other callers go on in others. A read by its key is one trip to the database plus the work of the
gateway.

## Measurements {#measurements}

The figures come from labs anyone can run. They are measured on one machine (an Intel i7-14700HX, 28 threads, the
databases in Docker on the same host): they show orders of magnitude, not what each database gives in production.

### TPC-H: nested includes {#tpc-h}

λORM on the TPC-H database of the [TPC-H lab](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch) at scale
factor 1 (PostgreSQL, a pool of 10). The best of 7 rounds after warming up:

| Query | Rows | Time |
| --- | --- | --- |
| `Customers.include(p => [p.orders.include(q => q.lineItems.include(r => [r.part.include(s => s.partSupps), r.supplier])), p.nation]).page(1, 1000)` | 1 000 customers, 274 242 read | 408–414 ms |
| `LineItems.include(r => r.part.include(s => s.partSupps)).page(1, 40000)` | 40 000 | 307–320 ms |
| `Orders.include(q => q.lineItems).page(1, 10000)` | 10 000 | 85–91 ms |
| `PartSupps.page(1, 150000)` | 150 000 | 116 ms |
| `LineItems.page(1, 40000)` | 40 000 | 74–75 ms |

The first query with `.page(1, 10000)`, 10 000 customers with their orders, lines, parts and suppliers (2.7 million
rows read, 690 MB of NDJSON), takes **5.3 s** through the Data Gateway, end to end, in streaming.

### Java: the client, JPA and Hibernate {#jpa-and-hibernate}

Three ways to read the same PostgreSQL from Java, with the same queries: λORM with its common
[client](clients/java/index.md), λORM with its [JPA provider](clients/java/Jpa.md), both over HTTP through the Data Gateway,
and Hibernate straight to the database. TPC-H at scale factor 1, in milliseconds, the median after warming up: less is
better.

| Query | What it reads | Client | JPA provider | Hibernate | Client / Hibernate | JPA / Hibernate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Reads** |  |  |  |  |  |  |
| `read.find` | 500 orders, one call each, by their key | 115 | 126 | 10.9 | 10.6× | 11.6× |
| `read.rows.1k` | 1 000 lines with their 16 columns | 8.6 | 15.7 | 3.3 | 2.6× | 4.8× |
| `read.rows.10k` | 10 000 lines with their 16 columns | 79.2 | 131 | 31.7 | 2.5× | 4.1× |
| **Heavy queries** |  |  |  |  |  |  |
| `read.rows.100k` | 100 000 lines with their 16 columns | 718 | 1 592 | 498 | 1.4× | 3.2× |
| `read.columns.100k` | 100 000 lines with 3 columns | 117 | 143 | 30.3 | 3.9× | 4.7× |
| `read.stream.1m` | 1 000 000 lines with their 16 columns, by batches | 3 671 | 12 886 | 3 271 | 1.1× | 3.9× |
| **Groups** |  |  |  |  |  |  |
| `group.pricing` | Q1 of TPC-H: 10 totals of 5 900 000 lines, in 4 groups | 1 291 | 1 322 | 1 288 | 1.0× | 1.0× |
| `group.join` | the sales of a year by the nation of the supplier: 5 tables, 5 groups | 2 244 | 2 246 | 2 230 | 1.0× | 1.0× |
| `group.many` | the totals of the customers with 10 orders or more: some 77 000 groups | 487 | 522 | 433 | 1.1× | 1.2× |
| **Joins** |  |  |  |  |  |  |
| `join.detail` | 20 000 lines with columns of 6 tables, in flat rows | 138 | 140 | 77.5 | 1.8× | 1.8× |
| `join.filter` | the lines of a month, a segment and a brand: the filters are of other tables | 76.8 | 76.9 | 63.3 | 1.2× | 1.2× |
| `join.top` | Q3 of TPC-H: the 10 orders not sent yet with the highest revenue | 200 | 211 | 201 | 1.0× | 1.0× |
| **Includes** |  |  |  |  |  |  |
| `include.one` | 10 000 orders with their customer | 76.3 | 129 | 37.2 | 2.1× | 3.5× |
| `include.many` | 10 000 orders with their 40 000 lines | 386 | 622 | 218 | 1.8× | 2.8× |
| `include.lazy` | 500 orders, and the lines of each when they are used (LAZY) | 20.7 | 49.9 | 18.9 | 1.1× | 2.6× |
| `include.lazy.batch` | the same, and Hibernate with default_batch_fetch_size = 50 | 19.6 | 51.1 | 8.7 | 2.3× | 5.9× |
| **Includes of many levels** |  |  |  |  |  |  |
| `deep.chain` | 10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one | 253 | 353 | 94.6 | 2.7× | 3.7× |
| `deep.tree.100` | 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000 objects | 72.7 | 118 | 40.4 | 1.8× | 2.9× |
| `deep.tree.1k` | 1 000 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 130 000 objects | 620 | 1 337 | 379 | 1.6× | 3.5× |
| `deep.five` | 20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels | 264 | 420 | 156 | 1.7× | 2.7× |

Many calls at the same time: a mix of 5 small queries from several threads of one program. **Calls per second: more is
better.**

| Threads | Client | JPA provider | Hibernate | Client: p50 / p95 | JPA: p50 / p95 | Hibernate: p50 / p95 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 071 | 800 | 4 322 | 0.6 / 2.9 ms | 0.7 / 4.1 ms | 0.1 / 1.0 ms |
| 8 | 4 212 | 2 066 | 10 487 | 0.9 / 5.4 ms | 1.3 / 11.1 ms | 0.2 / 2.3 ms |
| 32 | 3 598 | 1 796 | 8 668 | 5.4 / 41.3 ms | 11.1 / 58.5 ms | 1.3 / 9.6 ms |
| 128 | 3 547 | 1 854 | 8 528 | 25.8 / 83.9 ms | 79.6 / 164.8 ms | 1.8 / 76.2 ms |

What it shows:

- **Hibernate is the fastest in almost all**: it has no gateway in the middle and maps the rows in the process. With λORM
  they also travel as JSON to the program.
- **When the database does the work, the three take the same**: the groups and `join.top`, from 1.0 to 1.2 times.
- **The common client** takes from 1.4 to 2.7 times as long as Hibernate in the includes and in the reads of 10 000 and
  100 000 complete rows (1.1 in `include.lazy`), and 1.1 times in streaming.
- **A request costs more than a statement**: 0.23 ms per read by its key against 0.02 ms, 11 times. One query that brings
  the 500 rows pays it once. WebSocket lowers it: in an earlier measurement with JPA (2026-12-12) it
  halved the time of 500 `find`.
- **JPA adds up to 2.6 times the time of the client** when it reads entities, and 1.2 at most with `SELECT NEW`, joins and
  groups. It doesn't stream: the answer is complete before the first row (3.2 GB of memory for a million, against 344 MB of
  the client).
- **The trips**: with the `LAZY` lines of 500 orders Hibernate sends 504 statements by default, JPA 12 requests and the client
  one. Here, on one machine, a statement hardly waits; with a network to the database each one is a round trip.
- **Concurrency**: Hibernate answers 2.4 to 2.5 times the calls of the client from 8 threads on. The limit there is the program,
  that uses its 2 CPUs in the three; the gateway doesn't reach 2 of its 4.

The conditions: gateway 9.44.0, Java client 0.11.0, JPA provider 0.4.0 (`lambdaorm.gateway.lazyToOne=true`), Hibernate
7.4.18, Java 21, PostgreSQL 17. The program has 2 CPUs and 4 GB, the gateway and the database 4 CPUs and 4 GB each, on their
own cores, and 10 connections to the database in both cases. Every result is checked against DuckDB. Times vary between
runs: differences under 20 % say nothing. The queries, the memory, the CPU and how to run it are in the
[lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java).

## Measure it yourself {#measure-it-yourself}

The TPC-H lab is in the [Data Gateway repository](https://github.com/lambda-orm/data-gateway), under `lab/tpch`, and
needs Docker and Node.js (`pnpm install` at the root of the repository):

```bash
cd lab/tpch
npm run up && npm run setup:tpch -- --sf 1    # PostgreSQL 17 on 127.0.0.1:55440 and TPC-H at scale factor 1
# the gateway, on the configuration of the lab (http on 19894)
docker run --rm --network host -v "$PWD/../..:/repo" \
  -e DATA_GATEWAY_CONFIG_PATH=/repo/lab/tpch/data-gateway.config.yaml -e TPCH_SF=1 \
  -e DATA_GATEWAY_HTTP_PORT=19894 -e DATA_GATEWAY_MCP_HTTP_PORT=19895 \
  -e DATA_GATEWAY_MANAGEMENT_PORT=19896 -e DATA_GATEWAY_WEBSOCKET_PORT=19897 \
  flaviorita/data-gateway:9.7.0
```

and, from another terminal, the query in streaming:

```bash
time curl -s -X POST http://127.0.0.1:19894/tpch/execute -o /dev/null \
  -H 'Content-Type: application/json' -H 'Accept: application/x-ndjson' \
  -d '{"query": "Customers.include(p => [p.orders.include(q => q.lineItems.include(r => [r.part.include(s => s.partSupps), r.supplier])), p.nation]).page(1, 10000)"}'
```

`setup:tpch -- --sf 10` loads scale factor 10 (15 million orders, 60 million lines; ~10 minutes, ~25 GB).

The Java comparison is in [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java): `./start --wait` in `test/comparison/java`.
See [Labs](labs/index.md).

## Tuning {#tuning}

| Option | Where | Default | What it changes |
| --- | --- | --- | --- |
| `max`, `connectionTimeoutMillis` | the `connection` of a PostgreSQL source | 10, 10 s | the size of the pool, how long a connect may take |
| `preparedStatements` | the `connection` of a PostgreSQL source | `true` | prepared statements |
| `connectionLimit` | the `connection` of a MySQL or MariaDB source | 10 | the size of the pool |
| `max` | the `connection` of a SQL Server source | 10 | the size of the pool |
| `maxRows` | the role of the caller, or the options of a query | no limit | the most rows of a read |
| `batchSize` | the options of a read in streaming | 1 000 | the rows of each batch (up to 10 000) |
| `chunkSize` | the options of a query | depends on the engine | the rows of each sentence of a bulk insert, the ids of each sentence of an include |
| `includeCacheSize` | the options of a read | 200 000 | the children of includes of one kept in memory during a read (`0`: off) |
| `infrastructure.crossSource.maxRows` | the schema | 10 000 | the most rows a query across sources brings to memory |

Some advice:

- **Give the pool the size the database can take.** Several replicas of the gateway each have their pools: their sum
  must stay below the connections of the database.
- **Page, limit or stream big reads.** A page (`.page(1, 100)`) is read and sent by the database; `maxRows` protects
  against a read that would bring too much; a stream keeps the memory of a batch for an export.
- **Use variables, not literals.** Each distinct text is a compilation and an entry of the cache.
- **Use `bulkInsert` for loads**, not one `insert` per row.
- **Index what you filter by.** λORM writes the filter as it is; the indexes of the schema (`indexes` of each entity)
  are created by `push`.
- **Look at the plan.** `plan` shows the sentences before they run. The [trace](queries/Select.md#the-trace-of-an-execution) of an execution (`options.trace`) shows how long each one took, its rows and the wait for a connection.
- **Prefer WebSocket for many small calls.** The connection stays open: in the JPA lab, a `find` one at a time costs
  half of what it costs over HTTP.

## Limits {#limits}

- **A request costs more than a statement**: HTTP or WebSocket, JSON, the authorization. Read many rows per request
  (a page, an include) rather than one at a time.
- **A huge result costs memory**: read it in streaming or by pages.
- **Streaming with a cursor is of PostgreSQL**: on the other engines a read in streaming is brought whole before its
  first batch, so page it.
- **A REST or gRPC source** has the speed of its API.
