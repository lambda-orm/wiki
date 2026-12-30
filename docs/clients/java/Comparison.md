# Comparison {#comparison}

The same queries on the same PostgreSQL from **Java**: λORM with its [client](index.md) and with its
[JPA provider](Jpa.md), both over HTTP through the Data Gateway, and Hibernate, straight to the database. How λORM
does in the other languages is in [Performance](../../Performance.md#clients-and-orms).

Measured on 2026-12-29 with the published gateway, 9.50.0. The clients have improvements that **are not published
yet**: with the published ones the times are others.

## What is compared {#compared}

| Variant | What it is | The way of a query |
| --- | --- | --- |
| λORM | the client of λORM for the language: it sends the query, a text, and reads the answer into the objects of the program | program → HTTP → Data Gateway → PostgreSQL |
| JPA of λORM | the JPA provider of λORM: entities and JPQL, as with Hibernate, over the gateway | program → HTTP → Data Gateway → PostgreSQL |
| Hibernate | the most used ORM of Java, with the same entities as the JPA provider | program → PostgreSQL |

The data are the ones of [TPC-H](https://www.tpc.org/tpch/), the model of a wholesaler: the customers place orders,
each order has some 4 lines, and each line is of a part and of a supplier. The customers and the suppliers are of a
nation, and the nation of a region.

## Results {#results}

### By type of query {#by-type}

How many times the time of the ORM λORM takes: **less than 1 is that λORM is faster**. It is the geometric mean of the
queries of each type, and between brackets the lowest and the highest.

| Type of query | What it is | What it shows | λORM / Hibernate | JPA of λORM / Hibernate |
| --- | --- | --- | ---: | ---: |
| Reads | one call for each row, or a few rows | what each call costs: the way through the gateway weighs the most here | **1.6×** (0.7× – 3.8×) | **1.3×** (0.6× – 3.8×) |
| Heavy queries | 100 000 rows, and 1 000 000 by batches | how fast the rows are decoded and turned into objects | **0.7×** (0.4× – 1.2×) | **0.7×** (0.5× – 1.1×) |
| Groups | totals: the database does the work | that the sentence is as good as the one of the ORM | **1.0×** (1.0× – 1.0×) | **1.0×** (1.0× – 1.1×) |
| Joins | flat rows with columns of several tables | reports and lists: columns of the related entities, without their objects | **1.1×** (1.0× – 1.1×) | **1.1×** (1.1× – 1.1×) |
| Includes | entities with one relation | how the children are read: in one query, in a few, or in one per parent | **0.8×** (0.5× – 1.3×) | **0.8×** (0.4× – 1.8×) |
| Includes of many levels | entities with relations of 4 and 5 levels | a whole document, as a screen or an API needs it | **0.8×** (0.7× – 1.0×) | **0.8×** (0.7× – 0.9×) |

- **λORM is faster than Hibernate**: heavy queries (0.7×), includes (0.8×) and includes of many levels (0.8×).
- **About the same as Hibernate**, less than 20 % apart: groups and joins.
- **λORM is slower than Hibernate**: reads (1.6×).
- **JPA costs about the same as the client**: it is faster in `read.stream.1m` and `include.many`, and slower in
  `read.rows.100k`.
- **A read by its key takes 0.08 ms with λORM and 0.02 with Hibernate**, that has no gateway in the middle. One query
  that brings the 500 rows pays the request once.
- **JPA by batches takes 1.8 GB** in `read.stream.1m`, more than the client (336 MB) and Hibernate (403 MB).
- **Many calls at once**: with one thread Hibernate answers more than double, with 8 they are about equal, and from 32
  on λORM answers 1.2 to 1.3 times as many.

### Query by query {#by-query}

In milliseconds, the median after warming up: **less is better**.

| Query | What it reads | λORM | JPA of λORM | Hibernate | λORM / Hibernate | JPA of λORM / Hibernate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Reads** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 orders, one call each, by their key | 39.7 | 39.5 | 10.4 | 3.8× | 3.8× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 lines with their 16 columns | 4.7 | 3.7 | 3.4 | 1.4× | 1.1× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 lines with their 16 columns | 25.0 | 19.9 | 34.2 | 0.7× | 0.6× |
| **Heavy queries** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 lines with their 16 columns | 230 | 335 | 540 | 0.4× | 0.6× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 lines with 3 columns | 38.4 | 35.3 | 32.9 | 1.2× | 1.1× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 lines with their 16 columns, by batches | 2 350 | 1 777 | 3 570 | 0.7× | 0.5× |
| **Groups** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 of TPC-H: 10 totals of 5 900 000 lines, in 4 groups | 1 420 | 1 502 | 1 416 | 1.0× | 1.1× |
| [`group.join`](#queries-group-join) | the sales of a year by the nation of the supplier: 5 tables, 5 groups | 2 344 | 2 349 | 2 329 | 1.0× | 1.0× |
| [`group.many`](#queries-group-many) | the totals of the customers with 10 orders or more: some 77 000 groups | 453 | 466 | 476 | 1.0× | 1.0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 lines with columns of 6 tables, in flat rows | 88.0 | 84.4 | 79.5 | 1.1× | 1.1× |
| [`join.filter`](#queries-join-filter) | the lines of a month, a segment and a brand: the filters are of other tables | 78.4 | 77.9 | 69.1 | 1.1× | 1.1× |
| [`join.top`](#queries-join-top) | Q3 of TPC-H: the 10 orders not sent yet with the highest revenue | 213 | 235 | 214 | 1.0× | 1.1× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 orders with their customer | 48.7 | 66.2 | 37.1 | 1.3× | 1.8× |
| [`include.many`](#queries-include-many) | 10 000 orders with their 40 000 lines | 139 | 114 | 261 | 0.5× | 0.4× |
| [`include.lazy`](#queries-include-lazy) | 500 orders, and the lines of each when they are used (LAZY) | 12.1 | 10.5 | 18.7 | 0.6× | 0.6× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | the same, and Hibernate with `default_batch_fetch_size` = 50 | 9.7 | 10.3 | 9.5 | 1.0× | 1.1× |
| **Includes of many levels** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one | 102 | 99.3 | 122 | 0.8× | 0.8× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000 objects | 42.2 | 37.7 | 42.2 | 1.0× | 0.9× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 customers, the same tree: 130 000 objects | 319 | 330 | 427 | 0.7× | 0.8× |
| [`deep.five`](#queries-deep-five) | 20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels | 127 | 135 | 181 | 0.7× | 0.7× |

### Many calls at once {#concurrency}

Calls per second of a [mix of 5 small queries](#queries-mix): **more is better**.

| Calls at once | λORM | JPA of λORM | Hibernate |
| ---: | ---: | ---: | ---: |
| 1 | 1 824 | 1 818 | 4 072 |
| 8 | 9 484 | 9 266 | 10 314 |
| 32 | 11 052 | 10 736 | 8 474 |
| 128 | 10 576 | 9 931 | 8 351 |

### Trips, CPU and memory {#memory}

Of one execution. The trips are the requests to the gateway, or the statements the ORM sends to the database. The CPU,
in ms, adds the one of the program, the gateway and the database. MB is the highest memory of the program. **Less is
better in all.**

| Query | λORM: trips | JPA of λORM: trips | Hibernate: trips | λORM: CPU | JPA of λORM: CPU | Hibernate: CPU | λORM: MB | JPA of λORM: MB | Hibernate: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 77.8 | 86.7 | 13.6 | 124 | 162 | 250 |
| `read.rows.1k` | 1 | 1 | 1 | 5.7 | 5.5 | 5.5 | 245 | 261 | 395 |
| `read.rows.10k` | 1 | 1 | 1 | 54.3 | 49.8 | 44.0 | 376 | 542 | 550 |
| `read.rows.100k` | 1 | 1 | 1 | 509 | 715 | 779 | 1 198 | 2 109 | 2 437 |
| `read.columns.100k` | 1 | 1 | 1 | 87.2 | 112 | 46.2 | 193 | 444 | 576 |
| `read.stream.1m` | 1 | 1 | 1 | 5 454 | 5 173 | 4 000 | 336 | 1 810 | 403 |
| `group.pricing` | 1 | 1 | 1 | 4 317 | 4 440 | 4 349 | 73 | 103 | 222 |
| `group.join` | 1 | 1 | 1 | 2 446 | 2 402 | 2 409 | 72 | 103 | 226 |
| `group.many` | 1 | 1 | 1 | 1 135 | 1 175 | 1 129 | 109 | 146 | 315 |
| `join.detail` | 1 | 1 | 1 | 292 | 285 | 232 | 250 | 191 | 300 |
| `join.filter` | 1 | 1 | 1 | 224 | 227 | 199 | 107 | 118 | 239 |
| `join.top` | 1 | 1 | 1 | 604 | 626 | 598 | 74 | 103 | 228 |
| `include.one` | 1 | 1 | 1 | 71.0 | 71.5 | 85.5 | 290 | 1 044 | 1 066 |
| `include.many` | 1 | 1 | 1 | 270 | 274 | 443 | 795 | 1 671 | 2 129 |
| `include.lazy` | 1 | 3 | 504 | 17.1 | 17.9 | 25.3 | 205 | 227 | 297 |
| `include.lazy.batch` | 1 | 3 | 12 | 14.7 | 16.5 | 15.6 | 283 | 203 | 419 |
| `deep.chain` | 1 | 1 | 1 | 194 | 153 | 259 | 545 | 989 | 741 |
| `deep.tree.100` | 1 | 1 | 2 | 67.3 | 60.5 | 64.8 | 268 | 556 | 532 |
| `deep.tree.1k` | 1 | 1 | 2 | 727 | 811 | 804 | 688 | 1 641 | 1 424 |
| `deep.five` | 1 | 1 | 1 | 233 | 231 | 431 | 385 | 804 | 651 |

### With a network {#network}

In the other tables the network has almost no latency. Here each round trip takes 1 or 5 ms more. *To the program*:
the program is far, and the gateway is next to the database. *To the database*: the gateway is next to the program,
and only the database is far. In milliseconds, measured on 2026-12-28.

| Query | Network | λORM | JPA of λORM | Hibernate |
| --- | --- | ---: | ---: | ---: |
| `read.find` | none | 47.9 | 42.7 | 10.6 |
|  | 1 ms to the program | 662 | 663 | 601 |
|  | 5 ms to the program | 2 817 | 2 824 | 2 686 |
|  | 1 ms to the database | 677 | 648 | 586 |
| `include.lazy` | none | 9.6 | 10.9 | 18.2 |
|  | 1 ms to the program | 17.4 | 16.9 | 623 |
|  | 5 ms to the program | 17.9 | 41.6 | 2 719 |
|  | 1 ms to the database | 12.3 | 16.2 | 598 |
| `include.lazy.batch` | none | 9.0 | 12.1 | 11.5 |
|  | 1 ms to the program | 14.2 | 21.5 | 29.6 |
|  | 5 ms to the program | 15.8 | 42.7 | 75.4 |
|  | 1 ms to the database | 11.6 | 17.3 | 24.5 |
| `include.many` | none | 142 | 124 | 248 |
|  | 1 ms to the program | 180 | 192 | 333 |
|  | 5 ms to the program | 161 | 143 | 311 |
|  | 1 ms to the database | 169 | 177 | 329 |

- **What counts is the number of trips.** In `include.lazy` Hibernate sends 504 statements: with 1 ms it takes 623 ms,
  and λORM 17; with 5 ms, 2.7 seconds, and λORM 18 with the client and 42 with JPA.
- **With its batch of 50 Hibernate makes 12 trips**, and it is still 2 times slower than the client with 1 ms, and 5
  times with 5 ms.
- **The small reads become equal**: `read.find` takes 4 times as long with λORM without a network, and 1.1 times with
  1 ms.

### Before and now {#before-and-now}

The published versions (gateway 9.44.0, client 0.11.0, JPA provider 0.4.0) against the ones with the improvements: the
ones of the gateway are in 9.50.0, and the ones of the client and the provider are not published yet. Measured on
2026-12-28, in another run than the results of above. In milliseconds, **less is better**; the last rows are calls per
second, **more is better**.

| Query | Client: before | Client: now | JPA: before | JPA: now |
| --- | ---: | ---: | ---: | ---: |
| `read.find` | 115 | 47.9 | 126 | 42.7 |
| `read.rows.1k` | 8.6 | 4.4 | 15.7 | 4.0 |
| `read.rows.10k` | 79.2 | 30.6 | 131 | 28.4 |
| `read.rows.100k` | 718 | 301 | 1 592 | 340 |
| `read.columns.100k` | 117 | 39.1 | 143 | 58.0 |
| `read.stream.1m` | 3 671 | 2 302 | 12 886 | 2 091 |
| `group.pricing` | 1 291 | 1 436 | 1 322 | 1 519 |
| `group.join` | 2 244 | 2 485 | 2 246 | 2 511 |
| `group.many` | 487 | 431 | 522 | 446 |
| `join.detail` | 138 | 89.4 | 140 | 87.9 |
| `join.filter` | 76.8 | 72.2 | 76.9 | 67.4 |
| `join.top` | 200 | 198 | 211 | 202 |
| `include.one` | 76.3 | 35.6 | 129 | 33.5 |
| `include.many` | 386 | 142 | 622 | 124 |
| `include.lazy` | 20.7 | 9.6 | 49.9 | 10.9 |
| `include.lazy.batch` | 19.6 | 9.0 | 51.1 | 12.1 |
| `deep.chain` | 253 | 105 | 353 | 82.0 |
| `deep.tree.100` | 72.7 | 36.7 | 118 | 36.4 |
| `deep.tree.1k` | 620 | 285 | 1 337 | 359 |
| `deep.five` | 264 | 120 | 420 | 112 |
| 1 at once (calls per second) | 1 071 | 1 599 | 800 | 1 682 |
| 8 at once (calls per second) | 4 212 | 9 442 | 2 066 | 9 269 |
| 32 at once (calls per second) | 3 598 | 11 061 | 1 795 | 10 987 |
| 128 at once (calls per second) | 3 547 | 10 894 | 1 854 | 9 904 |

## How each one reads {#how}

- **λORM with JPA and Hibernate use the same entities**, with all their relations `LAZY`, and each execution has its
  own `EntityManager`. There is no second level cache.
- **The provider of λORM** has `lambdaorm.gateway.lazyToOne=true`: as Hibernate, it does not read the relations to one
  that nobody asks for.
- **Hibernate reads the trees in two queries**: it cannot bring two lists in one (`MultipleBagFetchException`).

## The conditions {#conditions}

- **Versions**: data-gateway-client 0.11.0, data-gateway-jpa-3.2 0.4.0, Hibernate 7.4.18.Final (Java 21); gateway
  9.50.0; PostgreSQL 17.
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

```java
Order[] orders = client.execute("Orders.filter(p => p.orderKey <= last)", Map.of("last", 40000), null, Order[].class);
```

The ones of JPA run with `em.createQuery(jpql, type)`, and `setMaxResults` when they have a page. Hibernate has its
own only where it needs another. The ones of the ORMs are the ones of the
[program](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java/app), without what it does
with the rows. The names (`last`, `from`…) are the data of the query.

### read.find {#queries-read-find}

500 orders, one call each, by their key.

λORM with its client:

```js
Orders.filter(p => p.orderKey == key)
```

λORM with JPA, and Hibernate:

```java
em.find(Order.class, key)
```

### read.rows.1k, read.rows.10k and read.rows.100k {#queries-read-rows-1k}

- `read.rows.1k`: 1 000 lines with their 16 columns.
- `read.rows.10k`: 10 000 lines with their 16 columns.
- `read.rows.100k`: 100 000 lines with their 16 columns.

Only the size of the page changes.

λORM with its client:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000)
```

λORM with JPA, and Hibernate:

```sql
SELECT l
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### read.columns.100k {#queries-read-columns-100k}

100 000 lines with 3 columns.

λORM with its client:

```js
LineItems
  .map(p => [p.orderKey, p.lineNumber, p.extendedPrice])
  .sort(p => [p.orderKey, p.lineNumber])
  .page(1, 100000)
```

λORM with JPA, and Hibernate:

```sql
SELECT NEW app.LinePrice(l.orderKey, l.lineNumber, l.extendedPrice)
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 lines with their 16 columns, by batches.

λORM with its client:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

λORM with JPA, and Hibernate:

```sql
SELECT l
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### group.pricing {#queries-group-pricing}

Q1 of TPC-H: 10 totals of 5 900 000 lines, in 4 groups.

Data: `until = "1998-09-02"`.

λORM with its client:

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

λORM with JPA, and Hibernate:

```sql
SELECT NEW app.Pricing(l.returnFlag, l.lineStatus, SUM(l.quantity), SUM(l.extendedPrice), SUM(l.extendedPrice * (1 - l.discount)), SUM(l.extendedPrice * (1 - l.discount) * (1 + l.tax)), AVG(l.quantity), AVG(l.extendedPrice), AVG(l.discount), COUNT(l.orderKey))
FROM LineItems l
WHERE l.shipDate <= :until
GROUP BY l.returnFlag, l.lineStatus
ORDER BY l.returnFlag, l.lineStatus
```

### group.join {#queries-group-join}

The sales of a year by the nation of the supplier: 5 tables, 5 groups.

Data: `from = "1994-01-01"`, `until = "1995-01-01"`, `region = "ASIA"`.

λORM with its client:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.supplier.nation.region.name == region)
  .map(p => ({ name: p.supplier.nation.name, lines: count(1), total: sum(p.extendedPrice * (1 - p.discount)) }))
  .sort(p => p.name)
```

λORM with JPA, and Hibernate:

```sql
SELECT NEW app.NationTotal(n.name, COUNT(l.orderKey), SUM(l.extendedPrice * (1 - l.discount)))
FROM LineItems l JOIN l.order o JOIN l.supplier s JOIN s.nation n JOIN n.region r
WHERE o.orderDate >= :from AND o.orderDate < :until AND r.name = :region
GROUP BY n.name
ORDER BY n.name
```

### group.many {#queries-group-many}

The totals of the customers with 10 orders or more: some 77 000 groups.

Data: `least = 10`.

λORM with its client:

```js
Orders
  .having(p => count(1) >= least)
  .map(p => ({ custKey: p.custKey, orders: count(1), total: sum(p.totalPrice) }))
```

λORM with JPA, and Hibernate:

```sql
SELECT NEW app.CustomerTotal(o.customer.custKey, COUNT(o.orderKey), SUM(o.totalPrice))
FROM Orders o
GROUP BY o.customer.custKey
HAVING COUNT(o.orderKey) >= :least
```

### join.detail {#queries-join-detail}

20 000 lines with columns of 6 tables, in flat rows.

Data: `last = 20000`.

λORM with its client:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

λORM with JPA, and Hibernate:

```sql
SELECT NEW app.LineDetail(l.orderKey, l.lineNumber, o.orderDate, c.name, n.name, p.name, s.name, l.extendedPrice)
FROM LineItems l JOIN l.order o JOIN o.customer c JOIN c.nation n JOIN l.part p JOIN l.supplier s
WHERE l.orderKey <= :last
```

### join.filter {#queries-join-filter}

The lines of a month, a segment and a brand: the filters are of other tables.

Data: `from = "1995-03-01"`, `until = "1995-04-01"`, `segment = "BUILDING"`, `brand = "Brand#23"`.

λORM with its client:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.order.customer.mktSegment == segment && p.part.brand == brand)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

λORM with JPA, and Hibernate:

```sql
SELECT NEW app.LineDetail(l.orderKey, l.lineNumber, o.orderDate, c.name, n.name, p.name, s.name, l.extendedPrice)
FROM LineItems l JOIN l.order o JOIN o.customer c JOIN c.nation n JOIN l.part p JOIN l.supplier s
WHERE o.orderDate >= :from AND o.orderDate < :until AND c.mktSegment = :segment AND p.brand = :brand
```

### join.top {#queries-join-top}

Q3 of TPC-H: the 10 orders not sent yet with the highest revenue.

Data: `segment = "BUILDING"`, `day = "1995-03-15"`.

λORM with its client:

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

λORM with JPA, and Hibernate:

```sql
SELECT NEW app.TopOrder(l.orderKey, o.orderDate, o.shipPriority, SUM(l.extendedPrice * (1 - l.discount)))
FROM LineItems l JOIN l.order o JOIN o.customer c
WHERE c.mktSegment = :segment AND o.orderDate < :day AND l.shipDate > :day
GROUP BY l.orderKey, o.orderDate, o.shipPriority
ORDER BY SUM(l.extendedPrice * (1 - l.discount)) DESC, o.orderDate
```

### include.one {#queries-include-one}

10 000 orders with their customer.

Data: `last = 40000`.

λORM with its client:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

λORM with JPA, and Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.customer
WHERE o.orderKey <= :last
```

### include.many {#queries-include-many}

10 000 orders with their 40 000 lines.

Data: `last = 40000`.

λORM with its client:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM with JPA:

```sql
SELECT DISTINCT o
FROM Orders o JOIN FETCH o.lineItems
WHERE o.orderKey <= :last
```

Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.lineItems
WHERE o.orderKey <= :last
```

### include.lazy {#queries-include-lazy}

500 orders, and the lines of each when they are used (LAZY).

Data: `last = 2000`.

λORM with its client:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM with JPA, and Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.orderKey <= :last
```

### include.lazy.batch {#queries-include-lazy-batch}

The same, and Hibernate with `default_batch_fetch_size` = 50.

Data: `last = 2000`.

λORM with its client:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM with JPA, and Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.orderKey <= :last
```

### deep.chain {#queries-deep-chain}

10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one.

Data: `last = 10000`.

λORM with its client:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .include(p => [
    p.order.include(o => o.customer.include(c => c.nation.include(n => n.region))),
    p.part,
    p.supplier.include(s => s.nation.include(n => n.region))
  ])
```

λORM with JPA, and Hibernate:

```sql
SELECT l
FROM LineItems l JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region JOIN FETCH l.part JOIN FETCH l.supplier s JOIN FETCH s.nation m JOIN FETCH m.region
WHERE l.orderKey <= :last
```

### deep.tree.100 and deep.tree.1k {#queries-deep-tree-100}

- `deep.tree.100`: 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000
  objects.
- `deep.tree.1k`: 1 000 customers, the same tree: 130 000 objects.

Data: `last = 100` (100 and 1000).

λORM with its client:

```js
Customers
  .filter(p => p.custKey <= last)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

λORM with JPA:

```sql
SELECT DISTINCT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE c.custKey <= :last
```

Hibernate:

```sql
SELECT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders
WHERE c.custKey <= :last;
SELECT o
FROM Orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE o.customer.custKey <= :last;
```

### deep.five {#queries-deep-five}

20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels.

Data: `last = 20`.

λORM with its client:

```js
Suppliers
  .filter(p => p.suppKey <= last)
  .include(p => p.lineItems.include(l => [
    l.part,
    l.order.include(o => o.customer.include(c => c.nation.include(n => n.region)))
  ]))
```

λORM with JPA:

```sql
SELECT DISTINCT s
FROM Suppliers s JOIN FETCH s.lineItems l JOIN FETCH l.part JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region
WHERE s.suppKey <= :last
```

Hibernate:

```sql
SELECT s
FROM Suppliers s JOIN FETCH s.lineItems l JOIN FETCH l.part JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region
WHERE s.suppKey <= :last
```

### The queries of the concurrency {#queries-mix}

Each thread or task of the program runs these five, one after the other, with another key each time.

#### Order with its customer and lines

λORM with its client:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

λORM with JPA:

```sql
SELECT DISTINCT o
FROM Orders o JOIN FETCH o.customer JOIN FETCH o.lineItems
WHERE o.orderKey = :key
```

Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.customer JOIN FETCH o.lineItems
WHERE o.orderKey = :key
```

#### Last 20 orders of a customer

λORM with its client:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

λORM with JPA, and Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.customer.custKey = :key
ORDER BY o.orderDate DESC, o.orderKey
```

#### Totals of a customer by state

λORM with its client:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

λORM with JPA, and Hibernate:

```sql
SELECT NEW app.StatusTotal(o.orderStatus, COUNT(o.orderKey), SUM(o.totalPrice))
FROM Orders o
WHERE o.customer.custKey = :key
GROUP BY o.orderStatus
```

#### Lines of an order with the name of their part

λORM with its client:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

λORM with JPA, and Hibernate:

```sql
SELECT NEW app.PartLine(l.lineNumber, p.name, l.quantity, l.extendedPrice)
FROM LineItems l JOIN l.part p
WHERE l.orderKey = :key
```

#### The whole tree of a customer, 4 levels

λORM with its client:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

λORM with JPA:

```sql
SELECT DISTINCT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE c.custKey = :key
```

Hibernate:

```sql
SELECT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders
WHERE c.custKey = :key;
SELECT o
FROM Orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE o.customer.custKey = :key;
```

## Run it {#run}

The test is in [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java),
and needs Docker and Linux:

```sh
cd test/comparison/java
./start --wait                 # everything, from 12 to 19 minutes
./start --only deep --wait     # only some queries
```
