# Datenbank-Engines {#engines}

Diese Seite listet die Unterschiede zwischen den von λORM unterstützten Datenbank-Engines auf. Lesen Sie sie, wenn Sie eine Datenbank-Engine auswählen, ein Modell von einer Datenbank-Engine auf eine andere übertragen oder dasselbe Modell auf mehreren Datenbank-Engines betreiben.

λORM führt dieselben Abfragen und Stage-Befehle auf PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, MongoDB und SQLite (Dialekt `SQLjs`, mit [sql.js](https://www.npmjs.com/package/sql.js)) aus.
Dasselbe Modell liefert auf jeder Datenbank-Engine dieselben Ergebnisse, mit Ausnahme der unten aufgeführten Unterschiede.
Diese Unterschiede werden durch das [Engines-Lab](https://github.com/lambda-orm/core/tree/main/packages/lib/src/dev/labs/engines) geprüft, das dieselben Tests auf PostgreSQL 17, MySQL 8.4, MariaDB 11.4, SQL Server 2022, Oracle 23 Free und MongoDB 7 ausführt; SQLite wird durch die Unit-Tests von `@lambdaorm/lib` auf einem echten sql.js geprüft.

Die Treiber sind Abhängigkeiten Ihrer Anwendung: `pg`, `mysql2`, `tedious`, `oracledb`, `mongodb` und `sql.js`. MongoDB läuft mit dem Treiber `mongodb` 7 (seit `@lambdaorm/lib` 6.1.1, auch `$vectorSearch` von MongoDB Atlas), 4.x funktioniert weiterhin; die CLI installiert `mongodb` 7.9.1 und `mysql2` 3.26.1. Unter Jest braucht der Treiber 7 `node --experimental-vm-modules` (er lädt `os` mit einem dynamischen `import()`): ohne das lehnt der Server die Verbindung mit "Missing required sub-document 'driver' in the client metadata document" ab.

Auch eine REST-API kann eine Quelle sein, mit dem Dialekt `Http`: siehe [Eine REST-API als Quelle](HttpSource.md). Ebenso eine gRPC-API, mit dem Dialekt `Grpc`: siehe [Eine gRPC-API als Quelle](GrpcSource.md).

## Zusammenfassung {#summary}

| | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | SQLite (SQLjs) | MongoDB |
| --- | --- | --- | --- | --- | --- | --- |
| String ohne `length` | `TEXT` | `VARCHAR(80)` | `VARCHAR(80)` | `VARCHAR2(80)` | `VARCHAR(80)` | — |
| `json` | `JSONB` | `JSON` | `NVARCHAR(MAX)` | `CLOB` | `JSON` (Text) | nativ |
| `text` | `TEXT` | `TEXT` | `TEXT` | `CLOB` | `TEXT` | String |
| `point` | `geography` (PostGIS) | `POINT` | `geography` | `SDO_GEOMETRY` (Spatial) | `TEXT`, ohne Geo-Funktionen | GeoJSON |
| `vector` | `vector` (pgvector) | nur MariaDB 11.7 | SQL Server 2025 | Oracle 23ai | nein | Atlas (`$vectorSearch`) |
| `''` (leerer String) | `''` | `''` | `''` | **NULL** | `''` | `''` |
| `upsert()` | ja | ja | ja (`MERGE`) | ja (`MERGE`) | ja | noch nicht (eindeutige Fehlermeldung) |
| `update().include()` einer Komposit-Beziehung | ja | ja | ja | ja | ja | ja (die Kinder sind eingebettet) |
| Komposit-Kinder | eigene Tabelle | eigene Tabelle | eigene Tabelle | eigene Tabelle | eigene Tabelle | im Dokument des Elternobjekts eingebettet |
| push / fetch von Spalten | ja | ja | ja | ja | ja; Typ oder Nullbarkeit einer Spalte können nicht geändert werden | schemalos: die Collections und die Felder, die das Modell nicht hat |
| Unique Key | Constraint | Constraint | Constraint | Constraint | eindeutiger Index | — |
| Fremdschlüssel | ja | ja | ja | ja | werden nicht erstellt | — |
| Umbenennen einer Spalte (`previousMapping`) | `RENAME COLUMN` | `RENAME COLUMN` | `sp_rename` | `RENAME COLUMN` | `RENAME COLUMN` | — |
| `hash(x)` / `hash(x, key)` | ja / ja (`pgcrypto`) | ja / nein | ja / nein | ja / nein | nein / nein | nein / nein |
| Transaktionen | ja | ja | ja | ja | ja | erfordert ein Replica Set |
| Verbindungspool | `pg.Pool` | mysql2 | der von λORM | oracledb | im Prozess | `MongoClient` |
| Bulk Insert | `unnest` | `VALUES` | `OPENJSON` | `VALUES` | `VALUES` | `insertMany` |
| Cursor von `executeStream` | `DECLARE CURSOR` | Zeilen-Stream | Zeilen-Stream | Result Set | vollständiges Lesen | Cursor der Aggregation |

## Typen {#types}

- **String ohne Länge**: Nur auf PostgreSQL unbegrenzt (`TEXT`); auf den anderen Datenbank-Engines ist er `VARCHAR(80)`. Setzen Sie `length` für längere Werte oder `dbType` im Mapping der Eigenschaft.
- **json**: Objekte und Listen werden auf jeder Datenbank-Engine als solche geschrieben und gelesen; nur der Spaltentyp ändert sich (siehe Tabelle). Ein Pfad darin (`p.meta.address.city`) kann auf jeder Datenbank-Engine gelesen, gefiltert und geschrieben werden.
- **text**: `TEXT`, auf Oracle `CLOB`. In den Ausdrücken ist er ein String: Ein Text, der wie ein Datum aussieht, kommt so zurück, wie er geschrieben wurde (seit `@lambdaorm/lib` 6.1.0).
- **point**: ein GeoJSON-Punkt auf jeder Datenbank-Engine, die ihn unterstützt. PostgreSQL benötigt PostGIS (`CREATE EXTENSION postgis`); Oracle benötigt Spatial (die `slim`-Images von Oracle Free enthalten es nicht), und push erstellt seinen räumlichen Index nicht. SQL Server und Oracle messen `distance` auf dem Ellipsoid, daher weichen ihre Meter geringfügig von denen der anderen Datenbank-Engines ab. SQLite speichert den Punkt als Text, hat aber keine der Funktionen (`distance`, `within`, `inside`).
- **vector**: PostgreSQL mit pgvector, MariaDB 11.7, SQL Server 2025 und Oracle 23ai. MySQL, SQLite und MongoDB ohne Atlas unterstützen ihn nicht; auf MongoDB Atlas ist eine Abfrage der nächsten Nachbarn `$vectorSearch` (siehe [Vektoren](../queries/JsonVectorsPoints.md#vectors)). `innerProduct` ist auf MariaDB nicht verfügbar.
- **dateTime**: PostgreSQL schreibt den Wert mit Millisekunden und Offset, sodass eine Spalte `timestamptz(3)` (`dbType`) den exakten Zeitpunkt behält. Auf den anderen Datenbank-Engines hängt die Genauigkeit vom Spaltentyp ab (`DATETIME` behält mindestens die Sekunden).
- **boolean** und **json** werden auf SQLite als `0`/`1` bzw. als Text gespeichert und kommen so zurück, wie das Modell sie definiert.
- **BIGINT, NUMERIC und MONEY auf PostgreSQL**: Sie kommen als Zahlen, die jenseits von 2^53 oder mit vielen
  Dezimalstellen an Genauigkeit verlieren. `exactNumbers: true` in der `connection` der Quelle liefert sie als den
  exakten Text, den Postgres schreibt (`"12345678901234567890"`, `"1234.56"`), für Geldbeträge oder IDs mit 64 Bit. Ein
  `MONEY` wird mit seiner Währung und seinen Trennzeichen gelesen (`$1,234.56`, `1.234,56 €`); vor `@lambdaorm/lib` 7.1.0
  war es `NaN`.
- **DATE auf PostgreSQL**: kommt als `Date` seines Tages in UTC. `textDates: true` in der `connection` der Quelle
  liefert es als den Text, den Postgres schreibt (`"1996-03-13"`), günstiger als JSON; ein `TIMESTAMP` bleibt ein
  `Date`, und Schreiben oder Filtern mit dem Text funktioniert mit und ohne die Option (seit `@lambdaorm/lib` 7.2.0).
- **Leerer String**: `''`, `0` und `false` sind Werte, niemals NULL. Oracle ist die Ausnahme: Es kennt keinen leeren String und speichert `''` als NULL, sodass ein als `''` geschriebener Wert als `null` zurückkommt und ein Filter `p.email == ""` nichts findet.

Siehe [Eigenschaftstypen](SchemaDefinition.md#property-types) und [JSON, Vektoren und Punkte](../queries/JsonVectorsPoints.md).

## Schreibvorgänge {#writes}

- `update` und `delete` geben auf jeder Datenbank-Engine die Anzahl der betroffenen Zeilen zurück.
- [`upsert()`](../queries/Insert.md#upsert) verwendet `ON CONFLICT … DO UPDATE` auf PostgreSQL und SQLite, `ON DUPLICATE KEY UPDATE` auf MySQL und MariaDB sowie `MERGE` auf SQL Server und Oracle (ab @lambdaorm/lib 3.5.0). Auf MongoDB schlägt es mit dem Fehler „not supported yet“ fehl.
- [`update().include()` einer Komposit-Beziehung](../queries/Update.md#update-an-aggregate-composite-relation) fügt die Kinder per Upsert ein, aktualisiert und löscht sie und wird daher in gleichem Umfang unterstützt. Auf MongoDB sind die Komposit-Kinder im Dokument des Elternobjekts eingebettet, daher ersetzt die Aktualisierung sie dort.
- Ein `autoIncrement`-Schlüssel ist `AUTO_INCREMENT` auf MySQL und MariaDB, `IDENTITY` auf SQL Server und die Rowid auf SQLite (ein `INTEGER`-Primärschlüssel).
- [`bulkInsert`](../queries/BulkInsert.md) sendet jeden Wert auf jeder Engine als Parameter. Seit `@lambdaorm/lib` 7.1.0 sendet PostgreSQL einen Parameter pro Spalte, das Array ihrer Werte (`INSERT … SELECT * FROM unnest($1::type[], …)`), und SQL Server die Zeilen als einen JSON-Parameter (`OPENJSON`), typisiert wie die Spalten in der Datenbank; mit einer Punkt-, Vektor- oder Array-Spalte verwenden beide `VALUES`, innerhalb der Parameter, die die Engine annimmt (65535 und 2000). Siehe [Performance](../Performance.md#bulk-writes).

## Maskierung {#masking}

Die Maskierungsfunktionen der [Sichten](Views.md#mask-functions) (`mask`, `maskLeft`, `maskRight`, `maskEmail`) werden in jede Datenbank-Engine übersetzt. `hash(x)` (SHA-256) gibt es auf PostgreSQL, MySQL, MariaDB, SQL Server und Oracle; `hash(x, key)` (HMAC) nur auf PostgreSQL, mit `pgcrypto`. Fehlt eine Funktion, schlägt die Abfrage beim Kompilieren fehl, statt im Speicher berechnet zu werden.

## Stage-Befehle {#stage-commands}

- `push` und `fetch` vergleichen Tabellen, Spalten, Schlüssel und Indizes auf jeder SQL-Datenbank-Engine; `fetch` vergleicht die Fremdschlüssel, den eindeutigen Schlüssel und die Indizes nach ihren Spalten.
- `read()` liefert den nativen Typ jeder Spalte in `dbType`, wie die Engine ihn nennt (auf PostgreSQL den Kurznamen: `varchar`, `int4`, `timestamptz`, `bpchar`), ihre Länge und, wenn der Typ sie hat, `precision` und `scale` (Oracles `NUMBER(19,4)` → 19 und 4; `timestamp` von PostgreSQL → 6, `datetime` von MySQL → 0, `datetime2(3)` von SQL Server → 3; eine Ganzzahl, ein Text, Oracles `DATE` und `datetime` von SQL Server haben keine).
- `read()` gibt jedem Mapping in `dbSchema` das Schema der Datenbank, die es gelesen hat: `current_schema()` auf PostgreSQL, die Datenbank auf MySQL, MariaDB und MongoDB, `SCHEMA_NAME()` auf SQL Server und das aktuelle Schema auf Oracle; SQLite hat keines (seit `@lambdaorm/lib` 6.1.0).
- MySQL und MariaDB lesen die Primär- und eindeutigen Schlüssel jeder Tabelle in ihrer Reihenfolge und erstellen, lesen und entfernen Indizes; ein einzelner eindeutiger Index einer Entität ohne `uniqueKey` wird als ihr `uniqueKey` gelesen, weil dort ein eindeutiger Index eine Unique-Constraint ist. Oracle liest und entfernt seine normalen Indizes.
- Auf SQLite ist ein `INTEGER PRIMARY KEY` die rowid, die sich selbst nummeriert: `pull` funktioniert, ob das Modell sie als `autoIncrement` deklariert oder nicht.
- `push` ändert Typ, Länge oder Nullbarkeit einer Spalte mit der Syntax der jeweiligen Datenbank-Engine: `MODIFY` mit der vollständigen Definition auf MySQL und MariaDB (es behält `AUTO_INCREMENT`), `ALTER COLUMN` mit Typ und Nullbarkeit auf SQL Server, `ALTER COLUMN … SET DATA TYPE` / `SET NOT NULL` auf PostgreSQL und `MODIFY` auf Oracle.
- SQLite fügt einer bestehenden Tabelle keine Constraints hinzu und ändert keine Spalte: Der Unique Key ist ein eindeutiger Index, Fremdschlüssel werden nicht erstellt (SQLite prüft sie standardmäßig nicht), und eine Änderung des Typs oder der Nullbarkeit einer Spalte ist ein eindeutiger Fehler. Push liest seine Struktur aus `sqlite_master`.
- PostgreSQL liest den Typ von Spalten vom Typ `geography` und `vector`, sodass ein zweiter Push oder ein Fetch bei ihnen keinen Unterschied findet.
- Auf MongoDB erstellt `push` einer neuen Collection den eindeutigen Index ihres Primärschlüssels, `<collection>_PK`
  (seit `@lambdaorm/lib` 7.1.0; nicht, wenn der Schlüssel auf `_id` gemappt ist, das seinen eigenen hat), sodass ein
  Lesevorgang über den Schlüssel die Collection nicht durchsucht. Eine früher gepushte Collection braucht ihn einmal:
  `db.<collection>.createIndex({ <key>: 1 }, { name: '<collection>_PK', unique: true })`.
- MongoDB ist schemalos: Ihre Felder sind diejenigen, die ihre Dokumente enthalten. `read()` liefert die Felder jeder Collection, und `fetch` meldet die, die das Modell nicht hat.

Siehe [Push](SchemaSynchronization-Push.md) und [Fetch](SchemaSynchronization-Fetch.md).

## Verbindungen und Pools {#connections-and-pools}

Seit `@lambdaorm/lib` 7.1.0 hält jede Engine mit einem Server ihre Verbindungen in einem Pool: Eine Ausführung nimmt
eine und gibt sie zurück, wenn sie endet, und eine Transaktion behält ihre eigene bis zum Commit oder Rollback. Eine
Verbindung, die abgebrochen ist oder in einer Transaktion zurückgelassen wurde, wird geschlossen, statt in den Pool
zurückzukehren. Die Optionen stehen in der `connection` der Quelle, neben denen des Treibers:

| Engine | Pool | Optionen (Standard) |
| --- | --- | --- |
| PostgreSQL | ein `pg.Pool` pro Quelle | `max` (10), `idleTimeoutMillis` (10 s), `connectionTimeoutMillis` (10 s; `0` ohne Grenze), `preparedStatements` (`true`), `exactNumbers` (`false`), `textDates` (`false`) und die übrigen Optionen von `pg.Pool` |
| MySQL, MariaDB | der Pool von mysql2 | `connectionLimit` (10) und die übrigen Optionen von `createPool` |
| SQL Server | ein Pool von λORM (tedious hat keinen) | `max` (10), `idleTimeoutMillis` (30 s) |
| Oracle | der Pool von oracledb, mit einer Warteschlange in Reihenfolge der Ankunft | `poolMax` (10), `queueTimeout` (60 s; `0` ohne Grenze) und die übrigen Optionen von `createPool` |
| MongoDB | ein `MongoClient` pro Quelle, von ihren Ausführungen geteilt | `maxPoolSize` und die übrigen Optionen in der `url` |
| SQLite (SQLjs) | im Prozess: kein Pool | — |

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

- **PostgreSQL**: Ein Client verbindet sich innerhalb von `connectionTimeoutMillis`, 10 s, wenn die Verbindung nichts
  angibt (der Standard von pg ist keine Grenze: Ein durch das Netzwerk blockierter Verbindungsaufbau ließ jede
  Ausführung dahinter für immer warten; seit `@lambdaorm/lib` 7.1.1). Jede Anweisung ist ein Prepared Statement
  (höchstens 200 pro Client); hat sich eine Tabelle geändert, nachdem ein Client eine Anweisung auf ihr vorbereitet hat,
  führt λORM sie erneut ohne Namen aus. Die Sitzung ist in UTC (`-c TimeZone=UTC` geht mit den `options` der
  Verbindung). Die Includes einer Abfrage laufen parallel auf freien Verbindungen des Pools.
- **Oracle**: Eine zurückgegebene Verbindung geht an die Anfrage, die zuerst gewartet hat, und `queueTimeout` gilt für
  diese Warteschlange. `orm.end()` schließt den Pool, sodass der Prozess beendet werden kann.
- **SQL Server**: Zwischen Ausführungen leben höchstens `max` Verbindungen; eine untätige schließt nach
  `idleTimeoutMillis`.

Mehrere Prozesse haben jeweils ihre eigenen Pools: Halten Sie die Summe ihrer Größen unter den Verbindungen, die die
Datenbank annimmt. Siehe [Performance](../Performance.md).

## Transaktionen {#transactions}

- Auf jeder SQL-Datenbank-Engine verwendet eine Transaktion eine Verbindung pro Quelle und führt Commit oder Rollback Quelle für Quelle aus (es gibt kein Two-Phase-Commit).
- SQLite hat echte Transaktionen (`BEGIN`, `COMMIT`, `ROLLBACK`). Alle seine Verbindungen teilen sich dieselbe Datenbank im Speicher, die beim Öffnen der ersten Verbindung aus der Datei gelesen und bei jedem Schreibvorgang außerhalb einer Transaktion, bei jedem Commit und beim Beenden des ORM (`orm.end()`) in sie geschrieben wird.
- MongoDB-Transaktionen erfordern ein Replica Set.
- Eine Http- oder Grpc-Quelle hat kein Rollback: Innerhalb einer Transaktion warten ihre Schreibvorgänge auf den Commit, den sie vor den Datenbanken ausführt (siehe [Eine REST-API als Quelle](HttpSource.md)).
