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

### JPA y Hibernate {#jpa-and-hibernate}

El [proveedor de JPA](clients/java/Jpa.md) del cliente de Java a través del Data Gateway (por HTTP y por
WebSocket) contra Hibernate 7.0 directo al mismo PostgreSQL, con las mismas clases, sobre TPC-H con scale factor 1. La
mediana de 5 corridas después de calentar:

| Operación | Gateway, HTTP | Gateway, WebSocket | Pedidos al gateway | Hibernate | Sentencias de Hibernate |
| --- | ---: | ---: | ---: | ---: | ---: |
| 500 × `find` de un pedido por su id | 481,5 ms | 240,9 ms | 500 | 72–81 ms | 500 |
| JPQL: 500 pedidos de un rango de claves | 18,5 ms | 17,7 ms | 1 | 2–4 ms | 1 |
| lo mismo, y el cliente de cada uno (LAZY) | 16,7 ms | 12,3 ms | 1 | 54–65 ms | 500 |
| lo mismo, y las líneas de cada uno (LAZY) | 70,0 ms | 71,9 ms | 11 | 44–48 ms | 501 |
| JPQL con `JOIN FETCH` de las líneas | 57,6 ms | 62,6 ms | 1 | 11 ms | 1 |

Lo que muestra, para los dos lados:

- **Los viajes.** Una relación lazy a uno se lee con la consulta (1 pedido contra 500 selects), y una colección lazy
  por lotes (11 pedidos contra 501). Con una red hasta la base cada sentencia es un viaje, y la diferencia crece con la
  latencia; acá, en una máquina, 500 selects cuestan unos 50 ms.
- **Un pedido cuesta más que una sentencia.** Un `find` de a uno es alrededor de 1 ms por pedido por HTTP y 0,5 ms por
  WebSocket, contra 0,15 ms por select de Hibernate: HTTP, JSON, la autorización y el plan de λORM. Lo paga lo que lee
  de a una fila; WebSocket lo reduce a la mitad.
- **Las lecturas de muchas filas** son de 5 a 8 veces más lentas que Hibernate en el proceso: las filas viajan como
  JSON dos veces (la base → el gateway → el cliente) donde Hibernate las mapea en el proceso.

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
~25 GB). La comparación de JPA es `lab/tpch/jpa/run.sh`
(`TPCH_SF=1 DATA_GATEWAY_IMAGE=flaviorita/data-gateway:latest jpa/run.sh --runs 5`, y `--transport ws` para
WebSocket); el README del lab dice qué necesita. Ver [Labs](labs/index.md).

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
