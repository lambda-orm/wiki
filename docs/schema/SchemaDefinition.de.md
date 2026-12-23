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
| infrastructure | Wie und wo die Daten gespeichert werden: Mappings, Quellen, Stages, Sichten sowie die optionalen Dienste (Outbox, Migrationen, Observability). |

## Domäne {#domain}

| Schlüssel | Beschreibung                   |
|----------|--------------------------------|
| enums    | Die Enums des Modells.         |
| entities | Die Entitäten des Modells.     |
| abstracts | Die abstrakten Entitäten: nur als Basis für andere Entitäten verwendet (siehe [Abstract und extends](#abstract-and-extends-in-entity)). |

- Ein **Enum** kann als Typ einer Eigenschaft verwendet werden.
- Eine **Entität** wird mit ihren Eigenschaften, Beziehungen, Schlüsseln, Indizes und Constraints definiert.

Enums und ihre Werte, Entitäten, Eigenschaften und Beziehungen können eine `description` haben. λORM verwendet sie
nicht, um Abfragen auszuführen: Sie wird mit der Domäne einer View geliefert, in den Typings des Gateways (als JSDoc,
das der Abfrage-Editor beim Überfahren zeigt) und in dem Code, den `dgw build` erzeugt (als Doc-Kommentare jeder
Sprache).

### Enum {#enum}

Ein Enum definiert eine Menge von Werten, die anschließend als Typ einer Eigenschaft verwendet werden kann.

| Schlüssel | Beschreibung                                                | Erforderlich |
|----------|-------------------------------------------------------------|:--------:|
| name     | Name des Enums.                                             | ja       |
| description | Was das Enum ist. Jeder seiner `values` kann auch eine eigene `description` haben. |  |
| values   | Werte des Enums (`name` und `value`).                       | ja       |
| extends  | Name eines anderen Enums, dessen Werte dieses Enum erbt.    |          |
| abstract | Das Enum wird nur als Basis für andere Enums verwendet.     |          |

Hat ein Wert kein `value`, wird sein `name` verwendet.

#### Enum-Beispiel {#enum-example}

In diesem Beispiel wird das Enum **DeviceType** definiert und als Typ der Eigenschaft **type** der Entität **Devices** verwendet.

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

### Entität {#entity}

Eine Entität wird mit ihren Eigenschaften, Beziehungen und Constraints definiert.

| Schlüssel     | Beschreibung                                                                                      | Erforderlich |
|---------------|---------------------------------------------------------------------------------------------------|:--------:|
| name        | Name der Entität. Ein Name mit Punkt (`Orders.details`) definiert eine [Komposit-Entität](SchemaDefinition-Composite.md). | ja |
| description   | Was die Entität ist. Eine Entität, die sie erweitert, erbt sie nicht.                              |          |
| properties  | Eigenschaften der Entität.                                                                        | ja       |
| abstract    | Die Entität wird nur als Basis für andere Entitäten verwendet (für sie wird keine Tabelle erstellt). Eine Entität aus `domain.abstracts` ist abstrakt, ohne es anzugeben. |       |
| extends     | Name der Entität (abstrakt oder nicht), von der sie erbt, oder eine Liste davon (`[Audited, Located]`). |          |
| singular    | Name im Singular, verwendet für die von `dgw build` generierten Klassen (standardmäßig aus dem Namen abgeleitet). |  |
| view        | Die Entität ist eine View: push erstellt keine Tabelle für sie (siehe unten).                      |          |
| primaryKey  | Eigenschaften des Primärschlüssels.                                                               |          |
| uniqueKey   | Eigenschaften des Unique Keys.                                                                    |          |
| required    | Erforderliche Eigenschaften (dasselbe wie `required: true` bei jeder von ihnen).                  |          |
| indexes     | Indizes (siehe [Index](#index)).                                                                  |          |
| relations   | Beziehungen zu anderen Entitäten.                                                                 |          |
| constraints | Constraints, die beim Schreiben eines Datensatzes validiert werden.                               |          |
| observability | `trace`: eine Bedingung, die anstelle der Trace-Regeln entscheidet, welche ihrer Anweisungen als Trace aufgezeichnet werden (siehe [Observability](Observability.md)). |  |

Die Eigenschaften des Primärschlüssels und des Unique Keys sind erforderlich, sofern nicht anders angegeben; eine `autoIncrement`-Eigenschaft ist nie erforderlich (die Datenbank liefert ihren Wert).

#### Abstract und extends in der Entität {#abstract-and-extends-in-entity}

In diesem Beispiel wird die abstrakte Entität **Positions** definiert, und die Entität **Countries** erweitert sie: Countries erhält die Eigenschaften `latitude` und `longitude`.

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

Eine Entität muss nicht abstrakt sein, um erweitert zu werden. Siehe [Erweitern](SchemaExample-Extend.md).

Was eine Entität von den Entitäten erbt, die sie erweitert:

| Von der Basis | In der Entität |
|---------------|----------------|
| `properties`, `relations` | Die der Basis kommen zuerst (auch bei den Spalten einer Tabelle, die `push` erstellt), dann die eigenen der Entität. Eine Eigenschaft oder Beziehung, die die Entität erneut angibt, ändert nur, was sie angibt: `{ name: location, target: areas }` behält `from`, `entity`, `to` und `weak` der Beziehung der Basis. |
| `primaryKey`, `uniqueKey` | Die der Basis, wenn die Entität keinen hat. |
| `constraints`, `indexes`, `required` | Die der Basis, plus die der Entität. Dem Namen eines Index wird die Tabelle vorangestellt, daher kollidiert ein geerbter Index nicht. |
| `observability.trace` | Der der Basis, wenn die Entität keinen hat. |

- **`extends` kann eine Liste sein** (`extends: [Audited, Located]`): die Basen werden der Reihe nach geerbt, jede
  zuerst mit ihrer eigenen aufgelösten Kette; eine Eigenschaft oder Beziehung, die zwei Basen haben, kommt von der
  ersten. Eine Basis, die nicht existiert, oder ein Zyklus ist ein `SchemaError`.
- `extends` wird **vor** dem Vervollständigen der Standardwerte aufgelöst: was die Entität nicht angibt, kommt von ihrer
  Basis, nicht von einem Standardwert.
- **`domain.abstracts`** enthält die abstrakten Entitäten, getrennt von `domain.entities`: eine Entität dort ist ohne
  `abstract: true` abstrakt, und `extends` nennt eine Entität einer der beiden Listen. `abstract: true` in `entities`
  funktioniert weiterhin.
- Das **vervollständigte** Schema behält die abstrakten Entitäten in `domain.abstracts`, außerhalb von
  `domain.entities`. Jede Entität behält ihr `extends`, und jede geerbte Eigenschaft und Beziehung sagt, woher sie
  kommt (`inheritedFrom: Audited`).
- Eine Liste ohne Einträge (`properties:` allein, das YAML als `null` liest) ist leer.

Siehe [Mehrere Basen und domain.abstracts](SchemaExample-Extend.md#several-bases-and-domainabstracts).

#### Entität als View festlegen {#set-entity-as-view}

Dieses Beispiel definiert die Entität **Users** als View, da ihre Tabelle von einem externen System verwaltet wird.
Push erstellt keine Tabelle für eine View-Entität, und die Stage-Befehle ändern sie nicht.
(Gemeint ist eine Tabelle oder View der Datenbank; die [Sichten des Schemas](Views.md), `infrastructure.views`, sind etwas anderes.)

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

### Eigenschaft {#property}

| Schlüssel     | Beschreibung                                                                        | Erforderlich | Standard   |
|---------------|-------------------------------------------------------------------------------------|:--------:|:----------:|
| name          | Name der Eigenschaft.                                                               | ja       |            |
| description   | Was die Eigenschaft ist. Eine geerbte Eigenschaft behält ihre eigene.               |          |            |
| type          | Typ der Eigenschaft (siehe [Eigenschaftstypen](#property-types)).                   |          | string     |
| length        | Länge einer String-Eigenschaft oder die Dimensionen eines `vector`.                 |          | siehe unten |
| required      | Die Eigenschaft darf nicht null sein.                                               |          | false      |
| autoIncrement | Der Wert wird von der Datenbank generiert (oder von der API, bei einer Http-Quelle). |          | false      |
| enum          | Name des Enums, zu dem der Wert gehören muss.                                       |          |            |
| view          | Die Eigenschaft wird nicht gespeichert: Ihr Wert stammt aus `readExp`.              |          | false      |
| default       | Ausdruck, den λORM auswertet, um den Wert beim Einfügen eines Datensatzes zu setzen. |         |            |
| readExp       | Leseausdruck, der in der Quelle (Datenbank) aufgelöst wird.                         |          |            |
| readValue     | Ausdruck, den λORM auf den aus der Quelle gelesenen Wert anwendet.                  |          |            |
| writeValue    | Ausdruck, den λORM auf den Wert anwendet, bevor er geschrieben wird.                |          |            |
| key           | Fester Wert, der zum Filtern von Lese- und Aktualisierungsvorgängen verwendet und beim Einfügen gesetzt wird. | |   |
| pii           | Die Art personenbezogener Daten, die sie enthält (`email`, `phone`, `card`, `id`, `name` oder ein anderes Wort), damit eine Sicht sie maskieren, hashen oder ausschließen kann (siehe [Personenbezogene Daten](Views.md#personal-data-pii)). |  |  |

#### Eigenschaftstypen {#property-types}

| Typ       | Wert in JSON             | Von push erstellte Spalte (standardmäßig)                                                  |
|-----------|--------------------------|--------------------------------------------------------------------------------------------|
| string    | string                   | `VARCHAR(length)`; ohne `length`: `TEXT` auf PostgreSQL, `VARCHAR(80)` auf den anderen Datenbank-Engines (Oracle `VARCHAR2`) |
| integer   | number                   | `INTEGER` (Oracle `NUMBER(10)`)                                                            |
| decimal   | number                   | `DECIMAL(10,4)` (Oracle `NUMBER(19,4)`)                                                    |
| boolean   | boolean                  | `BOOLEAN` (SqlServer `BIT`, Oracle `CHAR(1)`)                                              |
| dateTime  | ISO 8601 text            | `TIMESTAMP` (PostgreSQL), `DATETIME` (MySQL, MariaDB, SqlServer, SQLite), `DATE` (Oracle)  |
| date      | ISO 8601 text            | `DATE` (SqlServer `SMALLDATETIME`)                                                         |
| time      | text (`HH:mm:ss`)        | `TIME` (Oracle `DATE`)                                                                     |
| json      | Objekt oder Liste        | `JSONB` (PostgreSQL), `JSON` (MySQL, MariaDB, SQLite), `NVARCHAR(MAX)` (SqlServer), `CLOB` (Oracle) |
| text      | string                   | `TEXT` (Oracle `CLOB`)                                                                     |
| point     | GeoJSON `Point`          | `geography(Point, 4326)` (PostgreSQL mit PostGIS), `POINT SRID 4326` (MySQL), `POINT` (MariaDB), `geography` (SqlServer), `SDO_GEOMETRY` (Oracle mit Spatial), `TEXT` (SQLite, ohne die Geo-Funktionen) |
| vector    | number[]                 | `vector(length)` (PostgreSQL mit pgvector), `VECTOR(length)` (MariaDB 11.7, SQL Server 2025), `VECTOR(length, FLOAT32)` (Oracle 23ai); nicht auf MySQL, SQLite oder MongoDB |

Auf MongoDB wird jeder Wert als Feld des Dokuments gespeichert (ein `point` als GeoJSON).

- **json**: Objekte und Listen werden als solche geschrieben und gelesen (`JSON.stringify` oder `JSON.parse` müssen nicht aufgerufen werden). Eine Abfrage kann einen Pfad darin lesen und schreiben (`p.meta.address.city`); siehe [JSON, Vektoren und Punkte](../queries/JsonVectorsPoints.md).
- **text**: ein langer Text ohne `length`. In den Ausdrücken ist er ein String: Ein Wert, der wie ein Datum aussieht, wird so geschrieben und gelesen, wie er ist.
- **point**: ein GeoJSON-Punkt, `{ "type": "Point", "coordinates": [longitude, latitude] }`, der als solcher geschrieben und gelesen wird; er wird mit `distance`, `within` und `inside` verwendet.
- **vector**: eine Liste von Zahlen, deren Dimensionen ihre `length` sind (zum Beispiel die 1536 eines Embeddings); er wird mit `cosineDistance`, `l2Distance` und `innerProduct` verwendet.
- **dateTime**: Auf PostgreSQL wird der Wert mit Millisekunden und seinem Offset geschrieben, sodass eine Spalte `timestamptz` (siehe `dbType` im [Eigenschafts-Mapping](#property-mapping)) den exakten Zeitpunkt behält.
- **String ohne Länge**: Auf PostgreSQL ist er unbegrenzt (`TEXT`); auf den anderen Datenbank-Engines ist er `VARCHAR(80)`. Setzen Sie daher `length`, wenn ein Wert länger sein kann.
- `''`, `0` und `false` sind Werte, niemals NULL (Oracle ist die Ausnahme: Es speichert `''` als NULL).

Siehe auch [Datenbank-Engines](Engines.md) für die Unterschiede zwischen den Datenbank-Engines.

In diesem Beispiel hat `name` keine Länge, `settings` ist ein JSON-Objekt, `createdAt` ein Datum mit Uhrzeit, `location` ein Punkt und `embedding` ein Vektor mit 1536 Dimensionen:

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

#### Eigenschaft als View und readExp festlegen {#set-property-as-view-and-readexp}

Eine View-Eigenschaft wird nicht in der Datenbank gespeichert (push erstellt keine Spalte für sie): Ihr Wert wird beim Lesen mit dem Ausdruck in **readExp** berechnet.
In diesem Beispiel wird `fullName` aus `lastname` und `firstname` gebildet.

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

**readExp** kann auch bei einer gespeicherten Eigenschaft gesetzt werden: Der Ausdruck wird beim Lesen angewendet, beim Schreiben ändert sich nichts.
Da er in die Sprache der Quelle übersetzt wird, kann er nur Funktionen verwenden, die λORM übersetzt (`concat`, `substring`, `upper`, `iif`…).

#### Standardwert einer Eigenschaft {#default-value-in-property}

Wird ein Datensatz ohne Wert für die Eigenschaft eingefügt, wertet λORM (nicht die Datenbank) den Ausdruck in **default** aus und schreibt sein Ergebnis.
In diesem Beispiel wird die `id` einer Gruppe aus ihrem Namen gebildet.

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

Ein `default` kann auch den [Kontext](Context.md) dessen lesen, der die Abfrage ausführt, zum Beispiel `default: context.tenant`.

#### Lese- und Schreibwert einer Eigenschaft {#read-and-write-value-in-property}

**readValue** und **writeValue** werden von λORM ausgewertet: **writeValue** transformiert den Wert, bevor er geschrieben wird, und **readValue** transformiert den aus der Datenbank gelesenen Wert.
In diesem Beispiel wird die E-Mail-Adresse verschlüsselt gespeichert und entschlüsselt zurückgegeben; der Schlüssel stammt aus einer Umgebungsvariablen.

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

Die Datenbank enthält, was `writeValue` liefert, daher kann eine Eigenschaft mit `readValue` nicht in einem `filter`,
einem `having` oder einem `sort` verglichen werden: Das ist ein Fehler, der den Grund nennt,
statt einer Abfrage, die nichts findet. Ob sie null ist (`isNull(p.email)`) und `count` funktionieren wie immer.

#### Schlüsselwert einer Eigenschaft {#key-value-in-property}

Der in **key** gesetzte Wert wird als Filter in Lese-, Aktualisierungs- und Löschabfragen verwendet und beim Einfügen eines Datensatzes der Eigenschaft zugewiesen.

Dies ist nützlich, um mehrere Entitäten auf derselben Tabelle oder Collection zu definieren.
In diesem Beispiel speichert eine Tabelle **Locations** Länder, Bundesstaaten und Städte, und jede davon wird als eigene Entität behandelt:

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

### Index {#index}

| Schlüssel | Beschreibung                                                                                      | Erforderlich |
|----------|---------------------------------------------------------------------------------------------------|:--------:|
| name     | Name des Index.                                                                                   | ja       |
| fields   | Eigenschaften des Index.                                                                          | ja       |
| type     | Eine Indexart der Datenbank-Engine: `hnsw` oder `ivfflat` für einen Vektor, `spatial` für einen Punkt. |   |
| distance | Die Distanz eines Vektorindex: `cosine`, `l2` oder `ip`.                                          |          |
| unique   | Ein eindeutiger Index (`CREATE UNIQUE INDEX`; auf MongoDB ein eindeutiger Index). `uniqueKey` bleibt der natürliche Schlüssel der Entität. |          |

Push erstellt jeden Index mit der Vorlage des Dialekts für seinen `type` (und seine `distance`); ein Dialekt ohne diese Vorlage unterstützt ihn nicht. Derzeit gibt es `hnsw` auf PostgreSQL, MariaDB und Oracle, `ivfflat` nur auf PostgreSQL und `spatial` auf PostgreSQL (GIST), MySQL, MariaDB und SQL Server. Auf MongoDB (Atlas) ist ein Vektorindex ein Vector-Search-Index, und seine anderen Felder sind die, nach denen die Suche filtert (siehe [Vektoren](../queries/JsonVectorsPoints.md#vectors)).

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

### Beziehung {#relation}

| Schlüssel | Beschreibung                                                                                        | Erforderlich | Standard  |
|-----------|-----------------------------------------------------------------------------------------------------|:--------:|:---------:|
| name      | Name der Beziehung.                                                                                 | ja       |           |
| description | Was die Beziehung ist. Eine geerbte Beziehung behält ihre eigene.                                   |          |           |
| from      | Eigenschaft dieser Entität oder eine Liste von Eigenschaften für eine Beziehung über mehrere Felder. | ja       |           |
| entity    | Verknüpfte Entität.                                                                                 | ja       |           |
| to        | Eigenschaft der verknüpften Entität oder eine Liste mit ebenso vielen Eigenschaften wie `from`.     | ja       |           |
| type      | Typ der Beziehung (siehe unten).                                                                    |          | oneToMany |
| composite | Die verknüpften Datensätze sind Teil dieser Entität (siehe [Komposit-Entität](SchemaDefinition-Composite.md)). |  | false     |
| weak      | Push erstellt keinen Fremdschlüssel für die Beziehung (zum Beispiel zwischen Entitäten in verschiedenen Quellen). | | false     |
| target    | Name der inversen Beziehung, die in der verknüpften Entität erzeugt wird.                           |          |           |

Der Typ der Beziehung bestimmt, was sie zurückgibt:

| Typ       | Bedeutung                                                            | Rückgabe        |
|-----------|----------------------------------------------------------------------|-----------------|
| oneToMany | Viele Datensätze dieser Entität verweisen auf einen Datensatz von `entity`. | ein Objekt |
| manyToOne | Viele Datensätze von `entity` verweisen auf diesen Datensatz.        | eine Liste      |
| oneToOne  | Ein Datensatz dieser Entität steht in Beziehung zu einem Datensatz von `entity`. | ein Objekt |

Beachten Sie, dass die Namen angeben, wie viele Datensätze **dieser** Entität es für jeden Datensatz von `entity` gibt: Eine Bestellung hat eine `oneToMany`-Beziehung zu ihrem Kunden (viele Bestellungen, ein Kunde), und der Kunde eine `manyToOne`-Beziehung zu seinen Bestellungen.
`manyToOne`-Beziehungen sind immer weak.

#### Beziehung über mehrere Felder {#relation-of-several-fields}

Hat der Schlüssel der verknüpften Entität mehr als ein Feld, sind `from` und `to` Listen gleicher Länge, die der Reihe nach gepaart werden:

```yaml
relations:
  - name: area
    from: [locationId, areaId]
    entity: Areas
    to: [locationId, code]
```

#### Target-Beziehung {#target-relation}

Mit **target** wird die inverse Beziehung in der verknüpften Entität erzeugt.
Hat die Entität **DeviceStatuses** beispielsweise eine Beziehung zu **Devices** mit `target: statuses`, wird in **Devices** eine Beziehung namens **statuses** erzeugt.
Der Typ der Target-Beziehung hängt vom Typ der Ausgangsbeziehung ab:

| Ausgang   | Target    |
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

### Constraint {#constraint}

| Schlüssel | Beschreibung                        | Erforderlich |
|-----------|-------------------------------------|:--------:|
| message   | Meldung, die bei einem Fehlschlag zurückgegeben wird. | ja |
| condition | Auszuwertender boolescher Ausdruck. | ja       |

Constraints sind Ausdrücke, die λORM beim Einfügen oder Aktualisieren eines Datensatzes auswertet.
Das ORM erzeugt Constraints auch aus anderen Definitionen, zum Beispiel:

- Eine erforderliche Eigenschaft erhält einen Constraint, der prüft, dass sie nicht null ist.
- Eine Eigenschaft, deren Typ ein **Enum** ist, erhält einen Constraint, der prüft, dass der Wert zum Enum gehört.

Sie können eigene Constraints mit einer **message** und einer **condition** hinzufügen: Ist die Bedingung nicht erfüllt, schlägt das Schreiben mit der Meldung fehl.
In diesem Beispiel werden das Format der E-Mail-Adresse und die Reihenfolge zweier Datumswerte validiert:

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

| Schlüssel     | Beschreibung                                                                |
|---------------|-----------------------------------------------------------------------------|
| mappings      | Wie die Entitäten auf die Tabellen oder Collections der Datenbanken (oder die Routen einer API) abgebildet werden. |
| sources       | Die Datenbanken (oder REST-APIs) und ihre Verbindungen.                     |
| stages        | Szenarien, die entscheiden, aus welcher Quelle jede Entität gelesen und in welche sie geschrieben wird, sowie die Daten, mit denen sie beginnen. |
| views         | Arten, die Domäne zu sehen: nur einige Entitäten und Eigenschaften, maskierte oder berechnete Eigenschaften, gefilterte Zeilen und Rollen, die sie lesen und schreiben. |
| paths         | Ordner, in die generierte Dateien, der Zustand des ORM und die Logs geschrieben werden. |
| outbox        | Die in derselben Transaktion geschriebenen Änderungen der Daten, damit ein Dispatcher sie zustellt. |
| migrations    | Die Historie der Migrationen in der Datenbank, für `dgw migrate`.     |
| crossSource   | Die Zeilengrenze einer Abfrage, deren Felder aus mehreren Quellen stammen.  |
| observability | Logs, Metriken und Traces mit OpenTelemetry (siehe [Observability](Observability.md)). |
| queue         | Kafka-Queue (noch nicht verfügbar). |

Werden einige davon weggelassen, ergänzt λORM sie:

- Ohne `mappings` wird ein leeres Mapping erstellt (benannt nach der Quelle, wenn es nur eine Quelle gibt).
- Eine Quelle ohne `mapping` verwendet das erste Mapping.
- Ohne `stages` wird ein Stage namens `default` mit der ersten Quelle erstellt.
- Die Sicht `default`, die die Domäne ohne Einschränkungen ist, existiert immer.

### Mapping {#mapping}

Ein Mapping definiert, wie die Entitäten in den Tabellen oder Collections einer Datenbank gespeichert werden.
Nicht aufgeführte Entitäten und Eigenschaften werden auf eine Tabelle oder Spalte mit demselben Namen abgebildet.

| Schlüssel | Beschreibung                                               | Erforderlich |
|----------|------------------------------------------------------------|:--------:|
| name     | Name des Mappings.                                         | ja       |
| entities | Entitäts-Mappings.                                         |          |
| extends  | Name eines Mappings, dessen Entitäts-Mappings dieses erbt.  |          |

#### Entitäts-Mapping {#entity-mapping}

| Schlüssel  | Beschreibung                                                 | Erforderlich | Standard        |
|------------|--------------------------------------------------------------|:--------:|:---------------:|
| name       | Name der Entität.                                            | ja       |                 |
| mapping    | Name der Tabelle oder Collection in der Datenbank; bei einer Http-Quelle ihre Route (`/invoices`). |  | der Name der Entität |
| abstract   | Das Entitäts-Mapping wird nur als Basis für andere verwendet. |         |                 |
| extends    | Name des Entitäts-Mappings, von dem dieses erbt.             |          |                 |
| sequence   | Name der Sequenz, mit der die Werte generiert werden.        |          |                 |
| filter     | Ausdruck, der die Datensätze der Tabelle filtert, für jede Sicht. Er kann den [Kontext](Context.md) lesen. |  |  |
| http       | Bei einer Http-Quelle, was von der REST-Konvention abweicht (siehe [Eine REST-API als Quelle](HttpSource.md)). |  |  |
| grpc       | Bei einer Grpc-Quelle, was von der AIP-Konvention abweicht (siehe [Eine gRPC-API als Quelle](GrpcSource.md)). |  |  |
| mcp        | Bei einer Mcp-Quelle die Tools der Entität (siehe [Ein MCP-Server als Quelle](McpSource.md)). |  |  |
| properties | Eigenschafts-Mappings.                                       |          |                 |

##### Abstract und extends im Entitäts-Mapping {#abstract-and-extends-in-entity-mapping}

Abstrakte Entitäts-Mappings sind als Basis für andere Entitäts-Mappings nützlich.
Dieses Beispiel definiert das abstrakte Entitäts-Mapping **Locations**, und die konkreten Entitäten erweitern es, sodass alle drei in der Tabelle `TBL_LOCATIONS` gespeichert werden.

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

Ein Entitäts-Mapping übernimmt auch, ohne `extends` anzugeben, die Eigenschafts-Mappings und Indizes der
Entitäts-Mappings, die wie die Entitäten der Domäne heißen, die seine Entität erweitert, wenn das Mapping sie hat: ein
Entitäts-Mapping `Audited` mit den Spalten seiner Eigenschaften gibt sie an jede Entität des Mappings weiter, die in der
Domäne `Audited` erweitert. Die Tabelle (`mapping`) wird nur geerbt, wenn das Entitäts-Mapping `extends` angibt.

Seit `@lambdaorm/base` 6.2.0 wird die Kette der Domäne bis zum Ende verfolgt: Wenn `Brands` `Catalog` erweitert, das
`Audited` erweitert, und das Mapping `Audited` hat, aber nicht `Catalog`, erhält `Brands` trotzdem die Spalten von
`Audited`. Ein Abstract dazwischen braucht kein Entitäts-Mapping, auch kein leeres. Die Spalten kommen nur aus dem
eigenen Mapping der Entität und den Mappings, die es erweitert: Ein Mapping ohne `Audited` behält die Namen der
Eigenschaften.

##### Filter im Entitäts-Mapping {#filter-in-entity-mapping}

Der Filter eines Entitäts-Mappings wird jedem Select, Update und Delete der Entität, den Joins über eine Beziehung und den Includes hinzugefügt.
Dieses Beispiel liest die Benutzer der Tabelle **user_entity**, die zu einer bestimmten **realmId** gehören.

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

`${REALM_ID}` wird einmal ersetzt, beim Laden des Schemas. Um danach zu filtern, wer die jeweilige Abfrage ausführt, verwenden Sie stattdessen `context` (`filter: realmId == context.realm`); siehe [Kontext und Zeilenfilter](Context.md).

#### Eigenschafts-Mapping {#property-mapping}

| Schlüssel       | Beschreibung                                                                        | Erforderlich | Standard          |
|-----------------|-------------------------------------------------------------------------------------|:--------:|:-----------------:|
| name            | Name der Eigenschaft.                                                               | ja       |                   |
| mapping         | Name der Spalte in der Datenbank (oder des Felds in der API).                       |          | der Name der Eigenschaft |
| readMappingExp  | Leseausdruck, der in der Quelle aufgelöst wird.                                     |          |                   |
| dbType          | Von push (DDL) verwendeter Spaltentyp anstelle des aus dem Eigenschaftstyp abgeleiteten. |      |                   |
| previousMapping | Vorheriger Name der Spalte: push benennt die Spalte um, anstatt eine neue hinzuzufügen. |       |                   |

##### Spaltentyp im Eigenschafts-Mapping {#column-type-in-property-mapping}

**dbType** legt den Spaltentyp fest, den jede DDL verwendet, die die Spalte erstellt oder ändert (`push`, `push -o`).
Verwenden Sie es, um einen Typ zu wählen, den der Eigenschaftstyp allein nicht ergibt, zum Beispiel einen Zeitpunkt mit Millisekunden oder binäres JSON auf PostgreSQL:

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

##### Eine Spalte mit previousMapping umbenennen {#rename-a-column-with-previousmapping}

Um eine Spalte umzubenennen, ohne ihre Daten zu verlieren, setzen Sie den neuen Namen in **mapping** und den aktuellen in **previousMapping**.
Push generiert dann `ALTER TABLE … RENAME COLUMN icon TO icon_name` (SqlServer `sp_rename`), anstatt eine neue Spalte hinzuzufügen.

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

Entfernen Sie **previousMapping**, sobald die Umbenennung in jeder Datenbank angewendet wurde. Das Umbenennen einer Tabelle wird nicht unterstützt.

##### Leseausdruck im Eigenschafts-Mapping {#read-expression-in-property-mapping}

Der Ausdruck in **readMappingExp** wird in der Quelle aufgelöst, und sein Ergebnis wird in Leseabfragen zurückgegeben.
In diesem Beispiel wird die in Millisekunden gespeicherte Spalte `created_timestamp` als Datum zurückgegeben:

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

### Quelle {#source}

Eine Quelle ist eine Datenbank (oder eine REST-API, eine gRPC-API oder ein MCP-Server) und ihre Verbindung.

| Schlüssel  | Beschreibung                                                             | Erforderlich | Standard          |
|------------|--------------------------------------------------------------------------|:--------:|:-----------------:|
| name       | Name der Quelle.                                                         | ja       |                   |
| dialect    | Dialekt: einer der [Dialekte von λORM](Engines.md#dialects), nach Art (`MySQL`, `PostgreSQL`, `SQLjs`, `MongoDB`, `Http`, `Grpc`, `Mcp`…). | ja |  |
| mapping    | Name des von der Quelle verwendeten Mappings.                            |          | das erste Mapping |
| connection | Verbindung: ein Objekt, ein JSON-Text oder eine Umgebungsvariable, die sie enthält. Ohne sie ist die Quelle *getrennt* (disconnected): Ihre Entitäten können modelliert und geplant, aber nicht ausgeführt werden. |  |                   |
| description | Was sie ist, für Menschen (die IDE zeigt es).                             |          |                   |

Die Verbindung ist die des Treibers der jeweiligen Datenbank-Engine:

| Dialekt          | Verbindung                                                                                       |
|------------------|--------------------------------------------------------------------------------------------------|
| MySQL, MariaDB   | `{ host, port, user, password, database }` (Optionen von [mysql2](https://www.npmjs.com/package/mysql2), etwa `multipleStatements`) |
| PostgreSQL       | `{ host, port, user, password, database }` (Optionen von [pg](https://www.npmjs.com/package/pg)) |
| SqlServer        | `{ server, authentication: { type: default, options: { userName, password } }, options: { port, database, encrypt } }` ([tedious](https://www.npmjs.com/package/tedious)) |
| Oracle           | `{ connectString, user, password }` ([oracledb](https://www.npmjs.com/package/oracledb))          |
| MongoDB          | `{ url, database }`                                                                              |
| SQLjs (SQLite)   | Der Pfad der Datei oder `{ file }`; `{}` oder `":memory:"` für eine Datenbank im Speicher       |
| Http             | `{ url, headers, timeout, auth, forward }` (siehe [Eine REST-API als Quelle](HttpSource.md))     |
| Grpc             | `{ url, proto, includeDirs, service, tls, metadata, timeout, auth, forward }` (siehe [Eine gRPC-API als Quelle](GrpcSource.md)) |
| Mcp              | `{ url, headers, timeout, auth, forward }`, oder `{ command, args, env }` (siehe [Ein MCP-Server als Quelle](McpSource.md)) |

Jede Engine mit einem Server hält die Verbindungen einer Quelle in einem Pool, dessen Größe und Timeouts ebenfalls in
der Verbindung stehen (`max`, `connectionTimeoutMillis`, `poolMax`, …): siehe
[Verbindungen und Pools](Engines.md#connections-and-pools).

SQLite läuft im Prozess des Gateways, ohne Server: `file` in der Verbindung ist seine Datei (eine fehlende Datei beginnt leer), und ohne sie lebt die Datenbank im Speicher. Jeder Schreibvorgang außerhalb einer Transaktion und jeder Commit werden in die Datei geschrieben, sodass ein Gateway, das anhält, sie nicht verliert.

#### Verbindung einer Quelle festlegen {#set-connection-in-source}

Die Verbindung kann mit einer Umgebungsvariablen oder direkt im Schema definiert werden.
Sie in das Schema zu schreiben, wird aus Sicherheitsgründen nicht empfohlen und auch, weil sich die Verbindung meist von Umgebung zu Umgebung ändert; verwenden Sie dies nur für einen vorübergehenden lokalen Test.

Mit einer Umgebungsvariablen:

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

Im Schema:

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

Eine SQLite-Datei:

```yaml
infrastructure:
  sources:
    - name: main
      dialect: SQLjs
      connection: data/shop.sqlite
```

### Stage {#stage}

Ein Stage ist ein Szenario: Seine Regeln entscheiden, welche Quelle jede Entität verwendet.
Eine Abfrage wird auf dem in ihren Optionen angegebenen Stage ausgeführt; ohne Angabe auf dem ersten Stage.

| Schlüssel | Beschreibung                                                               | Erforderlich |
|---------|------------------------------------------------------------------------------|:--------:|
| name    | Name des Stages.                                                             | ja       |
| description | Wofür der Stage da ist.                                                 |          |
| sources | Quellenregeln.                                                               | ja       |
| seed    | Datendateien, mit denen der Stage beginnt, relativ zum Schema, der Reihe nach angewendet (siehe [Seed](SchemaSynchronization-Seed.md)). |  |

#### Quellenregel {#source-rule}

| Schlüssel | Beschreibung                                   | Erforderlich | Standard |
|-----------|------------------------------------------------|:--------:|:-------:|
| name      | Name der Quelle.                               | ja       |         |
| condition | Boolescher Ausdruck, der die Quelle auswählt.  |          | true    |

#### Bedingung einer Quellenregel {#condition-on-source-rule}

**condition** entscheidet, auf welcher Quelle eine Abfrage oder eine DDL-Anweisung ausgeführt wird.
Im Ausdruck stehen folgende Variablen zur Verfügung:

| Variable | Beschreibung                                   | Wert                                                                   |
|----------|------------------------------------------------|------------------------------------------------------------------------|
| entity   | Entität der Anweisung                          | Name der Entität                                                       |
| action   | Aktion der Anweisung                           | `select`, `insert`, `bulkInsert`, `update`, `upsert`, `delete`, `createEntity`, … |
| category | Kategorie der Anweisung                        | `select`, `insert`, `upsert`, `update`, `delete`, `create`, `alter`, `drop`, … |
| type     | Typ der Anweisung                              | `dql`, `dml`, `ddl`                                                    |
| read     | Die Anweisung liest                            | boolean                                                                |
| write    | Die Anweisung schreibt                         | boolean                                                                |
| dml      | Die Anweisung ist eine Abfrage (DQL oder DML)  | boolean                                                                |
| ddl      | Die Anweisung ist DDL                          | boolean                                                                |

Die Regeln werden in der Reihenfolge ihrer Definition ausgewertet, und die erste Quelle, deren Bedingung wahr ist, wird verwendet.
Die Bedingung kann den [Kontext](Context.md) nicht lesen: Die Route wird beim Kompilieren der Abfrage bestimmt und gecacht.

Im folgenden Beispiel verwendet die Entität **Users** die Quelle **keycloak**, und alle anderen Entitäten verwenden die Quelle **main**.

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

#### Auffangquelle {#catch-all-source}

Eine Quellenregel ohne **condition** ist eine Auffangquelle: Da die erste passende Quelle gewinnt, erhält sie nur die Entitäten, die keine vorherige Quelle übernommen hat.
Dies gilt sowohl für Abfragen (DML) als auch für push und die anderen Stage-Befehle (DDL), sodass die Auffangquelle nicht die Tabellen der Entitäten erhält, die anderen Quellen zugewiesen sind.
Setzen Sie sie an das Ende.

```yaml
infrastructure:
  stages:
    - name: default
      sources:
        - name: keycloak
          condition: entity == "Users"
        - name: main
```

### View {#view}

Eine Sicht ist eine Art, die Domäne zu sehen: nur die Entitäten, die sie auflistet, und einige ihrer Eigenschaften,
maskierte oder berechnete Eigenschaften, gefilterte Zeilen und optional Rollen, die festlegen, was jede liest und
schreibt.
Eine Abfrage verwendet die in der Option `view` angegebene Sicht (`view` oder `view.role`); ohne sie verwendet sie
`default.owner`, die ganze Domäne. Hat das Schema die Sicht `default` nicht, nimmt λORM sie mit allen Entitäten und der
Rolle `owner` an. [Sichten](Views.md) und [Rollen](Roles.md) erklären sie ausführlich.

| Schlüssel | Beschreibung                                                               | Erforderlich |
|----------|-----------------------------------------------------------------------------|:--------:|
| name     | Name der Sicht (ohne `.`).                                                  | ja       |
| description | Wofür die View da ist.                                                     |          |
| pii      | Was die Sicht mit jeder Eigenschaft der Domäne macht, die `pii` hat: `mask`, `hash` oder `exclude`. |  |
| file     | Die Datei des Workspace, in der die Sicht und ihre Rollen stehen (`views/crm.yaml`), statt hier geschrieben zu sein ([Sichten](Views.md#file)). |  |
| entities | Die Entitäten, die die Sicht enthält. Ohne `entities` alle der Domäne.      |          |
| roles    | Die [Rollen](#role) der Sicht. Mit Rollen muss eine Abfrage eine nennen (`view.role`). |  |

Im folgenden Beispiel enthält die Sicht **support** die Geräte und die Benutzer, maskiert `apiKey`, zeigt `created`
ohne Uhrzeit und enthält `email` nicht; die Sicht **collector** enthält nur die Entitäten der Geräte (`Device*`), und
die Sicht **admin**, ohne Entitäten, sieht die ganze Domäne.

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

Eine View kann einer Entität (`entities[].description`), einer Eigenschaft (`description` einer Eigenschaft der View,
über ihren Namen) und einer Beziehung (`entities[].relations: [{ name, description }]`) eine eigene Beschreibung geben;
was sie nicht angibt, behält die der Domäne. Eine View, die nur beschreibt, liest und schreibt wie die Domäne. Siehe
[Beschreibungen](Views.md#descriptions).

#### Entitäts-View {#entity-view}

| Schlüssel  | Beschreibung                                                                       | Erforderlich |
|------------|------------------------------------------------------------------------------------|:--------:|
| name       | Name einer Entität oder ein Muster mit `*` (`*`, `Device*`, `*Files`).             | ja       |
| description | Die Beschreibung der Entität in dieser View, anstelle der der Domäne.             |          |
| childs     | `true`: enthält auch die Kind-Entitäten (die Ziele ihrer `manyToOne`-Beziehungen; rekursiv über die composite). Auf einem Muster die Kinder jeder Entität, die es findet. |  |
| filter     | Die Zeilen der Entität in der Sicht: eine Bedingung über ihre Eigenschaften und den [Kontext](Context.md), die jedem Satz über sie hinzugefügt wird. |  |
| properties | Die Eigenschaften, die sie enthält. Ohne `properties` alle der Domäne.             |          |
| relations  | `[{ name, description }]`: die Beschreibung einer Beziehung der Entität in dieser View. |     |

Eine Entität, die die Sicht nicht auflistet, existiert in ihr nicht: jeder Satz über sie ist ein `ViewError`.

#### Eigenschafts-View {#property-view}

| Schlüssel   | Beschreibung                                                                                | Erforderlich |
|-------------|---------------------------------------------------------------------------------------------|:--------:|
| name        | Name einer Eigenschaft der Domäne, ein Muster mit `*` (`"*"` für alle) oder eine neue Eigenschaft. | ja |
| exclude     | Die Eigenschaft existiert in dieser Sicht nicht, auch wenn ein Muster sie enthält.          |          |
| default     | Mit `exclude`: der Wert, den jeder Insert in der Sicht in die verborgene Eigenschaft schreibt. |       |
| readExp     | Leseausdruck, in der Quelle aufgelöst: maskiert eine Eigenschaft der Domäne oder berechnet eine neue. |  |
| type        | Typ einer neuen Eigenschaft (standardmäßig `string`).                                       |          |
| length      | Länge einer neuen Eigenschaft.                                                              |          |
| description | Beschreibung der Eigenschaft in dieser View (einer der Domäne, anstelle ihrer eigenen, oder einer neuen). |  |

Mit `properties` hat die Entität nur die aufgelisteten Eigenschaften; der Primärschlüssel und die Eigenschaften der
Beziehungen, die die Sicht behält, sind immer da und können nicht ausgeschlossen werden.

##### Exclude in der Eigenschafts-View {#exclude-in-property-view}

Auf eine Eigenschaft mit **exclude** kann nicht zugegriffen werden, wenn diese Sicht verwendet wird.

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

##### Leseausdruck in der Eigenschafts-View {#read-expression-in-property-view}

Mit **readExp** geben Leseabfragen das Ergebnis des Ausdrucks statt des gespeicherten Werts zurück, und Filter und Sortierungen verwenden es ebenfalls.
In diesem Beispiel wird `created` als Datum ohne Uhrzeit zurückgegeben:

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

#### Rolle {#role}

Eine Rolle einer Sicht legt fest, welche Entitäten, Zeilen und Eigenschaften der Sicht sie liest und schreibt. Was sie
nicht nennt, existiert für sie nicht. Siehe [Rollen](Roles.md).

| Schlüssel | Beschreibung                                                               | Erforderlich |
|----------|-----------------------------------------------------------------------------|:--------:|
| name     | Name der Rolle (ohne `.`). Die Sicht `default` muss die Rolle `owner` haben. | ja      |
| description | Wofür die Rolle da ist. Eine Rolle beschreibt ihre Entitäten und Eigenschaften nicht: das ist Sache der View (ein `SchemaError`). |  |
| extends  | Eine andere Rolle derselben Sicht, deren Entitäten sie übernimmt.           |          |
| entities | Die Entitäten der Sicht, auf die sie zugreift.                              |          |

| Schlüssel einer Entität | Beschreibung |
|------------|-------------|
| name       | Name einer Entität der Sicht oder ein Muster mit `*`. |
| read       | `true`: sie kann sie lesen. |
| write      | `true`: sie kann sie schreiben. |
| readExp    | Die Zeilen, die sie liest: eine Bedingung über die Eigenschaften der Entität und den Kontext. Impliziert `read`. |
| writeExp   | Die Zeilen, die sie schreibt. Impliziert `write`; ohne ihn wird der `readExp` verwendet. |
| properties | Die Eigenschaften, auf die sie zugreift, jede mit `name` (oder einem Muster), `read`, `write`, `readExp` (die Maske der Rolle; impliziert `read`) und `writeExp` (die Zeilen, in denen sie die Eigenschaft schreibt; impliziert `write`). Ohne `properties` alle der Sicht. Siehe [Rollen](Roles.md#readexp-and-writeexp-of-a-property). |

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

### Pfade {#paths}

Ordner, relativ zum Ordner des Schemas, in die generierte Dateien, der Zustand des ORM und die Logs geschrieben werden.

| Schlüssel | Beschreibung                                                                        | Standard    |
|--------|-------------------------------------------------------------------------------------|:-----------:|
| src    | Ordner des Quellcodes.                                                              | `src`       |
| domain | Ordner innerhalb von `src`, in den `dgw build` das Modell und die Repositories schreibt. | `domain` |
| state  | Ordner des ORM-Zustands (Modell jedes Stages, von push angewendete DDL-Skripte und ihr Undo). | `orm_state` |
| logs   | Ordner der in Dateien geschriebenen Logs, etwa der Historie des Schemas.            | `logs`      |

```yaml
infrastructure:
  paths:
    src: src
    domain: domain
    state: orm_state
    logs: logs
```

### Outbox {#outbox}

Mit `outbox` hinterlässt jeder abgedeckte Schreibvorgang ein Ereignis (Entität, Aktion, Schlüssel, wer und die Transaktion, ohne die geschriebenen Daten) in der Entität `LambdaOrmOutbox`, **in derselben Transaktion** wie die Änderung, sodass ein Dispatcher es zustellen kann, selbst wenn der Prozess anhält, bevor er jemanden benachrichtigt.
λORM fügt die Entität der Domäne hinzu, und `push` erstellt ihre Tabelle.

| Schlüssel   | Beschreibung                                                                                    | Standard |
|-------------|-------------------------------------------------------------------------------------------------|:-------:|
| entities    | Die Entitäten, deren Schreibvorgänge in die Outbox gehen.                                       | alle    |
| actions     | Die Aktionen: `insert`, `update`, `delete`, `upsert`, `bulkInsert`, `bulkMerge`, `bulkDelete`.  | alle    |
| condition   | Eine Bedingung auf die Änderung (`entity`, `action`, `keys`, `source`, `actor`…).               |         |
| maxAttempts | Die Versuche eines Dispatchers, bevor ein Ereignis als `dead` markiert wird.                    | 10      |

```yaml
infrastructure:
  outbox:
    entities: [Orders, Customers]
    actions: [insert, update, delete]
    condition: 'action != "delete" || entity == "Orders"'
    maxAttempts: 10
```

λORM schreibt die Ereignisse in `LambdaOrmOutbox`, in der Transaktion des Schreibvorgangs. Das Gateway stellt sie noch nicht zu: Sein Abschnitt `outbox` wird mit einer Warnung ignoriert; siehe [Änderungen der Daten und Outbox](../usage/DataEvents.md).

### Migrationen {#migrations}

Mit `migrations: {}` fügt λORM der Domäne die Entität `LambdaOrmMigrations` hinzu, und jeder `push` zeichnet darin pro Quelle auf, was er getan hat und wie es rückgängig gemacht wird. Diese Historie verwendet `dgw migrate`, um zu einer Version zurückzukehren. Siehe [Migrationen](SchemaSynchronization-Migrations.md).

```yaml
infrastructure:
  migrations: {}
```

### Quellenübergreifend {#cross-source}

Eine Abfrage, deren `map`, `sort` oder `having` Felder einer Entität in einer anderen Quelle liest, wird teilweise im Speicher aufgelöst. Um im Speicher zu sortieren, zu gruppieren oder zu paginieren, holt sie höchstens `maxRows` Zeilen (standardmäßig 10000) und schlägt mit einem `CrossSourceError` fehl, wenn es mehr sind, statt ein unvollständiges Ergebnis zurückzugeben. `options.maxRows` ändert den Wert für eine Abfrage. Siehe [Quellenübergreifende Abfragen](../queries/CrossSource.md).

```yaml
infrastructure:
  crossSource:
    maxRows: 50000
```

### Observability {#observability}

`observability` konfiguriert Logs, Metriken und Traces mit OpenTelemetry. Siehe [Observability](Observability.md).

### Queue {#queue}

`infrastructure.queue` konfiguriert eine Kafka-Queue, mit ihren Consumern und der Funktion `queue.send(topic, messages)` der Ausdrücke. Sie ist **noch nicht verfügbar**: Die Ausführungen über die Queue antworten mit `501`.

| Schlüssel | Beschreibung                                                                                 |
|-----------|----------------------------------------------------------------------------------------------|
| config    | Konfiguration des Kafka-Clients ([kafkajs](https://kafka.js.org/docs/configuration)).        |
| consumers | Consumer: Jeder hat einen `name`, eine Consumer-`config`, ein `subscribe` (Topic) und einen `execute`-Ausdruck, der für jede Nachricht mit den Variablen `message`, `topic` und `partition` ausgeführt wird. |

In diesem Beispiel wird jede Nachricht des Topics `insights-sync` auf dem Stage `insights` ausgeführt:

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
