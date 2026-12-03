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

Seite und Seitengröße können Variablen sein: `.page(page, size)` mit `{ page: 2, size: 20 }` in den Daten. Die Anweisung wird einmal kompiliert, und jede Ausführung schreibt die Zahlen ihrer Daten hinein; deshalb zeigt `orm.plan` an ihrer Stelle eine Markierung (`LIMIT ⟦page:offset:page:size⟧,⟦page:records:page:size⟧`). Ein Wert, der keine ganze Zahl ist, ist ein Fehler und nie Teil der Anweisung (seit `@lambdaorm/lib` 6.1.0).

## Null- und leere Werte {#null-and-empty-values}

Seit `@lambdaorm/lib` 5.0.0 liefert ein Lesevorgang die Eigenschaften, deren Wert `null`, eine leere Zeichenfolge `""`
oder ein leeres Array `[]` ist, nicht zurück, auch nicht in den Zeilen seiner Includes, um weniger Daten
zurückzugeben. Zwei Optionen behalten sie:

| Option | Behält die Eigenschaften mit dem Wert |
|--------|---------------------------------------|
| `includeNull` | `null` |
| `includeEmpty` | `""` oder `[]` |

```ts
await orm.execute('Customers.map(p => [p.id, p.name, p.phone])', {})
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste" }]                   phone is null
await orm.execute('Customers.map(p => [p.id, p.name, p.phone])', {}, { includeNull: true })
// [{ "id": "ALFKI", "name": "Alfreds Futterkiste", "phone": null }]
```

Es sind Optionen von `orm.execute`, von `tr.execute` in einer [Transaktion](../usage/Transaction.md) und von
`executeList`. Nur Eigenschaften werden weggelassen: die Elemente eines Arrays bleiben, wie sie sind. Ein
Schreibvorgang gibt zurück, was er vorher zurückgab.

## Verwendung {#usage}

Dieselbe Abfrage mit dem Mindestpreis als Parameter (`minPrice`), auf drei Arten ausgeführt.

### Node {#node}

Mit der Bibliothek [`@lambdaorm/lib`](../usage/Usage.md):

```typescript
import { orm } from '@lambdaorm/lib'
import { Products } from './domain/model' // model generated by `lambdaorm build`

(async () => {
	try {
		await orm.init('./lambdaORM.yaml')
		// products with a price greater than minPrice, with their category, first page of 10
		const query = (minPrice: number) => Products
			.filter(p => p.price > minPrice)
			.map(p => ({ name: p.name, category: p.category.name }))
			.sort(p => p.category)
			.page(1, 10)
		const result = await orm.execute(query, { minPrice: 10 })
		console.log(JSON.stringify(result, null, 2))
	} catch (error: any) {
		console.error(error.stack)
	} finally {
		// releases the connections
		await orm.end()
	}
})()
```

### CLI {#cli}

Mit der [CLI](../cli/index.md) `@lambdaorm/cli`:

```sh
lambdaorm execute -q "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)" -d "{\"minPrice\":10}"
```

### Data Gateway {#data-gateway}

Über die [REST API](../data-gateway/Rest.md) des [Data Gateway](../data-gateway/index.md):

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p=>p.price>minPrice).map(p=>({name:p.name,category:p.category.name})).sort(p=>p.category).page(1,10)", "data": {"minPrice": 10}}'
```
