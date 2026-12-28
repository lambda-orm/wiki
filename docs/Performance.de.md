# Performance {#performance}

λORM und das Data Gateway sind in **Rust** geschrieben: ein Binary, auf allen Kernen, ohne Garbage Collector. Sie sollen
wenig über dem Treiber jeder Datenbank kosten: eine Abfrage wird einmal kompiliert, die Datenbank erledigt alle Arbeit,
die sie kann, Beziehungen werden mit einer Abfrage pro Ebene gelesen, nie mit einer pro Zeile, und ein großer
Lesevorgang läuft als Stream mit dem Speicher eines Batches. Diese Seite erklärt, was es schnell macht, zeigt, was
gemessen wurde und wie Sie es selbst messen, und wie man es abstimmt.

## Was es schnell macht {#what-makes-it-fast}

### Eine Abfrage wird einmal kompiliert {#compiled-once}

Eine Abfrage wird einmal geparst, gegen die Domäne geprüft und in die Anweisungen jeder Quelle übersetzt. Die
kompilierte Abfrage wird in einem Cache aufbewahrt, mit ihrem Text, ihrer Stage, ihrer View und der Version der
Funktionen als Schlüssel, sodass die nächste Ausführung nur ihre Werte bindet. Der Cache hält höchstens 1 000
kompilierte Abfragen: ein Client, der seine Werte als Literale schreibt, kann ihn nicht endlos wachsen lassen.

- Die Werte reisen immer als **Parameter**, nie in der Anweisung: `Customers.filter(p => p.id == id)` ist eine
  kompilierte Abfrage für jede `id` und jeden Aufrufer. Der [Kontext](schema/Context.md) dessen, der die Abfrage
  ausführt, ist ebenfalls ein Parameter, sodass ein Zeilenfilter pro Mandant die Kompilierungen nicht vervielfacht.
- Auf PostgreSQL wird jede Anweisung einmal pro Verbindung vorbereitet, danach werden nur ihre Werte gesendet: die
  Datenbank parst und plant sie nicht erneut. `preparedStatements: false` in der Verbindung schaltet das ab.

Schreiben Sie die Werte als Variablen (`p.id == id` mit `{ "id": 10 }`), nicht als Literale (`p.id == 10`), damit jede
Ausführung den Cache trifft.

### Die Datenbank erledigt die Arbeit {#the-database-does-the-work}

Filter, Joins, Gruppierungen, Aggregate, Sortierungen und Seiten gehen in das SQL jeder Engine oder in die
Aggregations-Pipeline von MongoDB: λORM holt keine Zeilen, um sie im Speicher zu filtern oder zu sortieren. Nur eine
Abfrage, die nach Feldern einer [anderen Quelle](queries/CrossSource.md) sortiert oder gruppiert, wird teilweise im
Speicher gelöst, und dann holt sie höchstens `infrastructure.crossSource.maxRows` Zeilen (standardmäßig 10 000).
[`plan`](queries/Metadata.md) zeigt die Anweisung jeder Quelle, ohne die Abfrage auszuführen.

### Eine Abfrage pro Beziehung, nie eine pro Zeile {#one-query-per-relation}

Ein [Include](queries/Include.md) liest die Schlüssel der Ebene darüber in einer Anweisung (ein `IN` oder `= ANY($1)`
auf PostgreSQL): eine Seite mit 10 000 Bestellungen mit ihrem Kunden und ihren Positionen sind drei Anweisungen, nicht
20 001 (das „N+1"-Problem). Viele Schlüssel werden in Blöcke geteilt (höchstens 999 auf Oracle, 7 000 auf den
anderen). Die Zeilen jeder Ebene werden über einen Index nach den Schlüsseln des Elternteils in linearer Zeit unter
ihre Eltern gehängt.

Jede Ebene entfernt die Felder, mit denen sie verbunden wurde, solange ihre Zeilen noch einen einzigen Besitzer haben:
ein Teil oder ein Lieferant, den Tausende Positionen teilen, wird nie kopiert, um ein Feld zu entfernen.

