# dgw: schema y stages {#schema}

El trabajo sobre un schema va al puerto `management` del gateway (`--admin-url`), con una sesión
([`dgw login`](index.md#sessions), o en un pipeline la API key o el token, que abre una para el comando). Lo hace el
gateway: edita el `lambdaORM.yaml` del workspace, ejecuta los comandos de λORM sobre las bases de datos de un stage
como jobs, y guarda su resultado. Cada uno necesita una acción de la credencial en ese schema (`config.write`, `ddl`,
`stage.import`…): [Seguridad](../../data-gateway/Security.md#permissions).

| Flag | |
| --- | --- |
| `--admin-url` | la URL de management (`DATA_GATEWAY_ADMIN_URL`, o `adminUrl` del perfil) |
| `--schema` | la ruta del schema (`DATA_GATEWAY_SCHEMA`); por defecto, el path de `--url`: con `--url http://localhost:9291/lab` es `lab` |
| `--stage` | el stage de un comando (por defecto, el stage `default` del schema) |

## Los workspaces {#workspaces}

Un workspace es la carpeta de un schema en el gateway: su `lambdaORM.yaml`, su `.env`, su estado.

| Comando | |
| --- | --- |
| `schema list` | los workspaces del gateway: su ruta, estado y versión |
| `schema create <route>` | crea un workspace bajo `orm.workspacePath` y sirve su schema (la acción `schema.admin`) |
| `schema delete <route> --confirm <route>` | mueve un workspace a `.trash` y deja de servir su schema; no se borra nada |

| Flag de `schema create` | |
| --- | --- |
| `--name`, `--description` | el nombre y la descripción del schema, para personas |
| `--template` | la plantilla del nuevo schema (`empty`) |
| `--copy-of <route>` | una copia de otro schema |
| `--dialect`, `--connection-var` | juntos: un source de ese dialecto ([los dialectos](#dialects)) cuya conexión es `${VAR}`, en el stage `default`; el valor de `VAR`, si dgw lo tiene en su entorno, va al `.env` del workspace |
| `--source` | el nombre de ese source (por defecto `main`) |

```sh
dgw schema list -o table
dgw schema create shop --name Shop --description "The shop"
NORTHWIND_DB=postgres://… dgw schema create northwind --dialect PostgreSQL --connection-var NORTHWIND_DB
dgw schema create shop/v2 --copy-of shop
dgw schema delete shop --confirm shop
```

### Los dialectos {#dialects}

Los valores de `--dialect`, el `dialect` de un source:

| Tipo | Dialectos |
| --- | --- |
| SQL relacional (servidor) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`, `DB2`\*, `DB2zOS`\*, `DB2iSeries`\*, `Informix`\*, `Firebird`\*, `MaxDB`\*, `Virtuoso`\*, `CrateDB` |
| SQL relacional en la nube | `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analíticas / data warehouse | `Greenplum`, `Exasol`\*, `Vertica`\*, `Teradata`\*, `SapHana`\*, `Netezza`\*, `Databricks`\*, `Ocient`\*, `Kylin`\* |
| Embebidas | `SQLite` (alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`\*, `Derby`\*, `Access`\*, `Dbf`\* |
| Columnares distribuidas (CQL) | `Cassandra`\*, `ScyllaDB`\* |
| Series temporales, con SQL | `TimescaleDB`, `GreptimeDB`, `DolphinDB`\* |
| Series temporales, por HTTP | `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream`\* |
| Documentos, con el protocolo de MongoDB | `MongoDB`, `FerretDB`, `CosmosDB`\* (su API de MongoDB) |
| Documentos, por HTTP | `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Clave-valor | `Redis`, `Valkey`, `Etcd` |
| Búsqueda de texto | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc` |

\* En desarrollo: ver [el estado de cada dialecto](../../schema/Engines.md#dialects).

## El lambdaORM.yaml {#file}

`dgw schema file` lee y escribe el `lambdaORM.yaml` de un schema entero
([la definición de un schema](../../schema/SchemaDefinition.md)):

| Comando | |
| --- | --- |
| `schema file get [-f <file>]` | su texto, a stdout o a un archivo; su versión va a stderr y se recuerda (`versions.yaml`, junto a los perfiles) para `put` |
| `schema file put -f <file>` | lo escribe si el gateway todavía tiene la versión leída (la acción `config.write`); `-f -` lee stdin |
| `schema file validate [-f <file>]` | los problemas de un `lambdaORM.yaml`, con su línea (sale con 1 si hay alguno); por defecto `./lambdaORM.yaml` |

`put` toma la versión del último `get` de ese schema, o `--if-version <version>`; `--force` escribe sobre lo que haya.
Si el archivo cambió en el gateway desde que se leyó (por el IDE, otra persona, un `pull`), no se escribe nada: dgw
imprime el diff (`-` lo que hay, `+` el archivo) y sale con 1.

```sh
dgw schema file get -f lambdaORM.yaml --schema northwind
vi lambdaORM.yaml
dgw schema file validate -f lambdaORM.yaml
dgw schema file put -f lambdaORM.yaml --schema northwind
```

## Un elemento del lambdaORM.yaml {#patch}

En lugar del archivo entero, un elemento por su path: los nombres desde la raíz, con puntos
(`domain.entities.Products.properties.price`), o como una lista JSON cuando un nombre tiene un punto
(`'["domain","entities","Products"]'`). El valor es JSON o YAML: el argumento, `@file` o `-`. El gateway cambia solo ese
elemento, conservando el resto del archivo y sus comentarios.

| Comando | |
| --- | --- |
| `schema set <at> <value>` | fija un elemento |
| `schema add <at> <value>` | agrega un ítem a una lista (una entidad, una propiedad, un source…) |
| `schema remove <at>` | quita un elemento |
| `schema rename <at> <name>` | renombra un elemento (una entidad, una propiedad, un source…) y lo que apunta a él |
| `schema references <at>` | lo que usa un elemento: lo que quitarlo dejaría apuntando a nada |

`--expected <value>` (en `set`, `remove`, `rename`) es el elemento tal como se leyó: si ahora es otro, no cambia nada y
dgw sale con 1.

```sh
dgw schema add domain.entities '{name: Products, primaryKey: [id], properties: [{name: id, type: integer}]}' --schema shop
dgw schema add domain.entities.Products.properties '{name: description, type: string, length: 200}'
dgw schema set domain.entities.Products.properties.price '{name: price, type: decimal, precision: 10}'
dgw schema set application @application.yaml
dgw schema references domain.entities.Products
dgw schema rename domain.entities.Products Items
dgw schema remove domain.entities.Items.properties.description
```

## Las variables {#variables}

Las variables de un workspace son las que nombra su schema (`${NORTHWIND_DB}`) y las que define su `.env`: dgw muestra
sus nombres, nunca sus valores.

| Comando | |
| --- | --- |
| `schema variables` | las variables: las que nombra su schema y las que define su `.env` |
| `schema variables set NAME[=value]…` | fija variables del `.env`; un `NAME` solo toma su valor del entorno de dgw, así queda fuera del historial del shell; el schema se recarga con ellas |
| `schema variables remove NAME…` | quita variables del `.env` |

```sh
dgw schema variables --schema northwind -o table
NORTHWIND_DB=postgres://… dgw schema variables set NORTHWIND_DB
dgw schema variables set LOG_LEVEL=debug
dgw schema variables remove OLD_DB
```

Cómo usa variables un schema: [Variables de entorno](../../schema/SchemaDefinition-EnvironmentVariables.md).

## Los comandos de un stage {#commands}

Los comandos de λORM sobre las bases de datos de un stage se ejecutan en el gateway como jobs. Qué hace cada uno:
[Sincronización del schema](../../schema/SchemaSynchronization.md).

| Comando | Qué hace | Acción | Vista previa |
| --- | --- | --- | --- |
| [`push`](#push) | lleva las bases de datos del stage al schema | `ddl` (`destructive` con `--allow-destructive`) | sí |
| [`pull`](#pull) | lleva lo que tienen las bases de datos al `lambdaORM.yaml` | `config.write` | sí |
| [`fetch`](#fetch) | lo que las bases de datos tienen y el schema no, y al revés | | no |
| [`read`](#read) | lo que λORM lee de las bases de datos: tablas, columnas, claves, relaciones | `infrastructure.read` | no |
| [`drop`](#drop) | elimina las tablas del stage | `ddl` | sí |
| [`import`](#import-export) | importa datos al stage | `stage.import` | sí |
| [`export`](#import-export) | exporta todos los datos del stage | `stage.export` (`workbench.write` con `--save`) | no |
| [`introspect`](#introspect) | pone en el `lambdaORM.yaml` las entidades de unos datos, y crea sus tablas | `config.write`, `ddl` | sí |
| [`incorporate`](#introspect) | como `introspect`, e importa los datos | `config.write`, `ddl`, `stage.import` | sí |
| [`migrate`](#migrate) | las migraciones del stage (`--list`), o vuelve a una (`--to`) | `ddl` | `--to` |
| [`seed`](#seed) | importa los archivos seed del stage | `stage.import` | sí |
| [`test`](#test) | ejecuta los tests de las funciones y scripts del schema | `config.write` | no |
| [`jobs [id]`](#jobs) | los últimos jobs del schema, o uno con su resultado | | |

### La vista previa y la confirmación {#preview}

Un comando que cambia algo le pregunta primero al gateway qué haría: las sentencias que ejecutaría (y cuáles pueden
perder datos), el diff del `lambdaORM.yaml`, las filas por entidad, los archivos seed, las migraciones a deshacer. dgw
imprime esa vista previa en stderr y pregunta `Run push on the stage default of lab? [y/N]`. Sin nada que hacer, dice
`nothing to do` y no ejecuta nada.

| Flag | |
| --- | --- |
| `--yes`, `-y` | lo ejecuta sin preguntar (un pipeline) |
| `--dry-run` | imprime la vista previa (con `-o json`, tal como la da el gateway) y no ejecuta nada |
| `--wait` | si el schema está ejecutando otro comando, espera a que termine en lugar de fallar |
| `--source` | solo este source del stage (`push`, `pull`, `fetch`, `drop`) |
| `--entities a,b` | solo estas entidades, o tablas de la base de datos (`push`, `pull`, `fetch`, `drop`) |

Sin una terminal y sin `--yes`, un comando con vista previa sale con 2. Sin `-o` (ni un `output` en el perfil, ni
`DGW_OUTPUT`), dgw dice en palabras lo que hizo el job; con `-o json` (`yaml`, `table`…) imprime el resultado del
gateway, para un script. Un job que falló dice qué sentencia, dónde y por qué, y dgw sale con 1.

```text
$ dgw push
push on the stage default:
-- source test
CREATE TABLE IF NOT EXISTS Countries (name VARCHAR(80) NOT NULL ,iso3 VARCHAR(3) NOT NULL ,CONSTRAINT Countries_PK PRIMARY KEY (iso3));
…
Run push on the stage default of lab? [y/N] y
✓ pushed on the stage default of lab: 5 sentences run in 47 ms
  ✓ create table Countries
  ✓ add addUk Countries_UK
  ✓ create table States
  ✓ add addUk States_UK
  ✓ add foreign key States_country_FK
```

### push {#push}

Crea y altera las tablas, índices y claves de las bases de datos del stage según dice el schema, y guarda el modelo del
stage en el estado del workspace. Una sentencia que puede perder datos (eliminar una columna, achicar un tipo) se marca
en la vista previa y solo se ejecuta con `--allow-destructive` (la acción `destructive`).

```sh
dgw push
dgw push --stage prod --yes --allow-destructive
dgw push --entities Orders,OrderDetails --dry-run -o json
```

[Push](../../schema/SchemaSynchronization-Push.md).

### pull {#pull}

Lleva lo que tienen las bases de datos del stage al `lambdaORM.yaml`: las entidades al dominio, sus columnas al
mapping. La vista previa es el diff del archivo; el gateway escribe solo lo que cambió, conservando sus comentarios, y
deja el modelo del stage en su estado (un `push` después no tiene nada que hacer). `--keep` conserva las entidades,
propiedades y relaciones que las bases de datos no tienen.

```sh
dgw pull
dgw pull --entities customers,orders --keep
```

[Pull](../../schema/SchemaSynchronization-Pull.md).

### fetch {#fetch}

Las diferencias entre las bases de datos del stage y el schema, por entidad. Sale con 1 cuando difieren y con 0 cuando
son iguales: una comprobación para un pipeline de que una base de datos no se desvió de su schema.

```sh
dgw fetch; echo "exit code: $?"
dgw fetch --source main -o json
```

[Fetch](../../schema/SchemaSynchronization-Fetch.md).

### read {#read}

Lo que λORM lee de las bases de datos del stage: por tabla, sus columnas con su tipo y largo, sus claves y sus
relaciones, escrito como un mapping. `--source` lee un source (por defecto, todos los del stage).

```sh
dgw read -o yaml > mapping.yaml
dgw read --source main --stage prod -o yaml
```

### drop {#drop}

Elimina las tablas del stage. dgw pide escribir el nombre del stage; `--confirm <stage>` lo da (un pipeline).

```sh
dgw drop --confirm default
dgw drop --stage dev --confirm dev
```

### import y export {#import-export}

`dgw export` escribe todos los datos del stage en stdout, tal como los toma `import`; `--save` también los guarda en
`data/` del workspace. `dgw import -d <data>` los carga (JSON, `@file` o `-`); su vista previa son las filas por
entidad.

```sh
dgw export > default-export.json
dgw export --stage prod --save > data.json
dgw import -d @default-export.json
dgw import -d @stage1-export.json --stage stage2 --yes
```

Entre dos stages: `dgw export --stage stage1 > data.json && dgw import -d @data.json --stage stage2`. Lo mismo por el
puerto de datos, sin sesión: [`dgw stage export|import`](Data.md#stage).

### introspect e incorporate {#introspect}

`dgw introspect -d <data> -n <entity>` lee unos datos (un objeto o una lista JSON, `@file` o `-`) y pone en el
`lambdaORM.yaml` las entidades que infiere, con sus propiedades, claves y relaciones, y crea sus tablas; los datos en sí
no se importan. `dgw incorporate` hace lo mismo y además importa los datos. `-n` nombra la entidad de los datos. La
vista previa muestra el diff del `lambdaORM.yaml`, las filas de cada entidad y las sentencias.

```sh
dgw introspect -d @countries.json -n Countries
dgw incorporate -d @countries.json -n Countries --yes
```

[Introspect](../../schema/SchemaSynchronization-Introspect.md),
[Incorporate](../../schema/SchemaSynchronization-Incorporate.md).

### migrate {#migrate}

`dgw migrate --list` lista las migraciones del stage, la más nueva primero (versión, source, estado). `--to <version>`
vuelve a esa versión: la vista previa muestra las sentencias que deshacen cada migración; `--allow-destructive`
ejecuta las que pueden perder datos.

```sh
dgw migrate --list -o table
dgw migrate --to 261210120000 --yes
```

[Migraciones](../../schema/SchemaSynchronization-Migrations.md).

### seed {#seed}

Importa los archivos seed del stage (`stages[].seed` del schema); la vista previa lista los archivos.

```sh
dgw seed --stage dev
```

[Seed](../../schema/SchemaSynchronization-Seed.md).

### test {#test}

Ejecuta los tests de las funciones y scripts del schema, sobre los dialectos del stage, y dice cuáles pasaron y cuáles
fallaron (sale con 1 si alguno falla). `-f` toma solo estas funciones, namespaces o proyectos. Un script de un proyecto
queda bloqueado hasta que pasan sus tests.

```sh
dgw test
dgw test -f Crm.fullName,Crm --stage dev
dgw test -f Shop.renameCustomer --stage default
```

### jobs {#jobs}

Cada comando de un stage es un job del gateway, guardado en el estado del workspace. `dgw jobs` lista los últimos del
schema; `dgw jobs <id>` da uno con su resultado.

```sh
dgw jobs -o table
dgw jobs 7c1e… -o yaml
```
