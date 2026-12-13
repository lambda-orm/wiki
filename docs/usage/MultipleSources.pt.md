# Várias fontes {#multiple-sources}

O mesmo domínio, com suas entidades em três bancos de dados de motores diferentes. As consultas e o código da aplicação
não mudam: o gateway envia cada parte de uma consulta para a fonte que tem sua entidade.

## Esquema {#schema}

- `Categories` e `Products` estão na fonte `Catalog`, um banco MariaDB que usa o mapping padrão.
- `Customers` está na fonte `Crm`, um banco PostgreSQL que usa o mapping padrão.
- `Orders` está na fonte `Ordering`, um banco MongoDB que usa o mapping `mongoDb`.

A `condition` de cada fonte no stage decide quais entidades ela guarda.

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

A consulta de [Fonte única](SingleSource.md#query), sem mudanças: o mesmo `curl`, o mesmo `dgw execute`, o mesmo código
de cada cliente. O resultado também é o mesmo, embora agora os dados venham de três bancos.

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)" --var customerId=CENTC
```

## Onde roda cada parte {#plan}

O plano de uma consulta diz, sem executá-la, qual fonte e qual dialeto executam cada parte, e a sentença de cada uma:

```sh
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).page(1,1)"
```

Aqui os pedidos e seus detalhes são lidos do MongoDB (`Ordering`), seus produtos e categorias do MariaDB (`Catalog`) e
seus clientes do PostgreSQL (`Crm`). O mesmo por REST é `POST /lab/plan` com o mesmo corpo de `/execute`
([plan](../data-gateway/Rest.md#plan)), e com um cliente o seu `plan(query)`.

## Resultado {#result}

O mesmo que com [uma única fonte](SingleSource.md#result).

## Labs {#labs}

- [cli/04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query):
  um stage cujas entidades estão em dois bancos.
- [cli/06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources):
  este schema, sobre MariaDB, PostgreSQL e MongoDB.
- [cli/07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages):
  várias fontes e vários stages, o mesmo resultado.
