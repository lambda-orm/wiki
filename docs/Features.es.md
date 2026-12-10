# Características {#features}

Un resumen de lo que λORM hace hoy, con enlaces a las páginas que describen cada característica.

## Fuentes {#sources}

- Bases de datos: MySQL, MariaDB, PostgreSQL, SQL Server, Oracle, MongoDB y SQLite (con sql.js, dialecto `SQLjs`).
- [Una API REST como fuente](schema/HttpSource.md): el dialecto `Http`, con OAuth2 client credentials y headers
  reenviados desde el contexto de quien llama.
- [Una API gRPC como fuente](schema/GrpcSource.md): el dialecto `Grpc`, con el `.proto` de la API y los métodos del
  AIP de Google.
- Una consulta puede involucrar varias fuentes, incluso de motores distintos; los
  [stages](schema/SchemaExample-MultiplesStages.md) deciden dónde se guarda cada entidad.
- [Motores](schema/Engines.md): en qué se diferencian (tipos, cadenas vacías, `upsert`, …).

## Lenguaje de consultas {#query-language}

- Un [lenguaje de consultas](queries/Query-Language.md) basado en expresiones lambda de JavaScript, escrito como
  código TypeScript o como string.
- [Select](queries/Select.md), [insert](queries/Insert.md), [bulk insert](queries/BulkInsert.md),
  [update](queries/Update.md) y [delete](queries/Delete.md).
- [Joins](queries/Join.md) implícitos y [agrupación](queries/Grouping.md).
- Carga anticipada de relaciones con [include](queries/Include.md), también entre bases de datos: una consulta por
  relación, nunca una por fila.
- [Consultas entre fuentes](queries/CrossSource.md): filtrar, proyectar, agrupar y ordenar por campos de relaciones
  guardadas en otras fuentes.
- [Rutas JSON, vectores y puntos](queries/JsonVectorsPoints.md): `p.meta.address.zip` y `jsonSet`;
  `cosineDistance`, `l2Distance` e `innerProduct` para la búsqueda por similitud (RAG), también en MongoDB Atlas (`$vectorSearch`); `distance` en metros, `within`
  e `inside` (un polígono) para geografía.
- [Operadores y funciones](queries/operatorsAndFunctions/OperatorsAndFunctions.md).
- [Metadatos de consultas](queries/Metadata.md): los parámetros, el modelo, las restricciones y el plan de ejecución
  de una consulta, sin ejecutarla.

## Escrituras {#writes}

- Inserciones con sus hijos (`Orders.insert().include(p => p.details)`), [bulk insert](queries/BulkInsert.md),
  `upsert`, `bulkMerge` y `bulkDelete`.
- `update` y `delete` responden la cantidad de filas afectadas: 0 significa que no se encontró, o un conflicto con el
  bloqueo optimista.
- `update().include()` de una relación compuesta guarda el agregado completo.

## Uso {#usage}

- [Ejemplos de uso](usage/Usage.md): una sola fuente, varias fuentes, CQRS y el cliente de Node.js.
- [Repositorios](usage/Repository.md), generados por `lambdaorm build` y extendidos con métodos propios.
- [Transacciones](usage/Transaction.md) entre fuentes y stages.
- [Scripts](usage/Script.md): un caso de uso completo (variables, condiciones, bucles y varias consultas) en una sola
  transacción, también a través del Data Gateway.
- [Cambios de los datos y outbox](usage/DataEvents.md): `orm.onDataChange` después de cada commit, y un outbox escrito
  en la misma transacción.
