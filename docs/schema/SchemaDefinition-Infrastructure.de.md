# Infrastruktur {#infrastructure}

Diese Seite ist die Referenz des Abschnitts `infrastructure` des Schemas: die Mappings, die Quellen, die Stages, die Views
und ihre Rollen, und die optionalen Dienste. Die ganze Datei und ihre anderen Abschnitte stehen unter
[Definition](SchemaDefinition.md).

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
- Die View `default`, die die Domäne ohne Einschränkungen ist, existiert immer.

## Mapping {#mapping}

Ein Mapping definiert, wie die Entitäten in den Tabellen oder Collections einer Datenbank gespeichert werden.
Nicht aufgeführte Entitäten und Eigenschaften werden auf eine Tabelle oder Spalte mit demselben Namen abgebildet.

| Schlüssel | Beschreibung                                               | Erforderlich |
|----------|------------------------------------------------------------|:--------:|
| name     | Name des Mappings.                                         | ja       |
| entities | Entitäts-Mappings.                                         |          |
| extends  | Name eines Mappings, dessen Entitäts-Mappings dieses erbt.  |          |
| procedures | Die Namen der [Prozeduren und Funktionen](SchemaDefinition-Domain.md#procedure) in der Datenbank, und die ihrer Parameter. | |

### Entitäts-Mapping {#entity-mapping}

| Schlüssel  | Beschreibung                                                 | Erforderlich | Standard        |
|------------|--------------------------------------------------------------|:--------:|:---------------:|
| name       | Name der Entität.                                            | ja       |                 |
| mapping    | Name der Tabelle oder Collection in der Datenbank; bei einer Http-Quelle ihre Route (`/invoices`). |  | der Name der Entität |
| abstract   | Das Entitäts-Mapping wird nur als Basis für andere verwendet. |         |                 |
| extends    | Name des Entitäts-Mappings, von dem dieses erbt.             |          |                 |
| sequence   | Name der Sequenz, mit der die Werte generiert werden.        |          |                 |
| filter     | Ausdruck, der die Datensätze der Tabelle filtert, für jede View. Er kann den [Kontext](Context.md) lesen. |  |  |
| http       | Bei einer Http-Quelle, was von der REST-Konvention abweicht (siehe [Eine REST-API als Quelle](HttpSource.md)). |  |  |
| grpc       | Bei einer Grpc-Quelle, was von der AIP-Konvention abweicht (siehe [Eine gRPC-API als Quelle](GrpcSource.md)). |  |  |
| mcp        | Bei einer Mcp-Quelle die Tools der Entität (siehe [Ein MCP-Server als Quelle](McpSource.md)). |  |  |
| properties | Eigenschafts-Mappings.                                       |          |                 |

#### Abstract und extends im Entitäts-Mapping {#abstract-and-extends-in-entity-mapping}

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

#### Filter im Entitäts-Mapping {#filter-in-entity-mapping}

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

### Eigenschafts-Mapping {#property-mapping}

| Schlüssel       | Beschreibung                                                                        | Erforderlich | Standard          |
|-----------------|-------------------------------------------------------------------------------------|:--------:|:-----------------:|
| name            | Name der Eigenschaft.                                                               | ja       |                   |
| mapping         | Name der Spalte in der Datenbank (oder des Felds in der API).                       |          | der Name der Eigenschaft |
| readMappingExp  | Leseausdruck, der in der Quelle aufgelöst wird.                                     |          |                   |
| dbType          | Von push (DDL) verwendeter Spaltentyp anstelle des aus dem Eigenschaftstyp abgeleiteten. |      |                   |
| previousMapping | Vorheriger Name der Spalte: push benennt die Spalte um, anstatt eine neue hinzuzufügen. |       |                   |

#### Spaltentyp im Eigenschafts-Mapping {#column-type-in-property-mapping}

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

#### Eine Spalte mit previousMapping umbenennen {#rename-a-column-with-previousmapping}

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

#### Leseausdruck im Eigenschafts-Mapping {#read-expression-in-property-mapping}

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

## Quelle {#source}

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

### Verbindung einer Quelle festlegen {#set-connection-in-source}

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

## Stage {#stage}

Ein Stage ist ein Szenario: Seine Regeln entscheiden, welche Quelle jede Entität verwendet.
Eine Abfrage wird auf dem in ihren Optionen angegebenen Stage ausgeführt; ohne Angabe auf dem ersten Stage.

| Schlüssel | Beschreibung                                                               | Erforderlich |
|---------|------------------------------------------------------------------------------|:--------:|
| name    | Name des Stages.                                                             | ja       |
| description | Wofür der Stage da ist.                                                 |          |
| sources | Quellenregeln.                                                               | ja       |
| seed    | Datendateien, mit denen der Stage beginnt, relativ zum Schema, der Reihe nach angewendet (siehe [Seed](SchemaSynchronization-Seed.md)). |  |

### Quellenregel {#source-rule}

| Schlüssel | Beschreibung                                   | Erforderlich | Standard |
|-----------|------------------------------------------------|:--------:|:-------:|
| name      | Name der Quelle.                               | ja       |         |
| condition | Boolescher Ausdruck, der die Quelle auswählt.  |          | true    |

### Bedingung einer Quellenregel {#condition-on-source-rule}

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

### Auffangquelle {#catch-all-source}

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

## View {#view}

Eine View ist eine Art, die Domäne zu sehen: nur die Entitäten, die sie auflistet, und einige ihrer Eigenschaften,
maskierte oder berechnete Eigenschaften, gefilterte Zeilen und optional Rollen, die festlegen, was jede liest und
schreibt.
Eine Abfrage verwendet die in der Option `view` angegebene View (`view` oder `view.role`); ohne sie verwendet sie
`default.owner`, die ganze Domäne. Hat das Schema die View `default` nicht, nimmt λORM sie mit allen Entitäten und der
Rolle `owner` an. [Views](Views.md) und [Rollen](Roles.md) erklären sie ausführlich.

| Schlüssel | Beschreibung                                                               | Erforderlich |
|----------|-----------------------------------------------------------------------------|:--------:|
| name     | Name der View (ohne `.`).                                                  | ja       |
| description | Wofür die View da ist.                                                     |          |
| pii      | Was die View mit jeder Eigenschaft der Domäne macht, die `pii` hat: `mask`, `hash` oder `exclude`. |  |
| file     | Die Datei des Workspace, in der die View und ihre Rollen stehen (`views/crm.yaml`), statt hier geschrieben zu sein ([Views](Views.md#file)). |  |
| entities | Die Entitäten, die die View enthält. Ohne `entities` alle der Domäne.      |          |
| roles    | Die [Rollen](#role) der View. Mit Rollen muss eine Abfrage eine nennen (`view.role`). |  |

Im folgenden Beispiel enthält die View **support** die Geräte und die Benutzer, maskiert `apiKey`, zeigt `created`
ohne Uhrzeit und enthält `email` nicht; die View **collector** enthält nur die Entitäten der Geräte (`Device*`), und
die View **admin**, ohne Entitäten, sieht die ganze Domäne.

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

### Entitäts-View {#entity-view}

| Schlüssel  | Beschreibung                                                                       | Erforderlich |
|------------|------------------------------------------------------------------------------------|:--------:|
| name       | Name einer Entität oder ein Muster mit `*` (`*`, `Device*`, `*Files`).             | ja       |
| description | Die Beschreibung der Entität in dieser View, anstelle der der Domäne.             |          |
| childs     | `true`: enthält auch die Kind-Entitäten (die Ziele ihrer `manyToOne`-Beziehungen; rekursiv über die composite). Auf einem Muster die Kinder jeder Entität, die es findet. |  |
| filter     | Die Zeilen der Entität in der View: eine Bedingung über ihre Eigenschaften und den [Kontext](Context.md), die jedem Satz über sie hinzugefügt wird. |  |
| properties | Die Eigenschaften, die sie enthält. Ohne `properties` alle der Domäne.             |          |
| relations  | `[{ name, description }]`: die Beschreibung einer Beziehung der Entität in dieser View. |     |

Eine Entität, die die View nicht auflistet, existiert in ihr nicht: jeder Satz über sie ist ein `ViewError`.

### Eigenschafts-View {#property-view}

| Schlüssel   | Beschreibung                                                                                | Erforderlich |
|-------------|---------------------------------------------------------------------------------------------|:--------:|
| name        | Name einer Eigenschaft der Domäne, ein Muster mit `*` (`"*"` für alle) oder eine neue Eigenschaft. | ja |
| exclude     | Die Eigenschaft existiert in dieser View nicht, auch wenn ein Muster sie enthält.          |          |
| default     | Mit `exclude`: der Wert, den jeder Insert in der View in die verborgene Eigenschaft schreibt. |       |
| readExp     | Leseausdruck, in der Quelle aufgelöst: maskiert eine Eigenschaft der Domäne oder berechnet eine neue. |  |
| type        | Typ einer neuen Eigenschaft (standardmäßig `string`).                                       |          |
| length      | Länge einer neuen Eigenschaft.                                                              |          |
| description | Beschreibung der Eigenschaft in dieser View (einer der Domäne, anstelle ihrer eigenen, oder einer neuen). |  |

Mit `properties` hat die Entität nur die aufgelisteten Eigenschaften; der Primärschlüssel und die Eigenschaften der
Beziehungen, die die View behält, sind auch da, außer die View schließt sie mit ihrem Namen aus (siehe [Views](Views.md)).

#### Exclude in der Eigenschafts-View {#exclude-in-property-view}

Auf eine Eigenschaft mit **exclude** kann nicht zugegriffen werden, wenn diese View verwendet wird.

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

#### Leseausdruck in der Eigenschafts-View {#read-expression-in-property-view}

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

### Rolle {#role}

Eine Rolle einer View legt fest, welche Entitäten, Zeilen und Eigenschaften der View sie liest und schreibt. Was sie
nicht nennt, existiert für sie nicht. Siehe [Rollen](Roles.md).

| Schlüssel | Beschreibung                                                               | Erforderlich |
|----------|-----------------------------------------------------------------------------|:--------:|
| name     | Name der Rolle (ohne `.`). Die View `default` muss die Rolle `owner` haben. | ja      |
| description | Wofür die Rolle da ist. Eine Rolle beschreibt ihre Entitäten und Eigenschaften nicht: das ist Sache der View (ein `SchemaError`). |  |
| extends  | Eine andere Rolle derselben View, deren Entitäten sie übernimmt.           |          |
| entities | Die Entitäten der View, auf die sie zugreift.                              |          |

| Schlüssel einer Entität | Beschreibung |
|------------|-------------|
| name       | Name einer Entität der View oder ein Muster mit `*`. |
| read       | `true`: sie kann sie lesen. |
| write      | `true`: sie kann sie schreiben. |
| readExp    | Die Zeilen, die sie liest: eine Bedingung über die Eigenschaften der Entität und den Kontext. Impliziert `read`. |
| writeExp   | Die Zeilen, die sie schreibt. Impliziert `write`; ohne ihn wird der `readExp` verwendet. |
| properties | Die Eigenschaften, auf die sie zugreift, jede mit `name` (oder einem Muster), `read`, `write`, `readExp` (die Maske der Rolle; impliziert `read`) und `writeExp` (die Zeilen, in denen sie die Eigenschaft schreibt; impliziert `write`). Ohne `properties` alle der View. Siehe [Rollen](Roles.md#readexp-and-writeexp-of-a-property). |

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

## Pfade {#paths}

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

## Outbox {#outbox}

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

## Migrationen {#migrations}

Mit `migrations: {}` fügt λORM der Domäne die Entität `LambdaOrmMigrations` hinzu, und jeder `push` zeichnet darin pro Quelle auf, was er getan hat und wie es rückgängig gemacht wird. Diese Historie verwendet `dgw migrate`, um zu einer Version zurückzukehren. Siehe [Migrationen](SchemaSynchronization-Migrations.md).

```yaml
infrastructure:
  migrations: {}
```

## Quellenübergreifend {#cross-source}

Eine Abfrage, deren `map`, `sort` oder `having` Felder einer Entität in einer anderen Quelle liest, wird teilweise im Speicher aufgelöst. Um im Speicher zu sortieren, zu gruppieren oder zu paginieren, holt sie höchstens `maxRows` Zeilen (standardmäßig 10000) und schlägt mit einem `CrossSourceError` fehl, wenn es mehr sind, statt ein unvollständiges Ergebnis zurückzugeben. `options.maxRows` ändert den Wert für eine Abfrage. Siehe [Quellenübergreifende Abfragen](../queries/CrossSource.md).

```yaml
infrastructure:
  crossSource:
    maxRows: 50000
```

## Observability {#observability}

`observability` konfiguriert Logs, Metriken und Traces mit OpenTelemetry. Siehe [Observability](Observability.md).

## Queue {#queue}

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
