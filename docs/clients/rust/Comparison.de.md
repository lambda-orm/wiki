# Vergleich {#comparison}

Dieselben Abfragen auf demselben PostgreSQL aus **Rust**: λORM mit seinem [Client](index.md), über HTTP durch das Data
Gateway, und Diesel und SeaORM, direkt auf der Datenbank. Wie λORM in den anderen Sprachen abschneidet, steht unter
[Performance](../../Performance.md#clients-and-orms).

Gemessen am 29.12.2026 mit Versionen des Gateways und der Clients, die **noch nicht veröffentlicht** sind: mit den
veröffentlichten sind die Zeiten andere.

## Was verglichen wird {#compared}

| Variante | Was es ist | Der Weg einer Abfrage |
| --- | --- | --- |
| λORM | der Client von λORM für die Sprache: er sendet die Abfrage, einen Text, und liest die Antwort in die Objekte des Programms | Programm → HTTP → Data Gateway → PostgreSQL |
| Diesel | ein ORM, dessen Abfragen der Compiler prüft, synchron, auf `libpq` | Programm → PostgreSQL |
| SeaORM | ein asynchrones ORM, auf SQLx | Programm → PostgreSQL |
| [λORM als Bibliothek](#library) | die Engine von λORM in einem Rust-Programm, wie ein weiteres ORM: dieselben Abfragen, ohne das Gateway | Programm → PostgreSQL |

Die Daten sind die von [TPC-H](https://www.tpc.org/tpch/), dem Modell eines Großhändlers: die Kunden geben
Bestellungen auf, jede Bestellung hat rund 4 Positionen, und jede Position gehört zu einem Teil und einem Lieferanten.
Die Kunden und die Lieferanten gehören zu einer Nation, und die Nation zu einer Region.

## Ergebnisse {#results}

### Nach Art der Abfrage {#by-type}

Das Wievielfache der Zeit des ORM λORM braucht: **weniger als 1 heißt, dass λORM schneller ist**. Es ist das
geometrische Mittel der Abfragen jeder Art, in Klammern der kleinste und der größte Wert.

| Art der Abfrage | Was es ist | Was es zeigt | λORM / Diesel | λORM / SeaORM |
| --- | --- | --- | ---: | ---: |
| Lesevorgänge | ein Aufruf pro Zeile, oder wenige Zeilen | was jeder Aufruf kostet: hier wiegt der Weg durch das Gateway am meisten | **2,2×** (1,2× – 4,1×) | **1,7×** (0,9× – 3,0×) |
| Schwere Abfragen | 100 000 Zeilen, und 1 000 000 in Batches | wie schnell die Zeilen dekodiert und zu Objekten werden | **1,0×** (0,8× – 1,3×) | **0,8×** (0,7× – 1,0×) |
| Gruppierungen | Summen: die Datenbank macht die Arbeit | dass die Anweisung so gut ist wie die des ORM | **1,0×** (1,0× – 1,0×) | **1,0×** (0,9× – 1,0×) |
| Joins | flache Zeilen mit Spalten mehrerer Tabellen | Berichte und Listen: Spalten der verbundenen Entitäten, ohne ihre Objekte | **1,1×** (1,0× – 1,2×) | **1,1×** (1,0× – 1,1×) |
| Includes | Entitäten mit einer Beziehung | wie die Kinder gelesen werden: in einer Abfrage, in wenigen, oder in einer pro Elternobjekt | **1,4×** (0,5× – 2,9×) | **0,8×** (0,4× – 1,8×) |
| Includes mit vielen Ebenen | Entitäten mit Beziehungen über 4 und 5 Ebenen | ein ganzes Dokument, wie es ein Bildschirm oder eine API braucht | **1,4×** (0,8× – 3,1×) | **1,4×** (0,7× – 2,4×) |

- **Etwa gleich wie Diesel**, mit weniger als 20 % Unterschied: Schwere Abfragen, Gruppierungen und Joins.
- **λORM ist langsamer als Diesel**: Lesevorgänge (2,2×), Includes (1,4×) und Includes mit vielen Ebenen (1,4×).
- **λORM ist schneller als SeaORM**: Includes (0,8×).
- **Etwa gleich wie SeaORM**, mit weniger als 20 % Unterschied: Schwere Abfragen, Gruppierungen und Joins.
- **λORM ist langsamer als SeaORM**: Lesevorgänge (1,7×) und Includes mit vielen Ebenen (1,4×).

### Abfrage für Abfrage {#by-query}

In Millisekunden, der Median nach dem Aufwärmen: **weniger ist besser**.

| Abfrage | Was sie liest | λORM | Diesel | SeaORM | λORM / Diesel | λORM / SeaORM |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Lesevorgänge** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 Bestellungen über ihren Schlüssel, je ein Aufruf | 39,0 | 9,5 | 13,1 | 4,1× | 3,0× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 Positionen mit ihren 16 Spalten | 3,4 | 1,6 | 2,1 | 2,1× | 1,6× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 Positionen mit ihren 16 Spalten | 17,8 | 14,3 | 18,8 | 1,2× | 0,9× |
| **Schwere Abfragen** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 Positionen mit ihren 16 Spalten | 171 | 159 | 194 | 1,1× | 0,9× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 Positionen mit 3 Spalten | 31,0 | 39,9 | 47,3 | 0,8× | 0,7× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 Positionen mit ihren 16 Spalten, in Batches | 1 263 | 969 | 1 251 | 1,3× | 1,0× |
| **Gruppierungen** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 von TPC-H: 10 Summen über 5 900 000 Positionen, in 4 Gruppen | 1 271 | 1 268 | 1 392 | 1,0× | 0,9× |
| [`group.join`](#queries-group-join) | der Umsatz eines Jahres nach Nation des Lieferanten: 5 Tabellen, 5 Gruppen | 2 258 | 2 216 | 2 277 | 1,0× | 1,0× |
| [`group.many`](#queries-group-many) | die Summen der Kunden mit mindestens 10 Bestellungen: rund 77 000 Gruppen | 433 | 432 | 436 | 1,0× | 1,0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 Positionen mit Spalten aus 6 Tabellen, in flachen Zeilen | 88,1 | 73,3 | 80,2 | 1,2× | 1,1× |
| [`join.filter`](#queries-join-filter) | die Positionen eines Monats, eines Segments und einer Marke: Filter auf anderen Tabellen | 70,3 | 67,1 | 66,5 | 1,0× | 1,1× |
| [`join.top`](#queries-join-top) | Q3 von TPC-H: die 10 noch nicht versandten Bestellungen mit dem höchsten Erlös | 203 | 204 | 198 | 1,0× | 1,0× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 Bestellungen mit ihrem Kunden | 77,7 | 26,6 | 43,9 | 2,9× | 1,8× |
| [`include.many`](#queries-include-many) | 10 000 Bestellungen mit ihren 40 000 Positionen | 108 | 79,3 | 219 | 1,4× | 0,5× |
| [`include.lazy`](#queries-include-lazy) | 500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY) | 7,3 | 15,4 | 20,5 | 0,5× | 0,4× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | dasselbe, mit den Positionen aller Bestellungen auf einmal angefragt | 7,1 | 3,6 | 5,3 | 2,0× | 1,3× |
| **Includes mit vielen Ebenen** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen zu eins | 131 | 122 | 84,1 | 1,1× | 1,6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 Kunden mit Nation, Region, Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000 Objekte | 77,7 | 24,8 | 33,0 | 3,1× | 2,4× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 Kunden, derselbe Baum: 130 000 Objekte | 287 | 221 | 389 | 1,3× | 0,7× |
| [`deep.five`](#queries-deep-five) | 20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen | 161 | 190 | 118 | 0,8× | 1,4× |

### Viele Aufrufe gleichzeitig {#concurrency}

Aufrufe pro Sekunde einer [Mischung aus 5 kleinen Abfragen](#queries-mix): **mehr ist besser**.

| Aufrufe gleichzeitig | λORM | Diesel | SeaORM |
| ---: | ---: | ---: | ---: |
| 1 | 1 834 | 2 347 | 2 670 |
| 8 | 9 990 | 5 382 | 8 460 |
| 32 | 11 646 | 5 256 | 8 333 |
| 128 | 11 330 | 5 270 | 8 122 |

### Roundtrips, CPU und Speicher {#memory}

Einer Ausführung. Die Roundtrips sind die Anfragen an das Gateway, oder die Anweisungen, die das ORM an die Datenbank
sendet. Die CPU, in ms, summiert Programm, Gateway und Datenbank. MB ist der höchste Speicherverbrauch des Programms.
**Überall ist weniger besser.**

| Abfrage | λORM: Roundtrips | Diesel: Roundtrips | SeaORM: Roundtrips | λORM: CPU | Diesel: CPU | SeaORM: CPU | λORM: MB | Diesel: MB | SeaORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 47,9 | 10,6 | 20,7 | 19 | 19 | 18 |
| `read.rows.1k` | 1 | 1 | 1 | 3,6 | 1,9 | 2,5 | 19 | 19 | 20 |
| `read.rows.10k` | 1 | 1 | 1 | 33,0 | 17,5 | 22,6 | 31 | 29 | 36 |
| `read.rows.100k` | 1 | 1 | 1 | 379 | 188 | 229 | 144 | 122 | 104 |
| `read.columns.100k` | 1 | 1 | 1 | 79,0 | 49,4 | 69,4 | 28 | 29 | 57 |
| `read.stream.1m` | 1 | 1 | 1 | 3 725 | 1 876 | 2 042 | 22 | 18 | 18 |
| `group.pricing` | 1 | 1 | 1 | 3 849 | 3 876 | 4 048 | 18 | 19 | 18 |
| `group.join` | 1 | 1 | 1 | 2 359 | 2 298 | 2 317 | 19 | 19 | 19 |
| `group.many` | 1 | 1 | 1 | 1 060 | 1 015 | 1 057 | 27 | 27 | 34 |
| `join.detail` | 1 | 1 | 1 | 267 | 213 | 220 | 35 | 33 | 30 |
| `join.filter` | 1 | 1 | 1 | 217 | 186 | 188 | 19 | 19 | 19 |
| `join.top` | 1 | 1 | 1 | 556 | 564 | 556 | 19 | 19 | 19 |
| `include.one` | 1 | 1 | 1 | 58,6 | 59,3 | 51,5 | 44 | 34 | 31 |
| `include.many` | 1 | 2 | 2 | 195 | 127 | 511 | 62 | 62 | 65 |
| `include.lazy` | 1 | 504 | 504 | 9,3 | 17,3 | 27,7 | 21 | 20 | 21 |
| `include.lazy.batch` | 1 | 2 | 2 | 9,2 | 4,2 | 6,5 | 21 | 21 | 23 |
| `deep.chain` | 1 | 1 | 9 | 151 | 222 | 96,7 | 77 | 77 | 99 |
| `deep.tree.100` | 1 | 3 | 7 | 54,1 | 29,2 | 39,5 | 32 | 28 | 38 |
| `deep.tree.1k` | 1 | 3 | 7 | 519 | 326 | 699 | 146 | 105 | 224 |
| `deep.five` | 1 | 2 | 7 | 194 | 312 | 137 | 70 | 65 | 82 |

## Ohne Gateway: λORM als Bibliothek {#library}

Ein Rust-Programm kann λORM auch im eigenen Prozess nutzen, mit dem Crate
[lambdaorm](https://crates.io/crates/lambdaorm): direkt auf der Datenbank, wie Diesel, ohne das Gateway und seine
Benutzer, Rollen und Transporte. Dort liest `execute_as` die Zeilen und ihre Includes direkt in die Structs des
Programms:

```rust
let data = Value::from_json(r#"{ "last": 40000 }"#)?;    // h3lp::Value
let orders: Vec<Order> = orm
    .execute_as("Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)", data, &options)
    .await?;
```

`execute_as` ist noch nicht veröffentlicht: es kommt nach der Version 0.3.8 des Crates. In Millisekunden, der Median
von 5 Prozessen mit 2 CPUs, auf PostgreSQL: **weniger ist besser**. `execute` ist das der 0.3.8, das einen `Value` pro
Zeile liefert.

| Abfrage | Was sie liest | `execute` | `execute_as` | Diesel | `execute_as` / Diesel |
| --- | --- | ---: | ---: | ---: | ---: |
| `read.find` | 500 Bestellungen über ihren Schlüssel, je ein Aufruf | 13,4 | 14,1 | 11,0 | 1,3× |
| `read.rows.1k` | 1 000 Positionen mit ihren 16 Spalten | 2,8 | 1,9 | 2,0 | 0,9× |
| `read.rows.10k` | 10 000 Positionen mit ihren 16 Spalten | 16,8 | 11,0 | 18,0 | 0,6× |
| `read.rows.100k` | 100 000 Positionen mit ihren 16 Spalten | 148 | 92,7 | 158 | 0,6× |
| `read.columns.100k` | 100 000 Positionen mit 3 Spalten | 42,8 | 30,4 | 46,6 | 0,7× |
| `read.stream.1m` | 1 000 000 Positionen mit ihren 16 Spalten, in Batches | 1 445 | 984 | 1 002 | 1,0× |
| `include.one` | 10 000 Bestellungen mit ihrem Kunden | 36,4 | 21,3 | 30,3 | 0,7× |
| `include.many` | 10 000 Bestellungen mit ihren 40 000 Positionen | 95,1 | 52,2 | 81,9 | 0,6× |
| `include.lazy` | 500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY) | 6,8 | 4,3 | 16,7 | 0,3× |
| `include.lazy.batch` | dasselbe, mit den Positionen aller Bestellungen auf einmal angefragt | 6,5 | 4,2 | 4,5 | 0,9× |
| `deep.chain` | 10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen zu eins | 88,5 | 55,9 | 122 | 0,5× |
| `deep.tree.100` | 100 Kunden mit Nation, Region, Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000 Objekte | 37,3 | 22,9 | 27,5 | 0,8× |
| `deep.tree.1k` | 1 000 Kunden, derselbe Baum: 130 000 Objekte | 311 | 122 | 213 | 0,6× |
| `deep.five` | 20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen | 128 | 65,1 | 177 | 0,4× |

- **Eine Zeile über ihren Schlüssel zu lesen** ist das Einzige, bei dem Diesel klar schneller ist.
- **Der Gewinn gilt für PostgreSQL**: auf den anderen Engines funktioniert `execute_as`, geht aber wie `execute` über
  einen `Value` pro Zeile.
- **Diesel braucht fast überall weniger CPU und Speicher**: λORM antwortet früher, weil es die Arbeit auf die Threads
  verteilt.

### `execute` {#library-execute}

Mit `execute`, im selben Test wie die anderen Tabellen, aber in einem anderen Lauf: λORM und Diesel im selben
Programm, mit demselben Pool von 10 Verbindungen. In Millisekunden, **weniger ist besser**.

| Abfrage | Was sie liest | λORM | Diesel | λORM / Diesel |
| --- | --- | ---: | ---: | ---: |
| `read.find` | 500 Bestellungen über ihren Schlüssel, je ein Aufruf | 11,0 | 9,6 | 1,1× |
| `read.rows.1k` | 1 000 Positionen mit ihren 16 Spalten | 2,2 | 1,5 | 1,5× |
| `read.rows.10k` | 10 000 Positionen mit ihren 16 Spalten | 14,1 | 13,7 | 1,0× |
| `read.rows.100k` | 100 000 Positionen mit ihren 16 Spalten | 148 | 152 | 1,0× |
| `read.columns.100k` | 100 000 Positionen mit 3 Spalten | 36,2 | 42,5 | 0,9× |
| `read.stream.1m` | 1 000 000 Positionen mit ihren 16 Spalten, in Batches | 1 510 | 946 | 1,6× |
| `group.pricing` | Q1 von TPC-H: 10 Summen über 5 900 000 Positionen, in 4 Gruppen | 1 265 | 1 288 | 1,0× |
| `group.join` | der Umsatz eines Jahres nach Nation des Lieferanten: 5 Tabellen, 5 Gruppen | 2 306 | 2 275 | 1,0× |
| `group.many` | die Summen der Kunden mit mindestens 10 Bestellungen: rund 77 000 Gruppen | 437 | 445 | 1,0× |
| `join.detail` | 20 000 Positionen mit Spalten aus 6 Tabellen, in flachen Zeilen | 79,0 | 80,8 | 1,0× |
| `join.filter` | die Positionen eines Monats, eines Segments und einer Marke: Filter auf anderen Tabellen | 66,2 | 65,1 | 1,0× |
| `join.top` | Q3 von TPC-H: die 10 noch nicht versandten Bestellungen mit dem höchsten Erlös | 205 | 204 | 1,0× |
| `include.one` | 10 000 Bestellungen mit ihrem Kunden | 31,5 | 24,8 | 1,3× |
| `include.many` | 10 000 Bestellungen mit ihren 40 000 Positionen | 89,9 | 78,2 | 1,1× |
| `include.lazy` | 500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY) | 5,7 | 13,3 | 0,4× |
| `include.lazy.batch` | dasselbe, mit den Positionen aller Bestellungen auf einmal angefragt | 7,0 | 5,3 | 1,3× |
| `deep.chain` | 10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen zu eins | 86,8 | 126 | 0,7× |
| `deep.tree.100` | 100 Kunden mit Nation, Region, Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000 Objekte | 31,7 | 22,8 | 1,4× |
| `deep.tree.1k` | 1 000 Kunden, derselbe Baum: 130 000 Objekte | 304 | 225 | 1,4× |
| `deep.five` | 20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen | 127 | 184 | 0,7× |

Aufrufe pro Sekunde einer [Mischung aus 5 kleinen Abfragen](#queries-mix): **mehr ist besser**.

| Aufrufe gleichzeitig | λORM | Diesel |
| ---: | ---: | ---: |
| 1 | 3 219 | 2 340 |
| 8 | 7 726 | 5 440 |
| 32 | 7 662 | 5 289 |
| 128 | 7 535 | 5 215 |

- **Mit `execute` braucht λORM etwa so lange wie Diesel**, außer beim Lesen weniger Zeilen (bis zum 1,5-Fachen), bei
  der Million in Batches (1,6-Fache) und bei den Bäumen aus Listen (1,4-Fache).
- **Die Ketten von Zu-eins-Beziehungen sind mit λORM schneller** (0,7-Fache bei `deep.chain` und `deep.five`): es
  liest jeden Kunden, jede Nation oder jedes Teil einmal, und ein `JOIN` bringt sie in jeder Zeile erneut.
- **Ab 8 gleichzeitigen Aufrufen beantwortet λORM rund 40 % mehr** als Diesel.
- **Was das Gateway kostet**, liegt in den kleinen Aufrufen: `read.find` braucht 39,0 ms durch das Gateway, und 11,0
  ohne.

## Wie jeder liest {#how}

- **Diesel** liest die Zu-eins-Beziehungen mit einem `JOIN` und die Zu-viele-Beziehungen mit `belonging_to` und
  `grouped_by`, wie in seiner Anleitung. Es ist synchron: jede Abfrage läuft in `block_in_place`. Es hat keine
  Lazy-Beziehungen.
- **SeaORM** liest `include.one` mit einem `JOIN` (`find_also_related`) und die tieferen Beziehungen mit seinen
  Loadern (`load_one` und `load_many`). Das Programm fügt die Ebenen zusammen.
- **Die Pools prüfen die Verbindung nicht** vor jeder Abfrage (`test_on_check_out` und `test_before_acquire`,
  standardmäßig an): es wäre ein Roundtrip mehr.
- **Die Dezimalzahlen** sind `rust_decimal` in Diesel und SeaORM, und `f64` im Client von λORM.

## Die Bedingungen {#conditions}

- **Versionen**: lambdaorm 0.3.8, Diesel 2.4.1, SeaORM 2.0.4 (Rust 1.99); Gateway 9.49.0 mit noch nicht
  veröffentlichten Änderungen; PostgreSQL 17.
- **Daten**: TPC-H mit Scale Factor 1: 6 000 000 Positionen, 1 500 000 Bestellungen und 150 000 Kunden.
- **Ressourcen**: das Programm hat 2 CPUs und 4 GB; das Gateway und die Datenbank je 4 CPUs und 4 GB, auf eigenen
  Kernen. Alle nutzen höchstens 10 Verbindungen zur Datenbank.
- **Alles auf einer Maschine** (ein Intel i7-14700HX), fast ohne Netzwerklatenz. Mit einem Netzwerk wird langsamer,
  was viele Roundtrips macht.
- **Jedes Ergebnis wird geprüft**, gegen DuckDB. Die ersten Aufrufe, die den Plan der Abfrage erstellen, zählen nicht.
- **Das Gateway tut auch, was die ORMs nicht tun**: es authentifiziert jede Anfrage und prüft ihre Berechtigungen.
- **Ein einziger Lauf**: Unterschiede unter 20 % sagen nichts.

## Die Abfragen {#queries}

Die Abfrage von λORM ist ein Text, in jeder Sprache derselbe, den der Client ausführt:

```rust
let orders: Vec<Order> = client.execute_as("Orders.filter(p => p.orderKey <= last)", &json!({ "last": 40000 }), None).await?;
```

Die der ORMs sind die des
[Programms](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust/app), ohne das, was es mit
den Zeilen macht. Die Namen (`last`, `from`…) sind die Daten der Abfrage.

### read.find {#queries-read-find}

500 Bestellungen über ihren Schlüssel, je ein Aufruf.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

Diesel:

```rust
orders::table.find(key).select(Order::as_select()).first(db)?;
```

SeaORM:

```rust
order::Entity::find_by_id(key).one(db).await?;
```

### read.rows.1k, read.rows.10k und read.rows.100k {#queries-read-rows-1k}

- `read.rows.1k`: 1 000 Positionen mit ihren 16 Spalten.
- `read.rows.10k`: 10 000 Positionen mit ihren 16 Spalten.
- `read.rows.100k`: 100 000 Positionen mit ihren 16 Spalten.

Nur die Größe der Seite ändert sich.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000)
```

Diesel:

```rust
lineitem::table.select(LineItem::as_select()).order((lineitem::order_key, lineitem::line_number)).limit(1000).load(db)?;
```

SeaORM:

```rust
line_item::Entity::find().order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(1000).all(db).await?;
```

### read.columns.100k {#queries-read-columns-100k}

100 000 Positionen mit 3 Spalten.

λORM:

```js
LineItems
  .map(p => [p.orderKey, p.lineNumber, p.extendedPrice])
  .sort(p => [p.orderKey, p.lineNumber])
  .page(1, 100000)
```

Diesel:

```rust
let rows: Vec<(i32, i32, Decimal)> = lineitem::table
    .select((lineitem::order_key, lineitem::line_number, lineitem::extended_price))
    .order((lineitem::order_key, lineitem::line_number)).limit(100000).load(db)?;
```

SeaORM:

```rust
let rows: Vec<(i32, i32, Decimal)> = line_item::Entity::find()
    .order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(100000)
    .select_only().columns([L::OrderKey, L::LineNumber, L::ExtendedPrice])
    .into_tuple().all(db).await?;
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 Positionen mit ihren 16 Spalten, in Batches.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

Diesel:

```rust
let query = lineitem::table.select(LineItem::as_select()).order((lineitem::order_key, lineitem::line_number)).limit(1000000);
for line in query.load_iter::<LineItem, PgRowByRowLoadingMode>(db)? { /* … */ }
```

SeaORM:

```rust
let mut rows = line_item::Entity::find().order_by_asc(L::OrderKey).order_by_asc(L::LineNumber).limit(1000000).stream(db).await?;
while let Some(line) = rows.try_next().await? { /* … */ }
```

### group.pricing {#queries-group-pricing}

Q1 von TPC-H: 10 Summen über 5 900 000 Positionen, in 4 Gruppen.

Daten: `until = "1998-09-02"`.

λORM:

```js
LineItems
  .filter(p => p.shipDate <= until)
  .map(p => ({
    returnFlag: p.returnFlag, lineStatus: p.lineStatus, sumQty: sum(p.quantity), sumBase: sum(p.extendedPrice),
    sumDisc: sum(p.extendedPrice * (1 - p.discount)), sumCharge: sum(p.extendedPrice * (1 - p.discount) * (1 + p.tax)),
    avgQty: avg(p.quantity), avgPrice: avg(p.extendedPrice), avgDisc: avg(p.discount), orders: count(1)
  }))
  .sort(p => [p.returnFlag, p.lineStatus])
```

Diesel:

```rust
lineitem::table
    .filter(lineitem::ship_date.le(until))
    .group_by((lineitem::return_flag, lineitem::line_status))
    .select((
        (lineitem::return_flag, lineitem::line_status),
        (
            sum(lineitem::quantity),
            sum(lineitem::extended_price),
            sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)")),
            sum(sql::<Numeric>("l_extendedprice * (1 - l_discount) * (1 + l_tax)")),
            avg(lineitem::quantity),
            avg(lineitem::extended_price),
            avg(lineitem::discount),
            count_star(),
        ),
    ))
    .order((lineitem::return_flag, lineitem::line_status))
    .load(db)?;
```

SeaORM:

```rust
let net = || Expr::col(L::ExtendedPrice).mul(Expr::val(1).sub(Expr::col(L::Discount)));
line_item::Entity::find()
    .select_only()
    .columns([L::ReturnFlag, L::LineStatus])
    .column_as(L::Quantity.sum(), "sum_qty")
    .column_as(L::ExtendedPrice.sum(), "sum_base")
    .column_as(Func::sum(net()), "sum_disc")
    .column_as(Func::sum(net().mul(Expr::val(1).add(Expr::col(L::Tax)))), "sum_charge")
    .column_as(L::Quantity.avg(), "avg_qty")
    .column_as(L::ExtendedPrice.avg(), "avg_price")
    .column_as(L::Discount.avg(), "avg_disc")
    .column_as(Func::count(Expr::val(1)), "orders")
    .filter(L::ShipDate.lte(until))
    .group_by(L::ReturnFlag).group_by(L::LineStatus)
    .order_by_asc(L::ReturnFlag).order_by_asc(L::LineStatus)
    .into_tuple().all(db).await?;
```

### group.join {#queries-group-join}

Der Umsatz eines Jahres nach Nation des Lieferanten: 5 Tabellen, 5 Gruppen.

Daten: `from = "1994-01-01"`, `until = "1995-01-01"`, `region = "ASIA"`.

λORM:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.supplier.nation.region.name == region)
  .map(p => ({ name: p.supplier.nation.name, lines: count(1), total: sum(p.extendedPrice * (1 - p.discount)) }))
  .sort(p => p.name)
```

Diesel:

```rust
lineitem::table
    .inner_join(orders::table)
    .inner_join(supplier::table.inner_join(nation::table.inner_join(region::table)))
    .filter(orders::order_date.ge(from).and(orders::order_date.lt(until)))
    .filter(region::name.eq(region))
    .group_by(nation::name)
    .select((nation::name, count_star(), sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)"))))
    .order(nation::name)
    .load(db)?;
```

SeaORM:

```rust
// to::<A, B>() is the relation between two entities: <A as Related<B>>::to()
line_item::Entity::find()
    .select_only()
    .column(nation::Column::Name)
    .column_as(Func::count(Expr::val(1)), "lines")
    .column_as(Func::sum(net()), "total")
    .inner_join(order::Entity)
    .inner_join(supplier::Entity)
    .join(JoinType::InnerJoin, to::<supplier::Entity, nation::Entity>())
    .join(JoinType::InnerJoin, to::<nation::Entity, region::Entity>())
    .filter(O::OrderDate.gte(from).and(O::OrderDate.lt(until)))
    .filter(region::Column::Name.eq(region))
    .group_by(nation::Column::Name).order_by_asc(nation::Column::Name)
    .into_tuple().all(db).await?;
```

### group.many {#queries-group-many}

Die Summen der Kunden mit mindestens 10 Bestellungen: rund 77 000 Gruppen.

Daten: `least = 10`.

λORM:

```js
Orders
  .having(p => count(1) >= least)
  .map(p => ({ custKey: p.custKey, orders: count(1), total: sum(p.totalPrice) }))
```

Diesel:

```rust
orders::table
    .group_by(orders::cust_key)
    .having(count_star().ge(least))
    .select((orders::cust_key, count_star(), sum(orders::total_price)))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find()
    .select_only().column(O::CustKey).column_as(Func::count(Expr::val(1)), "orders").column_as(O::TotalPrice.sum(), "total")
    .group_by(O::CustKey).having(Func::count(Expr::val(1)).gte(least))
    .into_tuple().all(db).await?;
```

### join.detail {#queries-join-detail}

20 000 Positionen mit Spalten aus 6 Tabellen, in flachen Zeilen.

Daten: `last = 20000`.

λORM:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

Diesel:

```rust
lineitem::table
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table)))
    .inner_join(part::table)
    .inner_join(supplier::table)
    .filter(lineitem::order_key.le(last))
    .select((lineitem::order_key, lineitem::line_number, orders::order_date, customer::name, nation::name, part::name, supplier::name,
        lineitem::extended_price))
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only()
    .columns([L::OrderKey, L::LineNumber]).column(O::OrderDate)
    .column_as(C::Name, "customer").column_as(nation::Column::Name, "nation")
    .column_as(part::Column::Name, "part").column_as(supplier::Column::Name, "supplier")
    .column(L::ExtendedPrice)
    .inner_join(order::Entity)
    .join(JoinType::InnerJoin, to::<order::Entity, customer::Entity>())
    .join(JoinType::InnerJoin, to::<customer::Entity, nation::Entity>())
    .inner_join(part::Entity)
    .inner_join(supplier::Entity)
    .filter(L::OrderKey.lte(last))
    .into_tuple().all(db).await?;
```

### join.filter {#queries-join-filter}

Die Positionen eines Monats, eines Segments und einer Marke: Filter auf anderen Tabellen.

Daten: `from = "1995-03-01"`, `until = "1995-04-01"`, `segment = "BUILDING"`, `brand = "Brand#23"`.

λORM:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.order.customer.mktSegment == segment && p.part.brand == brand)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

Diesel:

```rust
// the same as in join.detail, with
    .filter(orders::order_date.ge(from).and(orders::order_date.lt(until)))
    .filter(customer::mkt_segment.eq(segment).and(part::brand.eq(brand)))
```

SeaORM:

```rust
// the same as in join.detail, with
    .filter(O::OrderDate.gte(from).and(O::OrderDate.lt(until)))
    .filter(C::MktSegment.eq(segment).and(part::Column::Brand.eq(brand)))
```

### join.top {#queries-join-top}

Q3 von TPC-H: die 10 noch nicht versandten Bestellungen mit dem höchsten Erlös.

Daten: `segment = "BUILDING"`, `day = "1995-03-15"`.

λORM:

```js
LineItems
  .filter(p => p.order.customer.mktSegment == segment && p.order.orderDate < day && p.shipDate > day)
  .map(p => ({
    orderKey: p.orderKey, orderDate: p.order.orderDate, shipPriority: p.order.shipPriority,
    revenue: sum(p.extendedPrice * (1 - p.discount))
  }))
  .sort(p => [desc(p.revenue), p.orderDate])
  .page(1, 10)
```

Diesel:

```rust
let revenue = || sum(sql::<Numeric>("l_extendedprice * (1 - l_discount)"));
lineitem::table
    .inner_join(orders::table.inner_join(customer::table))
    .filter(customer::mkt_segment.eq(segment))
    .filter(orders::order_date.lt(day).and(lineitem::ship_date.gt(day)))
    .group_by((lineitem::order_key, orders::order_date, orders::ship_priority))
    .select((lineitem::order_key, orders::order_date, orders::ship_priority, revenue()))
    .order((revenue().desc(), orders::order_date))
    .limit(10)
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only()
    .column(L::OrderKey).columns([O::OrderDate, O::ShipPriority]).column_as(Func::sum(net()), "revenue")
    .inner_join(order::Entity)
    .join(JoinType::InnerJoin, to::<order::Entity, customer::Entity>())
    .filter(C::MktSegment.eq(segment).and(O::OrderDate.lt(day)).and(L::ShipDate.gt(day)))
    .group_by(L::OrderKey).group_by(O::OrderDate).group_by(O::ShipPriority)
    .order_by(Expr::col(Alias::new("revenue")), Sort::Desc).order_by_asc(O::OrderDate)
    .limit(10)
    .into_tuple().all(db).await?;
```

### include.one {#queries-include-one}

10 000 Bestellungen mit ihrem Kunden.

Daten: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

Diesel:

```rust
let rows: Vec<(Order, Customer)> = orders::table
    .inner_join(customer::table)
    .filter(orders::order_key.le(last))
    .select((Order::as_select(), Customer::as_select()))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find().filter(O::OrderKey.lte(last)).find_also_related(customer::Entity).all(db).await?;
```

### include.many {#queries-include-many}

10 000 Bestellungen mit ihren 40 000 Positionen.

Daten: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
let orders = orders::table.filter(orders::order_key.le(last)).select(Order::as_select()).load(db)?;
let lines = LineItem::belonging_to(&orders).select(LineItem::as_select()).load(db)?.grouped_by(&orders);
let rows: Vec<(Order, Vec<LineItem>)> = orders.into_iter().zip(lines).collect();
```

SeaORM:

```rust
let orders = order::Entity::find().filter(O::OrderKey.lte(last)).all(db).await?;
let lines = orders.load_many(line_item::Entity, db).await?;
```

### include.lazy {#queries-include-lazy}

500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY).

Daten: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
// it has no lazy relations: the program asks for the lines of each order
let orders = orders::table.filter(orders::order_key.le(last)).select(Order::as_select()).load(db)?;
for order in &orders {
    let lines = LineItem::belonging_to(order).select(LineItem::as_select()).load(db)?;
}
```

SeaORM:

```rust
// it has no lazy relations: the program asks for the lines of each order
let orders = order::Entity::find().filter(O::OrderKey.lte(last)).all(db).await?;
for order in &orders {
    let lines = line_item::Entity::find().filter(L::OrderKey.eq(order.order_key)).all(db).await?;
}
```

### include.lazy.batch {#queries-include-lazy-batch}

Dasselbe, mit den Positionen aller Bestellungen auf einmal angefragt.

Daten: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Diesel:

```rust
// the same as in include.many
let lines = LineItem::belonging_to(&orders).select(LineItem::as_select()).load(db)?.grouped_by(&orders);
```

SeaORM:

```rust
// the same as in include.many
let lines = orders.load_many(line_item::Entity, db).await?;
```

### deep.chain {#queries-deep-chain}

10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen zu eins.

Daten: `last = 10000`.

λORM:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .include(p => [
    p.order.include(o => o.customer.include(c => c.nation.include(n => n.region))),
    p.part,
    p.supplier.include(s => s.nation.include(n => n.region))
  ])
```

Diesel:

```rust
// the nation and the region are there twice: the ones of the supplier are aliases
diesel::alias!(nation as from_nation: FromNation, region as from_region: FromRegion);

lineitem::table
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table.inner_join(region::table))))
    .inner_join(part::table)
    .inner_join(supplier::table)
    .inner_join(from_nation.on(from_nation.field(nation::nation_key).eq(supplier::nation_key)))
    .inner_join(from_region.on(from_region.field(region::region_key).eq(from_nation.field(nation::region_key))))
    .filter(lineitem::order_key.le(last))
    .select((
        (lineitem::all_columns, orders::all_columns, customer::all_columns, nation::all_columns, region::all_columns),
        (part::all_columns, supplier::all_columns, from_nation.fields(nation::all_columns), from_region.fields(region::all_columns)),
    ))
    .load(db)?;
```

SeaORM:

```rust
// a statement for each relation. all() takes the rows out of their Option, and the program puts the levels together
let lines = line_item::Entity::find().filter(L::OrderKey.lte(last)).all(db).await?;
let orders = all(lines.load_one(order::Entity, db).await?)?;
let customers = all(orders.load_one(customer::Entity, db).await?)?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = all(nations.load_one(region::Entity, db).await?)?;
let parts = all(lines.load_one(part::Entity, db).await?)?;
let suppliers = all(lines.load_one(supplier::Entity, db).await?)?;
let supplier_nations = all(suppliers.load_one(nation::Entity, db).await?)?;
let supplier_regions = all(supplier_nations.load_one(region::Entity, db).await?)?;
```

### deep.tree.100 und deep.tree.1k {#queries-deep-tree-100}

- `deep.tree.100`: 100 Kunden mit Nation, Region, Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000
  Objekte.
- `deep.tree.1k`: 1 000 Kunden, derselbe Baum: 130 000 Objekte.

Daten: `last = 100` (100 und 1000).

λORM:

```js
Customers
  .filter(p => p.custKey <= last)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

Diesel:

```rust
let found: Vec<(Customer, (Nation, Region))> = customer::table
    .inner_join(nation::table.inner_join(region::table))
    .filter(customer::cust_key.le(last))
    .select((Customer::as_select(), (Nation::as_select(), Region::as_select())))
    .load(db)?;
let (customers, nations): (Vec<_>, Vec<_>) = found.into_iter().unzip();
let orders = Order::belonging_to(&customers).select(Order::as_select()).load(db)?;
let lines = LineItem::belonging_to(&orders)
    .inner_join(part::table)
    .inner_join(supplier::table)
    .select((LineItem::as_select(), (Part::as_select(), Supplier::as_select())))
    .load::<(LineItem, (Part, Supplier))>(db)?
    .grouped_by(&orders);
let orders = orders.into_iter().zip(lines).collect::<Vec<_>>().grouped_by(&customers);
let rows: Vec<_> = customers.into_iter().zip(nations).zip(orders).collect();
```

SeaORM:

```rust
// the loaders work on a flat list, and the program gives the rows back to their parents
let customers = customer::Entity::find().filter(C::CustKey.lte(last)).all(db).await?;
let orders: Vec<_> = customers.load_many(order::Entity, db).await?.into_iter().flatten().collect();
let lines: Vec<_> = orders.load_many(line_item::Entity, db).await?.into_iter().flatten().collect();
let parts = lines.load_one(part::Entity, db).await?;
let suppliers = lines.load_one(supplier::Entity, db).await?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = nations.load_one(region::Entity, db).await?;
```

### deep.five {#queries-deep-five}

20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen.

Daten: `last = 20`.

λORM:

```js
Suppliers
  .filter(p => p.suppKey <= last)
  .include(p => p.lineItems.include(l => [
    l.part,
    l.order.include(o => o.customer.include(c => c.nation.include(n => n.region)))
  ]))
```

Diesel:

```rust
let suppliers = supplier::table.filter(supplier::supp_key.le(last)).select(Supplier::as_select()).load(db)?;
let lines = LineItem::belonging_to(&suppliers)
    .inner_join(part::table)
    .inner_join(orders::table.inner_join(customer::table.inner_join(nation::table.inner_join(region::table))))
    .select((
        LineItem::as_select(),
        (Part::as_select(), Order::as_select(), Customer::as_select(), Nation::as_select(), Region::as_select()),
    ))
    .load::<(LineItem, (Part, Order, Customer, Nation, Region))>(db)?
    .grouped_by(&suppliers);
```

SeaORM:

```rust
let suppliers = supplier::Entity::find().filter(supplier::Column::SuppKey.lte(last)).all(db).await?;
let lines: Vec<_> = suppliers.load_many(line_item::Entity, db).await?.into_iter().flatten().collect();
let parts = lines.load_one(part::Entity, db).await?;
let orders = all(lines.load_one(order::Entity, db).await?)?;
let customers = all(orders.load_one(customer::Entity, db).await?)?;
let nations = all(customers.load_one(nation::Entity, db).await?)?;
let regions = nations.load_one(region::Entity, db).await?;
```

### Die Abfragen der Nebenläufigkeit {#queries-mix}

Jeder Thread oder Task des Programms führt diese fünf nacheinander aus, jedes Mal mit einem anderen Schlüssel.

#### Bestellung mit ihrem Kunden und ihren Positionen

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

Diesel:

```rust
let (order, customer) = orders::table
    .inner_join(customer::table)
    .filter(orders::order_key.eq(key))
    .select((Order::as_select(), Customer::as_select()))
    .first(db)?;
let lines = LineItem::belonging_to(&order).select(LineItem::as_select()).load(db)?;
```

SeaORM:

```rust
let order = order::Entity::find_by_id(key).find_also_related(customer::Entity).one(db).await?;
let lines = line_item::Entity::find().filter(L::OrderKey.eq(key)).all(db).await?;
```

#### Die letzten 20 Bestellungen eines Kunden

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

Diesel:

```rust
orders::table
    .filter(orders::cust_key.eq(key))
    .order((orders::order_date.desc(), orders::order_key))
    .limit(20)
    .select(Order::as_select())
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find().filter(O::CustKey.eq(key)).order_by_desc(O::OrderDate).order_by_asc(O::OrderKey).limit(20).all(db).await?;
```

#### Summen eines Kunden nach Status

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

Diesel:

```rust
orders::table
    .filter(orders::cust_key.eq(key))
    .group_by(orders::order_status)
    .select((orders::order_status, count_star(), sum(orders::total_price)))
    .load(db)?;
```

SeaORM:

```rust
order::Entity::find()
    .select_only().column(O::OrderStatus).column_as(Func::count(Expr::val(1)), "orders").column_as(O::TotalPrice.sum(), "total")
    .filter(O::CustKey.eq(key)).group_by(O::OrderStatus)
    .into_tuple().all(db).await?;
```

#### Positionen einer Bestellung mit dem Namen ihres Teils

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

Diesel:

```rust
lineitem::table
    .inner_join(part::table)
    .filter(lineitem::order_key.eq(key))
    .select((lineitem::line_number, part::name, lineitem::quantity, lineitem::extended_price))
    .load(db)?;
```

SeaORM:

```rust
line_item::Entity::find()
    .select_only().column(L::LineNumber).column(part::Column::Name).columns([L::Quantity, L::ExtendedPrice])
    .inner_join(part::Entity)
    .filter(L::OrderKey.eq(key))
    .into_tuple().all(db).await?;
```

#### Der ganze Baum eines Kunden, 4 Ebenen

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

Diesel:

```rust
// the same as in deep.tree, with
    .filter(customer::cust_key.eq(key))
```

SeaORM:

```rust
// the same as in deep.tree, with
    .filter(C::CustKey.eq(key))
```

## Ausführen {#run}

Der Test liegt in [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust)
und braucht Docker und Linux:

```sh
cd test/comparison/rust
./start --wait                 # alles, 12 bis 19 Minuten
./start --only deep --wait     # nur einige Abfragen
```