- [Comprobar las conexiones](usage/Usage.md#checking-the-connections): `orm.checkConnections()` dice al arrancar qué
  fuente no abre y por qué.
- [Consultas tipadas](usage/TypedQueries.md): consultas con nombre en el esquema y los tipos de sus resultados.

## Esquema {#schema}

- Un [esquema](schema/Schema.md) en YAML o JSON que desacopla el dominio de la infraestructura.
- [Mappings](schema/SchemaDefinition.md) entre el dominio y las bases de datos, y
  [herencia de entidades](schema/SchemaExample-Extend.md) (`extends`, de una o varias
  entidades; las abstractas en `domain.abstracts`).
- [Variables de entorno](schema/SchemaDefinition-EnvironmentVariables.md) para las conexiones y los secretos.
- Índices, claves únicas, restricciones, valores por defecto y propiedades calculadas, escritos como
  [expresiones](schema/SchemaDefinition-Expressions.md) de [3xpr](https://www.npmjs.com/package/3xpr).
- [Stages](schema/SchemaExample-MultiplesStages.md): varias infraestructuras para el mismo dominio (desarrollo,
  producción, CQRS).
- [Listeners y subscribers](schema/SchemaExample-Listener.md): se esperan (await) y se ejecutan en la transacción de la
  sentencia que los dispara.

## Control de acceso {#access-control}

- [Vistas](schema/Views.md): restringen entidades y propiedades, las enmascaran, agregan calculadas y marcan los datos
  personales (PII).
- [Roles](schema/Roles.md): qué lee y escribe cada rol de una vista, qué filas y qué propiedades; se verifica al
  construir la sentencia y se ve en `orm.plan`.
- [Contexto y filtros de filas](schema/Context.md): quién ejecuta una consulta y las filas que ve cada vista.
- El [Data Gateway](data-gateway/Security.md): usuarios con los roles de las vistas de λORM y una auditoría de cada escritura.

## Sincronización y migraciones {#synchronization-and-migrations}

- [Sincronización](schema/SchemaSynchronization.md) entre el esquema y las bases de datos:
  [push](schema/SchemaSynchronization-Push.md), [pull](schema/SchemaSynchronization-Pull.md),
  [fetch](schema/SchemaSynchronization-Fetch.md) (las diferencias, con código de salida 1 para CI),
  [introspect](schema/SchemaSynchronization-Introspect.md) e
  [incorporate](schema/SchemaSynchronization-Incorporate.md).
- Comandos de stage sobre [algunas fuentes o entidades](schema/SchemaSynchronization.md#some-sources-or-entities)
  (`sources`, `entities`); [read](schema/SchemaSynchronization-Fetch.md#read) (`lambdaorm read`): las bases de datos
  como están, con el tipo nativo, la longitud y la precisión de cada columna; fetch compara claves e índices, y responde
  cada diferencia como datos; vistas previas de [pull](schema/SchemaSynchronization-Pull.md#preview) y
  [introspect](schema/SchemaSynchronization-Introspect.md) (`dryRun`).
- [Migraciones](schema/SchemaSynchronization-Migrations.md): los cambios que pueden perder datos detienen `push` salvo
  que se permitan, cada cambio se escribe con su deshacer, y `migrate` vuelve a una versión.
- [Seed](schema/SchemaSynchronization-Seed.md): los datos con los que empieza un stage, insertados solo donde faltan.

## Rendimiento y operación {#performance-and-operations}

- [Rendimiento](Performance.md): qué hace rápido a λORM y lo que se midió en cada motor.
- Consultas compiladas una vez y guardadas en caché (como máximo 10 000 cada una, se descarta la usada hace más tiempo),
  con sus valores como parámetros.
- Includes que leen las claves de cada nivel con `IN`, unidos en tiempo lineal y ejecutados en paralelo en conexiones
  libres.
- [Pools de conexiones](schema/Engines.md#connections-and-pools) en todos los motores, y sentencias preparadas en
  PostgreSQL.
- [Inserción masiva](queries/BulkInsert.md): `unnest` en PostgreSQL, `OPENJSON` en SQL Server.
- [Lecturas grandes](queries/Select.md#large-reads): `maxRows` en cada lectura, y `orm.executeStream` en lotes con un
  cursor de la base de datos.
- [Observabilidad](schema/Observability.md): logs, métricas y trazas con OpenTelemetry.

## Herramientas y clientes {#tools-and-clients}

- La [CLI](cli/index.md) (`npm i -g @lambdaorm/cli`, comando `lambdaorm`): proyectos, generación de código,
  sincronización, importación y exportación, consultas y scripts.
- El [Data Gateway](data-gateway/index.md) (imagen Docker `flaviorita/data-gateway-node`):
    - [REST](data-gateway/Rest.md), [WebSocket](data-gateway/WebSocket.md) y [MCP](data-gateway/Mcp.md) para agentes
      de IA, con varios esquemas por instancia;
    - [usuarios y sus roles](data-gateway/Security.md), auditoría de escrituras, métricas y health checks.
- El [IDE](ide/index.md) del Data Gateway (Docker o escritorio): conexiones, explorador, formularios de entidades,
  consultas con autocompletado, diagramas y administración; sus componentes de React son
  [`@lambdaorm/ui`](ide/Embedding.md).
- [Clientes](data-gateway/Clients.md):
    - los clientes del gateway en Node, Go, Rust, C# y Java: una API por REST, WebSocket y MCP;
    - el cliente de Node.js del Data Gateway, `@lambdaorm/data-gateway-client-node` (`@lambdaorm/client` fue eliminado);
    - otros lenguajes: generar un cliente a partir del documento OpenAPI 3 del Data Gateway.
