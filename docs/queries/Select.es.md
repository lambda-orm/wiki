# Select {#select}

Esta página muestra cómo leer registros: todas las propiedades de una entidad o solo algunas, el primer o el último registro, valores distintos y paginación. El SQL que se muestra es el generado para MySQL.

Toda consulta se basa en el esquema, del que λORM conoce las propiedades de cada entidad, su clave primaria, índices, relaciones y restricciones. Por eso, para leer todas las propiedades de una entidad, no hace falta enumerarlas.

## Todas las propiedades de una entidad {#all-the-properties-of-an-entity}

Lee todas las propiedades de todos los productos.

**Lambda:**

```typescript
Products
```

**SQL resultante:**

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

## Una propiedad {#one-property}

Lee solo el nombre de cada producto.

**Lambda:**

```typescript
Products.map(p => p.name)
```

**SQL resultante:**

```sql
SELECT p.ProductName AS name FROM Products p
```

## First {#first}

Lee el primer producto, ordenado por su clave primaria.

**Lambda:**

```typescript
Products.first()
```

**SQL resultante:**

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

`first` también puede recibir las propiedades a devolver, como hace `map`: `Products.first(p => ({ name: p.name, price: p.price }))`. En ese caso los registros se ordenan por la primera propiedad devuelta.

## Last {#last}

Lee el último producto, ordenado por su clave primaria.

**Lambda:**

```typescript
Products.last()
```

**SQL resultante:**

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

## Distinct {#distinct}

Lee las combinaciones distintas de cantidad por unidad y nombre de categoría, ordenadas por categoría. El nombre de la categoría viene de la relación `category`, por lo que λORM añade el join (ver [Join](Join.md)).

**Lambda:**

```typescript
Products
	.distinct(p => ({ quantity: p.quantity, category: p.category.name }))
	.sort(p => p.category)
```

**SQL resultante:**

```sql
SELECT DISTINCT p.QuantityPerUnit AS quantity, c.CategoryName AS category
FROM Products p
INNER JOIN Categories c ON c.CategoryID = p.CategoryID
ORDER BY category asc
```

## Paginación {#pagination}

Lee el nombre y la categoría de los productos con un precio mayor que 10, ordenados por categoría, y devuelve la primera página de 10 registros.

**Lambda:**

```typescript
Products
	.filter(p => p.price > 10)
	.map(p => ({ name: p.name, category: p.category.name }))
	.sort(p => p.category)
	.page(1, 10)
```

**SQL resultante:**

```sql
SELECT p.ProductName AS name, c.CategoryName AS category
FROM Products p
INNER JOIN Categories c ON c.CategoryID = p.CategoryID
WHERE p.UnitPrice > 10
ORDER BY category asc
LIMIT 0,10
```

`page(page, records)` recibe el número de página (empezando en 1) y el número de registros por página. Cómo se expresa la página depende del dialecto: `LIMIT` en MySQL, `OFFSET … FETCH NEXT … ROWS ONLY` en Oracle, etc.

La página y su tamaño pueden ser variables: `.page(page, size)` con `{ page: 2, size: 20 }` en los datos. La sentencia se compila una vez y cada ejecución escribe los números de sus datos, por eso `orm.plan` muestra una marca en su lugar (`LIMIT ⟦page:offset:page:size⟧,⟦page:records:page:size⟧`). Un valor que no es un entero es un error, nunca parte de la sentencia (desde `@lambdaorm/lib` 6.1.0).

## Valores nulos y vacíos {#null-and-empty-values}

Desde `@lambdaorm/lib` 5.0.0, una lectura no devuelve las propiedades cuyo valor es `null`, un string vacío `""` o un
array vacío `[]`, también en las filas de sus includes, para devolver menos datos. Dos opciones las conservan:

| Opción | Conserva las propiedades cuyo valor es |
|--------|----------------------------------------|
| `includeNull` | `null` |
| `includeEmpty` | `""` o `[]` |

```ts
await orm.execute('Customers.map(p => [p.id, p.name, p.phone])', {})
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste" }]                   phone is null
await orm.execute('Customers.map(p => [p.id, p.name, p.phone])', {}, { includeNull: true })
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste", "phone": null }]
```

