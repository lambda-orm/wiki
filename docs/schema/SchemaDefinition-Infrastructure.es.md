# Infraestructura {#infrastructure}

Esta página es la referencia de la sección `infrastructure` del esquema: los mappings, las fuentes, los stages, las vistas
y sus roles, y los servicios opcionales. El archivo completo y sus otras secciones están en
[Definición](SchemaDefinition.md).

| Clave         | Descripción                                                                 |
|---------------|-----------------------------------------------------------------------------|
| mappings      | Cómo se mapean las entidades a las tablas o colecciones de las bases de datos (o a las rutas de una API). |
| sources       | Las bases de datos (o APIs REST) y sus conexiones.                          |
| stages        | Escenarios que deciden de qué fuente se lee y en qué fuente se escribe cada entidad, y los datos con los que empiezan. |
| views         | Formas de ver el dominio: solo algunas entidades y propiedades, propiedades enmascaradas o calculadas, filas filtradas, y roles que las leen y escriben. |
| paths         | Carpetas donde se escriben los archivos generados, el estado del ORM y los logs. |
| outbox        | Los cambios de los datos, escritos en la misma transacción, para que un dispatcher los entregue. |
| migrations    | El historial de las migraciones en la base de datos, para `dgw migrate`. |
| crossSource   | El límite de filas de una consulta cuyos campos vienen de varias fuentes.   |
| observability | Logs, métricas y trazas con OpenTelemetry (ver [Observabilidad](Observability.md)). |
| queue         | Cola de Kafka (todavía no disponible). |

Cuando se omiten algunas de ellas, λORM las completa:

- Sin `mappings`, se crea un mapping vacío (con el nombre de la fuente cuando solo hay una fuente).
- Una fuente sin `mapping` usa el primer mapping.
- Sin `stages`, se crea un stage llamado `default` con la primera fuente.
- La vista `default`, que es el dominio sin restricciones, existe siempre.

## Mapping {#mapping}

Un mapping define cómo se guardan las entidades en las tablas o colecciones de una base de datos.
Las entidades y propiedades que no se enumeran se mapean a una tabla o columna con el mismo nombre.

