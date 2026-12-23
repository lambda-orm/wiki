# Definición {#definition}

Esta página es la referencia del archivo del esquema (`lambdaORM.yaml`): su estructura y todas las claves de sus secciones `domain`, `application` e `infrastructure`, con un ejemplo para cada una.
Úsala cuando escribas o revises un esquema; para un primer contacto, empieza por [Uso del esquema](Schema-Use.md) y el [Ejemplo básico](SchemaExample-Basic.md).

El esquema contiene toda la configuración que necesita el ORM. Separa el modelo de negocio (**dominio**) de la persistencia de los datos (**infraestructura**):

- En el dominio, las entidades y los enums que representan el modelo de negocio quedan completamente limpios, sin ningún atributo que los acople a la persistencia.
- Todas las consultas se escriben sobre el modelo de negocio, por lo que quedan desacopladas del modelo físico de los datos.
- En la infraestructura se define todo lo necesario para guardar y leer los datos en las distintas fuentes.

El esquema se puede escribir en un archivo YAML o JSON; el gateway lo carga desde su workspace (ver [Uso del esquema](Schema-Use.md)).

Todas las expresiones que se usan para definir condiciones y acciones las evalúa el motor de expresiones [3xpr](https://www.npmjs.com/package/3xpr) (ver [Expresiones en el esquema](SchemaDefinition-Expressions.md)), y cualquier valor puede venir de una variable de entorno (ver [Variables de entorno](SchemaDefinition-EnvironmentVariables.md)).

## Estructura {#structure}

```yaml
name: string
description: string
version: string
domain:
  enums:
    - name: string
      extends: string
      abstract: boolean
      description: string
      values:
        - name: string
          value: any
          description: string
  entities:
    - name: string
      abstract: boolean
      extends: string | string[]
      singular: string
      view: boolean
      primaryKey: string[]
      uniqueKey: string[]
      required: string[]
      description: string
      properties:
        - name: string
          type: string | integer | decimal | boolean | dateTime | date | time | json | point | vector
          length: number
          required: boolean
          autoIncrement: boolean
          view: boolean
          enum: string
          key: string
          pii: email | phone | card | id | name | string
          default: expression
          readExp: expression
          readValue: expression
          writeValue: expression
          description: string
      indexes:
        - name: string
          fields: string[]
          unique: boolean
          type: string
          distance: cosine | l2 | ip
      relations:
        - name: string
          type: oneToMany | manyToOne | oneToOne
          from: string | string[]
          entity: string
          to: string | string[]
          composite: boolean
          weak: boolean
          target: string
          description: string
      constraints:
        - message: string
          condition: expression
      observability:
        trace: expression
  abstracts:              # the same keys as entities
    - name: string
application:
  projects:
    - name: string            # the prefix of its listeners and tasks: <project>.<name>
      file: string            # the file of the project (or content: [...] here)
infrastructure:
  mappings:
    - name: string
      extends: string
      entities:
        - name: string
          mapping: string
          abstract: boolean
          extends: string
          sequence: string
          filter: expression
          http: object
          grpc: object
          mcp: object
          properties:
            - name: string
              mapping: string
              readMappingExp: expression
              dbType: string
              previousMapping: string
  sources:
    - name: string
      dialect: MySQL | PostgreSQL | SQLjs | MongoDB | Http | Grpc | Mcp | …   # every dialect: Engines
      mapping: string
      connection: object | string | environment variable
  stages:
    - name: string
      sources:
        - name: string
          condition: expression
      seed: string[]
  views:
    - name: string
      pii: mask | hash | exclude
      description: string
      entities:
        - name: string
          childs: boolean
          filter: expression
          description: string
          properties:
            - name: string
              exclude: boolean
              readExp: expression
              default: expression
              type: string
              length: number
              description: string
          relations:
            - name: string
              description: string
      roles:
        - name: string
          extends: string
          description: string
          entities:
            - name: string
              read: boolean
              write: boolean
              readExp: expression
              writeExp: expression
              properties:
                - name: string
                  read: boolean
                  write: boolean
                  readExp: expression
                  writeExp: expression
  paths:
    src: string
    state: string
    domain: string
    logs: string
  outbox:
    entities: string[]
    actions: string[]
    condition: expression
    maxAttempts: number
  migrations: {}
  crossSource:
    maxRows: number
  observability: object
  queue:
    config: object
    consumers:
      - name: string
        config: object
        subscribe: object
        execute: expression
```

## Secciones principales {#main-sections}

| Clave          | Descripción                                                                                  |
|:---------------|:---------------------------------------------------------------------------------------------|
| name           | Un nombre para las personas (λORM no lo usa).                                                |
| description    | Para qué sirve el esquema (λORM no lo usa).                                                  |
| version        | La versión del esquema.                                                                      |
| domain         | El modelo de negocio: enums y entidades.                                                     |
| application    | Los proyectos de la aplicación: consultas, scripts, listeners, tareas y funciones (ver [Aplicación](SchemaDefinition-Application.md)). |
| infrastructure | Cómo y dónde se guardan los datos: mappings, fuentes, stages, vistas, y los servicios opcionales (outbox, migraciones, observabilidad). |

## Dominio {#domain}

| Clave    | Descripción                    |
|----------|--------------------------------|
| enums    | Los enums del modelo.          |
| entities | Las entidades del modelo.      |
| abstracts | Las entidades abstractas: solo se usan como base de otras entidades (ver [Abstract y extends](#abstract-and-extends-in-entity)). |

- Un **enum** se puede usar como tipo de una propiedad.
- Una **entidad** se define con sus propiedades, relaciones, claves, índices y restricciones.

Los enums y sus valores, las entidades, las propiedades y las relaciones pueden tener una `description`. λORM no la
usa para ejecutar consultas: se da con el dominio de una vista, en los typings del gateway (como JSDoc, que el editor
de consultas muestra al pasar el mouse) y en el código que genera `dgw build` (como los comentarios de documentación
de cada lenguaje).

### Enum {#enum}

Un enum define un conjunto de valores que luego se puede usar como tipo de una propiedad.

| Clave    | Descripción                                                 | Obligatorio |
|----------|-------------------------------------------------------------|:--------:|
| name     | Nombre del enum.                                            | sí       |
| description | Qué es el enum. Cada uno de sus `values` puede tener también su propia `description`. |  |
| values   | Valores del enum (`name` y `value`).                        | sí       |
| extends  | Nombre de otro enum cuyos valores hereda este enum.         |          |
| abstract | El enum solo se usa como base para otros enums.             |          |

Cuando un valor no tiene `value`, se usa su `name`.

#### Ejemplo de enum {#enum-example}

En este ejemplo se define el enum **DeviceType** y se usa como tipo de la propiedad **type** de la entidad **Devices**.

```yaml
domain:
  enums:
    - name: DeviceType
      values:
        - name: phone
          value: phone
        - name: computer
          value: computer
        - name: robot
          value: robot
  entities:
    ...
    - name: Devices
      extends: Products
      primaryKey: ["id"]
      uniqueKey: ["name"]
      properties:
        - name: id
          length: 32
          required: true
          default: 'concat(type,"-",switch(type){case"phone":imei;default:mac;})'
        - name: type
          length: 16
          required: true
          enum: DeviceType
        - name: name
          length: 32
          required: true
    ...
```

### Entidad {#entity}

Una entidad se define con sus propiedades, relaciones y restricciones.

| Clave         | Descripción                                                                                       | Obligatorio |
|---------------|---------------------------------------------------------------------------------------------------|:--------:|
| name          | Nombre de la entidad. Un nombre con un punto (`Orders.details`) define una [entidad compuesta](SchemaDefinition-Composite.md). | sí |
| description   | Qué es la entidad. Una entidad que la extiende no la hereda.                                       |          |
| properties    | Propiedades de la entidad.                                                                        | sí       |
| abstract      | La entidad solo se usa como base para otras entidades (no se crea ninguna tabla para ella). Una entidad de `domain.abstracts` es abstracta sin decirlo. |          |
| extends       | Nombre de la entidad (abstracta o no) de la que hereda, o una lista de ellas (`[Audited, Located]`). |          |
| singular      | Nombre en singular, usado para las clases que genera `dgw build` (por defecto se deduce del nombre). |  |
| view          | La entidad es una vista: push no crea ninguna tabla para ella (ver más abajo).                     |          |
| primaryKey    | Propiedades de la clave primaria.                                                                 |          |
| uniqueKey     | Propiedades de la clave única.                                                                    |          |
| required      | Propiedades obligatorias (equivale a `required: true` en cada una de ellas).                      |          |
| indexes       | Índices (ver [Índice](#index)).                                                                   |          |
| relations     | Relaciones con otras entidades.                                                                   |          |
| constraints   | Restricciones que se validan al escribir un registro.                                             |          |
| observability | `trace`: una condición que decide cuáles de sus sentencias se trazan, en lugar de las reglas de trazas (ver [Observabilidad](Observability.md)). |  |

Las propiedades de la clave primaria y de la clave única son obligatorias salvo que indiquen lo contrario; una propiedad `autoIncrement` nunca es obligatoria (la base de datos da su valor).

#### Abstract y extends en la entidad {#abstract-and-extends-in-entity}

En este ejemplo se define la entidad abstracta **Positions**, y la entidad **Countries** la extiende: Countries obtiene las propiedades `latitude` y `longitude`.

```yaml
domain:
  entities:
    - name: Positions
      abstract: true
      properties:
        - name: latitude
          length: 16
        - name: longitude
          length: 16
    - name: Countries
      extends: Positions
      primaryKey: ["iso3"]
      uniqueKey: ["name"]
      properties:
        - name: name
          required: true
        - name: iso3
          length: 3
          required: true
```

No hace falta que una entidad sea abstracta para poder extenderla. Ver [Extend](SchemaExample-Extend.md).

Lo que una entidad hereda de las entidades que extiende:

| De la base | En la entidad |
|------------|---------------|
| `properties`, `relations` | Las de la base van primero (también en las columnas de una tabla que crea `push`), después las propias de la entidad. Una propiedad o relación que la entidad vuelve a decir cambia solo lo que dice: `{ name: location, target: areas }` conserva el `from`, `entity`, `to` y `weak` de la relación de la base. |
| `primaryKey`, `uniqueKey` | Los de la base, cuando la entidad no tiene. |
| `constraints`, `indexes`, `required` | Los de la base, más los de la entidad. El nombre de un índice lleva la tabla como prefijo, así un índice heredado no choca. |
| `observability.trace` | El de la base, cuando la entidad no tiene. |

- **`extends` puede ser una lista** (`extends: [Audited, Located]`): las bases se heredan en orden, cada una con su
  propia cadena resuelta antes; una propiedad o relación que tienen dos bases viene de la primera. Una base que no
  existe, o un ciclo, es un `SchemaError`.
- `extends` se resuelve **antes** de completar los valores por defecto: lo que la entidad no dice viene de su base, no
  de un valor por defecto.
- **`domain.abstracts`** tiene las entidades abstractas, aparte de `domain.entities`: una entidad ahí es abstracta sin
  `abstract: true`, y `extends` nombra una entidad de cualquiera de las dos listas. `abstract: true` en `entities`
  sigue funcionando.
- El schema **completado** conserva las entidades abstractas en `domain.abstracts`, fuera de `domain.entities`. Cada
  entidad conserva su `extends`, y cada propiedad y relación heredada dice de dónde viene (`inheritedFrom: Audited`).
- Una lista escrita sin ítems (`properties:` solo, que YAML lee como `null`) está vacía.

Ver [Varias bases y domain.abstracts](SchemaExample-Extend.md#several-bases-and-domainabstracts).

#### Definir una entidad como vista {#set-entity-as-view}

Este ejemplo define la entidad **Users** como vista, porque su tabla la gestiona un sistema externo.
Push no crea ninguna tabla para una entidad vista, y los comandos de stage no la modifican.
(Es una tabla o vista de la base de datos; las [vistas del esquema](Views.md), `infrastructure.views`, son otra cosa.)

```yaml
domain:
  entities:
    ...
    - name: Users
      view: true
      extends: Basics
      primaryKey: ["username"]
      uniqueKey: ["email"]
      properties:
        - name: username
          length: 32
          required: true
        - name: firstname
          required: true
        - name: lastname
    ...
```

### Propiedad {#property}

| Clave         | Descripción                                                                         | Obligatorio | Por defecto |
|---------------|-------------------------------------------------------------------------------------|:--------:|:----------:|
| name          | Nombre de la propiedad.                                                             | sí       |            |
| description   | Qué es la propiedad. Una propiedad heredada conserva la suya.                       |          |            |
| type          | Tipo de la propiedad (ver [Tipos de propiedad](#property-types)).                   |          | string     |
| length        | Longitud de una propiedad string, o las dimensiones de un `vector`.                 |          | ver más abajo |
| required      | La propiedad no puede ser nula.                                                     |          | false      |
| autoIncrement | El valor lo genera la base de datos (o la API, en una fuente Http).                 |          | false      |
| enum          | Nombre del enum al que debe pertenecer el valor.                                    |          |            |
| view          | La propiedad no se guarda: su valor viene de `readExp`.                             |          | false      |
| default       | Expresión que evalúa λORM para establecer el valor al insertar un registro.         |          |            |
| readExp       | Expresión de lectura, resuelta en la fuente (base de datos).                        |          |            |
| readValue     | Expresión que evalúa λORM sobre el valor leído de la fuente.                        |          |            |
| writeValue    | Expresión que evalúa λORM sobre el valor antes de escribirlo.                       |          |            |
| key           | Valor fijo que se usa para filtrar lecturas y actualizaciones, y que se asigna al insertar. |  |            |
| pii           | El tipo de dato personal que contiene (`email`, `phone`, `card`, `id`, `name` u otra palabra), para que una vista pueda enmascararlo, hashearlo o excluirlo (ver [Datos personales](Views.md#personal-data-pii)). |  |  |

#### Tipos de propiedad {#property-types}

| Tipo      | Valor en JSON            | Columna que crea push (por defecto)                                                        |
|-----------|--------------------------|--------------------------------------------------------------------------------------------|
| string    | string                   | `VARCHAR(length)`; sin `length`: `TEXT` en PostgreSQL, `VARCHAR(80)` en los demás motores (Oracle `VARCHAR2`) |
| integer   | number                   | `INTEGER` (Oracle `NUMBER(10)`)                                                            |
| decimal   | number                   | `DECIMAL(10,4)` (Oracle `NUMBER(19,4)`)                                                    |
| boolean   | boolean                  | `BOOLEAN` (SqlServer `BIT`, Oracle `CHAR(1)`)                                              |
| dateTime  | ISO 8601 text            | `TIMESTAMP` (PostgreSQL), `DATETIME` (MySQL, MariaDB, SqlServer, SQLite), `DATE` (Oracle)  |
| date      | ISO 8601 text            | `DATE` (SqlServer `SMALLDATETIME`)                                                         |
| time      | text (`HH:mm:ss`)        | `TIME` (Oracle `DATE`)                                                                     |
| json      | objeto o lista           | `JSONB` (PostgreSQL), `JSON` (MySQL, MariaDB, SQLite), `NVARCHAR(MAX)` (SqlServer), `CLOB` (Oracle) |
| text      | string                   | `TEXT` (Oracle `CLOB`)                                                                     |
| point     | `Point` de GeoJSON       | `geography(Point, 4326)` (PostgreSQL con PostGIS), `POINT SRID 4326` (MySQL), `POINT` (MariaDB), `geography` (SqlServer), `SDO_GEOMETRY` (Oracle con Spatial), `TEXT` (SQLite, sin las funciones geográficas) |
| vector    | number[]                 | `vector(length)` (PostgreSQL con pgvector), `VECTOR(length)` (MariaDB 11.7, SQL Server 2025), `VECTOR(length, FLOAT32)` (Oracle 23ai); no en MySQL, SQLite ni MongoDB |

En MongoDB cada valor se guarda como un campo del documento (un `point` como GeoJSON).

- **json**: los objetos y las listas se escriben y se leen como tales (no hace falta llamar a `JSON.stringify` ni a `JSON.parse`). Una consulta puede leer y escribir una ruta dentro de él (`p.meta.address.city`); ver [JSON, vectores y puntos](../queries/JsonVectorsPoints.md).
- **text**: un texto largo, sin `length`. Es un string en las expresiones: un valor que parece una fecha se escribe y se lee tal como es.
- **point**: un punto GeoJSON, `{ "type": "Point", "coordinates": [longitude, latitude] }`, que se escribe y se lee como tal; se usa con `distance`, `within` e `inside`.
- **vector**: una lista de números cuyas dimensiones son su `length` (por ejemplo las 1536 de un embedding); se usa con `cosineDistance`, `l2Distance` e `innerProduct`.
- **dateTime**: en PostgreSQL el valor se escribe con milisegundos y su desplazamiento horario, por lo que una columna `timestamptz` (ver `dbType` en [Mapping de propiedad](#property-mapping)) conserva el instante exacto.
- **string sin longitud**: en PostgreSQL es ilimitado (`TEXT`); en los demás motores es `VARCHAR(80)`, así que hay que definir `length` cuando un valor puede ser más largo.
- `''`, `0` y `false` son valores, nunca NULL (Oracle es la excepción: guarda `''` como NULL).

Ver también [Motores de base de datos](Engines.md) para las diferencias entre motores.

En este ejemplo `name` no tiene longitud, `settings` es un objeto JSON, `createdAt` una fecha y hora, `location` un punto y `embedding` un vector de 1536 dimensiones:

```yaml
domain:
  entities:
    - name: Products
      primaryKey: ["id"]
      properties:
        - name: id
          length: 36
          required: true
        - name: name                # TEXT on PostgreSQL, VARCHAR(80) elsewhere
          required: true
        - name: settings
          type: json                # { "color": "red", "tags": ["a", "b"] } in and out as an object
        - name: createdAt
          type: dateTime
        - name: location
          type: point               # { "type": "Point", "coordinates": [-58.38, -34.6] }
        - name: embedding
          type: vector
          length: 1536
```

#### Definir una propiedad como vista y readExp {#set-property-as-view-and-readexp}

Una propiedad vista no se guarda en la base de datos (push no crea ninguna columna para ella): su valor se calcula al leer, con la expresión de **readExp**.
En este ejemplo `fullName` se construye a partir de `lastname` y `firstname`.

```yaml
domain:
  entities:
    ...
    - name: Users
      extends: Basics
      primaryKey: ["username"]
      uniqueKey: ["email"]
      properties:
        - name: username
          length: 32
          required: true
        - name: firstname
          required: true
        - name: lastname
          required: true
        - name: fullName
          view: true
          readExp: concat(lastname,", ",firstname)
    ...
```

**readExp** también se puede definir en una propiedad que se guarda: la expresión se aplica al leer, y al escribir no cambia nada.
Como se traduce al lenguaje de la fuente, solo puede usar funciones que λORM traduce (`concat`, `substring`, `upper`, `iif`…).

#### Valor por defecto en la propiedad {#default-value-in-property}

Cuando se inserta un registro sin valor para la propiedad, λORM (no la base de datos) evalúa la expresión de **default** y escribe su resultado.
En este ejemplo el `id` de un grupo se construye a partir de su nombre.

```yaml
domain:
  entities:
    - name: Groups
      extends: Basics
      primaryKey: ["id"]
      uniqueKey: ["name"]
      properties:
        - name: id
          length: 32
          default: lower(substring(replace(name," ","-"),0,32))
          required: true
        - name: name
          length: 32
          required: true
```

Un `default` también puede leer el [contexto](Context.md) de quien ejecuta la consulta, por ejemplo `default: context.tenant`.

#### Valor de lectura y escritura en la propiedad {#read-and-write-value-in-property}

**readValue** y **writeValue** los evalúa λORM: **writeValue** transforma el valor antes de escribirlo, y **readValue** transforma el valor leído de la base de datos.
En este ejemplo el email se guarda cifrado y se devuelve descifrado; la clave viene de una variable de entorno.

```yaml
domain:
  entities:
    ...
    - name: Users
      extends: Basics
      primaryKey: ["username"]
      uniqueKey: ["email"]
      properties:
        - name: username
          length: 32
          required: true
        - name: email
          required: true
          length: 255
          writeValue: encrypt(lower(email),"${USERS_SECRET_KEY}")
          readValue: decrypt(email,"${USERS_SECRET_KEY}")
    ...
```

La base de datos guarda lo que da `writeValue`, así que una propiedad con `readValue` no se puede comparar en un
`filter`, un `having` o un `sort`: eso es un error que explica por qué, en lugar de una
consulta que no encuentra nada. Si es nula (`isNull(p.email)`) y `count` funcionan como siempre.

#### Valor key en la propiedad {#key-value-in-property}

El valor definido en **key** se usa como filtro en las consultas de lectura, actualización y eliminación, y se asigna a la propiedad al insertar un registro.

Esto es útil para definir varias entidades sobre la misma tabla o colección.
En este ejemplo una tabla **Locations** guarda países, estados y ciudades, y cada uno se trabaja como una entidad separada:

```yaml
domain:
  entities:
    - name: Locations
      abstract: true
      primaryKey: ["type","code"]
      uniqueKey: ["type","name"]
      properties:
        - name: code
          required: true
          length: 16
        - name: type
          required: true
          length: 16
        - name: name
          required: true
    - name: Countries
      extends: Locations
      properties:
        - name: type
          key: 'country'
    - name: States
      extends: Locations
      properties:
        - name: type
          key: 'state'
    - name: Cities
      extends: Locations
      properties:
        - name: type
          key: 'city'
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
```

### Índice {#index}

| Clave    | Descripción                                                                                       | Obligatorio |
|----------|---------------------------------------------------------------------------------------------------|:--------:|
| name     | Nombre del índice.                                                                                | sí       |
| fields   | Propiedades del índice.                                                                           | sí       |
| type     | Un tipo de índice del motor: `hnsw` o `ivfflat` para un vector, `spatial` para un punto.         |          |
| distance | La distancia de un índice de vectores: `cosine`, `l2` o `ip`.                                     |          |
| unique   | Un índice único (`CREATE UNIQUE INDEX`; en MongoDB, un índice único). `uniqueKey` sigue siendo la clave natural de la entidad. |          |

Push crea cada índice con la plantilla del dialecto para su `type` (y `distance`); un dialecto sin esa plantilla no lo soporta. Hoy `hnsw` existe en PostgreSQL, MariaDB y Oracle, `ivfflat` solo en PostgreSQL, y `spatial` en PostgreSQL (GIST), MySQL, MariaDB y SQL Server. En MongoDB (Atlas), un índice vectorial es un índice de búsqueda vectorial, y sus otros campos son por los que filtra la búsqueda (ver [Vectores](../queries/JsonVectorsPoints.md#vectors)).

```yaml
domain:
  entities:
    - name: Documents
      primaryKey: ["id"]
      indexes:
        - { name: ix_title, fields: [title] }
        - { name: ix_embedding, fields: [embedding], type: hnsw, distance: cosine }
      properties:
        - { name: id, type: integer, autoIncrement: true }
        - { name: title, length: 200 }
        - { name: embedding, type: vector, length: 1536 }
    - name: Stores
      primaryKey: ["id"]
      indexes:
        - { name: ix_location, fields: [location], type: spatial }
      properties:
        - { name: id, type: integer, autoIncrement: true }
        - { name: location, type: point, required: true }
```

### Relación {#relation}

| Clave     | Descripción                                                                                         | Obligatorio | Por defecto |
|-----------|-----------------------------------------------------------------------------------------------------|:--------:|:---------:|
| name      | Nombre de la relación.                                                                              | sí       |           |
| description | Qué es la relación. Una relación heredada conserva la suya.                                         |          |           |
| from      | Propiedad de esta entidad, o una lista de propiedades para una relación de varios campos.           | sí       |           |
| entity    | Entidad relacionada.                                                                                | sí       |           |
| to        | Propiedad de la entidad relacionada, o una lista con tantas propiedades como `from`.                | sí       |           |
| type      | Tipo de la relación (ver más abajo).                                                                |          | oneToMany |
| composite | Los registros relacionados forman parte de esta entidad (ver [Entidad compuesta](SchemaDefinition-Composite.md)). |  | false |
| weak      | Push no crea ninguna clave foránea para la relación (por ejemplo entre entidades de distintas fuentes). |      | false     |
| target    | Nombre de la relación inversa que se crea en la entidad relacionada.                                |          |           |

El tipo de la relación determina qué devuelve:

| Tipo      | Significado                                                          | Devuelve        |
|-----------|----------------------------------------------------------------------|-----------------|
| oneToMany | Muchos registros de esta entidad referencian un registro de `entity`. | un objeto      |
| manyToOne | Muchos registros de `entity` referencian este registro.              | una lista       |
| oneToOne  | Un registro de esta entidad se relaciona con un registro de `entity`. | un objeto      |

Ten en cuenta que los nombres indican cuántos registros de **esta** entidad hay por cada registro de `entity`: un pedido tiene una relación `oneToMany` con su cliente (muchos pedidos, un cliente), y el cliente una relación `manyToOne` con sus pedidos.
Las relaciones `manyToOne` siempre son weak.

#### Relación de varios campos {#relation-of-several-fields}

Cuando la clave de la entidad relacionada tiene más de un campo, `from` y `to` son listas de la misma longitud, emparejadas en orden:

```yaml
relations:
  - name: area
    from: [locationId, areaId]
    entity: Areas
    to: [locationId, code]
```

#### Relación target {#target-relation}

Con **target**, la relación inversa se crea en la entidad relacionada.
Por ejemplo, si la entidad **DeviceStatuses** tiene una relación con **Devices** con `target: statuses`, se crea en **Devices** una relación llamada **statuses**.
El tipo de la relación target depende del tipo de la relación de origen:

| Origen    | Target    |
|-----------|-----------|
| oneToMany | manyToOne |
| oneToOne  | oneToOne  |

```yaml
domain:
  entities:
    - name: DeviceStatuses
      extends: Basics
      primaryKey: ["id"]
      indexes:
        - name: time
          fields: ["time"]
      properties:
        - name: id
          type: integer
          required: true
          autoIncrement: true
        - name: deviceId
          length: 32
          required: true
        - name: time
          type: dateTime
      relations:
        - name: device
          from: deviceId
          entity: Devices
          to: id
          target: statuses
```

### Restricción {#constraint}

| Clave     | Descripción                         | Obligatorio |
|-----------|-------------------------------------|:--------:|
| message   | Mensaje que se devuelve cuando falla. | sí     |
| condition | Expresión booleana que se evalúa.   | sí       |

Las restricciones son expresiones que evalúa λORM al insertar o actualizar un registro.
El ORM también crea restricciones a partir de otras definiciones, por ejemplo:

- Una propiedad obligatoria obtiene una restricción que comprueba que no sea nula.
- Una propiedad cuyo tipo es un **enum** obtiene una restricción que comprueba que el valor pertenezca al enum.

Se pueden añadir restricciones propias con un **message** y una **condition**: cuando la condición no se cumple, la escritura falla con el mensaje.
En este ejemplo se validan el formato del email y el orden de dos fechas:

```yaml
domain:
  entities:
    - name: Users
      properties:
        ...
        - name: email
          required: true
          length: 255
          writeValue: encrypt(lower(email),"${USERS_SECRET_KEY}")
          readValue: decrypt(email,"${USERS_SECRET_KEY}")
      constraints:
        - message: invalid email
          condition: test(email,"^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$")
    - name: Files
      properties:
        - name: id
          length: 255
          required: true
        - name: type
          length: 16
          required: true
          enum: FileType
        - name: deviceId
          length: 32
          required: true
        - name: startDate
          type: dateTime
          required: true
        - name: endDate
          type: dateTime
          required: true
      constraints:
        - message: endDate cannot be less than startDate
          condition: startDate<=endDate
```

## Aplicación {#application}

La aplicación es una lista de proyectos, cada uno en su propio archivo:

```yaml
application:
  projects:
    - name: Crm
      file: projects/crm.yaml
```

| Clave    | Descripción                                                                                            |
|:---------|:-------------------------------------------------------------------------------------------------------|
| projects | Los proyectos: `name` (un identificador, el prefijo de sus listeners y tareas) y `file` (relativo al esquema), o su `content` escrito aquí. |

Un proyecto tiene carpetas y elementos: [consultas](SchemaDefinition-Application.md#queries),
[scripts](SchemaDefinition-Application.md#scripts), [listeners](SchemaDefinition-Application.md#listeners), [tareas](SchemaDefinition-Application.md#tasks) y las funciones
[de expresión](SchemaDefinition-Application.md#expression-functions), [de dialecto](SchemaDefinition-Application.md#dialect-functions)
y [de transformación](SchemaDefinition-Application.md#transformation-functions). Ver
[Aplicación](SchemaDefinition-Application.md).

## Infraestructura {#infrastructure}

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

### Mapping {#mapping}

Un mapping define cómo se guardan las entidades en las tablas o colecciones de una base de datos.
Las entidades y propiedades que no se enumeran se mapean a una tabla o columna con el mismo nombre.

| Clave    | Descripción                                                | Obligatorio |
|----------|------------------------------------------------------------|:--------:|
| name     | Nombre del mapping.                                        | sí       |
| entities | Mappings de entidad.                                       |          |
| extends  | Nombre de un mapping cuyos mappings de entidad hereda este. |         |

#### Mapping de entidad {#entity-mapping}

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

##### Abstract y extends en el mapping de entidad {#abstract-and-extends-in-entity-mapping}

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

##### Filtro en el mapping de entidad {#filter-in-entity-mapping}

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

#### Mapping de propiedad {#property-mapping}

| Clave           | Descripción                                                                         | Obligatorio | Por defecto       |
|-----------------|-------------------------------------------------------------------------------------|:--------:|:-----------------:|
| name            | Nombre de la propiedad.                                                             | sí       |                   |
| mapping         | Nombre de la columna en la base de datos (o del campo en la API).                   |          | el nombre de la propiedad |
| readMappingExp  | Expresión de lectura, resuelta en la fuente.                                        |          |                   |
| dbType          | Tipo de columna que usa push (DDL), en lugar del que se deduce del tipo de la propiedad. |     |                   |
| previousMapping | Nombre anterior de la columna: push renombra la columna en lugar de añadir una nueva. |        |                   |

##### Tipo de columna en el mapping de propiedad {#column-type-in-property-mapping}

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

##### Renombrar una columna con previousMapping {#rename-a-column-with-previousmapping}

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

##### Expresión de lectura en el mapping de propiedad {#read-expression-in-property-mapping}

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

### Fuente {#source}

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

#### Definir la conexión en la fuente {#set-connection-in-source}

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

### Stage {#stage}

Un stage es un escenario: sus reglas deciden qué fuente usa cada entidad.
Una consulta se ejecuta en el stage indicado en sus opciones; si no se indica ninguno, se ejecuta en el primer stage.

| Clave   | Descripción                                                                  | Obligatorio |
|---------|------------------------------------------------------------------------------|:--------:|
| name    | Nombre del stage.                                                            | sí       |
| description | Para qué es el stage.                                                    |          |
| sources | Reglas de fuente.                                                            | sí       |
| seed    | Archivos de datos con los que empieza el stage, relativos al esquema, aplicados en orden (ver [Seed](SchemaSynchronization-Seed.md)). |  |

#### Regla de fuente {#source-rule}

| Clave     | Descripción                                    | Obligatorio | Por defecto |
|-----------|------------------------------------------------|:--------:|:-------:|
| name      | Nombre de la fuente.                           | sí       |         |
| condition | Expresión booleana que selecciona la fuente.   |          | true    |

#### Condición en la regla de fuente {#condition-on-source-rule}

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

#### Fuente comodín {#catch-all-source}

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

### Vista {#view}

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

#### Vista de entidad {#entity-view}

| Clave      | Descripción                                                                        | Requerido |
|------------|------------------------------------------------------------------------------------|:--------:|
| name       | Nombre de una entidad, o un patrón con `*` (`*`, `Device*`, `*Files`).             | sí       |
| description | La descripción de la entidad en esta vista, en lugar de la del dominio.           |          |
| childs     | `true`: incluye también las entidades hijas (las de destino de sus relaciones `manyToOne`; recursivamente por las composite). Sobre un patrón, las hijas de cada entidad que encuentra. |  |
| filter     | Las filas de la entidad en la vista: una condición sobre sus propiedades y el [contexto](Context.md), agregada a toda sentencia sobre ella. |  |
| properties | Las propiedades que incluye. Sin `properties`, todas las del dominio.              |          |
| relations  | `[{ name, description }]`: la descripción de una relación de la entidad en esta vista. |      |

Una entidad que la vista no lista no existe en ella: toda sentencia sobre ella es un `ViewError`.

#### Vista de propiedad {#property-view}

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
relaciones que la vista mantiene están siempre y no se pueden excluir.

##### Exclude en la vista de propiedad {#exclude-in-property-view}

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

##### Expresión de lectura en la vista de propiedad {#read-expression-in-property-view}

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

#### Rol {#role}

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

### Paths {#paths}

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

### Outbox {#outbox}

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

### Migraciones {#migrations}

Con `migrations: {}`, λORM añade la entidad `LambdaOrmMigrations` al dominio, y cada `push` registra en ella, por fuente, lo que hizo y cómo deshacerlo. Ese historial es lo que usa `dgw migrate` para volver a una versión. Ver [Migraciones](SchemaSynchronization-Migrations.md).

```yaml
infrastructure:
  migrations: {}
```

### Entre fuentes {#cross-source}

Una consulta cuyo `map`, `sort` o `having` lee campos de una entidad de otra fuente se resuelve en parte en memoria. Para ordenar, agrupar o paginar en memoria trae como máximo `maxRows` filas (10000 por defecto), y falla con un `CrossSourceError` cuando hay más, en lugar de devolver un resultado parcial. `options.maxRows` lo cambia para una consulta. Ver [Consultas entre fuentes](../queries/CrossSource.md).

```yaml
infrastructure:
  crossSource:
    maxRows: 50000
```

### Observabilidad {#observability}

`observability` configura logs, métricas y trazas con OpenTelemetry. Ver [Observabilidad](Observability.md).

### Queue {#queue}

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
