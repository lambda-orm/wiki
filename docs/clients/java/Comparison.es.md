# Comparación {#comparison}

Las mismas consultas sobre el mismo PostgreSQL desde **Java**: λORM con su [cliente](index.md) y con su
[proveedor de JPA](Jpa.md), los dos por HTTP a través del Data Gateway, y Hibernate, directo a la base de datos. Cómo
le va a λORM en los demás lenguajes está en [Rendimiento](../../Performance.md#clients-and-orms).

Medido el 2026-12-29 con el gateway publicado, 9.50.0. Los clientes tienen mejoras que **todavía no están
publicadas**: con los publicados los tiempos son otros.

## Qué se compara {#compared}

| Variante | Qué es | El camino de una consulta |
| --- | --- | --- |
| λORM | el cliente de λORM para el lenguaje: manda la consulta, un texto, y lee la respuesta en los objetos del programa | programa → HTTP → Data Gateway → PostgreSQL |
| JPA de λORM | el proveedor de JPA de λORM: entidades y JPQL, como con Hibernate, a través del gateway | programa → HTTP → Data Gateway → PostgreSQL |
| Hibernate | el ORM más usado de Java, con las mismas entidades que el proveedor de JPA | programa → PostgreSQL |

Los datos son los de [TPC-H](https://www.tpc.org/tpch/), el modelo de un mayorista: los clientes hacen pedidos, cada
pedido tiene unas 4 líneas, y cada línea es de una parte y de un proveedor. Los clientes y los proveedores son de una
nación, y la nación de una región.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Cuántas veces el tiempo del ORM tarda λORM: **menos de 1 es que λORM es más rápido**. Es la media geométrica de las
consultas de cada tipo, y entre paréntesis la menor y la mayor.

| Tipo de consulta | Qué es | Qué muestra | λORM / Hibernate | JPA de λORM / Hibernate |
| --- | --- | --- | ---: | ---: |
| Lecturas | una llamada por fila, o pocas filas | lo que cuesta cada llamada: acá es donde más pesa el paso por el gateway | **1,6×** (0,7× – 3,8×) | **1,3×** (0,6× – 3,8×) |
| Consultas pesadas | 100 000 filas, y 1 000 000 por lotes | qué tan rápido se decodifican las filas y se arman los objetos | **0,7×** (0,4× – 1,2×) | **0,7×** (0,5× – 1,1×) |
| Agrupaciones | totales: trabaja la base de datos | que la sentencia es tan buena como la del ORM | **1,0×** (1,0× – 1,0×) | **1,0×** (1,0× – 1,1×) |
| Joins | filas planas con columnas de varias tablas | reportes y listados: columnas de las entidades relacionadas, sin sus objetos | **1,1×** (1,0× – 1,1×) | **1,1×** (1,1× – 1,1×) |
| Includes | entidades con una relación | cómo se leen los hijos: en una consulta, en unas pocas, o en una por padre | **0,8×** (0,5× – 1,3×) | **0,8×** (0,4× – 1,8×) |
| Includes de muchos niveles | entidades con relaciones de 4 y 5 niveles | un documento entero, como lo necesita una pantalla o una API | **0,8×** (0,7× – 1,0×) | **0,8×** (0,7× – 0,9×) |

- **λORM es más rápido que Hibernate**: consultas pesadas (0,7×), includes (0,8×) e includes de muchos niveles (0,8×).
- **Más o menos igual que Hibernate**, con menos de un 20 % de diferencia: agrupaciones y joins.
- **λORM es más lento que Hibernate**: lecturas (1,6×).
- **JPA cuesta más o menos lo mismo que el cliente**: es más rápido en `read.stream.1m` e `include.many`, y más lento
  en `read.rows.100k`.
- **Una lectura por clave tarda 0,08 ms con λORM y 0,02 con Hibernate**, que no tiene un gateway en el medio. Una
  consulta que trae las 500 filas paga el pedido una sola vez.
- **JPA por lotes ocupa 1,8 GB** en `read.stream.1m`, más que el cliente (336 MB) y que Hibernate (403 MB).
- **Muchas llamadas a la vez**: con un hilo Hibernate responde más del doble, con 8 son casi iguales, y desde 32 λORM
  responde de 1,2 a 1,3 veces las de Hibernate.

### Consulta por consulta {#by-query}

En milisegundos, la mediana después de calentar: **menos es mejor**.

| Consulta | Qué lee | λORM | JPA de λORM | Hibernate | λORM / Hibernate | JPA de λORM / Hibernate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Lecturas** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos por su clave, una llamada cada uno | 39,7 | 39,5 | 10,4 | 3,8× | 3,8× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 líneas con sus 16 columnas | 4,7 | 3,7 | 3,4 | 1,4× | 1,1× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 líneas con sus 16 columnas | 25,0 | 19,9 | 34,2 | 0,7× | 0,6× |
| **Consultas pesadas** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 líneas con sus 16 columnas | 230 | 335 | 540 | 0,4× | 0,6× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 líneas con 3 columnas | 38,4 | 35,3 | 32,9 | 1,2× | 1,1× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de líneas con sus 16 columnas, por lotes | 2 350 | 1 777 | 3 570 | 0,7× | 0,5× |
| **Agrupaciones** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 de TPC-H: 10 totales de 5 900 000 líneas, en 4 grupos | 1 420 | 1 502 | 1 416 | 1,0× | 1,1× |
| [`group.join`](#queries-group-join) | las ventas de un año por nación del proveedor: 5 tablas, 5 grupos | 2 344 | 2 349 | 2 329 | 1,0× | 1,0× |
| [`group.many`](#queries-group-many) | los totales de los clientes con 10 pedidos o más: unos 77 000 grupos | 453 | 466 | 476 | 1,0× | 1,0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 líneas con columnas de 6 tablas, en filas planas | 88,0 | 84,4 | 79,5 | 1,1× | 1,1× |
| [`join.filter`](#queries-join-filter) | las líneas de un mes, un segmento y una marca: los filtros son de otras tablas | 78,4 | 77,9 | 69,1 | 1,1× | 1,1× |
| [`join.top`](#queries-join-top) | Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso | 213 | 235 | 214 | 1,0× | 1,1× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos con su cliente | 48,7 | 66,2 | 37,1 | 1,3× | 1,8× |
| [`include.many`](#queries-include-many) | 10 000 pedidos con sus 40 000 líneas | 139 | 114 | 261 | 0,5× | 0,4× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, y las líneas de cada uno al usarlas (LAZY) | 12,1 | 10,5 | 18,7 | 0,6× | 0,6× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | lo mismo, y Hibernate con `default_batch_fetch_size` = 50 | 9,7 | 10,3 | 9,5 | 1,0× | 1,1× |
| **Includes de muchos niveles** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno | 102 | 99,3 | 122 | 0,8× | 0,8× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000 objetos | 42,2 | 37,7 | 42,2 | 1,0× | 0,9× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, el mismo árbol: 130 000 objetos | 319 | 330 | 427 | 0,7× | 0,8× |
| [`deep.five`](#queries-deep-five) | 20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles | 127 | 135 | 181 | 0,7× | 0,7× |

### Muchas llamadas a la vez {#concurrency}

Llamadas por segundo de una [mezcla de 5 consultas chicas](#queries-mix): **más es mejor**.

| Llamadas a la vez | λORM | JPA de λORM | Hibernate |
| ---: | ---: | ---: | ---: |
| 1 | 1 824 | 1 818 | 4 072 |
| 8 | 9 484 | 9 266 | 10 314 |
| 32 | 11 052 | 10 736 | 8 474 |
| 128 | 10 576 | 9 931 | 8 351 |

### Viajes, CPU y memoria {#memory}

De una ejecución. Los viajes son los pedidos al gateway, o las sentencias que el ORM manda a la base. La CPU, en ms,
suma la del programa, la del gateway y la de la base. MB es la memoria máxima del programa. **En todo, menos es
mejor.**

| Consulta | λORM: viajes | JPA de λORM: viajes | Hibernate: viajes | λORM: CPU | JPA de λORM: CPU | Hibernate: CPU | λORM: MB | JPA de λORM: MB | Hibernate: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 77,8 | 86,7 | 13,6 | 124 | 162 | 250 |
| `read.rows.1k` | 1 | 1 | 1 | 5,7 | 5,5 | 5,5 | 245 | 261 | 395 |
| `read.rows.10k` | 1 | 1 | 1 | 54,3 | 49,8 | 44,0 | 376 | 542 | 550 |
| `read.rows.100k` | 1 | 1 | 1 | 509 | 715 | 779 | 1 198 | 2 109 | 2 437 |
| `read.columns.100k` | 1 | 1 | 1 | 87,2 | 112 | 46,2 | 193 | 444 | 576 |
| `read.stream.1m` | 1 | 1 | 1 | 5 454 | 5 173 | 4 000 | 336 | 1 810 | 403 |
| `group.pricing` | 1 | 1 | 1 | 4 317 | 4 440 | 4 349 | 73 | 103 | 222 |
| `group.join` | 1 | 1 | 1 | 2 446 | 2 402 | 2 409 | 72 | 103 | 226 |
| `group.many` | 1 | 1 | 1 | 1 135 | 1 175 | 1 129 | 109 | 146 | 315 |
| `join.detail` | 1 | 1 | 1 | 292 | 285 | 232 | 250 | 191 | 300 |
| `join.filter` | 1 | 1 | 1 | 224 | 227 | 199 | 107 | 118 | 239 |
| `join.top` | 1 | 1 | 1 | 604 | 626 | 598 | 74 | 103 | 228 |
| `include.one` | 1 | 1 | 1 | 71,0 | 71,5 | 85,5 | 290 | 1 044 | 1 066 |
| `include.many` | 1 | 1 | 1 | 270 | 274 | 443 | 795 | 1 671 | 2 129 |
| `include.lazy` | 1 | 3 | 504 | 17,1 | 17,9 | 25,3 | 205 | 227 | 297 |
| `include.lazy.batch` | 1 | 3 | 12 | 14,7 | 16,5 | 15,6 | 283 | 203 | 419 |
| `deep.chain` | 1 | 1 | 1 | 194 | 153 | 259 | 545 | 989 | 741 |
| `deep.tree.100` | 1 | 1 | 2 | 67,3 | 60,5 | 64,8 | 268 | 556 | 532 |
| `deep.tree.1k` | 1 | 1 | 2 | 727 | 811 | 804 | 688 | 1 641 | 1 424 |
| `deep.five` | 1 | 1 | 1 | 233 | 231 | 431 | 385 | 804 | 651 |

### Con una red {#network}

En las otras tablas la red casi no tiene latencia. Acá cada viaje tarda 1 o 5 ms más. *Hasta el programa*: el programa
está lejos, y el gateway al lado de la base. *Hasta la base*: el gateway está al lado del programa, y solo la base
está lejos. En milisegundos, medido el 2026-12-28.

| Consulta | Red | λORM | JPA de λORM | Hibernate |
| --- | --- | ---: | ---: | ---: |
| `read.find` | ninguna | 47,9 | 42,7 | 10,6 |
|  | 1 ms hasta el programa | 662 | 663 | 601 |
|  | 5 ms hasta el programa | 2 817 | 2 824 | 2 686 |
|  | 1 ms hasta la base | 677 | 648 | 586 |
| `include.lazy` | ninguna | 9,6 | 10,9 | 18,2 |
|  | 1 ms hasta el programa | 17,4 | 16,9 | 623 |
|  | 5 ms hasta el programa | 17,9 | 41,6 | 2 719 |
|  | 1 ms hasta la base | 12,3 | 16,2 | 598 |
| `include.lazy.batch` | ninguna | 9,0 | 12,1 | 11,5 |
|  | 1 ms hasta el programa | 14,2 | 21,5 | 29,6 |
|  | 5 ms hasta el programa | 15,8 | 42,7 | 75,4 |
|  | 1 ms hasta la base | 11,6 | 17,3 | 24,5 |
| `include.many` | ninguna | 142 | 124 | 248 |
|  | 1 ms hasta el programa | 180 | 192 | 333 |
|  | 5 ms hasta el programa | 161 | 143 | 311 |
|  | 1 ms hasta la base | 169 | 177 | 329 |

- **Lo que cuenta es la cantidad de viajes.** En `include.lazy` Hibernate manda 504 sentencias: con 1 ms tarda 623 ms,
  y λORM 17; con 5 ms, 2,7 segundos, y λORM 18 con el cliente y 42 con JPA.
- **Con su lote de 50 Hibernate hace 12 viajes**, y aun así es 2 veces más lento que el cliente con 1 ms, y 5 veces
  con 5 ms.
- **Las lecturas chicas se igualan**: `read.find` con λORM tarda 4 veces lo de Hibernate sin red, y 1,1 veces con 1
  ms.

### Antes y ahora {#before-and-now}

Las versiones publicadas (gateway 9.44.0, cliente 0.11.0, proveedor de JPA 0.4.0) contra las que tienen las mejoras:
las del gateway están en la 9.50.0, y las del cliente y el proveedor todavía no están publicadas. Medido el
2026-12-28, en otra corrida que los resultados de arriba. En milisegundos, **menos es mejor**; las últimas filas son
llamadas por segundo, **más es mejor**.

| Consulta | Cliente: antes | Cliente: ahora | JPA: antes | JPA: ahora |
| --- | ---: | ---: | ---: | ---: |
| `read.find` | 115 | 47,9 | 126 | 42,7 |
| `read.rows.1k` | 8,6 | 4,4 | 15,7 | 4,0 |
| `read.rows.10k` | 79,2 | 30,6 | 131 | 28,4 |
| `read.rows.100k` | 718 | 301 | 1 592 | 340 |
| `read.columns.100k` | 117 | 39,1 | 143 | 58,0 |
| `read.stream.1m` | 3 671 | 2 302 | 12 886 | 2 091 |
| `group.pricing` | 1 291 | 1 436 | 1 322 | 1 519 |
| `group.join` | 2 244 | 2 485 | 2 246 | 2 511 |
| `group.many` | 487 | 431 | 522 | 446 |
| `join.detail` | 138 | 89,4 | 140 | 87,9 |
| `join.filter` | 76,8 | 72,2 | 76,9 | 67,4 |
| `join.top` | 200 | 198 | 211 | 202 |
| `include.one` | 76,3 | 35,6 | 129 | 33,5 |
| `include.many` | 386 | 142 | 622 | 124 |
| `include.lazy` | 20,7 | 9,6 | 49,9 | 10,9 |
| `include.lazy.batch` | 19,6 | 9,0 | 51,1 | 12,1 |
| `deep.chain` | 253 | 105 | 353 | 82,0 |
| `deep.tree.100` | 72,7 | 36,7 | 118 | 36,4 |
| `deep.tree.1k` | 620 | 285 | 1 337 | 359 |
| `deep.five` | 264 | 120 | 420 | 112 |
| 1 a la vez (llamadas por segundo) | 1 071 | 1 599 | 800 | 1 682 |
| 8 a la vez (llamadas por segundo) | 4 212 | 9 442 | 2 066 | 9 269 |
| 32 a la vez (llamadas por segundo) | 3 598 | 11 061 | 1 795 | 10 987 |
| 128 a la vez (llamadas por segundo) | 3 547 | 10 894 | 1 854 | 9 904 |

## Cómo lee cada uno {#how}

- **λORM con JPA e Hibernate usan las mismas entidades**, con todas sus relaciones `LAZY`, y cada ejecución tiene su
  propio `EntityManager`. No hay caché de segundo nivel.
- **El proveedor de λORM** tiene `lambdaorm.gateway.lazyToOne=true`: como Hibernate, no lee las relaciones a uno que
  nadie pide.
- **Hibernate lee los árboles en dos consultas**: no puede traer dos listas en una (`MultipleBagFetchException`).

## Las condiciones {#conditions}

- **Versiones**: data-gateway-client 0.11.0, data-gateway-jpa-3.2 0.4.0, Hibernate 7.4.18.Final (Java 21); gateway
  9.50.0; PostgreSQL 17.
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

```java
Order[] orders = client.execute("Orders.filter(p => p.orderKey <= last)", Map.of("last", 40000), null, Order[].class);
```

Las de JPA se ejecutan con `em.createQuery(jpql, type)`, y `setMaxResults` cuando tienen una página. Hibernate tiene
la suya solo donde necesita otra. Las de los ORM son las del
[programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java/app), sin lo que hace con
las filas. Los nombres (`last`, `from`…) son los datos de la consulta.

### read.find {#queries-read-find}

500 pedidos por su clave, una llamada cada uno.

λORM con su cliente:

```js
Orders.filter(p => p.orderKey == key)
```

λORM con JPA, y Hibernate:

```java
em.find(Order.class, key)
```

### read.rows.1k, read.rows.10k y read.rows.100k {#queries-read-rows-1k}

- `read.rows.1k`: 1 000 líneas con sus 16 columnas.
- `read.rows.10k`: 10 000 líneas con sus 16 columnas.
- `read.rows.100k`: 100 000 líneas con sus 16 columnas.

Solo cambia el tamaño de la página.

λORM con su cliente:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000)
```

λORM con JPA, y Hibernate:

```sql
SELECT l
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### read.columns.100k {#queries-read-columns-100k}

100 000 líneas con 3 columnas.

λORM con su cliente:

```js
LineItems
  .map(p => [p.orderKey, p.lineNumber, p.extendedPrice])
  .sort(p => [p.orderKey, p.lineNumber])
  .page(1, 100000)
```

λORM con JPA, y Hibernate:

```sql
SELECT NEW app.LinePrice(l.orderKey, l.lineNumber, l.extendedPrice)
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 de líneas con sus 16 columnas, por lotes.

λORM con su cliente:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

λORM con JPA, y Hibernate:

```sql
SELECT l
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### group.pricing {#queries-group-pricing}

Q1 de TPC-H: 10 totales de 5 900 000 líneas, en 4 grupos.

Datos: `until = "1998-09-02"`.

λORM con su cliente:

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

λORM con JPA, y Hibernate:

```sql
SELECT NEW app.Pricing(l.returnFlag, l.lineStatus, SUM(l.quantity), SUM(l.extendedPrice), SUM(l.extendedPrice * (1 - l.discount)), SUM(l.extendedPrice * (1 - l.discount) * (1 + l.tax)), AVG(l.quantity), AVG(l.extendedPrice), AVG(l.discount), COUNT(l.orderKey))
FROM LineItems l
WHERE l.shipDate <= :until
GROUP BY l.returnFlag, l.lineStatus
ORDER BY l.returnFlag, l.lineStatus
```

### group.join {#queries-group-join}

Las ventas de un año por nación del proveedor: 5 tablas, 5 grupos.

Datos: `from = "1994-01-01"`, `until = "1995-01-01"`, `region = "ASIA"`.

λORM con su cliente:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.supplier.nation.region.name == region)
  .map(p => ({ name: p.supplier.nation.name, lines: count(1), total: sum(p.extendedPrice * (1 - p.discount)) }))
  .sort(p => p.name)
```

λORM con JPA, y Hibernate:

```sql
SELECT NEW app.NationTotal(n.name, COUNT(l.orderKey), SUM(l.extendedPrice * (1 - l.discount)))
FROM LineItems l JOIN l.order o JOIN l.supplier s JOIN s.nation n JOIN n.region r
WHERE o.orderDate >= :from AND o.orderDate < :until AND r.name = :region
GROUP BY n.name
ORDER BY n.name
```

### group.many {#queries-group-many}

Los totales de los clientes con 10 pedidos o más: unos 77 000 grupos.

Datos: `least = 10`.

λORM con su cliente:

```js
Orders
  .having(p => count(1) >= least)
  .map(p => ({ custKey: p.custKey, orders: count(1), total: sum(p.totalPrice) }))
```

λORM con JPA, y Hibernate:

```sql
SELECT NEW app.CustomerTotal(o.customer.custKey, COUNT(o.orderKey), SUM(o.totalPrice))
FROM Orders o
GROUP BY o.customer.custKey
HAVING COUNT(o.orderKey) >= :least
```

### join.detail {#queries-join-detail}

20 000 líneas con columnas de 6 tablas, en filas planas.

Datos: `last = 20000`.

λORM con su cliente:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

λORM con JPA, y Hibernate:

```sql
SELECT NEW app.LineDetail(l.orderKey, l.lineNumber, o.orderDate, c.name, n.name, p.name, s.name, l.extendedPrice)
FROM LineItems l JOIN l.order o JOIN o.customer c JOIN c.nation n JOIN l.part p JOIN l.supplier s
WHERE l.orderKey <= :last
```

### join.filter {#queries-join-filter}

Las líneas de un mes, un segmento y una marca: los filtros son de otras tablas.

Datos: `from = "1995-03-01"`, `until = "1995-04-01"`, `segment = "BUILDING"`, `brand = "Brand#23"`.

λORM con su cliente:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.order.customer.mktSegment == segment && p.part.brand == brand)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

λORM con JPA, y Hibernate:

```sql
SELECT NEW app.LineDetail(l.orderKey, l.lineNumber, o.orderDate, c.name, n.name, p.name, s.name, l.extendedPrice)
FROM LineItems l JOIN l.order o JOIN o.customer c JOIN c.nation n JOIN l.part p JOIN l.supplier s
WHERE o.orderDate >= :from AND o.orderDate < :until AND c.mktSegment = :segment AND p.brand = :brand
```

### join.top {#queries-join-top}

Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso.

Datos: `segment = "BUILDING"`, `day = "1995-03-15"`.

λORM con su cliente:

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

λORM con JPA, y Hibernate:

```sql
SELECT NEW app.TopOrder(l.orderKey, o.orderDate, o.shipPriority, SUM(l.extendedPrice * (1 - l.discount)))
FROM LineItems l JOIN l.order o JOIN o.customer c
WHERE c.mktSegment = :segment AND o.orderDate < :day AND l.shipDate > :day
GROUP BY l.orderKey, o.orderDate, o.shipPriority
ORDER BY SUM(l.extendedPrice * (1 - l.discount)) DESC, o.orderDate
```

### include.one {#queries-include-one}

10 000 pedidos con su cliente.

Datos: `last = 40000`.

λORM con su cliente:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

λORM con JPA, y Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.customer
WHERE o.orderKey <= :last
```

### include.many {#queries-include-many}

10 000 pedidos con sus 40 000 líneas.

Datos: `last = 40000`.

λORM con su cliente:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM con JPA:

```sql
SELECT DISTINCT o
FROM Orders o JOIN FETCH o.lineItems
WHERE o.orderKey <= :last
```

Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.lineItems
WHERE o.orderKey <= :last
```

### include.lazy {#queries-include-lazy}

500 pedidos, y las líneas de cada uno al usarlas (LAZY).

Datos: `last = 2000`.

λORM con su cliente:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM con JPA, y Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.orderKey <= :last
```

### include.lazy.batch {#queries-include-lazy-batch}

Lo mismo, y Hibernate con `default_batch_fetch_size` = 50.

Datos: `last = 2000`.

λORM con su cliente:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM con JPA, y Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.orderKey <= :last
```

### deep.chain {#queries-deep-chain}

10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno.

Datos: `last = 10000`.

λORM con su cliente:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .include(p => [
    p.order.include(o => o.customer.include(c => c.nation.include(n => n.region))),
    p.part,
    p.supplier.include(s => s.nation.include(n => n.region))
  ])
```

λORM con JPA, y Hibernate:

```sql
SELECT l
FROM LineItems l JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region JOIN FETCH l.part JOIN FETCH l.supplier s JOIN FETCH s.nation m JOIN FETCH m.region
WHERE l.orderKey <= :last
```

### deep.tree.100 y deep.tree.1k {#queries-deep-tree-100}

- `deep.tree.100`: 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000
  objetos.
- `deep.tree.1k`: 1 000 clientes, el mismo árbol: 130 000 objetos.

Datos: `last = 100` (100 y 1000).

λORM con su cliente:

```js
Customers
  .filter(p => p.custKey <= last)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

λORM con JPA:

```sql
SELECT DISTINCT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE c.custKey <= :last
```

Hibernate:

```sql
SELECT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders
WHERE c.custKey <= :last;
SELECT o
FROM Orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE o.customer.custKey <= :last;
```

### deep.five {#queries-deep-five}

20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles.

Datos: `last = 20`.

λORM con su cliente:

```js
Suppliers
  .filter(p => p.suppKey <= last)
  .include(p => p.lineItems.include(l => [
    l.part,
    l.order.include(o => o.customer.include(c => c.nation.include(n => n.region)))
  ]))
```

λORM con JPA:

```sql
SELECT DISTINCT s
FROM Suppliers s JOIN FETCH s.lineItems l JOIN FETCH l.part JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region
WHERE s.suppKey <= :last
```

Hibernate:

```sql
SELECT s
FROM Suppliers s JOIN FETCH s.lineItems l JOIN FETCH l.part JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region
WHERE s.suppKey <= :last
```

### Las consultas de la concurrencia {#queries-mix}

Cada hilo o tarea del programa ejecuta estas cinco, una después de la otra, con otra clave cada vez.

#### Pedido con su cliente y sus líneas

λORM con su cliente:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

λORM con JPA:

```sql
SELECT DISTINCT o
FROM Orders o JOIN FETCH o.customer JOIN FETCH o.lineItems
WHERE o.orderKey = :key
```

Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.customer JOIN FETCH o.lineItems
WHERE o.orderKey = :key
```

#### Últimos 20 pedidos de un cliente

λORM con su cliente:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

λORM con JPA, y Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.customer.custKey = :key
ORDER BY o.orderDate DESC, o.orderKey
```

#### Totales de un cliente por estado

λORM con su cliente:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

λORM con JPA, y Hibernate:

```sql
SELECT NEW app.StatusTotal(o.orderStatus, COUNT(o.orderKey), SUM(o.totalPrice))
FROM Orders o
WHERE o.customer.custKey = :key
GROUP BY o.orderStatus
```

#### Líneas de un pedido con el nombre de su parte

λORM con su cliente:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

λORM con JPA, y Hibernate:

```sql
SELECT NEW app.PartLine(l.lineNumber, p.name, l.quantity, l.extendedPrice)
FROM LineItems l JOIN l.part p
WHERE l.orderKey = :key
```

#### El árbol entero de un cliente, 4 niveles

λORM con su cliente:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

λORM con JPA:

```sql
SELECT DISTINCT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE c.custKey = :key
```

Hibernate:

```sql
SELECT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders
WHERE c.custKey = :key;
SELECT o
FROM Orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE o.customer.custKey = :key;
```

## Ejecutarlo {#run}

La prueba está en [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java),
y necesita Docker y Linux:

```sh
cd test/comparison/java
./start --wait                 # todo, de 12 a 19 minutos
./start --only deep --wait     # solo algunas consultas
```
