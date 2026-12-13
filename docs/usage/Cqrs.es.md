# CQRS {#cqrs}

[CQRS (Command Query Responsibility Segregation)](https://microservices.io/patterns/data/cqrs.html) separa el modelo con
el que se escriben los datos del modelo con el que se leen. Con λORM es una cuestión de configuración: un stage cuyas
fuentes dicen qué acciones toman. La Data Gateway lo sirve como cualquier otro schema; la aplicación solo elige el
stage de sus consultas.

## Esquema {#schema}

Este schema define tres stages para el mismo dominio:

- `default`: los datos se leen de las fuentes `Catalog`, `Crm` y `Ordering` y se escriben en ellas.
- `insights`: los datos se leen de la fuente `Insights` y se escriben en ella.
- `cqrs`: los datos se leen de la fuente `Insights` pero se escriben en las fuentes `Catalog`, `Crm` y `Ordering`.

Para mantener `Insights` al día con `Catalog`, `Crm` y `Ordering`, un [listener](../schema/SchemaExample-Listener.md) se
ejecuta después de cada insert, upsert, update o delete en los stages `default` y `cqrs`, y aplica la misma operación en
el stage `insights`. La gateway ejecuta el listener dentro de la escritura que lo dispara.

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

El stage es una opción de la consulta: `--stage` en `dgw`, `options.stage` en REST y en los clientes. Sin ella, la
consulta se ejecuta en el primer stage, `default`.

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)" --var customerId=HANAR --stage cqrs
```

```sh
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)", "data": {"customerId": "HANAR"}, "options": {"stage": "cqrs"}}'
```

En Node.js, el stage de una consulta, o de todas las consultas de la conexión:

```typescript
const orders = await gateway.execute(query, { customerId: 'HANAR' }, { stage: 'cqrs' })
const cqrs = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY, stage: 'cqrs' })
```

En Java:

```java
JsonNode orders = gateway.execute(query, Map.of("customerId", "HANAR"), new QueryOptions().stage("cqrs"));
```

Los demás clientes tienen la misma opción: ver [Clientes](../clients/index.md#options).

## Adónde van las lecturas y las escrituras {#plan}

`dgw plan` lo muestra sin ejecutar la consulta:

```sh
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)"
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)" --stage cqrs
dgw plan "Orders.bulkInsert().include(p => p.details)" --stage cqrs
```

- En `default`, la lectura va a tres bases: los pedidos a MongoDB (`Ordering`), los clientes a PostgreSQL (`Crm`).
- En `cqrs`, la misma lectura va a una sola base, `Insights`.
- En `cqrs`, una escritura va a la fuente de su entidad (`Ordering` para los pedidos), y el listener la escribe también
  en `insights`.

Los dos stages dan el mismo resultado.

```sh
dgw execute "Categories.insert()" -d '{"name": "Lab"}' --stage cqrs           # written in Catalog, and by the listener in Insights
dgw execute "Categories.filter(p => p.name == name)" --var name=Lab --stage cqrs   # read from Insights
```

## Labs {#labs}

- [cli/08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs): este
  schema sobre MariaDB, PostgreSQL, MongoDB y un PostgreSQL para `insights`, con `dgw`.
- [CQRS con Kafka](CqrsKafka.md): la sincronización a través de una cola.
