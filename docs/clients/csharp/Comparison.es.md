# Comparación {#comparison}

Las mismas consultas sobre el mismo PostgreSQL desde **C#**: λORM con su [cliente](index.md), por HTTP a través del
Data Gateway, y EF Core, directo a la base de datos. Cómo le va a λORM en los demás lenguajes está en
[Rendimiento](../../Performance.md#clients-and-orms).

Medido el 2026-12-29 con versiones del gateway y de los clientes que **todavía no están publicadas**: con las
publicadas los tiempos son otros.

## Qué se compara {#compared}

| Variante | Qué es | El camino de una consulta |
| --- | --- | --- |
| λORM | el cliente de λORM para el lenguaje: manda la consulta, un texto, y lee la respuesta en los objetos del programa | programa → HTTP → Data Gateway → PostgreSQL |
| EF Core | el ORM de Microsoft para .NET, con LINQ, sobre Npgsql | programa → PostgreSQL |

Los datos son los de [TPC-H](https://www.tpc.org/tpch/), el modelo de un mayorista: los clientes hacen pedidos, cada
pedido tiene unas 4 líneas, y cada línea es de una parte y de un proveedor. Los clientes y los proveedores son de una
nación, y la nación de una región.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Cuántas veces el tiempo del ORM tarda λORM: **menos de 1 es que λORM es más rápido**. Es la media geométrica de las
consultas de cada tipo, y entre paréntesis la menor y la mayor.

| Tipo de consulta | Qué es | Qué muestra | λORM / EF Core |
| --- | --- | --- | ---: |
| Lecturas | una llamada por fila, o pocas filas | lo que cuesta cada llamada: acá es donde más pesa el paso por el gateway | **1,4×** (1,0× – 1,9×) |
| Consultas pesadas | 100 000 filas, y 1 000 000 por lotes | qué tan rápido se decodifican las filas y se arman los objetos | **1,1×** (0,8× – 1,4×) |
| Agrupaciones | totales: trabaja la base de datos | que la sentencia es tan buena como la del ORM | **1,0×** (1,0× – 1,0×) |
| Joins | filas planas con columnas de varias tablas | reportes y listados: columnas de las entidades relacionadas, sin sus objetos | **1,1×** (1,0× – 1,1×) |
| Includes | entidades con una relación | cómo se leen los hijos: en una consulta, en unas pocas, o en una por padre | **0,5×** (0,1× – 1,1×) |
| Includes de muchos niveles | entidades con relaciones de 4 y 5 niveles | un documento entero, como lo necesita una pantalla o una API | **0,5×** (0,4× – 0,6×) |

- **λORM es más rápido que EF Core**: includes (0,5×) e includes de muchos niveles (0,5×).
- **Más o menos igual que EF Core**, con menos de un 20 % de diferencia: consultas pesadas, agrupaciones y joins.
- **λORM es más lento que EF Core**: lecturas (1,4×).

### Consulta por consulta {#by-query}

En milisegundos, la mediana después de calentar: **menos es mejor**.

| Consulta | Qué lee | λORM | EF Core | λORM / EF Core |
| --- | --- | ---: | ---: | ---: |
| **Lecturas** |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos por su clave, una llamada cada uno | 41,8 | 42,9 | 1,0× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 líneas con sus 16 columnas | 2,9 | 1,5 | 1,9× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 líneas con sus 16 columnas | 14,7 | 9,1 | 1,6× |
| **Consultas pesadas** |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 líneas con sus 16 columnas | 103 | 131 | 0,8× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 líneas con 3 columnas | 39,0 | 29,9 | 1,3× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de líneas con sus 16 columnas, por lotes | 1 267 | 877 | 1,4× |
| **Agrupaciones** |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 de TPC-H: 10 totales de 5 900 000 líneas, en 4 grupos | 1 287 | 1 263 | 1,0× |
| [`group.join`](#queries-group-join) | las ventas de un año por nación del proveedor: 5 tablas, 5 grupos | 2 310 | 2 222 | 1,0× |
| [`group.many`](#queries-group-many) | los totales de los clientes con 10 pedidos o más: unos 77 000 grupos | 435 | 432 | 1,0× |
| **Joins** |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 líneas con columnas de 6 tablas, en filas planas | 81,6 | 73,5 | 1,1× |
| [`join.filter`](#queries-join-filter) | las líneas de un mes, un segmento y una marca: los filtros son de otras tablas | 72,1 | 65,3 | 1,1× |
| [`join.top`](#queries-join-top) | Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso | 192 | 201 | 1,0× |
| **Includes** |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos con su cliente | 35,4 | 33,9 | 1,0× |
| [`include.many`](#queries-include-many) | 10 000 pedidos con sus 40 000 líneas | 92,5 | 162 | 0,6× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, y las líneas de cada uno al usarlas (LAZY) | 7,7 | 88,3 | 0,1× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | lo mismo, con las líneas de todos los pedidos pedidas juntas | 5,9 | 5,5 | 1,1× |
| **Includes de muchos niveles** |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno | 97,3 | 152 | 0,6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000 objetos | 32,7 | 74,6 | 0,4× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, el mismo árbol: 130 000 objetos | 280 | 722 | 0,4× |
| [`deep.five`](#queries-deep-five) | 20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles | 113 | 238 | 0,5× |

### Muchas llamadas a la vez {#concurrency}

Llamadas por segundo de una [mezcla de 5 consultas chicas](#queries-mix): **más es mejor**.

| Llamadas a la vez | λORM | EF Core |
| ---: | ---: | ---: |
| 1 | 1 946 | 1 355 |
| 8 | 10 093 | 3 333 |
| 32 | 11 292 | 3 301 |
| 128 | 11 111 | 3 366 |

### Viajes, CPU y memoria {#memory}

De una ejecución. Los viajes son los pedidos al gateway, o las sentencias que el ORM manda a la base. La CPU, en ms,
suma la del programa, la del gateway y la de la base. MB es la memoria máxima del programa. **En todo, menos es
mejor.**

| Consulta | λORM: viajes | EF Core: viajes | λORM: CPU | EF Core: CPU | λORM: MB | EF Core: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 98,9 | 114 | 88 | 131 |
| `read.rows.1k` | 1 | 1 | 3,9 | 4,5 | 81 | 133 |
| `read.rows.10k` | 1 | 1 | 35,1 | 30,7 | 141 | 169 |
| `read.rows.100k` | 1 | 1 | 380 | 302 | 144 | 219 |
| `read.columns.100k` | 1 | 1 | 127 | 73,5 | 95 | 144 |
| `read.stream.1m` | 1 | 1 | 3 248 | 2 561 | 80 | 127 |
| `group.pricing` | 1 | 1 | 3 888 | 3 915 | 60 | 111 |
| `group.join` | 1 | 1 | 2 414 | 2 326 | 60 | 114 |
| `group.many` | 1 | 1 | 1 101 | 1 128 | 90 | 142 |
| `join.detail` | 1 | 1 | 287 | 240 | 116 | 166 |
| `join.filter` | 1 | 1 | 233 | 218 | 84 | 132 |
| `join.top` | 1 | 1 | 584 | 594 | 68 | 120 |
| `include.one` | 1 | 1 | 67,3 | 101 | 129 | 171 |
| `include.many` | 1 | 1 | 202 | 340 | 176 | 182 |
| `include.lazy` | 1 | 504 | 10,5 | 220 | 74 | 151 |
| `include.lazy.batch` | 1 | 2 | 10,0 | 10,9 | 74 | 139 |
| `deep.chain` | 1 | 1 | 182 | 422 | 160 | 191 |
| `deep.tree.100` | 1 | 1 | 57,6 | 177 | 93 | 138 |
| `deep.tree.1k` | 1 | 1 | 598 | 1 682 | 230 | 221 |
| `deep.five` | 1 | 1 | 209 | 485 | 162 | 186 |

## Cómo lee cada uno {#how}

- **EF Core** lee sin seguimiento (`NoTracking`), con un pool de contextos. `Include` trae todo en **una sentencia con
  `JOIN`**, su valor por defecto: las columnas del padre vienen de nuevo en cada fila de la lista.
  `include.lazy.batch` usa `AsSplitQuery`, que es una sentencia por lista.
- **`include.lazy`** pide las líneas de cada pedido con `LoadAsync`, que necesita que el contexto siga los pedidos.
- **Todas las consultas son LINQ**, también los totales: ninguna necesita SQL.

## Las condiciones {#conditions}

- **Versiones**: LambdaOrm.DataGateway.Client 0.10.0, EF Core 10.0.16 with Npgsql 10.0.4 (.NET 10); gateway 9.49.0 con
  cambios todavía sin publicar; PostgreSQL 17.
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

```csharp
var orders = await client.ExecuteAsync<List<Order>>("Orders.filter(p => p.orderKey <= last)", new Dictionary<string, object?> { ["last"] = 40000 });
```

Las de los ORM son las del
[programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp/app), sin lo que hace con
las filas. Los nombres (`last`, `from`…) son los datos de la consulta.

### read.find {#queries-read-find}

500 pedidos por su clave, una llamada cada uno.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

EF Core:

```csharp
await db.Orders.SingleAsync(o => o.OrderKey == key);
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

EF Core:

```csharp
await db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(1000).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(100000)
    .Select(l => new LinePrice(l.OrderKey, l.LineNumber, l.ExtendedPrice)).ToListAsync();
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 de líneas con sus 16 columnas, por lotes.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

EF Core:

```csharp
await foreach (var line in db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(1000000).AsAsyncEnumerable()) { }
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

EF Core:

```csharp
await db.LineItems.Where(l => l.ShipDate <= until)
    .GroupBy(l => new { l.ReturnFlag, l.LineStatus }).OrderBy(g => g.Key.ReturnFlag).ThenBy(g => g.Key.LineStatus)
    .Select(g => new Pricing(g.Key.ReturnFlag, g.Key.LineStatus, g.Sum(l => l.Quantity), g.Sum(l => l.ExtendedPrice),
        g.Sum(l => l.ExtendedPrice * (1 - l.Discount)), g.Sum(l => l.ExtendedPrice * (1 - l.Discount) * (1 + l.Tax)),
        g.Average(l => l.Quantity), g.Average(l => l.ExtendedPrice), g.Average(l => l.Discount), g.Count())).ToListAsync();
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

EF Core:

```csharp
await db.LineItems
    .Where(l => l.Order.OrderDate >= from && l.Order.OrderDate < until && l.Supplier.Nation.Region.Name == region)
    .GroupBy(l => l.Supplier.Nation.Name).OrderBy(g => g.Key)
    .Select(g => new NationTotal(g.Key, g.Count(), g.Sum(l => l.ExtendedPrice * (1 - l.Discount)))).ToListAsync();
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

EF Core:

```csharp
await db.Orders.GroupBy(o => o.CustKey).Where(g => g.Count() >= least)
    .Select(g => new CustomerTotal(g.Key, g.Count(), g.Sum(o => o.TotalPrice))).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey <= last)
    .Select(l => new LineDetail(l.OrderKey, l.LineNumber, l.Order.OrderDate, l.Order.Customer.Name, l.Order.Customer.Nation.Name,
        l.Part.Name, l.Supplier.Name, l.ExtendedPrice)).ToListAsync();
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

EF Core:

```csharp
await db.LineItems
    .Where(l => l.Order.OrderDate >= from && l.Order.OrderDate < until && l.Order.Customer.MktSegment == segment && l.Part.Brand == brand)
    .Select(l => new LineDetail(/* the same as in join.detail */)).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.Order.Customer.MktSegment == segment && l.Order.OrderDate < day && l.ShipDate > day)
    .GroupBy(l => new { l.OrderKey, l.Order.OrderDate, l.Order.ShipPriority })
    .Select(g => new { g.Key.OrderKey, g.Key.OrderDate, g.Key.ShipPriority, Revenue = g.Sum(l => l.ExtendedPrice * (1 - l.Discount)) })
    .OrderByDescending(t => t.Revenue).ThenBy(t => t.OrderDate).Take(10)
    .Select(t => new TopOrder(t.OrderKey, t.OrderDate, t.ShipPriority, t.Revenue)).ToListAsync();
```

### include.one {#queries-include-one}

10 000 pedidos con su cliente.

Datos: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.Customer).ToListAsync();
```

### include.many {#queries-include-many}

10 000 pedidos con sus 40 000 líneas.

Datos: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.LineItems).ToListAsync();
```

### include.lazy {#queries-include-lazy}

500 pedidos, y las líneas de cada uno al usarlas (LAZY).

Datos: `last = 2000`.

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

Lo mismo, con las líneas de todos los pedidos pedidas juntas.

Datos: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.LineItems).AsSplitQuery().ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey <= last)
    .Include(l => l.Order.Customer.Nation.Region).Include(l => l.Part).Include(l => l.Supplier.Nation.Region).ToListAsync();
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

EF Core:

```csharp
await db.Customers.Where(c => c.CustKey <= last).Include(c => c.Nation.Region)
    .Include(c => c.Orders).ThenInclude(o => o.LineItems).ThenInclude(l => l.Part)
    .Include(c => c.Orders).ThenInclude(o => o.LineItems).ThenInclude(l => l.Supplier).ToListAsync();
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

EF Core:

```csharp
await db.Suppliers.Where(s => s.SuppKey <= last)
    .Include(s => s.LineItems).ThenInclude(l => l.Part)
    .Include(s => s.LineItems).ThenInclude(l => l.Order.Customer.Nation.Region).ToListAsync();
```

### Las consultas de la concurrencia {#queries-mix}

Cada hilo o tarea del programa ejecuta estas cinco, una después de la otra, con otra clave cada vez.

#### Pedido con su cliente y sus líneas

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey == key).Include(o => o.Customer).Include(o => o.LineItems).ToListAsync();
```

#### Últimos 20 pedidos de un cliente

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

EF Core:

```csharp
await db.Orders.Where(o => o.CustKey == key).OrderByDescending(o => o.OrderDate).ThenBy(o => o.OrderKey).Take(20).ToListAsync();
```

#### Totales de un cliente por estado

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

#### Líneas de un pedido con el nombre de su parte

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

#### El árbol entero de un cliente, 4 niveles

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

## Ejecutarlo {#run}

La prueba está en
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp), y necesita
Docker y Linux:

```sh
cd test/comparison/csharp
./start --wait                 # todo, de 12 a 19 minutos
./start --only deep --wait     # solo algunas consultas
```
