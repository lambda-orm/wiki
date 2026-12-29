# Vergleich {#comparison}

Dieselben Abfragen auf demselben PostgreSQL aus **Java**: λORM mit seinem [Client](index.md) und mit seinem
[JPA-Provider](Jpa.md), beide über HTTP durch das Data Gateway, und Hibernate, direkt auf der Datenbank. Wie λORM in
den anderen Sprachen abschneidet, steht unter [Performance](../../Performance.md#clients-and-orms).

Gemessen am 29.12.2026 mit Versionen des Gateways und der Clients, die **noch nicht veröffentlicht** sind: mit den
veröffentlichten sind die Zeiten andere.

## Ergebnisse {#results}

### Nach Art der Abfrage {#by-type}

Das Wievielfache der Zeit des ORM λORM braucht: **weniger als 1 heißt, dass λORM schneller ist**. Es ist das
geometrische Mittel der Abfragen jeder Art, in Klammern der kleinste und der größte Wert.

| Art der Abfrage | Was es ist | λORM / Hibernate | JPA von λORM / Hibernate |
| --- | --- | ---: | ---: |
| Lesevorgänge | ein Aufruf pro Zeile, oder wenige Zeilen | **1,6×** (0,7× – 3,6×) | **1,5×** (0,6× – 4,2×) |
| Schwere Abfragen | 100 000 Zeilen, und 1 000 000 in Batches | **0,6×** (0,4× – 0,8×) | **0,6×** (0,5× – 0,9×) |
| Gruppierungen | Summen: die Datenbank macht die Arbeit | **1,0×** (1,0× – 1,0×) | **1,0×** (1,0× – 1,0×) |
| Joins | flache Zeilen mit Spalten mehrerer Tabellen | **1,1×** (1,0× – 1,2×) | **1,1×** (1,0× – 1,2×) |
| Includes | Entitäten mit einer Beziehung | **0,8×** (0,5× – 1,1×) | **0,8×** (0,6× – 1,1×) |
| Includes mit vielen Ebenen | Entitäten mit Beziehungen über 4 und 5 Ebenen | **0,8×** (0,6× – 1,0×) | **0,8×** (0,7× – 1,1×) |

- **λORM ist schneller als Hibernate**: Schwere Abfragen (0,6×), Includes (0,8×) und Includes mit vielen Ebenen
  (0,8×).
- **Etwa gleich wie Hibernate**, mit weniger als 20 % Unterschied: Gruppierungen und Joins.
- **λORM ist langsamer als Hibernate**: Lesevorgänge (1,6×).

### Abfrage für Abfrage {#by-query}

In Millisekunden, der Median nach dem Aufwärmen: **weniger ist besser**.

| Abfrage | Was sie liest | λORM | JPA von λORM | Hibernate | λORM / Hibernate | JPA von λORM / Hibernate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Lesevorgänge** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 Bestellungen über ihren Schlüssel, je ein Aufruf | 38,3 | 44,0 | 10,6 | 3,6× | 4,2× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 Positionen mit ihren 16 Spalten | 4,7 | 4,5 | 3,2 | 1,5× | 1,4× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 Positionen mit ihren 16 Spalten | 25,3 | 19,0 | 34,2 | 0,7× | 0,6× |
| **Schwere Abfragen** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 Positionen mit ihren 16 Spalten | 218 | 260 | 500 | 0,4× | 0,5× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 Positionen mit 3 Spalten | 28,4 | 32,8 | 35,5 | 0,8× | 0,9× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 Positionen mit ihren 16 Spalten, in Batches | 2 228 | 1 644 | 3 267 | 0,7× | 0,5× |
| **Gruppierungen** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 von TPC-H: 10 Summen über 5 900 000 Positionen, in 4 Gruppen | 1 252 | 1 276 | 1 275 | 1,0× | 1,0× |
| [`group.join`](#queries-group-join) | der Umsatz eines Jahres nach Nation des Lieferanten: 5 Tabellen, 5 Gruppen | 2 289 | 2 290 | 2 266 | 1,0× | 1,0× |
| [`group.many`](#queries-group-many) | die Summen der Kunden mit mindestens 10 Bestellungen: rund 77 000 Gruppen | 434 | 435 | 431 | 1,0× | 1,0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 Positionen mit Spalten aus 6 Tabellen, in flachen Zeilen | 85,5 | 83,8 | 80,6 | 1,1× | 1,0× |
| [`join.filter`](#queries-join-filter) | die Positionen eines Monats, eines Segments und einer Marke: Filter auf anderen Tabellen | 76,5 | 74,7 | 64,3 | 1,2× | 1,2× |
| [`join.top`](#queries-join-top) | Q3 von TPC-H: die 10 noch nicht versandten Bestellungen mit dem höchsten Erlös | 197 | 210 | 202 | 1,0× | 1,0× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 Bestellungen mit ihrem Kunden | 39,3 | 33,2 | 36,0 | 1,1× | 0,9× |
| [`include.many`](#queries-include-many) | 10 000 Bestellungen mit ihren 40 000 Positionen | 144 | 134 | 200 | 0,7× | 0,7× |
| [`include.lazy`](#queries-include-lazy) | 500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY) | 9,1 | 12,4 | 19,2 | 0,5× | 0,6× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | dasselbe, und Hibernate mit `default_batch_fetch_size` = 50 | 12,3 | 11,6 | 11,0 | 1,1× | 1,1× |
| **Includes mit vielen Ebenen** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen zu eins | 98,9 | 73,1 | 106 | 0,9× | 0,7× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 Kunden mit Nation, Region, Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000 Objekte | 38,9 | 45,4 | 40,6 | 1,0× | 1,1× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 Kunden, derselbe Baum: 130 000 Objekte | 284 | 325 | 441 | 0,6× | 0,7× |
| [`deep.five`](#queries-deep-five) | 20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen | 127 | 134 | 164 | 0,8× | 0,8× |

### Viele Aufrufe gleichzeitig {#concurrency}

Aufrufe pro Sekunde einer [Mischung aus 5 kleinen Abfragen](#queries-mix): **mehr ist besser**.

| Aufrufe gleichzeitig | λORM | JPA von λORM | Hibernate |
| ---: | ---: | ---: | ---: |
| 1 | 1 856 | 1 726 | 4 148 |
| 8 | 9 412 | 9 299 | 10 589 |
| 32 | 11 025 | 10 758 | 8 421 |
| 128 | 10 643 | 9 894 | 7 960 |

### Speicher {#memory}

Der höchste Speicherverbrauch des Programms, in MB: **weniger ist besser**.

| Was gelesen wird | λORM | JPA von λORM | Hibernate |
| --- | ---: | ---: | ---: |
| 100 000 Zeilen in einer Liste | 1 193 | 2 836 | 2 699 |
| 1 000 000 Zeilen in Batches | 390 | 1 949 | 395 |

## Wie jeder liest {#how}

- **λORM mit JPA und Hibernate nutzen dieselben Entitäten**, mit allen Beziehungen `LAZY`, und jede Ausführung hat
  ihren eigenen `EntityManager`. Es gibt keinen Second-Level-Cache.
- **Der Provider von λORM** hat `lambdaorm.gateway.lazyToOne=true`: wie Hibernate liest er die Zu-eins-Beziehungen
  nicht, die niemand anfragt.
- **Hibernate liest die Bäume in zwei Abfragen**: es kann nicht zwei Listen in einer holen
  (`MultipleBagFetchException`).

## Die Bedingungen {#conditions}

- **Versionen**: data-gateway-client 0.11.0, data-gateway-jpa-3.2 0.4.0, Hibernate 7.4.18.Final (Java 21); Gateway
  9.49.0 mit noch nicht veröffentlichten Änderungen; PostgreSQL 17.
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