Ein Include auf eine einzelne Zeile (das Teil einer Position, der Kunde einer Bestellung) liest jeden Schlüssel einmal
pro Abfrage: die bereits gelesenen Kinder bleiben während dieses Lesevorgangs im Speicher, sodass ein Teil, das tausende
Positionen über Chunks, Batches eines Streams oder Ebenen hinweg teilen, einmal gelesen und dekodiert wird. Der Cache
lebt so lange wie der Lesevorgang und hält höchstens `includeCacheSize` Kinder (standardmäßig 200 000, `0` schaltet ihn
ab); ist er voll, speichert er nichts mehr und der Lesevorgang läuft wie ohne ihn weiter. Im TPC-H-Lab sank ein Seite
von 50 000 Kunden mit ihrer Nation und ihren Bestellungen, jede mit ihren Positionen und deren Teil, von 14,9 s auf 9,2
s, mit derselben Antwort Byte für Byte.

### Die Lesevorgänge einer Ebene parallel {#parallel-reads}

Außerhalb einer Transaktion laufen die Blöcke von IDs einer Ebene auf der Verbindung der Abfrage und auf bis zu zwei
weiteren, die der Pool in diesem Moment frei hat, ab 1 000 Elternzeilen (PostgreSQL). λORM wartet dafür nie auf eine
Verbindung und lässt immer eine frei, sodass ein voller Pool nicht blockiert. Auf PostgreSQL wird ein Lesevorgang von
2 000 Zeilen oder mehr in einem anderen Thread dekodiert, sodass die Lesevorgänge einer Ebene andere Kerne nutzen. In
einer Transaktion läuft alles auf ihrer Verbindung.

### Verbindungspools {#pools}

Eine Quelle hat einen Pool von Verbindungen: kein TCP-Handshake, Login oder Sitzungsstart pro Abfrage. Eine
Transaktion behält ihre Verbindung bis zum Commit oder Rollback.

| Engine | Pool | Standardgröße |
| --- | --- | --- |
| PostgreSQL | ein Pool pro Quelle; `connectionTimeoutMillis` (10 s) zum Verbinden | `max: 10` |
| MySQL, MariaDB | ein Pool pro Quelle | `connectionLimit: 10` |
| SQL Server | ein Pool pro Quelle | `max: 10` |
| Oracle | ein Pool von Sitzungen pro Quelle | 10 |
| MongoDB | ein Client pro Quelle, mit dem Pool des Treibers | der des Treibers |
| SQLite | eine Datei des Workspaces | — |

