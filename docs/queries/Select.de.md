# Select {#select}

Diese Seite zeigt, wie Sie Datensätze lesen: alle Eigenschaften einer Entität oder nur einige davon, den ersten oder letzten Datensatz, eindeutige Werte und Paginierung. Das gezeigte SQL ist das für MySQL erzeugte.

Jede Abfrage beruht auf dem Schema, aus dem λORM die Eigenschaften jeder Entität, ihren Primärschlüssel, ihre Indizes, Beziehungen und Constraints kennt. Deshalb müssen Sie die Eigenschaften nicht aufzählen, um alle Eigenschaften einer Entität zu lesen.

## Alle Eigenschaften einer Entität {#all-the-properties-of-an-entity}

Liest alle Eigenschaften aller Produkte.

**Lambda:**

```typescript
Products
```

**SQL-Ergebnis:**

```sql
SELECT
    p.ProductID AS id,
    p.ProductName AS name,
    p.SupplierID AS supplierId,
    p.CategoryID AS categoryId,
    p.QuantityPerUnit AS quantity,
    p.UnitPrice AS price,
    p.UnitsInStock AS inStock,
    p.UnitsOnOrder AS onOrder,
    p.ReorderLevel AS reorderLevel,
    p.Discontinued AS discontinued
FROM Products p
```

## Eine Eigenschaft {#one-property}

Liest nur den Namen jedes Produkts.

**Lambda:**

```typescript
Products.map(p => p.name)
```

**SQL-Ergebnis:**

```sql
SELECT p.ProductName AS name FROM Products p
```

## Erster Datensatz {#first}

Liest das erste Produkt, sortiert nach seinem Primärschlüssel.

**Lambda:**

```typescript
Products.first()
```

**SQL-Ergebnis:**

```sql
SELECT
    p.ProductID AS id,
    p.ProductName AS name,
    p.SupplierID AS supplierId,
    p.CategoryID AS categoryId,
    p.QuantityPerUnit AS quantity,
    p.UnitPrice AS price,
    p.UnitsInStock AS inStock,
    p.UnitsOnOrder AS onOrder,
    p.ReorderLevel AS reorderLevel,
    p.Discontinued AS discontinued
FROM Products p
ORDER BY p.ProductID asc
LIMIT 0,1
```

`first` kann, wie `map`, auch die zurückzugebenden Eigenschaften erhalten: `Products.first(p => ({ name: p.name, price: p.price }))`. In diesem Fall werden die Datensätze nach der ersten zurückgegebenen Eigenschaft sortiert.

## Letzter Datensatz {#last}

Liest das letzte Produkt, sortiert nach seinem Primärschlüssel.

**Lambda:**

```typescript
Products.last()
```

**SQL-Ergebnis:**

```sql
SELECT
    p.ProductID AS id,
    p.ProductName AS name,
    p.SupplierID AS supplierId,
    p.CategoryID AS categoryId,
    p.QuantityPerUnit AS quantity,
    p.UnitPrice AS price,
    p.UnitsInStock AS inStock,
    p.UnitsOnOrder AS onOrder,
    p.ReorderLevel AS reorderLevel,
    p.Discontinued AS discontinued
FROM Products p
ORDER BY p.ProductID desc
LIMIT 0,1
```

## Distinct {#distinct}

Liest die eindeutigen Kombinationen aus Menge pro Einheit und Kategoriename, sortiert nach Kategorie. Der Kategoriename stammt aus der Beziehung `category`, daher fügt λORM den Join hinzu (siehe [Join](Join.md)).

**Lambda:**

```typescript
Products
	.distinct(p => ({ quantity: p.quantity, category: p.category.name }))
	.sort(p => p.category)
```

**SQL-Ergebnis:**

```sql
SELECT DISTINCT p.QuantityPerUnit AS quantity, c.CategoryName AS category
FROM Products p
INNER JOIN Categories c ON c.CategoryID = p.CategoryID
ORDER BY category asc
```

## Paginierung {#pagination}

Liest Name und Kategorie der Produkte mit einem Preis über 10, sortiert nach Kategorie, und gibt die erste Seite mit 10 Datensätzen zurück.

**Lambda:**

