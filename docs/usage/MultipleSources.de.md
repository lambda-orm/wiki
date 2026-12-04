# Mehrere Quellen {#multiple-sources}

## Schema {#schema}

In diesem Fall werden die Entitäten der Domäne in verschiedenen Quellen gespeichert:

- `Categories` und `Products` werden in der Quelle `Catalog` gespeichert, einer MySQL-Datenbank, die das Standard-Mapping verwendet.
- `Customers` wird in der Quelle `Crm` gespeichert, einer PostgreSQL-Datenbank, die das Standard-Mapping verwendet.
- `Orders` wird in der Quelle `Ordering` gespeichert, einer MongoDB-Datenbank, die das Mapping `mongoDb` verwendet.

Die `condition` jeder Quelle im Stage legt fest, welche Entitäten sie speichert.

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
  - name: mongoDb
    extends: default
  sources:
  - name: Catalog      
    dialect: MySQL
    mapping: default
    connection: ${CNN_MYSQL}      
  - name: Crm    
    dialect: PostgreSQL
    mapping: default
    connection: ${CNN_POSTGRES}
  - name: Ordering
    dialect: MongoDB
    mapping: mongoDb      
    connection: ${CNN_MONGODB}    
  stages:
  - name: default
    sources:
    - name: Catalog
      condition: entity.in(["Categories","Products"])
    - name: Crm
      condition: entity.in(["Address","Customers"])
    - name: Ordering
      condition: entity.in(["Orders","Orders.details"])
```

## Abfrage {#query}

Diesmal wird die Abfrage über die [CLI](../cli/Commands/Execute.md) ausgeführt. Der Code ändert sich mit der
Infrastruktur nicht, und das Ergebnis ist dasselbe wie im vorherigen Fall, obwohl die Daten nun aus drei Datenbanken stammen.

```sh
lambdaorm execute -e ".env" -q "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)" -d "{\"customerId\": \"CENTC\"}"
```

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

[Das vollständige Lab ansehen](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/cli/06-northwind-multiples-datasources)
