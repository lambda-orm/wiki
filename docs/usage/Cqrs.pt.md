# CQRS {#cqrs}

O [CQRS (Command Query Responsibility Segregation)](https://microservices.io/patterns/data/cqrs.html) separa o modelo
usado para escrever os dados do modelo usado para lê-los. Com o λORM é uma questão de configuração: um stage cujas
fontes dizem quais ações elas tomam. O Data Gateway o serve como qualquer outro schema; a aplicação só escolhe o stage
das suas consultas.

## Esquema {#schema}

Este schema define três stages para o mesmo domínio:

- `default`: os dados são lidos das fontes `Catalog`, `Crm` e `Ordering` e escritos nelas.
- `insights`: os dados são lidos da fonte `Insights` e escritos nela.
- `cqrs`: os dados são lidos da fonte `Insights`, mas escritos nas fontes `Catalog`, `Crm` e `Ordering`.

Para manter `Insights` em dia com `Catalog`, `Crm` e `Ordering`, um [listener](../schema/SchemaExample-Listener.md) roda
depois de cada insert, upsert, update ou delete nos stages `default` e `cqrs`, e aplica a mesma operação no stage
`insights`. O gateway roda o listener dentro da escrita que o dispara.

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
  - name: Insights
    dialect: PostgreSQL
    mapping: default
    connection: ${CNN_INSIGHTS}
  stages:
  - name: default
    sources:
    - name: Catalog
      condition: entity.in(["Categories","Products"])
    - name: Crm
      condition: entity.in(["Address","Customers"])
    - name: Ordering
      condition: entity.in(["Orders","Orders.details"])
  - name: insights
    sources:
    - name: Insights
  - name: cqrs
    sources:
    - name: Insights
      condition: action == "select"
    - name: Catalog
      condition: entity.in(["Categories","Products"])
    - name: Crm
      condition: entity.in(["Address","Customers"])
    - name: Ordering
      condition: entity.in(["Orders","Orders.details"])
application:
  projects:
    - name: Shop
      content:
        - name: syncInsights
          type: listener
          on: [insert, upsert, update, delete]
          condition: options.stage.in(["default", "cqrs"])
          after: 'orm.execute(query, data, { stage: "insights" })'
```

## Consulta {#query}

O stage é uma opção da consulta: `--stage` no `dgw`, `options.stage` no REST e nos clientes. Sem ela, a consulta roda no
primeiro stage, `default`.

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)" --var customerId=HANAR --stage cqrs
```

```sh
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)", "data": {"customerId": "HANAR"}, "options": {"stage": "cqrs"}}'
```

Em Node.js, o stage de uma consulta, ou de todas as consultas da conexão:

```typescript
const orders = await gateway.execute(query, { customerId: 'HANAR' }, { stage: 'cqrs' })
const cqrs = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY, stage: 'cqrs' })
```

Em Java:

```java
JsonNode orders = gateway.execute(query, Map.of("customerId", "HANAR"), new QueryOptions().stage("cqrs"));
```

Os outros clientes têm a mesma opção: veja [Clientes](../clients/index.md#options).

## Para onde vão as leituras e as escritas {#plan}

O `dgw plan` mostra isso sem executar a consulta:

```sh
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)"
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)" --stage cqrs
dgw plan "Orders.bulkInsert().include(p => p.details)" --stage cqrs
```

- Em `default`, a leitura vai para três bancos: os pedidos para o MongoDB (`Ordering`), os clientes para o PostgreSQL (`Crm`).
- Em `cqrs`, a mesma leitura vai para um só banco, `Insights`.
- Em `cqrs`, uma escrita vai para a fonte da sua entidade (`Ordering` para os pedidos), e o listener a escreve também em
  `insights`.

Os dois stages dão o mesmo resultado.

```sh
dgw execute "Categories.insert()" -d '{"name": "Lab"}' --stage cqrs           # written in Catalog, and by the listener in Insights
dgw execute "Categories.filter(p => p.name == name)" --var name=Lab --stage cqrs   # read from Insights
```

## Labs {#labs}

- [cli/08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs): este
  schema sobre MariaDB, PostgreSQL, MongoDB e um PostgreSQL para `insights`, com o `dgw`.
- [CQRS com Kafka](CqrsKafka.md): a sincronização por meio de uma fila.