```typescript
Products
	.filter(p => p.price > 10)
	.map(p => ({ name: p.name, category: p.category.name }))
	.sort(p => p.category)
	.page(1, 10)
```

**SQL-Ergebnis:**

```sql
SELECT p.ProductName AS name, c.CategoryName AS category
FROM Products p
INNER JOIN Categories c ON c.CategoryID = p.CategoryID
WHERE p.UnitPrice > 10
ORDER BY category asc
LIMIT 0,10
```

`page(page, records)` erhält die Seitennummer (beginnend bei 1) und die Anzahl der Datensätze pro Seite. Wie die Seite ausgedrückt wird, hängt vom Dialekt ab: `LIMIT` auf MySQL, `OFFSET … FETCH NEXT … ROWS ONLY` auf Oracle und so weiter.

Seite und Seitengröße können Variablen sein: `.page(page, size)` mit `{ page: 2, size: 20 }` in den Daten. Die Anweisung wird einmal kompiliert, und jede Ausführung schreibt die Zahlen ihrer Daten hinein; deshalb zeigt der [Plan](Metadata.md) an ihrer Stelle eine Markierung (`LIMIT ⟦page:offset:page:size⟧,⟦page:records:page:size⟧`). Ein Wert, der keine ganze Zahl ist, ist ein Fehler und nie Teil der Anweisung.

## Null- und leere Werte {#null-and-empty-values}

Ein Lesevorgang liefert die Eigenschaften, deren Wert `null`, eine leere Zeichenfolge `""` oder ein leeres Array `[]`
ist, nicht zurück, auch nicht in den Zeilen seiner Includes, um weniger Daten zurückzugeben. Zwei Optionen behalten sie:

| Option | Behält die Eigenschaften mit dem Wert |
|--------|---------------------------------------|
| `includeNull` | `null` |
| `includeEmpty` | `""` oder `[]` |

```ts
await gateway.execute('Customers.map(p => [p.id, p.name, p.phone])', {})
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste" }]                   phone is null
await gateway.execute('Customers.map(p => [p.id, p.name, p.phone])', {}, { includeNull: true })
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste", "phone": null }]
```

```sh
dgw x 'Customers.map(p => [p.id, p.name, p.phone])' --include-null
```

Es sind Optionen jeder Abfrage: von `execute`, von `execute` in einer [Transaktion](../usage/Transaction.md) und der
Repositories. Nur Eigenschaften werden weggelassen: die Elemente eines Arrays bleiben, wie sie sind. Ein
Schreibvorgang gibt zurück, was er vorher zurückgab.

## Große Lesevorgänge {#large-reads}

