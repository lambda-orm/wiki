# Varias fuentes {#multiple-sources}

El mismo dominio, con sus entidades en tres bases de datos de motores distintos. Las consultas y el código de la
aplicación no cambian: la gateway envía cada parte de una consulta a la fuente que tiene su entidad.

## Esquema {#schema}

- `Categories` y `Products` están en la fuente `Catalog`, una base MariaDB que usa el mapping por defecto.
- `Customers` está en la fuente `Crm`, una base PostgreSQL que usa el mapping por defecto.
- `Orders` está en la fuente `Ordering`, una base MongoDB que usa el mapping `mongoDb`.

La `condition` de cada fuente en el stage decide qué entidades guarda.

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

## Consulta {#query}

La consulta de [Una sola fuente](SingleSource.md#query), sin cambios: el mismo `curl`, el mismo `dgw execute`, el mismo
código de cada cliente. El resultado también es el mismo, aunque ahora los datos vienen de tres bases.

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)" --var customerId=CENTC
```

## Dónde se ejecuta cada parte {#plan}

El plan de una consulta dice, sin ejecutarla, qué fuente y qué dialecto ejecutan cada parte, y la sentencia de cada una:

```sh
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)"
```

Aquí los pedidos y sus detalles se leen de MongoDB (`Ordering`), sus productos y categorías de MariaDB (`Catalog`) y sus
clientes de PostgreSQL (`Crm`). Lo mismo por REST es `POST /lab/plan` con el mismo cuerpo que `/execute`
([plan](../data-gateway/Rest.md#plan)), y con un cliente su `plan(query)`.

## Resultado {#result}

El mismo que con [una sola fuente](SingleSource.md#result).

## Labs {#labs}

- [cli/04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query):
  un stage cuyas entidades están en dos bases.
- [cli/06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources):
  este schema, sobre MariaDB, PostgreSQL y MongoDB.
- [cli/07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages):
  varias fuentes y varios stages, el mismo resultado.
