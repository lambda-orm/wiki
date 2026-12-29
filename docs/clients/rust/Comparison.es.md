# Comparación {#comparison}

Las mismas consultas sobre el mismo PostgreSQL desde **Rust**: λORM con su [cliente](index.md), por HTTP a través del
Data Gateway, y Diesel y SeaORM, directo a la base de datos. Cómo le va a λORM en los demás lenguajes está en
[Rendimiento](../../Performance.md#clients-and-orms).

Medido el 2026-12-29 con versiones del gateway y de los clientes que **todavía no están publicadas**: con las
publicadas los tiempos son otros.

## Qué se compara {#compared}

| Variante | Qué es | El camino de una consulta |
| --- | --- | --- |
| λORM | el cliente de λORM para el lenguaje: manda la consulta, un texto, y lee la respuesta en los objetos del programa | programa → HTTP → Data Gateway → PostgreSQL |
| Diesel | un ORM cuyas consultas comprueba el compilador, síncrono, sobre `libpq` | programa → PostgreSQL |
| SeaORM | un ORM asíncrono, sobre SQLx | programa → PostgreSQL |
| [λORM como librería](#library) | el motor de λORM dentro de un programa Rust, como un ORM más: las mismas consultas, sin el gateway | programa → PostgreSQL |

Los datos son los de [TPC-H](https://www.tpc.org/tpch/), el modelo de un mayorista: los clientes hacen pedidos, cada
pedido tiene unas 4 líneas, y cada línea es de una parte y de un proveedor. Los clientes y los proveedores son de una
nación, y la nación de una región.

## Resultados {#results}

### Por tipo de consulta {#by-type}

Cuántas veces el tiempo del ORM tarda λORM: **menos de 1 es que λORM es más rápido**. Es la media geométrica de las
consultas de cada tipo, y entre paréntesis la menor y la mayor.

| Tipo de consulta | Qué es | Qué muestra | λORM / Diesel | λORM / SeaORM |
| --- | --- | --- | ---: | ---: |
| Lecturas | una llamada por fila, o pocas filas | lo que cuesta cada llamada: acá es donde más pesa el paso por el gateway | **2,2×** (1,2× – 4,1×) | **1,7×** (0,9× – 3,0×) |
| Consultas pesadas | 100 000 filas, y 1 000 000 por lotes | qué tan rápido se decodifican las filas y se arman los objetos | **1,0×** (0,8× – 1,3×) | **0,8×** (0,7× – 1,0×) |
| Agrupaciones | totales: trabaja la base de datos | que la sentencia es tan buena como la del ORM | **1,0×** (1,0× – 1,0×) | **1,0×** (0,9× – 1,0×) |
| Joins | filas planas con columnas de varias tablas | reportes y listados: columnas de las entidades relacionadas, sin sus objetos | **1,1×** (1,0× – 1,2×) | **1,1×** (1,0× – 1,1×) |
| Includes | entidades con una relación | cómo se leen los hijos: en una consulta, en unas pocas, o en una por padre | **1,4×** (0,5× – 2,9×) | **0,8×** (0,4× – 1,8×) |
| Includes de muchos niveles | entidades con relaciones de 4 y 5 niveles | un documento entero, como lo necesita una pantalla o una API | **1,4×** (0,8× – 3,1×) | **1,4×** (0,7× – 2,4×) |

- **Más o menos igual que Diesel**, con menos de un 20 % de diferencia: consultas pesadas, agrupaciones y joins.
- **λORM es más lento que Diesel**: lecturas (2,2×), includes (1,4×) e includes de muchos niveles (1,4×).
- **λORM es más rápido que SeaORM**: includes (0,8×).
- **Más o menos igual que SeaORM**, con menos de un 20 % de diferencia: consultas pesadas, agrupaciones y joins.
- **λORM es más lento que SeaORM**: lecturas (1,7×) e includes de muchos niveles (1,4×).

### Consulta por consulta {#by-query}

En milisegundos, la mediana después de calentar: **menos es mejor**.

| Consulta | Qué lee | λORM | Diesel | SeaORM | λORM / Diesel | λORM / SeaORM |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Lecturas** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 pedidos por su clave, una llamada cada uno | 39,0 | 9,5 | 13,1 | 4,1× | 3,0× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 líneas con sus 16 columnas | 3,4 | 1,6 | 2,1 | 2,1× | 1,6× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 líneas con sus 16 columnas | 17,8 | 14,3 | 18,8 | 1,2× | 0,9× |
| **Consultas pesadas** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 líneas con sus 16 columnas | 171 | 159 | 194 | 1,1× | 0,9× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 líneas con 3 columnas | 31,0 | 39,9 | 47,3 | 0,8× | 0,7× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 de líneas con sus 16 columnas, por lotes | 1 263 | 969 | 1 251 | 1,3× | 1,0× |
| **Agrupaciones** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 de TPC-H: 10 totales de 5 900 000 líneas, en 4 grupos | 1 271 | 1 268 | 1 392 | 1,0× | 0,9× |
| [`group.join`](#queries-group-join) | las ventas de un año por nación del proveedor: 5 tablas, 5 grupos | 2 258 | 2 216 | 2 277 | 1,0× | 1,0× |
| [`group.many`](#queries-group-many) | los totales de los clientes con 10 pedidos o más: unos 77 000 grupos | 433 | 432 | 436 | 1,0× | 1,0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 líneas con columnas de 6 tablas, en filas planas | 88,1 | 73,3 | 80,2 | 1,2× | 1,1× |
| [`join.filter`](#queries-join-filter) | las líneas de un mes, un segmento y una marca: los filtros son de otras tablas | 70,3 | 67,1 | 66,5 | 1,0× | 1,1× |
| [`join.top`](#queries-join-top) | Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso | 203 | 204 | 198 | 1,0× | 1,0× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 pedidos con su cliente | 77,7 | 26,6 | 43,9 | 2,9× | 1,8× |
| [`include.many`](#queries-include-many) | 10 000 pedidos con sus 40 000 líneas | 108 | 79,3 | 219 | 1,4× | 0,5× |
| [`include.lazy`](#queries-include-lazy) | 500 pedidos, y las líneas de cada uno al usarlas (LAZY) | 7,3 | 15,4 | 20,5 | 0,5× | 0,4× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | lo mismo, con las líneas de todos los pedidos pedidas juntas | 7,1 | 3,6 | 5,3 | 2,0× | 1,3× |
| **Includes de muchos niveles** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno | 131 | 122 | 84,1 | 1,1× | 1,6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000 objetos | 77,7 | 24,8 | 33,0 | 3,1× | 2,4× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 clientes, el mismo árbol: 130 000 objetos | 287 | 221 | 389 | 1,3× | 0,7× |
| [`deep.five`](#queries-deep-five) | 20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles | 161 | 190 | 118 | 0,8× | 1,4× |

### Muchas llamadas a la vez {#concurrency}

Llamadas por segundo de una [mezcla de 5 consultas chicas](#queries-mix): **más es mejor**.

| Llamadas a la vez | λORM | Diesel | SeaORM |
| ---: | ---: | ---: | ---: |
| 1 | 1 834 | 2 347 | 2 670 |
| 8 | 9 990 | 5 382 | 8 460 |
| 32 | 11 646 | 5 256 | 8 333 |
| 128 | 11 330 | 5 270 | 8 122 |

### Viajes, CPU y memoria {#memory}

De una ejecución. Los viajes son los pedidos al gateway, o las sentencias que el ORM manda a la base. La CPU, en ms,
suma la del programa, la del gateway y la de la base. MB es la memoria máxima del programa. **En todo, menos es
mejor.**

| Consulta | λORM: viajes | Diesel: viajes | SeaORM: viajes | λORM: CPU | Diesel: CPU | SeaORM: CPU | λORM: MB | Diesel: MB | SeaORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 47,9 | 10,6 | 20,7 | 19 | 19 | 18 |
| `read.rows.1k` | 1 | 1 | 1 | 3,6 | 1,9 | 2,5 | 19 | 19 | 20 |
| `read.rows.10k` | 1 | 1 | 1 | 33,0 | 17,5 | 22,6 | 31 | 29 | 36 |
| `read.rows.100k` | 1 | 1 | 1 | 379 | 188 | 229 | 144 | 122 | 104 |
| `read.columns.100k` | 1 | 1 | 1 | 79,0 | 49,4 | 69,4 | 28 | 29 | 57 |
| `read.stream.1m` | 1 | 1 | 1 | 3 725 | 1 876 | 2 042 | 22 | 18 | 18 |
| `group.pricing` | 1 | 1 | 1 | 3 849 | 3 876 | 4 048 | 18 | 19 | 18 |
| `group.join` | 1 | 1 | 1 | 2 359 | 2 298 | 2 317 | 19 | 19 | 19 |
| `group.many` | 1 | 1 | 1 | 1 060 | 1 015 | 1 057 | 27 | 27 | 34 |
| `join.detail` | 1 | 1 | 1 | 267 | 213 | 220 | 35 | 33 | 30 |
| `join.filter` | 1 | 1 | 1 | 217 | 186 | 188 | 19 | 19 | 19 |
| `join.top` | 1 | 1 | 1 | 556 | 564 | 556 | 19 | 19 | 19 |
| `include.one` | 1 | 1 | 1 | 58,6 | 59,3 | 51,5 | 44 | 34 | 31 |
| `include.many` | 1 | 2 | 2 | 195 | 127 | 511 | 62 | 62 | 65 |
| `include.lazy` | 1 | 504 | 504 | 9,3 | 17,3 | 27,7 | 21 | 20 | 21 |
| `include.lazy.batch` | 1 | 2 | 2 | 9,2 | 4,2 | 6,5 | 21 | 21 | 23 |
| `deep.chain` | 1 | 1 | 9 | 151 | 222 | 96,7 | 77 | 77 | 99 |
| `deep.tree.100` | 1 | 3 | 7 | 54,1 | 29,2 | 39,5 | 32 | 28 | 38 |
| `deep.tree.1k` | 1 | 3 | 7 | 519 | 326 | 699 | 146 | 105 | 224 |
| `deep.five` | 1 | 2 | 7 | 194 | 312 | 137 | 70 | 65 | 82 |

## Sin el gateway: λORM como librería {#library}

Un programa Rust también puede usar λORM dentro de su propio proceso, con el crate
[lambdaorm](https://crates.io/crates/lambdaorm): directo a la base de datos, como Diesel, sin el gateway ni sus
usuarios, roles y transportes. Ahí `execute_as` lee las filas y sus includes directo en los structs del programa:

```rust
let data = Value::from_json(r#"{ "last": 40000 }"#)?;    // h3lp::Value
let orders: Vec<Order> = orm
    .execute_as("Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)", data, &options)
    .await?;
```

`execute_as` todavía no está publicado: viene después de la versión 0.3.8 del crate. En milisegundos, la mediana de 5
procesos con 2 CPU, sobre PostgreSQL: **menos es mejor**. `execute` es el de la 0.3.8, que da un `Value` por fila.

| Consulta | Qué lee | `execute` | `execute_as` | Diesel | `execute_as` / Diesel |
| --- | --- | ---: | ---: | ---: | ---: |
| `read.find` | 500 pedidos por su clave, una llamada cada uno | 13,4 | 14,1 | 11,0 | 1,3× |
| `read.rows.1k` | 1 000 líneas con sus 16 columnas | 2,8 | 1,9 | 2,0 | 0,9× |
| `read.rows.10k` | 10 000 líneas con sus 16 columnas | 16,8 | 11,0 | 18,0 | 0,6× |
| `read.rows.100k` | 100 000 líneas con sus 16 columnas | 148 | 92,7 | 158 | 0,6× |
| `read.columns.100k` | 100 000 líneas con 3 columnas | 42,8 | 30,4 | 46,6 | 0,7× |
| `read.stream.1m` | 1 000 000 de líneas con sus 16 columnas, por lotes | 1 445 | 984 | 1 002 | 1,0× |
| `include.one` | 10 000 pedidos con su cliente | 36,4 | 21,3 | 30,3 | 0,7× |
| `include.many` | 10 000 pedidos con sus 40 000 líneas | 95,1 | 52,2 | 81,9 | 0,6× |
| `include.lazy` | 500 pedidos, y las líneas de cada uno al usarlas (LAZY) | 6,8 | 4,3 | 16,7 | 0,3× |
| `include.lazy.batch` | lo mismo, con las líneas de todos los pedidos pedidas juntas | 6,5 | 4,2 | 4,5 | 0,9× |
| `deep.chain` | 10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno | 88,5 | 55,9 | 122 | 0,5× |
| `deep.tree.100` | 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000 objetos | 37,3 | 22,9 | 27,5 | 0,8× |
| `deep.tree.1k` | 1 000 clientes, el mismo árbol: 130 000 objetos | 311 | 122 | 213 | 0,6× |
| `deep.five` | 20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles | 128 | 65,1 | 177 | 0,4× |

- **Leer una fila por su clave** es lo único en lo que Diesel es claramente más rápido.
- **La ganancia es de PostgreSQL**: en los demás motores `execute_as` funciona, pero pasa por un `Value` por fila,
  como `execute`.
- **Diesel gasta menos CPU y memoria en casi todo**: λORM responde antes porque reparte el trabajo entre los hilos.

### `execute` {#library-execute}

Con `execute`, en la misma prueba que las otras tablas, pero en otra corrida: λORM y Diesel dentro del mismo programa,
con el mismo pool de 10 conexiones. En milisegundos, **menos es mejor**.

| Consulta | Qué lee | λORM | Diesel | λORM / Diesel |
| --- | --- | ---: | ---: | ---: |
| `read.find` | 500 pedidos por su clave, una llamada cada uno | 11,0 | 9,6 | 1,1× |
| `read.rows.1k` | 1 000 líneas con sus 16 columnas | 2,2 | 1,5 | 1,5× |
| `read.rows.10k` | 10 000 líneas con sus 16 columnas | 14,1 | 13,7 | 1,0× |
| `read.rows.100k` | 100 000 líneas con sus 16 columnas | 148 | 152 | 1,0× |
| `read.columns.100k` | 100 000 líneas con 3 columnas | 36,2 | 42,5 | 0,9× |
| `read.stream.1m` | 1 000 000 de líneas con sus 16 columnas, por lotes | 1 510 | 946 | 1,6× |
| `group.pricing` | Q1 de TPC-H: 10 totales de 5 900 000 líneas, en 4 grupos | 1 265 | 1 288 | 1,0× |
| `group.join` | las ventas de un año por nación del proveedor: 5 tablas, 5 grupos | 2 306 | 2 275 | 1,0× |
| `group.many` | los totales de los clientes con 10 pedidos o más: unos 77 000 grupos | 437 | 445 | 1,0× |
| `join.detail` | 20 000 líneas con columnas de 6 tablas, en filas planas | 79,0 | 80,8 | 1,0× |
| `join.filter` | las líneas de un mes, un segmento y una marca: los filtros son de otras tablas | 66,2 | 65,1 | 1,0× |
| `join.top` | Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso | 205 | 204 | 1,0× |
| `include.one` | 10 000 pedidos con su cliente | 31,5 | 24,8 | 1,3× |
| `include.many` | 10 000 pedidos con sus 40 000 líneas | 89,9 | 78,2 | 1,1× |
| `include.lazy` | 500 pedidos, y las líneas de cada uno al usarlas (LAZY) | 5,7 | 13,3 | 0,4× |
| `include.lazy.batch` | lo mismo, con las líneas de todos los pedidos pedidas juntas | 7,0 | 5,3 | 1,3× |
| `deep.chain` | 10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno | 86,8 | 126 | 0,7× |
| `deep.tree.100` | 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000 objetos | 31,7 | 22,8 | 1,4× |
| `deep.tree.1k` | 1 000 clientes, el mismo árbol: 130 000 objetos | 304 | 225 | 1,4× |
| `deep.five` | 20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles | 127 | 184 | 0,7× |

Llamadas por segundo de una [mezcla de 5 consultas chicas](#queries-mix): **más es mejor**.

| Llamadas a la vez | λORM | Diesel |
| ---: | ---: | ---: |
| 1 | 3 219 | 2 340 |
| 8 | 7 726 | 5 440 |
| 32 | 7 662 | 5 289 |
| 128 | 7 535 | 5 215 |

- **Con `execute`, λORM tarda más o menos lo mismo que Diesel**, salvo en las lecturas de pocas filas (hasta 1,5
  veces), en el millón por lotes (1,6 veces) y en los árboles de listas (1,4 veces).
- **Las cadenas de relaciones a uno son más rápidas con λORM** (0,7 veces en `deep.chain` y `deep.five`): lee cada
  cliente, nación o parte una vez, y un `JOIN` los trae de nuevo en cada fila.
- **Desde 8 llamadas a la vez, λORM responde un 40 % más** que Diesel.
- **Lo que cuesta el gateway** está en las llamadas chicas: `read.find` tarda 39,0 ms a través de él, y 11,0 sin él.

## Cómo lee cada uno {#how}

- **Diesel** lee las relaciones a uno con un `JOIN`, y las de muchos con `belonging_to` y `grouped_by`, como en su
  guía. Es síncrono: cada consulta corre en `block_in_place`. No tiene relaciones lazy.
- **SeaORM** lee `include.one` con un `JOIN` (`find_also_related`), y las relaciones más profundas con sus loaders
  (`load_one` y `load_many`). El programa une los niveles.
- **Los pools no comprueban la conexión** antes de cada consulta (`test_on_check_out` y `test_before_acquire`,
  activados por defecto): sería un viaje más.
- **Los decimales** son `rust_decimal` en Diesel y SeaORM, y `f64` en el cliente de λORM.

## Las condiciones {#conditions}

- **Versiones**: lambdaorm 0.3.8, Diesel 2.4.1, SeaORM 2.0.4 (Rust 1.99); gateway 9.49.0 con cambios todavía sin
  publicar; PostgreSQL 17.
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

```rust
let orders: Vec<Order> = client.execute_as("Orders.filter(p => p.orderKey <= last)", &json!({ "last": 40000 }), None).await?;
```

Las de los ORM son las del
[programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust/app), sin lo que hace con
las filas. Los nombres (`last`, `from`…) son los datos de la consulta.

### read.find {#queries-read-find}

500 pedidos por su clave, una llamada cada uno.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

Diesel:

```rust
orders::table.find(key).select(Order::as_select()).first(db)?;
```

SeaORM:

```rust
order::Entity::find_by_id(key).one(db).await?;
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

Diesel:

```rust
lineitem::table.select(LineItem::as_select()).order((lineitem::order_key, lineitem::line_number)).limit(1000).load(db)?;
```

SeaORM:

```rust
line_item::Entity::find().order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(1000).all(db).await?;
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

Diesel:

```rust
let rows: Vec<(i32, i32, Decimal)> = lineitem::table
    .select((lineitem::order_key, lineitem::line_number, lineitem::extended_price))
    .order((lineitem::order_key, lineitem::line_number)).limit(100000).load(db)?;
```

SeaORM:

```rust
let rows: Vec<(i32, i32, Decimal)> = line_item::Entity::find()
    .order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(100000)
    .select_only().columns([L::OrderKey, L::LineNumber, L::ExtendedPrice])
    .into_tuple().all(db).await?;
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 de líneas con sus 16 columnas, por lotes.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

Diesel:

```rust
let query = lineitem::table.select(LineItem::as_select()).order((lineitem::order_key, lineitem::line_number)).limit(1000000);
for line in query.load_iter::<LineItem, PgRowByRowLoadingMode>(db)? { /* … */ }
```

SeaORM:

```rust
let mut rows = line_item::Entity::find().order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(1000000).stream(db).await?;
while let Some(line) = rows.try_next().await? { /* … */ }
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

Diesel:

```rust
lineitem::table
    .filter(lineitem::ship_date.le(until))
    .group_by((lineitem::return_flag, lineitem::line_status))
    .select((
        (lineitem::return_flag, lineitem::line_status),
        (
            sum(lineitem::quantity),
            sum(lineitem::extended_price),
            sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)")),
            sum(sql::<Numeric>("l_extendedprice * (1 - l_discount) * (1 + l_tax)")),
            avg(lineitem::quantity),
            avg(lineitem::extended_price),
            avg(lineitem::discount),
            count_star(),
        ),
    ))
    .order((lineitem::return_flag, lineitem::line_status))
    .load(db)?;
```

SeaORM:

```rust
let net = || Expr::col(L::ExtendedPrice).mul(Expr::val(1).sub(Expr::col(L::Discount)));
line_item::Entity::find()
    .select_only()
    .columns([L::ReturnFlag, L::LineStatus])
    .column_as(L::Quantity.sum(), "sum_qty")
    .column_as(L::ExtendedPrice.sum(), "sum_base")
    .column_as(Func::sum(net()), "sum_disc")
    .column_as(Func::sum(net().mul(Expr::val(1).add(Expr::col(L::Tax)))), "sum_charge")
    .column_as(L::Quantity.avg(), "avg_qty")
    .column_as(L::ExtendedPrice.avg(), "avg_price")
    .column_as(L::Discount.avg(), "avg_disc")
    .column_as(Func::count(Expr::val(1)), "orders")
    .filter(L::ShipDate.lte(until))
    .group_by(L::ReturnFlag).group_by(L::LineStatus)
    .order_by_asc(L::ReturnFlag).order_by_asc(L::LineStatus)
    .into_tuple().all(db).await?;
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

Diesel:

```rust
lineitem::table
    .inner_join(orders::table)
    .inner_join(supplier::table.inner_join(nation::table.inner_join(region::table)))
    .filter(orders::order_date.ge(from).and(orders::order_date.lt(until)))
    .filter(region::name.eq(region))
    .group_by(nation::name)
    .select((nation::name, count_star(), sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)"))))
    .order(nation::name)
    .load(db)?;
```

SeaORM:

```rust
// to::<A, B>() is the relation between two entities: <A as Related<B>>::to()
line_item::Entity::find()
    .select_only()
    .column(nation::Column::Name)
    .column_as(Func::count(Expr::val(1)), "lines")
    .column_as(Func::sum(net()), "total")
    .inner_join(order::Entity)
    .inner_join(supplier::Entity)
    .join(JoinType::InnerJoin, to::<supplier::Entity, nation::Entity>())
    .join(JoinType::InnerJoin, to::<nation::Entity, region::Entity>())
    .filter(O::OrderDate.gte(from).and(O::OrderDate.lt(until)))
    .filter(region::Column::Name.eq(region))
    .group_by(nation::Column::Name).order_by_asc(nation::Column::Name)
    .into_tuple().all(db).await?;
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

Diesel:

```rust
orders::table
    .group_by(orders::cust_key)
    .having(count_star().ge(least))
    .select((orders::cust_key, count_star(), sum(orders::total_price)))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find()
    .select_only().column(O::CustKey).column_as(Func::count(Expr::val(1)), "orders").column_as(O::TotalPrice.sum(), "total")
    .group_by(O::CustKey).having(Func::count(Expr::val(1)).gte(least))
    .into_tuple().all(db).await?;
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

Diesel:

```rust
lineitem::table
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table)))
    .inner_join(part::table)
    .inner_join(supplier::table)
    .filter(lineitem::order_key.le(last))
    .select((lineitem::order_key, lineitem::line_number, orders::order_date, customer::name, nation::name, part::name, supplier::name,
        lineitem::extended_price))
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only()
    .columns([L::OrderKey, L::LineNumber]).column(O::OrderDate)
    .column_as(C::Name, "customer").column_as(nation::Column::Name, "nation")
    .column_as(part::Column::Name, "part").column_as(supplier::Column::Name, "supplier")
    .column(L::ExtendedPrice)
    .inner_join(order::Entity)
    .join(JoinType::InnerJoin, to::<order::Entity, customer::Entity>())
    .join(JoinType::InnerJoin, to::<customer::Entity, nation::Entity>())
    .inner_join(part::Entity)
    .inner_join(supplier::Entity)
    .filter(L::OrderKey.lte(last))
    .into_tuple().all(db).await?;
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

Diesel:

```rust
// the same as in join.detail, with
    .filter(orders::order_date.ge(from).and(orders::order_date.lt(until)))
    .filter(customer::mkt_segment.eq(segment).and(part::brand.eq(brand)))
```

SeaORM:

```rust
// the same as in join.detail, with
    .filter(O::OrderDate.gte(from).and(O::OrderDate.lt(until)))
    .filter(C::MktSegment.eq(segment).and(part::Column::Brand.eq(brand)))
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

Diesel:

```rust
let revenue = || sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)"));
lineitem::table
    .inner_join(orders::table.inner_join(customer::table))
    .filter(customer::mkt_segment.eq(segment))
    .filter(orders::order_date.lt(day).and(lineitem::ship_date.gt(day)))
    .group_by((lineitem::order_key, orders::order_date, orders::ship_priority))
    .select((lineitem::order_key, orders::order_date, orders::ship_priority, revenue()))
    .order((revenue().desc(), orders::order_date))
    .limit(10)
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only()
    .column(L::OrderKey).columns([O::OrderDate, O::ShipPriority]).column_as(Func::sum(net()), "revenue")
    .inner_join(order::Entity)
    .join(JoinType::InnerJoin, to::<order::Entity, customer::Entity>())
    .filter(C::MktSegment.eq(segment).and(O::OrderDate.lt(day)).and(L::ShipDate.gt(day)))
    .group_by(L::OrderKey).group_by(O::OrderDate).group_by(O::ShipPriority)
    .order_by(Expr::col(Alias::new("revenue")), Sort::Desc).order_by_asc(O::OrderDate)
    .limit(10)
    .into_tuple().all(db).await?;
```

### include.one {#queries-include-one}

10 000 pedidos con su cliente.

Datos: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

Diesel:

```rust
let rows: Vec<(Order, Customer)> = orders::table
    .inner_join(customer::table)
    .filter(orders::order_key.le(last))
    .select((Order::as_select(), Customer::as_select()))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find().filter(O::OrderKey.lte(last)).find_also_related(customer::Entity).all(db).await?;
```

### include.many {#queries-include-many}

10 000 pedidos con sus 40 000 líneas.

Datos: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
let orders = orders::table.filter(orders::order_key.le(last)).select(Order::as_select()).load(db)?;
let lines = LineItem::belonging_to(&orders).select(LineItem::as_select()).load(db)?.grouped_by(&orders);
let rows: Vec<(Order, Vec<LineItem>)> = orders.into_iter().zip(lines).collect();
```

SeaORM:

```rust
let orders = order::Entity::find().filter(O::OrderKey.lte(last)).all(db).await?;
let lines = orders.load_many(line_item::Entity, db).await?;
```

### include.lazy {#queries-include-lazy}

500 pedidos, y las líneas de cada uno al usarlas (LAZY).

Datos: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
// it has no lazy relations: the program asks for the lines of each order
let orders = orders::table.filter(orders::order_key.le(last)).select(Order::as_select()).load(db)?;
for order in &orders {
    let lines = LineItem::belonging_to(order).select(LineItem::as_select()).load(db)?;
}
```

SeaORM:

```rust
// it has no lazy relations: the program asks for the lines of each order
let orders = order::Entity::find().filter(O::OrderKey.lte(last)).all(db).await?;
for order in &orders {
    let lines = line_item::Entity::find().filter(L::OrderKey.eq(order.order_key)).all(db).await?;
}
```

### include.lazy.batch {#queries-include-lazy-batch}

Lo mismo, con las líneas de todos los pedidos pedidas juntas.

Datos: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
// the same as in include.many
let lines = LineItem::belonging_to(&orders).select(LineItem::as_select()).load(db)?.grouped_by(&orders);
```

SeaORM:

```rust
// the same as in include.many
let lines = orders.load_many(line_item::Entity, db).await?;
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

Diesel:

```rust
// the nation and the region are there twice: the ones of the supplier are aliases
diesel::alias!(nation as from_nation: FromNation, region as from_region: FromRegion);

lineitem::table
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table.inner_join(region::table))))
    .inner_join(part::table)
    .inner_join(supplier::table)
    .inner_join(from_nation.on(from_nation.field(nation::nation_key).eq(supplier::nation_key)))
    .inner_join(from_region.on(from_region.field(region::region_key).eq(from_nation.field(nation::region_key))))
    .filter(lineitem::order_key.le(last))
    .select((
        (lineitem::all_columns, orders::all_columns, customer::all_columns, nation::all_columns, region::all_columns),
        (part::all_columns, supplier::all_columns, from_nation.fields(nation::all_columns), from_region.fields(region::all_columns)),
    ))
    .load(db)?;
```

SeaORM:

```rust
// a statement for each relation. all() takes the rows out of their Option, and the program puts the levels together
let lines = line_item::Entity::find().filter(L::OrderKey.lte(last)).all(db).await?;
let orders = all(lines.load_one(order::Entity, db).await?)?;
let customers = all(orders.load_one(customer::Entity, db).await?)?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = all(nations.load_one(region::Entity, db).await?)?;
let parts = all(lines.load_one(part::Entity, db).await?)?;
let suppliers = all(lines.load_one(supplier::Entity, db).await?)?;
let supplier_nations = all(suppliers.load_one(nation::Entity, db).await?)?;
let supplier_regions = all(supplier_nations.load_one(region::Entity, db).await?)?;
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

Diesel:

```rust
let found: Vec<(Customer, (Nation, Region))> = customer::table
    .inner_join(nation::table.inner_join(region::table))
    .filter(customer::cust_key.le(last))
    .select((Customer::as_select(), (Nation::as_select(), Region::as_select())))
    .load(db)?;
let (customers, nations): (Vec<_>, Vec<_>) = found.into_iter().unzip();
let orders = Order::belonging_to(&customers).select(Order::as_select()).load(db)?;
let lines = LineItem::belonging_to(&orders)
    .inner_join(part::table)
    .inner_join(supplier::table)
    .select((LineItem::as_select(), (Part::as_select(), Supplier::as_select())))
    .load::<(LineItem, (Part, Supplier))>(db)?
    .grouped_by(&orders);
let orders = orders.into_iter().zip(lines).collect::<Vec<_>>().grouped_by(&customers);
let rows: Vec<_> = customers.into_iter().zip(nations).zip(orders).collect();
```

SeaORM:

```rust
// the loaders work on a flat list, and the program gives the rows back to their parents
let customers = customer::Entity::find().filter(C::CustKey.lte(last)).all(db).await?;
let orders: Vec<_> = customers.load_many(order::Entity, db).await?.into_iter().flatten().collect();
let lines: Vec<_> = orders.load_many(line_item::Entity, db).await?.into_iter().flatten().collect();
let parts = lines.load_one(part::Entity, db).await?;
let suppliers = lines.load_one(supplier::Entity, db).await?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = nations.load_one(region::Entity, db).await?;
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

Diesel:

```rust
let suppliers = supplier::table.filter(supplier::supp_key.le(last)).select(Supplier::as_select()).load(db)?;
let lines = LineItem::belonging_to(&suppliers)
    .inner_join(part::table)
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table.inner_join(region::table))))
    .select((
        LineItem::as_select(),
        (Part::as_select(), Order::as_select(), Customer::as_select(), Nation::as_select(), Region::as_select()),
    ))
    .load::<(LineItem, (Part, Order, Customer, Nation, Region))>(db)?
    .grouped_by(&suppliers);
```

SeaORM:

```rust
let suppliers = supplier::Entity::find().filter(supplier::Column::SuppKey.lte(last)).all(db).await?;
let lines: Vec<_> = suppliers.load_many(line_item::Entity, db).await?.into_iter().flatten().collect();
let parts = lines.load_one(part::Entity, db).await?;
let orders = all(lines.load_one(order::Entity, db).await?)?;
let customers = all(orders.load_one(customer::Entity, db).await?)?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = nations.load_one(region::Entity, db).await?;
```

### Las consultas de la concurrencia {#queries-mix}

Cada hilo o tarea del programa ejecuta estas cinco, una después de la otra, con otra clave cada vez.

#### Pedido con su cliente y sus líneas

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

Diesel:

```rust
let (order, customer) = orders::table
    .inner_join(customer::table)
    .filter(orders::order_key.eq(key))
    .select((Order::as_select(), Customer::as_select()))
    .first(db)?;
let lines = LineItem::belonging_to(&order).select(LineItem::as_select()).load(db)?;
```

SeaORM:

```rust
let order = order::Entity::find_by_id(key).find_also_related(customer::Entity).one(db).await?;
let lines = line_item::Entity::find().filter(L::OrderKey.eq(key)).all(db).await?;
```

#### Últimos 20 pedidos de un cliente

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

Diesel:

```rust
orders::table
    .filter(orders::cust_key.eq(key))
    .order((orders::order_date.desc(), orders::order_key))
    .limit(20)
    .select(Order::as_select())
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find().filter(O::CustKey.eq(key)).order_by_desc(O::OrderDate).order_by_asc(O::OrderKey).limit(20).all(db).await?;
```

#### Totales de un cliente por estado

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

Diesel:

```rust
orders::table
    .filter(orders::cust_key.eq(key))
    .group_by(orders::order_status)
    .select((orders::order_status, count_star(), sum(orders::total_price)))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find()
    .select_only().column(O::OrderStatus).column_as(Func::count(Expr::val(1)), "orders").column_as(O::TotalPrice.sum(), "total")
    .filter(O::CustKey.eq(key)).group_by(O::OrderStatus)
    .into_tuple().all(db).await?;
```

#### Líneas de un pedido con el nombre de su parte

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

Diesel:

```rust
lineitem::table
    .inner_join(part::table)
    .filter(lineitem::order_key.eq(key))
    .select((lineitem::line_number, part::name, lineitem::quantity, lineitem::extended_price))
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only().column(L::LineNumber).column(part::Column::Name).columns([L::Quantity, L::ExtendedPrice])
    .inner_join(part::Entity)
    .filter(L::OrderKey.eq(key))
    .into_tuple().all(db).await?;
```

#### El árbol entero de un cliente, 4 niveles

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

Diesel:

```rust
// the same as in deep.tree, with
    .filter(customer::cust_key.eq(key))
```

SeaORM:

```rust
// the same as in deep.tree, with
    .filter(C::CustKey.eq(key))
```

## Ejecutarlo {#run}

La prueba está en [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust),
y necesita Docker y Linux:

```sh
cd test/comparison/rust
./start --wait                 # todo, de 12 a 19 minutos
./start --only deep --wait     # solo algunas consultas
```
