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

Las entidades y los enums del modelo de negocio tienen su propia página: [Dominio](SchemaDefinition-Domain.md).

- [Enum](SchemaDefinition-Domain.md#enum){#enum .moved}
    - [Ejemplo de enum](SchemaDefinition-Domain.md#enum-example){#enum-example .moved}
- [Entidad](SchemaDefinition-Domain.md#entity){#entity .moved}
    - [Abstract y extends en la entidad](SchemaDefinition-Domain.md#abstract-and-extends-in-entity){#abstract-and-extends-in-entity .moved}
    - [Definir una entidad como vista](SchemaDefinition-Domain.md#set-entity-as-view){#set-entity-as-view .moved}
- [Propiedad](SchemaDefinition-Domain.md#property){#property .moved}
    - [Tipos de propiedad](SchemaDefinition-Domain.md#property-types){#property-types .moved}
    - [Definir una propiedad como vista y readExp](SchemaDefinition-Domain.md#set-property-as-view-and-readexp){#set-property-as-view-and-readexp .moved}
    - [Valor por defecto en la propiedad](SchemaDefinition-Domain.md#default-value-in-property){#default-value-in-property .moved}
    - [Valor de lectura y escritura en la propiedad](SchemaDefinition-Domain.md#read-and-write-value-in-property){#read-and-write-value-in-property .moved}
    - [Valor key en la propiedad](SchemaDefinition-Domain.md#key-value-in-property){#key-value-in-property .moved}
- [Índice](SchemaDefinition-Domain.md#index){#index .moved}
- [Relación](SchemaDefinition-Domain.md#relation){#relation .moved}
    - [Relación de varios campos](SchemaDefinition-Domain.md#relation-of-several-fields){#relation-of-several-fields .moved}
    - [Relación target](SchemaDefinition-Domain.md#target-relation){#target-relation .moved}
- [Restricción](SchemaDefinition-Domain.md#constraint){#constraint .moved}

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

Cómo y dónde se guardan los datos tiene su propia página: [Infraestructura](SchemaDefinition-Infrastructure.md).

- [Mapping](SchemaDefinition-Infrastructure.md#mapping){#mapping .moved}
    - [Mapping de entidad](SchemaDefinition-Infrastructure.md#entity-mapping){#entity-mapping .moved}
        - [Abstract y extends en el mapping de entidad](SchemaDefinition-Infrastructure.md#abstract-and-extends-in-entity-mapping){#abstract-and-extends-in-entity-mapping .moved}
        - [Filtro en el mapping de entidad](SchemaDefinition-Infrastructure.md#filter-in-entity-mapping){#filter-in-entity-mapping .moved}
    - [Mapping de propiedad](SchemaDefinition-Infrastructure.md#property-mapping){#property-mapping .moved}
        - [Tipo de columna en el mapping de propiedad](SchemaDefinition-Infrastructure.md#column-type-in-property-mapping){#column-type-in-property-mapping .moved}
        - [Renombrar una columna con previousMapping](SchemaDefinition-Infrastructure.md#rename-a-column-with-previousmapping){#rename-a-column-with-previousmapping .moved}
        - [Expresión de lectura en el mapping de propiedad](SchemaDefinition-Infrastructure.md#read-expression-in-property-mapping){#read-expression-in-property-mapping .moved}
- [Fuente](SchemaDefinition-Infrastructure.md#source){#source .moved}
    - [Definir la conexión en la fuente](SchemaDefinition-Infrastructure.md#set-connection-in-source){#set-connection-in-source .moved}
- [Stage](SchemaDefinition-Infrastructure.md#stage){#stage .moved}
    - [Regla de fuente](SchemaDefinition-Infrastructure.md#source-rule){#source-rule .moved}
    - [Condición en la regla de fuente](SchemaDefinition-Infrastructure.md#condition-on-source-rule){#condition-on-source-rule .moved}
    - [Fuente comodín](SchemaDefinition-Infrastructure.md#catch-all-source){#catch-all-source .moved}
- [Vista](SchemaDefinition-Infrastructure.md#view){#view .moved}
    - [Vista de entidad](SchemaDefinition-Infrastructure.md#entity-view){#entity-view .moved}
    - [Vista de propiedad](SchemaDefinition-Infrastructure.md#property-view){#property-view .moved}
        - [Exclude en la vista de propiedad](SchemaDefinition-Infrastructure.md#exclude-in-property-view){#exclude-in-property-view .moved}
        - [Expresión de lectura en la vista de propiedad](SchemaDefinition-Infrastructure.md#read-expression-in-property-view){#read-expression-in-property-view .moved}
    - [Rol](SchemaDefinition-Infrastructure.md#role){#role .moved}
- [Paths](SchemaDefinition-Infrastructure.md#paths){#paths .moved}
- [Outbox](SchemaDefinition-Infrastructure.md#outbox){#outbox .moved}
- [Migraciones](SchemaDefinition-Infrastructure.md#migrations){#migrations .moved}
- [Entre fuentes](SchemaDefinition-Infrastructure.md#cross-source){#cross-source .moved}
- [Observabilidad](SchemaDefinition-Infrastructure.md#observability){#observability .moved}
- [Queue](SchemaDefinition-Infrastructure.md#queue){#queue .moved}
