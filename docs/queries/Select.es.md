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

## El trace de una ejecución {#the-trace-of-an-execution}

Con `options.trace: true`, `execute` da también lo que λORM hizo para ella, como un árbol de spans con sus tiempos: la
expresión, su compilación, las conexiones que tomó, cada sentencia que mandó a una fuente con sus includes, las
transacciones y, en streaming, el cursor y cada lote. Es para quien ejecuta la consulta (el IDE, quien la depura), no
para un colector: no necesita la [observabilidad](../schema/Observability.md). Sin `options.trace` no cambia nada, y
no cuesta nada.

```sh
curl -s -X POST http://localhost:8080/northwind/execute -H 'Content-Type: application/json' -H "X-Api-Key: $GATEWAY_KEY" \
  -d '{"query": "Orders.filter(p => p.id == id).include(p => p.details)", "data": {"id": 10248}, "options": {"trace": true}}'
```

La respuesta es `{ result, trace }` en lugar del resultado; si la consulta falla, el trace está en `details.trace` del
error. Cada span tiene `id`, `parent` (el span dentro del cual corrió; ninguno en la raíz), `name`, `startMs` (desde que
empezó el trace), `durationMs`, `attributes` y, si falló, `error`. Para la consulta de arriba (los tiempos y los ids
varían):

```json
[
  { "id": 1, "name": "execute", "startMs": 0, "durationMs": 3.9,
    "attributes": { "expression": "Orders.filter(p => p.id == id).include(p => p.details)", "stage": "default", "view": "default.owner", "rows": 1 } },
  { "id": 2, "parent": 1, "name": "compile", "startMs": 0.1, "durationMs": 0.4,
    "attributes": { "cacheHit": true, "entity": "Orders", "action": "select" } },
  { "id": 3, "parent": 1, "name": "connection", "startMs": 0.5, "durationMs": 0.2, "attributes": { "source": "Northwind" } },
  { "id": 4, "parent": 1, "name": "sentence", "startMs": 0.8, "durationMs": 2.9,
    "attributes": { "entity": "Orders", "action": "select", "source": "Northwind", "dialect": "PostgreSQL",
                    "sentence": "SELECT … FROM Orders o WHERE o.OrderID = $1 ", "parameters": { "id": 10248 }, "rows": 1 } },
  { "id": 5, "parent": 4, "name": "includes", "startMs": 1.6, "durationMs": 2.0,
    "attributes": { "includes": ["details"], "parents": 1, "mode": "sequential" } },
  { "id": 6, "parent": 5, "name": "sentence", "startMs": 1.7, "durationMs": 1.8,
    "attributes": { "entity": "Orders.details", "action": "select", "source": "Northwind", "dialect": "PostgreSQL",
                    "sentence": "SELECT … FROM \"Order Details\" o1 WHERE o1.OrderID IN ($1) ", "rows": 3 } }
]
```

| Span | Qué | Atributos |
| --- | --- | --- |
| `execute` | la expresión (una dentro de otra cuando λORM resuelve antes otra fuente) | `expression`, `stage`, `view`, `rows` |
| `compile` | la compilación, o la consulta compilada de la caché | `cacheHit`, `entity`, `action` |
| `connection` | una conexión del pool (su tiempo es la espera) | `source`, `parallel` |
| `sentence` | una sentencia en una fuente (con sus includes adentro) | `entity`, `action`, `source`, `dialect`, `sentence`, `parameters`, `rows` |
| `includes` | los includes de las filas de un nivel | `includes`, `parents`, `mode` (`spread`, `parallel`, `sequential`) |
| `transaction` | una transacción | `result` |
| `cursor`, `fetch` | el cursor de una lectura en streaming y cada lote | `cursor`, `size`, `rows` |

De una lista larga de `parameters` el trace guarda los primeros 20 valores y cuántos más; de un texto, sus primeros 200
caracteres. Una lectura en [streaming](#in-batches-executestream) da el trace en vivo, a medida que ocurre: por REST
como líneas `{"@trace": event}` entre las filas, por WebSocket como notificaciones `query.trace` (`{ id, event }`). Un
evento es el inicio de un span (`"event": "start"` y el span) o su fin (`"event": "end"`, su `id`, `durationMs`, los
atributos que se saben al terminar y su `error`):

```text
{"@trace":{"event":"start","id":1,"name":"execute","startMs":0,"attributes":{…}}}
{"@trace":{"event":"start","id":4,"parent":1,"name":"sentence","startMs":0.8,"attributes":{…}}}
{"id":10248,…}
{"@trace":{"event":"end","id":4,"durationMs":2.9,"attributes":{"rows":1}}}
```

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
