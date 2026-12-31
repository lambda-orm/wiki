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

### The clients and the ORMs of each language {#clients-and-orms}

The same queries on the same PostgreSQL, with the client of λORM in each language, through the Data Gateway, and with
the ORMs a program would use in its place, straight to the database. The page of each language has its results query
by query and how each query is written.

| Variant | What it is | The way of a query |
| --- | --- | --- |
| λORM | the client of λORM for the language: it sends the query, a text, and reads the answer into the objects of the program | program → HTTP → Data Gateway → PostgreSQL |
| JPA of λORM (Java) | the JPA provider of λORM: entities and JPQL, as with Hibernate, over the gateway | program → HTTP → Data Gateway → PostgreSQL |
| λORM as a library (Rust) | the engine of λORM inside a Rust program, as one more ORM: the same queries, without the gateway | program → PostgreSQL |
| ORM | the ORM a program of that language would use in its place | program → PostgreSQL |

The data are the ones of [TPC-H](https://www.tpc.org/tpch/), the model of a wholesaler: the customers place orders,
each order has some 4 lines, and each line is of a part and of a supplier. The customers and the suppliers are of a
nation, and the nation of a region.

| Type of query | What it is | What it shows |
| --- | --- | --- |
| Reads | one call for each row, or a few rows | what each call costs: the way through the gateway weighs the most here |
| Heavy queries | 100 000 rows, and 1 000 000 by batches | how fast the rows are decoded and turned into objects |
| Groups | totals: the database does the work | that the sentence is as good as the one of the ORM |
| Joins | flat rows with columns of several tables | reports and lists: columns of the related entities, without their objects |
| Includes | entities with one relation | how the children are read: in one query, in a few, or in one per parent |
| Includes of many levels | entities with relations of 4 and 5 levels | a whole document, as a screen or an API needs it |

Measured on 2026-12-31 with the published versions of the gateway, 9.52.1, and of the clients: the ones of each client
are [in its page](clients/index.md).

How many times the time of the ORM λORM takes: **less than 1 is that λORM is faster**. In the last column, how many
times its calls per second: there **more is better**.

| Language | Which | Reads | Heavy queries | Groups | Joins | Includes | Includes of many levels | Calls per second, 32 at once |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Java](clients/java/Comparison.md) | λORM / Hibernate | 1.0× | 0.4× | 1.0× | 1.0× | 0.4× | 0.6× | 1.3× |
| [Java](clients/java/Comparison.md) | JPA of λORM / Hibernate | 1.2× | 0.6× | 1.0× | 1.1× | 0.7× | 0.8× | 1.3× |
| [Node.js](clients/node/Comparison.md) | λORM / Prisma | 0.8× | 0.4× | 1.0× | 0.9× | 0.3× | 0.6× | 4.5× |
| [Node.js](clients/node/Comparison.md) | λORM / TypeORM | 0.8× | 0.4× | 1.0× | 1.1× | 0.4× | 0.5× | 4.8× |
| [Python](clients/python/Comparison.md) | λORM / SQLAlchemy | 0.9× | 0.8× | 1.0× | 1.1× | 0.5× | 0.7× | 3.2× |
| [C#](clients/csharp/Comparison.md) | λORM / EF Core | 1.6× | 1.2× | 1.0× | 1.1× | 0.4× | 0.4× | 3.5× |
| [Go](clients/go/Comparison.md) | λORM / GORM | 1.1× | 0.5× | 1.0× | 1.0× | 0.5× | 0.6× | 2.0× |
| [Rust](clients/rust/Comparison.md) | λORM / Diesel | 2.2× | 1.0× | 1.0× | 1.1× | 1.1× | 0.9× | 2.3× |
| [Rust](clients/rust/Comparison.md) | λORM / SeaORM | 1.5× | 0.8× | 1.0× | 1.1× | 0.6× | 0.9× | 1.4× |
| [Rust, without the gateway](clients/rust/Comparison.md#library) | λORM `execute` / Diesel | 1.2× | 1.2× | 1.0× | 1.0× | 0.9× | 1.0× | 1.5× |
| [Rust, without the gateway](clients/rust/Comparison.md#library) | λORM `execute_as` / Diesel | 0.9× | 0.7× | — | — | 0.6× | 0.5× | — |

The last two rows are λORM **directly as an ORM of Rust**, without the gateway: `execute`, that gives a value per row,
and `execute_as`, new, that reads straight into the structs. `execute_as` was measured in 14 of the 20 queries,
without the groups, the joins nor the concurrency.

- **The includes are the best of λORM**: one request brings the whole tree. It is faster than the ORM in all the
  languages but Rust, where it is about even with Diesel, and with SeaORM in the ones of many levels.
- **Reading one row in each call is its weak point** (`read.find`): it takes from 2.6 to 3.6 times as long as
  Hibernate, GORM, Diesel and SeaORM, and 1.2 and 1.3 as Prisma and TypeORM. With EF Core it is about even, and
  against SQLAlchemy it wins. It is the price of HTTP and of the gateway. A query that brings all the rows pays it
  once.
- **When the database does the work, all take about the same**: the groups, and most of the joins.
- **With 32 calls at once λORM answers more** than all the ORMs.
- **Through the gateway, in Rust Diesel is faster in the small reads**, and in the rest they are about even.
  [Without the gateway](clients/rust/Comparison.md#library), λORM as a library, with `execute_as`, is on a par with it
  or ahead in almost all.

### What the improvements gave {#improvements}

Measured in the morning of 2026-12-29, in other runs than the results of above. How many times the time of an earlier
run of the same day, without the last improvements of the gateway and of the clients, each one takes: **less than 1 is
that it is faster now**. In the last column, how many times the calls per second: there **more is better**. The ORMs
did not change: what they gain is the machine, that was busier before. **Only what λORM gains above its ORM is of the
improvements.**

| Language | Which | Reads | Heavy queries | Includes | Includes of many levels | Calls per second, 32 at once |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Java](clients/java/Comparison.md) | λORM | 0.7× | 0.7× | 1.0× | 1.0× | 1.0× |
| [Java](clients/java/Comparison.md) | Hibernate | 0.9× | 0.9× | 0.9× | 1.0× | 1.0× |
| [Python](clients/python/Comparison.md) | λORM | 0.5× | 0.7× | 0.7× | 0.7× | 1.6× |
| [Python](clients/python/Comparison.md) | SQLAlchemy | 0.6× | 0.8× | 0.7× | 0.6× | 1.1× |
| [C#](clients/csharp/Comparison.md) | λORM | 0.5× | 0.3× | 0.4× | 0.4× | 1.6× |
| [C#](clients/csharp/Comparison.md) | EF Core | 0.9× | 0.8× | 0.7× | 0.8× | 1.2× |
| [Go](clients/go/Comparison.md) | λORM | 0.5× | 0.2× | 0.4× | 0.4× | 2.2× |
| [Go](clients/go/Comparison.md) | GORM | 1.0× | 1.0× | 1.0× | 1.0× | 1.0× |
| [Rust](clients/rust/Comparison.md) | λORM | 0.6× | 0.4× | 0.6× | 0.7× | 1.2× |
| [Rust](clients/rust/Comparison.md) | Diesel | 0.9× | 1.0× | 1.0× | 1.0× | 1.0× |

- **Go and C# gain the most**, and then Rust: the large reads take from 0.2 to 0.4 times as long, and the ORMs almost
  the same as before.
- **In Python the reads of many rows gain nothing clear**: SQLAlchemy improved as much. What improves is `read.find`,
  from 263 ms to 75.7 (SQLAlchemy, from 183 to 145), and the calls per second.
- **Java already had its improvements in the earlier run**. From the published versions to now, see
  [its page](clients/java/Comparison.md#before-and-now).
- **The memory** to read 100 000 rows goes from 1 060 MB to 144 in C#, from 626 to 144 in Rust, and from 182 to 130 in
  Go.
- **Node.js** is not in the table: in those runs its client had no change yet.

### The clients side by side {#clients-side-by-side}

λORM with the client of each language, in milliseconds: **less is better**. The database and the gateway do the same
work for all: the difference is in the client and in its language.

| Query | What it reads | [Java](clients/java/Comparison.md) | [Node.js](clients/node/Comparison.md) | [Python](clients/python/Comparison.md) | [C#](clients/csharp/Comparison.md) | [Go](clients/go/Comparison.md) | [Rust](clients/rust/Comparison.md) | [Rust, without the gateway](clients/rust/Comparison.md#library) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 orders, one call each, by their key | 39.2 | 48.4 | 67.8 | 40.1 | 47.5 | 35.4 | 11.2 |
| `read.rows.1k` | 1 000 lines with their 16 columns | 3.4 | 3.1 | 8.5 | 3.4 | 3.8 | 3.6 | 2.1 |
| `read.rows.10k` | 10 000 lines with their 16 columns | 12.6 | 16.1 | 55.3 | 11.3 | 12.8 | 17.6 | 15.1 |
| `read.rows.100k` | 100 000 lines with their 16 columns | 98.3 | 168 | 582 | 107 | 108 | 175 | 143 |
| `read.columns.100k` | 100 000 lines with 3 columns | 28.7 | 33.8 | 114 | 40.0 | 38.7 | 30.1 | 49.6 |
| `read.stream.1m` | 1 000 000 lines with their 16 columns, by batches | 1 246 | 1 601 | 5 637 | 1 259 | 1 286 | 1 291 | 1 458 |
| `group.pricing` | Q1 of TPC-H: 10 totals of 5 900 000 lines, in 4 groups | 1 267 | 1 309 | 1 260 | 1 263 | 1 262 | 1 264 | 1 245 |
| `group.join` | the sales of a year by the nation of the supplier: 5 tables, 5 groups | 2 271 | 2 301 | 2 218 | 2 251 | 2 236 | 2 229 | 2 264 |
| `group.many` | the totals of the customers with 10 orders or more: some 77 000 groups | 421 | 443 | 499 | 431 | 432 | 424 | 430 |
| `join.detail` | 20 000 lines with columns of 6 tables, in flat rows | 78.9 | 93.3 | 123 | 83.8 | 80.0 | 85.7 | 79.9 |
| `join.filter` | the lines of a month, a segment and a brand: the filters are of other tables | 73.0 | 74.5 | 75.4 | 74.4 | 76.3 | 73.0 | 64.1 |
| `join.top` | Q3 of TPC-H: the 10 orders not sent yet with the highest revenue | 203 | 204 | 202 | 207 | 203 | 207 | 200 |
| `include.one` | 10 000 orders with their customer | 26.2 | 30.3 | 79.0 | 31.1 | 28.2 | 32.2 | 25.7 |
| `include.many` | 10 000 orders with their 40 000 lines | 60.4 | 86.5 | 315 | 73.8 | 63.7 | 97.9 | 95.0 |
| `include.lazy` | 500 orders, and the lines of each when they are used (LAZY) | 5.6 | 6.9 | 17.1 | 5.7 | 6.4 | 7.1 | 5.5 |
| `include.lazy.batch` | the same, with the lines of all the orders asked for together | 7.2 | 7.9 | 16.8 | 6.2 | 7.6 | 6.8 | 5.9 |
| `deep.chain` | 10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one | 84.5 | 87.5 | 337 | 93.8 | 75.7 | 84.9 | 86.2 |
| `deep.tree.100` | 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000 objects | 30.5 | 36.0 | 72.9 | 33.0 | 30.7 | 34.4 | 33.8 |
| `deep.tree.1k` | 1 000 customers, the same tree: 130 000 objects | 214 | 292 | 772 | 266 | 222 | 288 | 310 |
| `deep.five` | 20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels | 88.0 | 124 | 330 | 102 | 92.9 | 114 | 129 |

Calls per second of a mix of 5 small queries, with 32 at once from one program: **more is better**.

| Language | λORM | ORM |
| --- | ---: | --- |
| [Java](clients/java/Comparison.md) | 11 531 | Hibernate 8 867 |
| [Node.js](clients/node/Comparison.md) | 11 810 | Prisma 2 645 · TypeORM 2 484 |
| [Python](clients/python/Comparison.md) | 2 717 | SQLAlchemy 855 |
| [C#](clients/csharp/Comparison.md) | 11 571 | EF Core 3 351 |
| [Go](clients/go/Comparison.md) | 11 409 | GORM 5 709 |
| [Rust](clients/rust/Comparison.md) | 11 788 | Diesel 5 086 · SeaORM 8 414 |
| [Rust, without the gateway](clients/rust/Comparison.md#library) | 7 814 | Diesel 5 155 |

The conditions, the same in all of them, are in the page of each language, as
[Java](clients/java/Comparison.md#conditions). Every result is checked against DuckDB. It is one run on one machine:
differences under 20 % say nothing.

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

The comparison of each language is in
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison): `./start --wait` in
the folder of the language, as `test/comparison/java`.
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
