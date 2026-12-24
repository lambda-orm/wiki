# Definition {#definition}

Diese Seite ist die Referenz der Schema-Datei (`lambdaORM.yaml`): ihre Struktur und jeder Schlüssel ihrer Abschnitte `domain`, `application` und `infrastructure`, jeweils mit einem Beispiel.
Verwenden Sie sie, wenn Sie ein Schema schreiben oder prüfen; für einen ersten Kontakt beginnen Sie mit [Verwendung des Schemas](Schema-Use.md) und dem [einfachen Beispiel](SchemaExample-Basic.md).

Das Schema enthält die gesamte Konfiguration, die das ORM benötigt. Es trennt das Geschäftsmodell (**Domäne**) von der Persistenz der Daten (**Infrastruktur**):

- In der Domäne sind die Entitäten und Enums, die das Geschäftsmodell abbilden, vollständig sauber, ohne irgendein Attribut, das sie an die Persistenz koppelt.
- Alle Abfragen werden gegen das Geschäftsmodell geschrieben und sind daher vom physischen Datenmodell entkoppelt.
- In der Infrastruktur wird alles definiert, was nötig ist, um die Daten in den verschiedenen Quellen zu speichern und zu lesen.

Das Schema kann in einer YAML- oder JSON-Datei geschrieben werden; das Gateway lädt es aus seinem Workspace (siehe [Verwendung des Schemas](Schema-Use.md)).

