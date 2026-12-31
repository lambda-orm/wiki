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

### Die Clients und die ORMs jeder Sprache {#clients-and-orms}

Dieselben Abfragen auf demselben PostgreSQL, mit dem Client von λORM in jeder Sprache, durch das Data Gateway, und mit
den ORMs, die ein Programm stattdessen nutzen würde, direkt auf der Datenbank. Die Seite jeder Sprache hat ihre
Ergebnisse Abfrage für Abfrage und zeigt, wie jede geschrieben wird.

| Variante | Was es ist | Der Weg einer Abfrage |
| --- | --- | --- |
| λORM | der Client von λORM für die Sprache: er sendet die Abfrage, einen Text, und liest die Antwort in die Objekte des Programms | Programm → HTTP → Data Gateway → PostgreSQL |
| JPA von λORM (Java) | der JPA-Provider von λORM: Entitäten und JPQL, wie mit Hibernate, über das Gateway | Programm → HTTP → Data Gateway → PostgreSQL |
| λORM als Bibliothek (Rust) | die Engine von λORM in einem Rust-Programm, wie ein weiteres ORM: dieselben Abfragen, ohne das Gateway | Programm → PostgreSQL |
| ORM | das ORM, das ein Programm dieser Sprache stattdessen nutzen würde | Programm → PostgreSQL |

