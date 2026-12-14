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

La página y su tamaño pueden ser variables: `.page(page, size)` con `{ page: 2, size: 20 }` en los datos. La sentencia se compila una vez y cada ejecución escribe los números de sus datos, por eso el [plan](Metadata.md) muestra una marca en su lugar (`LIMIT ⟦page:offset:page:size⟧,⟦page:records:page:size⟧`). Un valor que no es un entero es un error, nunca parte de la sentencia.

## Valores nulos y vacíos {#null-and-empty-values}

Una lectura no devuelve las propiedades cuyo valor es `null`, un string vacío `""` o un array vacío `[]`, también en
las filas de sus includes, para devolver menos datos. Dos opciones las conservan:

| Opción | Conserva las propiedades cuyo valor es |
|--------|----------------------------------------|
| `includeNull` | `null` |
| `includeEmpty` | `""` o `[]` |

```ts
await gateway.execute('Customers.map(p => [p.id, p.name, p.phone])', {})
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste" }]                   phone is null
await gateway.execute('Customers.map(p => [p.id, p.name, p.phone])', {}, { includeNull: true })
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste", "phone": null }]
```

```sh
dgw x 'Customers.map(p => [p.id, p.name, p.phone])' --include-null
```

Son opciones de toda consulta: de `execute`, de `execute` en una [transacción](../usage/Transaction.md) y de los
repositorios. Solo se omiten propiedades: los elementos de un array quedan como están. Una escritura devuelve lo que
devolvía antes.

## Lecturas grandes {#large-reads}

Dos caminos evitan que una lectura traiga más de lo que el gateway, o la aplicación, puede contener. Ver
[Rendimiento](../Performance.md#memory-bounded-by-design).

### A lo sumo maxRows filas {#at-most-maxrows-rows}

```ts
await gateway.execute('Customers.filter(p => p.country == country)', { country: 'USA' }, { maxRows: 1000 })
// TooManyRowsError: Customers gives more than 1000 rows (maxRows): filter it or ask for a page
```

`maxRows` se aplica a toda lectura. Una lectura sin página corre con `.page(1, maxRows + 1)`, así la base de datos trae
a lo sumo una fila más y λORM no construye nada más allá: más de `maxRows` filas es un `TooManyRowsError`, nunca un
corte silencioso. `first`, `last` y una página de a lo sumo `maxRows` filas corren como están; una página mayor, o una
de variables, se comprueba después de leerla. Las filas de los includes no se cuentan, las escrituras no se limitan, y
sin `maxRows` nada cambia. El gateway aplica además el `maxRows` del [rol](../data-gateway/Security.md#roles) de cada
pedido: gana el menor de los dos.

### En lotes: streaming {#in-batches-executestream}

```ts
for await (const order of gateway.stream('Orders.filter(p => p.status == status).include(p => p.lines)', { status: 'new' }, { batchSize: 500 })) {
	await send(order)
}
```

```sh
dgw stream 'Orders.filter(p => p.status == status).include(p => p.lines)' -v status=new --batch-size 500 > orders.ndjson
```

Una lectura en streaming da sus filas a medida que el gateway las lee, en lotes de a lo sumo `batchSize` (1 000 por
defecto), cada uno como lo respondería `execute` (con sus includes, sin las propiedades vacías), así ni el gateway ni
la aplicación tienen el resultado entero. Por REST es [`POST /execute`](../data-gateway/Rest.md) con
`Accept: application/x-ndjson`, una fila por línea; los clientes tienen `stream`, y dgw `dgw stream`.

| Motor | Cómo la lee el gateway |
| --- | --- |
| PostgreSQL | un cursor de la base de datos: `DECLARE … NO SCROLL CURSOR` y `FETCH`, un lote a la vez |
| MySQL, MariaDB, SQL Server, Oracle, MongoDB, SQLite, Http, Grpc | la lectura es entera, entregada en lotes |

- Detener la lectura (`break` en el bucle, cerrar la conexión) la detiene en el gateway y cierra el cursor.
- Una escritura es un error, y también una consulta entre fuentes o con una transformación (se resuelven en memoria:
  use `execute`). Con `maxRows`, una fila más es un `TooManyRowsError`.
- Los [listeners](../schema/SchemaExample-Listener.md) de lecturas corren `before` al comenzar y `after` al terminar,
  también cuando se detiene (`result` sin las filas). Con [trazas](../schema/Observability.md), un span
  `lambdaorm.executeStream` contiene las sentencias de sus lotes.

## Uso {#usage}

La misma consulta, con el precio mínimo como variable (`minPrice`), ejecutada de tres maneras.

### Node {#node}

Con el [cliente de Node](../clients/node/index.md):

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

### CLI {#cli}

Con [dgw](../clients/cli/index.md):

```sh
dgw x 'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, category: p.category.name })).sort(p => p.category).page(1, 10)' -v minPrice=10 -o table
```

### REST {#rest}

Por la [API REST](../data-gateway/Rest.md) del gateway:

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)", "data": {"minPrice": 10}}'
```
