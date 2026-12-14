# Select

This page shows how to read records: all the properties of an entity or only some of them, the first or last record, distinct values and pagination. The SQL shown is the one generated for MySQL.

Every query is based on the schema, from which λORM knows the properties of each entity, its primary key, indexes, relations and constraints. That is why, to read all the properties of an entity, you do not need to list them.

## All the properties of an entity

Reads all the properties of all the products.

**Lambda:**

```typescript
Products
```

**SQL Result:**

```sql
SELECT
    p.ProductID AS id,
    p.ProductName AS name,
    p.SupplierID AS supplierId,
    p.CategoryID AS categoryId,
    p.QuantityPerUnit AS quantity,
    p.UnitPrice AS price,
    p.UnitsInStock AS inStock,
    p.UnitsOnOrder AS onOrder,
    p.ReorderLevel AS reorderLevel,
    p.Discontinued AS discontinued
FROM Products p
```

## One property

Reads only the name of each product.

**Lambda:**

```typescript
Products.map(p => p.name)
```

**SQL Result:**

```sql
SELECT p.ProductName AS name FROM Products p
```

## First

Reads the first product, ordered by its primary key.

**Lambda:**

```typescript
Products.first()
```

**SQL Result:**

```sql
SELECT
    p.ProductID AS id,
    p.ProductName AS name,
    p.SupplierID AS supplierId,
    p.CategoryID AS categoryId,
    p.QuantityPerUnit AS quantity,
    p.UnitPrice AS price,
    p.UnitsInStock AS inStock,
    p.UnitsOnOrder AS onOrder,
    p.ReorderLevel AS reorderLevel,
    p.Discontinued AS discontinued
FROM Products p
ORDER BY p.ProductID asc
LIMIT 0,1
```

`first` can also receive the properties to return, as `map` does: `Products.first(p => ({ name: p.name, price: p.price }))`. In that case the records are ordered by the first property returned.

## Last

Reads the last product, ordered by its primary key.

**Lambda:**

```typescript
Products.last()
```

**SQL Result:**

```sql
SELECT
    p.ProductID AS id,
    p.ProductName AS name,
    p.SupplierID AS supplierId,
    p.CategoryID AS categoryId,
    p.QuantityPerUnit AS quantity,
    p.UnitPrice AS price,
    p.UnitsInStock AS inStock,
    p.UnitsOnOrder AS onOrder,
    p.ReorderLevel AS reorderLevel,
    p.Discontinued AS discontinued
FROM Products p
ORDER BY p.ProductID desc
LIMIT 0,1
```

## Distinct

Reads the distinct combinations of quantity per unit and category name, sorted by category. The category name comes from the `category` relation, so λORM adds the join (see [Join](Join.md)).

**Lambda:**

```typescript
Products
	.distinct(p => ({ quantity: p.quantity, category: p.category.name }))
	.sort(p => p.category)
```

**SQL Result:**

```sql
SELECT DISTINCT p.QuantityPerUnit AS quantity, c.CategoryName AS category
FROM Products p
INNER JOIN Categories c ON c.CategoryID = p.CategoryID
ORDER BY category asc
```

## Pagination

Reads the name and category of the products with a price greater than 10, sorted by category, and returns the first page of 10 records.

**Lambda:**

```typescript
Products
	.filter(p => p.price > 10)
	.map(p => ({ name: p.name, category: p.category.name }))
	.sort(p => p.category)
	.page(1, 10)
```

**SQL Result:**

```sql
SELECT p.ProductName AS name, c.CategoryName AS category
FROM Products p
INNER JOIN Categories c ON c.CategoryID = p.CategoryID
WHERE p.UnitPrice > 10
ORDER BY category asc
LIMIT 0,10
```

`page(page, records)` receives the page number (starting at 1) and the number of records per page. How the page is expressed depends on the dialect: `LIMIT` on MySQL, `OFFSET … FETCH NEXT … ROWS ONLY` on Oracle, and so on.

The page and its size can be variables: `.page(page, size)` with `{ page: 2, size: 20 }` in the data. The sentence is compiled once and each execution writes the numbers of its data, so the [plan](Metadata.md) shows a mark in their place (`LIMIT ⟦page:offset:page:size⟧,⟦page:records:page:size⟧`). A value that is not an integer is an error, never part of the sentence.

## Null and empty values

A read doesn't return the properties whose value is `null`, an empty string `""` or an empty array `[]`, also in the
rows of its includes, to return less data. Two options keep them:

