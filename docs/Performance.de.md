# Performance {#performance}

λORM soll wenig mehr kosten als der Treiber jeder Datenbank: Eine Abfrage wird einmal kompiliert, die Datenbank
erledigt alle Arbeit, die sie kann, Beziehungen werden mit einer Abfrage pro Ebene gelesen, nie mit einer pro Zeile,
und das Ergebnis wird in einem Durchgang aufgebaut. Diese Seite erklärt, was λORM schnell macht, zeigt, was gemessen
wurde, und listet die Optionen auf, die daran etwas ändern.

Die Zahlen stammen aus zwei Labs, die jeder ausführen kann (siehe [Selbst messen](#measure-it-yourself)), und sind die
von `@lambdaorm/lib` 7.1. Es sind Mediane aus drei Läufen auf einer Maschine (Node 24, die Datenbanken in Docker auf
demselben Host): Sie vergleichen λORM mit sich selbst, vor und nach einer Änderung, und die Engines unter demselben
λORM. Sie sind kein Versprechen dessen, was jede Engine in der Produktion liefert.

## Auf einen Blick {#at-a-glance}

| Was | Gemessen |
| --- | --- |
| Ein Lesevorgang über seinen Schlüssel (PostgreSQL, einer nach dem anderen) | **0,2 ms** p50, ~2.600 Abfragen pro Sekunde |
| Dasselbe, 50 gleichzeitig | ~8.100 Abfragen pro Sekunde, p99 9 ms, **keine neue Verbindung** |
| Eine Seite mit 10.000 Mitarbeitern und vier Includes (~120.000 Zeilen, 15 MB JSON) | **0,55 s** |
| Eine Seite mit 50.000 Mitarbeitern und vier Includes (~600.000 Zeilen, 77 MB) | 2,7 s, 704 MB Heap |
| Bulk Insert von 100.000 Zeilen (PostgreSQL) | **0,78 s** |
| Bulk Insert von 10.000 Zeilen (SQL Server) | **0,17 s** |
| Die ersten 1.000 Zeilen eines Lesevorgangs von 10.000 mit `executeStream` | **7–14 ms**, der Speicher eines Batches |
| Ein Lesevorgang von mehr als `maxRows` Zeilen | ein Fehler in 2–12 ms, bevor die Zeilen aufgebaut werden |

## Was λORM schnell macht {#what-makes-it-fast}

### Eine Abfrage wird einmal kompiliert {#a-query-is-compiled-once}

Eine Abfrage (ein Lambda oder ihr Text) wird einmal geparst, gegen die Domäne geprüft und in die Anweisungen jeder
Quelle übersetzt. Die kompilierte Abfrage wird in einem Cache gehalten, dessen Schlüssel ihr Text, ihre Stage, ihre View
und die Version der Funktionen sind, sodass die nächste Ausführung nur ihre Werte bindet: Ein Treffer kostet etwa
**1 µs**.

- Die Werte werden immer als **Parameter** übertragen, nie in der Anweisung: `Customers.filter(p => p.id == id)` ist
  eine kompilierte Anweisung für jede `id` und jeden Aufrufer. Der [Kontext](schema/Context.md) dessen, der die Abfrage
  ausführt, ist ebenfalls ein Parameter, sodass ein Zeilenfilter nach Mandant die Kompilierungen nicht vervielfacht.
- Die Caches halten jeweils höchstens 10.000 Einträge und verwerfen den am längsten nicht verwendeten: Ein Client, der
  seine Werte als Literale schreibt, kann sie nicht endlos wachsen lassen.
- Die kompilierte Abfrage ist eingefroren und geteilt, nicht in jeder Ausführung kopiert.

Schreiben Sie die Werte als Variablen (`p.id == id` mit `{ id: 10 }`), nicht als Literale (`p.id == 10`), damit jede
Ausführung den Cache trifft.

### Die Datenbank erledigt die Arbeit {#the-database-does-the-work}

Filter, Joins, Gruppierung, Aggregate, Sortierung und Seiten gehen in das SQL jeder Engine oder in die
Aggregation-Pipeline von MongoDB: λORM holt keine Zeilen, um sie im Speicher zu filtern oder zu sortieren. Nur eine
Abfrage, die nach Feldern einer [anderen Quelle](queries/CrossSource.md) sortiert oder gruppiert, wird teilweise im
Speicher gelöst; dann holt sie höchstens `maxRows` Zeilen und verlagert Sortierung und Seite in die Datenbank, wann
immer es geht. [`orm.plan`](queries/Metadata.md) zeigt die Anweisung jeder Quelle und was im Speicher läuft, ohne die
Abfrage auszuführen.

### Eine Abfrage pro Beziehung, nie eine pro Zeile {#one-query-per-relation-never-one-per-row}

Ein [Include](queries/Include.md) liest die Schlüssel der Ebene darüber mit einem `IN`: Eine Seite mit 10.000
Bestellungen samt ihrem Kunden und ihren Positionen sind drei Abfragen, nicht 20.001 (das „N+1“-Problem vieler ORMs).
Viele Schlüssel werden in Blöcke aufgeteilt (höchstens 999 bei Oracle, 7.000 bei den anderen).

Die Zeilen jedes Includes werden in **linearer Zeit** unter ihre Eltern gehängt, mit einem Index der Kinder nach den
Schlüsseln ihres Elternobjekts (auch Schlüsseln aus mehreren Feldern): 10.000 Eltern mit 100.000 Kindern
zusammenzuführen dauert 18 ms.

### Includes parallel, eine Anweisung pro Verbindung zur selben Zeit {#includes-in-parallel-one-sentence-at-a-time-per-connection}

Außerhalb einer Transaktion laufen die Includes einer Abfrage gleichzeitig, jedes auf einer eigenen Verbindung, wenn
der Pool in diesem Moment eine freie hat, sodass die Latenz mehrerer Includes etwa der des langsamsten entspricht. λORM
wartet dafür nie auf eine Verbindung (kein Deadlock bei vollem Pool): Ist keine frei, läuft das Include nach dem ersten,
auf der Verbindung der Ausführung. Eine Verbindung erhält nie eine zweite Anweisung, während eine läuft. Das gilt für
PostgreSQL, den einzigen Treiber, der sagt, ob sein Pool eine freie Verbindung hat; auf den anderen Engines laufen die
Includes nacheinander.

### Verbindungspools {#pools-of-connections}

Eine Ausführung nimmt eine Verbindung aus dem Pool ihrer Quelle und gibt sie zurück, wenn sie endet: kein
TCP-Handshake, kein Login und kein Sitzungsstart pro Abfrage. Eine Transaktion behält ihre Verbindung bis zum Commit
oder Rollback; eine Verbindung, die abgebrochen ist oder in einer Transaktion zurückgelassen wurde, wird geschlossen,
statt in den Pool zurückzukehren.

| Engine | Pool | Standardgröße |
| --- | --- | --- |
| PostgreSQL | ein `pg.Pool` pro Quelle | `max: 10`; ein Client verbindet sich innerhalb von `connectionTimeoutMillis` (10 s) |
| MySQL, MariaDB | der Pool von mysql2 | der von mysql2 (`connectionLimit: 10`) |
| SQL Server | ein Pool von λORM über tedious (das keinen hat) | `max: 10`, eine untätige Verbindung schließt nach 30 s |
| Oracle | der Pool von oracledb, mit einer Warteschlange in Reihenfolge der Ankunft | `poolMax: 10`, `queueTimeout: 60 s` |
| MongoDB | ein `MongoClient` pro Quelle, geteilt | sein `maxPoolSize` |
| SQLite (SQLjs) | im Prozess: keine Verbindung | — |

Mit PostgreSQL brachte der Pool einen Lesevorgang über den Schlüssel von 8 ms auf 0,3 ms: Der größte Teil dieser 8 ms
war das Öffnen einer Verbindung. Mit SQL Server stieg er von 421 auf 1.780 Abfragen pro Sekunde. Die Warteschlange von
Oracle gibt eine Verbindung dem, der zuerst gewartet hat (oracledb ließ sie eine Anfrage nehmen, die gerade eintraf):
Bei 50 Abfragen gleichzeitig sank das p99 von 45 auf 9 ms. Siehe
[Verbindungen und Pools](schema/Engines.md#connections-and-pools) für die Optionen.

### Prepared Statements auf PostgreSQL {#prepared-statements-on-postgresql}

Jede Anweisung wird mit einem Namen gesendet, sodass jeder Client des Pools sie einmal vorbereitet und danach nur ihre
Werte sendet: Postgres parst und plant sie nicht erneut (etwa 20 µs weniger pro Anweisung). Höchstens 200 pro Client.
Ändert sich eine Tabelle, nachdem ein Client eine Anweisung auf ihr vorbereitet hat (eine Migration), führt λORM sie
erneut ohne Namen aus. `preparedStatements: false` in der Verbindung schaltet es ab, für eine Spalte, deren Werte so
ungleich verteilt sind, dass ein generischer Plan schlechter wäre.

### Werte schnell lesen {#reading-values-fast}

- Auf PostgreSQL werden ein `DATE` und ein `TIMESTAMP` über ihre Ziffern gelesen, statt einen ISO-Text zu parsen (etwa
  dreimal schneller), und die Parser der Typen gehören zu den Pools von λORM, nicht zum globalen `pg.types`: Eine andere
  Verwendung von `pg` im selben Prozess behält ihre eigenen.
- `exactNumbers: true` liefert ein `BIGINT`, ein `NUMERIC` und ein `MONEY` als ihren exakten Text, für alle, die mehr
  als die 53 Bit einer JavaScript-Zahl brauchen (siehe [Engines](schema/Engines.md#types)).
- `textDates: true` (seit `@lambdaorm/lib` 7.2.0) liefert ein `DATE` als seinen Text, `"1996-03-13"`, ohne es zu
  parsen: Ein Datum hat weder Uhrzeit noch Zone, und als JSON ist es etwa siebenmal günstiger als ein `Date` (eine
  Million Zeilen mit drei Datumswerten: 2,7 → 0,4 s).

### Ergebnisse für die JavaScript-Engine gebaut {#results-built-for-the-javascript-engine}

Das Ergebnis wird in einem Durchgang aufgebaut, indem jede Zeile ohne die Felder kopiert wird, mit denen λORM die
Includes verbindet, und ohne die Eigenschaften `null`, `""` und `[]`
([Null- und leere Werte](queries/Select.md#null-and-empty-values)). Es verwendet nie `delete`, das ein Objekt in V8 in
ein langsames Wörterbuch verwandelt: Die Seite mit 50.000 Mitarbeitern und vier Includes wurde 17 % schneller und
braucht 30 % weniger Speicher, und ihr `JSON.stringify` 13 % weniger Zeit. Das Weglassen der leeren Eigenschaften macht
außerdem das JSON kleiner.

### Massenschreibvorgänge {#bulk-writes}

[`bulkInsert`](queries/BulkInsert.md) kompiliert die Standardwerte, die Constraints und die Prüfungen der View einmal,
wertet sie auf jeder Zeile aus und sendet die Zeilen in wenigen Anweisungen, immer als Parameter:

| Engine | Wie die Zeilen übertragen werden |
| --- | --- |
| PostgreSQL | `INSERT … SELECT * FROM unnest($1::type[], …)`: ein Parameter pro Spalte, das Array ihrer Werte, ohne die Grenze von 65.535 Parametern |
| SQL Server | `INSERT … SELECT … FROM OPENJSON(@rows)`: die Zeilen als ein JSON-Parameter; mit einer Identity erhält jede Zeile ihre ID |
| MySQL, MariaDB, Oracle, SQLite | ein `VALUES` mit vielen Zeilen pro Block |
| MongoDB | `insertMany` |

100.000 Zeilen auf PostgreSQL gingen von 2,1 auf 0,78 s; 10.000 auf SQL Server von 4,3 auf 0,17 s. Ein `Date` wird mit
den Formaten jedes Dialekts geschrieben, ohne Datumsbibliothek. Mit einer Punkt-, Vektor- oder Array-Spalte verwenden
PostgreSQL und SQL Server `VALUES` wie die anderen Engines.

### Speicher begrenzt durch Design {#memory-bounded-by-design}

- **`maxRows`** (eine Option von `orm.execute`): Ein Lesevorgang ohne Seite fordert von der Datenbank höchstens
  `maxRows + 1` Zeilen an, und mehr als `maxRows` ist ein `TooManyRowsError`, ausgelöst, bevor die Zeilen aufgebaut
  werden, und nie ein stillschweigendes Abschneiden. Das [Data Gateway](data-gateway/Security.md#roles) übergibt das
  `maxRows` jeder Rolle, sodass kein Client versehentlich eine ganze Tabelle anfordern kann.
- **`orm.executeStream`** liefert die Zeilen eines Lesevorgangs in Batches, mit einem Cursor der Datenbank: Der
  Speicher ist der eines Batches, und der erste Batch kommt an, bevor das ganze Ergebnis gelesen ist. Ein Lesevorgang
  von 2,8 Millionen Gehältern über das Data Gateway lieferte sein erstes Byte nach 55 ms und hielt den Prozess bei
  ~850 MB, wo ein vollständiger Lesevorgang einen Spitzenwert von 2,4 GB erreichte.
  Seit `@lambdaorm/lib` 7.1.3 blockieren mehrere Streams mit Includes gleichzeitig den Pool nicht mehr: Auf PostgreSQL
  und MongoDB laufen die Includes jedes Batches auf der Verbindung des Cursors, und auf MySQL, MariaDB, SQL Server und
  Oracle nimmt ein Stream eine zweite Verbindung nur, wenn der Pool eine freie hat.

Siehe [Große Lesevorgänge](queries/Select.md#large-reads).

### Observability, die kostet, was Sie verlangen {#observability-that-costs-what-you-ask-for}

[Traces](schema/Observability.md) sind ein Span pro Ausdruck und pro Anweisung, und Trace-Regeln entscheiden, welche
aufgezeichnet werden (`write || durationMs > 500`). Ohne den Abschnitt `observability` des Schemas gibt es weder Traces
noch Metriken.

## Messungen {#measurements}

### PostgreSQL: λORM allein {#postgresql-orm-alone}

Das neondatabase-Lab: Postgres 17 mit der Datenbank `employees` von Neon (300.024 Mitarbeiter, 2,8 Millionen
Gehälter, 443.308 Titel). λORM aus seinem Quellcode, ohne das Data Gateway. Vorher: `@lambdaorm/lib` 7.0.1; nachher:
die Änderungen von 7.1.

| Abfrage | 7.0.1 | 7.1 |
| --- | --- | --- |
| `Employees.filter(p => p.id == id).include(p => p.titles)`, eine nach der anderen | 117 pro Sekunde, p50 8 ms | **2.593 pro Sekunde, p50 0,2 ms** |
| Dasselbe, 10 gleichzeitig | 839 pro Sekunde, p50 12 ms | **6.314 pro Sekunde, p50 1,2 ms** |
| Dasselbe, 50 gleichzeitig | 1.251 pro Sekunde, p99 58 ms | **8.136 pro Sekunde, p99 9,1 ms** |
| Neue Verbindungen zu Postgres für 50 Abfragen | 50 | **0** |
| Eine Seite mit 10.000 Mitarbeitern mit Gehältern, Abteilungen, geleiteten Abteilungen und Titeln | 719 ms | **546 ms** |
| Dasselbe, 50.000 Mitarbeiter | 3,1 s, Heap 1.041 MB | **2,7 s, Heap 704 MB** |
| Eine Seite mit 100 Mitarbeitern und vier Includes, p50 | 9,7 ms | **7,3 ms** |
| Bulk Insert von 100.000 Zeilen | 2,1 s | **0,78 s** |

Die Seite mit 10.000 Mitarbeitern und vier Includes dauerte in 7.0.0 **12 s**: Das Zusammenführen der Includes war
quadratisch. Mit dem linearen Zusammenführen von 7.0.1 dauerte sie 0,64 s.

### Sechs Engines {#six-engines}

Das Engines-Lab: dasselbe Modell (Kunden, Bestellungen und ihre Positionen) und dieselben Abfragen auf den sechs
Engines, in Docker auf einer Maschine, mit `@lambdaorm/lib` 7.1.

| Abfrage | PostgreSQL | MySQL | MariaDB | SQL Server | Oracle | MongoDB |
| --- | --- | --- | --- | --- | --- | --- |
| Ein Lesevorgang über seinen Schlüssel, einer nach dem anderen (pro Sekunde) | 3.449 | 3.782 | 4.414 | 1.800 | 3.177 | 1.050 |
| Dasselbe, 50 gleichzeitig (pro Sekunde) | 11.581 | 7.934 | 8.554 | 4.286 | 7.305 | 2.964 |
| Dasselbe, 50 gleichzeitig, p99 | 5,9 ms | 7,7 ms | 7 ms | 15,6 ms | 9 ms | 41,8 ms |
| Bulk Insert von 10.000 Kunden | 194 ms | 265 ms | 104 ms | 226 ms | 386 ms | 350 ms |
| Bulk Insert von 2.000 Bestellungen mit 10.000 Positionen | 218 ms | 152 ms | 88 ms | 267 ms | 143 ms | 204 ms |
| Eine Seite mit 10.000 Kunden | 31 ms | 29 ms | 26 ms | 55 ms | 117 ms | 104 ms |
| 2.000 Bestellungen mit ihren Positionen und ihrem Kunden | 43 ms | 38 ms | 39 ms | 102 ms | 114 ms | 83 ms |
| `updateAll` von 2.000 Zeilen | 14 ms | 14 ms | 8 ms | 11 ms | 8 ms | 17 ms |

Was die Änderungen von 7.1 auf jeder Engine brachten:

| Engine | Änderung | Vorher | Nachher |
| --- | --- | --- | --- |
| SQL Server | ein Verbindungspool | 421 Lesevorgänge über den Schlüssel pro Sekunde | 1.780 |
| SQL Server | Bulk Insert mit `OPENJSON` | 10.000 Zeilen in 4,3 s | 0,17 s |
| MongoDB | `push` erstellt den Index des Primärschlüssels | 248 Lesevorgänge über den Schlüssel pro Sekunde | 969 |
| Oracle | eine Warteschlange in Reihenfolge der Ankunft, `poolMax` 10 | p99 bei 50 gleichzeitig: 45 ms | 9 ms |
| PostgreSQL | ein Pool, Prepared Statements, schnellere Datumswerte, Ergebnisse ohne `delete`, `unnest` | siehe die Tabelle oben | |

### Über das Data Gateway {#through-the-data-gateway}

Dieselben PostgreSQL-Abfragen über das [Data Gateway](data-gateway/index.md) (HTTP, seine Authentifizierung und sein
Worker), mit demselben Gateway auf beiden Seiten, wobei sich nur λORM ändert:

| Abfrage | λORM 7.0.1 | λORM 7.1 |
| --- | --- | --- |
| Ein Lesevorgang über seinen Schlüssel, einer nach dem anderen | 106 pro Sekunde, p50 9,3 ms | **795 pro Sekunde, p50 1,1 ms** |
| Dasselbe, 50 gleichzeitig | 1.086 pro Sekunde, p99 77 ms | **4.376 pro Sekunde, p99 23 ms** |
| Eine Seite mit 10.000 Mitarbeitern und vier Includes (15 MB) | 616 ms | **485 ms** |
| Dasselbe, 50.000 Mitarbeiter (77 MB) | 3,0 s | **2,3 s** |

## Abstimmung {#tuning}

| Option | Wo | Standard | Was sie ändert |
| --- | --- | --- | --- |
| `max`, `idleTimeoutMillis`, `connectionTimeoutMillis` | die `connection` einer PostgreSQL-Quelle | 10, 10 s (pg), 10 s | die Größe des Pools, wann ein untätiger Client schließt, wie lange ein Verbindungsaufbau dauern darf |
| `preparedStatements` | die `connection` einer PostgreSQL-Quelle | `true` | Prepared Statements |
| `exactNumbers` | die `connection` einer PostgreSQL-Quelle | `false` | `BIGINT`, `NUMERIC` und `MONEY` als exakter Text |
| `textDates` | die `connection` einer PostgreSQL-Quelle | `false` | `DATE` als sein Text `YYYY-MM-DD` |
| `max`, `idleTimeoutMillis` | die `connection` einer SQL-Server-Quelle | 10, 30 s | die Größe des Pools, wann eine untätige Verbindung schließt |
| `poolMax`, `queueTimeout` | die `connection` einer Oracle-Quelle | 10, 60 s | die Größe des Pools, wie lange eine Anfrage auf eine Verbindung wartet |
| `connectionLimit` | die `connection` einer MySQL- oder MariaDB-Quelle | 10 (mysql2) | die Größe des Pools |
| `maxPoolSize` | die `connection` einer MongoDB-Quelle (in der URL) | die des Treibers | die Größe des Pools |
| `maxRows` | `orm.execute(query, data, { maxRows })` | keine Grenze | die meisten Zeilen eines Lesevorgangs |
| `batchSize` | `orm.executeStream(query, data, { batchSize })` | 1.000 | die Zeilen jedes Batches |
| `chunkSize` | `orm.execute(query, data, { chunkSize })` | hängt von der Engine ab | die Zeilen jeder Anweisung eines Bulk Insert |
| `infrastructure.crossSource.maxRows` | das Schema | 10.000 | die meisten Zeilen, die eine quellübergreifende Abfrage in den Speicher holt |
| Trace-Regeln | `infrastructure.observability` | jede Anweisung, wenn Traces aktiv sind | welche Spans aufgezeichnet werden |

Einige Ratschläge:

- **Geben Sie dem Pool die Größe, die die Datenbank verträgt.** Mehrere Prozesse (oder Worker des Data Gateway) haben
  jeweils ihren eigenen Pool: Ihre Summe muss unter den Verbindungen der Datenbank bleiben.
- **Paginieren, begrenzen oder streamen Sie große Lesevorgänge.** Eine Seite (`.page(1, 100)`) wird von der Datenbank
  gelesen und gesendet; `maxRows` schützt vor einem Lesevorgang, der zu viel holen würde; `executeStream` hält bei
  einem Export den Speicher eines Batches.
- **Verwenden Sie Variablen, keine Literale.** Jeder unterschiedliche Text ist eine Kompilierung und ein Eintrag im
  Cache.
- **Verwenden Sie `bulkInsert` für Ladevorgänge**, nicht ein `insert` pro Zeile.
- **Indizieren Sie, wonach Sie filtern.** λORM schreibt den Filter, wie er ist; die Indizes des Schemas (`indexes`
  jeder Entität) werden von `push` erstellt.
- **Sehen Sie sich den Plan an.** `orm.plan(query)` zeigt die Anweisungen, bevor sie laufen.

## Grenzen {#limits}

- **Ein Node-Prozess führt JavaScript in einem Thread aus.** Während er ein sehr großes Ergebnis aufbaut und
  serialisiert, beantwortet er keine anderen Abfragen: Eine Seite mit 50.000 Mitarbeitern und vier Includes hält den
  Prozess etwa eine Sekunde lang fest. Lesen Sie große Ergebnisse mit `executeStream` oder seitenweise und geben Sie
  schweren Lasten eigene Prozesse; das Data Gateway kann mehrere Worker pro Schema ausführen (`runtime.workers`), sodass
  eine schwere Abfrage den Rest nicht aufhält.
- **Ein riesiges Ergebnis zu serialisieren kostet mehr, als es zu lesen.** `JSON.stringify` der 77 MB der Seite mit
  50.000 Mitarbeitern dauert etwa 1,5 s ihrer 2,7 s.
- **SQLite läuft innerhalb des Prozesses** (sql.js): kein Netzwerk, aber seine Datei wird vollständig gelesen und
  geschrieben.
- **Eine REST- oder gRPC-Quelle** hat die Geschwindigkeit ihrer API, und `executeStream` liest sie vollständig und
  liefert sie in Batches.

## Selbst messen {#measure-it-yourself}

Beide Labs befinden sich im [Core-Repository](https://github.com/lambda-orm/core) unter `packages/lib/src/dev/labs` und
benötigen Docker:

```bash
cd packages/lib
# PostgreSQL with the employees database of Neon (the first time it downloads and restores it)
npm run lab:neondatabase:up
npm run lab:neondatabase:test
npm run lab:neondatabase:down

# the six engines
npm run lab:engines:up
npm run lab:engines:bench
npm run lab:engines:down
```

Jeder Lauf schreibt seine Zahlen in eine `results/<date>.json` seines Labs. Jede Version von `@lambdaorm/lib` wird dort
gemessen, bevor sie veröffentlicht wird. Siehe [Labs](labs/index.md).
