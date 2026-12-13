# Mehrere Quellen {#multiple-sources}

Dieselbe Domäne, ihre Entitäten in drei Datenbanken verschiedener Engines. Die Abfragen und der Code der Anwendung
ändern sich nicht: Das Gateway schickt jeden Teil einer Abfrage an die Quelle, die seine Entität hat.

## Schema {#schema}

- `Categories` und `Products` liegen in der Quelle `Catalog`, einer MariaDB-Datenbank mit dem Standard-Mapping.
- `Customers` liegt in der Quelle `Crm`, einer PostgreSQL-Datenbank mit dem Standard-Mapping.
- `Orders` liegt in der Quelle `Ordering`, einer MongoDB-Datenbank mit dem Mapping `mongoDb`.

Die `condition` jeder Quelle in der Stage entscheidet, welche Entitäten sie speichert.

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
    dialect: MariaDB
    mapping: default
    connection: ${CNN_MARIADB}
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

Die Abfrage aus [Einzelne Quelle](SingleSource.md#query), unverändert: derselbe `curl`, dasselbe `dgw execute`, derselbe
Code jedes Clients. Auch das Ergebnis ist dasselbe, obwohl die Daten jetzt aus drei Datenbanken kommen.

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)" --var customerId=CENTC
```

## Wo jeder Teil läuft {#plan}

Der Plan einer Abfrage sagt, ohne sie auszuführen, welche Quelle und welcher Dialekt jeden Teil ausführen, und die
Anweisung jedes Teils:

```sh
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)"
```

Hier werden die Bestellungen und ihre Positionen aus MongoDB (`Ordering`) gelesen, ihre Produkte und Kategorien aus
MariaDB (`Catalog`) und ihre Kunden aus PostgreSQL (`Crm`). Dasselbe über REST ist `POST /lab/plan` mit demselben Body
wie `/execute` ([plan](../data-gateway/Rest.md#plan)), und mit einem Client sein `plan(query)`.

## Ergebnis {#result}

Dasselbe wie mit [einer einzelnen Quelle](SingleSource.md#result).

## Labs {#labs}

- [cli/04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query):
  eine Stage, deren Entitäten in zwei Datenbanken liegen.
- [cli/06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources):
  dieses Schema auf MariaDB, PostgreSQL und MongoDB.
- [cli/07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages):
  mehrere Quellen und mehrere Stages, dasselbe Ergebnis.