Son opciones de `orm.execute`, de `tr.execute` en una [transacción](../usage/Transaction.md) y de `executeList`. Solo
se omiten propiedades: los ítems de un array quedan como están. Una escritura devuelve lo que devolvía antes.

## Lecturas grandes {#large-reads}

Dos opciones de `orm.execute` evitan que una lectura traiga más de lo que el proceso puede contener. Ver
[Rendimiento](../Performance.md#memory-bounded-by-design).

### A lo sumo maxRows filas {#at-most-maxrows-rows}

```ts
await orm.execute('Customers.filter(p => p.country == country)', { country: 'USA' }, { maxRows: 1000 })
// TooManyRowsError: Customers gives more than 1000 rows (maxRows): filter it or ask for a page
```

Desde `@lambdaorm/lib` 7.1.0, `maxRows` se aplica a todas las lecturas (antes, solo a las [consultas entre
fuentes](CrossSource.md)). Una lectura sin página se ejecuta con `.page(1, maxRows + 1)`, así la base de datos trae como
máximo una fila más y λORM no arma nada más allá: más de `maxRows` filas es un `TooManyRowsError`, nunca un corte
silencioso. `first`, `last` y una página de como máximo `maxRows` filas se ejecutan tal como son; una página más grande,
o una de variables, se comprueba después de leerse. Las filas de los includes no se cuentan, las escrituras no se
limitan, y sin `maxRows` nada cambia. El [Data Gateway](../data-gateway/Security.md#roles) pasa el `maxRows` del rol de
cada petición.

### En lotes: executeStream {#in-batches-executestream}

```ts
for await (const orders of orm.executeStream('Orders.filter(p => p.status == status).include(p => p.lines)', { status: 'new' }, { batchSize: 500 })) {
	await send(orders)
}
```

`orm.executeStream(query, data, { batchSize })` (desde `@lambdaorm/lib` 7.1.0) da las filas de una lectura en lotes de
como máximo `batchSize` (1 000 por defecto), cada uno como lo respondería `orm.execute` (con sus includes, sin las
propiedades vacías). Lee con un cursor de la base de datos, así la memoria es la de un lote y el primer lote llega antes
que el resultado entero: de 10 000 filas, las primeras 1 000 en 7–14 ms.

| Motor | Cursor |
| --- | --- |
| PostgreSQL | `DECLARE … NO SCROLL CURSOR` y `FETCH` |
| MySQL, MariaDB | el stream de filas de mysql2 |
| SQL Server | las filas de tedious, pausadas entre lotes |
| Oracle | un result set de oracledb |
| MongoDB | el cursor de la agregación |
| SQLite, Http, Grpc | ninguno: la lectura es entera, entregada en lotes |

- Detener la iteración (`break`, `return`, un error) cierra el cursor.
- El cursor usa una conexión propia y los includes de cada lote otra. Dentro de una
  [transacción](../usage/Transaction.md) lee entero en la conexión de la transacción y lo da en lotes.
- Una escritura es un error, y también una consulta entre fuentes o con una transformación (se resuelven en memoria: usa
  `orm.execute`). Con `maxRows`, una fila de más es un `TooManyRowsError`.
- Los [listeners](../schema/SchemaExample-Listener.md) de lecturas ejecutan `before` a su inicio y `after` a su fin,
  también cuando se detiene (`result` sin las filas). Con [trazas](../schema/Observability.md), un span
  `lambdaorm.executeStream` contiene las sentencias de sus lotes.

## Uso {#usage}

La misma consulta, con el precio mínimo como parámetro (`minPrice`), ejecutada de tres formas.

### Node {#node}

Con la librería [`@lambdaorm/lib`](../usage/Usage.md):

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

### CLI {#cli}

Con la [CLI](../clients/Cli.md) `@lambdaorm/cli`:

```sh
lambdaorm execute -q "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)" -d "{\"minPrice\":10}"
```

### Data Gateway {#data-gateway}

A través de la [API REST](../data-gateway/Rest.md) del [Data Gateway](../data-gateway/index.md):

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)", "data": {"minPrice": 10}}'
```
