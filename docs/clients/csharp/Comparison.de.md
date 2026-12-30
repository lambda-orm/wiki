# Vergleich {#comparison}

Dieselben Abfragen auf demselben PostgreSQL aus **C#**: λORM mit seinem [Client](index.md), über HTTP durch das Data
Gateway, und EF Core, direkt auf der Datenbank. Wie λORM in den anderen Sprachen abschneidet, steht unter
[Performance](../../Performance.md#clients-and-orms).

Gemessen am 29.12.2026 mit dem veröffentlichten Gateway, 9.50.0. Die Clients haben Verbesserungen, die **noch nicht
veröffentlicht** sind: mit den veröffentlichten sind die Zeiten andere.

## Was verglichen wird {#compared}

| Variante | Was es ist | Der Weg einer Abfrage |
| --- | --- | --- |
| λORM | der Client von λORM für die Sprache: er sendet die Abfrage, einen Text, und liest die Antwort in die Objekte des Programms | Programm → HTTP → Data Gateway → PostgreSQL |
| EF Core | das ORM von Microsoft für .NET, mit LINQ, auf Npgsql | Programm → PostgreSQL |

Die Daten sind die von [TPC-H](https://www.tpc.org/tpch/), dem Modell eines Großhändlers: die Kunden geben
Bestellungen auf, jede Bestellung hat rund 4 Positionen, und jede Position gehört zu einem Teil und einem Lieferanten.
Die Kunden und die Lieferanten gehören zu einer Nation, und die Nation zu einer Region.

## Ergebnisse {#results}

### Nach Art der Abfrage {#by-type}

Das Wievielfache der Zeit des ORM λORM braucht: **weniger als 1 heißt, dass λORM schneller ist**. Es ist das
geometrische Mittel der Abfragen jeder Art, in Klammern der kleinste und der größte Wert.

| Art der Abfrage | Was es ist | Was es zeigt | λORM / EF Core |
| --- | --- | --- | ---: |
| Lesevorgänge | ein Aufruf pro Zeile, oder wenige Zeilen | was jeder Aufruf kostet: hier wiegt der Weg durch das Gateway am meisten | **1,4×** (0,9× – 2,2×) |
| Schwere Abfragen | 100 000 Zeilen, und 1 000 000 in Batches | wie schnell die Zeilen dekodiert und zu Objekten werden | **1,2×** (0,9× – 1,4×) |
| Gruppierungen | Summen: die Datenbank macht die Arbeit | dass die Anweisung so gut ist wie die des ORM | **1,0×** (1,0× – 1,0×) |
| Joins | flache Zeilen mit Spalten mehrerer Tabellen | Berichte und Listen: Spalten der verbundenen Entitäten, ohne ihre Objekte | **1,1×** (1,0× – 1,2×) |
| Includes | Entitäten mit einer Beziehung | wie die Kinder gelesen werden: in einer Abfrage, in wenigen, oder in einer pro Elternobjekt | **0,4×** (0,1× – 1,0×) |
| Includes mit vielen Ebenen | Entitäten mit Beziehungen über 4 und 5 Ebenen | ein ganzes Dokument, wie es ein Bildschirm oder eine API braucht | **0,5×** (0,4× – 0,6×) |

- **λORM ist schneller als EF Core**: Includes (0,4×) und Includes mit vielen Ebenen (0,5×).
- **Etwa gleich wie EF Core**, mit weniger als 20 % Unterschied: Schwere Abfragen, Gruppierungen und Joins.
- **λORM ist langsamer als EF Core**: Lesevorgänge (1,4×).

### Abfrage für Abfrage {#by-query}

In Millisekunden, der Median nach dem Aufwärmen: **weniger ist besser**.

| Abfrage | Was sie liest | λORM | EF Core | λORM / EF Core |
| --- | --- | ---: | ---: | ---: |
| **Lesevorgänge** |  |  |  |  |
| [`read.find`](#queries-read-find) | 500 Bestellungen über ihren Schlüssel, je ein Aufruf | 43,2 | 48,4 | 0,9× |
| [`read.rows.1k`](#queries-read-rows-1k) | 1 000 Positionen mit ihren 16 Spalten | 2,9 | 1,3 | 2,2× |
| [`read.rows.10k`](#queries-read-rows-1k) | 10 000 Positionen mit ihren 16 Spalten | 13,6 | 10,7 | 1,3× |
| **Schwere Abfragen** |  |  |  |  |
| [`read.rows.100k`](#queries-read-rows-1k) | 100 000 Positionen mit ihren 16 Spalten | 118 | 129 | 0,9× |
| [`read.columns.100k`](#queries-read-columns-100k) | 100 000 Positionen mit 3 Spalten | 40,0 | 33,0 | 1,2× |
| [`read.stream.1m`](#queries-read-stream-1m) | 1 000 000 Positionen mit ihren 16 Spalten, in Batches | 1 359 | 956 | 1,4× |
| **Gruppierungen** |  |  |  |  |
| [`group.pricing`](#queries-group-pricing) | Q1 von TPC-H: 10 Summen über 5 900 000 Positionen, in 4 Gruppen | 1 458 | 1 491 | 1,0× |
| [`group.join`](#queries-group-join) | der Umsatz eines Jahres nach Nation des Lieferanten: 5 Tabellen, 5 Gruppen | 2 383 | 2 323 | 1,0× |
| [`group.many`](#queries-group-many) | die Summen der Kunden mit mindestens 10 Bestellungen: rund 77 000 Gruppen | 457 | 466 | 1,0× |
| **Joins** |  |  |  |  |
| [`join.detail`](#queries-join-detail) | 20 000 Positionen mit Spalten aus 6 Tabellen, in flachen Zeilen | 87,8 | 76,2 | 1,2× |
| [`join.filter`](#queries-join-filter) | die Positionen eines Monats, eines Segments und einer Marke: Filter auf anderen Tabellen | 78,4 | 69,4 | 1,1× |
| [`join.top`](#queries-join-top) | Q3 von TPC-H: die 10 noch nicht versandten Bestellungen mit dem höchsten Erlös | 220 | 218 | 1,0× |
| **Includes** |  |  |  |  |
| [`include.one`](#queries-include-one) | 10 000 Bestellungen mit ihrem Kunden | 32,6 | 35,2 | 0,9× |
| [`include.many`](#queries-include-many) | 10 000 Bestellungen mit ihren 40 000 Positionen | 76,6 | 172 | 0,4× |
| [`include.lazy`](#queries-include-lazy) | 500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY) | 6,0 | 106 | 0,1× |
| [`include.lazy.batch`](#queries-include-lazy-batch) | dasselbe, mit den Positionen aller Bestellungen auf einmal angefragt | 7,2 | 7,0 | 1,0× |
| **Includes mit vielen Ebenen** |  |  |  |  |
| [`deep.chain`](#queries-deep-chain) | 10 000 Positionen mit Bestellung, Kunde, Teil und Lieferant, bis zu den Regionen: 4 Ebenen zu eins | 99,8 | 159 | 0,6× |
| [`deep.tree.100`](#queries-deep-tree-100) | 100 Kunden mit Nation, Region, Bestellungen, Positionen, Teilen und Lieferanten: 4 Ebenen, 13 000 Objekte | 33,7 | 79,1 | 0,4× |
| [`deep.tree.1k`](#queries-deep-tree-100) | 1 000 Kunden, derselbe Baum: 130 000 Objekte | 272 | 747 | 0,4× |
| [`deep.five`](#queries-deep-five) | 20 Lieferanten mit ihren 12 000 Positionen, dem Teil, der Bestellung, deren Kunde, Nation und Region: 5 Ebenen | 106 | 246 | 0,4× |

### Viele Aufrufe gleichzeitig {#concurrency}

Aufrufe pro Sekunde einer [Mischung aus 5 kleinen Abfragen](#queries-mix): **mehr ist besser**.

| Aufrufe gleichzeitig | λORM | EF Core |
| ---: | ---: | ---: |
| 1 | 1 866 | 1 300 |
| 8 | 10 038 | 3 294 |
| 32 | 11 243 | 3 218 |
| 128 | 11 072 | 3 267 |

### Roundtrips, CPU und Speicher {#memory}

Einer Ausführung. Die Roundtrips sind die Anfragen an das Gateway, oder die Anweisungen, die das ORM an die Datenbank
sendet. Die CPU, in ms, summiert Programm, Gateway und Datenbank. MB ist der höchste Speicherverbrauch des Programms.
**Überall ist weniger besser.**

| Abfrage | λORM: Roundtrips | EF Core: Roundtrips | λORM: CPU | EF Core: CPU | λORM: MB | EF Core: MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `read.find` | 500 | 500 | 96,6 | 129 | 84 | 125 |
| `read.rows.1k` | 1 | 1 | 3,6 | 3,8 | 78 | 125 |
| `read.rows.10k` | 1 | 1 | 34,1 | 29,7 | 137 | 163 |
| `read.rows.100k` | 1 | 1 | 365 | 305 | 146 | 201 |
| `read.columns.100k` | 1 | 1 | 121 | 90,5 | 90 | 140 |
| `read.stream.1m` | 1 | 1 | 3 447 | 2 829 | 76 | 121 |
| `group.pricing` | 1 | 1 | 4 435 | 4 500 | 57 | 107 |
| `group.join` | 1 | 1 | 2 495 | 2 429 | 57 | 109 |
| `group.many` | 1 | 1 | 1 177 | 1 188 | 88 | 137 |
| `join.detail` | 1 | 1 | 294 | 255 | 113 | 160 |
| `join.filter` | 1 | 1 | 244 | 232 | 80 | 127 |
| `join.top` | 1 | 1 | 633 | 631 | 64 | 109 |
| `include.one` | 1 | 1 | 72,8 | 103 | 128 | 164 |
| `include.many` | 1 | 1 | 207 | 370 | 162 | 173 |
| `include.lazy` | 1 | 504 | 9,8 | 232 | 72 | 146 |
| `include.lazy.batch` | 1 | 2 | 10,6 | 13,7 | 71 | 133 |
| `deep.chain` | 1 | 1 | 188 | 454 | 160 | 188 |
| `deep.tree.100` | 1 | 1 | 59,7 | 176 | 89 | 132 |
| `deep.tree.1k` | 1 | 1 | 679 | 1 768 | 225 | 226 |
| `deep.five` | 1 | 1 | 218 | 499 | 160 | 184 |

## Wie jeder liest {#how}

- **EF Core** liest ohne Tracking (`NoTracking`), mit einem Pool von Kontexten. `Include` holt alles in **einer
  Anweisung mit `JOIN`**, dem Standard: die Spalten des Elternobjekts kommen in jeder Zeile der Liste erneut.
  `include.lazy.batch` nutzt `AsSplitQuery`, also eine Anweisung pro Liste.
- **`include.lazy`** fragt die Positionen jeder Bestellung mit `LoadAsync` an; dafür muss der Kontext die Bestellungen
  verfolgen.
- **Alle Abfragen sind LINQ**, auch die Summen: keine braucht SQL.

## Die Bedingungen {#conditions}

- **Versionen**: LambdaOrm.DataGateway.Client 0.10.0, EF Core 10.0.16 with Npgsql 10.0.4 (.NET 10); Gateway 9.50.0;
  PostgreSQL 17.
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

```csharp
var orders = await client.ExecuteAsync<List<Order>>("Orders.filter(p => p.orderKey <= last)", new Dictionary<string, object?> { ["last"] = 40000 });
```

Die der ORMs sind die des
[Programms](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp/app), ohne das, was es
mit den Zeilen macht. Die Namen (`last`, `from`…) sind die Daten der Abfrage.

### read.find {#queries-read-find}

500 Bestellungen über ihren Schlüssel, je ein Aufruf.

λORM:

```js
Orders.filter(p => p.orderKey == key)
```

EF Core:

```csharp
await db.Orders.SingleAsync(o => o.OrderKey == key);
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

EF Core:

```csharp
await db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(1000).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(100000)
    .Select(l => new LinePrice(l.OrderKey, l.LineNumber, l.ExtendedPrice)).ToListAsync();
```

### read.stream.1m {#queries-read-stream-1m}

1 000 000 Positionen mit ihren 16 Spalten, in Batches.

λORM:

```js
LineItems.sort(p => [p.orderKey, p.lineNumber]).page(1, 1000000)
```

EF Core:

```csharp
await foreach (var line in db.LineItems.OrderBy(l => l.OrderKey).ThenBy(l => l.LineNumber).Take(1000000).AsAsyncEnumerable()) { }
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

EF Core:

```csharp
await db.LineItems.Where(l => l.ShipDate <= until)
    .GroupBy(l => new { l.ReturnFlag, l.LineStatus }).OrderBy(g => g.Key.ReturnFlag).ThenBy(g => g.Key.LineStatus)
    .Select(g => new Pricing(g.Key.ReturnFlag, g.Key.LineStatus, g.Sum(l => l.Quantity), g.Sum(l => l.ExtendedPrice),
        g.Sum(l => l.ExtendedPrice * (1 - l.Discount)), g.Sum(l => l.ExtendedPrice * (1 - l.Discount) * (1 + l.Tax)),
        g.Average(l => l.Quantity), g.Average(l => l.ExtendedPrice), g.Average(l => l.Discount), g.Count())).ToListAsync();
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

EF Core:

```csharp
await db.LineItems
    .Where(l => l.Order.OrderDate >= from && l.Order.OrderDate < until && l.Supplier.Nation.Region.Name == region)
    .GroupBy(l => l.Supplier.Nation.Name).OrderBy(g => g.Key)
    .Select(g => new NationTotal(g.Key, g.Count(), g.Sum(l => l.ExtendedPrice * (1 - l.Discount)))).ToListAsync();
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

EF Core:

```csharp
await db.Orders.GroupBy(o => o.CustKey).Where(g => g.Count() >= least)
    .Select(g => new CustomerTotal(g.Key, g.Count(), g.Sum(o => o.TotalPrice))).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey <= last)
    .Select(l => new LineDetail(l.OrderKey, l.LineNumber, l.Order.OrderDate, l.Order.Customer.Name, l.Order.Customer.Nation.Name,
        l.Part.Name, l.Supplier.Name, l.ExtendedPrice)).ToListAsync();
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

EF Core:

```csharp
await db.LineItems
    .Where(l => l.Order.OrderDate >= from && l.Order.OrderDate < until && l.Order.Customer.MktSegment == segment && l.Part.Brand == brand)
    .Select(l => new LineDetail(/* the same as in join.detail */)).ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.Order.Customer.MktSegment == segment && l.Order.OrderDate < day && l.ShipDate > day)
    .GroupBy(l => new { l.OrderKey, l.Order.OrderDate, l.Order.ShipPriority })
    .Select(g => new { g.Key.OrderKey, g.Key.OrderDate, g.Key.ShipPriority, Revenue = g.Sum(l => l.ExtendedPrice * (1 - l.Discount)) })
    .OrderByDescending(t => t.Revenue).ThenBy(t => t.OrderDate).Take(10)
    .Select(t => new TopOrder(t.OrderKey, t.OrderDate, t.ShipPriority, t.Revenue)).ToListAsync();
```

### include.one {#queries-include-one}

10 000 Bestellungen mit ihrem Kunden.

Daten: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.customer)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.Customer).ToListAsync();
```

### include.many {#queries-include-many}

10 000 Bestellungen mit ihren 40 000 Positionen.

Daten: `last = 40000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.LineItems).ToListAsync();
```

### include.lazy {#queries-include-lazy}

500 Bestellungen, und die Positionen jeder bei Gebrauch (LAZY).

Daten: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
// the lines of each order are asked for when they are used
var orders = await db.Orders.Where(o => o.OrderKey <= last).AsTracking().ToListAsync();
foreach (var order in orders) await db.Entry(order).Collection(o => o.LineItems).LoadAsync();
```

### include.lazy.batch {#queries-include-lazy-batch}

Dasselbe, mit den Positionen aller Bestellungen auf einmal angefragt.

Daten: `last = 2000`.

λORM:

```js
Orders.filter(p => p.orderKey <= last).include(p => p.lineItems)
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey <= last).Include(o => o.LineItems).AsSplitQuery().ToListAsync();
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

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey <= last)
    .Include(l => l.Order.Customer.Nation.Region).Include(l => l.Part).Include(l => l.Supplier.Nation.Region).ToListAsync();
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

EF Core:

```csharp
await db.Customers.Where(c => c.CustKey <= last).Include(c => c.Nation.Region)
    .Include(c => c.Orders).ThenInclude(o => o.LineItems).ThenInclude(l => l.Part)
    .Include(c => c.Orders).ThenInclude(o => o.LineItems).ThenInclude(l => l.Supplier).ToListAsync();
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

EF Core:

```csharp
await db.Suppliers.Where(s => s.SuppKey <= last)
    .Include(s => s.LineItems).ThenInclude(l => l.Part)
    .Include(s => s.LineItems).ThenInclude(l => l.Order.Customer.Nation.Region).ToListAsync();
```

### Die Abfragen der Nebenläufigkeit {#queries-mix}

Jeder Thread oder Task des Programms führt diese fünf nacheinander aus, jedes Mal mit einem anderen Schlüssel.

#### Bestellung mit ihrem Kunden und ihren Positionen

λORM:

```js
Orders.filter(p => p.orderKey == key).include(p => [p.customer, p.lineItems])
```

EF Core:

```csharp
await db.Orders.Where(o => o.OrderKey == key).Include(o => o.Customer).Include(o => o.LineItems).ToListAsync();
```

#### Die letzten 20 Bestellungen eines Kunden

λORM:

```js
Orders.filter(p => p.custKey == key).sort(p => [desc(p.orderDate), p.orderKey]).page(1, 20)
```

EF Core:

```csharp
await db.Orders.Where(o => o.CustKey == key).OrderByDescending(o => o.OrderDate).ThenBy(o => o.OrderKey).Take(20).ToListAsync();
```

#### Summen eines Kunden nach Status

λORM:

```js
Orders
  .filter(p => p.custKey == key)
  .map(p => ({ status: p.orderStatus, orders: count(1), total: sum(p.totalPrice) }))
```

EF Core:

```csharp
await db.Orders.Where(o => o.CustKey == key).GroupBy(o => o.OrderStatus)
    .Select(g => new StatusTotal(g.Key, g.Count(), g.Sum(o => o.TotalPrice))).ToListAsync();
```

#### Positionen einer Bestellung mit dem Namen ihres Teils

λORM:

```js
LineItems
  .filter(p => p.orderKey == key)
  .map(p => ({ lineNumber: p.lineNumber, part: p.part.name, quantity: p.quantity, extendedPrice: p.extendedPrice }))
```

EF Core:

```csharp
await db.LineItems.Where(l => l.OrderKey == key)
    .Select(l => new PartLine(l.LineNumber, l.Part.Name, l.Quantity, l.ExtendedPrice)).ToListAsync();
```

#### Der ganze Baum eines Kunden, 4 Ebenen

λORM:

```js
Customers
  .filter(p => p.custKey == key)
  .include(p => [p.nation.include(n => n.region), p.orders.include(o => o.lineItems.include(l => [l.part, l.supplier]))])
```

EF Core:

```csharp
await db.Customers.Where(c => c.CustKey == key)/* the includes of deep.tree */.ToListAsync();
```

## Ausführen {#run}

Der Test liegt in
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp) und braucht
Docker und Linux:

```sh
cd test/comparison/csharp
./start --wait                 # alles, 12 bis 19 Minuten
./start --only deep --wait     # nur einige Abfragen
```
