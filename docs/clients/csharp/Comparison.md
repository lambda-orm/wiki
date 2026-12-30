# Comparison {#comparison}

The same queries on the same PostgreSQL from **C#**: λORM with its [client](index.md), over HTTP through the Data
Gateway, and EF Core, straight to the database. How λORM does in the other languages is in
[Performance](../../Performance.md#clients-and-orms).

Measured on 2026-12-29 with the published gateway, 9.50.0. The clients have improvements that **are not published
yet**: with the published ones the times are others.

## What is compared {#compared}

| Variant | What it is | The way of a query |
| --- | --- | --- |
| λORM | the client of λORM for the language: it sends the query, a text, and reads the answer into the objects of the program | program → HTTP → Data Gateway → PostgreSQL |
| EF Core | the ORM of Microsoft for .NET, with LINQ, on Npgsql | program → PostgreSQL |

The data are the ones of [TPC-H](https://www.tpc.org/tpch/), the model of a wholesaler: the customers place orders,
each order has some 4 lines, and each line is of a part and of a supplier. The customers and the suppliers are of a
nation, and the nation of a region.

## Results {#results}

### By type of query {#by-type}

How many times the time of the ORM λORM takes: **less than 1 is that λORM is faster**. It is the geometric mean of the
queries of each type, and between brackets the lowest and the highest.

| Type of query | What it is | What it shows | λORM / EF Core |
| --- | --- | --- | ---: |
| Reads | one call for each row, or a few rows | what each call costs: the way through the gateway weighs the most here | **1.4×** (0.9× – 2.2×) |
| Heavy queries | 100 000 rows, and 1 000 000 by batches | how fast the rows are decoded and turned into objects | **1.2×** (0.9× – 1.4×) |
| Groups | totals: the database does the work | that the sentence is as good as the one of the ORM | **1.0×** (1.0× – 1.0×) |
| Joins | flat rows with columns of several tables | reports and lists: columns of the related entities, without their objects | **1.1×** (1.0× – 1.2×) |
| Includes | entities with one relation | how the children are read: in one query, in a few, or in one per parent | **0.4×** (0.1× – 1.0×) |
| Includes of many levels | entities with relations of 4 and 5 levels | a whole document, as a screen or an API needs it | **0.5×** (0.4× – 0.6×) |

- **λORM is faster than EF Core**: includes (0.4×) and includes of many levels (0.5×).
- **About the same as EF Core**, less than 20 % apart: heavy queries, groups and joins.
- **λORM is slower than EF Core**: reads (1.4×).

### Query by query {#by-query}

In milliseconds, the median after warming up: **less is better**.

| Query | What it reads | λORM | EF Core | λORM / EF Core |
| --- | --- | ---: | ---: | ---: |
| **Reads** |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 orders, one call each, by their key | 43.2 | 48.4 | 0.9× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 lines with their 16 columns | 2.9 | 1.3 | 2.2× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 lines with their 16 columns | 13.6 | 10.7 | 1.3× |
| **Heavy queries** |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 lines with their 16 columns | 118 | 129 | 0.9× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 lines with 3 columns | 40.0 | 33.0 | 1.2× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 lines with their 16 columns, by batches | 1 359 | 956 | 1.4× |
| **Groups** |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 of TPC-H: 10 totals of 5 900 000 lines, in 4 groups | 1 458 | 1 491 | 1.0× |
| [`group.join`](#queries-group-join) | the sales of a year by the nation of the supplier: 5 tables, 5 groups | 2 383 | 2 323 | 1.0× |
| [`group.many`](#queries-group-many) | the totals of the customers with 10 orders or more: some 77 000 groups | 457 | 466 | 1.0× |
| **Joins** |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 lines with columns of 6 tables, in flat rows | 87.8 | 76.2 | 1.2× |
| [`join.filter`](#queries-join-filter) | the lines of a month, a segment and a brand: the filters are of other tables | 78.4 | 69.4 | 1.1× |
| [`join.top`](#queries-join-top) | Q3 of TPC-H: the 10 orders not sent yet with the highest revenue | 220 | 218 | 1.0× |
| **Includes** |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 orders with their customer | 32.6 | 35.2 | 0.9× |
| [`include.many`](#queries-include-many) | 10 000 orders with their 40 000 lines | 76.6 | 172 | 0.4× |
| [`include.lazy`](#queries-include-lazy) | 500 orders, and the lines of each when they are used (LAZY) | 6.0 | 106 | 0.1× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | the same, with the lines of all the orders asked for together | 7.2 | 7.0 | 1.0× |
| **Includes of many levels** |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one | 99.8 | 159 | 0.6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000 objects | 33.7 | 79.1 | 0.4× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 customers, the same tree: 130 000 objects | 272 | 747 | 0.4× |
| [`deep.five`](#queries-deep-five) | 20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels | 106 | 246 | 0.4× |

### Many calls at once {#concurrency}

Calls per second of a [mix of 5 small queries](#queries-mix): **more is better**.

| Calls at once | λORM | EF Core |
| ---: | ---: | ---: |
| 1 | 1 866 | 1 300 |
| 8 | 10 038 | 3 294 |
| 32 | 11 243 | 3 218 |
| 128 | 11 072 | 3 267 |

### Trips, CPU and memory {#memory}

Of one execution. The trips are the requests to the gateway, or the statements the ORM sends to the database. The CPU,
in ms, adds the one of the program, the gateway and the database. MB is the highest memory of the program. **Less is
better in all.**

| Query | λORM: trips | EF Core: trips | λORM: CPU | EF Core: CPU | λORM: MB | EF Core: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 96.6 | 129 | 84 | 125 |
| `read.rows.1k` | 1 | 1 | 3.6 | 3.8 | 78 | 125 |
| `read.rows.10k` | 1 | 1 | 34.1 | 29.7 | 137 | 163 |
| `read.rows.100k` | 1 | 1 | 365 | 305 | 146 | 201 |
| `read.columns.100k` | 1 | 1 | 121 | 90.5 | 90 | 140 |
| `read.stream.1m` | 1 | 1 | 3 447 | 2 829 | 76 | 121 |
| `group.pricing` | 1 | 1 | 4 435 | 4 500 | 57 | 107 |
| `group.join` | 1 | 1 | 2 495 | 2 429 | 57 | 109 |
| `group.many` | 1 | 1 | 1 177 | 1 188 | 88 | 137 |
| `join.detail` | 1 | 1 | 294 | 255 | 113 | 160 |
| `join.filter` | 1 | 1 | 244 | 232 | 80 | 127 |
| `join.top` | 1 | 1 | 633 | 631 | 64 | 109 |
| `include.one` | 1 | 1 | 72.8 | 103 | 128 | 164 |
| `include.many` | 1 | 1 | 207 | 370 | 162 | 173 |
| `include.lazy` | 1 | 504 | 9.8 | 232 | 72 | 146 |
| `include.lazy.batch` | 1 | 2 | 10.6 | 13.7 | 71 | 133 |
| `deep.chain` | 1 | 1 | 188 | 454 | 160 | 188 |
| `deep.tree.100` | 1 | 1 | 59.7 | 176 | 89 | 132 |
| `deep.tree.1k` | 1 | 1 | 679 | 1 768 | 225 | 226 |
| `deep.five` | 1 | 1 | 218 | 499 | 160 | 184 |

## How each one reads {#how}

- **EF Core** reads without tracking (`NoTracking`), with a pool of contexts. `Include` brings everything in **one
  statement with `JOIN`**, its default: the columns of the parent come again in each row of the list.
  `include.lazy.batch` uses `AsSplitQuery`, that is a statement for each list.
- **`include.lazy`** asks for the lines of each order with `LoadAsync`, that needs the context to track the orders.
- **All the queries are LINQ**, also the totals: none needs SQL.

## The conditions {#conditions}

- **Versions**: LambdaOrm.DataGateway.Client 0.10.0, EF Core 10.0.16 with Npgsql 10.0.4 (.NET 10); gateway 9.50.0;
  PostgreSQL 17.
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

```csharp
var orders = await client.ExecuteAsync<List<Order>>("Orders.filter(p => p.orderKey <= last)", new Dictionary<string, object?> { ["last"] = 40000 });
```

The ones of the ORMs are the ones of the
[program](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp/app), without what it does
with the rows. The names (`last`, `from`…) are the data of the query.

### read.find {#queries-read-find}

500 orders, one call each, by their key.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

EF Core:

```csharp
await db.Orders.SingleAsync(o => o.OrderKey == key);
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

EF Core:

```csharp
await db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(1000).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(100000)
    .Select(l => new LinePrice(l.OrderKey, l.LineNumber, l.ExtendedPrice)).ToListAsync();
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 lines with their 16 columns, by batches.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

EF Core:

```csharp
await foreach (var line in db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(1000000).AsAsyncEnumerable()) { }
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

EF Core:

```csharp
await db.LineItems.Where(l => l.ShipDate <= until)
    .GroupBy(l => new { l.ReturnFlag, l.LineStatus }).OrderBy(g => g.Key.ReturnFlag).ThenBy(g => g.Key.LineStatus)
    .Select(g => new Pricing(g.Key.ReturnFlag, g.Key.LineStatus, g.Sum(l => l.Quantity), g.Sum(l => l.ExtendedPrice),
        g.Sum(l => l.ExtendedPrice * (1 - l.Discount)), g.Sum(l => l.ExtendedPrice * (1 - l.Discount) * (1 + l.Tax)),
        g.Average(l => l.Quantity), g.Average(l => l.ExtendedPrice), g.Average(l => l.Discount), g.Count())).ToListAsync();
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

EF Core:

```csharp
await db.LineItems
    .Where(l => l.Order.OrderDate >= from && l.Order.OrderDate < until && l.Supplier.Nation.Region.Name == region)
    .GroupBy(l => l.Supplier.Nation.Name).OrderBy(g => g.Key)
    .Select(g => new NationTotal(g.Key, g.Count(), g.Sum(l => l.ExtendedPrice * (1 - l.Discount)))).ToListAsync();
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

EF Core:

```csharp
await db.Orders.GroupBy(o => o.CustKey).Where(g => g.Count() >= least)
    .Select(g => new CustomerTotal(g.Key, g.Count(), g.Sum(o => o.TotalPrice))).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey <= last)
    .Select(l => new LineDetail(l.OrderKey, l.LineNumber, l.Order.OrderDate, l.Order.Customer.Name, l.Order.Customer.Nation.Name,
        l.Part.Name, l.Supplier.Name, l.ExtendedPrice)).ToListAsync();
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

EF Core:

```csharp
await db.LineItems
    .Where(l => l.Order.OrderDate >= from && l.Order.OrderDate < until && l.Order.Customer.MktSegment == segment && l.Part.Brand == brand)
    .Select(l => new LineDetail(/* the same as in join.detail */)).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.Order.Customer.MktSegment == segment && l.Order.OrderDate < day && l.ShipDate > day)
    .GroupBy(l => new { l.OrderKey, l.Order.OrderDate, l.Order.ShipPriority })
    .Select(g => new { g.Key.OrderKey, g.Key.OrderDate, g.Key.ShipPriority, Revenue = g.Sum(l => l.ExtendedPrice * (1 - l.Discount)) })
    .OrderByDescending(t => t.Revenue).ThenBy(t => t.OrderDate).Take(10)
    .Select(t => new TopOrder(t.OrderKey, t.OrderDate, t.ShipPriority, t.Revenue)).ToListAsync();
```

### include.one {#queries-include-one}

10 000 orders with their customer.

Data: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.Customer).ToListAsync();
```

### include.many {#queries-include-many}

10 000 orders with their 40 000 lines.

Data: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.LineItems).ToListAsync();
```

### include.lazy {#queries-include-lazy}

500 orders, and the lines of each when they are used (LAZY).

Data: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
// the lines of each order are asked for when they are used
var orders = await db.Orders.Where(o => o.OrderKey <= last).AsTracking().ToListAsync();
foreach (var order in orders) await db.Entry(order).Collection(o => o.LineItems).LoadAsync();
```

### include.lazy.batch {#queries-include-lazy-batch}

The same, with the lines of all the orders asked for together.

Data: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.LineItems).AsSplitQuery().ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey <= last)
    .Include(l => l.Order.Customer.Nation.Region).Include(l => l.Part).Include(l => l.Supplier.Nation.Region).ToListAsync();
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

EF Core:

```csharp
await db.Customers.Where(c => c.CustKey <= last).Include(c => c.Nation.Region)
    .Include(c => c.Orders).ThenInclude(o => o.LineItems).ThenInclude(l => l.Part)
    .Include(c => c.Orders).ThenInclude(o => o.LineItems).ThenInclude(l => l.Supplier).ToListAsync();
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

EF Core:

```csharp
await db.Suppliers.Where(s => s.SuppKey <= last)
    .Include(s => s.LineItems).ThenInclude(l => l.Part)
    .Include(s => s.LineItems).ThenInclude(l => l.Order.Customer.Nation.Region).ToListAsync();
```

### The queries of the concurrency {#queries-mix}

Each thread or task of the program runs these five, one after the other, with another key each time.

#### Order with its customer and lines

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey == key).Include(o => o.Customer).Include(o => o.LineItems).ToListAsync();
```

#### Last 20 orders of a customer

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

EF Core:

```csharp
await db.Orders.Where(o => o.CustKey == key).OrderByDescending(o => o.OrderDate).ThenBy(o => o.OrderKey).Take(20).ToListAsync();
```

#### Totals of a customer by state

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

EF Core:

```csharp
await db.Orders.Where(o => o.CustKey == key).GroupBy(o => o.OrderStatus)
    .Select(g => new StatusTotal(g.Key, g.Count(), g.Sum(o => o.TotalPrice))).ToListAsync();
```

#### Lines of an order with the name of their part

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey == key)
    .Select(l => new PartLine(l.LineNumber, l.Part.Name, l.Quantity, l.ExtendedPrice)).ToListAsync();
```

#### The whole tree of a customer, 4 levels

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

EF Core:

```csharp
await db.Customers.Where(c => c.CustKey == key)/* the includes of deep.tree */.ToListAsync();
```

## Run it {#run}

The test is in [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp),
and needs Docker and Linux:

```sh
cd test/comparison/csharp
./start --wait                 # everything, from 12 to 19 minutes
./start --only deep --wait     # only some queries
```