| Clave    | Descripción                                                | Obligatorio |
|----------|------------------------------------------------------------|:--------:|
| name     | Nombre del mapping.                                        | sí       |
| entities | Mappings de entidad.                                       |          |
| extends  | Nombre de un mapping cuyos mappings de entidad hereda este. |         |
| procedures | Los nombres en la base de los [procedimientos y funciones](SchemaDefinition-Domain.md#procedure), y de sus parámetros. | |

### Mapping de entidad {#entity-mapping}

| Clave      | Descripción                                                  | Obligatorio | Por defecto     |
|------------|--------------------------------------------------------------|:--------:|:---------------:|
| name       | Nombre de la entidad.                                        | sí       |                 |
| mapping    | Nombre de la tabla o colección en la base de datos; en una fuente Http, su ruta (`/invoices`). |  | el nombre de la entidad |
| abstract   | El mapping de entidad solo se usa como base para otros.      |          |                 |
| extends    | Nombre del mapping de entidad del que hereda este.           |          |                 |
| sequence   | Nombre de la secuencia que se usa para generar los valores.  |          |                 |
| filter     | Expresión que filtra los registros de la tabla, para todas las vistas. Puede leer el [contexto](Context.md). |  |  |
| http       | En una fuente Http, lo que difiere de la convención REST (ver [Una API REST como fuente](HttpSource.md)). |  |  |
| grpc       | En una fuente Grpc, lo que difiere de la convención AIP (ver [Una API gRPC como fuente](GrpcSource.md)). |  |  |
| mcp        | En una fuente Mcp, las tools de la entidad (ver [Un servidor MCP como fuente](McpSource.md)). |  |  |
| properties | Mappings de propiedad.                                       |          |                 |

#### Abstract y extends en el mapping de entidad {#abstract-and-extends-in-entity-mapping}

Los mappings de entidad abstractos son útiles como base para otros mappings de entidad.
Este ejemplo define el mapping de entidad abstracto **Locations**, y las entidades concretas lo extienden, de modo que las tres se guardan en la tabla `TBL_LOCATIONS`.

```yaml
...
infrastructure:
  mappings:
    - name: default
      entities:
        - name: Locations
          abstract: true
          mapping: TBL_LOCATIONS
          properties:
            - name: code
              mapping: CODE
            - name: type
              mapping: TYPE
            - name: name
              mapping: NAME
        - name: Countries
          extends: Locations
        - name: States
          extends: Locations
        - name: Cities
          extends: Locations
...
```

Un mapping de entidad también toma, sin decir `extends`, los mappings de propiedad y los índices de los mappings de
entidad que se llaman como las entidades del dominio que extiende su entidad, cuando el mapping los tiene: un mapping de
entidad `Audited` con las columnas de sus propiedades se las da a cada entidad del mapping que extiende `Audited` en el
dominio. La tabla (`mapping`) se hereda solo cuando el mapping de entidad dice `extends`.

Desde `@lambdaorm/base` 6.2.0 la cadena del dominio se sigue hasta el final: si `Brands` extiende `Catalog`, que
extiende `Audited`, y el mapping tiene `Audited` pero no `Catalog`, `Brands` igual toma las columnas de `Audited`. Una
abstracta intermedia no necesita mapping de entidad, ni siquiera vacío. Las columnas salen solo del mapping de la propia
entidad y de los mappings que extiende: un mapping sin `Audited` conserva los nombres de las propiedades.

#### Filtro en el mapping de entidad {#filter-in-entity-mapping}

El filtro de un mapping de entidad se añade a cada select, update y delete de la entidad, a los joins por una relación y a los includes.
Este ejemplo lee los usuarios de la tabla **user_entity** que pertenecen a un **realmId** dado.

```yaml
...
infrastructure:
  mappings:
    - name: default
    - name: keycloak
      entities:
        - name: Users
          mapping: user_entity
          filter: realmId == "${REALM_ID}"
          properties:
            - name: username
              mapping: username
            - name: firstname
              mapping: first_name
            - name: lastname
              mapping: last_name
            - name: email
              mapping: email
            - name: created
              mapping: created_timestamp
              readMappingExp: millisecondToDate(created/1000)
            - name: realmId
              length: 255
              mapping: realm_id
...
```

`${REALM_ID}` se reemplaza una sola vez, al cargar el esquema. Para filtrar según quién ejecuta cada consulta, usa `context` en su lugar (`filter: realmId == context.realm`); ver [Contexto y filtros de filas](Context.md).

### Mapping de propiedad {#property-mapping}

| Clave           | Descripción                                                                         | Obligatorio | Por defecto       |
|-----------------|-------------------------------------------------------------------------------------|:--------:|:-----------------:|
| name            | Nombre de la propiedad.                                                             | sí       |                   |
| mapping         | Nombre de la columna en la base de datos (o del campo en la API).                   |          | el nombre de la propiedad |
| readMappingExp  | Expresión de lectura, resuelta en la fuente.                                        |          |                   |
| dbType          | Tipo de columna que usa push (DDL), en lugar del que se deduce del tipo de la propiedad. |     |                   |
| previousMapping | Nombre anterior de la columna: push renombra la columna en lugar de añadir una nueva. |        |                   |

#### Tipo de columna en el mapping de propiedad {#column-type-in-property-mapping}

**dbType** establece el tipo de columna que usa todo DDL que crea o modifica la columna (`push`, `push -o`).
Sirve para elegir un tipo que el tipo de la propiedad por sí solo no da, por ejemplo un instante con milisegundos o un JSON binario en PostgreSQL:

```yaml
infrastructure:
  mappings:
    - name: catalog
      entities:
        - name: Products
          mapping: products
          properties:
            - name: settings
              mapping: settings
              dbType: jsonb
            - name: createdAt
              mapping: created_at
              dbType: timestamptz(3)
```

#### Renombrar una columna con previousMapping {#rename-a-column-with-previousmapping}

Para renombrar una columna sin perder sus datos, se pone el nombre nuevo en **mapping** y el actual en **previousMapping**.
Push genera entonces `ALTER TABLE … RENAME COLUMN icon TO icon_name` (en SqlServer `sp_rename`) en lugar de añadir una columna nueva.

```yaml
infrastructure:
  mappings:
    - name: catalog
      entities:
        - name: Categories
          mapping: categories
          properties:
            - name: icon
              mapping: icon_name
              previousMapping: icon
```

Hay que quitar **previousMapping** una vez aplicado el renombrado en todas las bases de datos. No se admite renombrar una tabla.

#### Expresión de lectura en el mapping de propiedad {#read-expression-in-property-mapping}

La expresión de **readMappingExp** se resuelve en la fuente, y su resultado se devuelve en las consultas de lectura.
En este ejemplo la columna `created_timestamp`, guardada en milisegundos, se devuelve como fecha:

```yaml
infrastructure:
  mappings:
    - name: default
    - name: keycloak
      entities:
        - name: Users
          mapping: user_entity
          filter: realmId == "${REALM_ID}"
          properties:
            ...
            - name: created
              mapping: created_timestamp
              readMappingExp: millisecondToDate(created/1000)
            - name: realmId
              length: 255
              mapping: realm_id
...
```

## Fuente {#source}

Una fuente es una base de datos (o una API REST, una API gRPC o un servidor MCP) y su conexión.

| Clave      | Descripción                                                              | Obligatorio | Por defecto       |
|------------|--------------------------------------------------------------------------|:--------:|:-----------------:|
| name       | Nombre de la fuente.                                                     | sí       |                   |
| dialect    | Dialecto: uno de los [dialectos de λORM](Engines.md#dialects), por tipo (`MySQL`, `PostgreSQL`, `SQLjs`, `MongoDB`, `Http`, `Grpc`, `Mcp`…). | sí |  |
| mapping    | Nombre del mapping que usa la fuente.                                    |          | el primer mapping |
| connection | Conexión: un objeto, un texto JSON o una variable de entorno que la contiene. Sin ella la fuente está *desconectada*: sus entidades se pueden modelar y planificar, no ejecutar. |  |                   |
| description | Qué es, para las personas (el IDE la muestra).                          |          |                   |

La conexión es la del driver de cada motor:

| Dialecto         | Conexión                                                                                         |
|------------------|--------------------------------------------------------------------------------------------------|
| MySQL, MariaDB   | `{ host, port, user, password, database }` (opciones de [mysql2](https://www.npmjs.com/package/mysql2), como `multipleStatements`) |
| PostgreSQL       | `{ host, port, user, password, database }` (opciones de [pg](https://www.npmjs.com/package/pg))  |
| SqlServer        | `{ server, authentication: { type: default, options: { userName, password } }, options: { port, database, encrypt } }` ([tedious](https://www.npmjs.com/package/tedious)) |
| Oracle           | `{ connectString, user, password }` ([oracledb](https://www.npmjs.com/package/oracledb))          |
| MongoDB          | `{ url, database }`                                                                              |
| SQLjs (SQLite)   | La ruta del archivo, o `{ file }`; `{}` o `":memory:"` para una base de datos en memoria         |
| Http             | `{ url, headers, timeout, auth, forward }` (ver [Una API REST como fuente](HttpSource.md))       |
| Grpc             | `{ url, proto, includeDirs, service, tls, metadata, timeout, auth, forward }` (ver [Una API gRPC como fuente](GrpcSource.md)) |
| Mcp              | `{ url, headers, timeout, auth, forward }`, o `{ command, args, env }` (ver [Un servidor MCP como fuente](McpSource.md)) |

Cada motor con servidor guarda las conexiones de una fuente en un pool, cuyo tamaño y tiempos de espera también van en
la conexión (`max`, `connectionTimeoutMillis`, `poolMax`, …): ver [Conexiones y pools](Engines.md#connections-and-pools).

SQLite se ejecuta dentro del proceso del gateway, sin servidor: `file` en la conexión es su archivo (un archivo que no existe empieza vacío), y sin él la base de datos vive en memoria. Cada escritura fuera de una transacción y cada commit se escriben en el archivo, así un gateway que se detiene no los pierde.

### Definir la conexión en la fuente {#set-connection-in-source}

La conexión se puede definir con una variable de entorno o directamente en el esquema.
No se recomienda escribirla en el esquema, por seguridad y porque la conexión suele cambiar de un entorno a otro; úsese solo para una prueba local temporal.

Con una variable de entorno:

```yaml
...
infrastructure:
  sources:
    - name: test
      dialect: MySQL
      mapping: test
      connection: ${CNN_MYSQL}
...
```

En el esquema:

```yaml
...
infrastructure:
  sources:
    - name: test
      dialect: MySQL
      mapping: test
      connection:
        host: localhost
        port: 3306
        user: test
        password: test
        database: test
...
```

Un archivo SQLite:

```yaml
infrastructure:
  sources:
    - name: main
      dialect: SQLjs
      connection: data/shop.sqlite
```

## Stage {#stage}

Un stage es un escenario: sus reglas deciden qué fuente usa cada entidad.
Una consulta se ejecuta en el stage indicado en sus opciones; si no se indica ninguno, se ejecuta en el primer stage.

| Clave   | Descripción                                                                  | Obligatorio |
|---------|------------------------------------------------------------------------------|:--------:|
| name    | Nombre del stage.                                                            | sí       |
| description | Para qué es el stage.                                                    |          |
| sources | Reglas de fuente.                                                            | sí       |
| seed    | Archivos de datos con los que empieza el stage, relativos al esquema, aplicados en orden (ver [Seed](SchemaSynchronization-Seed.md)). |  |

### Regla de fuente {#source-rule}

| Clave     | Descripción                                    | Obligatorio | Por defecto |
|-----------|------------------------------------------------|:--------:|:-------:|
| name      | Nombre de la fuente.                           | sí       |         |
| condition | Expresión booleana que selecciona la fuente.   |          | true    |

### Condición en la regla de fuente {#condition-on-source-rule}

**condition** decide en qué fuente se ejecuta una consulta o una sentencia DDL.
Las variables disponibles en la expresión son:

| Variable | Descripción                                    | Valor                                                                  |
|----------|------------------------------------------------|------------------------------------------------------------------------|
| entity   | Entidad de la sentencia                        | nombre de la entidad                                                   |
| action   | Acción de la sentencia                         | `select`, `insert`, `bulkInsert`, `update`, `upsert`, `delete`, `createEntity`, … |
| category | Categoría de la sentencia                      | `select`, `insert`, `upsert`, `update`, `delete`, `create`, `alter`, `drop`, … |
| type     | Tipo de la sentencia                           | `dql`, `dml`, `ddl`                                                    |
| read     | La sentencia lee                               | boolean                                                                |
| write    | La sentencia escribe                           | boolean                                                                |
| dml      | La sentencia es una consulta (DQL o DML)       | boolean                                                                |
| ddl      | La sentencia es DDL                            | boolean                                                                |

Las reglas se evalúan en el orden en que se definen, y se usa la primera fuente cuya condición sea verdadera.
La condición no puede leer el [contexto](Context.md): la ruta se decide al compilar la consulta, y se guarda en caché.

En el siguiente ejemplo, la entidad **Users** usa la fuente **keycloak**, y todas las demás entidades usan la fuente **main**.

```yaml
...
infrastructure:
  stages:
    - name: default
      sources:
        - name: main
          condition: entity != "Users"
        - name: keycloak
          condition: entity == "Users"
```

### Fuente comodín {#catch-all-source}

Una regla de fuente sin **condition** es un comodín: como gana la primera fuente que coincide, solo recibe las entidades que no tomó ninguna fuente anterior.
Esto se aplica tanto a las consultas (DML) como a push y a los demás comandos de stage (DDL), de modo que la fuente comodín no recibe las tablas de las entidades asignadas a otras fuentes.
Hay que ponerla en último lugar.

```yaml
infrastructure:
  stages:
    - name: default
      sources:
        - name: keycloak
          condition: entity == "Users"
        - name: main
```

## Vista {#view}

Una vista es una forma de ver el dominio: solo las entidades que lista y algunas de sus propiedades, propiedades
enmascaradas o calculadas, filas filtradas y, opcionalmente, roles que dicen qué lee y escribe cada uno.
Una consulta usa la vista indicada en la opción `view` (`vista` o `vista.rol`); sin ella, usa `default.owner`, el
dominio completo. Si el schema no tiene la vista `default`, λORM la asume con todas las entidades y el rol `owner`.
[Vistas](Views.md) y [Roles](Roles.md) las explican en profundidad.

| Clave    | Descripción                                                                 | Requerido |
|----------|-----------------------------------------------------------------------------|:--------:|
| name     | Nombre de la vista (sin `.`).                                               | sí       |
| description | Para qué sirve la vista.                                                   |          |
| pii      | Qué hace la vista con cada propiedad del dominio que tiene `pii`: `mask`, `hash` o `exclude`. |  |
| file     | El archivo del workspace donde se guardan la vista y sus roles (`views/crm.yaml`), en lugar de escribirse aquí ([Vistas](Views.md#file)). |  |
| entities | Las entidades que incluye la vista. Sin `entities`, todas las del dominio.  |          |
| roles    | Los [roles](#role) de la vista. Con roles, una consulta tiene que nombrar uno (`vista.rol`). |   |

En el siguiente ejemplo, la vista **support** incluye los dispositivos y los usuarios, enmascara `apiKey`, muestra
`created` sin la hora y no incluye `email`; la vista **collector** incluye solo las entidades de los dispositivos
(`Device*`), y la vista **admin**, sin entidades, ve todo el dominio.

```yaml
infrastructure:
  views:
    - name: support
      entities:
        - name: Devices
          properties:
            - name: "*"
            - name: apiKey
              readExp: '"***"'
        - name: Users
          properties:
            - name: "*"
            - name: created
              readExp: date(created)
            - name: email
              exclude: true
    - name: collector
      entities:
        - name: Device*
    - name: admin
```

Una vista puede darle su propia descripción a una entidad (`entities[].description`), a una propiedad (`description`
de una propiedad de la vista, por su nombre) y a una relación (`entities[].relations: [{ name, description }]`); lo que
no dice queda con la del dominio. Una vista que solo describe lee y escribe como el dominio. Vea
[Descripciones](Views.md#descriptions).

### Vista de entidad {#entity-view}

| Clave      | Descripción                                                                        | Requerido |
|------------|------------------------------------------------------------------------------------|:--------:|
| name       | Nombre de una entidad, o un patrón con `*` (`*`, `Device*`, `*Files`).             | sí       |
| description | La descripción de la entidad en esta vista, en lugar de la del dominio.           |          |
| childs     | `true`: incluye también las entidades hijas (las de destino de sus relaciones `manyToOne`; recursivamente por las composite). Sobre un patrón, las hijas de cada entidad que encuentra. |  |
| filter     | Las filas de la entidad en la vista: una condición sobre sus propiedades y el [contexto](Context.md), agregada a toda sentencia sobre ella. |  |
| properties | Las propiedades que incluye. Sin `properties`, todas las del dominio.              |          |
| relations  | `[{ name, description }]`: la descripción de una relación de la entidad en esta vista. |      |

Una entidad que la vista no lista no existe en ella: toda sentencia sobre ella es un `ViewError`.

### Vista de propiedad {#property-view}

| Clave       | Descripción                                                                                 | Requerido |
|-------------|---------------------------------------------------------------------------------------------|:--------:|
| name        | Nombre de una propiedad del dominio, un patrón con `*` (`"*"` para todas) o una propiedad nueva. | sí  |
| exclude     | La propiedad no existe en esta vista, aunque un patrón la incluya.                          |          |
| default     | Con `exclude`: el valor que todo insert en la vista escribe en la propiedad oculta.         |          |
| readExp     | Expresión de lectura, resuelta en la fuente: enmascara una propiedad del dominio o calcula una nueva. |  |
| type        | Tipo de una propiedad nueva (`string` por defecto).                                         |          |
| length      | Largo de una propiedad nueva.                                                               |          |
| description | Descripción de la propiedad en esta vista (de una del dominio, en lugar de la suya, o de una nueva). |  |

Con `properties`, la entidad tiene solo las propiedades que lista; la clave primaria y las propiedades de las
relaciones que la vista mantiene también están, salvo que la vista las excluya por su nombre (ver [Vistas](Views.md)).

#### Exclude en la vista de propiedad {#exclude-in-property-view}

Una propiedad con **exclude** no se puede acceder cuando se usa esta vista.

```yaml
infrastructure:
  views:
    - name: support
      entities:
        ...
        - name: Users
          properties:
            - name: "*"
            - name: email
              exclude: true
      ...
```

#### Expresión de lectura en la vista de propiedad {#read-expression-in-property-view}

Con **readExp**, las consultas de lectura devuelven el resultado de la expresión en lugar del valor guardado, y los filtros y ordenamientos también lo usan.
En este ejemplo `created` se devuelve como fecha, sin la hora:

```yaml
infrastructure:
  views:
    - name: support
      entities:
        ...
        - name: Users
          properties:
            - name: "*"
            - name: created
              readExp: date(created)
      ...
```

### Rol {#role}

Un rol de una vista dice qué entidades, filas y propiedades de la vista lee y escribe. Lo que no nombra no existe para
él. Ver [Roles](Roles.md).

| Clave    | Descripción                                                                 | Requerido |
|----------|-----------------------------------------------------------------------------|:--------:|
| name     | Nombre del rol (sin `.`). La vista `default` tiene que tener el rol `owner`. | sí      |
| description | Para qué sirve el rol. Un rol no describe sus entidades ni sus propiedades: eso es de la vista (un `SchemaError`). |  |
| extends  | Otro rol de la misma vista, cuyas entidades toma.                           |          |
| entities | Las entidades de la vista a las que accede.                                 |          |

| Clave de una entidad | Descripción |
|------------|-------------|
| name       | Nombre de una entidad de la vista, o un patrón con `*`. |
| read       | `true`: puede leerla. |
| write      | `true`: puede escribirla. |
| readExp    | Las filas que lee: una condición sobre las propiedades de la entidad y el contexto. Implica `read`. |
| writeExp   | Las filas que escribe. Implica `write`; sin él, se usa el `readExp`. |
| properties | Las propiedades a las que accede, cada una con `name` (o un patrón), `read`, `write`, `readExp` (la máscara del rol; implica `read`) y `writeExp` (las filas en que escribe la propiedad; implica `write`). Sin `properties`, todas las de la vista. Ver [Roles](Roles.md#readexp-and-writeexp-of-a-property). |

```yaml
infrastructure:
  views:
    - name: crm
      entities:
        - { name: Companies, childs: true }
        - { name: Customers }
      roles:
        - name: admin
          entities:
            - { name: "*", read: true, write: true }
        - name: company
          entities:
            - { name: Companies, readExp: 'id == context.companyId', write: true }
            - { name: Customers, readExp: 'companyId == context.companyId' }
```

## Paths {#paths}

Carpetas, relativas a la carpeta del esquema, donde se escriben los archivos generados, el estado del ORM y los logs.

| Clave  | Descripción                                                                         | Por defecto |
|--------|-------------------------------------------------------------------------------------|:-----------:|
| src    | Carpeta del código fuente.                                                          | `src`       |
| domain | Carpeta, dentro de `src`, donde `dgw build` escribe el modelo y los repositorios. | `domain` |
| state  | Carpeta del estado del ORM (modelo de cada stage, scripts DDL aplicados por push y su deshacer). | `orm_state` |
| logs   | Carpeta de los logs que se escriben en archivos, como el historial del esquema.     | `logs`      |

```yaml
infrastructure:
  paths:
    src: src
    domain: domain
    state: orm_state
    logs: logs
```

## Outbox {#outbox}

Con `outbox`, cada escritura que cubre deja un evento (entidad, acción, claves, quién y la transacción, sin los datos escritos) en la entidad `LambdaOrmOutbox`, **en la misma transacción** que el cambio, de modo que un dispatcher puede entregarlo aunque el proceso se detenga antes de avisar a nadie.
λORM añade la entidad al dominio y `push` crea su tabla.

| Clave       | Descripción                                                                                     | Por defecto |
|-------------|-------------------------------------------------------------------------------------------------|:-------:|
| entities    | Las entidades cuyas escrituras van al outbox.                                                   | todas   |
| actions     | Las acciones: `insert`, `update`, `delete`, `upsert`, `bulkInsert`, `bulkMerge`, `bulkDelete`.  | todas   |
| condition   | Una condición sobre el cambio (`entity`, `action`, `keys`, `source`, `actor`…).                 |         |
| maxAttempts | Los intentos de un dispatcher antes de que un evento se marque como `dead`.                     | 10      |

```yaml
infrastructure:
  outbox:
    entities: [Orders, Customers]
    actions: [insert, update, delete]
    condition: 'action != "delete" || entity == "Orders"'
    maxAttempts: 10
```

λORM escribe los eventos en `LambdaOrmOutbox`, en la transacción de la escritura. El gateway todavía no los entrega: su sección `outbox` se ignora con una advertencia; ver [Cambios de los datos y outbox](../usage/DataEvents.md).

## Migraciones {#migrations}

Con `migrations: {}`, λORM añade la entidad `LambdaOrmMigrations` al dominio, y cada `push` registra en ella, por fuente, lo que hizo y cómo deshacerlo. Ese historial es lo que usa `dgw migrate` para volver a una versión. Ver [Migraciones](SchemaSynchronization-Migrations.md).

```yaml
infrastructure:
  migrations: {}
```

## Entre fuentes {#cross-source}

Una consulta cuyo `map`, `sort` o `having` lee campos de una entidad de otra fuente se resuelve en parte en memoria. Para ordenar, agrupar o paginar en memoria trae como máximo `maxRows` filas (10000 por defecto), y falla con un `CrossSourceError` cuando hay más, en lugar de devolver un resultado parcial. `options.maxRows` lo cambia para una consulta. Ver [Consultas entre fuentes](../queries/CrossSource.md).

```yaml
infrastructure:
  crossSource:
    maxRows: 50000
```

## Observabilidad {#observability}

`observability` configura logs, métricas y trazas con OpenTelemetry. Ver [Observabilidad](Observability.md).

## Queue {#queue}

`infrastructure.queue` configura una cola de Kafka, con sus consumidores y la función `queue.send(topic, messages)` de las expresiones. **Todavía no está disponible**: las ejecuciones encoladas responden `501`.

| Clave     | Descripción                                                                                  |
|-----------|----------------------------------------------------------------------------------------------|
| config    | Configuración del cliente de Kafka ([kafkajs](https://kafka.js.org/docs/configuration)).     |
| consumers | Consumidores: cada uno tiene un `name`, una `config` de consumidor, un `subscribe` (topic) y una expresión `execute` que se ejecuta para cada mensaje, con las variables `message`, `topic` y `partition`. |

En este ejemplo cada mensaje del topic `insights-sync` se ejecuta en el stage `insights`:

```yaml
infrastructure:
  queue:
    config: $QUEUE_CONFIG
    consumers:
      - name: syncInsights
        config:
          groupId: group1
        subscribe:
          topic: insights-sync
          fromBeginning: true
        execute: orm.execute(message.query, message.data, {stage:"insights"})
```
