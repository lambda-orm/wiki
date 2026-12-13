# CQRS {#cqrs}

[CQRS (Command Query Responsibility Segregation)](https://microservices.io/patterns/data/cqrs.html) trennt das Modell,
mit dem Daten geschrieben werden, von dem Modell, mit dem sie gelesen werden. Mit λORM ist das eine Frage der
Konfiguration: eine Stage, deren Quellen sagen, welche Aktionen sie übernehmen. Das Data Gateway stellt sie wie jedes
andere Schema bereit; die Anwendung wählt nur die Stage ihrer Abfragen.

## Schema {#schema}

Dieses Schema definiert drei Stages für dieselbe Domäne:

- `default`: Die Daten werden aus den Quellen `Catalog`, `Crm` und `Ordering` gelesen und dorthin geschrieben.
- `insights`: Die Daten werden aus der Quelle `Insights` gelesen und dorthin geschrieben.
- `cqrs`: Die Daten werden aus der Quelle `Insights` gelesen, aber in die Quellen `Catalog`, `Crm` und `Ordering` geschrieben.

Damit `Insights` mit `Catalog`, `Crm` und `Ordering` übereinstimmt, läuft ein [Listener](../schema/SchemaExample-Listener.md)
nach jedem Insert, Upsert, Update oder Delete auf den Stages `default` und `cqrs` und wendet dieselbe Operation auf die
Stage `insights` an. Das Gateway führt den Listener innerhalb des Schreibvorgangs aus, der ihn auslöst.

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

## Abfrage {#query}

Die Stage ist eine Option der Abfrage: `--stage` in `dgw`, `options.stage` in REST und in den Clients. Ohne sie läuft die
Abfrage auf der ersten Stage, `default`.

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)" --var customerId=HANAR --stage cqrs
```

```sh
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)", "data": {"customerId": "HANAR"}, "options": {"stage": "cqrs"}}'
```

In Node.js die Stage einer Abfrage oder aller Abfragen der Verbindung:

```typescript
const orders = await gateway.execute(query, { customerId: 'HANAR' }, { stage: 'cqrs' })
const cqrs = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY, stage: 'cqrs' })
```

In Java:

```java
JsonNode orders = gateway.execute(query, Map.of("customerId", "HANAR"), new QueryOptions().stage("cqrs"));
```

Die anderen Clients haben dieselbe Option: siehe [Clients](../clients/index.md#options).

## Wohin Lese- und Schreibvorgänge gehen {#plan}

`dgw plan` zeigt es, ohne die Abfrage auszuführen:

```sh
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)"
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name)).sort(p => p.id).page(1,1)" --stage cqrs
dgw plan "Orders.bulkInsert().include(p => p.details)" --stage cqrs
```

- Auf `default` geht der Lesevorgang an drei Datenbanken: die Bestellungen an MongoDB (`Ordering`), die Kunden an PostgreSQL (`Crm`).
- Auf `cqrs` geht derselbe Lesevorgang an eine einzige Datenbank, `Insights`.
- Auf `cqrs` geht ein Schreibvorgang an die Quelle seiner Entität (`Ordering` für die Bestellungen), und der Listener
  schreibt ihn auch in `insights`.

Beide Stages liefern dasselbe Ergebnis.

```sh
dgw execute "Categories.insert()" -d '{"name": "Lab"}' --stage cqrs           # written in Catalog, and by the listener in Insights
dgw execute "Categories.filter(p => p.name == name)" --var name=Lab --stage cqrs   # read from Insights
```

## Labs {#labs}

- [cli/08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs): dieses
  Schema auf MariaDB, PostgreSQL, MongoDB und einem PostgreSQL für `insights`, mit `dgw`.
- [CQRS mit Kafka](CqrsKafka.md): der Abgleich über eine Warteschlange.
