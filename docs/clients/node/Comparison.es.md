# Comparación {#comparison}

Las mismas consultas sobre el mismo PostgreSQL desde **Node.js**: λORM con su [cliente](index.md), por HTTP a través
del Data Gateway, y Prisma y TypeORM, directo a la base de datos. Cómo le va a λORM en los demás lenguajes está en
[Rendimiento](../../Performance.md#clients-and-orms).

Medido el 2026-12-29 con el gateway publicado, 9.50.0. Los clientes tienen mejoras que **todavía no están
publicadas**: con los publicados los tiempos son otros.

## Qué se compara {#compared}

| Variante | Qué es | El camino de una consulta |
| --- | --- | --- |
| λORM | el cliente de λORM para el lenguaje: manda la consulta, un texto, y lee la respuesta en los objetos del programa | programa → HTTP → Data Gateway → PostgreSQL |
| Prisma | un ORM con su propio esquema y un cliente generado | programa → PostgreSQL |
| TypeORM | un ORM de clases con decoradores, sobre el driver `pg` | programa → PostgreSQL |

Los datos son los de [TPC-H](https://www.tpc.org/tpch/), el modelo de un mayorista: los clientes hacen pedidos, cada
pedido tiene unas 4 líneas, y cada línea es de una parte y de un proveedor. Los clientes y los proveedores son de una
nación, y la nación de una región.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Cuántas veces el tiempo del ORM tarda λORM: **menos de 1 es que λORM es más rápido**. Es la media geométrica de las
consultas de cada tipo, y entre paréntesis la menor y la mayor.

| Tipo de consulta | Qué es | Qué muestra | λORM / Prisma | λORM / TypeORM |
| --- | --- | --- | ---: | ---: |
| Lecturas | una llamada por fila, o pocas filas | lo que cuesta cada llamada: acá es donde más pesa el paso por el gateway | **1,2×** (0,6× – 2,1×) | **1,1×** (0,4× – 2,4×) |
| Consultas pesadas | 100 000 filas, y 1 000 000 por lotes | qué tan rápido se decodifican las filas y se arman los objetos | **0,5×** (0,4× – 0,7×) | **0,6×** (0,5× – 0,7×) |
| Agrupaciones | totales: trabaja la base de datos | que la sentencia es tan buena como la del ORM | **1,0×** (0,9× – 1,0×) | **1,0×** (1,0× – 1,0×) |
| Joins | filas planas con columnas de varias tablas | reportes y listados: columnas de las entidades relacionadas, sin sus objetos | **0,9×** (0,7× – 1,1×) | **1,1×** (1,0× – 1,3×) |
| Includes | entidades con una relación | cómo se leen los hijos: en una consulta, en unas pocas, o en una por padre | **0,5×** (0,2× – 1,0×) | **0,5×** (0,2× – 0,9×) |
| Includes de muchos niveles | entidades con relaciones de 4 y 5 niveles | un documento entero, como lo necesita una pantalla o una API | **0,9×** (0,8× – 1,0×) | **0,7×** (0,6× – 0,8×) |

- **λORM es más rápido que Prisma**: consultas pesadas (0,5×) e includes (0,5×).
- **Más o menos igual que Prisma**, con menos de un 20 % de diferencia: agrupaciones, joins e includes de muchos
  niveles.
- **λORM es más lento que Prisma**: lecturas (1,2×).
- **λORM es más rápido que TypeORM**: consultas pesadas (0,6×), includes (0,5×) e includes de muchos niveles (0,7×).
- **Más o menos igual que TypeORM**, con menos de un 20 % de diferencia: lecturas, agrupaciones y joins.

### Consulta por consulta {#by-query}

En milisegundos, la mediana después de calentar: **menos es mejor**.

| Consulta | Qué lee | λORM | Prisma | TypeORM | λORM / Prisma | λORM / TypeORM |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Lecturas** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos por su clave, una llamada cada uno | 83,2 | 38,7 | 34,3 | 2,1× | 2,4× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 líneas con sus 16 columnas | 5,0 | 3,8 | 4,1 | 1,3× | 1,2× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 líneas con sus 16 columnas | 25,3 | 39,8 | 58,7 | 0,6× | 0,4× |
| **Consultas pesadas** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 líneas con sus 16 columnas | 294 | 420 | 432 | 0,7× | 0,7× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 líneas con 3 columnas | 53,3 | 96,1 | 104 | 0,6× | 0,5× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de líneas con sus 16 columnas, por lotes | 1 644 | 4 401 | 3 073 | 0,4× | 0,5× |
| **Agrupaciones** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 de TPC-H: 10 totales de 5 900 000 líneas, en 4 grupos | 1 378 | 1 426 | 1 415 | 1,0× | 1,0× |
| [`group.join`](#queries-group-join) | las ventas de un año por nación del proveedor: 5 tablas, 5 grupos | 2 356 | 2 307 | 2 305 | 1,0× | 1,0× |
| [`group.many`](#queries-group-many) | los totales de los clientes con 10 pedidos o más: unos 77 000 grupos | 473 | 504 | 451 | 0,9× | 1,0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 líneas con columnas de 6 tablas, en filas planas | 98,6 | 150 | 78,5 | 0,7× | 1,3× |
| [`join.filter`](#queries-join-filter) | las líneas de un mes, un segmento y una marca: los filtros son de otras tablas | 76,8 | 70,7 | 67,7 | 1,1× | 1,1× |
| [`join.top`](#queries-join-top) | Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso | 220 | 209 | 215 | 1,1× | 1,0× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos con su cliente | 42,3 | 58,1 | 48,3 | 0,7× | 0,9× |
| [`include.many`](#queries-include-many) | 10 000 pedidos con sus 40 000 líneas | 152 | 312 | 256 | 0,5× | 0,6× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, y las líneas de cada uno al usarlas (LAZY) | 12,0 | 54,4 | 56,4 | 0,2× | 0,2× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | lo mismo, con las líneas de todos los pedidos pedidas juntas | 10,2 | 10,7 | 12,4 | 1,0× | 0,8× |
| **Includes de muchos niveles** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno | 155 | 152 | 254 | 1,0× | 0,6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000 objetos | 47,8 | 49,7 | 59,0 | 1,0× | 0,8× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, el mismo árbol: 130 000 objetos | 447 | 589 | 628 | 0,8× | 0,7× |
| [`deep.five`](#queries-deep-five) | 20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles | 167 | 217 | 231 | 0,8× | 0,7× |

### Muchas llamadas a la vez {#concurrency}

Llamadas por segundo de una [mezcla de 5 consultas chicas](#queries-mix): **más es mejor**.

| Llamadas a la vez | λORM | Prisma | TypeORM |
| ---: | ---: | ---: | ---: |
| 1 | 1 174 | 1 710 | 1 114 |
| 8 | 4 637 | 2 650 | 2 461 |
| 32 | 5 636 | 2 605 | 2 383 |
| 128 | 5 312 | 2 433 | 2 317 |

### Viajes, CPU y memoria {#memory}

De una ejecución. Los viajes son los pedidos al gateway, o las sentencias que el ORM manda a la base. La CPU, en ms,
suma la del programa, la del gateway y la de la base. MB es la memoria máxima del programa. **En todo, menos es
mejor.**

| Consulta | λORM: viajes | Prisma: viajes | TypeORM: viajes | λORM: CPU | Prisma: CPU | TypeORM: CPU | λORM: MB | Prisma: MB | TypeORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 127 | 45,1 | 39,1 | 176 | 164 | 122 |
| `read.rows.1k` | 1 | 1 | 1 | 7,0 | 6,0 | 5,8 | 156 | 188 | 155 |
| `read.rows.10k` | 1 | 1 | 1 | 53,8 | 72,7 | 90,0 | 193 | 270 | 190 |
| `read.rows.100k` | 1 | 1 | 1 | 656 | 737 | 677 | 399 | 753 | 527 |
| `read.columns.100k` | 1 | 1 | 1 | 99,8 | 177 | 169 | 186 | 310 | 256 |
| `read.stream.1m` | 1 | 100 | 1 | 5 366 | 7 642 | 4 004 | 121 | 314 | 96 |
| `group.pricing` | 1 | 1 | 1 | 4 172 | 4 295 | 4 241 | 86 | 91 | 78 |
| `group.join` | 1 | 1 | 1 | 2 459 | 2 381 | 2 392 | 87 | 91 | 73 |
| `group.many` | 1 | 1 | 1 | 1 135 | 1 253 | 1 135 | 163 | 345 | 160 |
| `join.detail` | 1 | 6 | 1 | 294 | 277 | 256 | 212 | 638 | 144 |
| `join.filter` | 1 | 6 | 1 | 223 | 204 | 193 | 96 | 168 | 101 |
| `join.top` | 1 | 1 | 1 | 607 | 590 | 601 | 87 | 92 | 77 |
| `include.one` | 1 | 2 | 1 | 78,0 | 103 | 89,5 | 216 | 396 | 199 |
| `include.many` | 1 | 2 | 1 | 303 | 785 | 479 | 364 | 373 | 359 |
| `include.lazy` | 1 | 504 | 504 | 16,2 | 63,1 | 65,5 | 148 | 189 | 147 |
| `include.lazy.batch` | 1 | 2 | 2 | 15,2 | 16,0 | 19,1 | 146 | 211 | 154 |
| `deep.chain` | 1 | 9 | 1 | 261 | 289 | 424 | 382 | 516 | 146 |
| `deep.tree.100` | 1 | 7 | 1 | 79,9 | 91,4 | 101 | 152 | 257 | 171 |
| `deep.tree.1k` | 1 | 13 | 1 | 925 | 1 278 | 1 106 | 399 | 660 | 391 |
| `deep.five` | 1 | 7 | 1 | 298 | 339 | 394 | 353 | 530 | 251 |

## Cómo lee cada uno {#how}

- **Prisma** lee las relaciones con `include`. `groupBy` solo agrupa por columnas de una tabla, así que
  `group.pricing`, `group.join` y `join.top` son SQL (`$queryRaw`). No tiene un cursor de la base: `read.stream.1m`
  lee páginas de 10 000, cada una a partir de la última fila de la anterior.
- **TypeORM** lee las relaciones con `relations`, que hace `JOIN`, y los totales con su `QueryBuilder`. Su stream da
  filas, no entidades.
- **En `include.lazy`** el programa pide las líneas de cada pedido, con los dos ORM.
- **No dan los mismos objetos**: el cliente de λORM y TypeORM dan las fechas como texto; Prisma, como `Date`.
- **Node.js ejecuta el programa en un hilo**: de sus 2 CPU, el JavaScript usa una.

## Las condiciones {#conditions}

- **Versiones**: data-gateway-client-node 0.13.0, Prisma 7.10.1, TypeORM 1.1.4 (Node 22); gateway 9.50.0; PostgreSQL
  17.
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

```js
const orders = await client.execute('Orders.filter(p => p.orderKey <= last)', { last: 40000 })
```

Las de los ORM son las del
[programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node/app), sin lo que hace con
las filas. Los nombres (`last`, `from`…) son los datos de la consulta.

### read.find {#queries-read-find}

500 pedidos por su clave, una llamada cada uno.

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

### read.rows.1k, read.rows.10k y read.rows.100k {#queries-read-rows-1k}

- `read.rows.1k`: 1 000 líneas con sus 16 columnas.
- `read.rows.10k`: 10 000 líneas con sus 16 columnas.
- `read.rows.100k`: 100 000 líneas con sus 16 columnas.

Solo cambia el tamaño de la página.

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

100 000 líneas con 3 columnas.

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

1 000 000 de líneas con sus 16 columnas, por lotes.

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

Las ventas de un año por nación del proveedor: 5 tablas, 5 grupos.

Datos: `from = "1994-01-01"`, `until = "1995-01-01"`, `region = "ASIA"`.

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

Los totales de los clientes con 10 pedidos o más: unos 77 000 grupos.

Datos: `least = 10`.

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

10 000 pedidos con su cliente.

Datos: `last = 40000`.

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

10 000 pedidos con sus 40 000 líneas.

Datos: `last = 40000`.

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

500 pedidos, y las líneas de cada uno al usarlas (LAZY).

Datos: `last = 2000`.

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

Lo mismo, con las líneas de todos los pedidos pedidas juntas.

Datos: `last = 2000`.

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

### Las consultas de la concurrencia {#queries-mix}

Cada hilo o tarea del programa ejecuta estas cinco, una después de la otra, con otra clave cada vez.

#### Pedido con su cliente y sus líneas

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

#### Últimos 20 pedidos de un cliente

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

#### Totales de un cliente por estado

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

#### Líneas de un pedido con el nombre de su parte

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

#### El árbol entero de un cliente, 4 niveles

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

## Ejecutarlo {#run}

La prueba está en [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node),
y necesita Docker y Linux:

```sh
cd test/comparison/node
./start --wait                 # todo, de 12 a 19 minutos
./start --only deep --wait     # solo algunas consultas
```
