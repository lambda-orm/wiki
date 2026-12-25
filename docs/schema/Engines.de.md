# Datenbank-Engines {#engines}

Diese Seite listet die Unterschiede zwischen den von λORM unterstützten Datenbank-Engines auf. Lesen Sie sie, wenn Sie eine Datenbank-Engine auswählen, ein Modell von einer Datenbank-Engine auf eine andere übertragen oder dasselbe Modell auf mehreren Datenbank-Engines betreiben.

Eine Quelle eines Schemas kann jeden Dialekt von λORM haben: Die [Liste](#dialects), nach Art gruppiert, steht unten.
Die Details dieser Seite gelten für die Engines, die die Integrationstests von λORM prüfen: PostgreSQL 16, MySQL 8.4,
MariaDB 11.4, SQL Server 2022, Oracle 23 Free und MongoDB 7, sowie SQLite (Dialekt `SQLjs`, im Prozess des Gateways).
Dasselbe Modell liefert auf jeder Engine dieselben Ergebnisse, mit Ausnahme der unten aufgeführten Unterschiede.

Die Treiber sind im Gateway (dem Image `flaviorita/data-gateway`): Eine Anwendung installiert nur einen [Client](../clients/index.md). Die Oracle-Quellen brauchen den Instant Client von Oracle, den das Image hat. MongoDB Atlas bietet außerdem `$vectorSearch`.

Auch eine REST-API kann eine Quelle sein, mit dem Dialekt `Http`: siehe [Eine REST-API als Quelle](HttpSource.md).
Ebenso eine gRPC-API, mit dem Dialekt `Grpc`: siehe [Eine gRPC-API als Quelle](GrpcSource.md). Und ein MCP-Server,
mit dem Dialekt `Mcp`: siehe [Ein MCP-Server als Quelle](McpSource.md).

## Dialekte {#dialects}

Der Wert von `dialect` einer [Quelle](SchemaDefinition.md).

Der Stand jedes Dialekts, im veröffentlichten Gateway (`flaviorita/data-gateway`):

- **Implementiert**: Sein Treiber ist im Gateway, und seine Abfragen wurden gegen die Engine ausgeführt. Die
  Cloud-Versionen (Aurora, Cloud SQL, Oracle ADW) und TimechoDB verwenden den Treiber und das SQL der Engine, von der
  sie stammen (MySQL, PostgreSQL, Oracle, IoTDB); ausgeführt wurde diese.
- **In Entwicklung**: Der Dialekt ist definiert, aber das Gateway hat seinen Treiber noch nicht, oder er wurde nicht
  gegen die Engine ausgeführt. Planen Sie ihn nicht für die Produktion ein.

| Art | Implementiert | In Entwicklung |
| --- | --- | --- |
| Relationales SQL (Server) | MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, CrateDB | DB2, DB2zOS, DB2iSeries, Informix, Firebird, MaxDB, Virtuoso |
| Relationales SQL in der Cloud | AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW | — |
| Analytisch / Data Warehouse | Greenplum | Exasol, Vertica, Teradata, SapHana, Netezza, Databricks, Ocient, Kylin |
| Eingebettet | SQLite (alias SqlLite), SQLjs, LibSQL, H2 | HSQLDB, Derby, Access, Dbf |
| Verteilt spaltenorientiert (CQL) | — | Cassandra, ScyllaDB |
| Zeitreihen, mit SQL | TimescaleDB, GreptimeDB | DolphinDB |
| Zeitreihen, über HTTP | InfluxDB, TDengine, Machbase, IoTDB, TimechoDB | Timestream |
| Dokumente, mit dem MongoDB-Protokoll | MongoDB, FerretDB | CosmosDB (seine MongoDB-API) |
| Dokumente, über HTTP | CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB | — |
| Key-Value | Redis, Valkey, Etcd | — |
| Textsuche | Elasticsearch, OpenSearch, Solr | — |
| APIs | Http (REST), Grpc, Mcp (die Tools eines MCP-Servers) | — |

Implementiert heißt nicht, dass alle dasselbe können: Die Engines ohne Joins (Key-Value, Dokumente über HTTP, Textsuche)
filtern zum Beispiel nicht nach einem Feld einer Beziehung und schreiben nicht viele Zeilen mit einem Filter.

## Zusammenfassung {#summary}

| | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | SQLite (SQLjs) | MongoDB |
| --- | --- | --- | --- | --- | --- | --- |
| String ohne `length` | `TEXT` | `VARCHAR(80)` | `NVARCHAR(80)` | `VARCHAR2(80)` | `VARCHAR(80)` | — |
| `json` | `JSONB` | `JSON` | `NVARCHAR(MAX)` | `CLOB` | `JSON` (Text) | nativ |
| `text` | `TEXT` | `TEXT` | `NVARCHAR(MAX)` | `CLOB` | `TEXT` | String |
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
| Verbindungspool | ein Pool pro Quelle (10) | ein Pool pro Quelle (10) | ein Pool pro Quelle (10) | ein Pool von Sitzungen pro Quelle (10) | im Prozess | der des Treibers, pro Quelle |
| Bulk Insert | `unnest` | `VALUES` | `OPENJSON` | `VALUES` | `VALUES` | `insertMany` |
| Lesen im Streaming | `DECLARE CURSOR` | vollständig gelesen | vollständig gelesen | vollständig gelesen | vollständig gelesen | vollständig gelesen |

## Typen {#types}

- **String ohne Länge**: Nur auf PostgreSQL unbegrenzt (`TEXT`); auf den anderen Datenbank-Engines ist er `VARCHAR(80)` (`NVARCHAR(80)` auf SQL Server). Setzen Sie `length` für längere Werte oder `dbType` im Mapping der Eigenschaft.
- **json**: Objekte und Listen werden auf jeder Datenbank-Engine als solche geschrieben und gelesen; nur der Spaltentyp ändert sich (siehe Tabelle). Ein Pfad darin (`p.meta.address.city`) kann auf jeder Datenbank-Engine gelesen, gefiltert und geschrieben werden.
- **text**: `TEXT`, auf Oracle `CLOB`. In den Ausdrücken ist er ein String: Ein Text, der wie ein Datum aussieht, kommt so zurück, wie er geschrieben wurde.
- **point**: ein GeoJSON-Punkt auf jeder Datenbank-Engine, die ihn unterstützt. PostgreSQL benötigt PostGIS (`CREATE EXTENSION postgis`); Oracle benötigt Spatial (die `slim`-Images von Oracle Free enthalten es nicht), und push erstellt seinen räumlichen Index nicht. SQL Server und Oracle messen `distance` auf dem Ellipsoid, daher weichen ihre Meter geringfügig von denen der anderen Datenbank-Engines ab. SQLite speichert den Punkt als Text, hat aber keine der Funktionen (`distance`, `within`, `inside`).
- **vector**: PostgreSQL mit pgvector, MariaDB 11.7, SQL Server 2025 und Oracle 23ai. MySQL, SQLite und MongoDB ohne Atlas unterstützen ihn nicht; auf MongoDB Atlas ist eine Abfrage der nächsten Nachbarn `$vectorSearch` (siehe [Vektoren](../queries/JsonVectorsPoints.md#vectors)). `innerProduct` ist auf MariaDB nicht verfügbar.
- **dateTime**: PostgreSQL schreibt den Wert mit Millisekunden und Offset, sodass eine Spalte `timestamptz(3)` (`dbType`) den exakten Zeitpunkt behält. Auf den anderen Datenbank-Engines hängt die Genauigkeit vom Spaltentyp ab (`DATETIME` behält mindestens die Sekunden).
- **boolean** und **json** werden auf SQLite als `0`/`1` bzw. als Text gespeichert und kommen so zurück, wie das Modell sie definiert.
- **BIGINT, NUMERIC und MONEY auf PostgreSQL**: Ein `BIGINT` ist eine 64-Bit-Ganzzahl; `NUMERIC` und `MONEY` kommen
  als Zahlen, die bei vielen Dezimalstellen an Genauigkeit verlieren.
- **DATE auf PostgreSQL**: kommt als der Zeitpunkt seines Tages in UTC; ein `TIMESTAMP` ohne Zone ist ebenfalls UTC.
- **Leerer String**: `''`, `0` und `false` sind Werte, niemals NULL. Oracle ist die Ausnahme: Es kennt keinen leeren String und speichert `''` als NULL, sodass ein als `''` geschriebener Wert als `null` zurückkommt und ein Filter `p.email == ""` nichts findet.

Siehe [Eigenschaftstypen](SchemaDefinition-Domain.md#property-types) und [JSON, Vektoren und Punkte](../queries/JsonVectorsPoints.md).

## Schreibvorgänge {#writes}

- `update` und `delete` geben auf jeder Datenbank-Engine die Anzahl der betroffenen Zeilen zurück.
- [`upsert()`](../queries/Insert.md#upsert) verwendet `ON CONFLICT … DO UPDATE` auf PostgreSQL und SQLite, `ON DUPLICATE KEY UPDATE` auf MySQL und MariaDB sowie `MERGE` auf SQL Server und Oracle. Auf MongoDB schlägt es mit dem Fehler „not supported yet“ fehl.
- [`update().include()` einer Komposit-Beziehung](../queries/Update.md#update-an-aggregate-composite-relation) fügt die Kinder per Upsert ein, aktualisiert und löscht sie und wird daher in gleichem Umfang unterstützt. Auf MongoDB sind die Komposit-Kinder im Dokument des Elternobjekts eingebettet, daher ersetzt die Aktualisierung sie dort.
- Ein `autoIncrement`-Schlüssel ist `AUTO_INCREMENT` auf MySQL und MariaDB, `IDENTITY` auf SQL Server und die Rowid auf SQLite (ein `INTEGER`-Primärschlüssel).
- [`bulkInsert`](../queries/BulkInsert.md) sendet jeden Wert auf jeder Engine als Parameter. PostgreSQL sendet einen Parameter pro Spalte, das Array ihrer Werte (`INSERT … SELECT * FROM unnest($1::type[], …)`), und SQL Server die Zeilen als einen JSON-Parameter (`OPENJSON`), typisiert wie die Spalten in der Datenbank; mit einer Punkt-, Vektor- oder Array-Spalte verwenden beide `VALUES`, innerhalb der Parameter, die die Engine annimmt (65535 und 2000). Siehe [Performance](../Performance.md#bulk-writes).

## Maskierung {#masking}

Die Maskierungsfunktionen der [Views](Views.md#mask-functions) (`mask`, `maskLeft`, `maskRight`, `maskEmail`) werden in jede Datenbank-Engine übersetzt. `hash(x)` (SHA-256) gibt es auf PostgreSQL, MySQL, MariaDB, SQL Server und Oracle; `hash(x, key)` (HMAC) nur auf PostgreSQL, mit `pgcrypto`. Fehlt eine Funktion, schlägt die Abfrage beim Kompilieren fehl, statt im Speicher berechnet zu werden.

## Stage-Befehle {#stage-commands}

- `push` und `fetch` vergleichen Tabellen, Spalten, Schlüssel und Indizes auf jeder SQL-Datenbank-Engine; `fetch` vergleicht die Fremdschlüssel, den eindeutigen Schlüssel und die Indizes nach ihren Spalten.
- `dgw read` liefert den nativen Typ jeder Spalte in `dbType`, wie die Engine ihn nennt (auf PostgreSQL den Kurznamen: `varchar`, `int4`, `timestamptz`, `bpchar`), ihre Länge und, wenn der Typ sie hat, `precision` und `scale` (Oracles `NUMBER(19,4)` → 19 und 4; `timestamp` von PostgreSQL → 6, `datetime` von MySQL → 0, `datetime2(3)` von SQL Server → 3; eine Ganzzahl, ein Text, Oracles `DATE` und `datetime` von SQL Server haben keine).
- `dgw read` gibt jedem Mapping in `dbSchema` das Schema der Datenbank, die es gelesen hat: `current_schema()` auf PostgreSQL, die Datenbank auf MySQL, MariaDB und MongoDB, `SCHEMA_NAME()` auf SQL Server und das aktuelle Schema auf Oracle; SQLite hat keines.
- MySQL und MariaDB lesen die Primär- und eindeutigen Schlüssel jeder Tabelle in ihrer Reihenfolge und erstellen, lesen und entfernen Indizes; ein einzelner eindeutiger Index einer Entität ohne `uniqueKey` wird als ihr `uniqueKey` gelesen, weil dort ein eindeutiger Index eine Unique-Constraint ist. Oracle liest und entfernt seine normalen Indizes.
- Auf SQLite ist ein `INTEGER PRIMARY KEY` die rowid, die sich selbst nummeriert: `pull` funktioniert, ob das Modell sie als `autoIncrement` deklariert oder nicht.
- `push` ändert Typ, Länge oder Nullbarkeit einer Spalte mit der Syntax der jeweiligen Datenbank-Engine: `MODIFY` mit der vollständigen Definition auf MySQL und MariaDB (es behält `AUTO_INCREMENT`), `ALTER COLUMN` mit Typ und Nullbarkeit auf SQL Server, `ALTER COLUMN … SET DATA TYPE` / `SET NOT NULL` auf PostgreSQL und `MODIFY` auf Oracle.
- SQLite fügt einer bestehenden Tabelle keine Constraints hinzu und ändert keine Spalte: Der Unique Key ist ein eindeutiger Index, Fremdschlüssel werden nicht erstellt (SQLite prüft sie standardmäßig nicht), und eine Änderung des Typs oder der Nullbarkeit einer Spalte ist ein eindeutiger Fehler. Push liest seine Struktur aus `sqlite_master`.
- PostgreSQL liest den Typ von Spalten vom Typ `geography` und `vector`, sodass ein zweiter Push oder ein Fetch bei ihnen keinen Unterschied findet.
- Auf MongoDB erstellt `push` einer neuen Collection den eindeutigen Index ihres Primärschlüssels, `<collection>_PK`
  (nicht, wenn der Schlüssel auf `_id` gemappt ist, das seinen eigenen hat), sodass ein
  Lesevorgang über den Schlüssel die Collection nicht durchsucht. Eine früher gepushte Collection braucht ihn einmal:
  `db.<collection>.createIndex({ <key>: 1 }, { name: '<collection>_PK', unique: true })`.
- MongoDB ist schemalos: Ihre Felder sind diejenigen, die ihre Dokumente enthalten. `dgw read` liefert die Felder jeder Collection, und `fetch` meldet die, die das Modell nicht hat.

Siehe [Push](SchemaSynchronization-Push.md) und [Fetch](SchemaSynchronization-Fetch.md).

## Verbindungen und Pools {#connections-and-pools}

Jede Engine mit einem Server hält ihre Verbindungen in einem Pool pro Quelle: Eine Ausführung nimmt eine und gibt sie
zurück, wenn sie endet, und eine Transaktion behält ihre eigene bis zum Commit oder Rollback. Eine Verbindung, die
abgebrochen ist oder in einer Transaktion zurückgelassen wurde, wird geschlossen, statt in den Pool zurückzukehren. Die
Optionen stehen in der `connection` der Quelle:

| Engine | Pool | Optionen (Standard) |
| --- | --- | --- |
| PostgreSQL | ein Pool pro Quelle | `max` (10), `connectionTimeoutMillis` (10 s), `preparedStatements` (`true`), `options` (der Sitzung) |
| MySQL, MariaDB | ein Pool pro Quelle | `connectionLimit` (10) |
| SQL Server | ein Pool pro Quelle | `max` (10), `options.connectTimeout` (15 s), `options.encrypt`, `options.trustServerCertificate` |
| Oracle | ein Pool von Sitzungen pro Quelle | `poolMax` (10) |
| MongoDB | der Client des Treibers, einer pro Quelle | `maxPoolSize` und die übrigen Optionen in der `url`; `transactions` (`true`) |
| SQLite (SQLjs) | im Prozess: kein Pool | `file` |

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

- **PostgreSQL**: Ein Client verbindet sich innerhalb von `connectionTimeoutMillis`, 10 s, wenn die Verbindung es nicht
  angibt. Jede Anweisung ist ein Prepared Statement, das ihre Verbindung behält (`preparedStatements: false` schaltet
  es ab). Die Sitzung ist in UTC (`-c TimeZone=UTC` geht mit den `options` der Verbindung).
- **MySQL, MariaDB, Oracle**: Die Sitzung ist in UTC. Eine Oracle-Quelle wartet bis zu 60 s auf eine freie Sitzung
  ihres Pools.
- **SQL Server**: Ein Login, auf das der Server nicht antwortet, schlägt nach `options.connectTimeout` fehl.
- **MongoDB**: Ohne Replica Set schreibt `transactions: false` jede Anweisung für sich.

Mehrere Gateways (Replikate) haben jeweils ihre eigenen Pools: Halten Sie die Summe ihrer Größen unter den
Verbindungen, die die Datenbank annimmt. Siehe [Performance](../Performance.md).

## Transaktionen {#transactions}

- Auf jeder SQL-Datenbank-Engine verwendet eine Transaktion eine Verbindung pro Quelle und führt Commit oder Rollback Quelle für Quelle aus (es gibt kein Two-Phase-Commit).
- SQLite hat echte Transaktionen (`BEGIN`, `COMMIT`, `ROLLBACK`). Alle seine Verbindungen teilen sich dieselbe Datenbank: die Datei von `file` in der `connection` (jeder Schreibvorgang außerhalb einer Transaktion und jeder Commit werden in sie geschrieben) oder ohne sie eine im Speicher.
- MongoDB-Transaktionen erfordern ein Replica Set.
- Eine Http-, Grpc- oder Mcp-Quelle hat kein Rollback: Innerhalb einer Transaktion warten ihre Schreibvorgänge auf
  den Commit, den sie vor den Datenbanken ausführt (siehe [Eine REST-API als Quelle](HttpSource.md)).
