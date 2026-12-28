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

### Java: el cliente, JPA y Hibernate {#jpa-and-hibernate}

Tres formas de leer el mismo PostgreSQL desde Java, con las mismas consultas: λORM con su [cliente](clients/java/index.md)
común, λORM con su [proveedor de JPA](clients/java/Jpa.md), los dos por HTTP a través del Data Gateway, y Hibernate directo
a la base. TPC-H con scale factor 1, en milisegundos, la mediana después de calentar: menos es mejor.

| Consulta | Qué lee | Cliente | Proveedor JPA | Hibernate | Cliente / Hibernate | JPA / Hibernate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Lecturas** |  |  |  |  |  |  |
| `read.find` | 500 pedidos por su clave, una llamada cada uno | 115 | 126 | 10,9 | 10,6× | 11,6× |
| `read.rows.1k` | 1 000 líneas con sus 16 columnas | 8,6 | 15,7 | 3,3 | 2,6× | 4,8× |
| `read.rows.10k` | 10 000 líneas con sus 16 columnas | 79,2 | 131 | 31,7 | 2,5× | 4,1× |
| **Consultas pesadas** |  |  |  |  |  |  |
| `read.rows.100k` | 100 000 líneas con sus 16 columnas | 718 | 1 592 | 498 | 1,4× | 3,2× |
| `read.columns.100k` | 100 000 líneas con 3 columnas | 117 | 143 | 30,3 | 3,9× | 4,7× |
| `read.stream.1m` | 1 000 000 de líneas con sus 16 columnas, por lotes | 3 671 | 12 886 | 3 271 | 1,1× | 3,9× |
| **Agrupaciones** |  |  |  |  |  |  |
| `group.pricing` | Q1 de TPC-H: los totales de casi todas las líneas, en 4 grupos | 1 291 | 1 322 | 1 288 | 1,0× | 1,0× |
| `group.join` | las ventas de un año por nación del proveedor: 5 tablas, 5 grupos | 2 244 | 2 246 | 2 230 | 1,0× | 1,0× |
| `group.many` | los totales de los clientes con 10 pedidos o más: 77 000 grupos | 487 | 522 | 433 | 1,1× | 1,2× |
| **Joins** |  |  |  |  |  |  |
| `join.detail` | 20 000 líneas con columnas de 6 tablas, en filas planas | 138 | 140 | 77,5 | 1,8× | 1,8× |
| `join.filter` | las líneas de un mes, un segmento y una marca: filtros en otras tablas | 76,8 | 76,9 | 63,3 | 1,2× | 1,2× |
| `join.top` | Q3 de TPC-H: los 10 pedidos sin enviar de mayor ingreso | 200 | 211 | 201 | 1,0× | 1,0× |
| **Includes** |  |  |  |  |  |  |
| `include.one` | 10 000 pedidos con su cliente | 76,3 | 129 | 37,2 | 2,1× | 3,5× |
| `include.many` | 10 000 pedidos con sus 40 000 líneas | 386 | 622 | 218 | 1,8× | 2,8× |
| `include.lazy` | 500 pedidos, y las líneas de cada uno al usarlas (LAZY) | 20,7 | 49,9 | 18,9 | 1,1× | 2,6× |
| `include.lazy.batch` | lo mismo, y Hibernate con `default_batch_fetch_size` = 50 | 19,6 | 51,1 | 8,7 | 2,3× | 5,9× |
| **Includes de muchos niveles** |  |  |  |  |  |  |
| `deep.chain` | 10 000 líneas con pedido, cliente, parte y proveedor, hasta las regiones: 4 niveles | 253 | 353 | 94,6 | 2,7× | 3,7× |
| `deep.tree.100` | 100 clientes con sus pedidos, líneas, partes y proveedores: 4 niveles, 13 000 objetos | 72,7 | 118 | 40,4 | 1,8× | 2,9× |
| `deep.tree.1k` | 1 000 clientes, el mismo árbol: 130 000 objetos | 620 | 1 337 | 379 | 1,6× | 3,5× |
| `deep.five` | 20 proveedores con sus 12 000 líneas, la parte, el pedido, su cliente, nación y región: 5 niveles | 264 | 420 | 156 | 1,7× | 2,7× |

Muchas llamadas a la vez: una mezcla de 5 consultas chicas desde varios hilos de un programa. **Llamadas por segundo: más es
mejor.**

| Hilos | Cliente | Proveedor JPA | Hibernate | Cliente: p50 / p95 | JPA: p50 / p95 | Hibernate: p50 / p95 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 071 | 800 | 4 322 | 0,6 / 2,9 ms | 0,7 / 4,1 ms | 0,1 / 1,0 ms |
| 8 | 4 212 | 2 066 | 10 487 | 0,9 / 5,4 ms | 1,3 / 11,1 ms | 0,2 / 2,3 ms |
| 32 | 3 598 | 1 796 | 8 668 | 5,4 / 41,3 ms | 11,1 / 58,5 ms | 1,3 / 9,6 ms |
| 128 | 3 547 | 1 854 | 8 528 | 25,8 / 83,9 ms | 79,6 / 164,8 ms | 1,8 / 76,2 ms |

Lo que muestra:

- **Hibernate es el más rápido en casi todo**: no tiene un gateway en el medio y mapea las filas en el proceso. Con λORM,
  además, viajan como JSON hasta el programa.
- **Cuando trabaja la base, los tres tardan lo mismo**: las agrupaciones y `join.top`, de 1,0 a 1,2 veces.
- **El cliente común** tarda de 1,4 a 2,7 veces lo que Hibernate en los includes y en las lecturas de 10 000 y 100 000 filas
  completas (1,1 en `include.lazy`), y 1,1 veces en streaming.
- **Un pedido cuesta más que una sentencia**: 0,23 ms por lectura por clave contra 0,02 ms, 11 veces. Una consulta que trae
  las 500 filas lo paga una sola vez. WebSocket lo baja: en una medición anterior con JPA (2026-12-12) redujo a la mitad el tiempo de 500 `find`.
- **JPA lleva hasta 2,6 veces el tiempo del cliente** cuando lee entidades, y 1,2 como mucho con `SELECT NEW`, joins y
  agrupaciones. No lee en streaming: la respuesta está completa antes de la primera fila (3,2 GB de memoria para un millón,
  contra 344 MB del cliente).
- **Los viajes**: con las líneas `LAZY` de 500 pedidos, Hibernate manda 504 sentencias por defecto, JPA 12 pedidos y el
  cliente uno. Acá, en una máquina, una sentencia casi no espera; con una red hasta la base cada una es un viaje.
- **Concurrencia**: Hibernate responde de 2,4 a 2,5 veces las llamadas del cliente desde 8 hilos. El límite ahí es el
  programa, que usa sus 2 CPU en los tres; el gateway no llega a 2 de sus 4.

Las condiciones: gateway 9.44.0, cliente de Java 0.11.0, proveedor de JPA 0.4.0 (`lambdaorm.gateway.lazyToOne=true`),
Hibernate 7.4.18, Java 21, PostgreSQL 17. El programa tiene 2 CPU y 4 GB, el gateway y la base 4 CPU y 4 GB cada uno, en sus
propios núcleos, y 10 conexiones a la base en los dos casos. Cada resultado se comprueba contra DuckDB. Los tiempos varían
entre corridas: diferencias de menos del 20 % no dicen nada. Las consultas, la memoria, la CPU y cómo correrlo están en el
[lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java).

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

La comparación de Java está en [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java): `./start --wait` en `test/comparison/java`.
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
