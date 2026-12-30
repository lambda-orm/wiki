# Comparison {#comparison}

The same queries on the same PostgreSQL from **Node.js**: λORM with its [client](index.md), over HTTP through the Data
Gateway, and Prisma and TypeORM, straight to the database. How λORM does in the other languages is in
[Performance](../../Performance.md#clients-and-orms).

Measured on 2026-12-29 with the published gateway, 9.50.0. The clients have improvements that **are not published
yet**: with the published ones the times are others.

## What is compared {#compared}

| Variant | What it is | The way of a query |
| --- | --- | --- |
| λORM | the client of λORM for the language: it sends the query, a text, and reads the answer into the objects of the program | program → HTTP → Data Gateway → PostgreSQL |
| Prisma | an ORM with its own schema and a generated client | program → PostgreSQL |
| TypeORM | an ORM of classes with decorators, on the `pg` driver | program → PostgreSQL |

The data are the ones of [TPC-H](https://www.tpc.org/tpch/), the model of a wholesaler: the customers place orders,
each order has some 4 lines, and each line is of a part and of a supplier. The customers and the suppliers are of a
nation, and the nation of a region.

## Results {#results}

### By type of query {#by-type}

How many times the time of the ORM λORM takes: **less than 1 is that λORM is faster**. It is the geometric mean of the
queries of each type, and between brackets the lowest and the highest.

| Type of query | What it is | What it shows | λORM / Prisma | λORM / TypeORM |
| --- | --- | --- | ---: | ---: |
| Reads | one call for each row, or a few rows | what each call costs: the way through the gateway weighs the most here | **1.2×** (0.6× – 2.1×) | **1.1×** (0.4× – 2.4×) |
| Heavy queries | 100 000 rows, and 1 000 000 by batches | how fast the rows are decoded and turned into objects | **0.5×** (0.4× – 0.7×) | **0.6×** (0.5× – 0.7×) |
| Groups | totals: the database does the work | that the sentence is as good as the one of the ORM | **1.0×** (0.9× – 1.0×) | **1.0×** (1.0× – 1.0×) |
| Joins | flat rows with columns of several tables | reports and lists: columns of the related entities, without their objects | **0.9×** (0.7× – 1.1×) | **1.1×** (1.0× – 1.3×) |
| Includes | entities with one relation | how the children are read: in one query, in a few, or in one per parent | **0.5×** (0.2× – 1.0×) | **0.5×** (0.2× – 0.9×) |
| Includes of many levels | entities with relations of 4 and 5 levels | a whole document, as a screen or an API needs it | **0.9×** (0.8× – 1.0×) | **0.7×** (0.6× – 0.8×) |

- **λORM is faster than Prisma**: heavy queries (0.5×) and includes (0.5×).
- **About the same as Prisma**, less than 20 % apart: groups, joins and includes of many levels.
- **λORM is slower than Prisma**: reads (1.2×).
- **λORM is faster than TypeORM**: heavy queries (0.6×), includes (0.5×) and includes of many levels (0.7×).
- **About the same as TypeORM**, less than 20 % apart: reads, groups and joins.

### Query by query {#by-query}

In milliseconds, the median after warming up: **less is better**.

| Query | What it reads | λORM | Prisma | TypeORM | λORM / Prisma | λORM / TypeORM |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Reads** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 orders, one call each, by their key | 83.2 | 38.7 | 34.3 | 2.1× | 2.4× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 lines with their 16 columns | 5.0 | 3.8 | 4.1 | 1.3× | 1.2× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 lines with their 16 columns | 25.3 | 39.8 | 58.7 | 0.6× | 0.4× |
| **Heavy queries** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 lines with their 16 columns | 294 | 420 | 432 | 0.7× | 0.7× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 lines with 3 columns | 53.3 | 96.1 | 104 | 0.6× | 0.5× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 lines with their 16 columns, by batches | 1 644 | 4 401 | 3 073 | 0.4× | 0.5× |
| **Groups** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 of TPC-H: 10 totals of 5 900 000 lines, in 4 groups | 1 378 | 1 426 | 1 415 | 1.0× | 1.0× |
| [`group.join`](#queries-group-join) | the sales of a year by the nation of the supplier: 5 tables, 5 groups | 2 356 | 2 307 | 2 305 | 1.0× | 1.0× |
| [`group.many`](#queries-group-many) | the totals of the customers with 10 orders or more: some 77 000 groups | 473 | 504 | 451 | 0.9× | 1.0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 lines with columns of 6 tables, in flat rows | 98.6 | 150 | 78.5 | 0.7× | 1.3× |
| [`join.filter`](#queries-join-filter) | the lines of a month, a segment and a brand: the filters are of other tables | 76.8 | 70.7 | 67.7 | 1.1× | 1.1× |
| [`join.top`](#queries-join-top) | Q3 of TPC-H: the 10 orders not sent yet with the highest revenue | 220 | 209 | 215 | 1.1× | 1.0× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 orders with their customer | 42.3 | 58.1 | 48.3 | 0.7× | 0.9× |
| [`include.many`](#queries-include-many) | 10 000 orders with their 40 000 lines | 152 | 312 | 256 | 0.5× | 0.6× |
| [`include.lazy`](#queries-include-lazy) | 500 orders, and the lines of each when they are used (LAZY) | 12.0 | 54.4 | 56.4 | 0.2× | 0.2× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | the same, with the lines of all the orders asked for together | 10.2 | 10.7 | 12.4 | 1.0× | 0.8× |
| **Includes of many levels** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one | 155 | 152 | 254 | 1.0× | 0.6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000 objects | 47.8 | 49.7 | 59.0 | 1.0× | 0.8× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 customers, the same tree: 130 000 objects | 447 | 589 | 628 | 0.8× | 0.7× |
| [`deep.five`](#queries-deep-five) | 20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels | 167 | 217 | 231 | 0.8× | 0.7× |

### Many calls at once {#concurrency}

Calls per second of a [mix of 5 small queries](#queries-mix): **more is better**.

| Calls at once | λORM | Prisma | TypeORM |
| ---: | ---: | ---: | ---: |
| 1 | 1 174 | 1 710 | 1 114 |
| 8 | 4 637 | 2 650 | 2 461 |
| 32 | 5 636 | 2 605 | 2 383 |
| 128 | 5 312 | 2 433 | 2 317 |

### Trips, CPU and memory {#memory}

Of one execution. The trips are the requests to the gateway, or the statements the ORM sends to the database. The CPU,
in ms, adds the one of the program, the gateway and the database. MB is the highest memory of the program. **Less is
better in all.**

| Query | λORM: trips | Prisma: trips | TypeORM: trips | λORM: CPU | Prisma: CPU | TypeORM: CPU | λORM: MB | Prisma: MB | TypeORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 127 | 45.1 | 39.1 | 176 | 164 | 122 |
| `read.rows.1k` | 1 | 1 | 1 | 7.0 | 6.0 | 5.8 | 156 | 188 | 155 |
| `read.rows.10k` | 1 | 1 | 1 | 53.8 | 72.7 | 90.0 | 193 | 270 | 190 |
| `read.rows.100k` | 1 | 1 | 1 | 656 | 737 | 677 | 399 | 753 | 527 |
| `read.columns.100k` | 1 | 1 | 1 | 99.8 | 177 | 169 | 186 | 310 | 256 |
| `read.stream.1m` | 1 | 100 | 1 | 5 366 | 7 642 | 4 004 | 121 | 314 | 96 |
| `group.pricing` | 1 | 1 | 1 | 4 172 | 4 295 | 4 241 | 86 | 91 | 78 |
| `group.join` | 1 | 1 | 1 | 2 459 | 2 381 | 2 392 | 87 | 91 | 73 |
| `group.many` | 1 | 1 | 1 | 1 135 | 1 253 | 1 135 | 163 | 345 | 160 |
| `join.detail` | 1 | 6 | 1 | 294 | 277 | 256 | 212 | 638 | 144 |
| `join.filter` | 1 | 6 | 1 | 223 | 204 | 193 | 96 | 168 | 101 |
| `join.top` | 1 | 1 | 1 | 607 | 590 | 601 | 87 | 92 | 77 |
| `include.one` | 1 | 2 | 1 | 78.0 | 103 | 89.5 | 216 | 396 | 199 |
| `include.many` | 1 | 2 | 1 | 303 | 785 | 479 | 364 | 373 | 359 |
| `include.lazy` | 1 | 504 | 504 | 16.2 | 63.1 | 65.5 | 148 | 189 | 147 |
| `include.lazy.batch` | 1 | 2 | 2 | 15.2 | 16.0 | 19.1 | 146 | 211 | 154 |
| `deep.chain` | 1 | 9 | 1 | 261 | 289 | 424 | 382 | 516 | 146 |
| `deep.tree.100` | 1 | 7 | 1 | 79.9 | 91.4 | 101 | 152 | 257 | 171 |
| `deep.tree.1k` | 1 | 13 | 1 | 925 | 1 278 | 1 106 | 399 | 660 | 391 |
| `deep.five` | 1 | 7 | 1 | 298 | 339 | 394 | 353 | 530 | 251 |

## How each one reads {#how}

- **Prisma** reads the relations with `include`. `groupBy` only groups by columns of one table, so `group.pricing`,
  `group.join` and `join.top` are SQL (`$queryRaw`). It has no cursor of the database: `read.stream.1m` reads pages of
  10 000, each one after the last row of the one before.
- **TypeORM** reads the relations with `relations`, that makes `JOIN`, and the totals with its `QueryBuilder`. Its
  stream gives rows, not entities.
- **In `include.lazy`** the program asks for the lines of each order, with both ORMs.
- **They do not give the same objects**: the client of λORM and TypeORM give the dates as text; Prisma, as `Date`.
- **Node.js runs the program in one thread**: of its 2 CPUs, the JavaScript uses one.

## The conditions {#conditions}

- **Versions**: data-gateway-client-node 0.13.0, Prisma 7.10.1, TypeORM 1.1.4 (Node 22); gateway 9.50.0; PostgreSQL
  17.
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

```js
const orders = await client.execute('Orders.filter(p => p.orderKey <= last)', { last: 40000 })
```

The ones of the ORMs are the ones of the
[program](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node/app), without what it does
with the rows. The names (`last`, `from`…) are the data of the query.

### read.find {#queries-read-find}

500 orders, one call each, by their key.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

Prisma:

```js
await prisma.order.findUnique({ where: { orderKey: key } })
```

TypeORM:

```js
await orders.findOneBy({ orderKey: key })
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

Prisma:

```js
await prisma.lineItem.findMany({ orderBy: [{ orderKey: 'asc' }, { lineNumber: 'asc' }], take: 1000 })
```

TypeORM:

```js
await lines.find({ order: { orderKey: 'ASC', lineNumber: 'ASC' }, take: 1000 })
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

Prisma:

```js
await prisma.lineItem.findMany({
  select: { orderKey: true, lineNumber: true, extendedPrice: true },
  orderBy: [{ orderKey: 'asc' }, { lineNumber: 'asc' }],
  take: 100000
})
```

TypeORM:

```js
await lines.find({
  select: { orderKey: true, lineNumber: true, extendedPrice: true },
  order: { orderKey: 'ASC', lineNumber: 'ASC' },
  take: 100000
})
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 lines with their 16 columns, by batches.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

Prisma:

```js
// it has no cursor of the database: each page begins after the last row of the one before
let last
for (let rest = 1000000; rest > 0; rest -= 10000) {
  const rows = await prisma.lineItem.findMany({
    orderBy: [{ orderKey: 'asc' }, { lineNumber: 'asc' }],
    take: Math.min(10000, rest),
    ...(last && { where: { orderKey: { gte: last.orderKey }, OR: [{ orderKey: { gt: last.orderKey } }, { orderKey: last.orderKey, lineNumber: { gt: last.lineNumber } }] } })
  })
  last = rows.at(-1)
}
```

TypeORM:

```js
// it gives rows, not entities. The program adds the 16 columns with their names
const stream = await lines.createQueryBuilder('l').select([])
  .addSelect('l.orderKey', 'orderKey').addSelect('l.lineNumber', 'lineNumber') // … and the others
  .orderBy('l.orderKey').addOrderBy('l.lineNumber').limit(1000000).stream()
for await (const row of stream) { /* … */ }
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

Prisma:

```js
// groupBy has no totals of an expression: SQL
await prisma.$queryRaw`
  SELECT l_returnflag AS "returnFlag", l_linestatus AS "lineStatus", SUM(l_quantity)::float8 AS "sumQty",
    SUM(l_extendedprice)::float8 AS "sumBase", SUM(l_extendedprice * (1 - l_discount))::float8 AS "sumDisc",
    SUM(l_extendedprice * (1 - l_discount) * (1 + l_tax))::float8 AS "sumCharge", AVG(l_quantity)::float8 AS "avgQty",
    AVG(l_extendedprice)::float8 AS "avgPrice", AVG(l_discount)::float8 AS "avgDisc", COUNT(*)::int AS orders
  FROM lineitem WHERE l_shipdate <= ${until}::date GROUP BY 1, 2 ORDER BY 1, 2`
```

TypeORM:

```js
await lines.createQueryBuilder('l').select([])
  .addSelect('l.returnFlag', 'returnFlag').addSelect('l.lineStatus', 'lineStatus')
  .addSelect('SUM(l.quantity)', 'sumQty').addSelect('SUM(l.extendedPrice)', 'sumBase')
  .addSelect('SUM(l.extendedPrice * (1 - l.discount))', 'sumDisc')
  .addSelect('SUM(l.extendedPrice * (1 - l.discount) * (1 + l.tax))', 'sumCharge')
  .addSelect('AVG(l.quantity)', 'avgQty').addSelect('AVG(l.extendedPrice)', 'avgPrice').addSelect('AVG(l.discount)', 'avgDisc')
  .addSelect('COUNT(1)', 'orders')
  .where('l.shipDate <= :until', { until })
  .groupBy('l.returnFlag').addGroupBy('l.lineStatus').orderBy('l.returnFlag').addOrderBy('l.lineStatus').getRawMany()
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

Prisma:

```js
// groupBy has no columns of other tables: SQL
await prisma.$queryRaw`
  SELECT n_name AS name, COUNT(*)::int AS lines, SUM(l_extendedprice * (1 - l_discount))::float8 AS total
  FROM lineitem JOIN orders ON o_orderkey = l_orderkey JOIN supplier ON s_suppkey = l_suppkey
    JOIN nation ON n_nationkey = s_nationkey JOIN region ON r_regionkey = n_regionkey
  WHERE o_orderdate >= ${from}::date AND o_orderdate < ${until}::date AND r_name = ${region}
  GROUP BY n_name ORDER BY n_name`
```

TypeORM:

```js
await lines.createQueryBuilder('l')
  .innerJoin('l.order', 'o').innerJoin('l.supplier', 's').innerJoin('s.nation', 'n').innerJoin('n.region', 'r')
  .select([]).addSelect('n.name', 'name').addSelect('COUNT(1)', 'lines').addSelect('SUM(l.extendedPrice * (1 - l.discount))', 'total')
  .where('o.orderDate >= :from AND o.orderDate < :until AND r.name = :region', { from, until, region })
  .groupBy('n.name').orderBy('n.name').getRawMany()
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

Prisma:

```js
await prisma.order.groupBy({
  by: ['custKey'],
  _count: { orderKey: true },
  _sum: { totalPrice: true },
  having: { orderKey: { _count: { gte: least } } }
})
```

TypeORM:

```js
await orders.createQueryBuilder('o')
  .select([]).addSelect('o.custKey', 'custKey').addSelect('COUNT(1)', 'orders').addSelect('SUM(o.totalPrice)', 'total')
  .groupBy('o.custKey').having('COUNT(1) >= :least', { least }).getRawMany()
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

Prisma:

```js
await prisma.lineItem.findMany({
  where: { orderKey: { lte: last } },
  select: {
    orderKey: true, lineNumber: true, extendedPrice: true,
    part: { select: { name: true } },
    supplier: { select: { name: true } },
    order: { select: { orderDate: true, customer: { select: { name: true, nation: { select: { name: true } } } } } }
  }
}) // and the program makes the flat rows
```

TypeORM:

```js
await lines.createQueryBuilder('l')
  .innerJoin('l.order', 'o').innerJoin('o.customer', 'c').innerJoin('c.nation', 'n').innerJoin('l.part', 'p').innerJoin('l.supplier', 's')
  .select([]).addSelect('l.orderKey', 'orderKey').addSelect('l.lineNumber', 'lineNumber').addSelect('o.orderDate', 'orderDate')
  .addSelect('c.name', 'customer').addSelect('n.name', 'nation').addSelect('p.name', 'part').addSelect('s.name', 'supplier')
  .addSelect('l.extendedPrice', 'extendedPrice')
  .where('l.orderKey <= :last', { last }).getRawMany()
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

Prisma:

```js
await prisma.lineItem.findMany({
  where: {
    order: { orderDate: { gte: from, lt: until }, customer: { mktSegment: segment } },
    part: { brand }
  },
  select: { /* the same as in join.detail */ }
})
```

TypeORM:

```js
// the same as in join.detail, with
  .where('o.orderDate >= :from AND o.orderDate < :until AND c.mktSegment = :segment AND p.brand = :brand', { from, until, segment, brand })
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

Prisma:

```js
// SQL, as in group.join
await prisma.$queryRaw`
  SELECT l_orderkey AS "orderKey", o_orderdate AS "orderDate", o_shippriority AS "shipPriority",
    SUM(l_extendedprice * (1 - l_discount))::float8 AS revenue
  FROM lineitem JOIN orders ON o_orderkey = l_orderkey JOIN customer ON c_custkey = o_custkey
  WHERE c_mktsegment = ${segment} AND o_orderdate < ${day}::date AND l_shipdate > ${day}::date
  GROUP BY l_orderkey, o_orderdate, o_shippriority ORDER BY revenue DESC, o_orderdate LIMIT 10`
```

TypeORM:

```js
await lines.createQueryBuilder('l').innerJoin('l.order', 'o').innerJoin('o.customer', 'c')
  .select([]).addSelect('l.orderKey', 'orderKey').addSelect('o.orderDate', 'orderDate').addSelect('o.shipPriority', 'shipPriority')
  .addSelect('SUM(l.extendedPrice * (1 - l.discount))', 'revenue')
  .where('c.mktSegment = :segment AND o.orderDate < :day AND l.shipDate > :day', { segment, day })
  .groupBy('l.orderKey').addGroupBy('o.orderDate').addGroupBy('o.shipPriority')
  .orderBy('revenue', 'DESC').addOrderBy('o.orderDate').limit(10).getRawMany()
```

### include.one {#queries-include-one}

10 000 orders with their customer.

Data: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

Prisma:

```js
await prisma.order.findMany({ where: { orderKey: { lte: last } }, include: { customer: true } })
```

TypeORM:

```js
await orders.find({ where: { orderKey: LessThanOrEqual(last) }, relations: { customer: true } })
```

### include.many {#queries-include-many}

10 000 orders with their 40 000 lines.

Data: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Prisma:

```js
await prisma.order.findMany({ where: { orderKey: { lte: last } }, include: { lineItems: true } })
```

TypeORM:

```js
await orders.find({ where: { orderKey: LessThanOrEqual(last) }, relations: { lineItems: true } })
```

### include.lazy {#queries-include-lazy}

500 orders, and the lines of each when they are used (LAZY).

Data: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Prisma:

```js
// it has no lazy relations: the program asks for the lines of each order
const orders = await prisma.order.findMany({ where: { orderKey: { lte: last } } })
for (const order of orders) {
  order.lineItems = await prisma.lineItem.findMany({ where: { orderKey: order.orderKey } })
}
```

TypeORM:

```js
// the program asks for the lines of each order
const found = await orders.find({ where: { orderKey: LessThanOrEqual(last) } })
for (const order of found) order.lineItems = await lines.findBy({ orderKey: order.orderKey })
```

### include.lazy.batch {#queries-include-lazy-batch}

The same, with the lines of all the orders asked for together.

Data: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Prisma:

```js
await prisma.order.findMany({ where: { orderKey: { lte: last } }, include: { lineItems: true } })
```

TypeORM:

```js
// the program asks for the lines of all the orders, and gives them to each one
const found = await orders.find({ where: { orderKey: LessThanOrEqual(last) } })
const byOrder = Map.groupBy(await lines.findBy({ orderKey: In(found.map(o => o.orderKey)) }), l => l.orderKey)
for (const order of found) order.lineItems = byOrder.get(order.orderKey) ?? []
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

Prisma:

```js
await prisma.lineItem.findMany({
  where: { orderKey: { lte: last } },
  include: {
    order: { include: { customer: { include: { nation: { include: { region: true } } } } } },
    part: true,
    supplier: { include: { nation: { include: { region: true } } } }
  }
})
```

TypeORM:

```js
await lines.find({
  where: { orderKey: LessThanOrEqual(last) },
  relations: { order: { customer: { nation: { region: true } } }, part: true, supplier: { nation: { region: true } } }
})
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

Prisma:

```js
await prisma.customer.findMany({
  where: { custKey: { lte: last } },
  include: {
    nation: { include: { region: true } },
    orders: { include: { lineItems: { include: { part: true, supplier: true } } } }
  }
})
```

TypeORM:

```js
await customers.find({
  where: { custKey: LessThanOrEqual(last) },
  relations: { nation: { region: true }, orders: { lineItems: { part: true, supplier: true } } }
})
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

Prisma:

```js
await prisma.supplier.findMany({
  where: { suppKey: { lte: last } },
  include: {
    lineItems: {
      include: { part: true, order: { include: { customer: { include: { nation: { include: { region: true } } } } } } }
    }
  }
})
```

TypeORM:

```js
await suppliers.find({
  where: { suppKey: LessThanOrEqual(last) },
  relations: { lineItems: { part: true, order: { customer: { nation: { region: true } } } } }
})
```

### The queries of the concurrency {#queries-mix}

Each thread or task of the program runs these five, one after the other, with another key each time.

#### Order with its customer and lines

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

Prisma:

```js
await prisma.order.findUnique({ where: { orderKey: key }, include: { customer: true, lineItems: true } })
```

TypeORM:

```js
await orders.find({ where: { orderKey: key }, relations: { customer: true, lineItems: true } })
```

#### Last 20 orders of a customer

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

Prisma:

```js
await prisma.order.findMany({ where: { custKey: key }, orderBy: [{ orderDate: 'desc' }, { orderKey: 'asc' }], take: 20 })
```

TypeORM:

```js
await orders.find({ where: { custKey: key }, order: { orderDate: 'DESC', orderKey: 'ASC' }, take: 20 })
```

#### Totals of a customer by state

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

Prisma:

```js
await prisma.order.groupBy({
  by: ['orderStatus'], where: { custKey: key }, _count: { orderKey: true }, _sum: { totalPrice: true }
})
```

TypeORM:

```js
await orders.createQueryBuilder('o')
  .select([]).addSelect('o.orderStatus', 'status').addSelect('COUNT(1)', 'orders').addSelect('SUM(o.totalPrice)', 'total')
  .where('o.custKey = :key', { key }).groupBy('o.orderStatus').getRawMany()
```

#### Lines of an order with the name of their part

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

Prisma:

```js
await prisma.lineItem.findMany({
  where: { orderKey: key },
  select: { lineNumber: true, quantity: true, extendedPrice: true, part: { select: { name: true } } }
})
```

TypeORM:

```js
await lines.createQueryBuilder('l').innerJoin('l.part', 'p')
  .select([]).addSelect('l.lineNumber', 'lineNumber').addSelect('p.name', 'part').addSelect('l.quantity', 'quantity')
  .addSelect('l.extendedPrice', 'extendedPrice').where('l.orderKey = :key', { key }).getRawMany()
```

#### The whole tree of a customer, 4 levels

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

Prisma:

```js
await prisma.customer.findMany({ where: { custKey: key }, include: { /* the same as in deep.tree */ } })
```

TypeORM:

```js
await customers.find({ where: { custKey: key }, relations: { /* the same as in deep.tree */ } })
```

## Run it {#run}

The test is in [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node),
and needs Docker and Linux:

```sh
cd test/comparison/node
./start --wait                 # everything, from 12 to 19 minutes
./start --only deep --wait     # only some queries
```