Siehe [Verbindungen und Pools](schema/Engines.md#connections-and-pools) für die Optionen jeder Engine.

### Massenschreibvorgänge {#bulk-writes}

[`bulkInsert`](queries/BulkInsert.md) kompiliert die Standardwerte, die Constraints und die Prüfungen der View einmal
und wertet sie für jede Zeile aus, und sendet die Zeilen in wenigen Anweisungen, immer als Parameter:

| Engine | Wie die Zeilen reisen |
| --- | --- |
| PostgreSQL | `COPY … FROM STDIN BINARY`, wenn keine generierte ID zurückkommen muss; sonst `INSERT … SELECT * FROM unnest($1::type[], …)`: ein Parameter pro Spalte, das Array ihrer Werte |
| SQL Server | `INSERT … SELECT … FROM OPENJSON(@rows)`: die Zeilen als ein JSON-Parameter; mit einer Identity bekommt jede Zeile ihre ID |
| MySQL, MariaDB, Oracle, SQLite | ein `VALUES` mit vielen Zeilen pro Block |
| MongoDB | `insertMany` |

Mit einer Punkt-, Vektor- oder Array-Spalte verwenden PostgreSQL und SQL Server `VALUES` wie die anderen Engines.

### Speicher begrenzt by Design {#memory-bounded-by-design}

- **`maxRows`.** Ein Lesevorgang ohne Seite fragt die Datenbank nach höchstens `maxRows + 1` Zeilen, und mehr als
  `maxRows` ist ein Fehler, ausgelöst bevor die Zeilen gebaut werden und nie ein stilles Abschneiden. Das Gateway nimmt
  das `maxRows` der Rolle des Aufrufers ([Sicherheit](data-gateway/Security.md#roles)), sodass kein Client
  versehentlich eine ganze Tabelle anfordern kann.
- **Streaming.** Ein Lesevorgang im Streaming (NDJSON über REST, `query.stream` über WebSocket, die Streams der
  Clients) liefert seine Zeilen in Batches (standardmäßig 1 000, `batchSize` bis 10 000). Auf PostgreSQL liest er mit
  einem Cursor der Datenbank: der Speicher ist der eines Batches, und der erste Batch kommt an, bevor der Rest gelesen
  ist; die Includes jedes Batches laufen auf der Verbindung des Cursors. Auf den anderen Engines wird der Lesevorgang
  vor dem ersten Batch vollständig geholt.
- **Von den Zeilen zur Antwort.** Das Gateway schreibt die Zeilen eines Lesevorgangs direkt aus den Werten von λORM in
  die Bytes des JSON, ohne Zwischenbaum; im Streaming serialisiert es jeden Batch in einem eigenen Task, während λORM
  den nächsten liest.
- **Der Allocator.** Das Gateway verwendet mimalloc, das ein großes Ergebnis schneller freigibt als der Allocator des
  Systems.

Siehe [Große Lesevorgänge](queries/Select.md#large-reads).

### Viele Anfragen gleichzeitig {#concurrency}

Jedes Schema läuft in einem Prozess, auf einer asynchronen Laufzeit über alle Kerne: ein großer Lesevorgang belegt
einen Thread, während die kleinen Abfragen anderer Aufrufer in anderen weiterlaufen. Ein Lesevorgang über den
Schlüssel ist ein Roundtrip zur Datenbank plus die Arbeit des Gateways.

## Messungen {#measurements}

Die Zahlen stammen aus Labs, die jeder ausführen kann. Sie wurden auf einer Maschine gemessen (ein Intel i7-14700HX,
28 Threads, die Datenbanken in Docker auf demselben Host): sie zeigen Größenordnungen, nicht was jede Datenbank in
Produktion leistet.

### TPC-H: verschachtelte Includes {#tpc-h}

λORM auf der TPC-H-Datenbank des [TPC-H-Labs](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch) mit
Scale Factor 1 (PostgreSQL, ein Pool von 10). Die beste von 7 Runden nach dem Aufwärmen:

| Abfrage | Zeilen | Zeit |
| --- | --- | --- |
| `Customers.include(p => [p.orders.include(q => q.lineItems.include(r => [r.part.include(s => s.partSupps), r.supplier])), p.nation]).page(1, 1000)` | 1 000 Kunden, 274 242 gelesen | 408–414 ms |
| `LineItems.include(r => r.part.include(s => s.partSupps)).page(1, 40000)` | 40 000 | 307–320 ms |
| `Orders.include(q => q.lineItems).page(1, 10000)` | 10 000 | 85–91 ms |
| `PartSupps.page(1, 150000)` | 150 000 | 116 ms |
| `LineItems.page(1, 40000)` | 40 000 | 74–75 ms |

Die erste Abfrage mit `.page(1, 10000)`, 10 000 Kunden mit ihren Bestellungen, Positionen, Teilen und Lieferanten (2,7
Millionen gelesene Zeilen, 690 MB NDJSON), dauert über das Data Gateway **5,3 s**, Ende zu Ende, im Streaming.

### Java: der Client, JPA und Hibernate {#jpa-and-hibernate}

Drei Wege, dasselbe PostgreSQL aus Java zu lesen, mit denselben Abfragen: λORM mit seinem gewöhnlichen
[Client](clients/java/index.md), λORM mit seinem [JPA-Provider](clients/java/Jpa.md), beide über HTTP durch das Data
Gateway, und Hibernate direkt auf der Datenbank. TPC-H mit Scale Factor 1, in Millisekunden, der Median nach dem Aufwärmen:
weniger ist besser.

| Abfrage | Was sie liest | Client | JPA-Provider | Hibernate | Client / Hibernate | JPA / Hibernate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Lesevorgänge** |  |  |  |  |  |  |
| `read.find` | 500 Bestellungen über ihren Schlüssel, je ein Aufruf | 115 | 126 | 10,9 | 10,6× | 11,6× |
| `read.rows.1k` | 1 000 Positionen mit ihren 16 Spalten | 8,6 | 15,7 | 3,3 | 2,6× | 4,8× |
| `read.rows.10k` | 10 000 Positionen mit ihren 16 Spalten | 79,2 | 131 | 31,7 | 2,5× | 4,1× |
| **Schwere Abfragen** |  |  |  |  |  |  |
| `read.rows.100k` | 100 000 Positionen mit ihren 16 Spalten | 718 | 1 592 | 498 | 1,4× | 3,2× |
| `read.columns.100k` | 100 000 Positionen mit 3 Spalten | 117 | 143 | 30,3 | 3,9× | 4,7× |
| `read.stream.1m` | 1 000 000 Positionen mit ihren 16 Spalten, in Batches | 3 671 | 12 886 | 3 271 | 1,1× | 3,9× |
| **Gruppierungen** |  |  |  |  |  |  |
| `group.pricing` | Q1 von TPC-H: die Summen fast aller Positionen, in 4 Gruppen | 1 291 | 1 322 | 1 288 | 1,0× | 1,0× |
| `group.join` | der Umsatz eines Jahres nach Nation des Lieferanten: 5 Tabellen, 5 Gruppen | 2 244 | 2 246 | 2 230 | 1,0× | 1,0× |
| `group.many` | die Summen der Kunden mit mindestens 10 Bestellungen: 77 000 Gruppen | 487 | 522 | 433 | 1,1× | 1,2× |
| **Joins** |  |  |  |  |  |  |
| `join.detail` | 20 000 Positionen mit Spalten aus 6 Tabellen, in flachen Zeilen | 138 | 140 | 77,5 | 1,8× | 1,8× |
| `join.filter` | die Positionen eines Monats, eines Segments und einer Marke: Filter auf anderen Tabellen | 76,8 | 76,9 | 63,3 | 1,2× | 1,2× |
| `join.top` | Q3 von TPC-H: die 10 noch nicht versandten Bestellungen mit dem höchsten Erlös | 200 | 211 | 201 | 1,0× | 1,0× |
| **Includes** |  |  |  |  |  |  |
| `include.one` | 10 000 Bestellungen mit ihrem Kunden | 76,3 | 129 | 37,2 | 2,1× | 3,5× |
| `include.many` | 10 000 Bestellungen mit ihren 40 000 Positionen | 386 | 622 | 218 | 1,8× | 2,8× |
| `include.lazy` | 500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY) | 20,7 | 49,9 | 18,9 | 1,1× | 2,6× |
| `include.lazy.batch` | dasselbe, und Hibernate mit `default_batch_fetch_size` = 50 | 19,6 | 51,1 | 8,7 | 2,3× | 5,9× |
| **Includes mit vielen Ebenen** |  |  |  |  |  |  |
| `deep.chain` | 10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen | 253 | 353 | 94,6 | 2,7× | 3,7× |
| `deep.tree.100` | 100 Kunden mit ihren Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000 Objekte | 72,7 | 118 | 40,4 | 1,8× | 2,9× |
| `deep.tree.1k` | 1 000 Kunden, derselbe Baum: 130 000 Objekte | 620 | 1 337 | 379 | 1,6× | 3,5× |
| `deep.five` | 20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen | 264 | 420 | 156 | 1,7× | 2,7× |

Viele Aufrufe gleichzeitig: eine Mischung aus 5 kleinen Abfragen aus mehreren Threads eines Programms. **Aufrufe pro
Sekunde: mehr ist besser.**

| Threads | Client | JPA-Provider | Hibernate | Client: p50 / p95 | JPA: p50 / p95 | Hibernate: p50 / p95 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 071 | 800 | 4 322 | 0,6 / 2,9 ms | 0,7 / 4,1 ms | 0,1 / 1,0 ms |
| 8 | 4 212 | 2 066 | 10 487 | 0,9 / 5,4 ms | 1,3 / 11,1 ms | 0,2 / 2,3 ms |
| 32 | 3 598 | 1 796 | 8 668 | 5,4 / 41,3 ms | 11,1 / 58,5 ms | 1,3 / 9,6 ms |
| 128 | 3 547 | 1 854 | 8 528 | 25,8 / 83,9 ms | 79,6 / 164,8 ms | 1,8 / 76,2 ms |

Was es zeigt:

- **Hibernate ist fast überall am schnellsten**: es hat kein Gateway dazwischen und bildet die Zeilen im Prozess ab. Mit
  λORM reisen sie außerdem als JSON zum Programm.
- **Wenn die Datenbank die Arbeit macht, brauchen alle drei gleich lang**: die Gruppierungen und `join.top`, das 1,0- bis
  1,2-Fache.
- **Der gewöhnliche Client** braucht das 1,4- bis 2,7-Fache von Hibernate bei den Includes und beim Lesen von 10 000 und
  100 000 vollständigen Zeilen (1,1 bei `include.lazy`) und das 1,1-Fache im Streaming.
- **Eine Anfrage kostet mehr als eine Anweisung**: 0,23 ms pro Lesen über den Schlüssel gegen 0,02 ms, das 11-Fache. Eine
  Abfrage, die die 500 Zeilen bringt, zahlt es nur einmal. WebSocket senkt es: in einer früheren Messung mit JPA (12.12.2026) halbierte es die Zeit von 500 `find`.
- **JPA braucht bis zum 2,6-Fachen der Zeit des Clients**, wenn es Entitäten liest, und höchstens das 1,2-Fache mit
  `SELECT NEW`, Joins und Gruppierungen. Es liest nicht im Streaming: die Antwort ist vor der ersten Zeile vollständig
  (3,2 GB Speicher für eine Million, gegen 344 MB des Clients).
- **Die Roundtrips**: bei den `LAZY`-Positionen von 500 Bestellungen sendet Hibernate standardmäßig 504 Anweisungen, JPA 12
  Anfragen und der Client eine. Hier, auf einer Maschine, wartet eine Anweisung kaum; mit einem Netzwerk bis zur Datenbank
  ist jede ein Roundtrip.
- **Nebenläufigkeit**: Hibernate beantwortet ab 8 Threads das 2,4- bis 2,5-Fache der Aufrufe des Clients. Die Grenze ist
  dort das Programm, das bei allen dreien seine 2 CPUs nutzt; das Gateway erreicht keine 2 seiner 4.

Die Bedingungen: Gateway 9.44.0, Java-Client 0.11.0, JPA-Provider 0.4.0 (`lambdaorm.gateway.lazyToOne=true`), Hibernate
7.4.18, Java 21, PostgreSQL 17. Das Programm hat 2 CPUs und 4 GB, das Gateway und die Datenbank je 4 CPUs und 4 GB, auf
eigenen Kernen, und in beiden Fällen 10 Verbindungen zur Datenbank. Jedes Ergebnis wird gegen DuckDB geprüft. Die Zeiten
schwanken zwischen Läufen: Unterschiede unter 20 % sagen nichts. Die Abfragen, der Speicher, die CPU und wie man es
ausführt, stehen im [Lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java).

## Selbst messen {#measure-it-yourself}

Das TPC-H-Lab liegt im [Repository des Data Gateways](https://github.com/lambda-orm/data-gateway) unter `lab/tpch` und
braucht Docker und Node.js (`pnpm install` im Wurzelverzeichnis des Repositorys):

```bash
cd lab/tpch
npm run up && npm run setup:tpch -- --sf 1    # PostgreSQL 17 on 127.0.0.1:55440 and TPC-H at scale factor 1
# the gateway, on the configuration of the lab (http on 19894)
docker run --rm --network host -v "$PWD/../..:/repo" \
  -e DATA_GATEWAY_CONFIG_PATH=/repo/lab/tpch/data-gateway.config.yaml -e TPCH_SF=1 \
  -e DATA_GATEWAY_HTTP_PORT=19894 -e DATA_GATEWAY_MCP_HTTP_PORT=19895 \
  -e DATA_GATEWAY_MANAGEMENT_PORT=19896 -e DATA_GATEWAY_WEBSOCKET_PORT=19897 \
  flaviorita/data-gateway:9.7.0
```

und, aus einem anderen Terminal, die Abfrage im Streaming:

```bash
time curl -s -X POST http://127.0.0.1:19894/tpch/execute -o /dev/null \
  -H 'Content-Type: application/json' -H 'Accept: application/x-ndjson' \
  -d '{"query": "Customers.include(p => [p.orders.include(q => q.lineItems.include(r => [r.part.include(s => s.partSupps), r.supplier])), p.nation]).page(1, 10000)"}'
```

`setup:tpch -- --sf 10` lädt Scale Factor 10 (15 Millionen Bestellungen, 60 Millionen Positionen; ~10 Minuten,
~25 GB).

Der Java-Vergleich ist in [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java): `./start --wait` in `test/comparison/java`.
Siehe [Labs](labs/index.md).

## Abstimmung {#tuning}

| Option | Wo | Standard | Was sie ändert |
| --- | --- | --- | --- |
| `max`, `connectionTimeoutMillis` | die `connection` einer PostgreSQL-Quelle | 10, 10 s | die Größe des Pools, wie lange ein Verbindungsaufbau dauern darf |
| `preparedStatements` | die `connection` einer PostgreSQL-Quelle | `true` | vorbereitete Anweisungen |
| `connectionLimit` | die `connection` einer MySQL- oder MariaDB-Quelle | 10 | die Größe des Pools |
| `max` | die `connection` einer SQL-Server-Quelle | 10 | die Größe des Pools |
| `maxRows` | die Rolle des Aufrufers oder die Optionen einer Abfrage | keine Grenze | die meisten Zeilen eines Lesevorgangs |
| `batchSize` | die Optionen eines Lesevorgangs im Streaming | 1 000 | die Zeilen jedes Batches (bis 10 000) |
| `chunkSize` | die Optionen einer Abfrage | hängt von der Engine ab | die Zeilen jeder Anweisung eines Bulk Inserts, die IDs jeder Anweisung eines Includes |
| `includeCacheSize` | die Optionen eines Lesevorgangs | 200 000 | die Kinder der Includes auf eine Zeile, die während eines Lesevorgangs im Speicher bleiben (`0`: aus) |
| `infrastructure.crossSource.maxRows` | das Schema | 10 000 | die meisten Zeilen, die eine Abfrage über Quellen hinweg in den Speicher holt |

Einige Ratschläge:

- **Geben Sie dem Pool die Größe, die die Datenbank verträgt.** Mehrere Replikate des Gateways haben jeweils ihre
  Pools: ihre Summe muss unter den Verbindungen der Datenbank bleiben.
- **Große Lesevorgänge paginieren, begrenzen oder streamen.** Eine Seite (`.page(1, 100)`) wird von der Datenbank
  gelesen und gesendet; `maxRows` schützt vor einem Lesevorgang, der zu viel holen würde; ein Stream hält für einen
  Export den Speicher eines Batches.
- **Variablen statt Literale verwenden.** Jeder unterschiedliche Text ist eine Kompilierung und ein Eintrag im Cache.
- **`bulkInsert` für Ladevorgänge verwenden**, nicht ein `insert` pro Zeile.
- **Indexieren, wonach Sie filtern.** λORM schreibt den Filter, wie er ist; die Indizes des Schemas (`indexes` jeder
  Entität) legt `push` an.
- **Den Plan ansehen.** `plan` zeigt die Anweisungen, bevor sie laufen. Der [Trace](queries/Select.md#the-trace-of-an-execution) einer Ausführung (`options.trace`) zeigt, wie lange jede gedauert hat, ihre Zeilen und das Warten auf eine Verbindung.
- **WebSocket für viele kleine Aufrufe bevorzugen.** Die Verbindung bleibt offen: im JPA-Lab kostet ein `find` nach
  dem anderen die Hälfte dessen, was es über HTTP kostet.

## Grenzen {#limits}

- **Eine Anfrage kostet mehr als eine Anweisung**: HTTP oder WebSocket, JSON, die Autorisierung. Lesen Sie viele
  Zeilen pro Anfrage (eine Seite, ein Include) statt einer nach der anderen.
- **Ein riesiges Ergebnis kostet Speicher**: lesen Sie es im Streaming oder seitenweise.
- **Streaming mit einem Cursor gibt es auf PostgreSQL**: auf den anderen Engines wird ein Lesevorgang im Streaming
  vor seinem ersten Batch vollständig geholt, also paginieren Sie ihn.
- **Eine REST- oder gRPC-Quelle** hat die Geschwindigkeit ihrer API.
