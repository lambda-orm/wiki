# Vergleich {#comparison}

Dieselben Abfragen auf demselben PostgreSQL aus **Java**: λORM mit seinem [Client](index.md) und mit seinem
[JPA-Provider](Jpa.md), beide über HTTP durch das Data Gateway, und Hibernate, direkt auf der Datenbank. Wie λORM in
den anderen Sprachen abschneidet, steht unter [Performance](../../Performance.md#clients-and-orms).

Gemessen am 29.12.2026 mit dem veröffentlichten Gateway, 9.50.0. Die Clients haben Verbesserungen, die **noch nicht
veröffentlicht** sind: mit den veröffentlichten sind die Zeiten andere.

## Was verglichen wird {#compared}

| Variante | Was es ist | Der Weg einer Abfrage |
| --- | --- | --- |
| λORM | der Client von λORM für die Sprache: er sendet die Abfrage, einen Text, und liest die Antwort in die Objekte des Programms | Programm → HTTP → Data Gateway → PostgreSQL |
| JPA von λORM | der JPA-Provider von λORM: Entitäten und JPQL, wie mit Hibernate, über das Gateway | Programm → HTTP → Data Gateway → PostgreSQL |
| Hibernate | das meistgenutzte ORM von Java, mit denselben Entitäten wie der JPA-Provider | Programm → PostgreSQL |

Die Daten sind die von [TPC-H](https://www.tpc.org/tpch/), dem Modell eines Großhändlers: die Kunden geben
Bestellungen auf, jede Bestellung hat rund 4 Positionen, und jede Position gehört zu einem Teil und einem Lieferanten.
Die Kunden und die Lieferanten gehören zu einer Nation, und die Nation zu einer Region.

## Ergebnisse {#results}

### Nach Art der Abfrage {#by-type}

Das Wievielfache der Zeit des ORM λORM braucht: **weniger als 1 heißt, dass λORM schneller ist**. Es ist das
geometrische Mittel der Abfragen jeder Art, in Klammern der kleinste und der größte Wert.

| Art der Abfrage | Was es ist | Was es zeigt | λORM / Hibernate | JPA von λORM / Hibernate |
| --- | --- | --- | ---: | ---: |
| Lesevorgänge | ein Aufruf pro Zeile, oder wenige Zeilen | was jeder Aufruf kostet: hier wiegt der Weg durch das Gateway am meisten | **1,6×** (0,7× – 3,8×) | **1,3×** (0,6× – 3,8×) |
| Schwere Abfragen | 100 000 Zeilen, und 1 000 000 in Batches | wie schnell die Zeilen dekodiert und zu Objekten werden | **0,7×** (0,4× – 1,2×) | **0,7×** (0,5× – 1,1×) |
| Gruppierungen | Summen: die Datenbank macht die Arbeit | dass die Anweisung so gut ist wie die des ORM | **1,0×** (1,0× – 1,0×) | **1,0×** (1,0× – 1,1×) |
| Joins | flache Zeilen mit Spalten mehrerer Tabellen | Berichte und Listen: Spalten der verbundenen Entitäten, ohne ihre Objekte | **1,1×** (1,0× – 1,1×) | **1,1×** (1,1× – 1,1×) |
| Includes | Entitäten mit einer Beziehung | wie die Kinder gelesen werden: in einer Abfrage, in wenigen, oder in einer pro Elternobjekt | **0,8×** (0,5× – 1,3×) | **0,8×** (0,4× – 1,8×) |
| Includes mit vielen Ebenen | Entitäten mit Beziehungen über 4 und 5 Ebenen | ein ganzes Dokument, wie es ein Bildschirm oder eine API braucht | **0,8×** (0,7× – 1,0×) | **0,8×** (0,7× – 0,9×) |

- **λORM ist schneller als Hibernate**: Schwere Abfragen (0,7×), Includes (0,8×) und Includes mit vielen Ebenen
  (0,8×).
- **Etwa gleich wie Hibernate**, mit weniger als 20 % Unterschied: Gruppierungen und Joins.
- **λORM ist langsamer als Hibernate**: Lesevorgänge (1,6×).
- **JPA kostet etwa so viel wie der Client**: es ist schneller bei `read.stream.1m` und `include.many`, und langsamer
  bei `read.rows.100k`.
- **Ein Lesen über den Schlüssel dauert 0,08 ms mit λORM und 0,02 mit Hibernate**, das kein Gateway dazwischen hat.
  Eine Abfrage, die die 500 Zeilen bringt, zahlt die Anfrage nur einmal.
- **JPA in Batches belegt 1,8 GB** bei `read.stream.1m`, mehr als der Client (336 MB) und Hibernate (403 MB).
- **Viele Aufrufe gleichzeitig**: mit einem Thread beantwortet Hibernate mehr als das Doppelte, mit 8 liegen sie fast
  gleichauf, und ab 32 beantwortet λORM das 1,2- bis 1,3-Fache.

### Abfrage für Abfrage {#by-query}

In Millisekunden, der Median nach dem Aufwärmen: **weniger ist besser**.

| Abfrage | Was sie liest | λORM | JPA von λORM | Hibernate | λORM / Hibernate | JPA von λORM / Hibernate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Lesevorgänge** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 Bestellungen über ihren Schlüssel, je ein Aufruf | 39,7 | 39,5 | 10,4 | 3,8× | 3,8× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 Positionen mit ihren 16 Spalten | 4,7 | 3,7 | 3,4 | 1,4× | 1,1× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 Positionen mit ihren 16 Spalten | 25,0 | 19,9 | 34,2 | 0,7× | 0,6× |
| **Schwere Abfragen** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 Positionen mit ihren 16 Spalten | 230 | 335 | 540 | 0,4× | 0,6× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 Positionen mit 3 Spalten | 38,4 | 35,3 | 32,9 | 1,2× | 1,1× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 Positionen mit ihren 16 Spalten, in Batches | 2 350 | 1 777 | 3 570 | 0,7× | 0,5× |
| **Gruppierungen** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 von TPC-H: 10 Summen über 5 900 000 Positionen, in 4 Gruppen | 1 420 | 1 502 | 1 416 | 1,0× | 1,1× |
| [`group.join`](#queries-group-join) | der Umsatz eines Jahres nach Nation des Lieferanten: 5 Tabellen, 5 Gruppen | 2 344 | 2 349 | 2 329 | 1,0× | 1,0× |
| [`group.many`](#queries-group-many) | die Summen der Kunden mit mindestens 10 Bestellungen: rund 77 000 Gruppen | 453 | 466 | 476 | 1,0× | 1,0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 Positionen mit Spalten aus 6 Tabellen, in flachen Zeilen | 88,0 | 84,4 | 79,5 | 1,1× | 1,1× |
| [`join.filter`](#queries-join-filter) | die Positionen eines Monats, eines Segments und einer Marke: Filter auf anderen Tabellen | 78,4 | 77,9 | 69,1 | 1,1× | 1,1× |
| [`join.top`](#queries-join-top) | Q3 von TPC-H: die 10 noch nicht versandten Bestellungen mit dem höchsten Erlös | 213 | 235 | 214 | 1,0× | 1,1× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 Bestellungen mit ihrem Kunden | 48,7 | 66,2 | 37,1 | 1,3× | 1,8× |
| [`include.many`](#queries-include-many) | 10 000 Bestellungen mit ihren 40 000 Positionen | 139 | 114 | 261 | 0,5× | 0,4× |
| [`include.lazy`](#queries-include-lazy) | 500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY) | 12,1 | 10,5 | 18,7 | 0,6× | 0,6× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | dasselbe, und Hibernate mit `default_batch_fetch_size` = 50 | 9,7 | 10,3 | 9,5 | 1,0× | 1,1× |
| **Includes mit vielen Ebenen** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen zu eins | 102 | 99,3 | 122 | 0,8× | 0,8× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 Kunden mit Nation, Region, Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000 Objekte | 42,2 | 37,7 | 42,2 | 1,0× | 0,9× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 Kunden, derselbe Baum: 130 000 Objekte | 319 | 330 | 427 | 0,7× | 0,8× |
| [`deep.five`](#queries-deep-five) | 20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen | 127 | 135 | 181 | 0,7× | 0,7× |

### Viele Aufrufe gleichzeitig {#concurrency}

Aufrufe pro Sekunde einer [Mischung aus 5 kleinen Abfragen](#queries-mix): **mehr ist besser**.

| Aufrufe gleichzeitig | λORM | JPA von λORM | Hibernate |
| ---: | ---: | ---: | ---: |
| 1 | 1 824 | 1 818 | 4 072 |
| 8 | 9 484 | 9 266 | 10 314 |
| 32 | 11 052 | 10 736 | 8 474 |
| 128 | 10 576 | 9 931 | 8 351 |

### Roundtrips, CPU und Speicher {#memory}

Einer Ausführung. Die Roundtrips sind die Anfragen an das Gateway, oder die Anweisungen, die das ORM an die Datenbank
sendet. Die CPU, in ms, summiert Programm, Gateway und Datenbank. MB ist der höchste Speicherverbrauch des Programms.
**Überall ist weniger besser.**

| Abfrage | λORM: Roundtrips | JPA von λORM: Roundtrips | Hibernate: Roundtrips | λORM: CPU | JPA von λORM: CPU | Hibernate: CPU | λORM: MB | JPA von λORM: MB | Hibernate: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 77,8 | 86,7 | 13,6 | 124 | 162 | 250 |
| `read.rows.1k` | 1 | 1 | 1 | 5,7 | 5,5 | 5,5 | 245 | 261 | 395 |
| `read.rows.10k` | 1 | 1 | 1 | 54,3 | 49,8 | 44,0 | 376 | 542 | 550 |
| `read.rows.100k` | 1 | 1 | 1 | 509 | 715 | 779 | 1 198 | 2 109 | 2 437 |
| `read.columns.100k` | 1 | 1 | 1 | 87,2 | 112 | 46,2 | 193 | 444 | 576 |
| `read.stream.1m` | 1 | 1 | 1 | 5 454 | 5 173 | 4 000 | 336 | 1 810 | 403 |
| `group.pricing` | 1 | 1 | 1 | 4 317 | 4 440 | 4 349 | 73 | 103 | 222 |
| `group.join` | 1 | 1 | 1 | 2 446 | 2 402 | 2 409 | 72 | 103 | 226 |
| `group.many` | 1 | 1 | 1 | 1 135 | 1 175 | 1 129 | 109 | 146 | 315 |
| `join.detail` | 1 | 1 | 1 | 292 | 285 | 232 | 250 | 191 | 300 |
| `join.filter` | 1 | 1 | 1 | 224 | 227 | 199 | 107 | 118 | 239 |
| `join.top` | 1 | 1 | 1 | 604 | 626 | 598 | 74 | 103 | 228 |
| `include.one` | 1 | 1 | 1 | 71,0 | 71,5 | 85,5 | 290 | 1 044 | 1 066 |
| `include.many` | 1 | 1 | 1 | 270 | 274 | 443 | 795 | 1 671 | 2 129 |
| `include.lazy` | 1 | 3 | 504 | 17,1 | 17,9 | 25,3 | 205 | 227 | 297 |
| `include.lazy.batch` | 1 | 3 | 12 | 14,7 | 16,5 | 15,6 | 283 | 203 | 419 |
| `deep.chain` | 1 | 1 | 1 | 194 | 153 | 259 | 545 | 989 | 741 |
| `deep.tree.100` | 1 | 1 | 2 | 67,3 | 60,5 | 64,8 | 268 | 556 | 532 |
| `deep.tree.1k` | 1 | 1 | 2 | 727 | 811 | 804 | 688 | 1 641 | 1 424 |
| `deep.five` | 1 | 1 | 1 | 233 | 231 | 431 | 385 | 804 | 651 |

### Mit einem Netzwerk {#network}

In den anderen Tabellen hat das Netzwerk fast keine Latenz. Hier dauert jeder Roundtrip 1 oder 5 ms länger. *Zum
Programm*: das Programm ist weit weg, und das Gateway neben der Datenbank. *Zur Datenbank*: das Gateway ist neben dem
Programm, und nur die Datenbank ist weit weg. In Millisekunden, gemessen am 28.12.2026.

| Abfrage | Netzwerk | λORM | JPA von λORM | Hibernate |
| --- | --- | ---: | ---: | ---: |
| `read.find` | keines | 47,9 | 42,7 | 10,6 |
|  | 1 ms zum Programm | 662 | 663 | 601 |
|  | 5 ms zum Programm | 2 817 | 2 824 | 2 686 |
|  | 1 ms zur Datenbank | 677 | 648 | 586 |
| `include.lazy` | keines | 9,6 | 10,9 | 18,2 |
|  | 1 ms zum Programm | 17,4 | 16,9 | 623 |
|  | 5 ms zum Programm | 17,9 | 41,6 | 2 719 |
|  | 1 ms zur Datenbank | 12,3 | 16,2 | 598 |
| `include.lazy.batch` | keines | 9,0 | 12,1 | 11,5 |
|  | 1 ms zum Programm | 14,2 | 21,5 | 29,6 |
|  | 5 ms zum Programm | 15,8 | 42,7 | 75,4 |
|  | 1 ms zur Datenbank | 11,6 | 17,3 | 24,5 |
| `include.many` | keines | 142 | 124 | 248 |
|  | 1 ms zum Programm | 180 | 192 | 333 |
|  | 5 ms zum Programm | 161 | 143 | 311 |
|  | 1 ms zur Datenbank | 169 | 177 | 329 |

- **Was zählt, ist die Zahl der Roundtrips.** Bei `include.lazy` sendet Hibernate 504 Anweisungen: mit 1 ms braucht es
  623 ms, und λORM 17; mit 5 ms 2,7 Sekunden, und λORM 18 mit dem Client und 42 mit JPA.
- **Mit seinem Batch von 50 macht Hibernate 12 Roundtrips**, und ist trotzdem 2-mal langsamer als der Client mit 1 ms,
  und 5-mal mit 5 ms.
- **Die kleinen Lesevorgänge gleichen sich an**: `read.find` braucht mit λORM ohne Netzwerk das 4-Fache, und mit 1 ms
  das 1,1-Fache.

### Vorher und jetzt {#before-and-now}

Die veröffentlichten Versionen (Gateway 9.44.0, Client 0.11.0, JPA-Provider 0.4.0) gegen die mit den Verbesserungen:
die des Gateways sind in 9.50.0, die des Clients und des Providers noch nicht veröffentlicht. Gemessen am 28.12.2026,
in einem anderen Lauf als die Ergebnisse oben. In Millisekunden, **weniger ist besser**; die letzten Zeilen sind
Aufrufe pro Sekunde, **mehr ist besser**.

| Abfrage | Client: vorher | Client: jetzt | JPA: vorher | JPA: jetzt |
| --- | ---: | ---: | ---: | ---: |
| `read.find` | 115 | 47,9 | 126 | 42,7 |
| `read.rows.1k` | 8,6 | 4,4 | 15,7 | 4,0 |
| `read.rows.10k` | 79,2 | 30,6 | 131 | 28,4 |
| `read.rows.100k` | 718 | 301 | 1 592 | 340 |
| `read.columns.100k` | 117 | 39,1 | 143 | 58,0 |
| `read.stream.1m` | 3 671 | 2 302 | 12 886 | 2 091 |
| `group.pricing` | 1 291 | 1 436 | 1 322 | 1 519 |
| `group.join` | 2 244 | 2 485 | 2 246 | 2 511 |
| `group.many` | 487 | 431 | 522 | 446 |
| `join.detail` | 138 | 89,4 | 140 | 87,9 |
| `join.filter` | 76,8 | 72,2 | 76,9 | 67,4 |
| `join.top` | 200 | 198 | 211 | 202 |
| `include.one` | 76,3 | 35,6 | 129 | 33,5 |
| `include.many` | 386 | 142 | 622 | 124 |
| `include.lazy` | 20,7 | 9,6 | 49,9 | 10,9 |
| `include.lazy.batch` | 19,6 | 9,0 | 51,1 | 12,1 |
| `deep.chain` | 253 | 105 | 353 | 82,0 |
| `deep.tree.100` | 72,7 | 36,7 | 118 | 36,4 |
| `deep.tree.1k` | 620 | 285 | 1 337 | 359 |
| `deep.five` | 264 | 120 | 420 | 112 |
| 1 gleichzeitig (Aufrufe pro Sekunde) | 1 071 | 1 599 | 800 | 1 682 |
| 8 gleichzeitig (Aufrufe pro Sekunde) | 4 212 | 9 442 | 2 066 | 9 269 |
| 32 gleichzeitig (Aufrufe pro Sekunde) | 3 598 | 11 061 | 1 795 | 10 987 |
| 128 gleichzeitig (Aufrufe pro Sekunde) | 3 547 | 10 894 | 1 854 | 9 904 |

## Wie jeder liest {#how}

- **λORM mit JPA und Hibernate nutzen dieselben Entitäten**, mit allen Beziehungen `LAZY`, und jede Ausführung hat
  ihren eigenen `EntityManager`. Es gibt keinen Second-Level-Cache.
- **Der Provider von λORM** hat `lambdaorm.gateway.lazyToOne=true`: wie Hibernate liest er die Zu-eins-Beziehungen
  nicht, die niemand anfragt.
- **Hibernate liest die Bäume in zwei Abfragen**: es kann nicht zwei Listen in einer holen
  (`MultipleBagFetchException`).

## Die Bedingungen {#conditions}

- **Versionen**: data-gateway-client 0.11.0, data-gateway-jpa-3.2 0.4.0, Hibernate 7.4.18.Final (Java 21); Gateway
  9.50.0; PostgreSQL 17.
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

```java
Order[] orders = client.execute("Orders.filter(p => p.orderKey <= last)", Map.of("last", 40000), null, Order[].class);
```

Die von JPA laufen mit `em.createQuery(jpql, type)`, und mit `setMaxResults`, wenn sie eine Seite haben. Hibernate hat
nur dort eine eigene, wo es eine andere braucht. Die der ORMs sind die des
[Programms](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java/app), ohne das, was es mit
den Zeilen macht. Die Namen (`last`, `from`…) sind die Daten der Abfrage.

### read.find {#queries-read-find}

500 Bestellungen über ihren Schlüssel, je ein Aufruf.

λORM mit seinem Client:

```js
Orders.filter(p => p.orderKey == key)
```

λORM mit JPA, und Hibernate:

```java
em.find(Order.class, key)
```

### read.rows.1k, read.rows.10k und read.rows.100k {#queries-read-rows-1k}

- `read.rows.1k`: 1 000 Positionen mit ihren 16 Spalten.
- `read.rows.10k`: 10 000 Positionen mit ihren 16 Spalten.
- `read.rows.100k`: 100 000 Positionen mit ihren 16 Spalten.

Nur die Größe der Seite ändert sich.

λORM mit seinem Client:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000)
```

λORM mit JPA, und Hibernate:

```sql
SELECT l
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### read.columns.100k {#queries-read-columns-100k}

100 000 Positionen mit 3 Spalten.

λORM mit seinem Client:

```js
LineItems
  .map(p => [p.orderKey, p.lineNumber, p.extendedPrice])
  .sort(p => [p.orderKey, p.lineNumber])
  .page(1, 100000)
```

λORM mit JPA, und Hibernate:

```sql
SELECT NEW app.LinePrice(l.orderKey, l.lineNumber, l.extendedPrice)
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 Positionen mit ihren 16 Spalten, in Batches.

λORM mit seinem Client:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

λORM mit JPA, und Hibernate:

```sql
SELECT l
FROM LineItems l
ORDER BY l.orderKey, l.lineNumber
```

### group.pricing {#queries-group-pricing}

Q1 von TPC-H: 10 Summen über 5 900 000 Positionen, in 4 Gruppen.

Daten: `until = "1998-09-02"`.

λORM mit seinem Client:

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

λORM mit JPA, und Hibernate:

```sql
SELECT NEW app.Pricing(l.returnFlag, l.lineStatus, SUM(l.quantity), SUM(l.extendedPrice), SUM(l.extendedPrice * (1 - l.discount)), SUM(l.extendedPrice * (1 - l.discount) * (1 + l.tax)), AVG(l.quantity), AVG(l.extendedPrice), AVG(l.discount), COUNT(l.orderKey))
FROM LineItems l
WHERE l.shipDate <= :until
GROUP BY l.returnFlag, l.lineStatus
ORDER BY l.returnFlag, l.lineStatus
```

### group.join {#queries-group-join}

Der Umsatz eines Jahres nach Nation des Lieferanten: 5 Tabellen, 5 Gruppen.

Daten: `from = "1994-01-01"`, `until = "1995-01-01"`, `region = "ASIA"`.

λORM mit seinem Client:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.supplier.nation.region.name == region)
  .map(p => ({ name: p.supplier.nation.name, lines: count(1), total: sum(p.extendedPrice * (1 - p.discount)) }))
  .sort(p => p.name)
```

λORM mit JPA, und Hibernate:

```sql
SELECT NEW app.NationTotal(n.name, COUNT(l.orderKey), SUM(l.extendedPrice * (1 - l.discount)))
FROM LineItems l JOIN l.order o JOIN l.supplier s JOIN s.nation n JOIN n.region r
WHERE o.orderDate >= :from AND o.orderDate < :until AND r.name = :region
GROUP BY n.name
ORDER BY n.name
```

### group.many {#queries-group-many}

Die Summen der Kunden mit mindestens 10 Bestellungen: rund 77 000 Gruppen.

Daten: `least = 10`.

λORM mit seinem Client:

```js
Orders
  .having(p => count(1) >= least)
  .map(p => ({ custKey: p.custKey, orders: count(1), total: sum(p.totalPrice) }))
```

λORM mit JPA, und Hibernate:

```sql
SELECT NEW app.CustomerTotal(o.customer.custKey, COUNT(o.orderKey), SUM(o.totalPrice))
FROM Orders o
GROUP BY o.customer.custKey
HAVING COUNT(o.orderKey) >= :least
```

### join.detail {#queries-join-detail}

20 000 Positionen mit Spalten aus 6 Tabellen, in flachen Zeilen.

Daten: `last = 20000`.

λORM mit seinem Client:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

λORM mit JPA, und Hibernate:

```sql
SELECT NEW app.LineDetail(l.orderKey, l.lineNumber, o.orderDate, c.name, n.name, p.name, s.name, l.extendedPrice)
FROM LineItems l JOIN l.order o JOIN o.customer c JOIN c.nation n JOIN l.part p JOIN l.supplier s
WHERE l.orderKey <= :last
```

### join.filter {#queries-join-filter}

Die Positionen eines Monats, eines Segments und einer Marke: Filter auf anderen Tabellen.

Daten: `from = "1995-03-01"`, `until = "1995-04-01"`, `segment = "BUILDING"`, `brand = "Brand#23"`.

λORM mit seinem Client:

```js
LineItems
  .filter(p => p.order.orderDate >= from && p.order.orderDate < until && p.order.customer.mktSegment == segment && p.part.brand == brand)
  .map(p => ({
    orderKey: p.orderKey, lineNumber: p.lineNumber, orderDate: p.order.orderDate, customer: p.order.customer.name,
    nation: p.order.customer.nation.name, part: p.part.name, supplier: p.supplier.name, extendedPrice: p.extendedPrice
  }))
```

λORM mit JPA, und Hibernate:

```sql
SELECT NEW app.LineDetail(l.orderKey, l.lineNumber, o.orderDate, c.name, n.name, p.name, s.name, l.extendedPrice)
FROM LineItems l JOIN l.order o JOIN o.customer c JOIN c.nation n JOIN l.part p JOIN l.supplier s
WHERE o.orderDate >= :from AND o.orderDate < :until AND c.mktSegment = :segment AND p.brand = :brand
```

### join.top {#queries-join-top}

Q3 von TPC-H: die 10 noch nicht versandten Bestellungen mit dem höchsten Erlös.

Daten: `segment = "BUILDING"`, `day = "1995-03-15"`.

λORM mit seinem Client:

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

λORM mit JPA, und Hibernate:

```sql
SELECT NEW app.TopOrder(l.orderKey, o.orderDate, o.shipPriority, SUM(l.extendedPrice * (1 - l.discount)))
FROM LineItems l JOIN l.order o JOIN o.customer c
WHERE c.mktSegment = :segment AND o.orderDate < :day AND l.shipDate > :day
GROUP BY l.orderKey, o.orderDate, o.shipPriority
ORDER BY SUM(l.extendedPrice * (1 - l.discount)) DESC, o.orderDate
```

### include.one {#queries-include-one}

10 000 Bestellungen mit ihrem Kunden.

Daten: `last = 40000`.

λORM mit seinem Client:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

λORM mit JPA, und Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.customer
WHERE o.orderKey <= :last
```

### include.many {#queries-include-many}

10 000 Bestellungen mit ihren 40 000 Positionen.

Daten: `last = 40000`.

λORM mit seinem Client:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM mit JPA:

```sql
SELECT DISTINCT o
FROM Orders o JOIN FETCH o.lineItems
WHERE o.orderKey <= :last
```

Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.lineItems
WHERE o.orderKey <= :last
```

### include.lazy {#queries-include-lazy}

500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY).

Daten: `last = 2000`.

λORM mit seinem Client:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM mit JPA, und Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.orderKey <= :last
```

### include.lazy.batch {#queries-include-lazy-batch}

Dasselbe, und Hibernate mit `default_batch_fetch_size` = 50.

Daten: `last = 2000`.

λORM mit seinem Client:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

λORM mit JPA, und Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.orderKey <= :last
```

### deep.chain {#queries-deep-chain}

10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen zu eins.

Daten: `last = 10000`.

λORM mit seinem Client:

```js
LineItems
  .filter(p => p.orderKey <= last)
  .include(p => [
    p.order.include(o => o.customer.include(c => c.nation.include(n => n.region))),
    p.part,
    p.supplier.include(s => s.nation.include(n => n.region))
  ])
```

λORM mit JPA, und Hibernate:

```sql
SELECT l
FROM LineItems l JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region JOIN FETCH l.part JOIN FETCH l.supplier s JOIN FETCH s.nation m JOIN FETCH m.region
WHERE l.orderKey <= :last
```

### deep.tree.100 und deep.tree.1k {#queries-deep-tree-100}

- `deep.tree.100`: 100 Kunden mit Nation, Region, Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000
  Objekte.
- `deep.tree.1k`: 1 000 Kunden, derselbe Baum: 130 000 Objekte.

Daten: `last = 100` (100 und 1000).

λORM mit seinem Client:

```js
Customers
  .filter(p => p.custKey <= last)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

λORM mit JPA:

```sql
SELECT DISTINCT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE c.custKey <= :last
```

Hibernate:

```sql
SELECT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders
WHERE c.custKey <= :last;
SELECT o
FROM Orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE o.customer.custKey <= :last;
```

### deep.five {#queries-deep-five}

20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen.

Daten: `last = 20`.

λORM mit seinem Client:

```js
Suppliers
  .filter(p => p.suppKey <= last)
  .include(p => p.lineItems.include(l => [
    l.part,
    l.order.include(o => o.customer.include(c => c.nation.include(n => n.region)))
  ]))
```

λORM mit JPA:

```sql
SELECT DISTINCT s
FROM Suppliers s JOIN FETCH s.lineItems l JOIN FETCH l.part JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region
WHERE s.suppKey <= :last
```

Hibernate:

```sql
SELECT s
FROM Suppliers s JOIN FETCH s.lineItems l JOIN FETCH l.part JOIN FETCH l.order o JOIN FETCH o.customer c JOIN FETCH c.nation n JOIN FETCH n.region
WHERE s.suppKey <= :last
```

### Die Abfragen der Nebenläufigkeit {#queries-mix}

Jeder Thread oder Task des Programms führt diese fünf nacheinander aus, jedes Mal mit einem anderen Schlüssel.

#### Bestellung mit ihrem Kunden und ihren Positionen

λORM mit seinem Client:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

λORM mit JPA:

```sql
SELECT DISTINCT o
FROM Orders o JOIN FETCH o.customer JOIN FETCH o.lineItems
WHERE o.orderKey = :key
```

Hibernate:

```sql
SELECT o
FROM Orders o JOIN FETCH o.customer JOIN FETCH o.lineItems
WHERE o.orderKey = :key
```

#### Die letzten 20 Bestellungen eines Kunden

λORM mit seinem Client:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

λORM mit JPA, und Hibernate:

```sql
SELECT o
FROM Orders o
WHERE o.customer.custKey = :key
ORDER BY o.orderDate DESC, o.orderKey
```

#### Summen eines Kunden nach Status

λORM mit seinem Client:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

λORM mit JPA, und Hibernate:

```sql
SELECT NEW app.StatusTotal(o.orderStatus, COUNT(o.orderKey), SUM(o.totalPrice))
FROM Orders o
WHERE o.customer.custKey = :key
GROUP BY o.orderStatus
```

#### Positionen einer Bestellung mit dem Namen ihres Teils

λORM mit seinem Client:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

λORM mit JPA, und Hibernate:

```sql
SELECT NEW app.PartLine(l.lineNumber, p.name, l.quantity, l.extendedPrice)
FROM LineItems l JOIN l.part p
WHERE l.orderKey = :key
```

#### Der ganze Baum eines Kunden, 4 Ebenen

λORM mit seinem Client:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

λORM mit JPA:

```sql
SELECT DISTINCT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE c.custKey = :key
```

Hibernate:

```sql
SELECT c
FROM Customers c JOIN FETCH c.nation n JOIN FETCH n.region LEFT JOIN FETCH c.orders
WHERE c.custKey = :key;
SELECT o
FROM Orders o LEFT JOIN FETCH o.lineItems l LEFT JOIN FETCH l.part LEFT JOIN FETCH l.supplier
WHERE o.customer.custKey = :key;
```

## Ausführen {#run}

Der Test liegt in [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java)
und braucht Docker und Linux:

```sh
cd test/comparison/java
./start --wait                 # alles, 12 bis 19 Minuten
./start --only deep --wait     # nur einige Abfragen
```