Alle Ausdrücke, mit denen Bedingungen und Aktionen definiert werden, werden von der Expression-Engine [3xpr](https://www.npmjs.com/package/3xpr) ausgewertet (siehe [Ausdrücke im Schema](SchemaDefinition-Expressions.md)), und jeder Wert kann aus einer Umgebungsvariablen stammen (siehe [Umgebungsvariablen](SchemaDefinition-EnvironmentVariables.md)).

## Struktur {#structure}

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

## Hauptabschnitte {#main-sections}

| Schlüssel      | Beschreibung                                                                                 |
|:---------------|:---------------------------------------------------------------------------------------------|
| name           | Ein Name für Menschen (λORM verwendet ihn nicht).                                            |
| description    | Wofür das Schema gedacht ist (λORM verwendet es nicht).                                      |
| version        | Die Version des Schemas.                                                                     |
| domain         | Das Geschäftsmodell: Enums und Entitäten.                                                    |
| application    | Die Projekte der Anwendung: Abfragen, Skripte, Listener, Tasks und Funktionen (siehe [Application](SchemaDefinition-Application.md)). |
| infrastructure | Wie und wo die Daten gespeichert werden: Mappings, Quellen, Stages, Views sowie die optionalen Dienste (Outbox, Migrationen, Observability). |

## Domäne {#domain}

Die Entitäten und Enums des Geschäftsmodells haben eine eigene Seite: [Domäne](SchemaDefinition-Domain.md).

- [Enum](SchemaDefinition-Domain.md#enum){#enum .moved}
    - [Enum-Beispiel](SchemaDefinition-Domain.md#enum-example){#enum-example .moved}
- [Entität](SchemaDefinition-Domain.md#entity){#entity .moved}
    - [Abstract und extends in der Entität](SchemaDefinition-Domain.md#abstract-and-extends-in-entity){#abstract-and-extends-in-entity .moved}
    - [Entität als View festlegen](SchemaDefinition-Domain.md#set-entity-as-view){#set-entity-as-view .moved}
- [Eigenschaft](SchemaDefinition-Domain.md#property){#property .moved}
    - [Eigenschaftstypen](SchemaDefinition-Domain.md#property-types){#property-types .moved}
    - [Eigenschaft als View und readExp festlegen](SchemaDefinition-Domain.md#set-property-as-view-and-readexp){#set-property-as-view-and-readexp .moved}
    - [Standardwert einer Eigenschaft](SchemaDefinition-Domain.md#default-value-in-property){#default-value-in-property .moved}
    - [Lese- und Schreibwert einer Eigenschaft](SchemaDefinition-Domain.md#read-and-write-value-in-property){#read-and-write-value-in-property .moved}
    - [Schlüsselwert einer Eigenschaft](SchemaDefinition-Domain.md#key-value-in-property){#key-value-in-property .moved}
- [Index](SchemaDefinition-Domain.md#index){#index .moved}
- [Beziehung](SchemaDefinition-Domain.md#relation){#relation .moved}
    - [Beziehung über mehrere Felder](SchemaDefinition-Domain.md#relation-of-several-fields){#relation-of-several-fields .moved}
    - [Target-Beziehung](SchemaDefinition-Domain.md#target-relation){#target-relation .moved}
- [Constraint](SchemaDefinition-Domain.md#constraint){#constraint .moved}

## Application {#application}

Die Anwendung ist eine Liste von Projekten, jedes in seiner eigenen Datei:

```yaml
application:
  projects:
    - name: Crm
      file: projects/crm.yaml
```

| Schlüssel | Beschreibung                                                                                           |
|:----------|:-------------------------------------------------------------------------------------------------------|
| projects  | Die Projekte: `name` (ein Bezeichner, das Präfix seiner Listener und Tasks) und `file` (relativ zum Schema) oder ihr hier geschriebener `content`. |

Ein Projekt hat Ordner und Elemente: [Abfragen](SchemaDefinition-Application.md#queries),
[Skripte](SchemaDefinition-Application.md#scripts), [Listener](SchemaDefinition-Application.md#listeners), [Tasks](SchemaDefinition-Application.md#tasks) sowie die
[Ausdrucks-](SchemaDefinition-Application.md#expression-functions), [Dialekt-](SchemaDefinition-Application.md#dialect-functions)
und [Transformationsfunktionen](SchemaDefinition-Application.md#transformation-functions). Siehe
[Application](SchemaDefinition-Application.md).

## Infrastruktur {#infrastructure}

Wie und wo die Daten gespeichert werden, hat eine eigene Seite: [Infrastruktur](SchemaDefinition-Infrastructure.md).

- [Mapping](SchemaDefinition-Infrastructure.md#mapping){#mapping .moved}
    - [Entitäts-Mapping](SchemaDefinition-Infrastructure.md#entity-mapping){#entity-mapping .moved}
        - [Abstract und extends im Entitäts-Mapping](SchemaDefinition-Infrastructure.md#abstract-and-extends-in-entity-mapping){#abstract-and-extends-in-entity-mapping .moved}
        - [Filter im Entitäts-Mapping](SchemaDefinition-Infrastructure.md#filter-in-entity-mapping){#filter-in-entity-mapping .moved}
    - [Eigenschafts-Mapping](SchemaDefinition-Infrastructure.md#property-mapping){#property-mapping .moved}
        - [Spaltentyp im Eigenschafts-Mapping](SchemaDefinition-Infrastructure.md#column-type-in-property-mapping){#column-type-in-property-mapping .moved}
        - [Eine Spalte mit previousMapping umbenennen](SchemaDefinition-Infrastructure.md#rename-a-column-with-previousmapping){#rename-a-column-with-previousmapping .moved}
        - [Leseausdruck im Eigenschafts-Mapping](SchemaDefinition-Infrastructure.md#read-expression-in-property-mapping){#read-expression-in-property-mapping .moved}
- [Quelle](SchemaDefinition-Infrastructure.md#source){#source .moved}
    - [Verbindung einer Quelle festlegen](SchemaDefinition-Infrastructure.md#set-connection-in-source){#set-connection-in-source .moved}
- [Stage](SchemaDefinition-Infrastructure.md#stage){#stage .moved}
    - [Quellenregel](SchemaDefinition-Infrastructure.md#source-rule){#source-rule .moved}
    - [Bedingung einer Quellenregel](SchemaDefinition-Infrastructure.md#condition-on-source-rule){#condition-on-source-rule .moved}
    - [Auffangquelle](SchemaDefinition-Infrastructure.md#catch-all-source){#catch-all-source .moved}
- [View](SchemaDefinition-Infrastructure.md#view){#view .moved}
    - [Entitäts-View](SchemaDefinition-Infrastructure.md#entity-view){#entity-view .moved}
    - [Eigenschafts-View](SchemaDefinition-Infrastructure.md#property-view){#property-view .moved}
        - [Exclude in der Eigenschafts-View](SchemaDefinition-Infrastructure.md#exclude-in-property-view){#exclude-in-property-view .moved}
        - [Leseausdruck in der Eigenschafts-View](SchemaDefinition-Infrastructure.md#read-expression-in-property-view){#read-expression-in-property-view .moved}
    - [Rolle](SchemaDefinition-Infrastructure.md#role){#role .moved}
- [Pfade](SchemaDefinition-Infrastructure.md#paths){#paths .moved}
- [Outbox](SchemaDefinition-Infrastructure.md#outbox){#outbox .moved}
- [Migrationen](SchemaDefinition-Infrastructure.md#migrations){#migrations .moved}
- [Quellenübergreifend](SchemaDefinition-Infrastructure.md#cross-source){#cross-source .moved}
- [Observability](SchemaDefinition-Infrastructure.md#observability){#observability .moved}
- [Queue](SchemaDefinition-Infrastructure.md#queue){#queue .moved}
