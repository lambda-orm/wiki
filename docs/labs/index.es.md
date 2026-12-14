# Labs {#labs}

Los labs son ejemplos completos y ejecutables de la Data Gateway: cada uno tiene su schema (`lambdaORM.yaml`), la
configuración de la gateway, un `docker-compose.yaml` con la gateway y sus bases de datos, y el código de su
aplicación, paso a paso en su README. Usan la imagen `flaviorita/data-gateway` y `dgw`; cómo se preparan está en
[Uso](../usage/Usage.md#run-the-gateway).

Los labs de cada cliente están en el repositorio [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs);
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

## Labs del repositorio data-gateway {#labs-of-the-data-gateway-repository}

El [repositorio data-gateway](https://github.com/lambda-orm/data-gateway) tiene labs más grandes en `lab/`, hechos
para probar y medir la gateway mientras se desarrolla. Se ejecutan desde una copia de ese repositorio, no solo con los
paquetes publicados; algunos README están en español.

- **[TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch)** (`lab/tpch`): TPC-H con factor de escala 10 en PostgreSQL 17 (60 millones de líneas): λORM en streaming hasta
  60 millones de filas, vigilando la memoria y el pool; y la gateway de Node y la de Rust lado a lado, con el IDE y
  Grafana (`npm run stress`, `npm run ide`). Sus pruebas de estrés usan `@lambdaorm/lib`, y su gateway de Rust se
  compila desde el código, lo que necesita el código del motor de λORM (no público).
- **[Ilusor](https://github.com/lambda-orm/data-gateway/tree/main/lab/ilusor)** (`lab/ilusor`): La gateway y el IDE sobre las bases de Ilusor Cloud, con su schema, vistas, roles y usuarios, más
  observabilidad (Prometheus, OpenTelemetry, Tempo, Loki, Grafana) y pruebas de rendimiento. Necesita las bases de
  Ilusor Cloud: sin ellas no se puede ejecutar.
- **[neondatabase](https://github.com/lambda-orm/data-gateway/tree/main/lab/neondatabase)** (`lab/neondatabase`): La gateway y el IDE en Kubernetes con Helm, sobre PostgreSQL con la base `employees`
  de Neon, con la infraestructura creada con Terraform y Ansible. **En construcción**: hoy funcionan el lab en Docker y
  su destino `k3s`; los destinos de Azure están planificados.
- **[Spring JPA](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa)** (`lab/spring-jpa`): Una tienda de Spring Boot 3.5 con Spring Data JPA ejecutada sin cambios sobre el proveedor
  JPA de la gateway y sobre Hibernate, contra el mismo PostgreSQL, con un informe lado a lado (`lab/spring-jpa/run.sh`).
  Necesita el proveedor instalado desde el repositorio (`client-java`).
- **[Dos gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways)** (`lab/two-gateways`): La gateway de Node y la de Rust sobre el mismo Northwind, con una sola configuración,
  cada una en sus puertos, y un IDE conectado a las dos. Fija imágenes anteriores (gateway 9.0.1, gateway de Node 8.3.0,
  IDE 1.13.2): la gateway de Node está archivada.

!!! note
    Los labs de `@lambdaorm/lib` y del comando `lambdaorm`
    ([lambdaorm-labs](https://github.com/lambda-orm/lambdaorm-labs)) son de la librería de Node, deprecada: los labs de
    arriba son sus versiones sobre la Data Gateway.
