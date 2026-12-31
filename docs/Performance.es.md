# Rendimiento {#performance}

λORM y el Data Gateway están escritos en **Rust**: un binario, en todos los núcleos, sin recolector de basura. Están
hechos para costar poco por encima del driver de cada base de datos: una consulta se compila una vez, la base de datos
hace todo el trabajo que puede, las relaciones se leen con una consulta por nivel, nunca una por fila, y una lectura
grande va en streaming con la memoria de un lote. Esta página explica qué lo hace rápido, muestra lo que se midió y
cómo medirlo uno mismo, y cómo ajustarlo.

## Qué lo hace rápido {#what-makes-it-fast}

### Una consulta se compila una vez {#compiled-once}

Una consulta se parsea, se valida contra el dominio y se convierte en las sentencias de cada fuente una vez. La
consulta compilada se guarda en una caché con la clave de su texto, su stage, su view y la versión de las funciones,
así la siguiente ejecución solo enlaza sus valores. La caché guarda como mucho 1 000 consultas compiladas: un cliente
que escribe sus valores como literales no puede hacerla crecer sin fin.

- Los valores siempre viajan como **parámetros**, nunca dentro de la sentencia: `Customers.filter(p => p.id == id)` es
  una consulta compilada para cada `id` y cada quien que llama. El [contexto](schema/Context.md) de quien ejecuta la
  consulta también es un parámetro, así un filtro de filas por tenant no multiplica las compilaciones.
- En PostgreSQL cada sentencia se prepara una vez por conexión y después solo se mandan sus valores: la base no la
  vuelve a parsear ni a planificar. `preparedStatements: false` en la conexión lo apaga.

Escribe los valores como variables (`p.id == id` con `{ "id": 10 }`), no como literales (`p.id == 10`), para que cada
ejecución acierte en la caché.

### La base de datos hace el trabajo {#the-database-does-the-work}

Los filtros, joins, agrupaciones, agregados, ordenamientos y páginas van en el SQL de cada motor, o en el pipeline de
agregación de MongoDB: λORM no trae filas para filtrarlas u ordenarlas en memoria. Solo una consulta que ordena o
agrupa por campos de [otra fuente](queries/CrossSource.md) se resuelve en parte en memoria, y entonces trae como mucho
`infrastructure.crossSource.maxRows` filas (10 000 por defecto). [`plan`](queries/Metadata.md) muestra la sentencia de
cada fuente, sin ejecutar la consulta.

### Una consulta por relación, nunca una por fila {#one-query-per-relation}

Un [include](queries/Include.md) lee las claves del nivel de arriba en una sentencia (un `IN`, o `= ANY($1)` en
PostgreSQL): una página de 10 000 pedidos con su cliente y sus líneas son tres sentencias, no 20 001 (el problema
"N+1"). Muchas claves se parten en trozos (como mucho 999 en Oracle, 7 000 en los demás). Las filas de cada nivel se
ponen bajo sus padres con un índice por las claves del padre, en tiempo lineal.

Cada nivel quita los campos que usó para unir mientras sus filas tienen todavía un solo dueño: una parte o un
proveedor compartido por miles de líneas nunca se copia para quitarle un campo.

Un include de uno (la parte de una línea, el cliente de una orden) lee cada clave una vez por consulta: los hijos que ya
leyó quedan en memoria durante esa lectura, así que una parte compartida por miles de líneas entre trozos, lotes de un
stream o niveles se lee y se decodifica una vez. La caché vive lo que la lectura y guarda como mucho `includeCacheSize`
hijos (200 000 por defecto, `0` la apaga); cuando se llena deja de guardar y la lectura sigue como sin ella. En el lab
TPC-H, una página de 50 000 clientes con su nación y sus órdenes, cada una con sus líneas y su parte, pasó de 14,9 s a
9,2 s con la misma respuesta byte a byte.

### Las lecturas de un nivel en paralelo {#parallel-reads}

