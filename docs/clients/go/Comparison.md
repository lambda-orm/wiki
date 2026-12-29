# Comparison {#comparison}

The same queries on the same PostgreSQL from **Go**: λORM with its [client](index.md), over HTTP through the Data
Gateway, and GORM, straight to the database. How λORM does in the other languages is in
[Performance](../../Performance.md#clients-and-orms).

Measured on 2026-12-29 with versions of the gateway and of the clients that **are not published yet**: with the
published ones the times are others.

## What is compared {#compared}

| Variant | What it is | The way of a query |
| --- | --- | --- |
| λORM | the client of λORM for the language: it sends the query, a text, and reads the answer into the objects of the program | program → HTTP → Data Gateway → PostgreSQL |
| GORM | an ORM of structs with tags, on the `pgx` driver | program → PostgreSQL |

The data are the ones of [TPC-H](https://www.tpc.org/tpch/), the model of a wholesaler: the customers place orders,
each order has some 4 lines, and each line is of a part and of a supplier. The customers and the suppliers are of a
nation, and the nation of a region.

## Results {#results}

### By type of query {#by-type}

How many times the time of the ORM λORM takes: **less than 1 is that λORM is faster**. It is the geometric mean of the
queries of each type, and between brackets the lowest and the highest.

| Type of query | What it is | What it shows | λORM / GORM |
| --- | --- | --- | ---: |
| Reads | one call for each row, or a few rows | what each call costs: the way through the gateway weighs the most here | **1.2×** (0.5× – 2.9×) |
| Heavy queries | 100 000 rows, and 1 000 000 by batches | how fast the rows are decoded and turned into objects | **0.4×** (0.4× – 0.5×) |
| Groups | totals: the database does the work | that the sentence is as good as the one of the ORM | **1.0×** (1.0× – 1.0×) |
| Joins | flat rows with columns of several tables | reports and lists: columns of the related entities, without their objects | **1.0×** (0.9× – 1.2×) |
| Includes | entities with one relation | how the children are read: in one query, in a few, or in one per parent | **0.7×** (0.3× – 2.0×) |
| Includes of many levels | entities with relations of 4 and 5 levels | a whole document, as a screen or an API needs it | **0.7×** (0.5× – 0.9×) |

- **λORM is faster than GORM**: heavy queries (0.4×), includes (0.7×) and includes of many levels (0.7×).
- **About the same as GORM**, less than 20 % apart: groups and joins.
- **λORM is slower than GORM**: reads (1.2×).

### Query by query {#by-query}

In milliseconds, the median after warming up: **less is better**.

| Query | What it reads | λORM | GORM | λORM / GORM |
| --- | --- | ---: | ---: | ---: |
| **Reads** |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 orders, one call each, by their key | 49.2 | 16.8 | 2.9× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 lines with their 16 columns | 3.3 | 2.8 | 1.2× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 lines with their 16 columns | 14.3 | 28.5 | 0.5× |
| **Heavy queries** |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 lines with their 16 columns | 109 | 292 | 0.4× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 lines with 3 columns | 29.7 | 65.2 | 0.5× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 lines with their 16 columns, by batches | 1 290 | 3 580 | 0.4× |
| **Groups** |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 of TPC-H: 10 totals of 5 900 000 lines, in 4 groups | 1 255 | 1 269 | 1.0× |
| [`group.join`](#queries-group-join) | the sales of a year by the nation of the supplier: 5 tables, 5 groups | 2 276 | 2 273 | 1.0× |
| [`group.many`](#queries-group-many) | the totals of the customers with 10 orders or more: some 77 000 groups | 442 | 433 | 1.0× |
| **Joins** |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 lines with columns of 6 tables, in flat rows | 80.0 | 84.5 | 0.9× |
| [`join.filter`](#queries-join-filter) | the lines of a month, a segment and a brand: the filters are of other tables | 71.6 | 61.9 | 1.2× |
| [`join.top`](#queries-join-top) | Q3 of TPC-H: the 10 orders not sent yet with the highest revenue | 202 | 191 | 1.1× |
| **Includes** |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 orders with their customer | 70.9 | 34.9 | 2.0× |
| [`include.many`](#queries-include-many) | 10 000 orders with their 40 000 lines | 74.1 | 193 | 0.4× |
| [`include.lazy`](#queries-include-lazy) | 500 orders, and the lines of each when they are used (LAZY) | 6.5 | 24.1 | 0.3× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | the same, with the lines of all the orders asked for together | 6.3 | 7.3 | 0.9× |
| **Includes of many levels** |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 lines with their order, customer, part and supplier, up to the regions: 4 levels to one | 76.3 | 158 | 0.5× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 customers with their nation, region, orders, lines, parts and suppliers: 4 levels, 13 000 objects | 32.9 | 36.3 | 0.9× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 customers, the same tree: 130 000 objects | 237 | 399 | 0.6× |
| [`deep.five`](#queries-deep-five) | 20 suppliers with their 12 000 lines, the part, the order, its customer, nation and region: 5 levels | 126 | 163 | 0.8× |

### Many calls at once {#concurrency}

Calls per second of a [mix of 5 small queries](#queries-mix): **more is better**.

| Calls at once | λORM | GORM |
| ---: | ---: | ---: |
| 1 | 1 849 | 2 112 |
| 8 | 9 276 | 5 554 |
| 32 | 11 218 | 5 687 |
| 128 | 11 013 | 5 677 |

### Trips, CPU and memory {#memory}

Of one execution. The trips are the requests to the gateway, or the statements the ORM sends to the database. The CPU,
in ms, adds the one of the program, the gateway and the database. MB is the highest memory of the program. **Less is
better in all.**

| Query | λORM: trips | GORM: trips | λORM: CPU | GORM: CPU | λORM: MB | GORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 71.2 | 19.8 | 17 | 18 |
| `read.rows.1k` | 1 | 1 | 3.5 | 3.7 | 17 | 19 |
| `read.rows.10k` | 1 | 1 | 40.5 | 41.0 | 25 | 27 |
| `read.rows.100k` | 1 | 1 | 393 | 410 | 130 | 143 |
| `read.columns.100k` | 1 | 1 | 110 | 94.8 | 25 | 27 |
| `read.stream.1m` | 1 | 1 | 3 349 | 4 821 | 17 | 19 |
| `group.pricing` | 1 | 1 | 3 786 | 3 827 | 13 | 13 |
| `group.join` | 1 | 1 | 2 392 | 2 317 | 13 | 13 |
| `group.many` | 1 | 1 | 1 082 | 1 078 | 21 | 23 |
| `join.detail` | 1 | 1 | 276 | 244 | 26 | 27 |
| `join.filter` | 1 | 1 | 215 | 187 | 17 | 18 |
| `join.top` | 1 | 1 | 557 | 553 | 14 | 13 |
| `include.one` | 1 | 1 | 65.2 | 65.0 | 37 | 29 |
| `include.many` | 1 | 2 | 181 | 630 | 65 | 91 |
| `include.lazy` | 1 | 504 | 9.7 | 30.8 | 18 | 20 |
| `include.lazy.batch` | 1 | 2 | 9.5 | 10.5 | 18 | 20 |
| `deep.chain` | 1 | 1 | 162 | 295 | 68 | 54 |
| `deep.tree.100` | 1 | 3 | 56.6 | 67.3 | 27 | 28 |
| `deep.tree.1k` | 1 | 3 | 529 | 873 | 117 | 132 |
| `deep.five` | 1 | 2 | 205 | 340 | 72 | 54 |

## How each one reads {#how}

- **GORM** reads the relations to one with `Joins`, in the same statement, and the ones to many with `Preload`, that
  is one more statement for each list. It has no lazy relations: in `include.lazy` the program asks for the lines of
  each order.
- **The totals of GORM are SQL in text**: `Select`, `Group` and `Having` take the names of the columns of the
  database.
- **The program raises the free connections** of the client of λORM to 128, by `http.DefaultTransport`.

## The conditions {#conditions}

- **Versions**: client-go v0.13.0, GORM v1.31.2 with pgx (Go 1.25); gateway 9.49.0 with changes not published yet;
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

```go
orders, err := gateway.ExecuteInto[[]Order](ctx, client, "Orders.filter(p => p.orderKey <= last)", map[string]any{"last": 40000}, nil)
```

The ones of the ORMs are the ones of the
[program](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/go/app), without what it does with
the rows. The names (`last`, `from`…) are the data of the query.

### read.find {#queries-read-find}

500 orders, one call each, by their key.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

GORM:

```go
var order Order
db.First(&order, key)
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

GORM:

```go
var lines []LineItem
db.Order("l_orderkey, l_linenumber").Limit(1000).Find(&lines)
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

GORM:

```go
var rows []LinePrice
db.Model(&LineItem{}).
	Select("l_orderkey AS order_key, l_linenumber AS line_number, l_extendedprice AS extended_price").
	Order("l_orderkey, l_linenumber").Limit(100000).Scan(&rows)
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 lines with their 16 columns, by batches.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

GORM:

```go
rows, err := db.Model(&LineItem{}).Order("l_orderkey, l_linenumber").Limit(1000000).Rows()
for rows.Next() {
	var line LineItem
	db.ScanRows(rows, &line)
}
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

GORM:

```go
var rows []Pricing
db.Model(&LineItem{}).
	Select("l_returnflag AS return_flag, l_linestatus AS line_status, SUM(l_quantity) AS sum_qty, SUM(l_extendedprice) AS sum_base, "+
		"SUM(l_extendedprice * (1 - l_discount)) AS sum_disc, SUM(l_extendedprice * (1 - l_discount) * (1 + l_tax)) AS sum_charge, "+
		"AVG(l_quantity) AS avg_qty, AVG(l_extendedprice) AS avg_price, AVG(l_discount) AS avg_disc, COUNT(*) AS orders").
	Where("l_shipdate <= ?", until).
	Group("l_returnflag, l_linestatus").Order("l_returnflag, l_linestatus").Scan(&rows)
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

GORM:

```go
var rows []NationTotal
db.Model(&LineItem{}).
	Joins("JOIN orders ON o_orderkey = l_orderkey").Joins("JOIN supplier ON s_suppkey = l_suppkey").
	Joins("JOIN nation ON n_nationkey = s_nationkey").Joins("JOIN region ON r_regionkey = n_regionkey").
	Select("n_name AS name, COUNT(*) AS lines, SUM(l_extendedprice * (1 - l_discount)) AS total").
	Where("o_orderdate >= ? AND o_orderdate < ? AND r_name = ?", from, until, region).
	Group("n_name").Order("n_name").Scan(&rows)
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

GORM:

```go
var rows []CustomerTotal
db.Model(&Order{}).Select("o_custkey AS cust_key, COUNT(*) AS orders, SUM(o_totalprice) AS total").
	Group("o_custkey").Having("COUNT(*) >= ?", least).Scan(&rows)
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

GORM:

```go
var rows []LineDetail
db.Model(&LineItem{}).
	Joins("JOIN orders ON o_orderkey = l_orderkey").Joins("JOIN customer ON c_custkey = o_custkey").
	Joins("JOIN nation ON n_nationkey = c_nationkey").Joins("JOIN part ON p_partkey = l_partkey").
	Joins("JOIN supplier ON s_suppkey = l_suppkey").
	Select("l_orderkey AS order_key, l_linenumber AS line_number, o_orderdate AS order_date, c_name AS customer, n_name AS nation, "+
		"p_name AS part, s_name AS supplier, l_extendedprice AS extended_price").
	Where("l_orderkey <= ?", last).Scan(&rows)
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

GORM:

```go
// the same as in join.detail, with
	Where("o_orderdate >= ? AND o_orderdate < ? AND c_mktsegment = ? AND p_brand = ?", from, until, segment, brand)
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

GORM:

```go
var rows []TopOrder
db.Model(&LineItem{}).
	Joins("JOIN orders ON o_orderkey = l_orderkey").Joins("JOIN customer ON c_custkey = o_custkey").
	Select("l_orderkey AS order_key, o_orderdate AS order_date, o_shippriority AS ship_priority, "+
		"SUM(l_extendedprice * (1 - l_discount)) AS revenue").
	Where("c_mktsegment = ? AND o_orderdate < ? AND l_shipdate > ?", segment, day, day).
	Group("l_orderkey, o_orderdate, o_shippriority").Order("revenue DESC, o_orderdate").Limit(10).Scan(&rows)
```

### include.one {#queries-include-one}

10 000 orders with their customer.

Data: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

GORM:

```go
var orders []Order
db.Joins("Customer").Where("o_orderkey <= ?", last).Find(&orders)
```

### include.many {#queries-include-many}

10 000 orders with their 40 000 lines.

Data: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

GORM:

```go
var orders []Order
db.Preload("LineItems").Where("o_orderkey <= ?", last).Find(&orders)
```

### include.lazy {#queries-include-lazy}

500 orders, and the lines of each when they are used (LAZY).

Data: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

GORM:

```go
// it has no lazy relations: the program asks for the lines of each order
var orders []Order
db.Where("o_orderkey <= ?", last).Find(&orders)
for i := range orders {
	db.Where("l_orderkey = ?", orders[i].OrderKey).Find(&orders[i].LineItems)
}
```

### include.lazy.batch {#queries-include-lazy-batch}

The same, with the lines of all the orders asked for together.

Data: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

GORM:

```go
var orders []Order
db.Preload("LineItems").Where("o_orderkey <= ?", last).Find(&orders)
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

GORM:

```go
var lines []LineItem
db.Joins("Order").Joins("Order.Customer").Joins("Order.Customer.Nation").Joins("Order.Customer.Nation.Region").
	Joins("Part").
	Joins("Supplier").Joins("Supplier.Nation").Joins("Supplier.Nation.Region").
	Where("l_orderkey <= ?", last).Find(&lines)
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

GORM:

```go
var customers []Customer
db.Joins("Nation").Joins("Nation.Region").
	Preload("Orders.LineItems", func(db *gorm.DB) *gorm.DB { return db.Joins("Part").Joins("Supplier") }).
	Where("c_custkey <= ?", last).Find(&customers)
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

GORM:

```go
var suppliers []Supplier
db.Preload("LineItems", func(db *gorm.DB) *gorm.DB {
	return db.Joins("Order").Joins("Order.Customer").Joins("Order.Customer.Nation").Joins("Order.Customer.Nation.Region").Joins("Part")
}).Where("s_suppkey <= ?", last).Find(&suppliers)
```

### The queries of the concurrency {#queries-mix}

Each thread or task of the program runs these five, one after the other, with another key each time.

#### Order with its customer and lines

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

GORM:

```go
var orders []Order
db.Joins("Customer").Preload("LineItems").Where("o_orderkey = ?", key).Find(&orders)
```

#### Last 20 orders of a customer

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

GORM:

```go
var orders []Order
db.Where("o_custkey = ?", key).Order("o_orderdate DESC, o_orderkey").Limit(20).Find(&orders)
```

#### Totals of a customer by state

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

GORM:

```go
var rows []StatusTotal
db.Model(&Order{}).Select("o_orderstatus AS status, COUNT(*) AS orders, SUM(o_totalprice) AS total").
	Where("o_custkey = ?", key).Group("o_orderstatus").Scan(&rows)
```

#### Lines of an order with the name of their part

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

GORM:

```go
var rows []PartLine
db.Model(&LineItem{}).Joins("JOIN part ON p_partkey = l_partkey").
	Select("l_linenumber AS line_number, p_name AS part, l_quantity AS quantity, l_extendedprice AS extended_price").
	Where("l_orderkey = ?", key).Scan(&rows)
```

#### The whole tree of a customer, 4 levels

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

GORM:

```go
// the same as in deep.tree, with
	Where("c_custkey = ?", key)
```

## Run it {#run}

The test is in [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/go), and
needs Docker and Linux:

```sh
cd test/comparison/go
./start --wait                 # everything, from 12 to 19 minutes
./start --only deep --wait     # only some queries
```
