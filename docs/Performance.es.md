# Rendimiento {#performance}

El Data Gateway corre sobre λORM escrito en Rust, y está pensado para costar poco sobre el driver de cada base de
datos: una consulta se compila una vez, la base de datos hace todo el trabajo que puede, las relaciones se leen con una
consulta por nivel, nunca una por fila, y las lecturas de un nivel se reparten en varias conexiones. Esta página muestra
lo que se midió con el gateway sobre Rust y, como historia, lo que se midió y se ajustó con λORM sobre Node.

Las cifras salen de laboratorios que cualquiera puede ejecutar. Son medianas de varias corridas en una máquina (un Intel
i7-14700HX, las bases de datos en Docker en el mismo host): comparan versiones y motores, no lo que cada motor da en
producción.

## El Data Gateway sobre Rust {#the-data-gateway-on-node-and-on-rust}

El gateway sobre λORM en Rust contra el archivado sobre Node (`@lambdaorm/lib` 7.2.0), sobre la misma base TPC-H con
factor de escala 1, la misma configuración, un pool de 10:

| Consulta | Filas | `@lambdaorm/lib` 7.2.0 | λORM en Rust |
| --- | --- | --- | --- |
| `Customers.include(p => [p.orders.include(q => q.lineItems.include(r => [r.part.include(s => s.partSupps), r.supplier])), p.nation]).page(1, 1000)` | 1 000 clientes, 274 242 leídas | ~800 ms | **410 ms** |
| `LineItems.include(r => r.part.include(s => s.partSupps)).page(1, 40000)` | 40 000 | 658 ms | **310 ms** |
| `Orders.include(q => q.lineItems).page(1, 10000)` | 10 000 | 160 ms | **88 ms** |
| `PartSupps.page(1, 150000)` | 150 000 | 177 ms | **116 ms** |
| `LineItems.page(1, 40000)` | 40 000 | 116 ms | **75 ms** |

A través de cada gateway, la primera consulta con `.page(1, 10000)` (2.7 millones de filas leídas, 690 MB de NDJSON),
de punta a punta: **12 s** en Node, **5.3 s** en Rust. Lo que marca la diferencia en Rust:

- **Compilar** una consulta es de 7 a 11 veces más rápido en frío, y un acierto de la caché cuesta 0.25 µs en vez de
  50 µs.
- **Includes anidados sin copias**: cada nivel quita los campos que lo unieron mientras sus filas tienen un solo dueño;
  una parte o un proveedor compartido por miles de líneas no se copia para quitarle un campo.
- **Las lecturas de un nivel en paralelo**: fuera de una transacción, cada parte de ids de cada include corre en su
  conexión y en hasta dos más que el pool tenga libres en ese momento (PostgreSQL; sin esperar nunca, dejando siempre
  una libre), desde 1 000 filas padre.
- **Decodificar aparte**: una lectura de 2 000 filas o más de PostgreSQL se decodifica en otro hilo, así las lecturas de
  un nivel usan otros núcleos; el gateway serializa cada lote de un stream en una tarea propia mientras λORM lee el
  siguiente.
- **El allocator**: mimalloc suelta un resultado grande en 62 ms en vez de 149 ms.

Una lectura por su clave es igual en los dos (128 µs y 130 µs): es el viaje a la base de datos.

