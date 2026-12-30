# Labs {#labs}

Los labs son ejemplos completos y ejecutables de la Data Gateway: cada uno tiene su schema (`lambdaORM.yaml`), la
configuración de la gateway, un `docker-compose.yaml` con la gateway y sus bases de datos, y el código de su
aplicación, paso a paso en su README. Usan la imagen `flaviorita/data-gateway` y `dgw`; cómo se preparan está en
[Uso](../usage/Usage.md#run-the-gateway).

Los labs de cada cliente están en el repositorio [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs), con los [tests](#tests);
algunos más grandes, hechos para probar la gateway, están en el [repositorio data-gateway](#labs-of-the-data-gateway-repository).

## dgw {#dgw}

[labs/cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli): la gateway desde la línea de comandos, con [dgw](../clients/cli/index.md).

| Lab | Qué muestra |
| --- | --- |
| [01-simple](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple) | Los comandos de `dgw`; un schema servido por la gateway; un bulk insert desde un archivo; exportar e importar. |
| [02-extend-model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) | Entidades que extienden otras abstractas; consultas desde `dgw`: filtros, includes, proyecciones y agrupaciones. |
| [03-two-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages) | Dos fuentes con mappings distintos y dos stages (`--stage`); exportar un stage e importarlo en otro. |
| [04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) | Un stage cuyas entidades están en bases distintas; `dgw plan` muestra qué base ejecuta cada parte de una consulta. |
| [05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind) | La base Northwind: tablas y columnas con espacios, claves compuestas; consultas con `--var` y `-o table`. |
| [06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) | Northwind en MariaDB, PostgreSQL y MongoDB: consultas que leen de varias a la vez. |
| [07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages) | Varias fuentes y varios stages: la misma consulta da el mismo resultado en una fuente o en varias. |
| [08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) | [CQRS](../usage/Cqrs.md): los stages `default`, `insights` y `cqrs`, y un listener que mantiene `insights` al día. |
| [09-client](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/09-client) | La gateway como servicio (REST, WebSocket, MCP): consultas, planes, modelos y restricciones desde `dgw` y `curl`. |
| [10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) | `dgw read` y `dgw fetch`: lo que tiene una base, y en qué difiere del schema. |
| [11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) | `dgw pull`: lo que tiene una base, llevado al schema. |
| [12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) | `dgw introspect`: las entidades de un JSON en el schema, y sus tablas. |
| [13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) | `dgw incorporate`: entidades, tablas y datos de un JSON en un solo comando. |

## Los clientes {#clients}

Los labs de los clientes son los mismos en cada lenguaje: [Node.js](../clients/node/index.md), [Java](../clients/java/index.md)
(y Kotlin, con el cliente de Java), [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md)
y [Rust](../clients/rust/index.md). Cada uno se conecta a la gateway con su cliente y usa el código que `dgw build` escribe
para su lenguaje.

| Lab | Qué muestra | Node.js | Java | Kotlin | C# | Python | Go | Rust |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01-basic | Servir un schema, el modelo con `dgw build` y una primera consulta con el cliente. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic) |
| 02-queries | Varias consultas: includes, campos, orden, páginas y agrupaciones. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries) |
| 03-repository | Los repositorios de `dgw build`: insertar una entidad con sus relaciones, obtenerla, actualizarla, borrarla. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository) |
| 04-repository-query | Consultas construidas desde un repositorio por sus cláusulas: un bulk insert, un filtro, una proyección, un orden. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/04-repository-query) |
| 05-transaction | Varias escrituras en una [transacción](../usage/Transaction.md), con un [script](../usage/Script.md); un script que falla no deja nada escrito. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction) |
| 06-typed-query | [Consultas tipadas](../usage/TypedQueries.md): construidas con el modelo, comprobadas por el compilador; los valores van como variables. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query) |
| 10-fetch | La administración desde la aplicación: la estructura de una base, y en qué difiere del schema. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch) |
| 11-pull | El comando `pull` desde la aplicación: su vista previa y su job. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull) |
| 12-introspect | El comando `introspect` desde la aplicación: las entidades de unos datos en el schema. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect) |
| 13-incorporate | El comando `incorporate` desde la aplicación: entidades, tablas y datos, luego consultados. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate) |

Java tiene además dos labs de JPA:

- [JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): Jakarta Persistence 3.2 con el proveedor de la Data Gateway en lugar de Hibernate y JDBC; `dgw build -l java --jpa` escribe las entidades.
- [Spring Data JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa): una aplicación Spring Boot con `JpaRepository`, consultas derivadas y `@Transactional` sobre la gateway, con el starter de su proveedor.

## Tests {#tests}

