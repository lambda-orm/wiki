# Comparison {#comparison}

The same queries on the same PostgreSQL from **Rust**: λORM with its [client](index.md), over HTTP through the Data
Gateway, and Diesel and SeaORM, straight to the database. How λORM does in the other languages is in
[Performance](../../Performance.md#clients-and-orms).

Measured on 2026-12-29 with versions of the gateway and of the clients that **are not published yet**: with the
published ones the times are others.

## What is compared {#compared}

| Variant | What it is | The way of a query |
| --- | --- | --- |
| λORM | the client of λORM for the language: it sends the query, a text, and reads the answer into the objects of the program | program → HTTP → Data Gateway → PostgreSQL |
| Diesel | an ORM whose queries the compiler checks, synchronous, on `libpq` | program → PostgreSQL |
| SeaORM | an asynchronous ORM, on SQLx | program → PostgreSQL |
| [λORM as a library](#library) | the engine of λORM inside a Rust program, as one more ORM: the same queries, without the gateway | program → PostgreSQL |

The data are the ones of [TPC-H](https://www.tpc.org/tpch/), the model of a wholesaler: the customers place orders,
each order has some 4 lines, and each line is of a part and of a supplier. The customers and the suppliers are of a
nation, and the nation of a region.

## Results {#results}

### By type of query {#by-type}

How many times the time of the ORM λORM takes: **less than 1 is that λORM is faster**. It is the geometric mean of the
queries of each type, and between brackets the lowest and the highest.

| Type of query | What it is | What it shows | λORM / Diesel | λORM / SeaORM |
| --- | --- | --- | ---: | ---: |
| Reads | one call for each row, or a few rows | what each call costs: the way through the gateway weighs the most here | **2.2×** (1.2× – 4.1×) | **1.7×** (0.9× – 3.0×) |
| Heavy queries | 100 000 rows, and 1 000 000 by batches | how fast the rows are decoded and turned into objects | **1.0×** (0.8× – 1.3×) | **0.8×** (0.7× – 1.0×) |
| Groups | totals: the database does the work | that the sentence is as good as the one of the ORM | **1.0×** (1.0× – 1.0×) | **1.0×** (0.9× – 1.0×) |
| Joins | flat rows with columns of several tables | reports and lists: columns of the related entities, without their objects | **1.1×** (1.0× – 1.2×) | **1.1×** (1.0× – 1.1×) |
| Includes | entities with one relation | how the children are read: in one query, in a few, or in one per parent | **1.4×** (0.5× – 2.9×) | **0.8×** (0.4× – 1.8×) |
| Includes of many levels | entities with relations of 4 and 5 levels | a whole document, as a screen or an API needs it | **1.4×** (0.8× – 3.1×) | **1.4×** (0.7× – 2.4×) |

- **About the same as Diesel**, less than 20 % apart: heavy queries, groups and joins.
- **λORM is slower than Diesel**: reads (2.2×), includes (1.4×) and includes of many levels (1.4×).
- **λORM is faster than SeaORM**: includes (0.8×).
- **About the same as SeaORM**, less than 20 % apart: heavy queries, groups and joins.
- **λORM is slower than SeaORM**: reads (1.7×) and includes of many levels (1.4×).

### Query by query {#by-query}

In milliseconds, the median after warming up: **less is better**.

| Query | What it reads | λORM | Diesel | SeaORM | λORM / Diesel | λORM / SeaORM |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Reads** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 orders, one call each, by their key | 39.0 | 9.5 | 13.1 | 4.1× | 3.0× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 lines with their 16 columns | 3.4 | 1.6 | 2.1 | 2.1× | 1.6× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 lines with their 16 columns | 17.8 | 14.3 | 18.8 | 1.2× | 0.9× |
| **Heavy queries** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 lines with their 16 columns | 171 | 159 | 194 | 1.1× | 0.9× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 lines with 3 columns | 31.0 | 39.9 | 47.3 | 0.8× | 0.7× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 lines with their 16 columns, by batches | 1 263 | 969 | 1 251 | 1.3× | 1.0× |
| **Groups** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 of TPC-H: 10 totals of 5 900 000 lines, in 4 groups | 1 271 | 1 268 | 1 392 | 1.0× | 0.9× |
| [`group.join`](#queries-group-join) | the sales of a year by the nation of the supplier: 5 tables, 5 groups | 2 258 | 2 216 | 2 277 | 1.0× | 1.0× |
| [`group.many`](#queries-group-many) | the totals of the customers with 10 orders or more: some 77 000 groups | 433 | 432 | 436 | 1.0× | 1.0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 lines with columns of 6 tables, in flat rows | 88.1 | 73.3 | 80.2 | 1.2× | 1.1× |
| [`join.filter`](#queries-join-filter) | the lines of a month, a segment and a brand: the filters are of other tables | 70.3 | 67.1 | 66.5 | 1.0× | 1.1× |
| [`join.top`](#queries-join-top) | Q3 of TPC-H: the 10 orders not sent yet with the highest revenue | 203 | 204 | 198 | 1.0× | 1.0× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 orders with their customer | 77.7 | 26.6 | 43.9 | 2.9× | 1.8× |
| [`include.many`](#queries-include-many) | 10 000 orders with their 40 000 lines | 108 | 79.3 | 219 | 1.4× | 0.5× |
| [`include.lazy`](#queries-include-lazy) | 500 orders, and the lines of each when they are used (LAZY) | 7.3 | 15.4 | 20.5 | 0.5× | 0.4× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | the same, with the lines of all the orders asked for together | 7.1 | 3.6 | 5.3 | 2.0× | 1.3× |
| **Includes of many levels** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one | 131 | 122 | 84.1 | 1.1× | 1.6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000 objects | 77.7 | 24.8 | 33.0 | 3.1× | 2.4× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 customers, the same tree: 130 000 objects | 287 | 221 | 389 | 1.3× | 0.7× |
| [`deep.five`](#queries-deep-five) | 20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels | 161 | 190 | 118 | 0.8× | 1.4× |

### Many calls at once {#concurrency}

Calls per second of a [mix of 5 small queries](#queries-mix): **more is better**.

| Calls at once | λORM | Diesel | SeaORM |
| ---: | ---: | ---: | ---: |
| 1 | 1 834 | 2 347 | 2 670 |
| 8 | 9 990 | 5 382 | 8 460 |
| 32 | 11 646 | 5 256 | 8 333 |
| 128 | 11 330 | 5 270 | 8 122 |

### Trips, CPU and memory {#memory}

Of one execution. The trips are the requests to the gateway, or the statements the ORM sends to the database. The CPU,
in ms, adds the one of the program, the gateway and the database. MB is the highest memory of the program. **Less is
better in all.**

| Query | λORM: trips | Diesel: trips | SeaORM: trips | λORM: CPU | Diesel: CPU | SeaORM: CPU | λORM: MB | Diesel: MB | SeaORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 47.9 | 10.6 | 20.7 | 19 | 19 | 18 |
| `read.rows.1k` | 1 | 1 | 1 | 3.6 | 1.9 | 2.5 | 19 | 19 | 20 |
| `read.rows.10k` | 1 | 1 | 1 | 33.0 | 17.5 | 22.6 | 31 | 29 | 36 |
| `read.rows.100k` | 1 | 1 | 1 | 379 | 188 | 229 | 144 | 122 | 104 |
| `read.columns.100k` | 1 | 1 | 1 | 79.0 | 49.4 | 69.4 | 28 | 29 | 57 |
| `read.stream.1m` | 1 | 1 | 1 | 3 725 | 1 876 | 2 042 | 22 | 18 | 18 |
| `group.pricing` | 1 | 1 | 1 | 3 849 | 3 876 | 4 048 | 18 | 19 | 18 |
| `group.join` | 1 | 1 | 1 | 2 359 | 2 298 | 2 317 | 19 | 19 | 19 |
| `group.many` | 1 | 1 | 1 | 1 060 | 1 015 | 1 057 | 27 | 27 | 34 |
| `join.detail` | 1 | 1 | 1 | 267 | 213 | 220 | 35 | 33 | 30 |
| `join.filter` | 1 | 1 | 1 | 217 | 186 | 188 | 19 | 19 | 19 |
| `join.top` | 1 | 1 | 1 | 556 | 564 | 556 | 19 | 19 | 19 |
| `include.one` | 1 | 1 | 1 | 58.6 | 59.3 | 51.5 | 44 | 34 | 31 |
| `include.many` | 1 | 2 | 2 | 195 | 127 | 511 | 62 | 62 | 65 |
| `include.lazy` | 1 | 504 | 504 | 9.3 | 17.3 | 27.7 | 21 | 20 | 21 |
| `include.lazy.batch` | 1 | 2 | 2 | 9.2 | 4.2 | 6.5 | 21 | 21 | 23 |
| `deep.chain` | 1 | 1 | 9 | 151 | 222 | 96.7 | 77 | 77 | 99 |
| `deep.tree.100` | 1 | 3 | 7 | 54.1 | 29.2 | 39.5 | 32 | 28 | 38 |
| `deep.tree.1k` | 1 | 3 | 7 | 519 | 326 | 699 | 146 | 105 | 224 |
| `deep.five` | 1 | 2 | 7 | 194 | 312 | 137 | 70 | 65 | 82 |

## Without the gateway: λORM as a library {#library}

A Rust program can also use λORM inside its own process, with the [lambdaorm](https://crates.io/crates/lambdaorm)
crate: straight to the database, as Diesel, without the gateway nor its users, roles and transports. There
`execute_as` reads the rows and their includes straight into the structs of the program:

```rust
let data = Value::from_json(r#"{ "last": 40000 }"#)?;    // h3lp::Value
let orders: Vec<Order> = orm
    .execute_as("Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)", data, &options)
    .await?;
```

`execute_as` is not published yet: it comes after the version 0.3.8 of the crate. In milliseconds, the median of 5
processes with 2 CPUs, on PostgreSQL: **less is better**. `execute` is the one of 0.3.8, that gives a `Value` per row.

| Query | What it reads | `execute` | `execute_as` | Diesel | `execute_as` / Diesel |
| --- | --- | ---: | ---: | ---: | ---: |
| `read.find` | 500 orders, one call each, by their key | 13.4 | 14.1 | 11.0 | 1.3× |
| `read.rows.1k` | 1 000 lines with their 16 columns | 2.8 | 1.9 | 2.0 | 0.9× |
| `read.rows.10k` | 10 000 lines with their 16 columns | 16.8 | 11.0 | 18.0 | 0.6× |
| `read.rows.100k` | 100 000 lines with their 16 columns | 148 | 92.7 | 158 | 0.6× |
| `read.columns.100k` | 100 000 lines with 3 columns | 42.8 | 30.4 | 46.6 | 0.7× |
| `read.stream.1m` | 1 000 000 lines with their 16 columns, by batches | 1 445 | 984 | 1 002 | 1.0× |
| `include.one` | 10 000 orders with their customer | 36.4 | 21.3 | 30.3 | 0.7× |
| `include.many` | 10 000 orders with their 40 000 lines | 95.1 | 52.2 | 81.9 | 0.6× |
| `include.lazy` | 500 orders, and the lines of each when they are used (LAZY) | 6.8 | 4.3 | 16.7 | 0.3× |
| `include.lazy.batch` | the same, with the lines of all the orders asked for together | 6.5 | 4.2 | 4.5 | 0.9× |
| `deep.chain` | 10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one | 88.5 | 55.9 | 122 | 0.5× |
| `deep.tree.100` | 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000 objects | 37.3 | 22.9 | 27.5 | 0.8× |
| `deep.tree.1k` | 1 000 customers, the same tree: 130 000 objects | 311 | 122 | 213 | 0.6× |
| `deep.five` | 20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels | 128 | 65.1 | 177 | 0.4× |

- **Reading one row by its key** is the only one where Diesel is clearly faster.
- **The gain is of PostgreSQL**: on the other engines `execute_as` works, but it goes through a `Value` per row, as
  `execute`.
- **Diesel uses less CPU and memory in almost all**: λORM answers earlier because it shares the work among the
  threads.

### `execute` {#library-execute}

With `execute`, in the same test as the other tables, but in another run: λORM and Diesel inside the same program,
with the same pool of 10 connections. In milliseconds, **less is better**.

| Query | What it reads | λORM | Diesel | λORM / Diesel |
| --- | --- | ---: | ---: | ---: |
| `read.find` | 500 orders, one call each, by their key | 11.0 | 9.6 | 1.1× |
| `read.rows.1k` | 1 000 lines with their 16 columns | 2.2 | 1.5 | 1.5× |
| `read.rows.10k` | 10 000 lines with their 16 columns | 14.1 | 13.7 | 1.0× |
| `read.rows.100k` | 100 000 lines with their 16 columns | 148 | 152 | 1.0× |
| `read.columns.100k` | 100 000 lines with 3 columns | 36.2 | 42.5 | 0.9× |
| `read.stream.1m` | 1 000 000 lines with their 16 columns, by batches | 1 510 | 946 | 1.6× |
| `group.pricing` | Q1 of TPC-H: 10 totals of 5 900 000 lines, in 4 groups | 1 265 | 1 288 | 1.0× |
| `group.join` | the sales of a year by the nation of the supplier: 5 tables, 5 groups | 2 306 | 2 275 | 1.0× |
| `group.many` | the totals of the customers with 10 orders or more: some 77 000 groups | 437 | 445 | 1.0× |
| `join.detail` | 20 000 lines with columns of 6 tables, in flat rows | 79.0 | 80.8 | 1.0× |
| `join.filter` | the lines of a month, a segment and a brand: the filters are of other tables | 66.2 | 65.1 | 1.0× |
| `join.top` | Q3 of TPC-H: the 10 orders not sent yet with the highest revenue | 205 | 204 | 1.0× |
| `include.one` | 10 000 orders with their customer | 31.5 | 24.8 | 1.3× |
| `include.many` | 10 000 orders with their 40 000 lines | 89.9 | 78.2 | 1.1× |
| `include.lazy` | 500 orders, and the lines of each when they are used (LAZY) | 5.7 | 13.3 | 0.4× |
| `include.lazy.batch` | the same, with the lines of all the orders asked for together | 7.0 | 5.3 | 1.3× |
| `deep.chain` | 10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one | 86.8 | 126 | 0.7× |
| `deep.tree.100` | 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000 objects | 31.7 | 22.8 | 1.4× |
| `deep.tree.1k` | 1 000 customers, the same tree: 130 000 objects | 304 | 225 | 1.4× |
| `deep.five` | 20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels | 127 | 184 | 0.7× |

Calls per second of a [mix of 5 small queries](#queries-mix): **more is better**.

| Calls at once | λORM | Diesel |
| ---: | ---: | ---: |
| 1 | 3 219 | 2 340 |
| 8 | 7 726 | 5 440 |
| 32 | 7 662 | 5 289 |
| 128 | 7 535 | 5 215 |

- **With `execute`, λORM takes about the same as Diesel**, except in the reads of few rows (up to 1.5 times), in the
  million by batches (1.6 times) and in the trees of lists (1.4 times).
- **The chains of relations to one are faster with λORM** (0.7 times in `deep.chain` and `deep.five`): it reads each
  customer, nation or part once, and a `JOIN` brings them again in each row.
- **From 8 calls at once on, λORM answers some 40 % more** than Diesel.
- **What the gateway costs** is in the small calls: `read.find` takes 39.0 ms through it, and 11.0 without it.

## How each one reads {#how}

- **Diesel** reads the relations to one with a `JOIN`, and the ones to many with `belonging_to` and `grouped_by`, as
  its guide does. It is synchronous: each query runs in `block_in_place`. It has no lazy relations.
- **SeaORM** reads `include.one` with a `JOIN` (`find_also_related`), and the deeper relations with its loaders
  (`load_one` and `load_many`). The program puts the levels together.
- **The pools do not check the connection** before each query (`test_on_check_out` and `test_before_acquire`, that are
  on by default): it would be one more trip.
- **The decimals** are `rust_decimal` in Diesel and SeaORM, and `f64` in the client of λORM.

## The conditions {#conditions}

- **Versions**: lambdaorm 0.3.8, Diesel 2.4.1, SeaORM 2.0.4 (Rust 1.99); gateway 9.49.0 with changes not published
  yet; PostgreSQL 17.
- **Data**: TPC-H at scale factor 1: 6 000 000 lines, 1 500 000 orders and 150 000 customers.
- **Resources**: the program has 2 CPUs and 4 GB; the gateway and the database, 4 CPUs and 4 GB each, on their own
  cores. All of them use 10 connections to the database at most.
- **All on one machine** (an Intel i7-14700HX), with almost no network latency. With a network, what makes many round
  trips gets slower.
- **Every result is checked** against DuckDB. The first calls, that make the plan of the query, do not count.
- **The gateway also does what the ORMs do not**: it authenticates each request and checks its permissions.
- **One run**: differences under 20 % say nothing.

## The queries {#queries}

The query of λORM is a text, the same in every language, that the client runs:

```rust
let orders: Vec<Order> = client.execute_as("Orders.filter(p => p.orderKey <= last)", &json!({ "last": 40000 }), None).await?;
```

The ones of the ORMs are the ones of the
[program](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust/app), without what it does
with the rows. The names (`last`, `from`…) are the data of the query.

### read.find {#queries-read-find}

500 orders, one call each, by their key.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

Diesel:

```rust
orders::table.find(key).select(Order::as_select()).first(db)?;
```

SeaORM:

```rust
order::Entity::find_by_id(key).one(db).await?;
```

### read.rows.1k, read.rows.10k and read.rows.100k {#queries-read-rows-1k}

- `read.rows.1k`: 1 000 lines with their 16 columns.
- `read.rows.10k`: 10 000 lines with their 16 columns.
- `read.rows.100k`: 100 000 lines with their 16 columns.

Only the size of the page changes.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000)
```

Diesel:

```rust
lineitem::table.select(LineItem::as_select()).order((lineitem::order_key, lineitem::line_number)).limit(1000).load(db)?;
```

SeaORM:

```rust
line_item::Entity::find().order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(1000).all(db).await?;
```

### read.columns.100k {#queries-read-columns-100k}

100 000 lines with 3 columns.

λORM:

```js
LineItems
  .map(p => [p.orderKey, p.lineNumber, p.extendedPrice])
  .sort(p => [p.orderKey, p.lineNumber])
  .page(1, 100000)
```

Diesel:

```rust
let rows: Vec<(i32, i32, Decimal)> = lineitem::table
    .select((lineitem::order_key, lineitem::line_number, lineitem::extended_price))
    .order((lineitem::order_key, lineitem::line_number)).limit(100000).load(db)?;
```

SeaORM:

```rust
let rows: Vec<(i32, i32, Decimal)> = line_item::Entity::find()
    .order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(100000)
    .select_only().columns([L::OrderKey, L::LineNumber, L::ExtendedPrice])
    .into_tuple().all(db).await?;
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 lines with their 16 columns, by batches.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

Diesel:

```rust
let query = lineitem::table.select(LineItem::as_select()).order((lineitem::order_key, lineitem::line_number)).limit(1000000);
for line in query.load_iter::<LineItem, PgRowByRowLoadingMode>(db)? { /* … */ }
```

SeaORM:

```rust
let mut rows = line_item::Entity::find().order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(1000000).stream(db).await?;
while let Some(line) = rows.try_next().await? { /* … */ }
```

### group.pricing {#queries-group-pricing}

Q1 of TPC-H: 10 totals of 5 900 000 lines, in 4 groups.

Data: `until = "1998-09-02"`.

λORM:

```js
LineItems
  .filter(p => p.shipDate <= until)
  .map(p => ({
    returnFlag: p.returnFlag, lineStatus: p.lineStatus, sumQty: sum(p.quantity), sumBase: sum(p.extendedPrice),
    sumDisc: sum(p.extendedPrice * (1 - p.discount)), sumCharge: sum(p.extendedPrice * (1 - p.discount) * (1 + p.tax)),
    avgQty: avg(p.quantity), avgPrice: avg(p.extendedPrice), avgDisc: avg(p.discount), orders: count(1)
  }))
  .sort(p => [p.returnFlag, p.lineStatus])
```

Diesel:

```rust
lineitem::table
    .filter(lineitem::ship_date.le(until))
    .group_by((lineitem::return_flag, lineitem::line_status))
    .select((
        (lineitem::return_flag, lineitem::line_status),
        (
            sum(lineitem::quantity),
            sum(lineitem::extended_price),
            sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)")),
            sum(sql::<Numeric>("l_extendedprice * (1 - l_discount) * (1 + l_tax)")),
            avg(lineitem::quantity),
            avg(lineitem::extended_price),
            avg(lineitem::discount),
            count_star(),
        ),
    ))
    .order((lineitem::return_flag, lineitem::line_status))
    .load(db)?;
```

SeaORM:

```rust
let net = || Expr::col(L::ExtendedPrice).mul(Expr::val(1).sub(Expr::col(L::Discount)));
line_item::Entity::find()
    .select_only()
    .columns([L::ReturnFlag, L::LineStatus])
    .column_as(L::Quantity.sum(), "sum_qty")
    .column_as(L::ExtendedPrice.sum(), "sum_base")
    .column_as(Func::sum(net()), "sum_disc")
    .column_as(Func::sum(net().mul(Expr::val(1).add(Expr::col(L::Tax)))), "sum_charge")
    .column_as(L::Quantity.avg(), "avg_qty")
    .column_as(L::ExtendedPrice.avg(), "avg_price")
    .column_as(L::Discount.avg(), "avg_disc")
    .column_as(Func::count(Expr::val(1)), "orders")
    .filter(L::ShipDate.lte(until))
    .group_by(L::ReturnFlag).group_by(L::LineStatus)
    .order_by_asc(L::ReturnFlag).order_by_asc(L::LineStatus)
    .into_tuple().all(db).await?;
```

### group.join {#queries-group-join}

The sales of a year by the nation of the supplier: 5 tables, 5 groups.

Data: `from = "1994-01-01"`, `until = "1995-01-01"`, `region = "ASIA"`.

λORM:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.supplier.nation.region.name == region)
  .map(p => ({ name: p.supplier.nation.name, lines: count(1), total: sum(p.extendedPrice * (1 - p.discount)) }))
  .sort(p => p.name)
```

Diesel:

```rust
lineitem::table
    .inner_join(orders::table)
    .inner_join(supplier::table.inner_join(nation::table.inner_join(region::table)))
    .filter(orders::order_date.ge(from).and(orders::order_date.lt(until)))
    .filter(region::name.eq(region))
    .group_by(nation::name)
    .select((nation::name, count_star(), sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)"))))
    .order(nation::name)
    .load(db)?;
```

SeaORM:

```rust
// to::<A, B>() is the relation between two entities: <A as Related<B>>::to()
line_item::Entity::find()
    .select_only()
    .column(nation::Column::Name)
    .column_as(Func::count(Expr::val(1)), "lines")
    .column_as(Func::sum(net()), "total")
    .inner_join(order::Entity)
    .inner_join(supplier::Entity)
    .join(JoinType::InnerJoin, to::<supplier::Entity, nation::Entity>())
    .join(JoinType::InnerJoin, to::<nation::Entity, region::Entity>())
    .filter(O::OrderDate.gte(from).and(O::OrderDate.lt(until)))
    .filter(region::Column::Name.eq(region))
    .group_by(nation::Column::Name).order_by_asc(nation::Column::Name)
    .into_tuple().all(db).await?;
```

### group.many {#queries-group-many}

The totals of the customers with 10 orders or more: some 77 000 groups.

Data: `least = 10`.

λORM:

```js
Orders
  .having(p => count(1) >= least)
  .map(p => ({ custKey: p.custKey, orders: count(1), total: sum(p.totalPrice) }))
```

Diesel:

```rust
orders::table
    .group_by(orders::cust_key)
    .having(count_star().ge(least))
    .select((orders::cust_key, count_star(), sum(orders::total_price)))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find()
    .select_only().column(O::CustKey).column_as(Func::count(Expr::val(1)), "orders").column_as(O::TotalPrice.sum(), "total")
    .group_by(O::CustKey).having(Func::count(Expr::val(1)).gte(least))
    .into_tuple().all(db).await?;
```

### join.detail {#queries-join-detail}

20 000 lines with columns of 6 tables, in flat rows.

Data: `last = 20000`.

λORM:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

Diesel:

```rust
lineitem::table
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table)))
    .inner_join(part::table)
    .inner_join(supplier::table)
    .filter(lineitem::order_key.le(last))
    .select((lineitem::order_key, lineitem::line_number, orders::order_date, customer::name, nation::name, part::name, supplier::name,
        lineitem::extended_price))
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only()
    .columns([L::OrderKey, L::LineNumber]).column(O::OrderDate)
    .column_as(C::Name, "customer").column_as(nation::Column::Name, "nation")
    .column_as(part::Column::Name, "part").column_as(supplier::Column::Name, "supplier")
    .column(L::ExtendedPrice)
    .inner_join(order::Entity)
    .join(JoinType::InnerJoin, to::<order::Entity, customer::Entity>())
    .join(JoinType::InnerJoin, to::<customer::Entity, nation::Entity>())
    .inner_join(part::Entity)
    .inner_join(supplier::Entity)
    .filter(L::OrderKey.lte(last))
    .into_tuple().all(db).await?;
```

### join.filter {#queries-join-filter}

The lines of a month, a segment and a brand: the filters are of other tables.

Data: `from = "1995-03-01"`, `until = "1995-04-01"`, `segment = "BUILDING"`, `brand = "Brand#23"`.

λORM:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.order.customer.mktSegment == segment && p.part.brand == brand)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

Diesel:

```rust
// the same as in join.detail, with
    .filter(orders::order_date.ge(from).and(orders::order_date.lt(until)))
    .filter(customer::mkt_segment.eq(segment).and(part::brand.eq(brand)))
```

SeaORM:

```rust
// the same as in join.detail, with
    .filter(O::OrderDate.gte(from).and(O::OrderDate.lt(until)))
    .filter(C::MktSegment.eq(segment).and(part::Column::Brand.eq(brand)))
```

### join.top {#queries-join-top}

Q3 of TPC-H: the 10 orders not sent yet with the highest revenue.

Data: `segment = "BUILDING"`, `day = "1995-03-15"`.

λORM:

```js
LineItems
  .filter(p => p.order.customer.mktSegment == segment && p.order.orderDate < day && p.shipDate > day)
  .map(p => ({
    orderKey: p.orderKey, orderDate: p.order.orderDate, shipPriority: p.order.shipPriority,
    revenue: sum(p.extendedPrice * (1 - p.discount))
  }))
  .sort(p => [desc(p.revenue), p.orderDate])
  .page(1, 10)
```

Diesel:

```rust
let revenue = || sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)"));
lineitem::table
    .inner_join(orders::table.inner_join(customer::table))
    .filter(customer::mkt_segment.eq(segment))
    .filter(orders::order_date.lt(day).and(lineitem::ship_date.gt(day)))
    .group_by((lineitem::order_key, orders::order_date, orders::ship_priority))
    .select((lineitem::order_key, orders::order_date, orders::ship_priority, revenue()))
    .order((revenue().desc(), orders::order_date))
    .limit(10)
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only()
    .column(L::OrderKey).columns([O::OrderDate, O::ShipPriority]).column_as(Func::sum(net()), "revenue")
    .inner_join(order::Entity)
    .join(JoinType::InnerJoin, to::<order::Entity, customer::Entity>())
    .filter(C::MktSegment.eq(segment).and(O::OrderDate.lt(day)).and(L::ShipDate.gt(day)))
    .group_by(L::OrderKey).group_by(O::OrderDate).group_by(O::ShipPriority)
    .order_by(Expr::col(Alias::new("revenue")), Sort::Desc).order_by_asc(O::OrderDate)
    .limit(10)
    .into_tuple().all(db).await?;
```

### include.one {#queries-include-one}

10 000 orders with their customer.

Data: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

Diesel:

```rust
let rows: Vec<(Order, Customer)> = orders::table
    .inner_join(customer::table)
    .filter(orders::order_key.le(last))
    .select((Order::as_select(), Customer::as_select()))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find().filter(O::OrderKey.lte(last)).find_also_related(customer::Entity).all(db).await?;
```

### include.many {#queries-include-many}

10 000 orders with their 40 000 lines.

Data: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
let orders = orders::table.filter(orders::order_key.le(last)).select(Order::as_select()).load(db)?;
let lines = LineItem::belonging_to(&orders).select(LineItem::as_select()).load(db)?.grouped_by(&orders);
let rows: Vec<(Order, Vec<LineItem>)> = orders.into_iter().zip(lines).collect();
```

SeaORM:

```rust
let orders = order::Entity::find().filter(O::OrderKey.lte(last)).all(db).await?;
let lines = orders.load_many(line_item::Entity, db).await?;
```

### include.lazy {#queries-include-lazy}

500 orders, and the lines of each when they are used (LAZY).

Data: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
// it has no lazy relations: the program asks for the lines of each order
let orders = orders::table.filter(orders::order_key.le(last)).select(Order::as_select()).load(db)?;
for order in &orders {
    let lines = LineItem::belonging_to(order).select(LineItem::as_select()).load(db)?;
}
```

SeaORM:

```rust
// it has no lazy relations: the program asks for the lines of each order
let orders = order::Entity::find().filter(O::OrderKey.lte(last)).all(db).await?;
for order in &orders {
    let lines = line_item::Entity::find().filter(L::OrderKey.eq(order.order_key)).all(db).await?;
}
```

### include.lazy.batch {#queries-include-lazy-batch}

The same, with the lines of all the orders asked for together.

Data: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
// the same as in include.many
let lines = LineItem::belonging_to(&orders).select(LineItem::as_select()).load(db)?.grouped_by(&orders);
```

SeaORM:

```rust
// the same as in include.many
let lines = orders.load_many(line_item::Entity, db).await?;
```

### deep.chain {#queries-deep-chain}

10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one.

Data: `last = 10000`.

λORM:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .include(p => [
    p.order.include(o => o.customer.include(c => c.nation.include(n => n.region))),
    p.part,
    p.supplier.include(s => s.nation.include(n => n.region))
  ])
```

Diesel:

```rust
// the nation and the region are there twice: the ones of the supplier are aliases
diesel::alias!(nation as from_nation: FromNation, region as from_region: FromRegion);

lineitem::table
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table.inner_join(region::table))))
    .inner_join(part::table)
    .inner_join(supplier::table)
    .inner_join(from_nation.on(from_nation.field(nation::nation_key).eq(supplier::nation_key)))
    .inner_join(from_region.on(from_region.field(region::region_key).eq(from_nation.field(nation::region_key))))
    .filter(lineitem::order_key.le(last))
    .select((
        (lineitem::all_columns, orders::all_columns, customer::all_columns, nation::all_columns, region::all_columns),
        (part::all_columns, supplier::all_columns, from_nation.fields(nation::all_columns), from_region.fields(region::all_columns)),
    ))
    .load(db)?;
```

SeaORM:

```rust
// a statement for each relation. all() takes the rows out of their Option, and the program puts the levels together
let lines = line_item::Entity::find().filter(L::OrderKey.lte(last)).all(db).await?;
let orders = all(lines.load_one(order::Entity, db).await?)?;
let customers = all(orders.load_one(customer::Entity, db).await?)?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = all(nations.load_one(region::Entity, db).await?)?;
let parts = all(lines.load_one(part::Entity, db).await?)?;
let suppliers = all(lines.load_one(supplier::Entity, db).await?)?;
let supplier_nations = all(suppliers.load_one(nation::Entity, db).await?)?;
let supplier_regions = all(supplier_nations.load_one(region::Entity, db).await?)?;
```

### deep.tree.100 and deep.tree.1k {#queries-deep-tree-100}

- `deep.tree.100`: 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000
  objects.
- `deep.tree.1k`: 1 000 customers, the same tree: 130 000 objects.

Data: `last = 100` (100 and 1000).

λORM:

```js
Customers
  .filter(p => p.custKey <= last)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

Diesel:

```rust
let found: Vec<(Customer, (Nation, Region))> = customer::table
    .inner_join(nation::table.inner_join(region::table))
    .filter(customer::cust_key.le(last))
    .select((Customer::as_select(), (Nation::as_select(), Region::as_select())))
    .load(db)?;
let (customers, nations): (Vec<_>, Vec<_>) = found.into_iter().unzip();
let orders = Order::belonging_to(&customers).select(Order::as_select()).load(db)?;
let lines = LineItem::belonging_to(&orders)
    .inner_join(part::table)
    .inner_join(supplier::table)
    .select((LineItem::as_select(), (Part::as_select(), Supplier::as_select())))
    .load::<(LineItem, (Part, Supplier))>(db)?
    .grouped_by(&orders);
let orders = orders.into_iter().zip(lines).collect::<Vec<_>>().grouped_by(&customers);
let rows: Vec<_> = customers.into_iter().zip(nations).zip(orders).collect();
```

SeaORM:

```rust
// the loaders work on a flat list, and the program gives the rows back to their parents
let customers = customer::Entity::find().filter(C::CustKey.lte(last)).all(db).await?;
let orders: Vec<_> = customers.load_many(order::Entity, db).await?.into_iter().flatten().collect();
let lines: Vec<_> = orders.load_many(line_item::Entity, db).await?.into_iter().flatten().collect();
let parts = lines.load_one(part::Entity, db).await?;
let suppliers = lines.load_one(supplier::Entity, db).await?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = nations.load_one(region::Entity, db).await?;
```

### deep.five {#queries-deep-five}

20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels.

Data: `last = 20`.

λORM:

```js
Suppliers
  .filter(p => p.suppKey <= last)
  .include(p => p.lineItems.include(l => [
    l.part,
    l.order.include(o => o.customer.include(c => c.nation.include(n => n.region)))
  ]))
```

Diesel:

```rust
let suppliers = supplier::table.filter(supplier::supp_key.le(last)).select(Supplier::as_select()).load(db)?;
let lines = LineItem::belonging_to(&suppliers)
    .inner_join(part::table)
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table.inner_join(region::table))))
    .select((
        LineItem::as_select(),
        (Part::as_select(), Order::as_select(), Customer::as_select(), Nation::as_select(), Region::as_select()),
    ))
    .load::<(LineItem, (Part, Order, Customer, Nation, Region))>(db)?
    .grouped_by(&suppliers);
```

SeaORM:

```rust
let suppliers = supplier::Entity::find().filter(supplier::Column::SuppKey.lte(last)).all(db).await?;
let lines: Vec<_> = suppliers.load_many(line_item::Entity, db).await?.into_iter().flatten().collect();
let parts = lines.load_one(part::Entity, db).await?;
let orders = all(lines.load_one(order::Entity, db).await?)?;
let customers = all(orders.load_one(customer::Entity, db).await?)?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = nations.load_one(region::Entity, db).await?;
```

### The queries of the concurrency {#queries-mix}

Each thread or task of the program runs these five, one after the other, with another key each time.

#### Order with its customer and lines

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

Diesel:

```rust
let (order, customer) = orders::table
    .inner_join(customer::table)
    .filter(orders::order_key.eq(key))
    .select((Order::as_select(), Customer::as_select()))
    .first(db)?;
let lines = LineItem::belonging_to(&order).select(LineItem::as_select()).load(db)?;
```

SeaORM:

```rust
let order = order::Entity::find_by_id(key).find_also_related(customer::Entity).one(db).await?;
let lines = line_item::Entity::find().filter(L::OrderKey.eq(key)).all(db).await?;
```

#### Last 20 orders of a customer

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

Diesel:

```rust
orders::table
    .filter(orders::cust_key.eq(key))
    .order((orders::order_date.desc(), orders::order_key))
    .limit(20)
    .select(Order::as_select())
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find().filter(O::CustKey.eq(key)).order_by_desc(O::OrderDate).order_by_asc(O::OrderKey).limit(20).all(db).await?;
```

#### Totals of a customer by state

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

Diesel:

```rust
orders::table
    .filter(orders::cust_key.eq(key))
    .group_by(orders::order_status)
    .select((orders::order_status, count_star(), sum(orders::total_price)))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find()
    .select_only().column(O::OrderStatus).column_as(Func::count(Expr::val(1)), "orders").column_as(O::TotalPrice.sum(), "total")
    .filter(O::CustKey.eq(key)).group_by(O::OrderStatus)
    .into_tuple().all(db).await?;
```

#### Lines of an order with the name of their part

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

Diesel:

```rust
lineitem::table
    .inner_join(part::table)
    .filter(lineitem::order_key.eq(key))
    .select((lineitem::line_number, part::name, lineitem::quantity, lineitem::extended_price))
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only().column(L::LineNumber).column(part::Column::Name).columns([L::Quantity, L::ExtendedPrice])
    .inner_join(part::Entity)
    .filter(L::OrderKey.eq(key))
    .into_tuple().all(db).await?;
```

#### The whole tree of a customer, 4 levels

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

Diesel:

```rust
// the same as in deep.tree, with
    .filter(customer::cust_key.eq(key))
```

SeaORM:

```rust
// the same as in deep.tree, with
    .filter(C::CustKey.eq(key))
```

## Run it {#run}

The test is in [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust),
and needs Docker and Linux:

```sh
cd test/comparison/rust
./start --wait                 # everything, from 12 to 19 minutes
./start --only deep --wait     # only some queries
```
