# Comparación {#comparison}

Las mismas consultas sobre el mismo PostgreSQL desde **Python**: λORM con su [cliente](index.md), por HTTP a través
del Data Gateway, y SQLAlchemy, directo a la base de datos. Cómo le va a λORM en los demás lenguajes está en
[Rendimiento](../../Performance.md#clients-and-orms).

Medido el 2026-12-29 con versiones del gateway y de los clientes que **todavía no están publicadas**: con las
publicadas los tiempos son otros.

## Qué se compara {#compared}

| Variante | Qué es | El camino de una consulta |
| --- | --- | --- |
| λORM | el cliente de λORM para el lenguaje: manda la consulta, un texto, y lee la respuesta en los objetos del programa | programa → HTTP → Data Gateway → PostgreSQL |
| SQLAlchemy | el ORM de SQLAlchemy, sobre el driver `psycopg` | programa → PostgreSQL |

Los datos son los de [TPC-H](https://www.tpc.org/tpch/), el modelo de un mayorista: los clientes hacen pedidos, cada
pedido tiene unas 4 líneas, y cada línea es de una parte y de un proveedor. Los clientes y los proveedores son de una
nación, y la nación de una región.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Cuántas veces el tiempo del ORM tarda λORM: **menos de 1 es que λORM es más rápido**. Es la media geométrica de las
consultas de cada tipo, y entre paréntesis la menor y la mayor.

| Tipo de consulta | Qué es | Qué muestra | λORM / SQLAlchemy |
| --- | --- | --- | ---: |
| Lecturas | una llamada por fila, o pocas filas | lo que cuesta cada llamada: acá es donde más pesa el paso por el gateway | **0,9×** (0,5× – 1,4×) |
| Consultas pesadas | 100 000 filas, y 1 000 000 por lotes | qué tan rápido se decodifican las filas y se arman los objetos | **0,8×** (0,8× – 1,0×) |
| Agrupaciones | totales: trabaja la base de datos | que la sentencia es tan buena como la del ORM | **1,0×** (0,9× – 1,0×) |
| Joins | filas planas con columnas de varias tablas | reportes y listados: columnas de las entidades relacionadas, sin sus objetos | **1,2×** (1,0× – 1,4×) |
| Includes | entidades con una relación | cómo se leen los hijos: en una consulta, en unas pocas, o en una por padre | **0,5×** (0,2× – 0,9×) |
| Includes de muchos niveles | entidades con relaciones de 4 y 5 niveles | un documento entero, como lo necesita una pantalla o una API | **0,7×** (0,5× – 1,0×) |

- **λORM es más rápido que SQLAlchemy**: includes (0,5×) e includes de muchos niveles (0,7×).
- **Más o menos igual que SQLAlchemy**, con menos de un 20 % de diferencia: lecturas, consultas pesadas, agrupaciones
  y joins.

### Consulta por consulta {#by-query}

En milisegundos, la mediana después de calentar: **menos es mejor**.

| Consulta | Qué lee | λORM | SQLAlchemy | λORM / SQLAlchemy |
| --- | --- | ---: | ---: | ---: |
| **Lecturas** |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos por su clave, una llamada cada uno | 75,7 | 145 | 0,5× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 líneas con sus 16 columnas | 6,8 | 5,0 | 1,4× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 líneas con sus 16 columnas | 58,6 | 59,2 | 1,0× |
| **Consultas pesadas** |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 líneas con sus 16 columnas | 592 | 773 | 0,8× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 líneas con 3 columnas | 118 | 117 | 1,0× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de líneas con sus 16 columnas, por lotes | 5 644 | 7 102 | 0,8× |
| **Agrupaciones** |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 de TPC-H: 10 totales de 5 900 000 líneas, en 4 grupos | 1 268 | 1 250 | 1,0× |
| [`group.join`](#queries-group-join) | las ventas de un año por nación del proveedor: 5 tablas, 5 grupos | 2 276 | 2 269 | 1,0× |
| [`group.many`](#queries-group-many) | los totales de los clientes con 10 pedidos o más: unos 77 000 grupos | 504 | 542 | 0,9× |
| **Joins** |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 líneas con columnas de 6 tablas, en filas planas | 132 | 98,0 | 1,4× |
| [`join.filter`](#queries-join-filter) | las líneas de un mes, un segmento y una marca: los filtros son de otras tablas | 75,1 | 67,9 | 1,1× |
| [`join.top`](#queries-join-top) | Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso | 200 | 195 | 1,0× |
| **Includes** |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos con su cliente | 81,1 | 116 | 0,7× |
| [`include.many`](#queries-include-many) | 10 000 pedidos con sus 40 000 líneas | 326 | 506 | 0,6× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, y las líneas de cada uno al usarlas (LAZY) | 17,5 | 116 | 0,2× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | lo mismo, con las líneas de todos los pedidos pedidas juntas | 16,1 | 18,4 | 0,9× |
| **Includes de muchos niveles** |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno | 339 | 339 | 1,0× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000 objetos | 75,3 | 130 | 0,6× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, el mismo árbol: 130 000 objetos | 774 | 1 677 | 0,5× |
| [`deep.five`](#queries-deep-five) | 20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles | 320 | 356 | 0,9× |

### Muchas llamadas a la vez {#concurrency}

Llamadas por segundo de una [mezcla de 5 consultas chicas](#queries-mix): **más es mejor**.

| Llamadas a la vez | λORM | SQLAlchemy |
| ---: | ---: | ---: |
| 1 | 1 174 | 624 |
| 8 | 2 667 | 851 |
| 32 | 2 683 | 842 |
| 128 | 2 626 | 832 |

### Viajes, CPU y memoria {#memory}

De una ejecución. Los viajes son los pedidos al gateway, o las sentencias que el ORM manda a la base. La CPU, en ms,
suma la del programa, la del gateway y la de la base. MB es la memoria máxima del programa. **En todo, menos es
mejor.**

| Consulta | λORM: viajes | SQLAlchemy: viajes | λORM: CPU | SQLAlchemy: CPU | λORM: MB | SQLAlchemy: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 88,5 | 155 | 27 | 61 |
| `read.rows.1k` | 1 | 1 | 7,3 | 6,6 | 29 | 63 |
| `read.rows.10k` | 1 | 1 | 84,4 | 65,5 | 46 | 82 |
| `read.rows.100k` | 1 | 1 | 962 | 818 | 204 | 266 |
| `read.columns.100k` | 1 | 1 | 181 | 129 | 65 | 98 |
| `read.stream.1m` | 1 | 1 | 9 419 | 7 408 | 29 | 105 |
| `group.pricing` | 1 | 1 | 3 853 | 3 794 | 27 | 61 |
| `group.join` | 1 | 1 | 2 356 | 2 326 | 27 | 61 |
| `group.many` | 1 | 1 | 1 128 | 1 149 | 55 | 90 |
| `join.detail` | 1 | 1 | 322 | 235 | 50 | 79 |
| `join.filter` | 1 | 1 | 216 | 186 | 28 | 62 |
| `join.top` | 1 | 1 | 568 | 557 | 27 | 61 |
| `include.one` | 1 | 1 | 112 | 120 | 52 | 95 |
| `include.many` | 1 | 21 | 434 | 527 | 119 | 153 |
| `include.lazy` | 1 | 504 | 20,4 | 125 | 32 | 66 |
| `include.lazy.batch` | 1 | 3 | 19,3 | 22,2 | 32 | 67 |
| `deep.chain` | 1 | 1 | 419 | 425 | 123 | 149 |
| `deep.tree.100` | 1 | 4 | 96,1 | 137 | 47 | 84 |
| `deep.tree.1k` | 1 | 23 | 1 056 | 1 746 | 199 | 222 |
| `deep.five` | 1 | 2 | 413 | 484 | 113 | 155 |

## Cómo lee cada uno {#how}

- **SQLAlchemy** lee las relaciones a uno con `joinedload`, y las de muchos con `selectinload`: una sentencia cada 500
  padres. `include.lazy` usa sus relaciones lazy, que leen las líneas al usarlas.
- **El programa arma las dataclasses** del cliente de λORM a partir de cada fila, y sus fechas a partir del texto.
- **Los hilos comparten el GIL**: solo uno ejecuta Python a la vez, así que las llamadas por segundo no crecen con más
  llamadas a la vez.

## Las condiciones {#conditions}

- **Versiones**: lambdaorm-data-gateway-client 0.5.0, SQLAlchemy 2.1.10 with psycopg 3.3.11 (Python 3.12); gateway
  9.49.0 con cambios todavía sin publicar; PostgreSQL 17.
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

```python
orders = client.execute("Orders.filter(p => p.orderKey <= last)", {"last": 40000}, factory=lambda row: Order(**row))
```

Las de los ORM son las del
[programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/python/app), sin lo que hace con
las filas. Los nombres (`last`, `from`…) son los datos de la consulta.

### read.find {#queries-read-find}

500 pedidos por su clave, una llamada cada uno.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

SQLAlchemy:

```python
session.get(Order, key)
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

SQLAlchemy:

```python
session.scalars(select(LineItem).order_by(LineItem.orderKey, LineItem.lineNumber).limit(1000)).all()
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

SQLAlchemy:

```python
session.execute(select(LineItem.orderKey, LineItem.lineNumber, LineItem.extendedPrice)
                .order_by(LineItem.orderKey, LineItem.lineNumber).limit(100000)).all()
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 de líneas con sus 16 columnas, por lotes.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

SQLAlchemy:

```python
query = select(LineItem).order_by(LineItem.orderKey, LineItem.lineNumber).limit(1000000)
for batch in session.scalars(query, execution_options={'yield_per': 10000}).partitions():
    ...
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

SQLAlchemy:

```python
net = LineItem.extendedPrice * (1 - LineItem.discount)
session.execute(
    select(LineItem.returnFlag, LineItem.lineStatus, func.sum(LineItem.quantity).label('sumQty'),
           func.sum(LineItem.extendedPrice).label('sumBase'), func.sum(net).label('sumDisc'),
           func.sum(net * (1 + LineItem.tax)).label('sumCharge'), func.avg(LineItem.quantity).label('avgQty'),
           func.avg(LineItem.extendedPrice).label('avgPrice'), func.avg(LineItem.discount).label('avgDisc'),
           func.count().label('orders'))
    .where(LineItem.shipDate <= until)
    .group_by(LineItem.returnFlag, LineItem.lineStatus).order_by(LineItem.returnFlag, LineItem.lineStatus)).all()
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

SQLAlchemy:

```python
session.execute(
    select(Nation.name, func.count().label('lines'), func.sum(net).label('total'))
    .join(LineItem.order).join(LineItem.supplier).join(Supplier.nation).join(Nation.region)
    .where(Order.orderDate >= from_, Order.orderDate < until, Region.name == region)
    .group_by(Nation.name).order_by(Nation.name)).all()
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

SQLAlchemy:

```python
session.execute(
    select(Order.custKey, func.count().label('orders'), func.sum(Order.totalPrice).label('total'))
    .group_by(Order.custKey).having(func.count() >= least)).all()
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

SQLAlchemy:

```python
session.execute(
    select(LineItem.orderKey, LineItem.lineNumber, Order.orderDate, Customer.name.label('customer'), Nation.name.label('nation'),
           Part.name.label('part'), Supplier.name.label('supplier'), LineItem.extendedPrice)
    .join(LineItem.order).join(Order.customer).join(Customer.nation).join(LineItem.part).join(LineItem.supplier)
    .where(LineItem.orderKey <= last)).all()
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

SQLAlchemy:

```python
# the same as in join.detail, with
    .where(Order.orderDate >= from_, Order.orderDate < until, Customer.mktSegment == segment, Part.brand == brand)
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

SQLAlchemy:

```python
revenue = func.sum(net).label('revenue')
session.execute(
    select(LineItem.orderKey, Order.orderDate, Order.shipPriority, revenue).join(LineItem.order).join(Order.customer)
    .where(Customer.mktSegment == segment, Order.orderDate < day, LineItem.shipDate > day)
    .group_by(LineItem.orderKey, Order.orderDate, Order.shipPriority)
    .order_by(desc(revenue), Order.orderDate).limit(10)).all()
```

### include.one {#queries-include-one}

10 000 pedidos con su cliente.

Datos: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

SQLAlchemy:

```python
session.scalars(select(Order).where(Order.orderKey <= last).options(joinedload(Order.customer))).all()
```

### include.many {#queries-include-many}

10 000 pedidos con sus 40 000 líneas.

Datos: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

SQLAlchemy:

```python
session.scalars(select(Order).where(Order.orderKey <= last).options(selectinload(Order.lineItems))).all()
```

### include.lazy {#queries-include-lazy}

500 pedidos, y las líneas de cada uno al usarlas (LAZY).

Datos: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

SQLAlchemy:

```python
for order in session.scalars(select(Order).where(Order.orderKey <= last)).all():
    order.lineItems     # it is read here
```

### include.lazy.batch {#queries-include-lazy-batch}

Lo mismo, con las líneas de todos los pedidos pedidas juntas.

Datos: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

SQLAlchemy:

```python
session.scalars(select(Order).where(Order.orderKey <= last).options(selectinload(Order.lineItems))).all()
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

SQLAlchemy:

```python
session.scalars(
    select(LineItem).where(LineItem.orderKey <= last).options(
        joinedload(LineItem.order).joinedload(Order.customer).joinedload(Customer.nation).joinedload(Nation.region),
        joinedload(LineItem.part),
        joinedload(LineItem.supplier).joinedload(Supplier.nation).joinedload(Nation.region))).all()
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

SQLAlchemy:

```python
session.scalars(
    select(Customer).where(Customer.custKey <= last).options(
        joinedload(Customer.nation).joinedload(Nation.region),
        selectinload(Customer.orders).selectinload(Order.lineItems)
        .options(joinedload(LineItem.part), joinedload(LineItem.supplier)))).all()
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

SQLAlchemy:

```python
session.scalars(
    select(Supplier).where(Supplier.suppKey <= last).options(
        selectinload(Supplier.lineItems).options(
            joinedload(LineItem.part),
            joinedload(LineItem.order).joinedload(Order.customer).joinedload(Customer.nation).joinedload(Nation.region)))).all()
```

### Las consultas de la concurrencia {#queries-mix}

Cada hilo o tarea del programa ejecuta estas cinco, una después de la otra, con otra clave cada vez.

#### Pedido con su cliente y sus líneas

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

SQLAlchemy:

```python
session.scalars(select(Order).where(Order.orderKey == key)
                .options(joinedload(Order.customer), selectinload(Order.lineItems))).all()
```

#### Últimos 20 pedidos de un cliente

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

SQLAlchemy:

```python
session.scalars(select(Order).where(Order.custKey == key).order_by(Order.orderDate.desc(), Order.orderKey).limit(20)).all()
```

#### Totales de un cliente por estado

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

SQLAlchemy:

```python
session.execute(
    select(Order.orderStatus, func.count().label('orders'), func.sum(Order.totalPrice).label('total'))
    .where(Order.custKey == key).group_by(Order.orderStatus)).all()
```

#### Líneas de un pedido con el nombre de su parte

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

SQLAlchemy:

```python
session.execute(
    select(LineItem.lineNumber, Part.name.label('part'), LineItem.quantity, LineItem.extendedPrice)
    .join(LineItem.part).where(LineItem.orderKey == key)).all()
```

#### El árbol entero de un cliente, 4 niveles

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

SQLAlchemy:

```python
session.scalars(select(Customer).where(Customer.custKey == key).options(...)).all()     # the options of deep.tree
```

## Ejecutarlo {#run}

La prueba está en
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/python), y necesita
Docker y Linux:

```sh
cd test/comparison/python
./start --wait                 # todo, de 12 a 19 minutos
./start --only deep --wait     # solo algunas consultas
```
