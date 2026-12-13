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

The page and its size can be variables: `.page(page, size)` with `{ page: 2, size: 20 }` in the data. The sentence is compiled once and each execution writes the numbers of its data, so `orm.plan` shows a mark in their place (`LIMIT ⟦page:offset:page:size⟧,⟦page:records:page:size⟧`). A value that is not an integer is an error, never part of the sentence (since `@lambdaorm/lib` 6.1.0).

## Null and empty values

Since `@lambdaorm/lib` 5.0.0, a read doesn't return the properties whose value is `null`, an empty string `""` or an
empty array `[]`, also in the rows of its includes, to return less data. Two options keep them:

| Option | Keeps the properties whose value is |
|--------|-------------------------------------|
| `includeNull` | `null` |
| `includeEmpty` | `""` or `[]` |

```ts
await orm.execute('Customers.map(p => [p.id, p.name, p.phone])', {})
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste" }]                   phone is null
await orm.execute('Customers.map(p => [p.id, p.name, p.phone])', {}, { includeNull: true })
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste", "phone": null }]
```

They are options of `orm.execute`, of `tr.execute` in a [transaction](../usage/Transaction.md) and of `executeList`.
Only properties are left out: the items of an array stay as they are. A write returns what it returned before.

## Large reads

Two options of `orm.execute` keep a read from bringing more than the process can hold. See
[Performance](../Performance.md#memory-bounded-by-design).

### At most maxRows rows

```ts
await orm.execute('Customers.filter(p => p.country == country)', { country: 'USA' }, { maxRows: 1000 })
// TooManyRowsError: Customers gives more than 1000 rows (maxRows): filter it or ask for a page
```

Since `@lambdaorm/lib` 7.1.0, `maxRows` applies to every read (before, only to [queries across
sources](CrossSource.md)). A read without a page runs with `.page(1, maxRows + 1)`, so the database brings at most one
row more and λORM builds nothing beyond it: more than `maxRows` rows is a `TooManyRowsError`, never a silent cut.
`first`, `last` and a page of at most `maxRows` rows run as they are; a bigger page, or one of variables, is checked
after it is read. The rows of the includes are not counted, writes are not limited, and without `maxRows` nothing
changes. The [Data Gateway](../data-gateway/Security.md#roles) passes the `maxRows` of the role of each request.

### In batches: executeStream

```ts
for await (const orders of orm.executeStream('Orders.filter(p => p.status == status).include(p => p.lines)', { status: 'new' }, { batchSize: 500 })) {
	await send(orders)
}
```

`orm.executeStream(query, data, { batchSize })` (since `@lambdaorm/lib` 7.1.0) gives the rows of a read in batches of at
most `batchSize` (1 000 by default), each as `orm.execute` would answer it (with its includes, without the empty
properties). It reads with a cursor of the database, so the memory is that of one batch and the first batch comes
before the whole result: of 10 000 rows, the first 1 000 in 7–14 ms.

| Engine | Cursor |
| --- | --- |
| PostgreSQL | `DECLARE … NO SCROLL CURSOR` and `FETCH` |
| MySQL, MariaDB | the row stream of mysql2 |
| SQL Server | the rows of tedious, paused between batches |
| Oracle | a result set of oracledb |
| MongoDB | the cursor of the aggregation |
| SQLite, Http, Grpc | none: the read is whole, given in batches |

- Stopping the iteration (`break`, `return`, an error) closes the cursor.
- The cursor uses a connection of its own and the includes of each batch another one. Inside a
  [transaction](../usage/Transaction.md) it reads whole on the connection of the transaction and gives it in batches.
- A write is an error, and so is a query across sources or with a transformation (they are solved in memory: use
  `orm.execute`). With `maxRows`, a row more is a `TooManyRowsError`.
- The [listeners](../schema/SchemaExample-Listener.md) of reads run `before` at its start and `after` at its end, also
  when it is stopped (`result` without the rows). With [traces](../schema/Observability.md), a span
  `lambdaorm.executeStream` holds the sentences of its batches.

## Usage

The same query, with the minimum price as a parameter (`minPrice`), run in three ways.

### Node

With the library [`@lambdaorm/lib`](../usage/Usage.md):

```typescript
import { orm } from '@lambdaorm/lib'
import { Products } from './domain/model' // model generated by `lambdaorm build`

(async () => {
	try {
		await orm.init('./lambdaORM.yaml')
		// products with a price greater than minPrice, with their category, first page of 10
		const query = (minPrice: number) => Products
			.filter(p => p.price > minPrice)
			.map(p => ({ name: p.name, category: p.category.name }))
			.sort(p => p.category)
			.page(1, 10)
		const result = await orm.execute(query, { minPrice: 10 })
		console.log(JSON.stringify(result, null, 2))
	} catch (error: any) {
		console.error(error.stack)
	} finally {
		// releases the connections
		await orm.end()
	}
})()
```

### CLI

With the [CLI](../clients/Cli.md) `@lambdaorm/cli`:

```sh
lambdaorm execute -q "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)" -d "{\"minPrice\":10}"
```

### Data Gateway

Through the [REST API](../data-gateway/Rest.md) of the [Data Gateway](../data-gateway/index.md):

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)", "data": {"minPrice": 10}}'
```
