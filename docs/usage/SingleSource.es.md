# Una sola fuente {#single-source}

La infraestructura más simple: todo el dominio en una base de datos, servido por una Data Gateway.

## Esquema {#schema}

El dominio tiene cinco entidades: `Categories`, `Customers`, `Products`, `Orders` y `Orders.details`, donde `Orders` es
una entidad compuesta por los pedidos y sus detalles. La infraestructura tiene un único stage con una única fuente,
`Ordering`, una base de datos MySQL que usa el mapping por defecto.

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

La gateway sirve este schema como en [Uso](Usage.md#run-the-gateway): los ejemplos llaman al schema `lab` en
`http://localhost:9291/lab`, con la API key de `LAB_API_KEY`.

## Consulta {#query}

La consulta obtiene un pedido de un cliente, con sus detalles. La consulta es el mismo texto de λORM venga de donde
venga; solo cambia la llamada.

Con la [API REST](../data-gateway/Rest.md#execute):

```sh
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)", "data": {"customerId": "CENTC"}}'
```

Con [dgw](../clients/cli/index.md):

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)" --var customerId=CENTC
```

Con el [cliente de Node.js](../clients/node/index.md):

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

Con el [cliente de Java](../clients/java/index.md):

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

Los clientes de [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) y
[Rust](../clients/rust/index.md) hacen lo mismo con su `execute`.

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

- [cli/05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind): Northwind en una
  base de datos, con consultas desde `dgw`.
- Los labs `01-basic` y `02-queries` de cada cliente, por ejemplo
  [node/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) y
  [java/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries). Ver [Labs](../labs/index.md).