Zwei Wege verhindern, dass ein Lesevorgang mehr holt, als das Gateway oder die Anwendung halten kann. Siehe
[Performance](../Performance.md#memory-bounded-by-design).

### Höchstens maxRows Zeilen {#at-most-maxrows-rows}

```ts
await gateway.execute('Customers.filter(p => p.country == country)', { country: 'USA' }, { maxRows: 1000 })
// TooManyRowsError: Customers gives more than 1000 rows (maxRows): filter it or ask for a page
```

`maxRows` gilt für jeden Lesevorgang. Ein Lesevorgang ohne Seite läuft mit `.page(1, maxRows + 1)`, sodass die
Datenbank höchstens eine Zeile mehr liefert und λORM nichts darüber hinaus aufbaut: Mehr als `maxRows` Zeilen sind ein
`TooManyRowsError`, nie ein stillschweigendes Abschneiden. `first`, `last` und eine Seite von höchstens `maxRows`
Zeilen laufen unverändert; eine größere Seite oder eine aus Variablen wird nach dem Lesen geprüft. Die Zeilen der
Includes werden nicht gezählt, Schreibvorgänge werden nicht begrenzt, und ohne `maxRows` ändert sich nichts. Das
Gateway wendet außerdem das `maxRows` der [Rolle](../data-gateway/Security.md#roles) jeder Anfrage an: Der kleinere
der beiden Werte gilt.

### In Batches: Streaming {#in-batches-executestream}

```ts
for await (const order of gateway.stream('Orders.filter(p => p.status == status).include(p => p.lines)', { status: 'new' }, { batchSize: 500 })) {
	await send(order)
}
```

```sh
dgw stream 'Orders.filter(p => p.status == status).include(p => p.lines)' -v status=new --batch-size 500 > orders.ndjson
```

Ein Lesevorgang im Streaming liefert seine Zeilen, während das Gateway sie liest, in Batches von höchstens `batchSize`
(standardmäßig 1.000), jeden so, wie `execute` ihn beantworten würde (mit seinen Includes, ohne die leeren
Eigenschaften); so hält weder das Gateway noch die Anwendung das ganze Ergebnis. Über REST ist es
[`POST /execute`](../data-gateway/Rest.md) mit `Accept: application/x-ndjson`, eine Zeile pro Zeile der Antwort; die
Clients haben `stream`, dgw hat `dgw stream`.

| Engine | Wie das Gateway sie liest |
| --- | --- |
| PostgreSQL | ein Cursor der Datenbank: `DECLARE … NO SCROLL CURSOR` und `FETCH`, ein Batch nach dem anderen |
| MySQL, MariaDB, SQL Server, Oracle, MongoDB, SQLite, Http, Grpc | der Lesevorgang erfolgt vollständig und wird in Batches geliefert |

- Das Beenden des Lesevorgangs (`break` in der Schleife, das Schließen der Verbindung) beendet ihn im Gateway und
  schließt den Cursor.
- Ein Schreibvorgang ist ein Fehler, ebenso eine quellübergreifende Abfrage oder eine mit einer Transformation (sie
  werden im Speicher gelöst: Verwenden Sie `execute`). Mit `maxRows` ist eine Zeile mehr ein `TooManyRowsError`.
- Die [Listener](../schema/SchemaExample-Listener.md) von Lesevorgängen führen `before` zu Beginn und `after` am Ende
  aus, auch wenn er beendet wird (`result` ohne die Zeilen). Mit [Traces](../schema/Observability.md) enthält ein Span
  `lambdaorm.executeStream` die Anweisungen seiner Batches.

## Der Trace einer Ausführung {#the-trace-of-an-execution}

Mit `options.trace: true` liefert `execute` auch, was λORM dafür getan hat, als Baum von Spans mit ihren Zeiten: den
Ausdruck, seine Kompilierung, die Verbindungen, die es genommen hat, jede Anweisung, die es an eine Quelle geschickt
hat, mit ihren Includes, die Transaktionen und, beim Streaming, den Cursor und jeden Batch. Er ist für den, der die
Abfrage ausführt (die IDE, jemand, der sie debuggt), nicht für einen Collector: Er braucht keine
[Observability](../schema/Observability.md). Ohne `options.trace` ändert sich nichts, und es kostet nichts.

```sh
curl -s -X POST http://localhost:8080/northwind/execute -H 'Content-Type: application/json' -H "X-Api-Key: $GATEWAY_KEY" \
  -d '{"query": "Orders.filter(p => p.id == id).include(p => p.details)", "data": {"id": 10248}, "options": {"trace": true}}'
```

Die Antwort ist `{ result, trace }` statt des Ergebnisses; schlägt die Abfrage fehl, steht der Trace in
`details.trace` des Fehlers. Jeder Span hat `id`, `parent` (der Span, in dem er lief; keiner bei der Wurzel), `name`,
`startMs` (seit dem Start des Traces), `durationMs`, `attributes` und, wenn er fehlschlug, `error`. Für die Abfrage oben
(Zeiten und IDs variieren):

```json
[
  { "id": 1, "name": "execute", "startMs": 0, "durationMs": 3.9,
    "attributes": { "expression": "Orders.filter(p => p.id == id).include(p => p.details)", "stage": "default", "view": "default.owner", "rows": 1 } },
  { "id": 2, "parent": 1, "name": "compile", "startMs": 0.1, "durationMs": 0.4,
    "attributes": { "cacheHit": true, "entity": "Orders", "action": "select" } },
  { "id": 3, "parent": 1, "name": "sentence", "startMs": 0.5, "durationMs": 2.9,
    "attributes": { "entity": "Orders", "action": "select", "source": "Northwind", "dialect": "PostgreSQL",
                    "sentence": "SELECT … FROM Orders o WHERE o.OrderID = $1 ", "parameters": { "id": 10248 }, "rows": 1 } },
  { "id": 4, "parent": 3, "name": "connection", "startMs": 0.6, "durationMs": 0.2, "attributes": { "source": "Northwind" } },
  { "id": 5, "parent": 3, "name": "includes", "startMs": 1.6, "durationMs": 2.0,
    "attributes": { "includes": ["details"], "parents": 1, "mode": "sequential" } },
  { "id": 6, "parent": 5, "name": "sentence", "startMs": 1.7, "durationMs": 1.8,
    "attributes": { "entity": "Orders.details", "action": "select", "source": "Northwind", "dialect": "PostgreSQL",
                    "sentence": "SELECT … FROM \"Order Details\" o1 WHERE o1.OrderID IN ($1) ", "rows": 3 } }
]
```

| Span | Was | Attribute |
| --- | --- | --- |
| `execute` | der Ausdruck (einer in einem anderen, wenn λORM zuerst eine andere Quelle auflöst) | `expression`, `stage`, `view`, `rows` |
| `compile` | die Kompilierung, oder die kompilierte Abfrage aus dem Cache | `cacheHit`, `entity`, `action` |
| `connection` | eine Verbindung des Pools (ihre Zeit ist die Wartezeit) | `source`, `parallel` |
| `sentence` | eine Anweisung an eine Quelle (mit ihren Includes darin) | `entity`, `action`, `source`, `dialect`, `sentence`, `parameters`, `rows` |
| `includes` | die Includes der Zeilen einer Ebene | `includes`, `parents`, `mode` (`spread`, `parallel`, `sequential`) |
| `transaction` | eine Transaktion | `result` |
| `cursor`, `fetch` | der Cursor eines Lesevorgangs im Streaming und jeder Batch | `cursor`, `size`, `rows` |

Von einer langen Liste von `parameters` behält der Trace die ersten 20 Werte und wie viele mehr; von einem Text die
ersten 200 Zeichen. Ein Lesevorgang im [Streaming](#in-batches-executestream) liefert den Trace live, während er
geschieht: über REST als Zeilen `{"@trace": event}` zwischen den Zeilen, über WebSocket als Benachrichtigungen
`query.trace` (`{ id, event }`). Ein Ereignis ist der Start eines Spans (`"event": "start"` und der Span) oder sein Ende
(`"event": "end"`, seine `id`, `durationMs`, die am Ende bekannten Attribute und sein `error`):

```text
{"@trace":{"event":"start","id":1,"name":"execute","startMs":0,"attributes":{…}}}
{"@trace":{"event":"start","id":3,"parent":1,"name":"sentence","startMs":0.5,"attributes":{…}}}
{"id":10248,…}
{"@trace":{"event":"end","id":3,"durationMs":2.9,"attributes":{"rows":1}}}
```

## Verwendung {#usage}

Dieselbe Abfrage, mit dem Mindestpreis als Variable (`minPrice`), auf drei Arten ausgeführt.

### Node {#node}

Mit dem [Node-Client](../clients/node/index.md):

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'
import { Products } from './domain/model' // model generated by `dgw build`

declare const minPrice: number

(async () => {
	const gateway = await connect('http://localhost:8080/northwind', { apiKey: process.env.GATEWAY_KEY })
	try {
		// products with a price greater than minPrice, with their category, first page of 10
		const query = () => Products
			.filter(p => p.price > minPrice)
			.map(p => ({ name: p.name, category: p.category.name }))
			.sort(p => p.category)
			.page(1, 10)
		const result = await gateway.execute(query, { minPrice: 10 })
		console.log(JSON.stringify(result, null, 2))
	} catch (error: any) {
		console.error(error.stack)
	} finally {
		// closes the connection
		await gateway.close()
	}
})()
```

### CLI {#cli}

Mit [dgw](../clients/cli/index.md):

```sh
dgw x 'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, category: p.category.name })).sort(p => p.category).page(1, 10)' -v minPrice=10 -o table
```

### REST {#rest}

Über die [REST-API](../data-gateway/Rest.md) des Gateways:

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)", "data": {"minPrice": 10}}'
```