La carpeta [test](https://github.com/lambda-orm/data-gateway-labs/tree/main/test) de data-gateway-labs tiene las pruebas automáticas de la gateway. Cada una se ejecuta en Docker con
un comando, por sí sola, y deja un informe: también sirven de labs para ver la gateway con tu motor o tu lenguaje.

```sh
./test/dialects/postgres/start --wait     # un test, unos 30 segundos
./test/all                                # los dialectos y los clientes, con un resumen: cerca de una hora
```

Solo necesitan Docker con Compose, `bash` y `flock` (Linux). [Los casos](https://github.com/lambda-orm/data-gateway-labs/blob/main/test/CASES.md) dice qué ejecuta cada uno y qué tiene que responder.

### Los motores {#tests-engines}

[test/dialects](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects): los mismos 78 casos en 22 motores de base de datos.

| Motor | Qué comprueba |
| --- | --- |
| [PostgreSQL 17](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/postgres) | la referencia de los motores relacionales |
| [MySQL 8.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mysql) | sus tipos, y como máximo 65 535 parámetros por sentencia |
| [MariaDB 11.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mariadb) | que responde lo mismo que MySQL, con su propio dialecto |
| [SQL Server 2022](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/sqlserver) | su paginado, sus tipos y sus errores |
| [Oracle 23ai Free](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/oracle) | sus nombres reservados, sus fechas, y un texto vacío que es un null |
| [MongoDB 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mongodb) | las consultas como pipelines de agregación, las relaciones como `$lookup`, y las transacciones |
| [TimescaleDB](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/timescaledb) | que la extensión no cambia nada de lo que funciona en PostgreSQL |
| [Greenplum 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/greenplum) | el protocolo de PostgreSQL en un motor distribuido, que no comprueba las claves foráneas |
| [CrateDB 5.10](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/cratedb) | el protocolo de PostgreSQL sin transacciones, y escrituras que se leen un segundo después |
| [H2 2.3](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/h2) | el protocolo de PostgreSQL en un motor de Java |
| [libSQL](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/libsql) | el dialecto de SQLite por HTTP, con su límite en el tamaño de una respuesta |
| [FerretDB 2.1](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/ferretdb) | el protocolo de MongoDB sobre PostgreSQL |
| [Redis 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/redis) | que λORM filtra, ordena y agrega por su cuenta en un motor clave-valor |
| [Valkey 8](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/valkey) | que responde lo mismo que Redis |
| [etcd 3.5](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/etcd) | lo mismo en el motor clave-valor de Kubernetes |
| [CouchDB 3.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/couchdb) | documentos por HTTP, con sus revisiones |
| [Couchbase 7.6](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/couchbase) | documentos en un keyspace, por su servicio de consultas |
| [Elasticsearch 8.17](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/elasticsearch) | un índice de búsqueda como base de datos: su mapping y su refresh |
| [OpenSearch 2.18](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/opensearch) | que responde lo mismo que Elasticsearch |
| [Solr 9.7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/solr) | un core de búsqueda: su esquema y sus commits |
| [DynamoDB (dynamodb-local)](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/dynamodb) | tablas por clave, con la versión que AWS da para desarrollar |
| [Azure Cosmos DB (emulador)](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/cosmosdb) | documentos en un contenedor, con su emulador |

### Los lenguajes {#tests-languages}

| Test | Qué muestra | dgw | Node.js | Java | JPA | Kotlin | C# | Python | Go | Rust |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [clients](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients) | los 78 casos con cada cliente: todos dan el mismo resultado | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/dgw) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/node) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/java) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/java-jpa) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/kotlin) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/csharp) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/python) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/go) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/rust) |
| [performance](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance) | consultas grandes, hasta un millón de filas: el tiempo, la memoria y la CPU de cada lenguaje | — | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/node) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/java-client) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/java-jpa) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/kotlin) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/csharp) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/python) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/go) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/rust) |

### La comparación con otros ORM {#tests-comparison}

[test/comparison](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison): las mismas consultas con λORM y con los ORM de cada lenguaje. Los resultados están en
[Rendimiento](../Performance.md) y en la comparación de cada cliente.

