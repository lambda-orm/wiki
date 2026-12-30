# Repositories {#repositories}

Ein Repository gehört zu einer Entität und hat Methoden, um sie abzufragen und zu ändern, ohne die ganze Abfrage zu
schreiben. Jede Methode ist eine λORM-Abfrage, die das Gateway mit den Berechtigungen der Anmeldedaten ausführt.

## Repositories erzeugen {#generating-repositories}

[`dgw build`](../clients/cli/index.md) holt vom Gateway den Code des Schemas in der Sprache eines Clients: das Modell (eine
Klasse oder ein Struct pro Entität) und ein Repository pro Entität.

```sh
dgw build --out src/northwind/domain                                   # Node.js: model.ts, repositoryProduct.ts, …
dgw build -l java --out src/main/java/northwind/domain                 # Java: Product.java, ProductRepository.java, …
dgw build -l csharp --out Domain                                       # also kotlin, python, go, rust
```

Das Modell wird bei jedem Build neu geschrieben; ein Repository gehört Ihnen, sobald es geschrieben ist (mit `--write`
legt das Gateway sie auch im Workspace ab und schreibt ein Repository nur, wenn es noch nicht da ist), Sie können ihm
also eigene Methoden hinzufügen. In Node.js:

```typescript
import { Repository, DataGatewayClient, RepositoryOptions } from '@lambdaorm/data-gateway-client-node'
import { Product, QryProduct } from './model'
export class ProductRepository extends Repository<Product, QryProduct> {
	constructor (client: DataGatewayClient, options: RepositoryOptions = {}) {
		super('Products', client, options)
	}
	// Add your code here
}
```

Die Optionen eines Repositorys sind die `stage` und die [View](../schema/Views.md) seiner Abfragen. Mit
`dgw build --view <view.rolle>` ist der Code der dieser [Rolle](../schema/Roles.md): die Entitäten, die sie sieht, und
die View als Standard jedes Konstruktors; das Repository einer Entität, die die Rolle nur liest, ist ein
`ReadRepository` (`list`, `distinct`, `first`, `last`, `query`), und das einer, die sie nur schreibt, ein
`WriteRepository` (`insert`, `bulkInsert`, `update`, `delete`).

## Beispiel {#example}

In Node.js das Repository auf der Verbindung zum Gateway; die Lambdas sind durch das Modell typisiert, und die Namen
darin, die nicht zur Entität gehören (`country`), sind Variablen, deren Werte in den Daten stehen:

```typescript
import { connect, max, desc } from '@lambdaorm/data-gateway-client-node'
import { ProductRepository } from './northwind/domain/repositoryProduct'

declare const country: string

const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
try {
	const products = new ProductRepository(client)
	const result = await products.query()
		.filter(p => (p.price > 5 && p.supplier.country == country) || (p.inStock < 3))
		.having(p => max(p.price) > 50)
		.map(p => ({ category: p.category.name, largestPrice: max(p.price) }))
		.sort(p => desc(p.largestPrice))
		.execute({ country: 'USA' })
	console.log(JSON.stringify(result, null, 2))
} finally {
	await client.close()
}
```

In Java lesen die Repositories von `dgw build -l java` die Zeilen in die Klassen des Modells:

```java
try (GatewayClient client = GatewayClient.connect("http://localhost:9291/lab", options)) {
	CountryRepository countries = new CountryRepository(client);
	countries.insert(new Country().setName("Argentina").setIso3("ARG"), "p => p.states");
	Country argentina = countries.query().filter("p => p.iso3 == iso3").include("p => p.states").first(Map.of("iso3", "ARG"));
	argentina.setName("Argentina!");
	countries.update(argentina);
	List<Country> all = countries.list();
}
```

Die Repositories für [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) und
[Rust](../clients/rust/index.md) haben dieselben Methoden, mit den Namen ihrer Sprache. Eine Abfrage eines Repositorys kann
auch mit dem Metamodell der Entität geschrieben werden, vom Compiler geprüft: siehe
[Typisierte Abfragen](TypedQueries.md).

## Methoden {#methods}

| Methode | Beschreibung |
| :-- | :-- |
| `insert(entity, include?)` | Fügt einen Datensatz ein (und mit `include` seine verbundenen Datensätze). |
| `bulkInsert(entities, include?)` | Fügt mehrere Datensätze ein. |
| `update(entity, include?)` | Aktualisiert einen Datensatz. |
| `updateAll(data, map, filter?, include?)` | Aktualisiert alle Datensätze, die den Filter erfüllen (oder alle der Entität). |
| `merge(entity, include?)` | Fügt einen Datensatz ein oder aktualisiert ihn. |
| `upsert(entity, include?)` | Fügt einen Datensatz ein oder aktualisiert ihn, wenn einer mit demselben Primärschlüssel existiert ([Upsert](../queries/Insert.md#upsert)). |
| `bulkMerge(entities, include?)` | Fügt mehrere Datensätze ein oder aktualisiert sie. |
| `delete(entity, include?)` | Löscht einen Datensatz. |
| `bulkDelete(entities, include?)` | Löscht mehrere Datensätze über ihren Primärschlüssel und gibt zurück, wie viele ([bulkDelete](../queries/Delete.md#delete-a-list)). |
| `deleteAll(data, filter?, include?)` | Löscht alle Datensätze, die den Filter erfüllen (oder alle der Entität). |
| `list(data, filter?, include?)` | Gibt die Datensätze zurück, die den Filter erfüllen. |
| `distinct(data, filter?, include?)` | Gibt die verschiedenen Datensätze zurück, die den Filter erfüllen. |
| `first(data, filter?, include?)` | Gibt den ersten Datensatz zurück, oder `null`. |
| `last(data, filter?, include?)` | Gibt den letzten Datensatz zurück, oder `null`. |
| `query()` | Beginnt eine Abfrage auf der Entität (`filter`, `include`, `having`, `map`, `sort`, `page`, …), ausgeführt mit `execute(data)`. |
| `execute(query, data?)` | Führt einen an die Entität angehängten Abfragetext aus, zum Beispiel `.filter(p => p.id == id)`. |

`data` enthält die Werte der Variablen, die `filter` und `map` verwenden. Das sind die Namen von Node.js; in Java ist ein
Filter oder ein Include ein Text (`"p => p.iso3 == iso3"`), und jede Client-Seite hat ihre eigenen.

## Labs {#labs}

- `03-repository`: eine Entität mit ihren Beziehungen mit einem Repository einfügen, lesen, ändern und löschen.
- `04-repository-query`: Abfragen, die aus einem Repository Klausel für Klausel gebaut werden.

Beide in jedem Client: zum Beispiel [node/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository),
[java/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) und
[node/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query).
Siehe [Labs](../labs/index.md#clients).