Mídelo tú mismo con el laboratorio TPC-H del [repositorio del Data Gateway](https://github.com/lambda-orm/data-gateway),
que levanta los dos gateways, el IDE y Grafana:

```bash
cd lab/tpch
npm run up && npm run setup:tpch -- --sf 1    # Postgres 17 y TPC-H
npm run ide                                   # el gateway en Node, el de Rust, el IDE y Grafana
```

## Historia: λORM sobre Node {#history-lambdaorm-on-node}

!!! note "Nota"
    El resto de esta página es de **λORM sobre Node**, `@lambdaorm/lib` 7.1 a 7.2 (Node 24), hoy deprecado, y del
    gateway construido sobre él, hoy archivado. Se conserva como historia: los principios (una consulta compilada una
    vez, la base de datos hace el trabajo, una consulta por relación, pools) son también los de λORM en Rust, pero las
    cifras, las opciones de las conexiones y los límites son de Node.

### De un vistazo {#at-a-glance}

| Qué | Medido |
| --- | --- |
| Una lectura por su clave (PostgreSQL, de a una) | **0.2 ms** p50, ~2 600 consultas por segundo |
| Lo mismo, de a 50 | ~8 100 consultas por segundo, p99 9 ms, **ninguna conexión nueva** |
| Una página de 10 000 empleados con cuatro includes (~120 000 filas, 15 MB de JSON) | **0.55 s** |
| Una página de 50 000 empleados con cuatro includes (~600 000 filas, 77 MB) | 2.7 s, 704 MB de heap |
| Inserción masiva de 100 000 filas (PostgreSQL) | **0.78 s** |
| Inserción masiva de 10 000 filas (SQL Server) | **0.17 s** |
| Las primeras 1 000 filas de una lectura de 10 000 con `executeStream` | **7–14 ms**, la memoria de un lote |
| Una lectura de más de `maxRows` filas | un error en 2–12 ms, antes de que se armen las filas |
| 60 millones de filas de TPC-H con `executeStream`, como JSON Lines | **8 min**, ~124 000 filas por segundo, el heap plano en ~140 MB |
| 5 millones de pedidos con su cliente, sus líneas y sus partes, en streaming | 5.6 min, ~14 700 pedidos por segundo, el heap plano en ~240 MB |
| 10 000 clientes con pedidos, líneas, partes y proveedores (2.7 millones de filas, 690 MB) a través del Data Gateway | Node **12 s**, [Rust](data-gateway/Rust.md) **5.3 s** |

### Qué lo hace rápido {#what-makes-it-fast}

#### Una consulta se compila una vez {#a-query-is-compiled-once}

Una consulta (una lambda o su texto) se analiza, se comprueba contra el dominio y se convierte en las sentencias de cada
fuente una vez. La consulta compilada se guarda en una caché cuya clave es su texto, su stage, su vista y la versión de
las funciones, así la siguiente ejecución solo asigna sus valores: un acierto cuesta cerca de **1 µs**.

- Los valores siempre viajan como **parámetros**, nunca dentro de la sentencia: `Customers.filter(p => p.id == id)` es
  una sola sentencia compilada para cada `id` y cada llamador. El [contexto](schema/Context.md) de quien ejecuta la
  consulta también es un parámetro, así que un filtro de filas por tenant no multiplica las compilaciones.
- Las cachés guardan como máximo 10 000 entradas cada una y descartan la usada hace más tiempo: un cliente que escribe
  sus valores como literales no puede hacerlas crecer sin fin.
- La consulta compilada está congelada y es compartida, no se copia en cada ejecución.

Escribe los valores como variables (`p.id == id` con `{ id: 10 }`), no como literales (`p.id == 10`), para que cada
ejecución acierte en la caché.

#### La base de datos hace el trabajo {#the-database-does-the-work}

Los filtros, joins, agrupaciones, agregados, ordenamientos y páginas van al SQL de cada motor, o al pipeline de agregación
de MongoDB: λORM no trae filas para filtrarlas u ordenarlas en memoria. Solo una consulta que ordena o agrupa por campos
de [otra fuente](queries/CrossSource.md) se resuelve en parte en memoria, y entonces trae como máximo `maxRows` filas y
manda el ordenamiento y la página a la base de datos siempre que puede. [`orm.plan`](queries/Metadata.md) muestra la
sentencia de cada fuente y lo que se ejecuta en memoria, sin ejecutar la consulta.

#### Una consulta por relación, nunca una por fila {#one-query-per-relation-never-one-per-row}

Un [include](queries/Include.md) lee las claves del nivel de arriba con un `IN`: una página de 10 000 pedidos con su
cliente y sus líneas son tres consultas, no 20 001 (el problema "N+1" de muchos ORMs). Muchas claves se dividen en
lotes (como máximo 999 en Oracle, 7 000 en los demás).

Las filas de cada include se ponen bajo sus padres en **tiempo lineal**, con un índice de los hijos por las claves de su
padre (también claves de varios campos): unir 10 000 padres con 100 000 hijos tarda 18 ms.

#### Includes en paralelo, una sentencia a la vez por conexión {#includes-in-parallel-one-sentence-at-a-time-per-connection}

Fuera de una transacción, los includes de una consulta se ejecutan al mismo tiempo, cada uno en una conexión propia
cuando el pool tiene una libre en ese momento, así que la latencia de varios includes es más o menos la del más lento.
λORM nunca espera una conexión para hacerlo (sin deadlock con un pool lleno): cuando no hay ninguna libre, el include se
ejecuta después del primero, en la conexión de la ejecución. Una conexión nunca recibe una segunda sentencia mientras
una se está ejecutando. Esto aplica a PostgreSQL, el único driver que dice si su pool tiene una conexión libre; en los
demás motores los includes se ejecutan uno detrás de otro.

#### Pools de conexiones {#pools-of-connections}

Una ejecución toma una conexión del pool de su fuente y la devuelve cuando termina: sin handshake TCP, login ni inicio
de sesión por consulta. Una transacción conserva su conexión hasta el commit o el rollback; una conexión que se rompió,
o que quedó en una transacción, se cierra en lugar de volver al pool.

| Motor | Pool | Tamaño por defecto |
| --- | --- | --- |
| PostgreSQL | un `pg.Pool` por fuente | `max: 10`; un cliente se conecta dentro de `connectionTimeoutMillis` (10 s) |
| MySQL, MariaDB | el pool de mysql2 | el de mysql2 (`connectionLimit: 10`) |
| SQL Server | un pool de λORM sobre tedious (que no tiene) | `max: 10`, una inactiva se cierra después de 30 s |
| Oracle | el pool de oracledb, con una cola por orden de llegada | `poolMax: 10`, `queueTimeout: 60 s` |
| MongoDB | un `MongoClient` por fuente, compartido | su `maxPoolSize` |
| SQLite (SQLjs) | en el proceso: sin conexión | — |

Con PostgreSQL, el pool llevó una lectura por su clave de 8 ms a 0.3 ms: la mayor parte de esos 8 ms era abrir una
conexión. Con SQL Server pasó de 421 a 1 780 consultas por segundo. La cola de Oracle da una conexión al que esperó
primero (oracledb dejaba que la tomara una petición que llegaba justo entonces): con 50 consultas a la vez, el p99 pasó
de 45 a 9 ms. Ver [Conexiones y pools](schema/Engines.md#connections-and-pools) para las opciones.

#### Sentencias preparadas en PostgreSQL {#prepared-statements-on-postgresql}

Cada sentencia va con un nombre, así cada cliente del pool la prepara una vez y después solo manda sus valores: Postgres
no la analiza ni la planifica de nuevo (unos 20 µs menos por sentencia). Como máximo 200 por cliente. Si una tabla
cambia después de que un cliente preparó una sentencia sobre ella (una migración), λORM la ejecuta de nuevo sin nombre.
`preparedStatements: false` en la conexión las desactiva, para una columna cuyos valores son tan desparejos que un plan
genérico sería peor.

#### Leer valores rápido {#reading-values-fast}

- En PostgreSQL un `DATE` y un `TIMESTAMP` se leen por sus dígitos en lugar de analizar un texto ISO (unas tres veces
  más rápido), y los parsers de los tipos pertenecen a los pools de λORM, no al `pg.types` global: otro uso de `pg` en
  el mismo proceso conserva los suyos.
- `exactNumbers: true` da un `BIGINT`, un `NUMERIC` y un `MONEY` como su texto exacto, para quien necesita más que los
  53 bits de un número de JavaScript (ver [Motores](schema/Engines.md#types)).
- `textDates: true` (desde `@lambdaorm/lib` 7.2.0) da un `DATE` como su texto, `"1996-03-13"`, sin parsearlo: una
  fecha no tiene hora ni zona, y como JSON es unas siete veces más barata que un `Date` (un millón de filas con tres
  fechas: 2,7 → 0,4 s).

#### Resultados armados para el motor de JavaScript {#results-built-for-the-javascript-engine}

El resultado se arma en una sola pasada, copiando cada fila sin los campos que λORM usa para unir los includes y sin las
propiedades `null`, `""` y `[]` ([Valores nulos y vacíos](queries/Select.md#null-and-empty-values)). Nunca usa
`delete`, que convierte un objeto en un diccionario lento en V8: la página de 50 000 empleados con cuatro includes pasó a
ser un 17 % más rápida y ocupa un 30 % menos de memoria, y su `JSON.stringify` un 13 % menos de tiempo. Omitir las
propiedades vacías también hace más chico el JSON.

#### Escrituras masivas {#bulk-writes}

[`bulkInsert`](queries/BulkInsert.md) compila los valores por defecto, las restricciones y las comprobaciones de la vista
una vez y los evalúa en cada fila, y manda las filas en pocas sentencias, siempre como parámetros:

| Motor | Cómo viajan las filas |
| --- | --- |
| PostgreSQL | `INSERT … SELECT * FROM unnest($1::type[], …)`: un parámetro por columna, el array de sus valores, sin el límite de 65 535 parámetros |
| SQL Server | `INSERT … SELECT … FROM OPENJSON(@rows)`: las filas como un solo parámetro JSON; con una identidad, cada fila recibe su id |
| MySQL, MariaDB, Oracle, SQLite | un `VALUES` de muchas filas por lote |
| MongoDB | `insertMany` |

100 000 filas en PostgreSQL pasaron de 2.1 a 0.78 s; 10 000 en SQL Server de 4.3 a 0.17 s. Un `Date` se escribe con los
formatos de cada dialecto, sin una librería de fechas. Con una columna de punto, de vector o de array, PostgreSQL y SQL
Server usan `VALUES` como los demás motores.

#### Memoria acotada por diseño {#memory-bounded-by-design}

- **`maxRows`** (una opción de `orm.execute`): una lectura sin página pide a la base de datos como máximo `maxRows + 1`
  filas, y más de `maxRows` es un `TooManyRowsError`, que se lanza antes de que se armen las filas y nunca es un corte
  silencioso. El [Data Gateway](data-gateway/Security.md#roles) pasa el `maxRows` de cada rol, así ningún cliente puede
  pedir una tabla entera por error.
- **`orm.executeStream`** da las filas de una lectura en lotes, con un cursor de la base de datos: la memoria es la de un
  lote, y el primer lote llega antes de que se lea el resultado entero. Una lectura de 2.8 millones de salarios a través
  del Data Gateway dio su primer byte en 55 ms y mantuvo el proceso en ~850 MB, donde una lectura entera llegaba a un
  pico de 2.4 GB.
  Desde `@lambdaorm/lib` 7.1.3 varios streams con includes a la vez ya no bloquean el pool: en PostgreSQL y MongoDB las
  includes de cada lote corren en la conexión del cursor, y en MySQL, MariaDB, SQL Server y Oracle un stream toma una
  segunda conexión solo cuando el pool tiene una libre.

Ver [Lecturas grandes](queries/Select.md#large-reads).

#### Observabilidad que cuesta lo que pides {#observability-that-costs-what-you-ask-for}

Las [trazas](schema/Observability.md) son un span por expresión y por sentencia, y las reglas de trazas deciden cuáles se
registran (`write || durationMs > 500`). Sin la sección `observability` del esquema no hay trazas ni métricas.

### Mediciones {#measurements}

#### PostgreSQL: λORM solo {#postgresql-orm-alone}

El lab neondatabase: Postgres 17 con la base de datos `employees` de Neon (300 024 empleados, 2.8 millones de salarios,
443 308 títulos). λORM desde su código fuente, sin el Data Gateway. Antes: `@lambdaorm/lib` 7.0.1; después: los cambios
de 7.1.

| Consulta | 7.0.1 | 7.1 |
| --- | --- | --- |
| `Employees.filter(p => p.id == id).include(p => p.titles)`, de a una | 117 por segundo, p50 8 ms | **2 593 por segundo, p50 0.2 ms** |
| Lo mismo, de a 10 | 839 por segundo, p50 12 ms | **6 314 por segundo, p50 1.2 ms** |
| Lo mismo, de a 50 | 1 251 por segundo, p99 58 ms | **8 136 por segundo, p99 9.1 ms** |
| Conexiones nuevas a Postgres para 50 consultas | 50 | **0** |
| Una página de 10 000 empleados con salarios, departamentos, departamentos que dirigen y títulos | 719 ms | **546 ms** |
| Lo mismo, 50 000 empleados | 3.1 s, heap 1 041 MB | **2.7 s, heap 704 MB** |
| Una página de 100 empleados con cuatro includes, p50 | 9.7 ms | **7.3 ms** |
| Inserción masiva de 100 000 filas | 2.1 s | **0.78 s** |

La página de 10 000 empleados con cuatro includes tardaba **12 s** en 7.0.0: la unión de los includes era cuadrática. Con
la unión lineal de 7.0.1 tardaba 0.64 s.

#### Seis motores {#six-engines}

El lab de motores: el mismo modelo (clientes, pedidos y sus líneas) y las mismas consultas en los seis motores, en Docker
en una máquina, con `@lambdaorm/lib` 7.1.

| Consulta | PostgreSQL | MySQL | MariaDB | SQL Server | Oracle | MongoDB |
| --- | --- | --- | --- | --- | --- | --- |
| Una lectura por su clave, de a una (por segundo) | 3 449 | 3 782 | 4 414 | 1 800 | 3 177 | 1 050 |
| Lo mismo, de a 50 (por segundo) | 11 581 | 7 934 | 8 554 | 4 286 | 7 305 | 2 964 |
| Lo mismo, de a 50, p99 | 5.9 ms | 7.7 ms | 7 ms | 15.6 ms | 9 ms | 41.8 ms |
| Inserción masiva de 10 000 clientes | 194 ms | 265 ms | 104 ms | 226 ms | 386 ms | 350 ms |
| Inserción masiva de 2 000 pedidos con 10 000 líneas | 218 ms | 152 ms | 88 ms | 267 ms | 143 ms | 204 ms |
| Una página de 10 000 clientes | 31 ms | 29 ms | 26 ms | 55 ms | 117 ms | 104 ms |
| 2 000 pedidos con sus líneas y su cliente | 43 ms | 38 ms | 39 ms | 102 ms | 114 ms | 83 ms |
| `updateAll` de 2 000 filas | 14 ms | 14 ms | 8 ms | 11 ms | 8 ms | 17 ms |

Lo que dieron los cambios de 7.1 en cada motor:

| Motor | Cambio | Antes | Después |
| --- | --- | --- | --- |
| SQL Server | un pool de conexiones | 421 lecturas por clave por segundo | 1 780 |
| SQL Server | inserción masiva con `OPENJSON` | 10 000 filas en 4.3 s | 0.17 s |
| MongoDB | `push` crea el índice de la clave primaria | 248 lecturas por clave por segundo | 969 |
| Oracle | una cola por orden de llegada, `poolMax` 10 | p99 de 50 a la vez: 45 ms | 9 ms |
| PostgreSQL | un pool, sentencias preparadas, fechas más rápidas, resultados sin `delete`, `unnest` | ver la tabla de arriba | |

#### A través del Data Gateway {#through-the-data-gateway}

Las mismas consultas de PostgreSQL a través del [Data Gateway](index.md) (HTTP, su autenticación y su
worker), con el mismo gateway en ambos lados y cambiando solo λORM:

| Consulta | λORM 7.0.1 | λORM 7.1 |
| --- | --- | --- |
| Una lectura por su clave, de a una | 106 por segundo, p50 9.3 ms | **795 por segundo, p50 1.1 ms** |
| Lo mismo, de a 50 | 1 086 por segundo, p99 77 ms | **4 376 por segundo, p99 23 ms** |
| Una página de 10 000 empleados con cuatro includes (15 MB) | 616 ms | **485 ms** |
| Lo mismo, 50 000 empleados (77 MB) | 3.0 s | **2.3 s** |

#### TPC-H: millones de filas {#tpc-h-millions-of-rows}

El lab TPC-H del repositorio del Data Gateway: TPC-H con factor de escala 10 en PostgreSQL 17 (15 millones de pedidos,
60 millones de líneas, 16 GB), Postgres con 8 CPU y 8 GB, λORM (`@lambdaorm/lib` 7.1.3) con `executeStream` en lotes de
1 000, cada medida en un proceso propio.

**Una lectura plana**, `LineItems.page(1, n)`:

| Filas | A | Total | Primeras filas | Filas por segundo | RSS pico | Tendencia del heap |
| --- | --- | --- | --- | --- | --- | --- |
| 500 000 | JSON Lines | 4.3 s | 13 ms | 117 509 | 310 MB | — |
| 5 000 000 | JSON Lines | 37.3 s | 12 ms | 134 210 | 307 MB | plana |
| 15 000 000 | JSON Lines | 107 s | 12 ms | 139 618 | 308 MB | plana |
| 60 000 000 | JSON Lines | 486 s | 11 ms | 123 526 | 317 MB | plana |
| 60 000 000 | `.jsonl.gz` (gzip 1) | 610 s | 18 ms | 98 339 | 320 MB | plana |

La memoria no crece con las filas: es la de un lote. Los lotes de 10 000 son un 8 % más rápidos y ocupan 115 MB más.
Desde `@lambdaorm/lib` 7.2.0, `textDates: true` da las tres fechas de cada línea como texto en vez de un `Date`
([Leer valores rápido](#reading-values-fast)).

**Un grafo en streaming**, `Orders.include(p => [p.customer.include(c => c.nation), p.lineItems.include(l => l.part)])` a `.jsonl.gz`:

| Pedidos | Total | Primeras filas | Pedidos por segundo | JSON | RSS pico |
| --- | --- | --- | --- | --- | --- |
| 100 000 | 9.6 s | 638 ms | 10 448 | 292 MB | 372 MB |
| 1 500 000 | 105 s | 82 ms | 14 251 | 4.4 GB | 436 MB |
| 5 000 000 | 339 s | 84 ms | 14 755 | 14.6 GB | 432 MB |

**Streams a la vez**: N streams de 300 000 pedidos con sus includes, en un proceso. Con 7.1.3 un stream ocupa 2
conexiones (su cursor corre su primer include). Hasta el tamaño del pool ninguno falla; por encima, los que esperan una
conexión fallan a su tiempo de conexión (10 s), lo que el Data Gateway evita con
[`server.maxStreams`](data-gateway/Configuration.md#reference): un `429` con `Retry-After` enseguida.

| Streams | Pool | Fallaron | Primeras filas p50 | Pedidos por segundo (todos) | RSS pico | Conexiones |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 10 | 0 | 254 ms | 12 522 | 411 MB | 2 |
| 4 | 10 | 0 | 247 ms | 15 650 | 541 MB | 8 |
| 8 | 10 | 0 | 565 ms | 15 378 | 594 MB | 10 |
| 16 | 10 | 6 | 742 ms | 17 868 | 638 MB | 10 |
| 16 | 48 | 0 | 1.3 s | 17 230 | 737 MB | 29 |

Con 7.1.1 los streams con includes se bloqueaban entre sí: 8 streams sobre un pool de 10 fallaban 6.

### Ajustes {#tuning}

| Opción | Dónde | Por defecto | Qué cambia |
| --- | --- | --- | --- |
| `max`, `idleTimeoutMillis`, `connectionTimeoutMillis` | la `connection` de una fuente PostgreSQL | 10, 10 s (pg), 10 s | el tamaño del pool, cuándo se cierra un cliente inactivo, cuánto puede tardar una conexión |
| `preparedStatements` | la `connection` de una fuente PostgreSQL | `true` | las sentencias preparadas |
| `exactNumbers` | la `connection` de una fuente PostgreSQL | `false` | `BIGINT`, `NUMERIC` y `MONEY` como texto exacto |
| `textDates` | la `connection` de una fuente PostgreSQL | `false` | `DATE` como su texto `YYYY-MM-DD` |
| `max`, `idleTimeoutMillis` | la `connection` de una fuente SQL Server | 10, 30 s | el tamaño del pool, cuándo se cierra una conexión inactiva |
| `poolMax`, `queueTimeout` | la `connection` de una fuente Oracle | 10, 60 s | el tamaño del pool, cuánto espera una petición por una conexión |
| `connectionLimit` | la `connection` de una fuente MySQL o MariaDB | 10 (mysql2) | el tamaño del pool |
| `maxPoolSize` | la `connection` de una fuente MongoDB (en la URL) | el del driver | el tamaño del pool |
| `maxRows` | `orm.execute(query, data, { maxRows })` | sin límite | el máximo de filas de una lectura |
| `batchSize` | `orm.executeStream(query, data, { batchSize })` | 1 000 | las filas de cada lote |
| `chunkSize` | `orm.execute(query, data, { chunkSize })` | depende del motor | las filas de cada sentencia de una inserción masiva |
| `infrastructure.crossSource.maxRows` | el esquema | 10 000 | el máximo de filas que una consulta entre fuentes trae a memoria |
| reglas de trazas | `infrastructure.observability` | todas las sentencias, cuando las trazas están activas | qué spans se registran |

Algunos consejos:

- **Dale al pool el tamaño que la base de datos aguanta.** Varios procesos (o workers del Data Gateway) tienen cada uno
  su propio pool: su suma tiene que quedar por debajo de las conexiones de la base de datos.
- **Pagina, limita o recorre en lotes las lecturas grandes.** Una página (`.page(1, 100)`) la lee y la manda la base de
  datos; `maxRows` protege contra una lectura que traería demasiado; `executeStream` mantiene la memoria de un lote para
  una exportación.
- **Usa variables, no literales.** Cada texto distinto es una compilación y una entrada de la caché.
- **Usa `bulkInsert` para las cargas**, no un `insert` por fila.
- **Indexa lo que filtras.** λORM escribe el filtro tal como es; los índices del esquema (`indexes` de cada entidad) los
  crea `push`.
- **Mira el plan.** `orm.plan(query)` muestra las sentencias antes de que se ejecuten.
- **Limita los streams del Data Gateway.** Cada lectura en streaming ocupa una conexión del pool mientras dura:
  `server.maxStreams` por debajo del `max` del pool responde a los que sobran con un `429` enseguida.

### Límites {#limits}

- **Un proceso Node ejecuta JavaScript en un solo hilo.** Mientras arma y serializa un resultado muy grande, no responde
  otras consultas: una página de 50 000 empleados con cuatro includes ocupa el proceso cerca de un segundo. Lee los
  resultados grandes con `executeStream` o por páginas, y da a las cargas pesadas procesos propios; el Data Gateway puede
  ejecutar varios workers por esquema (`runtime.workers`), así una consulta pesada no frena al resto.
- **Serializar un resultado enorme cuesta más que leerlo.** `JSON.stringify` de los 77 MB de la página de 50 000 tarda
  cerca de 1.5 s de sus 2.7 s.
- **SQLite se ejecuta dentro del proceso** (sql.js): sin red, pero su archivo se lee y se escribe entero.
- **Una fuente REST o gRPC** tiene la velocidad de su API, y `executeStream` la lee entera y la da en lotes.

### Mídelo tú mismo {#measure-it-yourself}

Los dos labs están en el [repositorio core](https://github.com/lambda-orm/core), en `packages/lib/src/dev/labs`, y
necesitan Docker:

```bash
cd packages/lib
# PostgreSQL with the employees database of Neon (the first time it downloads and restores it)
npm run lab:neondatabase:up
npm run lab:neondatabase:test
npm run lab:neondatabase:down

# the six engines
npm run lab:engines:up
npm run lab:engines:bench
npm run lab:engines:down
```

Cada ejecución escribe sus cifras en un `results/<date>.json` de su lab. Cada versión de `@lambdaorm/lib` se mide allí
antes de publicarse.

El lab TPC-H y los dos gateways están en el [repositorio del Data Gateway](https://github.com/lambda-orm/data-gateway),
en `lab/tpch`:

```bash
cd lab/tpch
npm run up && npm run setup:tpch -- --sf 10   # Postgres 17 y TPC-H (la primera vez, ~10 min, ~25 GB)
npm run stress && npm run report              # los escenarios, después reports/summary.md
npm run ide                                   # el gateway en Node, el de Rust, el IDE y Grafana
```

Ver [Labs](labs/index.md).
