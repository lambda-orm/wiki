# Motores de base de datos {#engines}

Esta página enumera las diferencias entre los motores de base de datos que soporta λORM. Léela cuando elijas un motor, cuando pases un modelo de un motor a otro o cuando ejecutes el mismo modelo en varios motores.

λORM ejecuta las mismas consultas y los mismos comandos de stage en PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, MongoDB y SQLite (dialecto `SQLjs`, con [sql.js](https://www.npmjs.com/package/sql.js)).
El mismo modelo da los mismos resultados en todos los motores, salvo por las diferencias que se indican a continuación.
Estas diferencias las comprueba el [laboratorio de motores](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/engines), que ejecuta las mismas pruebas en PostgreSQL 17, MySQL 8.4, MariaDB 11.4, SQL Server 2022, Oracle 23 Free y MongoDB 7; SQLite lo comprueban las pruebas unitarias de `@lambdaorm/lib` sobre un sql.js real.

Los drivers son dependencias de tu aplicación: `pg`, `mysql2`, `tedious`, `oracledb`, `mongodb` y `sql.js`. MongoDB usa el driver `mongodb` 7 (desde `@lambdaorm/lib` 6.1.1, también `$vectorSearch` de MongoDB Atlas), y 4.x sigue funcionando; la CLI instala `mongodb` 7.9.1 y `mysql2` 3.26.1. Con Jest, el driver 7 necesita `node --experimental-vm-modules` (carga `os` con un `import()` dinámico): sin eso el servidor rechaza la conexión con "Missing required sub-document 'driver' in the client metadata document".

Una API REST también puede ser una fuente, con el dialecto `Http`: ver [Una API REST como fuente](HttpSource.md). Y una API gRPC, con el dialecto `Grpc`: ver [Una API gRPC como fuente](GrpcSource.md).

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
| pool de conexiones | `pg.Pool` | mysql2 | el de λORM | oracledb | en el proceso | `MongoClient` |
| inserción masiva | `unnest` | `VALUES` | `OPENJSON` | `VALUES` | `VALUES` | `insertMany` |
| cursor de `executeStream` | `DECLARE CURSOR` | stream de filas | stream de filas | result set | lectura entera | cursor de agregación |

## Tipos {#types}

- **String sin longitud**: es ilimitado (`TEXT`) solo en PostgreSQL; en los demás motores es `VARCHAR(80)`. Hay que definir `length` para valores más largos, o `dbType` en el mapping de la propiedad.
- **json**: los objetos y las listas se escriben y se leen como tales en todos los motores; lo que cambia es el tipo de columna (ver la tabla). Una ruta dentro de él (`p.meta.address.city`) se puede leer, filtrar y escribir en todos los motores.
- **text**: `TEXT`, y `CLOB` en Oracle. Es un string en las expresiones: un texto que parece una fecha vuelve como se escribió (desde `@lambdaorm/lib` 6.1.0).
- **point**: un punto GeoJSON en todos los motores que lo tienen. PostgreSQL necesita PostGIS (`CREATE EXTENSION postgis`); Oracle necesita Spatial (las imágenes `slim` de Oracle Free no lo tienen), y push no crea su índice espacial. SQL Server y Oracle miden `distance` sobre el elipsoide, así que sus metros difieren un poco de los de los demás motores. SQLite guarda el punto como texto pero no tiene ninguna de las funciones (`distance`, `within`, `inside`).
- **vector**: PostgreSQL con pgvector, MariaDB 11.7, SQL Server 2025 y Oracle 23ai. MySQL, SQLite y MongoDB sin Atlas no lo tienen; en MongoDB Atlas una consulta de los más cercanos es `$vectorSearch` (ver [Vectores](../queries/JsonVectorsPoints.md#vectors)). `innerProduct` no está disponible en MariaDB.
- **dateTime**: PostgreSQL lo escribe con milisegundos y desplazamiento horario, por lo que una columna `timestamptz(3)` (`dbType`) conserva el instante exacto. En los demás motores la precisión depende del tipo de columna (`DATETIME` conserva al menos los segundos).
- **boolean** y **json** en SQLite se guardan como `0`/`1` y como texto, y se leen tal como los tiene el modelo.
- **BIGINT, NUMERIC y MONEY en PostgreSQL**: llegan como números, que pierden precisión más allá de 2^53 o con muchos
  decimales. `exactNumbers: true` en la `connection` de la fuente los da como el texto exacto que escribe Postgres
  (`"12345678901234567890"`, `"1234.56"`), para dinero o ids de 64 bits. Un `MONEY` se lee con su moneda y sus
  separadores (`$1,234.56`, `1.234,56 €`); antes de `@lambdaorm/lib` 7.1.0 era `NaN`.
- **DATE en PostgreSQL**: llega como un `Date` de su día en UTC. `textDates: true` en la `connection` de la fuente lo
  da como el texto que escribe Postgres (`"1996-03-13"`), más barato de dar como JSON; un `TIMESTAMP` sigue siendo un
  `Date`, y escribir o filtrar con el texto funciona con y sin la opción (desde `@lambdaorm/lib` 7.2.0).
- **Cadena vacía**: `''`, `0` y `false` son valores, nunca NULL. Oracle es la excepción: no tiene cadena vacía y guarda `''` como NULL, por lo que un valor escrito como `''` se lee como `null` y un filtro `p.email == ""` no encuentra nada.

Ver [Tipos de propiedad](SchemaDefinition.md#property-types) y [JSON, vectores y puntos](../queries/JsonVectorsPoints.md).

## Escrituras {#writes}

- `update` y `delete` devuelven el número de filas afectadas en todos los motores.
- [`upsert()`](../queries/Insert.md#upsert) usa `ON CONFLICT … DO UPDATE` en PostgreSQL y SQLite, `ON DUPLICATE KEY UPDATE` en MySQL y MariaDB, y `MERGE` en SQL Server y Oracle (desde @lambdaorm/lib 3.5.0). En MongoDB falla con un error "not supported yet".
- [`update().include()` de una relación compuesta](../queries/Update.md#update-an-aggregate-composite-relation) inserta, actualiza y elimina los hijos con upsert, así que tiene el mismo soporte. En MongoDB los hijos compuestos están embebidos en el documento del padre, por lo que la actualización los reemplaza allí.
- Una clave `autoIncrement` es `AUTO_INCREMENT` en MySQL y MariaDB, `IDENTITY` en SQL Server y el rowid en SQLite (una clave primaria `INTEGER`).
- [`bulkInsert`](../queries/BulkInsert.md) manda cada valor como un parámetro en todos los motores. Desde `@lambdaorm/lib` 7.1.0 PostgreSQL manda un parámetro por columna, el array de sus valores (`INSERT … SELECT * FROM unnest($1::type[], …)`), y SQL Server las filas como un solo parámetro JSON (`OPENJSON`), con los tipos de las columnas en la base de datos; con una columna de punto, de vector o de array ambos usan `VALUES`, dentro de los parámetros que acepta el motor (65535 y 2000). Ver [Rendimiento](../Performance.md#bulk-writes).

## Enmascaramiento {#masking}

Las funciones de máscara de las [vistas](Views.md#mask-functions) (`mask`, `maskLeft`, `maskRight`, `maskEmail`) se traducen a todos los motores. `hash(x)` (SHA-256) existe en PostgreSQL, MySQL, MariaDB, SQL Server y Oracle; `hash(x, key)` (HMAC) solo en PostgreSQL, con `pgcrypto`. Donde falta una función, la consulta falla al compilarse, en lugar de calcularse en memoria.

## Comandos de stage {#stage-commands}

- `push` y `fetch` comparan tablas, columnas, claves e índices en todos los motores SQL; `fetch` compara las claves foráneas, la clave única y los índices por sus columnas.
- `read()` da el tipo nativo de cada columna en `dbType`, como lo nombra el motor (en PostgreSQL el nombre corto: `varchar`, `int4`, `timestamptz`, `bpchar`), su longitud y, cuando el tipo los tiene, `precision` y `scale` (`NUMBER(19,4)` de Oracle → 19 y 4; `timestamp` de PostgreSQL → 6, `datetime` de MySQL → 0, `datetime2(3)` de SQL Server → 3; un entero, un texto, el `DATE` de Oracle y el `datetime` de SQL Server no tienen).
- `read()` da a cada mapping, en `dbSchema`, el esquema de la base de datos que leyó: `current_schema()` en PostgreSQL, la base de datos en MySQL, MariaDB y MongoDB, `SCHEMA_NAME()` en SQL Server y el esquema actual en Oracle; SQLite no tiene (desde `@lambdaorm/lib` 6.1.0).
- MySQL y MariaDB leen las claves primaria y única de cada tabla en su orden, y crean, leen y eliminan índices; un índice único solitario de una entidad sin `uniqueKey` se lee como su `uniqueKey`, porque allí un índice único es una restricción única. Oracle lee y elimina sus índices normales.
- En SQLite, un `INTEGER PRIMARY KEY` es el rowid, que se numera solo: `pull` funciona tanto si el modelo lo declara `autoIncrement` como si no.
- `push` cambia el tipo, la longitud o la nulabilidad de una columna con la sintaxis de cada motor: `MODIFY` con la definición completa en MySQL y MariaDB (conserva `AUTO_INCREMENT`), `ALTER COLUMN` con el tipo y la nulabilidad en SQL Server, `ALTER COLUMN … SET DATA TYPE` / `SET NOT NULL` en PostgreSQL, y `MODIFY` en Oracle.
- SQLite no añade restricciones a una tabla existente ni modifica una columna: la clave única es un índice único, las claves foráneas no se crean (SQLite no las comprueba por defecto) y cambiar el tipo o la nulabilidad de una columna es un error claro. Push lee su estructura de `sqlite_master`.
- PostgreSQL lee el tipo de las columnas `geography` y `vector`, así que un segundo push o un fetch no encuentra diferencias en ellas.
- En MongoDB, `push` de una colección nueva crea el índice único de su clave primaria, `<collection>_PK` (desde
  `@lambdaorm/lib` 7.1.0; no cuando la clave está mapeada a `_id`, que tiene el suyo), así una lectura por la clave no
  recorre la colección. Una colección creada con un push anterior lo necesita una vez:
  `db.<collection>.createIndex({ <key>: 1 }, { name: '<collection>_PK', unique: true })`.
- MongoDB no tiene esquema: sus campos son los que tengan sus documentos. `read()` da los campos de cada colección, y `fetch` informa los que el modelo no tiene.

Ver [Push](SchemaSynchronization-Push.md) y [Fetch](SchemaSynchronization-Fetch.md).

## Conexiones y pools {#connections-and-pools}

Desde `@lambdaorm/lib` 7.1.0 cada motor con servidor guarda sus conexiones en un pool: una ejecución toma una y la
devuelve cuando termina, y una transacción conserva la suya hasta el commit o el rollback. Una conexión que se rompió, o
que quedó en una transacción, se cierra en lugar de volver al pool. Las opciones van en la `connection` de la fuente,
junto a las del driver:

| Motor | Pool | Opciones (por defecto) |
| --- | --- | --- |
| PostgreSQL | un `pg.Pool` por fuente | `max` (10), `idleTimeoutMillis` (10 s), `connectionTimeoutMillis` (10 s; `0` sin límite), `preparedStatements` (`true`), `exactNumbers` (`false`), `textDates` (`false`) y las demás opciones de `pg.Pool` |
| MySQL, MariaDB | el pool de mysql2 | `connectionLimit` (10) y las demás opciones de `createPool` |
| SQL Server | un pool de λORM (tedious no tiene) | `max` (10), `idleTimeoutMillis` (30 s) |
| Oracle | el pool de oracledb, con una cola por orden de llegada | `poolMax` (10), `queueTimeout` (60 s; `0` sin límite) y las demás opciones de `createPool` |
| MongoDB | un `MongoClient` por fuente, compartido por sus ejecuciones | `maxPoolSize` y las demás opciones en la `url` |
| SQLite (SQLjs) | en el proceso: sin pool | — |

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

- **PostgreSQL**: un cliente se conecta dentro de `connectionTimeoutMillis`, 10 s cuando la conexión no lo indica (el
  valor por defecto de pg es sin límite: una conexión trabada por la red dejaba esperando para siempre a todas las
  ejecuciones detrás de ella; desde `@lambdaorm/lib` 7.1.1). Cada sentencia es una sentencia preparada (como máximo 200
  por cliente); si una tabla cambió después de que un cliente preparó una sentencia sobre ella, λORM la ejecuta de nuevo
  sin nombre. La sesión está en UTC (`-c TimeZone=UTC` va con las `options` de la conexión). Los includes de una
  consulta se ejecutan en paralelo en conexiones libres del pool.
- **Oracle**: una conexión devuelta va a la petición que esperó primero, y `queueTimeout` se aplica a esa cola.
  `orm.end()` cierra el pool, así el proceso puede terminar.
- **SQL Server**: como máximo `max` conexiones viven entre ejecuciones; una inactiva se cierra después de
  `idleTimeoutMillis`.

Varios procesos tienen cada uno sus propios pools: mantén la suma de sus tamaños por debajo de las conexiones que acepta
la base de datos. Ver [Rendimiento](../Performance.md).

## Transacciones {#transactions}

- En todos los motores SQL una transacción usa una conexión por fuente y confirma o revierte fuente por fuente (no hay commit en dos fases).
- SQLite tiene transacciones reales (`BEGIN`, `COMMIT`, `ROLLBACK`). Todas sus conexiones comparten la misma base de datos en memoria, que se lee del archivo cuando se abre la primera conexión y se escribe en él en cada escritura fuera de una transacción, en cada commit y cuando termina el ORM (`orm.end()`).
- Las transacciones de MongoDB necesitan un replica set.
- Una fuente Http o Grpc no tiene rollback: dentro de una transacción sus escrituras esperan al commit, que hace antes que las bases de datos (ver [Una API REST como fuente](HttpSource.md)).
