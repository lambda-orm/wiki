# Domäne {#domain}

Diese Seite ist die Referenz des Abschnitts `domain` des Schemas: die Enums, die Entitäten und ihre Eigenschaften, Indizes,
Beziehungen und Constraints. Die ganze Datei und ihre anderen Abschnitte stehen unter [Definition](SchemaDefinition.md).

| Schlüssel | Beschreibung                   |
|----------|--------------------------------|
| enums    | Die Enums des Modells.         |
| entities | Die Entitäten des Modells.     |
| abstracts | Die abstrakten Entitäten: nur als Basis für andere Entitäten verwendet (siehe [Abstract und extends](#abstract-and-extends-in-entity)). |
| procedures | Die Prozeduren und Funktionen der Datenbank, die aufgerufen werden können (siehe [Prozeduren und Funktionen](#procedure)). |

- Ein **Enum** kann als Typ einer Eigenschaft verwendet werden.
- Eine **Entität** wird mit ihren Eigenschaften, Beziehungen, Schlüsseln, Indizes und Constraints definiert.

Enums und ihre Werte, Entitäten, Eigenschaften und Beziehungen können eine `description` haben. λORM verwendet sie
nicht, um Abfragen auszuführen: Sie wird mit der Domäne einer View geliefert, in den Typings des Gateways (als JSDoc,
das der Abfrage-Editor beim Überfahren zeigt) und in dem Code, den `dgw build` erzeugt (als Doc-Kommentare jeder
Sprache).

## Enum {#enum}

Ein Enum definiert eine Menge von Werten, die anschließend als Typ einer Eigenschaft verwendet werden kann.

| Schlüssel | Beschreibung                                                | Erforderlich |
|----------|-------------------------------------------------------------|:--------:|
| name     | Name des Enums.                                             | ja       |
| description | Was das Enum ist. Jeder seiner `values` kann auch eine eigene `description` haben. |  |
| values   | Werte des Enums (`name` und `value`).                       | ja       |
| extends  | Name eines anderen Enums, dessen Werte dieses Enum erbt.    |          |
| abstract | Das Enum wird nur als Basis für andere Enums verwendet.     |          |

Hat ein Wert kein `value`, wird sein `name` verwendet.

### Enum-Beispiel {#enum-example}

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

## Entität {#entity}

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

### Abstract und extends in der Entität {#abstract-and-extends-in-entity}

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

### Entität als View festlegen {#set-entity-as-view}

Dieses Beispiel definiert die Entität **Users** als View, da ihre Tabelle von einem externen System verwaltet wird.
Push erstellt keine Tabelle für eine View-Entität, und die Stage-Befehle ändern sie nicht.
(Gemeint ist eine Tabelle oder View der Datenbank; die [Views des Schemas](Views.md), `infrastructure.views`, sind etwas anderes.)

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

## Eigenschaft {#property}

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
| pii           | Die Art personenbezogener Daten, die sie enthält (`email`, `phone`, `card`, `id`, `name` oder ein anderes Wort), damit eine View sie maskieren, hashen oder ausschließen kann (siehe [Personenbezogene Daten](Views.md#personal-data-pii)). |  |  |

### Eigenschaftstypen {#property-types}

| Typ       | Wert in JSON             | Von push erstellte Spalte (standardmäßig)                                                  |
|-----------|--------------------------|--------------------------------------------------------------------------------------------|
| string    | string                   | `VARCHAR(length)`; ohne `length`: `TEXT` auf PostgreSQL, `VARCHAR(80)` auf den anderen Datenbank-Engines (Oracle `VARCHAR2`, SqlServer `NVARCHAR`) |
| integer   | number                   | `INTEGER` (Oracle `NUMBER(10)`)                                                            |
| decimal   | number                   | `DECIMAL(10,4)` (Oracle `NUMBER(19,4)`)                                                    |
| boolean   | boolean                  | `BOOLEAN` (SqlServer `BIT`, Oracle `CHAR(1)`)                                              |
| dateTime  | ISO 8601 text            | `TIMESTAMP` (PostgreSQL), `DATETIME` (MySQL, MariaDB, SqlServer, SQLite), `DATE` (Oracle)  |
| date      | ISO 8601 text            | `DATE`                                                                                     |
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
- **dateTime**: Auf PostgreSQL wird der Wert mit Millisekunden und seinem Offset geschrieben, sodass eine Spalte `timestamptz` (siehe `dbType` im [Eigenschafts-Mapping](SchemaDefinition-Infrastructure.md#property-mapping)) den exakten Zeitpunkt behält.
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

### Eigenschaft als View und readExp festlegen {#set-property-as-view-and-readexp}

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

### Standardwert einer Eigenschaft {#default-value-in-property}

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

### Lese- und Schreibwert einer Eigenschaft {#read-and-write-value-in-property}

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

### Schlüsselwert einer Eigenschaft {#key-value-in-property}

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

## Index {#index}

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

## Beziehung {#relation}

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

### Beziehung über mehrere Felder {#relation-of-several-fields}

Hat der Schlüssel der verknüpften Entität mehr als ein Feld, sind `from` und `to` Listen gleicher Länge, die der Reihe nach gepaart werden:

```yaml
relations:
  - name: area
    from: [locationId, areaId]
    entity: Areas
    to: [locationId, code]
```

### Target-Beziehung {#target-relation}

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

## Constraint {#constraint}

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

## Prozeduren und Funktionen {#procedure}

Die Prozeduren und Funktionen der Datenbank, die aufgerufen werden können. Nur die hier deklarierten sind aufrufbar: Es gibt
kein SQL des Clients.

| Schlüssel | Beschreibung | Erforderlich |
|---|---|:---:|
| name | Ihr Name in der Domain. | ja |
| kind | `procedure` (Standard) oder `function`. | |
| parameters | Jeder mit `name`, `type` (Standard `string`) und `mode`: `in` (Standard), `out` oder `inout`. Die einer Funktion sind `in`. | |
| result | Die Entität der Zeilen, die sie liefert, wenn sie Zeilen liefert. | |
| returns | Der Typ des Werts einer Funktion. | |

Ihre Namen in der Datenbank und die ihrer Parameter stehen im [Mapping](SchemaDefinition-Infrastructure.md#mapping):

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

Sie werden mit [`POST /call/{name}`](../data-gateway/Rest.md#call) aufgerufen, und die Rolle benötigt die Aktion `call`. Eine
Funktion kann auch mit ihrem Namen in einer Abfrage verwendet werden und läuft in der Datenbank:

```ts
Customers.filter(p => p.id == 1).map(p => ({ name: p.name, total: withTax(p.id) }))
```

Sie funktionieren mit PostgreSQL, MySQL, MariaDB, SQL Server und Oracle. Die Zeilen einer Prozedur kommen aus ihrem letzten
Parameter in PostgreSQL (`OUT refcursor`) und in Oracle (`SYS_REFCURSOR`), der nicht deklariert wird. In SQL Server wird eine in
einer Abfrage verwendete Funktion mit ihrem Schema gemappt (`dbo.with_tax`). Die anderen Engines antworten mit einem Fehler.
