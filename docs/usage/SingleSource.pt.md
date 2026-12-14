# Fonte única {#single-source}

A infraestrutura mais simples: todo o domínio em um banco de dados, servido por um Data Gateway.

## Esquema {#schema}

O domínio tem cinco entidades: `Categories`, `Customers`, `Products`, `Orders` e `Orders.details`, onde `Orders` é uma
entidade composta pelos pedidos e seus detalhes. A infraestrutura tem um único stage com uma única fonte, `Ordering`,
um banco de dados MySQL que usa o mapping padrão.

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

O gateway serve este schema como em [Uso](Usage.md#run-the-gateway): os exemplos chamam o schema `lab` em
`http://localhost:9291/lab`, com a API key de `LAB_API_KEY`.

## Consulta {#query}

A consulta obtém um pedido de um cliente, com seus detalhes. A consulta é o mesmo texto do λORM, venha de onde vier;
só muda a chamada.

Com a [API REST](../data-gateway/Rest.md#execute):

```sh
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)", "data": {"customerId": "CENTC"}}'
```

Com o [dgw](../clients/cli/index.md):

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)" --var customerId=CENTC
```

Com o [cliente de Node.js](../clients/node/index.md):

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

Com o [cliente de Java](../clients/java/index.md):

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

Os clientes de [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) e
[Rust](../clients/rust/index.md) fazem o mesmo com seu `execute`.

## Resultado {#result}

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

- [cli/05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind): o Northwind em
  um banco de dados, com consultas pelo `dgw`.
- Os labs `01-basic` e `02-queries` de cada cliente, por exemplo
  [node/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) e
  [java/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries). Veja [Labs](../labs/index.md).