Fuera de una transacción, los trozos de ids de un nivel corren en la conexión de la consulta y en hasta dos más que el
pool tenga libres en ese momento, a partir de 1 000 filas padre (PostgreSQL). λORM nunca espera una conexión para
hacerlo, y siempre deja una libre, así un pool lleno no se bloquea. En PostgreSQL, una lectura de 2 000 filas o más se
decodifica en otro hilo, así las lecturas de un nivel usan otros núcleos. En una transacción, todo corre en su
conexión.

### Pools de conexiones {#pools}

Una fuente tiene un pool de conexiones: sin handshake TCP, login ni inicio de sesión por consulta. Una transacción
mantiene su conexión hasta el commit o el rollback.

| Motor | Pool | Tamaño por defecto |
| --- | --- | --- |
| PostgreSQL | un pool por fuente; `connectionTimeoutMillis` (10 s) para conectar | `max: 10` |
| MySQL, MariaDB | un pool por fuente | `connectionLimit: 10` |
| SQL Server | un pool por fuente | `max: 10` |
| Oracle | un pool de sesiones por fuente | 10 |
| MongoDB | un cliente por fuente, con el pool del driver | el del driver |
| SQLite | un archivo del workspace | — |

Ver [Conexiones y pools](schema/Engines.md#connections-and-pools) para las opciones de cada motor.

### Escrituras masivas {#bulk-writes}

[`bulkInsert`](queries/BulkInsert.md) compila los valores por defecto, las restricciones y las comprobaciones de la
view una vez y los evalúa en cada fila, y manda las filas en pocas sentencias, siempre como parámetros:

| Motor | Cómo viajan las filas |
| --- | --- |
| PostgreSQL | `COPY … FROM STDIN BINARY` cuando no hay que devolver un id generado; si no, `INSERT … SELECT * FROM unnest($1::type[], …)`: un parámetro por columna, el array de sus valores |
| SQL Server | `INSERT … SELECT … FROM OPENJSON(@rows)`: las filas como un solo parámetro JSON; con una identidad, cada fila recibe su id |
| MySQL, MariaDB, Oracle, SQLite | un `VALUES` de muchas filas por trozo |
| MongoDB | `insertMany` |

Con una columna de punto, de vector o de array, PostgreSQL y SQL Server usan `VALUES` como los demás motores.

### Memoria acotada por diseño {#memory-bounded-by-design}

- **`maxRows`.** Una lectura sin página pide a la base como mucho `maxRows + 1` filas, y más de `maxRows` es un error,
  lanzado antes de armar las filas y nunca un corte silencioso. El gateway toma el `maxRows` del rol de quien llama
  ([Seguridad](data-gateway/Security.md#roles)), así ningún cliente puede pedir una tabla entera por error.
- **Streaming.** Una lectura en streaming (NDJSON por REST, `query.stream` por WebSocket, los streams de los clientes)
  da sus filas en lotes (1 000 por defecto, `batchSize` hasta 10 000). En PostgreSQL lee con un cursor de la base: la
  memoria es la de un lote, y el primer lote llega antes de leer el resto; los includes de cada lote corren en la
  conexión del cursor. En los demás motores la lectura se trae entera antes del primer lote.
- **De las filas a la respuesta.** El gateway escribe las filas de una lectura directo de los valores de λORM a los
  bytes del JSON, sin un árbol intermedio; en streaming serializa cada lote en una tarea propia mientras λORM lee el
  siguiente.
- **El allocator.** El gateway usa mimalloc, que libera un resultado grande más rápido que el allocator del sistema.

Ver [Lecturas grandes](queries/Select.md#large-reads).

### Muchos pedidos a la vez {#concurrency}

Cada esquema corre en un proceso, sobre un runtime asíncrono en todos los núcleos: una lectura grande ocupa un hilo
mientras las consultas chicas de otros siguen en otros. Una lectura por su clave es un viaje a la base más el trabajo
del gateway.

## Mediciones {#measurements}

Las cifras vienen de labs que cualquiera puede correr. Se midieron en una máquina (un Intel i7-14700HX, 28 hilos, las
bases en Docker en el mismo host): muestran órdenes de magnitud, no lo que da cada base en producción.

### TPC-H: includes anidados {#tpc-h}

λORM sobre la base TPC-H del [lab TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch) con scale
factor 1 (PostgreSQL, un pool de 10). La mejor de 7 rondas después de calentar:

| Consulta | Filas | Tiempo |
| --- | --- | --- |
| `Customers.include(p => [p.orders.include(q => q.lineItems.include(r => [r.part.include(s => s.partSupps), r.supplier])), p.nation]).page(1, 1000)` | 1 000 clientes, 274 242 leídas | 408–414 ms |
| `LineItems.include(r => r.part.include(s => s.partSupps)).page(1, 40000)` | 40 000 | 307–320 ms |
| `Orders.include(q => q.lineItems).page(1, 10000)` | 10 000 | 85–91 ms |
| `PartSupps.page(1, 150000)` | 150 000 | 116 ms |
| `LineItems.page(1, 40000)` | 40 000 | 74–75 ms |

La primera consulta con `.page(1, 10000)`, 10 000 clientes con sus pedidos, líneas, partes y proveedores (2,7
millones de filas leídas, 690 MB de NDJSON), tarda **5,3 s** a través del Data Gateway, de punta a punta, en
streaming.

### Los clientes y los ORM de cada lenguaje {#clients-and-orms}

Las mismas consultas sobre el mismo PostgreSQL, con el cliente de λORM de cada lenguaje, a través del Data Gateway, y
con los ORM que un programa usaría en su lugar, directo a la base de datos. La página de cada lenguaje tiene sus
resultados consulta por consulta y cómo se escribe cada una.

| Variante | Qué es | El camino de una consulta |
| --- | --- | --- |
| λORM | el cliente de λORM para el lenguaje: manda la consulta, un texto, y lee la respuesta en los objetos del programa | programa → HTTP → Data Gateway → PostgreSQL |
| JPA de λORM (Java) | el proveedor de JPA de λORM: entidades y JPQL, como con Hibernate, a través del gateway | programa → HTTP → Data Gateway → PostgreSQL |
| λORM como librería (Rust) | el motor de λORM dentro de un programa Rust, como un ORM más: las mismas consultas, sin el gateway | programa → PostgreSQL |
| ORM | el ORM que un programa de ese lenguaje usaría en su lugar | programa → PostgreSQL |

Los datos son los de [TPC-H](https://www.tpc.org/tpch/), el modelo de un mayorista: los clientes hacen pedidos, cada
pedido tiene unas 4 líneas, y cada línea es de una parte y de un proveedor. Los clientes y los proveedores son de una
nación, y la nación de una región.

| Tipo de consulta | Qué es | Qué muestra |
| --- | --- | --- |
| Lecturas | una llamada por fila, o pocas filas | lo que cuesta cada llamada: acá es donde más pesa el paso por el gateway |
| Consultas pesadas | 100 000 filas, y 1 000 000 por lotes | qué tan rápido se decodifican las filas y se arman los objetos |
| Agrupaciones | totales: trabaja la base de datos | que la sentencia es tan buena como la del ORM |
| Joins | filas planas con columnas de varias tablas | reportes y listados: columnas de las entidades relacionadas, sin sus objetos |
| Includes | entidades con una relación | cómo se leen los hijos: en una consulta, en unas pocas, o en una por padre |
| Includes de muchos niveles | entidades con relaciones de 4 y 5 niveles | un documento entero, como lo necesita una pantalla o una API |

Medido el 2026-12-31 con las versiones publicadas del gateway, 9.52.1, y de los clientes: las de cada cliente están
[en su página](clients/index.md).

Cuántas veces el tiempo del ORM tarda λORM: **menos de 1 es que λORM es más rápido**. En la última columna, cuántas
veces sus llamadas por segundo: ahí **más es mejor**.

| Lenguaje | Cuál | Lecturas | Consultas pesadas | Agrupaciones | Joins | Includes | Includes de muchos niveles | Llamadas por segundo, 32 a la vez |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Java](clients/java/Comparison.md) | λORM / Hibernate | 1,0× | 0,4× | 1,0× | 1,0× | 0,4× | 0,6× | 1,3× |
| [Java](clients/java/Comparison.md) | JPA de λORM / Hibernate | 1,2× | 0,6× | 1,0× | 1,1× | 0,7× | 0,8× | 1,3× |
| [Node.js](clients/node/Comparison.md) | λORM / Prisma | 0,8× | 0,4× | 1,0× | 0,9× | 0,3× | 0,6× | 4,5× |
| [Node.js](clients/node/Comparison.md) | λORM / TypeORM | 0,8× | 0,4× | 1,0× | 1,1× | 0,4× | 0,5× | 4,8× |
| [Python](clients/python/Comparison.md) | λORM / SQLAlchemy | 0,9× | 0,8× | 1,0× | 1,1× | 0,5× | 0,7× | 3,2× |
| [C#](clients/csharp/Comparison.md) | λORM / EF Core | 1,6× | 1,2× | 1,0× | 1,1× | 0,4× | 0,4× | 3,5× |
| [Go](clients/go/Comparison.md) | λORM / GORM | 1,1× | 0,5× | 1,0× | 1,0× | 0,5× | 0,6× | 2,0× |
| [Rust](clients/rust/Comparison.md) | λORM / Diesel | 2,2× | 1,0× | 1,0× | 1,1× | 1,1× | 0,9× | 2,3× |
| [Rust](clients/rust/Comparison.md) | λORM / SeaORM | 1,5× | 0,8× | 1,0× | 1,1× | 0,6× | 0,9× | 1,4× |
| [Rust, sin el gateway](clients/rust/Comparison.md#library) | λORM `execute` / Diesel | 1,2× | 1,2× | 1,0× | 1,0× | 0,9× | 1,0× | 1,5× |
| [Rust, sin el gateway](clients/rust/Comparison.md#library) | λORM `execute_as` / Diesel | 0,9× | 0,7× | — | — | 0,6× | 0,5× | — |

Las dos últimas filas son λORM **directo como ORM de Rust**, sin el gateway: `execute`, que da un valor por fila, y
`execute_as`, nuevo, que lee directo en los structs. `execute_as` se midió en 14 de las 20 consultas, sin las
agrupaciones, los joins ni la concurrencia.

- **Los includes son lo mejor de λORM**: un solo pedido trae el árbol entero. Es más rápido que el ORM en todos los
  lenguajes menos en Rust, donde queda casi igual que Diesel, y que SeaORM en los de muchos niveles.
- **Leer una fila en cada llamada es su punto débil** (`read.find`): tarda de 2,6 a 3,6 veces lo que Hibernate, GORM,
  Diesel y SeaORM, y 1,2 y 1,3 veces lo que Prisma y TypeORM. Con EF Core queda casi igual, y le gana a SQLAlchemy. Es
  el precio de HTTP y del gateway. Una consulta que trae todas las filas lo paga una sola vez.
- **Cuando trabaja la base, todos tardan más o menos lo mismo**: las agrupaciones, y la mayoría de los joins.
- **Con 32 llamadas a la vez λORM responde más** que todos los ORM.
- **A través del gateway, en Rust Diesel es más rápido en las lecturas chicas**, y en el resto quedan casi iguales.
  [Sin el gateway](clients/rust/Comparison.md#library), λORM como librería, con `execute_as`, lo iguala o lo supera en
  casi todo.

### Qué dieron las mejoras {#improvements}

Medido en la mañana del 2026-12-29, en otras corridas que los resultados de arriba. Cuántas veces el tiempo de una
corrida anterior del mismo día, sin las últimas mejoras del gateway y de los clientes, tarda cada uno: **menos de 1 es
que ahora es más rápido**. En la última columna, cuántas veces las llamadas por segundo: ahí **más es mejor**. Los ORM
no cambiaron: lo que ganan es de la máquina, que antes estaba más ocupada. **Solo lo que λORM gana por encima de su
ORM es de las mejoras.**

| Lenguaje | Cuál | Lecturas | Consultas pesadas | Includes | Includes de muchos niveles | Llamadas por segundo, 32 a la vez |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Java](clients/java/Comparison.md) | λORM | 0,7× | 0,7× | 1,0× | 1,0× | 1,0× |
| [Java](clients/java/Comparison.md) | Hibernate | 0,9× | 0,9× | 0,9× | 1,0× | 1,0× |
| [Python](clients/python/Comparison.md) | λORM | 0,5× | 0,7× | 0,7× | 0,7× | 1,6× |
| [Python](clients/python/Comparison.md) | SQLAlchemy | 0,6× | 0,8× | 0,7× | 0,6× | 1,1× |
| [C#](clients/csharp/Comparison.md) | λORM | 0,5× | 0,3× | 0,4× | 0,4× | 1,6× |
| [C#](clients/csharp/Comparison.md) | EF Core | 0,9× | 0,8× | 0,7× | 0,8× | 1,2× |
| [Go](clients/go/Comparison.md) | λORM | 0,5× | 0,2× | 0,4× | 0,4× | 2,2× |
| [Go](clients/go/Comparison.md) | GORM | 1,0× | 1,0× | 1,0× | 1,0× | 1,0× |
| [Rust](clients/rust/Comparison.md) | λORM | 0,6× | 0,4× | 0,6× | 0,7× | 1,2× |
| [Rust](clients/rust/Comparison.md) | Diesel | 0,9× | 1,0× | 1,0× | 1,0× | 1,0× |

- **Go y C# son los que más ganan**, y después Rust: las lecturas grandes tardan de 0,2 a 0,4 veces lo de antes, y los
  ORM casi lo mismo.
- **En Python las lecturas de muchas filas no ganan nada claro**: SQLAlchemy mejoró igual. Lo que mejora es
  `read.find`, de 263 ms a 75,7 (SQLAlchemy, de 183 a 145), y las llamadas por segundo.
- **Java ya tenía sus mejoras en la corrida anterior**. De las versiones publicadas a ahora, ver
  [su página](clients/java/Comparison.md#before-and-now).
- **La memoria** para leer 100 000 filas pasa de 1 060 MB a 144 en C#, de 626 a 144 en Rust, y de 182 a 130 en Go.
- **Node.js** no está en la tabla: en esas corridas su cliente todavía no tenía cambios.

### Los clientes lado a lado {#clients-side-by-side}

λORM con el cliente de cada lenguaje, en milisegundos: **menos es mejor**. La base de datos y el gateway hacen el
mismo trabajo para todos: la diferencia está en el cliente y en su lenguaje.

| Consulta | Qué lee | [Java](clients/java/Comparison.md) | [Node.js](clients/node/Comparison.md) | [Python](clients/python/Comparison.md) | [C#](clients/csharp/Comparison.md) | [Go](clients/go/Comparison.md) | [Rust](clients/rust/Comparison.md) | [Rust, sin el gateway](clients/rust/Comparison.md#library) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 pedidos por su clave, una llamada cada uno | 39,2 | 48,4 | 67,8 | 40,1 | 47,5 | 35,4 | 11,2 |
| `read.rows.1k` | 1 000 líneas con sus 16 columnas | 3,4 | 3,1 | 8,5 | 3,4 | 3,8 | 3,6 | 2,1 |
| `read.rows.10k` | 10 000 líneas con sus 16 columnas | 12,6 | 16,1 | 55,3 | 11,3 | 12,8 | 17,6 | 15,1 |
| `read.rows.100k` | 100 000 líneas con sus 16 columnas | 98,3 | 168 | 582 | 107 | 108 | 175 | 143 |
| `read.columns.100k` | 100 000 líneas con 3 columnas | 28,7 | 33,8 | 114 | 40,0 | 38,7 | 30,1 | 49,6 |
| `read.stream.1m` | 1 000 000 de líneas con sus 16 columnas, por lotes | 1 246 | 1 601 | 5 637 | 1 259 | 1 286 | 1 291 | 1 458 |
| `group.pricing` | Q1 de TPC-H: 10 totales de 5 900 000 líneas, en 4 grupos | 1 267 | 1 309 | 1 260 | 1 263 | 1 262 | 1 264 | 1 245 |
| `group.join` | las ventas de un año por nación del proveedor: 5 tablas, 5 grupos | 2 271 | 2 301 | 2 218 | 2 251 | 2 236 | 2 229 | 2 264 |
| `group.many` | los totales de los clientes con 10 pedidos o más: unos 77 000 grupos | 421 | 443 | 499 | 431 | 432 | 424 | 430 |
| `join.detail` | 20 000 líneas con columnas de 6 tablas, en filas planas | 78,9 | 93,3 | 123 | 83,8 | 80,0 | 85,7 | 79,9 |
| `join.filter` | las líneas de un mes, un segmento y una marca: los filtros son de otras tablas | 73,0 | 74,5 | 75,4 | 74,4 | 76,3 | 73,0 | 64,1 |
| `join.top` | Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso | 203 | 204 | 202 | 207 | 203 | 207 | 200 |
| `include.one` | 10 000 pedidos con su cliente | 26,2 | 30,3 | 79,0 | 31,1 | 28,2 | 32,2 | 25,7 |
| `include.many` | 10 000 pedidos con sus 40 000 líneas | 60,4 | 86,5 | 315 | 73,8 | 63,7 | 97,9 | 95,0 |
| `include.lazy` | 500 pedidos, y las líneas de cada uno al usarlas (LAZY) | 5,6 | 6,9 | 17,1 | 5,7 | 6,4 | 7,1 | 5,5 |
| `include.lazy.batch` | lo mismo, con las líneas de todos los pedidos pedidas juntas | 7,2 | 7,9 | 16,8 | 6,2 | 7,6 | 6,8 | 5,9 |
| `deep.chain` | 10 000 líneas con su pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles a uno | 84,5 | 87,5 | 337 | 93,8 | 75,7 | 84,9 | 86,2 |
| `deep.tree.100` | 100 clientes con su nación, región, pedidos, líneas, partes y proveedores: 4 niveles, 13 000 objetos | 30,5 | 36,0 | 72,9 | 33,0 | 30,7 | 34,4 | 33,8 |
| `deep.tree.1k` | 1 000 clientes, el mismo árbol: 130 000 objetos | 214 | 292 | 772 | 266 | 222 | 288 | 310 |
| `deep.five` | 20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles | 88,0 | 124 | 330 | 102 | 92,9 | 114 | 129 |

Llamadas por segundo de una mezcla de 5 consultas chicas, con 32 a la vez desde un programa: **más es mejor**.

| Lenguaje | λORM | ORM |
| --- | ---: | --- |
| [Java](clients/java/Comparison.md) | 11 531 | Hibernate 8 867 |
| [Node.js](clients/node/Comparison.md) | 11 810 | Prisma 2 645 · TypeORM 2 484 |
| [Python](clients/python/Comparison.md) | 2 717 | SQLAlchemy 855 |
| [C#](clients/csharp/Comparison.md) | 11 571 | EF Core 3 351 |
| [Go](clients/go/Comparison.md) | 11 409 | GORM 5 709 |
| [Rust](clients/rust/Comparison.md) | 11 788 | Diesel 5 086 · SeaORM 8 414 |
| [Rust, sin el gateway](clients/rust/Comparison.md#library) | 7 814 | Diesel 5 155 |

Las condiciones, las mismas en todos, están en la página de cada lenguaje, como
[Java](clients/java/Comparison.md#conditions). Cada resultado se comprueba contra DuckDB. Es una corrida en una
máquina: diferencias de menos del 20 % no dicen nada.

## Medirlo uno mismo {#measure-it-yourself}

El lab TPC-H está en el [repositorio del Data Gateway](https://github.com/lambda-orm/data-gateway), en `lab/tpch`, y
necesita Docker y Node.js (`pnpm install` en la raíz del repositorio):

```bash
cd lab/tpch
npm run up && npm run setup:tpch -- --sf 1    # PostgreSQL 17 on 127.0.0.1:55440 and TPC-H at scale factor 1
# the gateway, on the configuration of the lab (http on 19894)
docker run --rm --network host -v "$PWD/../..:/repo" \
  -e DATA_GATEWAY_CONFIG_PATH=/repo/lab/tpch/data-gateway.config.yaml -e TPCH_SF=1 \
  -e DATA_GATEWAY_HTTP_PORT=19894 -e DATA_GATEWAY_MCP_HTTP_PORT=19895 \
  -e DATA_GATEWAY_MANAGEMENT_PORT=19896 -e DATA_GATEWAY_WEBSOCKET_PORT=19897 \
  flaviorita/data-gateway:9.7.0
```

y, desde otra terminal, la consulta en streaming:

```bash
time curl -s -X POST http://127.0.0.1:19894/tpch/execute -o /dev/null \
  -H 'Content-Type: application/json' -H 'Accept: application/x-ndjson' \
  -d '{"query": "Customers.include(p => [p.orders.include(q => q.lineItems.include(r => [r.part.include(s => s.partSupps), r.supplier])), p.nation]).page(1, 10000)"}'
```

`setup:tpch -- --sf 10` carga el scale factor 10 (15 millones de pedidos, 60 millones de líneas; ~10 minutos,
~25 GB).

La comparación de cada lenguaje está en
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison): `./start --wait` en la
carpeta del lenguaje, como `test/comparison/java`.
Ver [Labs](labs/index.md).

## Ajustes {#tuning}

| Opción | Dónde | Por defecto | Qué cambia |
| --- | --- | --- | --- |
| `max`, `connectionTimeoutMillis` | la `connection` de una fuente PostgreSQL | 10, 10 s | el tamaño del pool, cuánto puede tardar en conectar |
| `preparedStatements` | la `connection` de una fuente PostgreSQL | `true` | las sentencias preparadas |
| `connectionLimit` | la `connection` de una fuente MySQL o MariaDB | 10 | el tamaño del pool |
| `max` | la `connection` de una fuente SQL Server | 10 | el tamaño del pool |
| `maxRows` | el rol de quien llama, o las opciones de una consulta | sin límite | la mayor cantidad de filas de una lectura |
| `batchSize` | las opciones de una lectura en streaming | 1 000 | las filas de cada lote (hasta 10 000) |
| `chunkSize` | las opciones de una consulta | depende del motor | las filas de cada sentencia de un bulk insert, los ids de cada sentencia de un include |
| `includeCacheSize` | las opciones de una lectura | 200 000 | los hijos de los includes de uno guardados en memoria durante una lectura (`0`: apagada) |
| `infrastructure.crossSource.maxRows` | el esquema | 10 000 | la mayor cantidad de filas que una consulta entre fuentes trae a memoria |

Algunos consejos:

- **Da al pool el tamaño que la base aguanta.** Varias réplicas del gateway tienen cada una sus pools: su suma debe
  quedar por debajo de las conexiones de la base.
- **Pagina, limita o haz streaming de las lecturas grandes.** Una página (`.page(1, 100)`) la lee y la manda la base;
  `maxRows` protege de una lectura que traería demasiado; un stream mantiene la memoria de un lote para una
  exportación.
- **Usa variables, no literales.** Cada texto distinto es una compilación y una entrada de la caché.
- **Usa `bulkInsert` para las cargas**, no un `insert` por fila.
- **Indexa lo que filtras.** λORM escribe el filtro tal como es; los índices del esquema (`indexes` de cada entidad)
  los crea `push`.
- **Mira el plan.** `plan` muestra las sentencias antes de que corran. El [trace](queries/Select.md#the-trace-of-an-execution) de una ejecución (`options.trace`) muestra cuánto tardó cada una, sus filas y la espera de una conexión.
- **Prefiere WebSocket para muchas llamadas chicas.** La conexión queda abierta: en el lab de JPA, un `find` de a uno
  cuesta la mitad que por HTTP.

## Límites {#limits}

- **Un pedido cuesta más que una sentencia**: HTTP o WebSocket, JSON, la autorización. Lee muchas filas por pedido
  (una página, un include) en vez de una a la vez.
- **Un resultado enorme cuesta memoria**: léelo en streaming o por páginas.
- **El streaming con un cursor es de PostgreSQL**: en los demás motores una lectura en streaming se trae entera antes
  de su primer lote, así que pagínala.
- **Una fuente REST o gRPC** tiene la velocidad de su API.
