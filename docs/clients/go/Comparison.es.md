# Comparación {#comparison}

Las mismas consultas sobre el mismo PostgreSQL desde **Go**: λORM con su [cliente](index.md), por HTTP a través del
Data Gateway, y GORM, directo a la base de datos. Cómo le va a λORM en los demás lenguajes está en
[Rendimiento](../../Performance.md#clients-and-orms).

Medido el 2026-12-29 con versiones del gateway y de los clientes que **todavía no están publicadas**: con las
publicadas los tiempos son otros.

## Qué se compara {#compared}

| Variante | Qué es | El camino de una consulta |
| --- | --- | --- |
| λORM | el cliente de λORM para el lenguaje: manda la consulta, un texto, y lee la respuesta en los objetos del programa | programa → HTTP → Data Gateway → PostgreSQL |
| GORM | un ORM de structs con tags, sobre el driver `pgx` | programa → PostgreSQL |

Los datos son los de [TPC-H](https://www.tpc.org/tpch/), el modelo de un mayorista: los clientes hacen pedidos, cada
pedido tiene unas 4 líneas, y cada línea es de una parte y de un proveedor. Los clientes y los proveedores son de una
nación, y la nación de una región.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Cuántas veces el tiempo del ORM tarda λORM: **menos de 1 es que λORM es más rápido**. Es la media geométrica de las
consultas de cada tipo, y entre paréntesis la menor y la mayor.

| Tipo de consulta | Qué es | Qué muestra | λORM / GORM |
| --- | --- | --- | ---: |
| Lecturas | una llamada por fila, o pocas filas | lo que cuesta cada llamada: acá es donde más pesa el paso por el gateway | **1,2×** (0,5× – 2,9×) |
| Consultas pesadas | 100 000 filas, y 1 000 000 por lotes | qué tan rápido se decodifican las filas y se arman los objetos | **0,4×** (0,4× – 0,5×) |
| Agrupaciones | totales: trabaja la base de datos | que la sentencia es tan buena como la del ORM | **1,0×** (1,0× – 1,0×) |
| Joins | filas planas con columnas de varias tablas | reportes y listados: columnas de las entidades relacionadas, sin sus objetos | **1,0×** (0,9× – 1,2×) |
| Includes | entidades con una relación | cómo se leen los hijos: en una consulta, en unas pocas, o en una por padre | **0,7×** (0,3× – 2,0×) |
| Includes de muchos niveles | entidades con relaciones de 4 y 5 niveles | un documento entero, como lo necesita una pantalla o una API | **0,7×** (0,5× – 0,9×) |

- **λORM es más rápido que GORM**: consultas pesadas (0,4×), includes (0,7×) e includes de muchos niveles (0,7×).
- **Más o menos igual que GORM**, con menos de un 20 % de diferencia: agrupaciones y joins.
- **λORM es más lento que GORM**: lecturas (1,2×).

### Consulta por consulta {#by-query}

En milisegundos, la mediana después de calentar: **menos es mejor**.

| Consulta | Qué lee | λORM | GORM | λORM / GORM |
| --- | --- | ---: | ---: | ---: |
| **Lecturas** |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos por su clave, una llamada cada uno | 49,2 | 16,8 | 2,9× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 líneas con sus 16 columnas | 3,3 | 2,8 | 1,2× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 líneas con sus 16 columnas | 14,3 | 28,5 | 0,5× |
| **Consultas pesadas** |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 líneas con sus 16 columnas | 109 | 292 | 0,4× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 líneas con 3 columnas | 29,7 | 65,2 | 0,5× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de líneas con sus 16 columnas, por lotes | 1 290 | 3 580 | 0,4× |
| **Agrupaciones** |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 de TPC-H: 10 totales de 5 900 000 líneas, en 4 grupos | 1 255 | 1 269 | 1,0× |
| [`group.join`](#queries-group-join) | las ventas de un año por nación del proveedor: 5 tablas, 5 grupos | 2 276 | 2 273 | 1,0× |
| [`group.many`](#queries-group-many) | los totales de los clientes con 10 pedidos o más: unos 77 000 grupos | 442 | 433 | 1,0× |
| **Joins** |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 líneas con columnas de 6 tablas, en filas planas | 80,0 | 84,5 | 0,9× |
| [`join.filter`](#queries-join-filter) | las líneas de un mes, un segmento y una marca: los filtros son de otras tablas | 71,6 | 61,9 | 1,2× |
| [`join.top`](#queries-join-top) | Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso | 202 | 191 | 1,1× |
| **Includes** |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos con su cliente | 70,9 | 34,9 | 2,0× |
| [`include.many`](#queries-include-many) | 10 000 pedidos con sus 40 000 líneas | 74,1 | 193 | 0,4× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, y las líneas de cada uno al usarlas (LAZY) | 6,5 | 24,1 | 0,3× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | lo mismo, con las líneas de todos los pedidos pedidas juntas | 6,3 | 7,3 | 0,9× |
| **Includes de muchos niveles** |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno | 76,3 | 158 | 0,5× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000 objetos | 32,9 | 36,3 | 0,9× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, el mismo árbol: 130 000 objetos | 237 | 399 | 0,6× |
| [`deep.five`](#queries-deep-five) | 20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles | 126 | 163 | 0,8× |

### Muchas llamadas a la vez {#concurrency}

Llamadas por segundo de una [mezcla de 5 consultas chicas](#queries-mix): **más es mejor**.

| Llamadas a la vez | λORM | GORM |
| ---: | ---: | ---: |
| 1 | 1 849 | 2 112 |
| 8 | 9 276 | 5 554 |
| 32 | 11 218 | 5 687 |
| 128 | 11 013 | 5 677 |

### Viajes, CPU y memoria {#memory}

De una ejecución. Los viajes son los pedidos al gateway, o las sentencias que el ORM manda a la base. La CPU, en ms,
suma la del programa, la del gateway y la de la base. MB es la memoria máxima del programa. **En todo, menos es
mejor.**

| Consulta | λORM: viajes | GORM: viajes | λORM: CPU | GORM: CPU | λORM: MB | GORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 71,2 | 19,8 | 17 | 18 |
| `read.rows.1k` | 1 | 1 | 3,5 | 3,7 | 17 | 19 |
| `read.rows.10k` | 1 | 1 | 40,5 | 41,0 | 25 | 27 |
| `read.rows.100k` | 1 | 1 | 393 | 410 | 130 | 143 |
| `read.columns.100k` | 1 | 1 | 110 | 94,8 | 25 | 27 |
| `read.stream.1m` | 1 | 1 | 3 349 | 4 821 | 17 | 19 |
| `group.pricing` | 1 | 1 | 3 786 | 3 827 | 13 | 13 |
| `group.join` | 1 | 1 | 2 392 | 2 317 | 13 | 13 |
| `group.many` | 1 | 1 | 1 082 | 1 078 | 21 | 23 |
| `join.detail` | 1 | 1 | 276 | 244 | 26 | 27 |
| `join.filter` | 1 | 1 | 215 | 187 | 17 | 18 |
| `join.top` | 1 | 1 | 557 | 553 | 14 | 13 |
| `include.one` | 1 | 1 | 65,2 | 65,0 | 37 | 29 |
| `include.many` | 1 | 2 | 181 | 630 | 65 | 91 |
| `include.lazy` | 1 | 504 | 9,7 | 30,8 | 18 | 20 |
| `include.lazy.batch` | 1 | 2 | 9,5 | 10,5 | 18 | 20 |
| `deep.chain` | 1 | 1 | 162 | 295 | 68 | 54 |
| `deep.tree.100` | 1 | 3 | 56,6 | 67,3 | 27 | 28 |
| `deep.tree.1k` | 1 | 3 | 529 | 873 | 117 | 132 |
| `deep.five` | 1 | 2 | 205 | 340 | 72 | 54 |

## Cómo lee cada uno {#how}

- **GORM** lee las relaciones a uno con `Joins`, en la misma sentencia, y las de muchos con `Preload`, que es una
  sentencia más por lista. No tiene relaciones lazy: en `include.lazy` el programa pide las líneas de cada pedido.
- **Los totales de GORM son SQL en texto**: `Select`, `Group` y `Having` llevan los nombres de las columnas de la
  base.
- **El programa sube las conexiones libres** del cliente de λORM a 128, con `http.DefaultTransport`.

## Las condiciones {#conditions}

- **Versiones**: client-go v0.13.0, GORM v1.31.2 with pgx (Go 1.25); gateway 9.49.0 con cambios todavía sin publicar;
  PostgreSQL 17.
- **Datos**: TPC-H con scale factor 1: 6 000 000 de líneas, 1 500 000 pedidos y 150 000 clientes.
- **Recursos**: el programa tiene 2 CPU y 4 GB; el gateway y la base, 4 CPU y 4 GB cada uno, en sus propios núcleos.
  Todos usan 10 conexiones a la base como máximo.
- **Todo en una máquina** (un Intel i7-14700HX), casi sin latencia de red. Con una red, lo que hace muchos viajes se
  vuelve más lento.
- **Cada resultado se comprueba** contra DuckDB. Las primeras llamadas, que arman el plan de la consulta, no cuentan.
- **El gateway además hace lo que los ORM no**: autentica cada pedido y comprueba sus permisos.
- **Una sola corrida**: diferencias de menos del 20 % no dicen nada.

## Las consultas {#queries}

La consulta de λORM es un texto, el mismo en todos los lenguajes, que ejecuta el cliente:

```go
orders, err := gateway.ExecuteInto[[]Order](ctx, client, "Orders.filter(p => p.orderKey <= last)", map[string]any{"last": 40000}, nil)
```

Las de los ORM son las del
[programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/go/app), sin lo que hace con las
filas. Los nombres (`last`, `from`…) son los datos de la consulta.

### read.find {#queries-read-find}

500 pedidos por su clave, una llamada cada uno.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

GORM:

```go
var order Order
db.First(&order, key)
```

### read.rows.1k, read.rows.10k y read.rows.100k {#queries-read-rows-1k}

- `read.rows.1k`: 1 000 líneas con sus 16 columnas.
- `read.rows.10k`: 10 000 líneas con sus 16 columnas.
- `read.rows.100k`: 100 000 líneas con sus 16 columnas.

Solo cambia el tamaño de la página.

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

100 000 líneas con 3 columnas.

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

1 000 000 de líneas con sus 16 columnas, por lotes.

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

Q1 de TPC-H: 10 totales de 5 900 000 líneas, en 4 grupos.

Datos: `until = "1998-09-02"`.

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

Las ventas de un año por nación del proveedor: 5 tablas, 5 grupos.

Datos: `from = "1994-01-01"`, `until = "1995-01-01"`, `region = "ASIA"`.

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

Los totales de los clientes con 10 pedidos o más: unos 77 000 grupos.

Datos: `least = 10`.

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

20 000 líneas con columnas de 6 tablas, en filas planas.

Datos: `last = 20000`.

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

Las líneas de un mes, un segmento y una marca: los filtros son de otras tablas.

Datos: `from = "1995-03-01"`, `until = "1995-04-01"`, `segment = "BUILDING"`, `brand = "Brand#23"`.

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

Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso.

Datos: `segment = "BUILDING"`, `day = "1995-03-15"`.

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

10 000 pedidos con su cliente.

Datos: `last = 40000`.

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

10 000 pedidos con sus 40 000 líneas.

Datos: `last = 40000`.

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

500 pedidos, y las líneas de cada uno al usarlas (LAZY).

Datos: `last = 2000`.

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

Lo mismo, con las líneas de todos los pedidos pedidas juntas.

Datos: `last = 2000`.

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

10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno.

Datos: `last = 10000`.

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

### deep.tree.100 y deep.tree.1k {#queries-deep-tree-100}

- `deep.tree.100`: 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000
  objetos.
- `deep.tree.1k`: 1 000 clientes, el mismo árbol: 130 000 objetos.

Datos: `last = 100` (100 y 1000).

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

20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles.

Datos: `last = 20`.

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

### Las consultas de la concurrencia {#queries-mix}

Cada hilo o tarea del programa ejecuta estas cinco, una después de la otra, con otra clave cada vez.

#### Pedido con su cliente y sus líneas

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

GORM:

```go
var orders []Order
db.Joins("Customer").Preload("LineItems").Where("o_orderkey = ?", key).Find(&orders)
```

#### Últimos 20 pedidos de un cliente

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

GORM:

```go
var orders []Order
db.Where("o_custkey = ?", key).Order("o_orderdate DESC, o_orderkey").Limit(20).Find(&orders)
```

#### Totales de un cliente por estado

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

#### Líneas de un pedido con el nombre de su parte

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

#### El árbol entero de un cliente, 4 niveles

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

## Ejecutarlo {#run}

La prueba está en [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/go), y
necesita Docker y Linux:

```sh
cd test/comparison/go
./start --wait                 # todo, de 12 a 19 minutos
./start --only deep --wait     # solo algunas consultas
```
