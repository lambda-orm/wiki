# Motores de base de datos {#engines}

Esta página enumera las diferencias entre los motores de base de datos que soporta λORM. Léela cuando elijas un motor, cuando pases un modelo de un motor a otro o cuando ejecutes el mismo modelo en varios motores.

Una fuente de un esquema puede ser de cualquier dialecto de λORM: la [lista](#dialects), agrupada por tipo, está
abajo. Los detalles de esta página son de los motores que comprueban las pruebas de integración de λORM: PostgreSQL 16,
MySQL 8.4, MariaDB 11.4, SQL Server 2022, Oracle 23 Free y MongoDB 7, y SQLite (dialecto `SQLjs`, en el proceso del
gateway). El mismo modelo da los mismos resultados en todos los motores, salvo por las diferencias de abajo.

Los drivers están dentro del gateway (la imagen `flaviorita/data-gateway`): una aplicación no instala más que un [cliente](../clients/index.md). Las fuentes Oracle necesitan el Instant Client de Oracle, que la imagen tiene. MongoDB Atlas da además `$vectorSearch`.

Una API REST también puede ser una fuente, con el dialecto `Http`: ver [Una API REST como fuente](HttpSource.md). Y una API gRPC, con el dialecto `Grpc`: ver [Una API gRPC como fuente](GrpcSource.md). Y un servidor MCP, con el dialecto `Mcp`: ver [Un servidor MCP como fuente](McpSource.md).

## Dialectos {#dialects}

El valor de `dialect` de una [fuente](SchemaDefinition.md), por tipo:

| Tipo | Dialectos |
| --- | --- |
| SQL relacional (servidor) | MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, DB2, DB2zOS, DB2iSeries, Informix, Firebird, MaxDB, Virtuoso, CrateDB |
| SQL relacional en la nube | AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW |
| Analíticas / data warehouse | Greenplum, Exasol, Vertica, Teradata, SapHana, Netezza, Databricks, Ocient, Kylin |
| Embebidas | SQLite (alias SqlLite), SQLjs, LibSQL, H2, HSQLDB, Derby, Access, Dbf |
| Columnares distribuidas (CQL) | Cassandra, ScyllaDB |
| Series temporales, con SQL | TimescaleDB, GreptimeDB, DolphinDB |
| Series temporales, por HTTP | InfluxDB, TDengine, Machbase, IoTDB, TimechoDB, Timestream |
| Documentos, con el protocolo de MongoDB | MongoDB, FerretDB, CosmosDB (su API de MongoDB) |
| Documentos, por HTTP | CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB |
| Clave-valor | Redis, Valkey, Etcd |
| Búsqueda de texto | Elasticsearch, OpenSearch, Solr |
| APIs | Http (REST), Grpc, Mcp (las tools de un servidor MCP) |

## Qué está probado {#tested}

Todos los dialectos construyen sus consultas, pero no todos se han probado en el mismo grado contra el motor real:

1. **En las pruebas de integración de λORM**, los de esta página: PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, MongoDB
   y SQLite.
2. **Ejecutados contra el motor real** el 13 de diciembre de 2026, con las versiones de la tabla. El escenario *tienda*
   crea las tablas, escribe en bloque, lee con un filtro y un include, agrupa, actualiza y borra; el de *lecturas* es de
   sensores, para las series temporales.
3. **El resto**: DB2, Informix, Firebird, MaxDB, Exasol, Vertica, Teradata, SapHana, Netezza, Databricks, Ocient, Kylin,
   HSQLDB, Derby, Access, Dbf, DolphinDB, TimechoDB, Timestream y `CosmosDB` con su API de MongoDB todavía no tienen un
   resultado publicado con la versión actual. Aurora, Cloud SQL y Oracle ADW usan el dialecto de PostgreSQL, MySQL y Oracle, pero no se
   ejecutaron en el servicio de la nube. Prueba el tuyo con tus consultas antes de producción, y cuéntanos cómo fue en un
   [issue](https://github.com/lambda-orm/data-gateway/issues).

Se están preparando laboratorios que prueban los motores, con su rendimiento, y se publicarán en
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs).

| Dialecto | Versión | Escenario |
| --- | --- | --- |
| H2 | 2.3.232 | tienda |
| CrateDB | 5.10 | tienda |
| Greenplum | 7.1 | tienda |
| Virtuoso | 7.2 | tienda |
| LibSQL | libsql-server | tienda |
| Cassandra, ScyllaDB | 5.0, 6.2 | tienda, sin grupos |
| TimescaleDB | PostgreSQL 16 | tienda |
| GreptimeDB | 0.12 | lecturas, sin update |
| InfluxDB | 3 Core | lecturas, sin delete |
| TDengine | 3.3 | lecturas |
| Machbase | Neo 8.0 | lecturas, sin update ni delete |
| IoTDB | 2.0.5 | lecturas |
| FerretDB | 2.1 | tienda |
| CouchDB | 3.4 | tienda |
| Couchbase | Community 7.6 | tienda |
| CosmosDBNoSQL | el emulador para Linux | tienda |
| DynamoDB | DynamoDB Local 2.5 | tienda |
| Redis, Valkey | 7, 8 (también Redis Cluster y Sentinel) | tienda |
| Etcd | 3.5 | tienda |
| Elasticsearch | 8.17 | tienda |
| OpenSearch | 2.18 | tienda |
| Solr | 9.7 | tienda |

## Resumen {#summary}

| | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | SQLite (SQLjs) | MongoDB |
| --- | --- | --- | --- | --- | --- | --- |
| string sin `length` | `TEXT` | `VARCHAR(80)` | `VARCHAR(80)` | `VARCHAR2(80)` | `VARCHAR(80)` | — |
| `json` | `JSONB` | `JSON` | `NVARCHAR(MAX)` | `CLOB` | `JSON` (texto) | nativo |
| `text` | `TEXT` | `TEXT` | `TEXT` | `CLOB` | `TEXT` | string |
| `point` | `geography` (PostGIS) | `POINT` | `geography` | `SDO_GEOMETRY` (Spatial) | `TEXT`, sin funciones geográficas | GeoJSON |
| `vector` | `vector` (pgvector) | solo MariaDB 11.7 | SQL Server 2025 | Oracle 23ai | no | Atlas (`$vectorSearch`) |
| `''` (cadena vacía) | `''` | `''` | `''` | **NULL** | `''` | `''` |
| `upsert()` | sí | sí | sí (`MERGE`) | sí (`MERGE`) | sí | todavía no (error claro) |
| `update().include()` de una relación compuesta | sí | sí | sí | sí | sí | sí (los hijos están embebidos) |
| hijos compuestos | tabla propia | tabla propia | tabla propia | tabla propia | tabla propia | embebidos en el documento del padre |
| push / fetch de columnas | sí | sí | sí | sí | sí; no se puede cambiar el tipo ni la nulabilidad de una columna | sin esquema: las colecciones, y los campos que el modelo no tiene |
| clave única | restricción | restricción | restricción | restricción | índice único | — |
| claves foráneas | sí | sí | sí | sí | no se crean | — |
| renombrar columna (`previousMapping`) | `RENAME COLUMN` | `RENAME COLUMN` | `sp_rename` | `RENAME COLUMN` | `RENAME COLUMN` | — |
| `hash(x)` / `hash(x, key)` | sí / sí (`pgcrypto`) | sí / no | sí / no | sí / no | no / no | no / no |
| transacciones | sí | sí | sí | sí | sí | necesitan un replica set |
| pool de conexiones | un pool por fuente (10) | un pool por fuente (10) | un pool por fuente (10) | un pool de sesiones por fuente (10) | en el proceso | el del driver, por fuente |
| inserción masiva | `unnest` | `VALUES` | `OPENJSON` | `VALUES` | `VALUES` | `insertMany` |
| lectura en streaming | `DECLARE CURSOR` | lectura entera | lectura entera | lectura entera | lectura entera | lectura entera |

## Tipos {#types}

- **String sin longitud**: es ilimitado (`TEXT`) solo en PostgreSQL; en los demás motores es `VARCHAR(80)`. Hay que definir `length` para valores más largos, o `dbType` en el mapping de la propiedad.
- **json**: los objetos y las listas se escriben y se leen como tales en todos los motores; lo que cambia es el tipo de columna (ver la tabla). Una ruta dentro de él (`p.meta.address.city`) se puede leer, filtrar y escribir en todos los motores.
- **text**: `TEXT`, y `CLOB` en Oracle. Es un string en las expresiones: un texto que parece una fecha vuelve como se escribió.
- **point**: un punto GeoJSON en todos los motores que lo tienen. PostgreSQL necesita PostGIS (`CREATE EXTENSION postgis`); Oracle necesita Spatial (las imágenes `slim` de Oracle Free no lo tienen), y push no crea su índice espacial. SQL Server y Oracle miden `distance` sobre el elipsoide, así que sus metros difieren un poco de los de los demás motores. SQLite guarda el punto como texto pero no tiene ninguna de las funciones (`distance`, `within`, `inside`).
- **vector**: PostgreSQL con pgvector, MariaDB 11.7, SQL Server 2025 y Oracle 23ai. MySQL, SQLite y MongoDB sin Atlas no lo tienen; en MongoDB Atlas una consulta de los más cercanos es `$vectorSearch` (ver [Vectores](../queries/JsonVectorsPoints.md#vectors)). `innerProduct` no está disponible en MariaDB.
- **dateTime**: PostgreSQL lo escribe con milisegundos y desplazamiento horario, por lo que una columna `timestamptz(3)` (`dbType`) conserva el instante exacto. En los demás motores la precisión depende del tipo de columna (`DATETIME` conserva al menos los segundos).
- **boolean** y **json** en SQLite se guardan como `0`/`1` y como texto, y se leen tal como los tiene el modelo.
- **BIGINT, NUMERIC y MONEY en PostgreSQL**: un `BIGINT` es un entero de 64 bits; `NUMERIC` y `MONEY` llegan como
  números, que pierden precisión con muchos decimales.
- **DATE en PostgreSQL**: llega como el instante de su día en UTC; un `TIMESTAMP` sin zona también es UTC.
- **Cadena vacía**: `''`, `0` y `false` son valores, nunca NULL. Oracle es la excepción: no tiene cadena vacía y guarda `''` como NULL, por lo que un valor escrito como `''` se lee como `null` y un filtro `p.email == ""` no encuentra nada.

Ver [Tipos de propiedad](SchemaDefinition-Domain.md#property-types) y [JSON, vectores y puntos](../queries/JsonVectorsPoints.md).

## Escrituras {#writes}

- `update` y `delete` devuelven el número de filas afectadas en todos los motores.
- [`upsert()`](../queries/Insert.md#upsert) usa `ON CONFLICT … DO UPDATE` en PostgreSQL y SQLite, `ON DUPLICATE KEY UPDATE` en MySQL y MariaDB, y `MERGE` en SQL Server y Oracle. En MongoDB falla con un error "not supported yet".
- [`update().include()` de una relación compuesta](../queries/Update.md#update-an-aggregate-composite-relation) inserta, actualiza y elimina los hijos con upsert, así que tiene el mismo soporte. En MongoDB los hijos compuestos están embebidos en el documento del padre, por lo que la actualización los reemplaza allí.
- Una clave `autoIncrement` es `AUTO_INCREMENT` en MySQL y MariaDB, `IDENTITY` en SQL Server y el rowid en SQLite (una clave primaria `INTEGER`).
- [`bulkInsert`](../queries/BulkInsert.md) manda cada valor como un parámetro en todos los motores. PostgreSQL manda un parámetro por columna, el array de sus valores (`INSERT … SELECT * FROM unnest($1::type[], …)`), y SQL Server las filas como un solo parámetro JSON (`OPENJSON`), con los tipos de las columnas en la base de datos; con una columna de punto, de vector o de array ambos usan `VALUES`, dentro de los parámetros que acepta el motor (65535 y 2000). Ver [Rendimiento](../Performance.md#bulk-writes).

## Enmascaramiento {#masking}

Las funciones de máscara de las [vistas](Views.md#mask-functions) (`mask`, `maskLeft`, `maskRight`, `maskEmail`) se traducen a todos los motores. `hash(x)` (SHA-256) existe en PostgreSQL, MySQL, MariaDB, SQL Server y Oracle; `hash(x, key)` (HMAC) solo en PostgreSQL, con `pgcrypto`. Donde falta una función, la consulta falla al compilarse, en lugar de calcularse en memoria.

## Comandos de stage {#stage-commands}

- `push` y `fetch` comparan tablas, columnas, claves e índices en todos los motores SQL; `fetch` compara las claves foráneas, la clave única y los índices por sus columnas.
- `dgw read` da el tipo nativo de cada columna en `dbType`, como lo nombra el motor (en PostgreSQL el nombre corto: `varchar`, `int4`, `timestamptz`, `bpchar`), su longitud y, cuando el tipo los tiene, `precision` y `scale` (`NUMBER(19,4)` de Oracle → 19 y 4; `timestamp` de PostgreSQL → 6, `datetime` de MySQL → 0, `datetime2(3)` de SQL Server → 3; un entero, un texto, el `DATE` de Oracle y el `datetime` de SQL Server no tienen).
- `dgw read` da a cada mapping, en `dbSchema`, el esquema de la base de datos que leyó: `current_schema()` en PostgreSQL, la base de datos en MySQL, MariaDB y MongoDB, `SCHEMA_NAME()` en SQL Server y el esquema actual en Oracle; SQLite no tiene.
- MySQL y MariaDB leen las claves primaria y única de cada tabla en su orden, y crean, leen y eliminan índices; un índice único solitario de una entidad sin `uniqueKey` se lee como su `uniqueKey`, porque allí un índice único es una restricción única. Oracle lee y elimina sus índices normales.
- En SQLite, un `INTEGER PRIMARY KEY` es el rowid, que se numera solo: `pull` funciona tanto si el modelo lo declara `autoIncrement` como si no.
- `push` cambia el tipo, la longitud o la nulabilidad de una columna con la sintaxis de cada motor: `MODIFY` con la definición completa en MySQL y MariaDB (conserva `AUTO_INCREMENT`), `ALTER COLUMN` con el tipo y la nulabilidad en SQL Server, `ALTER COLUMN … SET DATA TYPE` / `SET NOT NULL` en PostgreSQL, y `MODIFY` en Oracle.
- SQLite no añade restricciones a una tabla existente ni modifica una columna: la clave única es un índice único, las claves foráneas no se crean (SQLite no las comprueba por defecto) y cambiar el tipo o la nulabilidad de una columna es un error claro. Push lee su estructura de `sqlite_master`.
- PostgreSQL lee el tipo de las columnas `geography` y `vector`, así que un segundo push o un fetch no encuentra diferencias en ellas.
- En MongoDB, `push` de una colección nueva crea el índice único de su clave primaria, `<collection>_PK` (no cuando la clave está mapeada a `_id`, que tiene el suyo), así una lectura por la clave no
  recorre la colección. Una colección creada con un push anterior lo necesita una vez:
  `db.<collection>.createIndex({ <key>: 1 }, { name: '<collection>_PK', unique: true })`.
- MongoDB no tiene esquema: sus campos son los que tengan sus documentos. `dgw read` da los campos de cada colección, y `fetch` informa los que el modelo no tiene.

Ver [Push](SchemaSynchronization-Push.md) y [Fetch](SchemaSynchronization-Fetch.md).

## Conexiones y pools {#connections-and-pools}

Cada motor con servidor guarda sus conexiones en un pool por fuente: una ejecución toma una y la devuelve cuando
termina, y una transacción conserva la suya hasta el commit o el rollback. Una conexión que se rompió, o que quedó en
una transacción, se cierra en lugar de volver al pool. Las opciones van en la `connection` de la fuente:

| Motor | Pool | Opciones (por defecto) |
| --- | --- | --- |
| PostgreSQL | un pool por fuente | `max` (10), `connectionTimeoutMillis` (10 s), `preparedStatements` (`true`), `options` (de la sesión) |
| MySQL, MariaDB | un pool por fuente | `connectionLimit` (10) |
| SQL Server | un pool por fuente | `max` (10), `options.connectTimeout` (15 s), `options.encrypt`, `options.trustServerCertificate` |
| Oracle | un pool de sesiones por fuente | `poolMax` (10) |
| MongoDB | el cliente del driver, uno por fuente | `maxPoolSize` y las demás opciones en la `url`; `transactions` (`true`) |
| SQLite (SQLjs) | en el proceso: sin pool | `file` |

```yaml
sources:
  - name: Crm
    dialect: PostgreSQL
    connection:
      host: ${PG_HOST}
      user: ${PG_USER}
      password: ${PG_PASSWORD}
      database: crm
      max: 20
      connectionTimeoutMillis: 5000
```

- **PostgreSQL**: un cliente se conecta dentro de `connectionTimeoutMillis`, 10 s cuando la conexión no lo indica. Cada
  sentencia es una sentencia preparada, que guarda su conexión (`preparedStatements: false` lo apaga). La sesión está en
  UTC (`-c TimeZone=UTC` va con las `options` de la conexión).
- **MySQL, MariaDB, Oracle**: la sesión está en UTC. Una fuente Oracle espera hasta 60 s una sesión libre de su pool.
- **SQL Server**: un login que el servidor no contesta falla después de `options.connectTimeout`.
- **MongoDB**: sin un replica set, `transactions: false` escribe cada sentencia por separado.

Varios gateways (réplicas) tienen cada uno sus propios pools: mantén la suma de sus tamaños por debajo de las
conexiones que acepta la base de datos. Ver [Rendimiento](../Performance.md).

## Transacciones {#transactions}

- En todos los motores SQL una transacción usa una conexión por fuente y confirma o revierte fuente por fuente (no hay commit en dos fases).
- SQLite tiene transacciones reales (`BEGIN`, `COMMIT`, `ROLLBACK`). Todas sus conexiones comparten la misma base de datos: el archivo de `file` en la `connection` (cada escritura fuera de una transacción y cada commit se escriben en él), o una en memoria sin él.
- Las transacciones de MongoDB necesitan un replica set.
- Una fuente Http, Grpc o Mcp no tiene rollback: dentro de una transacción sus escrituras esperan al commit, que hace antes que las bases de datos (ver [Una API REST como fuente](HttpSource.md)).