Die Daten sind die von [TPC-H](https://www.tpc.org/tpch/), dem Modell eines Großhändlers: die Kunden geben
Bestellungen auf, jede Bestellung hat rund 4 Positionen, und jede Position gehört zu einem Teil und einem Lieferanten.
Die Kunden und die Lieferanten gehören zu einer Nation, und die Nation zu einer Region.

| Art der Abfrage | Was es ist | Was es zeigt |
| --- | --- | --- |
| Lesevorgänge | ein Aufruf pro Zeile, oder wenige Zeilen | was jeder Aufruf kostet: hier wiegt der Weg durch das Gateway am meisten |
| Schwere Abfragen | 100 000 Zeilen, und 1 000 000 in Batches | wie schnell die Zeilen dekodiert und zu Objekten werden |
| Gruppierungen | Summen: die Datenbank macht die Arbeit | dass die Anweisung so gut ist wie die des ORM |
| Joins | flache Zeilen mit Spalten mehrerer Tabellen | Berichte und Listen: Spalten der verbundenen Entitäten, ohne ihre Objekte |
| Includes | Entitäten mit einer Beziehung | wie die Kinder gelesen werden: in einer Abfrage, in wenigen, oder in einer pro Elternobjekt |
| Includes mit vielen Ebenen | Entitäten mit Beziehungen über 4 und 5 Ebenen | ein ganzes Dokument, wie es ein Bildschirm oder eine API braucht |

Gemessen am 31.12.2026 mit den veröffentlichten Versionen des Gateways, 9.52.1, und der Clients: die jedes Clients
stehen [auf seiner Seite](clients/index.md).

Das Wievielfache der Zeit des ORM λORM braucht: **weniger als 1 heißt, dass λORM schneller ist**. In der letzten
Spalte, das Wievielfache seiner Aufrufe pro Sekunde: dort ist **mehr besser**.

| Sprache | Was | Lesevorgänge | Schwere Abfragen | Gruppierungen | Joins | Includes | Includes mit vielen Ebenen | Aufrufe pro Sekunde, 32 gleichzeitig |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Java](clients/java/Comparison.md) | λORM / Hibernate | 1,0× | 0,4× | 1,0× | 1,0× | 0,4× | 0,6× | 1,3× |
| [Java](clients/java/Comparison.md) | JPA von λORM / Hibernate | 1,2× | 0,6× | 1,0× | 1,1× | 0,7× | 0,8× | 1,3× |
| [Node.js](clients/node/Comparison.md) | λORM / Prisma | 0,8× | 0,4× | 1,0× | 0,9× | 0,3× | 0,6× | 4,5× |
| [Node.js](clients/node/Comparison.md) | λORM / TypeORM | 0,8× | 0,4× | 1,0× | 1,1× | 0,4× | 0,5× | 4,8× |
| [Python](clients/python/Comparison.md) | λORM / SQLAlchemy | 0,9× | 0,8× | 1,0× | 1,1× | 0,5× | 0,7× | 3,2× |
| [C#](clients/csharp/Comparison.md) | λORM / EF Core | 1,6× | 1,2× | 1,0× | 1,1× | 0,4× | 0,4× | 3,5× |
| [Go](clients/go/Comparison.md) | λORM / GORM | 1,1× | 0,5× | 1,0× | 1,0× | 0,5× | 0,6× | 2,0× |
| [Rust](clients/rust/Comparison.md) | λORM / Diesel | 2,2× | 1,0× | 1,0× | 1,1× | 1,1× | 0,9× | 2,3× |
| [Rust](clients/rust/Comparison.md) | λORM / SeaORM | 1,5× | 0,8× | 1,0× | 1,1× | 0,6× | 0,9× | 1,4× |
| [Rust, ohne Gateway](clients/rust/Comparison.md#library) | λORM `execute` / Diesel | 1,2× | 1,2× | 1,0× | 1,0× | 0,9× | 1,0× | 1,5× |
| [Rust, ohne Gateway](clients/rust/Comparison.md#library) | λORM `execute_as` / Diesel | 0,9× | 0,7× | — | — | 0,6× | 0,5× | — |

Die letzten beiden Zeilen sind λORM **direkt als ORM von Rust**, ohne das Gateway: `execute`, das einen Wert pro Zeile
liefert, und `execute_as`, neu, das direkt in die Structs liest. `execute_as` wurde in 14 der 20 Abfragen gemessen,
ohne die Gruppierungen, die Joins und die Nebenläufigkeit.

- **Die Includes sind die Stärke von λORM**: eine einzige Anfrage bringt den ganzen Baum. Es ist in allen Sprachen
  schneller als das ORM, außer in Rust: dort liegt es fast gleichauf mit Diesel, und mit SeaORM bei denen mit vielen
  Ebenen.
- **Eine Zeile pro Aufruf zu lesen ist seine Schwachstelle** (`read.find`): es braucht das 2,6- bis 3,6-Fache von
  Hibernate, GORM, Diesel und SeaORM, und das 1,2- und 1,3-Fache von Prisma und TypeORM. Mit EF Core liegt es fast
  gleichauf, und gegen SQLAlchemy gewinnt es. Es ist der Preis von HTTP und des Gateways. Eine Abfrage, die alle
  Zeilen bringt, zahlt ihn nur einmal.
- **Wenn die Datenbank die Arbeit macht, brauchen alle etwa gleich lang**: die Gruppierungen und die meisten Joins.
- **Mit 32 Aufrufen gleichzeitig beantwortet λORM mehr** als alle ORMs.
- **Durch das Gateway ist in Rust Diesel bei den kleinen Lesevorgängen schneller**, sonst liegen sie fast gleichauf.
  [Ohne das Gateway](clients/rust/Comparison.md#library) ist λORM als Bibliothek, mit `execute_as`, fast überall
  gleichauf oder schneller.

### Was die Verbesserungen brachten {#improvements}

Gemessen am Morgen des 29.12.2026, in anderen Läufen als die Ergebnisse oben. Das Wievielfache der Zeit eines früheren
Laufs desselben Tages, ohne die letzten Verbesserungen des Gateways und der Clients, jeder braucht: **weniger als 1
heißt, dass er jetzt schneller ist**. In der letzten Spalte, das Wievielfache der Aufrufe pro Sekunde: dort ist **mehr
besser**. Die ORMs haben sich nicht geändert: was sie gewinnen, kommt von der Maschine, die vorher stärker belegt war.
**Nur was λORM über sein ORM hinaus gewinnt, kommt von den Verbesserungen.**

| Sprache | Was | Lesevorgänge | Schwere Abfragen | Includes | Includes mit vielen Ebenen | Aufrufe pro Sekunde, 32 gleichzeitig |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Java](clients/java/Comparison.md) | λORM | 0,7× | 0,7× | 1,0× | 1,0× | 1,0× |
| [Java](clients/java/Comparison.md) | Hibernate | 0,9× | 0,9× | 0,9× | 1,0× | 1,0× |
| [Python](clients/python/Comparison.md) | λORM | 0,5× | 0,7× | 0,7× | 0,7× | 1,6× |
| [Python](clients/python/Comparison.md) | SQLAlchemy | 0,6× | 0,8× | 0,7× | 0,6× | 1,1× |
| [C#](clients/csharp/Comparison.md) | λORM | 0,5× | 0,3× | 0,4× | 0,4× | 1,6× |
| [C#](clients/csharp/Comparison.md) | EF Core | 0,9× | 0,8× | 0,7× | 0,8× | 1,2× |
| [Go](clients/go/Comparison.md) | λORM | 0,5× | 0,2× | 0,4× | 0,4× | 2,2× |
| [Go](clients/go/Comparison.md) | GORM | 1,0× | 1,0× | 1,0× | 1,0× | 1,0× |
| [Rust](clients/rust/Comparison.md) | λORM | 0,6× | 0,4× | 0,6× | 0,7× | 1,2× |
| [Rust](clients/rust/Comparison.md) | Diesel | 0,9× | 1,0× | 1,0× | 1,0× | 1,0× |

- **Go und C# gewinnen am meisten**, dann Rust: die großen Lesevorgänge brauchen das 0,2- bis 0,4-Fache von vorher,
  und die ORMs fast dasselbe.
- **In Python gewinnt das Lesen vieler Zeilen nichts Klares**: SQLAlchemy wurde ebenso schneller. Besser wird
  `read.find`, von 263 ms auf 75,7 (SQLAlchemy von 183 auf 145), und die Aufrufe pro Sekunde.
- **Java hatte seine Verbesserungen schon im früheren Lauf**. Von den veröffentlichten Versionen bis jetzt, siehe
  [seine Seite](clients/java/Comparison.md#before-and-now).
- **Der Speicher** zum Lesen von 100 000 Zeilen sinkt von 1 060 MB auf 144 in C#, von 626 auf 144 in Rust, und von 182
  auf 130 in Go.
- **Node.js** ist nicht in der Tabelle: in diesen Läufen hatte sein Client noch keine Änderungen.

### Die Clients nebeneinander {#clients-side-by-side}

λORM mit dem Client jeder Sprache, in Millisekunden: **weniger ist besser**. Die Datenbank und das Gateway machen für
alle dieselbe Arbeit: der Unterschied liegt im Client und in seiner Sprache.

| Abfrage | Was sie liest | [Java](clients/java/Comparison.md) | [Node.js](clients/node/Comparison.md) | [Python](clients/python/Comparison.md) | [C#](clients/csharp/Comparison.md) | [Go](clients/go/Comparison.md) | [Rust](clients/rust/Comparison.md) | [Rust, ohne Gateway](clients/rust/Comparison.md#library) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 Bestellungen über ihren Schlüssel, je ein Aufruf | 39,2 | 48,4 | 67,8 | 40,1 | 47,5 | 35,4 | 11,2 |
| `read.rows.1k` | 1 000 Positionen mit ihren 16 Spalten | 3,4 | 3,1 | 8,5 | 3,4 | 3,8 | 3,6 | 2,1 |
| `read.rows.10k` | 10 000 Positionen mit ihren 16 Spalten | 12,6 | 16,1 | 55,3 | 11,3 | 12,8 | 17,6 | 15,1 |
| `read.rows.100k` | 100 000 Positionen mit ihren 16 Spalten | 98,3 | 168 | 582 | 107 | 108 | 175 | 143 |
| `read.columns.100k` | 100 000 Positionen mit 3 Spalten | 28,7 | 33,8 | 114 | 40,0 | 38,7 | 30,1 | 49,6 |
| `read.stream.1m` | 1 000 000 Positionen mit ihren 16 Spalten, in Batches | 1 246 | 1 601 | 5 637 | 1 259 | 1 286 | 1 291 | 1 458 |
| `group.pricing` | Q1 von TPC-H: 10 Summen über 5 900 000 Positionen, in 4 Gruppen | 1 267 | 1 309 | 1 260 | 1 263 | 1 262 | 1 264 | 1 245 |
| `group.join` | der Umsatz eines Jahres nach Nation des Lieferanten: 5 Tabellen, 5 Gruppen | 2 271 | 2 301 | 2 218 | 2 251 | 2 236 | 2 229 | 2 264 |
| `group.many` | die Summen der Kunden mit mindestens 10 Bestellungen: rund 77 000 Gruppen | 421 | 443 | 499 | 431 | 432 | 424 | 430 |
| `join.detail` | 20 000 Positionen mit Spalten aus 6 Tabellen, in flachen Zeilen | 78,9 | 93,3 | 123 | 83,8 | 80,0 | 85,7 | 79,9 |
| `join.filter` | die Positionen eines Monats, eines Segments und einer Marke: Filter auf anderen Tabellen | 73,0 | 74,5 | 75,4 | 74,4 | 76,3 | 73,0 | 64,1 |
| `join.top` | Q3 von TPC-H: die 10 noch nicht versandten Bestellungen mit dem höchsten Erlös | 203 | 204 | 202 | 207 | 203 | 207 | 200 |
| `include.one` | 10 000 Bestellungen mit ihrem Kunden | 26,2 | 30,3 | 79,0 | 31,1 | 28,2 | 32,2 | 25,7 |
| `include.many` | 10 000 Bestellungen mit ihren 40 000 Positionen | 60,4 | 86,5 | 315 | 73,8 | 63,7 | 97,9 | 95,0 |
| `include.lazy` | 500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY) | 5,6 | 6,9 | 17,1 | 5,7 | 6,4 | 7,1 | 5,5 |
| `include.lazy.batch` | dasselbe, mit den Positionen aller Bestellungen auf einmal angefragt | 7,2 | 7,9 | 16,8 | 6,2 | 7,6 | 6,8 | 5,9 |
| `deep.chain` | 10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen zu eins | 84,5 | 87,5 | 337 | 93,8 | 75,7 | 84,9 | 86,2 |
| `deep.tree.100` | 100 Kunden mit Nation, Region, Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000 Objekte | 30,5 | 36,0 | 72,9 | 33,0 | 30,7 | 34,4 | 33,8 |
| `deep.tree.1k` | 1 000 Kunden, derselbe Baum: 130 000 Objekte | 214 | 292 | 772 | 266 | 222 | 288 | 310 |
| `deep.five` | 20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen | 88,0 | 124 | 330 | 102 | 92,9 | 114 | 129 |

Aufrufe pro Sekunde einer Mischung aus 5 kleinen Abfragen, mit 32 gleichzeitig aus einem Programm: **mehr ist
besser**.

| Sprache | λORM | ORM |
| --- | ---: | --- |
| [Java](clients/java/Comparison.md) | 11 531 | Hibernate 8 867 |
| [Node.js](clients/node/Comparison.md) | 11 810 | Prisma 2 645 · TypeORM 2 484 |
| [Python](clients/python/Comparison.md) | 2 717 | SQLAlchemy 855 |
| [C#](clients/csharp/Comparison.md) | 11 571 | EF Core 3 351 |
| [Go](clients/go/Comparison.md) | 11 409 | GORM 5 709 |
| [Rust](clients/rust/Comparison.md) | 11 788 | Diesel 5 086 · SeaORM 8 414 |
| [Rust, ohne Gateway](clients/rust/Comparison.md#library) | 7 814 | Diesel 5 155 |

Die Bedingungen, für alle dieselben, stehen auf der Seite jeder Sprache, etwa
[Java](clients/java/Comparison.md#conditions). Jedes Ergebnis wird gegen DuckDB geprüft. Es ist ein Lauf auf einer
Maschine: Unterschiede unter 20 % sagen nichts.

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

Der Vergleich jeder Sprache liegt in
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison): `./start --wait` im
Ordner der Sprache, etwa `test/comparison/java`.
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
