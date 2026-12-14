# Einzelne Quelle {#single-source}

Die einfachste Infrastruktur: die ganze Domäne in einer Datenbank, bereitgestellt von einem Data Gateway.

## Schema {#schema}

Die Domäne hat fünf Entitäten: `Categories`, `Customers`, `Products`, `Orders` und `Orders.details`, wobei `Orders` eine
zusammengesetzte Entität aus den Bestellungen und ihren Positionen ist. Die Infrastruktur hat eine einzige Stage mit einer
einzigen Quelle, `Ordering`, einer MySQL-Datenbank mit dem Standard-Mapping.

```yaml
domain:
  entities:
  - name: Categories
  - name: Customers
  - name: Products
  - name: Orders
  - name: Orders.details
infrastructure:
  mappings:
  - name: default
  sources:
    - name: Ordering
      mapping: default
      dialect: MySQL
      connection: ${CNN_MYSQL}
  stages:
  - name: default
    sources:
      - name: Ordering
```

Das Gateway stellt dieses Schema wie unter [Verwendung](Usage.md#run-the-gateway) bereit: Die Beispiele rufen das Schema
`lab` unter `http://localhost:9291/lab` auf, mit dem API-Schlüssel aus `LAB_API_KEY`.

## Abfrage {#query}

Die Abfrage liefert eine Bestellung eines Kunden mit ihren Positionen. Die Abfrage ist derselbe λORM-Text, woher sie
auch kommt; nur der Aufruf ändert sich.

Mit der [REST-API](../data-gateway/Rest.md#execute):

```sh
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)", "data": {"customerId": "CENTC"}}'
```

Mit [dgw](../clients/cli/index.md):

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)" --var customerId=CENTC
```

Mit dem [Node.js-Client](../clients/node/index.md):

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'

const query = `Orders.filter(p => p.customerId == customerId)
  .include(p => [
    p.customer.map(p => p.name),
    p.details
      .include(p => p.product
        .include(p => p.category.map(p => p.name))
        .map(p => p.name))
      .map(p => [p.quantity, p.unitPrice])
  ])
  .page(1, 1)`

const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
try {
  const result = await gateway.execute(query, { customerId: 'CENTC' })
  console.log(JSON.stringify(result, null, 2))
} finally {
  await gateway.close()
}
```

Mit dem [Java-Client](../clients/java/index.md):

```java
String query = "Orders.filter(p => p.customerId == customerId)"
	+ ".include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name))"
	+ ".map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1, 1)";
GatewayOptions options = GatewayOptions.builder().apiKey(System.getenv("LAB_API_KEY")).build();
try (GatewayClient gateway = GatewayClient.connect("http://localhost:9291/lab", options)) {
	JsonNode result = gateway.execute(query, Map.of("customerId", "CENTC"), null);
	System.out.println(result.toPrettyString());
}
```

Die Clients für [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) und
[Rust](../clients/rust/index.md) machen dasselbe mit ihrem `execute`.

## Ergebnis {#result}

```json
[
  {
    "id": 12,
    "customerId": "CENTC",
    "orderDate": "1996-07-18T00:00:00.000Z",
    "customer": {
      "name": "Centro comercial Moctezuma"
    },
    "details": [
      {
        "quantity": 10,
        "unitPrice": 8,
        "product": {
          "name": "Sir Rodney's Scones",
          "category": {
            "name": "Confections"
          }
        }
      },
      {
        "quantity": 1,
        "unitPrice": 20.8,
        "product": {
          "name": "Gravad lax",
          "category": {
            "name": "Seafood"
          }
        }
      }
    ]
  }
]
```

## Labs {#labs}

- [cli/05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind): Northwind in
  einer Datenbank, mit Abfragen über `dgw`.
- Die Labs `01-basic` und `02-queries` jedes Clients, zum Beispiel
  [node/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) und
  [java/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries). Siehe [Labs](../labs/index.md).