| Option | Keeps the properties whose value is |
|--------|-------------------------------------|
| `includeNull` | `null` |
| `includeEmpty` | `""` or `[]` |

```ts
await gateway.execute('Customers.map(p => [p.id, p.name, p.phone])', {})
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste" }]                   phone is null
await gateway.execute('Customers.map(p => [p.id, p.name, p.phone])', {}, { includeNull: true })
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste", "phone": null }]
```

```sh
dgw x 'Customers.map(p => [p.id, p.name, p.phone])' --include-null
```

They are options of every query: of `execute`, of `execute` in a [transaction](../usage/Transaction.md) and of the
repositories. Only properties are left out: the items of an array stay as they are. A write returns what it returned
before.

## Large reads

Two ways keep a read from bringing more than the gateway, or the application, can hold. See
[Performance](../Performance.md#memory-bounded-by-design).

### At most maxRows rows

```ts
await gateway.execute('Customers.filter(p => p.country == country)', { country: 'USA' }, { maxRows: 1000 })
// TooManyRowsError: Customers gives more than 1000 rows (maxRows): filter it or ask for a page
```

`maxRows` applies to every read. A read without a page runs with `.page(1, maxRows + 1)`, so the database brings at
most one row more and λORM builds nothing beyond it: more than `maxRows` rows is a `TooManyRowsError`, never a silent
cut. `first`, `last` and a page of at most `maxRows` rows run as they are; a bigger page, or one of variables, is
checked after it is read. The rows of the includes are not counted, writes are not limited, and without `maxRows`
nothing changes. The gateway also applies the `maxRows` of the [role](../data-gateway/Security.md#roles) of each
request: the lower of the two wins.

### In batches: streaming {#in-batches-executestream}

```ts
for await (const order of gateway.stream('Orders.filter(p => p.status == status).include(p => p.lines)', { status: 'new' }, { batchSize: 500 })) {
	await send(order)
}
```

```sh
dgw stream 'Orders.filter(p => p.status == status).include(p => p.lines)' -v status=new --batch-size 500 > orders.ndjson
```

A read in streaming gives its rows as the gateway reads them, in batches of at most `batchSize` (1 000 by default),
each as `execute` would answer it (with its includes, without the empty properties), so neither the gateway nor the
application holds the whole result. Over REST it is [`POST /execute`](../data-gateway/Rest.md) with
`Accept: application/x-ndjson`, one row per line; the clients have `stream`, and dgw `dgw stream`.

| Engine | How the gateway reads it |
| --- | --- |
| PostgreSQL | a cursor of the database: `DECLARE … NO SCROLL CURSOR` and `FETCH`, one batch at a time |
| MySQL, MariaDB, SQL Server, Oracle, MongoDB, SQLite, Http, Grpc | the read is whole, given in batches |

- Stopping the read (`break` in the loop, closing the connection) stops it in the gateway and closes the cursor.
- A write is an error, and so is a query across sources or with a transformation (they are solved in memory: use
  `execute`). With `maxRows`, a row more is a `TooManyRowsError`.
- The [listeners](../schema/SchemaExample-Listener.md) of reads run `before` at its start and `after` at its end, also
  when it is stopped (`result` without the rows). With [traces](../schema/Observability.md), a span
  `lambdaorm.executeStream` holds the sentences of its batches.

## Usage

The same query, with the minimum price as a variable (`minPrice`), run in three ways.

### Node

With the [Node client](../clients/node/index.md):

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'
import { Products } from './domain/model' // model generated by `dgw build`

declare const minPrice: number

(async () => {
	const gateway = await connect('http://localhost:8080/northwind', { apiKey: process.env.GATEWAY_KEY })
	try {
		// products with a price greater than minPrice, with their category, first page of 10
		const query = () => Products
			.filter(p => p.price > minPrice)
			.map(p => ({ name: p.name, category: p.category.name }))
			.sort(p => p.category)
			.page(1, 10)
		const result = await gateway.execute(query, { minPrice: 10 })
		console.log(JSON.stringify(result, null, 2))
	} catch (error: any) {
		console.error(error.stack)
	} finally {
		// closes the connection
		await gateway.close()
	}
})()
```

### CLI

With [dgw](../clients/cli/index.md):

```sh
dgw x 'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, category: p.category.name })).sort(p => p.category).page(1, 10)' -v minPrice=10 -o table
```

### REST

Through the [REST API](../data-gateway/Rest.md) of the gateway:

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)", "data": {"minPrice": 10}}'
```
