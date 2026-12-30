# Dominio {#domain}

Esta página es la referencia de la sección `domain` del esquema: los enums, las entidades y sus propiedades, índices,
relaciones y restricciones. El archivo completo y sus otras secciones están en [Definición](SchemaDefinition.md).

| Clave    | Descripción                    |
|----------|--------------------------------|
| enums    | Los enums del modelo.          |
| entities | Las entidades del modelo.      |
| abstracts | Las entidades abstractas: solo se usan como base de otras entidades (ver [Abstract y extends](#abstract-and-extends-in-entity)). |
| procedures | Los procedimientos y funciones de la base que se pueden llamar (ver [Procedimientos y funciones](#procedure)). |

- Un **enum** se puede usar como tipo de una propiedad.
- Una **entidad** se define con sus propiedades, relaciones, claves, índices y restricciones.

Los enums y sus valores, las entidades, las propiedades y las relaciones pueden tener una `description`. λORM no la
usa para ejecutar consultas: se da con el dominio de una vista, en los typings del gateway (como JSDoc, que el editor
de consultas muestra al pasar el mouse) y en el código que genera `dgw build` (como los comentarios de documentación
de cada lenguaje).

## Enum {#enum}

Un enum define un conjunto de valores que luego se puede usar como tipo de una propiedad.

| Clave    | Descripción                                                 | Obligatorio |
|----------|-------------------------------------------------------------|:--------:|
| name     | Nombre del enum.                                            | sí       |
| description | Qué es el enum. Cada uno de sus `values` puede tener también su propia `description`. |  |
| values   | Valores del enum (`name` y `value`).                        | sí       |
| extends  | Nombre de otro enum cuyos valores hereda este enum.         |          |
| abstract | El enum solo se usa como base para otros enums.             |          |

Cuando un valor no tiene `value`, se usa su `name`.

### Ejemplo de enum {#enum-example}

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

## Entidad {#entity}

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

### Abstract y extends en la entidad {#abstract-and-extends-in-entity}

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

### Definir una entidad como vista {#set-entity-as-view}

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

## Propiedad {#property}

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

### Tipos de propiedad {#property-types}

| Tipo      | Valor en JSON            | Columna que crea push (por defecto)                                                        |
|-----------|--------------------------|--------------------------------------------------------------------------------------------|
| string    | string                   | `VARCHAR(length)`; sin `length`: `TEXT` en PostgreSQL, `VARCHAR(80)` en los demás motores (Oracle `VARCHAR2`, SqlServer `NVARCHAR`) |
| integer   | number                   | `INTEGER` (Oracle `NUMBER(10)`)                                                            |
| decimal   | number                   | `DECIMAL(10,4)` (Oracle `NUMBER(19,4)`)                                                    |
| boolean   | boolean                  | `BOOLEAN` (SqlServer `BIT`, Oracle `CHAR(1)`)                                              |
| dateTime  | ISO 8601 text            | `TIMESTAMP` (PostgreSQL), `DATETIME` (MySQL, MariaDB, SqlServer, SQLite), `DATE` (Oracle)  |
| date      | ISO 8601 text            | `DATE`                                                                                     |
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
- **dateTime**: en PostgreSQL el valor se escribe con milisegundos y su desplazamiento horario, por lo que una columna `timestamptz` (ver `dbType` en [Mapping de propiedad](SchemaDefinition-Infrastructure.md#property-mapping)) conserva el instante exacto.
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

### Definir una propiedad como vista y readExp {#set-property-as-view-and-readexp}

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

### Valor por defecto en la propiedad {#default-value-in-property}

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

### Valor de lectura y escritura en la propiedad {#read-and-write-value-in-property}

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

### Valor key en la propiedad {#key-value-in-property}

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

## Índice {#index}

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

## Relación {#relation}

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

### Relación de varios campos {#relation-of-several-fields}

Cuando la clave de la entidad relacionada tiene más de un campo, `from` y `to` son listas de la misma longitud, emparejadas en orden:

```yaml
relations:
  - name: area
    from: [locationId, areaId]
    entity: Areas
    to: [locationId, code]
```

### Relación target {#target-relation}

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

## Restricción {#constraint}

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

## Procedimientos y funciones {#procedure}

Los procedimientos y funciones de la base que se pueden llamar. Solo se pueden llamar los declarados aquí: no hay SQL del
cliente.

| Clave | Descripción | Obligatorio |
|---|---|:---:|
| name | Su nombre en el dominio. | sí |
| kind | `procedure` (por defecto) o `function`. | |
| parameters | Cada uno con su `name`, `type` (`string` por defecto) y `mode`: `in` (por defecto), `out` o `inout`. Los de una función son `in`. | |
| result | La entidad de las filas que responde, cuando responde filas. | |
| returns | El tipo del valor de una función. | |

Sus nombres en la base, y los de sus parámetros, van en el [mapping](SchemaDefinition-Infrastructure.md#mapping):

```yaml
domain:
  procedures:
    - name: countCustomers
      parameters:
        - name: country
        - name: total
          type: integer
          mode: out
    - name: customersOf
      kind: function
      parameters:
        - name: country
      result: Customers
    - name: withTax
      kind: function
      parameters:
        - name: price
          type: decimal
      returns: decimal
infrastructure:
  mappings:
    - name: shop
      procedures:
        - name: countCustomers
          mapping: sp_count_customers
          parameters:
            - name: country
              mapping: p_country
            - name: total
              mapping: p_total
        - name: customersOf
          mapping: customers_of
        - name: withTax
          mapping: with_tax
```

Se llaman con [`POST /call/{name}`](../data-gateway/Rest.md#call), y el rol necesita la acción `call`. Una función se puede usar
además por su nombre dentro de una consulta, y se ejecuta en la base:

```ts
Customers.filter(p => p.id == 1).map(p => ({ name: p.name, total: withTax(p.id) }))
```

Funcionan en PostgreSQL, MySQL, MariaDB, SQL Server y Oracle. Las filas de un procedimiento salen de su último parámetro en
PostgreSQL (`OUT refcursor`) y en Oracle (`SYS_REFCURSOR`), que no se declara. En SQL Server, una función usada en una consulta
se mapea con su schema (`dbo.with_tax`). Los demás motores responden un error.