| Lab | Contra | Resultados |
| --- | --- | --- |
| [Java](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java) | Hibernate, y el proveedor de JPA de la gateway | [comparación](../clients/java/Comparison.md) |
| [Java, escrituras](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java-writes) | las escrituras con el cliente, con JPA y con Hibernate | [comparación](../clients/java/Comparison.md) |
| [Node.js](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node) | Prisma, TypeORM | [comparación](../clients/node/Comparison.md) |
| [Python](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/python) | SQLAlchemy | [comparación](../clients/python/Comparison.md) |
| [C#](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp) | EF Core | [comparación](../clients/csharp/Comparison.md) |
| [Go](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/go) | GORM | [comparación](../clients/go/Comparison.md) |
| [Rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust) | Diesel, SeaORM | [comparación](../clients/rust/Comparison.md) |
| [Rust, λORM dentro del programa](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust-direct) | λORM como ORM de Rust, sin la gateway | [comparación](../clients/rust/Comparison.md) |

### Concurrencia {#tests-concurrency}

[test/concurrency](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency): muchas llamadas a la vez contra una o varias réplicas, detrás de un balanceador.

| Lab | Qué muestra |
| --- | --- |
| [load](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/load) | una réplica con cada vez más llamadas a la vez: cuánto responde bien |
| [scale](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/scale) | la misma carga con 1, 2 y 4 réplicas: cuánto más responden |
| [elastic](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/elastic) | con una carga constante, se agregan, se quitan y se matan réplicas: la gateway cambia de tamaño sin parar |
| [consistency](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/consistency) | escrituras a la vez sobre los mismos datos, desde 3 réplicas: nada se pierde ni se duplica |

## Labs del repositorio data-gateway {#labs-of-the-data-gateway-repository}

El [repositorio data-gateway](https://github.com/lambda-orm/data-gateway) tiene labs más grandes en `lab/`, hechos
para probar y medir la gateway mientras se desarrolla. Se ejecutan desde una copia de ese repositorio, no solo con los
paquetes publicados; algunos README están en español.

- **[TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch)** (`lab/tpch`): TPC-H con factor de escala 10 en PostgreSQL 17 (60 millones de líneas): λORM en streaming hasta
  60 millones de filas, vigilando la memoria y el pool, y la gateway con el IDE y Grafana (`npm run stress`,
  `npm run ide`). Su gateway se compila desde el código del repositorio, con las crates de λORM de crates.io (el
  primer arranque tarda unos minutos); su comparación con JPA (`jpa/run.sh`) usa la imagen
  `flaviorita/data-gateway:latest`. [Su configuración](https://github.com/lambda-orm/data-gateway-lab-tpch-config) es un ejemplo de una guardada en un
  [repositorio](../data-gateway/Configuration.md#repository): los ajustes de la gateway, el schema y el workbench.
- **[Ilusor](https://github.com/lambda-orm/data-gateway/tree/main/lab/ilusor)** (`lab/ilusor`): La gateway (`flaviorita/data-gateway:9.38.2`) y el IDE (construido desde el código al arrancar) sobre
  las bases de Ilusor Cloud, con su schema, vistas, roles y usuarios, más observabilidad (Prometheus, OpenTelemetry,
  Tempo, Loki, Grafana) y pruebas de rendimiento. Necesita las bases de Ilusor Cloud: sin ellas no se puede ejecutar.
- **[neondatabase](https://github.com/lambda-orm/data-gateway/tree/main/lab/neondatabase)** (`lab/neondatabase`): La gateway (`flaviorita/data-gateway` 9.38.2) y el IDE (`flaviorita/data-gateway-ide` 1.38.1) en
  Kubernetes con Helm, sobre PostgreSQL con la base `employees` de Neon, con la infraestructura creada con Terraform y
  Ansible. **En construcción**: hoy funcionan el lab en Docker y su destino `k3s`; los destinos de Azure están
  planificados.
- **[Spring JPA](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa)** (`lab/spring-jpa`): Una tienda de Spring Boot 3.5 con Spring Data JPA ejecutada sin cambios sobre el proveedor
  JPA de la gateway y sobre Hibernate, contra el mismo PostgreSQL, con un informe lado a lado (`lab/spring-jpa/run.sh`).
  Necesita el proveedor instalado desde el repositorio (`client-java`); la gateway es `flaviorita/data-gateway:latest`
  (`DATA_GATEWAY_IMAGE` para otro tag).
- **[Concurrencia](https://github.com/lambda-orm/data-gateway/tree/main/lab/concurrency)** (`lab/concurrency`): Muchas consultas distintas a la vez contra la gateway de una imagen, cada vez más, hasta donde deja de
  responder bien, sobre una tienda con su propio PostgreSQL. También acepta consultas propias (`./lab.sh up`,
  `./lab.sh run`). Necesita Docker, Node.js y Rust.
- **[RNAcentral](https://github.com/lambda-orm/data-gateway/tree/main/lab/rnacentral)** (`lab/rnacentral`): La gateway y el IDE sobre una base pública real, el PostgreSQL de RNAcentral (EMBL-EBI), solo de
  lectura: para probar el [asistente del IDE](../ide/SourceWizard.md) que toma las entidades de una base, con un usuario
  para cada rol (`lab/rnacentral/lab.sh start`). Necesita acceso a internet.
- **[Dos gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways)** (`lab/two-gateways`): La gateway en Rust (`flaviorita/data-gateway:9.38.2`) y la anterior en Node.js lado a lado, sobre la
  misma Northwind, y un IDE con una conexión a cada una.
