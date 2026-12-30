# Características {#features}

Un resumen de lo que el Data Gateway hace hoy (gateway 9.51.0), con enlaces a las páginas que describen cada
característica. El Data Gateway y λORM, su motor, están escritos en Rust: un binario en una imagen de Docker. Lo que
todavía no está disponible está al [final](#not-yet).

## Transportes y APIs {#transports-and-apis}

- [REST](data-gateway/Rest.md) con su documento OpenAPI (`/openapi.json`) y Swagger UI (`/doc`): consultas, scripts,
  consultas con nombre, el esquema y sus elementos, los stages; una lectura como JSON con un `ETag`, o
  [en streaming como NDJSON](data-gateway/Rest.md#streaming).
- [WebSocket](data-gateway/WebSocket.md): JSON-RPC 2.0, los mismos métodos, `query.stream` con cancelación, y las
  notificaciones del gateway (`schema.statusChanged`, `workspace.changed`).
- [Suscripciones](data-gateway/Changes.md#subscriptions) a los cambios de los datos, por WebSocket y SSE: las claves
  escritas en una entidad, o el resultado nuevo de una consulta cuando cambia, solo lo que ve el rol de quien se
  suscribió.
- [MCP](data-gateway/Mcp.md) para agentes de IA (Streamable HTTP, el HTTP+SSE anterior, y por WebSocket): cada
  operación de un esquema es una herramienta, con el dominio en sus descripciones; la
  [administración](data-gateway/Admin.md) tiene un MCP propio, cuyas herramientas que escriben están apagadas por
  defecto.
- [Archivos de propiedades](data-gateway/Rest.md#files): URLs firmadas para S3 (AWS, MinIO, R2…) y Azure Blob, para
  subir y leer un archivo directo desde el almacenamiento.
- [Varios esquemas por instancia](data-gateway/Configuration.md), cada uno en su propia ruta, con sus propias variables
  y conexiones; un esquema único puede estar en la raíz.
- [Las filas de una consulta a archivos](data-gateway/Rest.md#exports) de un storage del gateway (una carpeta, un FTP o
  un S3): JSON Lines, divididas, comprimidas y cifradas.
- Cada [transporte](data-gateway/Transports.md) en su propio puerto, que puede salir de una variable: un transporte sin
  puerto no se expone.

## Seguridad {#security}

- [Autenticación](data-gateway/Security.md#authentication): API keys, Bearer, Basic (contraseñas como hashes scrypt), y
  los [tokens de un proveedor de identidad](data-gateway/Security.md#jwt) (JWT, descubrimiento OIDC, JWKS); global, por
  transporte o por esquema.
- [Usuarios y sus roles](data-gateway/Security.md#roles): en cada esquema, un rol de una view de λORM (entidades,
  propiedades, filas); el gateway agrega sus [acciones](data-gateway/Security.md#permissions) (`script`,
  `transaction`, `call`, `stage.export`, `stage.import`, `ddl`, las secciones del esquema).
- [Límites por rol](data-gateway/Security.md#roles): las filas de una lectura, las que suma con sus includes, el tamaño de
  una respuesta, las consultas por minuto y el tiempo de una consulta.
- [Las claves del contexto que elige un cliente](data-gateway/Security.md#context) (`options.context`), comprobadas por
  una consulta del esquema.
- [Usuarios y roles](data-gateway/Admin.md#roles) gestionados desde la administración, sobre los de la configuración,
  con cada cambio registrado (quién, cuándo, antes, después, por qué).
- [Sesiones](data-gateway/Transports.md#sessions) de `management` guardadas en el estado del gateway (SQLite por
  defecto, o una base compartida por sus réplicas), así sobreviven a un reinicio.
- Errores de las bases de datos con una `category` que es la misma en todos los motores (`unique`, `foreign_key`,
  `not_null`, `deadlock`, `query_timeout`…), y la entidad y la acción que fallaron.

## Administración {#administration}

- [Workspaces](data-gateway/Admin.md) creados, editados y eliminados desde el [IDE](ide/Administration.md) o `dgw`: el
  `lambdaORM.yaml` como YAML o elemento por elemento (se conservan sus comentarios, orden y estilo), las variables de
  su `.env`; el esquema se recarga sin reiniciar.
- Los comandos de λORM (`push`, `pull`, `fetch`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`,
  `seed`, `test`) como jobs, cada uno ejecutando solo lo que mostró su vista previa.
- El código de un dominio para los clientes: Node, Java (también con las anotaciones de JPA), Kotlin, C#, Python, Go y
  Rust (`dgw build -l <lenguaje>`).
- [Un source agregado paso a paso](ide/SourceWizard.md): desde la base de datos de un
  [producto conocido](schema/KnownSchemas.md) (411: Keycloak, Grafana, Odoo…), cualquier otra base de datos, o una API
  REST con su documento OpenAPI, eligiendo sus entidades y propiedades. Algunos productos traen datos de ejemplo, y
  otros son fuentes públicas, listas para consultar.
- [Backups](data-gateway/Rest.md#backups) de un source o de un [stage](data-gateway/Rest.md#stage-backups) entero, a un
  [storage](data-gateway/Configuration.md#storages): se detienen y se reanudan, van comprimidos, cifrados y firmados, y
  se restauran en el mismo source o en otro.
- Los [settings del gateway](data-gateway/Admin.md#settings): su configuración, que se ve, se cambia y se guarda en un
  repositorio git.
- Las conexiones de las fuentes probadas antes de guardarlas, y la estructura de las bases de datos tal como λORM la
  lee.
- El [historial de un esquema](data-gateway/Admin.md#history): cada cambio de la administración, con quién, antes,
  después y su JSON Patch.
- Los [proyectos de la aplicación](data-gateway/Admin.md#projects): sus archivos y sus elementos (consultas, scripts,
  funciones…); una función o un script se guarda solo si pasan sus tests.
- El [workbench](data-gateway/Admin.md#workbench) de cada workspace (proyectos, carpetas, consultas, scripts, diagramas,
  paneles, tests de performance), y el estado del IDE de cada usuario, guardados por el gateway.

## Operación {#operations}

- Un binario en la imagen de Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), con
  el cliente de Oracle adentro; la configuración montada, nunca incluida en la imagen.
- [Los secretos del despliegue](data-gateway/Configuration.md#secrets) en una carpeta: una contraseña que rota se usa
  sin reiniciar.
- [Sondas de salud](data-gateway/Operations.md) para Kubernetes.
- [OpenTelemetry](data-gateway/Operations.md#opentelemetry): trazas, métricas (por OTLP y en `/metrics` para Prometheus)
  y logs, con las variables estándar `OTEL_*`; la traza de quien llama (`traceparent`) continúa en el gateway y en λORM.
- [La auditoría de las escrituras](data-gateway/Security.md#audit): una línea JSON por cada una, con quién, qué y su
  traza.
- [La traza de una ejecución](data-gateway/Rest.md#trace) (`options.trace`): lo que λORM hizo para una consulta, como
  un árbol de spans con sus tiempos (su compilación, las conexiones, cada sentencia y sus includes).
- Una sección de la configuración que todavía no soporta se advierte al arrancar, nunca se ignora en silencio.

## Fuentes {#sources}

- Todos los [dialectos de λORM](schema/Engines.md#dialects), por tipo:
  - SQL relacional (servidor): MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, DB2\*, DB2zOS\*, DB2iSeries\*, Informix\*, Firebird\*, MaxDB\*, Virtuoso\*, CrateDB
  - SQL relacional en la nube: AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW
  - Analíticas / data warehouse: Greenplum, Exasol\*, Vertica\*, Teradata\*, SapHana\*, Netezza\*, Databricks\*, Ocient\*, Kylin\*
  - Embebidas: SQLite (alias SqlLite), SQLjs, LibSQL, H2, HSQLDB\*, Derby\*, Access\*, Dbf\*
  - Columnares distribuidas (CQL): Cassandra\*, ScyllaDB\*
  - Series temporales, con SQL: TimescaleDB, GreptimeDB, DolphinDB\*
  - Series temporales, por HTTP: InfluxDB, TDengine, Machbase, IoTDB, TimechoDB, Timestream\*
  - Documentos, con el protocolo de MongoDB: MongoDB, FerretDB, CosmosDB\* (su API de MongoDB)
  - Documentos, por HTTP: CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB
  - Clave-valor: Redis, Valkey, Etcd
  - Búsqueda de texto: Elasticsearch, OpenSearch, Solr
  - APIs: Http (REST), Grpc
  - \* En desarrollo: ver [el estado de cada dialecto](schema/Engines.md#dialects).
- [Una API REST como fuente](schema/HttpSource.md): el dialecto `Http`, con OAuth2 client credentials y cabeceras
  reenviadas desde el contexto de quien llama.
- [Una API gRPC como fuente](schema/GrpcSource.md): el dialecto `Grpc`, con el `.proto` de la API y los métodos de la
  AIP de Google.
- Una consulta puede abarcar varias fuentes, incluso de motores distintos; los
  [stages](schema/SchemaExample-MultiplesStages.md) deciden dónde se guarda cada entidad.
- [Motores](schema/Engines.md): qué cambia entre ellos (tipos, cadenas vacías, `upsert`, …).

## Lenguaje de consultas {#query-language}

- Un [lenguaje de consultas](queries/Query-Language.md) basado en expresiones lambda de JavaScript, el mismo texto en
  todos los canales.
- [Select](queries/Select.md), [insert](queries/Insert.md), [bulk insert](queries/BulkInsert.md),
  [update](queries/Update.md) y [delete](queries/Delete.md).
- [Joins](queries/Join.md) y [agrupación](queries/Grouping.md) implícitos.
- Carga anticipada de relaciones con [include](queries/Include.md), también entre bases de datos: una consulta por
  relación, nunca una por fila.
- [Consultas entre fuentes](queries/CrossSource.md): filtrar, mapear, agrupar y ordenar por campos de relaciones
  guardadas en otras fuentes.
- [Rutas JSON, vectores y puntos](queries/JsonVectorsPoints.md): `p.meta.address.zip` y `jsonSet`; `cosineDistance`,
  `l2Distance` e `innerProduct` para búsqueda por similitud (RAG); `distance`, `within` e `inside` para geografía.
- [Operadores y funciones](queries/operatorsAndFunctions/OperatorsAndFunctions.md).
- [Metadatos de una consulta](queries/Metadata.md): los parámetros, el modelo, las restricciones y el plan de ejecución
  de una consulta, sin ejecutarla; y su [metadata](data-gateway/Rest.md#metadata) completa (la source, el mapping y la
  tabla de cada sentencia, sus cláusulas como se escribieron y como se resolvieron, los filtros del mapping y de la
  view, cómo se lee y se escribe cada campo), con la acción `metadata.read`.

## Escrituras y transacciones {#writes-and-transactions}

- Inserts con sus hijos (`Orders.insert().include(p => p.details)`), [bulk insert](queries/BulkInsert.md), `upsert`,
  `bulkMerge` y `bulkDelete`.
- `update` y `delete` responden la cantidad de filas afectadas: 0 significa no encontrado, o un conflicto con bloqueo
  optimista.
- `update().include()` de una relación compuesta guarda el agregado completo.
- [Scripts](usage/Script.md): un caso de uso entero (variables, condiciones, bucles y varias consultas) en una
  transacción y una llamada.
- [Transacciones interactivas](usage/Transaction.md): begin, varias peticiones, commit o rollback, con límites de tiempo
  y cantidad.
- Los procedimientos y funciones de las bases de datos que el esquema declara, llamados por su nombre.

## Esquema {#schema}

- Un [esquema](schema/Schema.md) en YAML o JSON que desacopla el dominio de la infraestructura.
- [Mappings](schema/SchemaDefinition.md) entre el dominio y las bases de datos, y
  [herencia de entidades](schema/SchemaExample-Extend.md) (`extends`, de una o varias entidades; las abstractas en
  `domain.abstracts`).
- [Variables de entorno](schema/SchemaDefinition-EnvironmentVariables.md) para conexiones y secretos.
- Índices, claves únicas, restricciones, valores por defecto y propiedades calculadas, escritos como
  [expresiones](schema/SchemaDefinition-Expressions.md).
- [Stages](schema/SchemaExample-MultiplesStages.md): varias infraestructuras para el mismo dominio (desarrollo,
  producción, CQRS).
- [Listeners](schema/SchemaExample-Listener.md), ejecutados en la transacción de la sentencia que los dispara.
- [Aplicación](schema/SchemaDefinition-Application.md): proyectos con consultas con nombre, scripts y funciones.

## Control de acceso {#access-control}

- [Views](schema/Views.md): restringen entidades y propiedades, las enmascaran, agregan calculadas, marcan datos
  personales (PII).
- [Roles](schema/Roles.md): qué lee y escribe cada rol de una view, qué filas y qué propiedades; se verifica al
  construir la sentencia, y se ve en su plan.
- [Contexto y filtros de filas](schema/Context.md): quién ejecuta una consulta, y las filas que ve cada view.

## Sincronización y migraciones {#synchronization-and-migrations}

- [Sincronización](schema/SchemaSynchronization.md) entre el esquema y las bases de datos:
  [push](schema/SchemaSynchronization-Push.md), [pull](schema/SchemaSynchronization-Pull.md),
  [fetch](schema/SchemaSynchronization-Fetch.md) (la deriva), [introspect](schema/SchemaSynchronization-Introspect.md)
  e [incorporate](schema/SchemaSynchronization-Incorporate.md), desde el IDE o `dgw`, cada uno con su vista previa.
- Comandos de stage sobre [algunas fuentes o entidades](schema/SchemaSynchronization.md#some-sources-or-entities).
- [Migraciones](schema/SchemaSynchronization-Migrations.md): los cambios que pueden perder datos detienen `push` salvo
  que se permitan, cada cambio se escribe con su deshacer, y `migrate` vuelve a una versión.
- [Seed](schema/SchemaSynchronization-Seed.md): los datos con los que empieza un stage, insertados solo donde faltan.

## Rendimiento {#performance}

- [Rendimiento](Performance.md): qué lo hace rápido y qué se midió.
- Consultas compiladas una vez y cacheadas, con sus valores como parámetros.
- Includes que leen las claves de cada nivel con `IN`; las lecturas de un nivel repartidas en varias conexiones, y
  decodificadas en otros núcleos.
- Pools de conexiones en todos los motores; lecturas en streaming, con la memoria de un lote.

## Herramientas y clientes {#tools-and-clients}

- El [IDE](ide/index.md) del Data Gateway, en un navegador (Docker) o como [aplicación de escritorio](ide/Download.md):
  conexiones, explorador, formularios de entidades, consultas con autocompletado, el asistente de consultas, el
  asistente de un source nuevo, diagramas y administración; sus componentes de React son
  [`@lambdaorm/ui`](ide/Embedding.md).
- [`dgw`](clients/cli/index.md), la línea de comandos: consultas, scripts, el esquema, los comandos de un stage y el código
  de un dominio, para terminales y pipelines.
- [Clientes](clients/index.md) en Node.js, Java, C#, Python, Go y Rust: una API sobre REST, WebSocket y MCP,
  repositorios, consultas tipadas y transacciones; en Java además dos proveedores de JPA (3.1 y 3.2) y los starters de
  Spring Boot.
- Cualquier otro lenguaje: el documento OpenAPI del gateway.

## Todavía no disponible {#not-yet}

El gateway todavía no hace esto: ejecuciones encoladas (Kafka) y la entrega del outbox, escrituras que esperan a una
persona, la caché de resultados, los límites de tasa por dirección, MCP con estado y las réplicas juntas (Valkey). Una
ejecución encolada o una aprobación se responden con `501` ([Todavía no
disponible](data-gateway/Comparison.md#not-yet)).
