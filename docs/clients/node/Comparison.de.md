# Vergleich {#comparison}

Dieselben Abfragen auf demselben PostgreSQL aus **Node.js**: λORM mit seinem [Client](index.md), über HTTP durch das
Data Gateway, und Prisma und TypeORM, direkt auf der Datenbank. Wie λORM in den anderen Sprachen abschneidet, steht
unter [Performance](../../Performance.md#clients-and-orms).

Gemessen am 29.12.2026 mit dem veröffentlichten Gateway, 9.50.0. Die Clients haben Verbesserungen, die **noch nicht
veröffentlicht** sind: mit den veröffentlichten sind die Zeiten andere.

## Was verglichen wird {#compared}

| Variante | Was es ist | Der Weg einer Abfrage |
| --- | --- | --- |
| λORM | der Client von λORM für die Sprache: er sendet die Abfrage, einen Text, und liest die Antwort in die Objekte des Programms | Programm → HTTP → Data Gateway → PostgreSQL |
| Prisma | ein ORM mit eigenem Schema und generiertem Client | Programm → PostgreSQL |
| TypeORM | ein ORM aus Klassen mit Dekoratoren, auf dem Treiber `pg` | Programm → PostgreSQL |

Die Daten sind die von [TPC-H](https://www.tpc.org/tpch/), dem Modell eines Großhändlers: die Kunden geben
Bestellungen auf, jede Bestellung hat rund 4 Positionen, und jede Position gehört zu einem Teil und einem Lieferanten.
Die Kunden und die Lieferanten gehören zu einer Nation, und die Nation zu einer Region.

## Ergebnisse {#results}

### Nach Art der Abfrage {#by-type}

Das Wievielfache der Zeit des ORM λORM braucht: **weniger als 1 heißt, dass λORM schneller ist**. Es ist das
geometrische Mittel der Abfragen jeder Art, in Klammern der kleinste und der größte Wert.

| Art der Abfrage | Was es ist | Was es zeigt | λORM / Prisma | λORM / TypeORM |
| --- | --- | --- | ---: | ---: |
| Lesevorgänge | ein Aufruf pro Zeile, oder wenige Zeilen | was jeder Aufruf kostet: hier wiegt der Weg durch das Gateway am meisten | **1,2×** (0,6× – 2,1×) | **1,1×** (0,4× – 2,4×) |
| Schwere Abfragen | 100 000 Zeilen, und 1 000 000 in Batches | wie schnell die Zeilen dekodiert und zu Objekten werden | **0,5×** (0,4× – 0,7×) | **0,6×** (0,5× – 0,7×) |
| Gruppierungen | Summen: die Datenbank macht die Arbeit | dass die Anweisung so gut ist wie die des ORM | **1,0×** (0,9× – 1,0×) | **1,0×** (1,0× – 1,0×) |
| Joins | flache Zeilen mit Spalten mehrerer Tabellen | Berichte und Listen: Spalten der verbundenen Entitäten, ohne ihre Objekte | **0,9×** (0,7× – 1,1×) | **1,1×** (1,0× – 1,3×) |
| Includes | Entitäten mit einer Beziehung | wie die Kinder gelesen werden: in einer Abfrage, in wenigen, oder in einer pro Elternobjekt | **0,5×** (0,2× – 1,0×) | **0,5×** (0,2× – 0,9×) |
| Includes mit vielen Ebenen | Entitäten mit Beziehungen über 4 und 5 Ebenen | ein ganzes Dokument, wie es ein Bildschirm oder eine API braucht | **0,9×** (0,8× – 1,0×) | **0,7×** (0,6× – 0,8×) |

- **λORM ist schneller als Prisma**: Schwere Abfragen (0,5×) und Includes (0,5×).
- **Etwa gleich wie Prisma**, mit weniger als 20 % Unterschied: Gruppierungen, Joins und Includes mit vielen Ebenen.
- **λORM ist langsamer als Prisma**: Lesevorgänge (1,2×).
- **λORM ist schneller als TypeORM**: Schwere Abfragen (0,6×), Includes (0,5×) und Includes mit vielen Ebenen (0,7×).
- **Etwa gleich wie TypeORM**, mit weniger als 20 % Unterschied: Lesevorgänge, Gruppierungen und Joins.

### Abfrage für Abfrage {#by-query}

In Millisekunden, der Median nach dem Aufwärmen: **weniger ist besser**.

| Abfrage | Was sie liest | λORM | Prisma | TypeORM | λORM / Prisma | λORM / TypeORM |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Lesevorgänge** |  |  |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 Bestellungen über ihren Schlüssel, je ein Aufruf | 83,2 | 38,7 | 34,3 | 2,1× | 2,4× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 Positionen mit ihren 16 Spalten | 5,0 | 3,8 | 4,1 | 1,3× | 1,2× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 Positionen mit ihren 16 Spalten | 25,3 | 39,8 | 58,7 | 0,6× | 0,4× |
| **Schwere Abfragen** |  |  |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 Positionen mit ihren 16 Spalten | 294 | 420 | 432 | 0,7× | 0,7× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 Positionen mit 3 Spalten | 53,3 | 96,1 | 104 | 0,6× | 0,5× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 Positionen mit ihren 16 Spalten, in Batches | 1 644 | 4 401 | 3 073 | 0,4× | 0,5× |
| **Gruppierungen** |  |  |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 von TPC-H: 10 Summen über 5 900 000 Positionen, in 4 Gruppen | 1 378 | 1 426 | 1 415 | 1,0× | 1,0× |
| [`group.join`](#queries-group-join) | der Umsatz eines Jahres nach Nation des Lieferanten: 5 Tabellen, 5 Gruppen | 2 356 | 2 307 | 2 305 | 1,0× | 1,0× |
| [`group.many`](#queries-group-many) | die Summen der Kunden mit mindestens 10 Bestellungen: rund 77 000 Gruppen | 473 | 504 | 451 | 0,9× | 1,0× |
| **Joins** |  |  |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 Positionen mit Spalten aus 6 Tabellen, in flachen Zeilen | 98,6 | 150 | 78,5 | 0,7× | 1,3× |
| [`join.filter`](#queries-join-filter) | die Positionen eines Monats, eines Segments und einer Marke: Filter auf anderen Tabellen | 76,8 | 70,7 | 67,7 | 1,1× | 1,1× |
| [`join.top`](#queries-join-top) | Q3 von TPC-H: die 10 noch nicht versandten Bestellungen mit dem höchsten Erlös | 220 | 209 | 215 | 1,1× | 1,0× |
| **Includes** |  |  |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 Bestellungen mit ihrem Kunden | 42,3 | 58,1 | 48,3 | 0,7× | 0,9× |
| [`include.many`](#queries-include-many) | 10 000 Bestellungen mit ihren 40 000 Positionen | 152 | 312 | 256 | 0,5× | 0,6× |
| [`include.lazy`](#queries-include-lazy) | 500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY) | 12,0 | 54,4 | 56,4 | 0,2× | 0,2× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | dasselbe, mit den Positionen aller Bestellungen auf einmal angefragt | 10,2 | 10,7 | 12,4 | 1,0× | 0,8× |
| **Includes mit vielen Ebenen** |  |  |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen zu eins | 155 | 152 | 254 | 1,0× | 0,6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 Kunden mit Nation, Region, Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000 Objekte | 47,8 | 49,7 | 59,0 | 1,0× | 0,8× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 Kunden, derselbe Baum: 130 000 Objekte | 447 | 589 | 628 | 0,8× | 0,7× |
| [`deep.five`](#queries-deep-five) | 20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen | 167 | 217 | 231 | 0,8× | 0,7× |

### Viele Aufrufe gleichzeitig {#concurrency}

Aufrufe pro Sekunde einer [Mischung aus 5 kleinen Abfragen](#queries-mix): **mehr ist besser**.

| Aufrufe gleichzeitig | λORM | Prisma | TypeORM |
| ---: | ---: | ---: | ---: |
| 1 | 1 174 | 1 710 | 1 114 |
| 8 | 4 637 | 2 650 | 2 461 |
| 32 | 5 636 | 2 605 | 2 383 |
| 128 | 5 312 | 2 433 | 2 317 |

### Roundtrips, CPU und Speicher {#memory}

Einer Ausführung. Die Roundtrips sind die Anfragen an das Gateway, oder die Anweisungen, die das ORM an die Datenbank
sendet. Die CPU, in ms, summiert Programm, Gateway und Datenbank. MB ist der höchste Speicherverbrauch des Programms.
**Überall ist weniger besser.**

| Abfrage | λORM: Roundtrips | Prisma: Roundtrips | TypeORM: Roundtrips | λORM: CPU | Prisma: CPU | TypeORM: CPU | λORM: MB | Prisma: MB | TypeORM: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 500 | 127 | 45,1 | 39,1 | 176 | 164 | 122 |
| `read.rows.1k` | 1 | 1 | 1 | 7,0 | 6,0 | 5,8 | 156 | 188 | 155 |
| `read.rows.10k` | 1 | 1 | 1 | 53,8 | 72,7 | 90,0 | 193 | 270 | 190 |
| `read.rows.100k` | 1 | 1 | 1 | 656 | 737 | 677 | 399 | 753 | 527 |
| `read.columns.100k` | 1 | 1 | 1 | 99,8 | 177 | 169 | 186 | 310 | 256 |
| `read.stream.1m` | 1 | 100 | 1 | 5 366 | 7 642 | 4 004 | 121 | 314 | 96 |
| `group.pricing` | 1 | 1 | 1 | 4 172 | 4 295 | 4 241 | 86 | 91 | 78 |
| `group.join` | 1 | 1 | 1 | 2 459 | 2 381 | 2 392 | 87 | 91 | 73 |
| `group.many` | 1 | 1 | 1 | 1 135 | 1 253 | 1 135 | 163 | 345 | 160 |
| `join.detail` | 1 | 6 | 1 | 294 | 277 | 256 | 212 | 638 | 144 |
| `join.filter` | 1 | 6 | 1 | 223 | 204 | 193 | 96 | 168 | 101 |
| `join.top` | 1 | 1 | 1 | 607 | 590 | 601 | 87 | 92 | 77 |
| `include.one` | 1 | 2 | 1 | 78,0 | 103 | 89,5 | 216 | 396 | 199 |
| `include.many` | 1 | 2 | 1 | 303 | 785 | 479 | 364 | 373 | 359 |
| `include.lazy` | 1 | 504 | 504 | 16,2 | 63,1 | 65,5 | 148 | 189 | 147 |
| `include.lazy.batch` | 1 | 2 | 2 | 15,2 | 16,0 | 19,1 | 146 | 211 | 154 |
| `deep.chain` | 1 | 9 | 1 | 261 | 289 | 424 | 382 | 516 | 146 |
| `deep.tree.100` | 1 | 7 | 1 | 79,9 | 91,4 | 101 | 152 | 257 | 171 |
| `deep.tree.1k` | 1 | 13 | 1 | 925 | 1 278 | 1 106 | 399 | 660 | 391 |
| `deep.five` | 1 | 7 | 1 | 298 | 339 | 394 | 353 | 530 | 251 |

## Wie jeder liest {#how}

- **Prisma** liest die Beziehungen mit `include`. `groupBy` gruppiert nur nach Spalten einer Tabelle, daher sind
  `group.pricing`, `group.join` und `join.top` SQL (`$queryRaw`). Es hat keinen Cursor der Datenbank: `read.stream.1m`
  liest Seiten zu 10 000, jede ab der letzten Zeile der vorigen.
- **TypeORM** liest die Beziehungen mit `relations`, das `JOIN` erzeugt, und die Summen mit seinem `QueryBuilder`.
  Sein Stream liefert Zeilen, keine Entitäten.
- **Bei `include.lazy`** fragt das Programm die Positionen jeder Bestellung an, mit beiden ORMs.
- **Sie liefern nicht dieselben Objekte**: der Client von λORM und TypeORM liefern die Daten als Text; Prisma als
  `Date`.
- **Node.js führt das Programm in einem Thread aus**: von seinen 2 CPUs nutzt das JavaScript eine.

## Die Bedingungen {#conditions}

- **Versionen**: data-gateway-client-node 0.13.0, Prisma 7.10.1, TypeORM 1.1.4 (Node 22); Gateway 9.50.0; PostgreSQL
  17.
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

```js
const orders = await client.execute('Orders.filter(p => p.orderKey <= last)', { last: 40000 })
```

Die der ORMs sind die des
[Programms](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node/app), ohne das, was es mit
den Zeilen macht. Die Namen (`last`, `from`…) sind die Daten der Abfrage.

### read.find {#queries-read-find}

500 Bestellungen über ihren Schlüssel, je ein Aufruf.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

Prisma:

```js
await prisma.order.findUnique({ where: { orderKey: key } })
```

TypeORM:

```js
await orders.findOneBy({ orderKey: key })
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

Prisma:

```js
await prisma.lineItem.findMany({ orderBy: [{ orderKey: 'asc' }, { lineNumber: 'asc' }], take: 1000 })
```

TypeORM:

```js
await lines.find({ order: { orderKey: 'ASC', lineNumber: 'ASC' }, take: 1000 })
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

Prisma:

```js
await prisma.lineItem.findMany({
  select: { orderKey: true, lineNumber: true, extendedPrice: true },
  orderBy: [{ orderKey: 'asc' }, { lineNumber: 'asc' }],
  take: 100000
})
```

TypeORM:

```js
await lines.find({
  select: { orderKey: true, lineNumber: true, extendedPrice: true },
  order: { orderKey: 'ASC', lineNumber: 'ASC' },
  take: 100000
})
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 Positionen mit ihren 16 Spalten, in Batches.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

Prisma:

```js
// it has no cursor of the database: each page begins after the last row of the one before
let last
for (let rest = 1000000; rest > 0; rest -= 10000) {
  const rows = await prisma.lineItem.findMany({
    orderBy: [{ orderKey: 'asc' }, { lineNumber: 'asc' }],
    take: Math.min(10000, rest),
    ...(last && { where: { orderKey: { gte: last.orderKey }, OR: [{ orderKey: { gt: last.orderKey } }, { orderKey: last.orderKey, lineNumber: { gt: last.lineNumber } }] } })
  })
  last = rows.at(-1)
}
```

TypeORM:

```js
// it gives rows, not entities. The program adds the 16 columns with their names
const stream = await lines.createQueryBuilder('l').select([])
  .addSelect('l.orderKey', 'orderKey').addSelect('l.lineNumber', 'lineNumber') // … and the others
  .orderBy('l.orderKey').addOrderBy('l.lineNumber').limit(1000000).stream()
for await (const row of stream) { /* … */ }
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

Prisma:

```js
// groupBy has no totals of an expression: SQL
await prisma.$queryRaw`
  SELECT l_returnflag AS "returnFlag", l_linestatus AS "lineStatus", SUM(l_quantity)::float8 AS "sumQty",
    SUM(l_extendedprice)::float8 AS "sumBase", SUM(l_extendedprice * (1 - l_discount))::float8 AS "sumDisc",
    SUM(l_extendedprice * (1 - l_discount) * (1 + l_tax))::float8 AS "sumCharge", AVG(l_quantity)::float8 AS "avgQty",
    AVG(l_extendedprice)::float8 AS "avgPrice", AVG(l_discount)::float8 AS "avgDisc", COUNT(*)::int AS orders
  FROM lineitem WHERE l_shipdate <= ${until}::date GROUP BY 1, 2 ORDER BY 1, 2`
```

TypeORM:

```js
await lines.createQueryBuilder('l').select([])
  .addSelect('l.returnFlag', 'returnFlag').addSelect('l.lineStatus', 'lineStatus')
  .addSelect('SUM(l.quantity)', 'sumQty').addSelect('SUM(l.extendedPrice)', 'sumBase')
  .addSelect('SUM(l.extendedPrice * (1 - l.discount))', 'sumDisc')
  .addSelect('SUM(l.extendedPrice * (1 - l.discount) * (1 + l.tax))', 'sumCharge')
  .addSelect('AVG(l.quantity)', 'avgQty').addSelect('AVG(l.extendedPrice)', 'avgPrice').addSelect('AVG(l.discount)', 'avgDisc')
  .addSelect('COUNT(1)', 'orders')
  .where('l.shipDate <= :until', { until })
  .groupBy('l.returnFlag').addGroupBy('l.lineStatus').orderBy('l.returnFlag').addOrderBy('l.lineStatus').getRawMany()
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

Prisma:

```js
// groupBy has no columns of other tables: SQL
await prisma.$queryRaw`
  SELECT n_name AS name, COUNT(*)::int AS lines, SUM(l_extendedprice * (1 - l_discount))::float8 AS total
  FROM lineitem JOIN orders ON o_orderkey = l_orderkey JOIN supplier ON s_suppkey = l_suppkey
    JOIN nation ON n_nationkey = s_nationkey JOIN region ON r_regionkey = n_regionkey
  WHERE o_orderdate >= ${from}::date AND o_orderdate < ${until}::date AND r_name = ${region}
  GROUP BY n_name ORDER BY n_name`
```

TypeORM:

```js
await lines.createQueryBuilder('l')
  .innerJoin('l.order', 'o').innerJoin('l.supplier', 's').innerJoin('s.nation', 'n').innerJoin('n.region', 'r')
  .select([]).addSelect('n.name', 'name').addSelect('COUNT(1)', 'lines').addSelect('SUM(l.extendedPrice * (1 - l.discount))', 'total')
  .where('o.orderDate >= :from AND o.orderDate < :until AND r.name = :region', { from, until, region })
  .groupBy('n.name').orderBy('n.name').getRawMany()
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

Prisma:

```js
await prisma.order.groupBy({
  by: ['custKey'],
  _count: { orderKey: true },
  _sum: { totalPrice: true },
  having: { orderKey: { _count: { gte: least } } }
})
```

TypeORM:

```js
await orders.createQueryBuilder('o')
  .select([]).addSelect('o.custKey', 'custKey').addSelect('COUNT(1)', 'orders').addSelect('SUM(o.totalPrice)', 'total')
  .groupBy('o.custKey').having('COUNT(1) >= :least', { least }).getRawMany()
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

Prisma:

```js
await prisma.lineItem.findMany({
  where: { orderKey: { lte: last } },
  select: {
    orderKey: true, lineNumber: true, extendedPrice: true,
    part: { select: { name: true } },
    supplier: { select: { name: true } },
    order: { select: { orderDate: true, customer: { select: { name: true, nation: { select: { name: true } } } } } }
  }
}) // and the program makes the flat rows
```

TypeORM:

```js
await lines.createQueryBuilder('l')
  .innerJoin('l.order', 'o').innerJoin('o.customer', 'c').innerJoin('c.nation', 'n').innerJoin('l.part', 'p').innerJoin('l.supplier', 's')
  .select([]).addSelect('l.orderKey', 'orderKey').addSelect('l.lineNumber', 'lineNumber').addSelect('o.orderDate', 'orderDate')
  .addSelect('c.name', 'customer').addSelect('n.name', 'nation').addSelect('p.name', 'part').addSelect('s.name', 'supplier')
  .addSelect('l.extendedPrice', 'extendedPrice')
  .where('l.orderKey <= :last', { last }).getRawMany()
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

Prisma:

```js
await prisma.lineItem.findMany({
  where: {
    order: { orderDate: { gte: from, lt: until }, customer: { mktSegment: segment } },
    part: { brand }
  },
  select: { /* the same as in join.detail */ }
})
```

TypeORM:

```js
// the same as in join.detail, with
  .where('o.orderDate >= :from AND o.orderDate < :until AND c.mktSegment = :segment AND p.brand = :brand', { from, until, segment, brand })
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

Prisma:

```js
// SQL, as in group.join
await prisma.$queryRaw`
  SELECT l_orderkey AS "orderKey", o_orderdate AS "orderDate", o_shippriority AS "shipPriority",
    SUM(l_extendedprice * (1 - l_discount))::float8 AS revenue
  FROM lineitem JOIN orders ON o_orderkey = l_orderkey JOIN customer ON c_custkey = o_custkey
  WHERE c_mktsegment = ${segment} AND o_orderdate < ${day}::date AND l_shipdate > ${day}::date
  GROUP BY l_orderkey, o_orderdate, o_shippriority ORDER BY revenue DESC, o_orderdate LIMIT 10`
```

TypeORM:

```js
await lines.createQueryBuilder('l').innerJoin('l.order', 'o').innerJoin('o.customer', 'c')
  .select([]).addSelect('l.orderKey', 'orderKey').addSelect('o.orderDate', 'orderDate').addSelect('o.shipPriority', 'shipPriority')
  .addSelect('SUM(l.extendedPrice * (1 - l.discount))', 'revenue')
  .where('c.mktSegment = :segment AND o.orderDate < :day AND l.shipDate > :day', { segment, day })
  .groupBy('l.orderKey').addGroupBy('o.orderDate').addGroupBy('o.shipPriority')
  .orderBy('revenue', 'DESC').addOrderBy('o.orderDate').limit(10).getRawMany()
```

### include.one {#queries-include-one}

10 000 Bestellungen mit ihrem Kunden.

Daten: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

Prisma:

```js
await prisma.order.findMany({ where: { orderKey: { lte: last } }, include: { customer: true } })
```

TypeORM:

```js
await orders.find({ where: { orderKey: LessThanOrEqual(last) }, relations: { customer: true } })
```

### include.many {#queries-include-many}

10 000 Bestellungen mit ihren 40 000 Positionen.

Daten: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Prisma:

```js
await prisma.order.findMany({ where: { orderKey: { lte: last } }, include: { lineItems: true } })
```

TypeORM:

```js
await orders.find({ where: { orderKey: LessThanOrEqual(last) }, relations: { lineItems: true } })
```

### include.lazy {#queries-include-lazy}

500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY).

Daten: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Prisma:

```js
// it has no lazy relations: the program asks for the lines of each order
const orders = await prisma.order.findMany({ where: { orderKey: { lte: last } } })
for (const order of orders) {
  order.lineItems = await prisma.lineItem.findMany({ where: { orderKey: order.orderKey } })
}
```

TypeORM:

```js
// the program asks for the lines of each order
const found = await orders.find({ where: { orderKey: LessThanOrEqual(last) } })
for (const order of found) order.lineItems = await lines.findBy({ orderKey: order.orderKey })
```

### include.lazy.batch {#queries-include-lazy-batch}

Dasselbe, mit den Positionen aller Bestellungen auf einmal angefragt.

Daten: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

Prisma:

```js
await prisma.order.findMany({ where: { orderKey: { lte: last } }, include: { lineItems: true } })
```

TypeORM:

```js
// the program asks for the lines of all the orders, and gives them to each one
const found = await orders.find({ where: { orderKey: LessThanOrEqual(last) } })
const byOrder = Map.groupBy(await lines.findBy({ orderKey: In(found.map(o => o.orderKey)) }), l => l.orderKey)
for (const order of found) order.lineItems = byOrder.get(order.orderKey) ?? []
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

Prisma:

```js
await prisma.lineItem.findMany({
  where: { orderKey: { lte: last } },
  include: {
    order: { include: { customer: { include: { nation: { include: { region: true } } } } } },
    part: true,
    supplier: { include: { nation: { include: { region: true } } } }
  }
})
```

TypeORM:

```js
await lines.find({
  where: { orderKey: LessThanOrEqual(last) },
  relations: { order: { customer: { nation: { region: true } } }, part: true, supplier: { nation: { region: true } } }
})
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

Prisma:

```js
await prisma.customer.findMany({
  where: { custKey: { lte: last } },
  include: {
    nation: { include: { region: true } },
    orders: { include: { lineItems: { include: { part: true, supplier: true } } } }
  }
})
```

TypeORM:

```js
await customers.find({
  where: { custKey: LessThanOrEqual(last) },
  relations: { nation: { region: true }, orders: { lineItems: { part: true, supplier: true } } }
})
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

Prisma:

```js
await prisma.supplier.findMany({
  where: { suppKey: { lte: last } },
  include: {
    lineItems: {
      include: { part: true, order: { include: { customer: { include: { nation: { include: { region: true } } } } } } }
    }
  }
})
```

TypeORM:

```js
await suppliers.find({
  where: { suppKey: LessThanOrEqual(last) },
  relations: { lineItems: { part: true, order: { customer: { nation: { region: true } } } } }
})
```

### Die Abfragen der Nebenläufigkeit {#queries-mix}

Jeder Thread oder Task des Programms führt diese fünf nacheinander aus, jedes Mal mit einem anderen Schlüssel.

#### Bestellung mit ihrem Kunden und ihren Positionen

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

Prisma:

```js
await prisma.order.findUnique({ where: { orderKey: key }, include: { customer: true, lineItems: true } })
```

TypeORM:

```js
await orders.find({ where: { orderKey: key }, relations: { customer: true, lineItems: true } })
```

#### Die letzten 20 Bestellungen eines Kunden

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

Prisma:

```js
await prisma.order.findMany({ where: { custKey: key }, orderBy: [{ orderDate: 'desc' }, { orderKey: 'asc' }], take: 20 })
```

TypeORM:

```js
await orders.find({ where: { custKey: key }, order: { orderDate: 'DESC', orderKey: 'ASC' }, take: 20 })
```

#### Summen eines Kunden nach Status

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

Prisma:

```js
await prisma.order.groupBy({
  by: ['orderStatus'], where: { custKey: key }, _count: { orderKey: true }, _sum: { totalPrice: true }
})
```

TypeORM:

```js
await orders.createQueryBuilder('o')
  .select([]).addSelect('o.orderStatus', 'status').addSelect('COUNT(1)', 'orders').addSelect('SUM(o.totalPrice)', 'total')
  .where('o.custKey = :key', { key }).groupBy('o.orderStatus').getRawMany()
```

#### Positionen einer Bestellung mit dem Namen ihres Teils

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

Prisma:

```js
await prisma.lineItem.findMany({
  where: { orderKey: key },
  select: { lineNumber: true, quantity: true, extendedPrice: true, part: { select: { name: true } } }
})
```

TypeORM:

```js
await lines.createQueryBuilder('l').innerJoin('l.part', 'p')
  .select([]).addSelect('l.lineNumber', 'lineNumber').addSelect('p.name', 'part').addSelect('l.quantity', 'quantity')
  .addSelect('l.extendedPrice', 'extendedPrice').where('l.orderKey = :key', { key }).getRawMany()
```

#### Der ganze Baum eines Kunden, 4 Ebenen

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

Prisma:

```js
await prisma.customer.findMany({ where: { custKey: key }, include: { /* the same as in deep.tree */ } })
```

TypeORM:

```js
await customers.find({ where: { custKey: key }, relations: { /* the same as in deep.tree */ } })
```

## Ausführen {#run}

Der Test liegt in [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node)
und braucht Docker und Linux:

```sh
cd test/comparison/node
./start --wait                 # alles, 12 bis 19 Minuten
./start --only deep --wait     # nur einige Abfragen
```
