# dgw labs {#labs}

The [labs of dgw](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) are thirteen step-by-step guides.
In each one the Data Gateway (the image `flaviorita/data-gateway`) and its databases run in docker compose, and `dgw`
runs on your terminal. The labs of the other clients: [Labs](../../labs/index.md).

## How a lab works {#how}

Each README builds the lab from an empty folder: the `.env` (the variables of the databases and the API key), the
`lambdaORM.yaml` of the schema `lab`, the configuration of the gateway and the `docker-compose.yaml`. The folder `lab`
of each lab has those files ready.

```yaml
# data-gateway.config.yaml: the schema lab, a user with its API key, the data port and management
orm:
  schemas:
    - path: lab
      workspace: /workspace/lab
authorization:
  users:
    lab: { roles: [lab.default.owner], keys: [{ name: lab, value: $LAB_API_KEY }] }
authentication:
  adapter: local
  type: apikey
transports:
  http: { port: 9291 }
  management: { port: 9292 }
```

The gateway mounts the `lambdaORM.yaml` and the `.env` in `/workspace/lab`, and `orm_state` keeps what λORM knows of the
databases. The steps common to every lab:

```sh
go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
cd lab
docker compose up -d                       # the databases and the gateway
set -a; . ./.env; set +a                   # LAB_API_KEY in the shell
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw version
dgw login                                  # the session of management: push, export, import, drop…
dgw whoami
# … the lab …
dgw logout
docker compose down
```

## The labs {#list}

| Lab | Databases | What it shows |
| --- | --- | --- |
| [01 Simple](#simple) | MariaDB | serve a schema, push, bulkInsert from a file, export and import |
| [02 Extend Model](#extend-model) | MariaDB | abstract entities; filters, includes, projections and groups |
| [03 Two stages](#two-stages) | MariaDB, PostgreSQL | two sources with different mappings, `--stage` |
| [04 Two data sources, the same query](#two-sources) | MariaDB, PostgreSQL | a stage over two databases, `dgw plan` |
| [05 Northwind](#northwind) | MariaDB | the Northwind database, queries with `--var` and `-o table` |
| [06 Northwind, multiple data sources](#northwind-sources) | MariaDB, PostgreSQL, MongoDB | one query over three databases |
| [07 Northwind, multiple stages](#northwind-stages) | MariaDB, PostgreSQL, MongoDB | several sources and stages, export and import between them |
| [08 Northwind, CQRS](#northwind-cqrs) | MariaDB, PostgreSQL, MongoDB | three stages and a listener that keeps one in step |
| [09 Client](#client) | PostgreSQL | the gateway as a service: `dgw`, `curl`, what λORM knows of a query |
| [10 Fetch and read](#fetch) | MariaDB | `dgw read` and `dgw fetch` on an existing database |
| [11 Pull](#pull) | MariaDB | `dgw pull` |
| [12 Introspect](#introspect) | MariaDB | `dgw introspect` |
| [13 Incorporate](#incorporate) | MariaDB | `dgw incorporate` |

### 01 Simple {#simple}

How to serve a schema with the Data Gateway, define it, create its tables with `dgw push` (the preview and the
confirmation), run a bulkInsert from a file, export the data and import it back.

```sh
dgw push
wget https://raw.githubusercontent.com/lambda-orm/data-gateway-labs/main/source/countries/data.json
dgw execute "Countries.bulkInsert().include(p => p.states)" -d @data.json > /dev/null
dgw export > default-export.json
dgw execute "States.deleteAll()" && dgw execute "Countries.deleteAll()"
dgw import -d @default-export.json
dgw execute "Countries.page(1,10).include(p => p.states)"
dgw jobs -o table
dgw drop --confirm default
```

[labs/cli/01-simple](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple)

### 02 Extend Model {#extend-model}

Entities that extend abstract entities, and the queries of λORM from dgw: filters, includes, projections and groups.

```sh
dgw execute "Countries.sort(p => p.name).page(1,3).include(p => p.states.map(p => [p.name, p.latitude, p.longitude]))"
dgw execute "Countries.map(p => {region: p.region, count: count(p.iso3)}).sort(p => desc(p.count))" -o table
```

[labs/cli/02-extend-model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) ·
[Extend](../../schema/SchemaExample-Extend.md)

### 03 Two stages {#two-stages}

Two sources with different mappings (MariaDB and PostgreSQL), each one a stage; the connections from environment
variables; the data of one stage exported and imported into the other.

```sh
dgw push --stage stage1
dgw push --stage stage2
dgw execute "Countries.bulkInsert().include(p => p.states)" -d @data.json --stage stage1 > /dev/null
dgw export --stage stage1 > stage1-export.json
dgw import -d @stage1-export.json --stage stage2
dgw execute "Countries.map(p => count(1))" --stage stage2
dgw drop --confirm stage1 --stage stage1
```

[labs/cli/03-two-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages) ·
[Multiple stages](../../schema/SchemaExample-MultiplesStages.md)

### 04 Two data sources, the same query {#two-sources}

A stage whose entities are in two databases; a bulkInsert over both, and `dgw plan` to see which database runs each
part of a query.

```sh
dgw execute "Countries.bulkInsert().include(p => p.states)" -d @data.json > /dev/null
dgw plan "Countries.sort(p => p.name).page(1,3).include(p => p.states)"
```

[labs/cli/04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) ·
[A stage over several sources](../../schema/SchemaExample-StageMultiplesSources.md)

### 05 Northwind {#northwind}

The tables of the Northwind sample database and its data, with its non-standard cases (names with spaces, composite
keys, ids that are numbers and ids that are texts), and queries with variables and as a table.

```sh
dgw push
dgw import -d @data.json
dgw execute "Orders.details.filter(p => between(p.order.orderDate, from, to) && p.unitPrice > minValue).map(p => ({ category: p.product.category.name, product: p.product.name, unitPrice: p.unitPrice, quantity: p.quantity })).sort(p => [p.category, p.product]).page(1,5)" --var minValue=10 --var from=1997-01-01 --var to=1997-12-31
dgw execute "Products.having(p => max(p.price) > 100).map(p => ({ category: p.category.name, largestPrice: max(p.price) })).sort(p => desc(p.largestPrice))" -o table
```

[labs/cli/05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind)

### 06 Northwind, multiple data sources {#northwind-sources}

Northwind spread over MariaDB, PostgreSQL and MongoDB: queries that take their data from several of them at once, and
`dgw plan` to see which source runs each part.

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).sort(p => p.id).page(1,2)" --var customerId=HANAR
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name))"
```

[labs/cli/06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) ·
[Cross-source queries](../../queries/CrossSource.md)

### 07 Northwind, multiple stages {#northwind-stages}

Two stages of the same domain: `default` over three databases and `insights` in one. The data of `default` exported
and imported into `insights`; the same query gives the same result in both, and `dgw plan` shows the difference.

```sh
dgw push && dgw push --stage insights
dgw import -d @data.json
dgw export > default-export.json
dgw import -d @default-export.json --stage insights
dgw plan "Orders.filter(p => p.customerId == customerId).sort(p => p.id).page(1,1)" --stage insights
```

[labs/cli/07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages)

### 08 Northwind, CQRS {#northwind-cqrs}

Three stages of the same domain: `default`, over three databases; `insights`, all of it in one; and `cqrs`, which reads
from `insights` and writes in the databases of `default`. A listener of the schema (`syncInsights`) writes in
`insights` each write of `default` or `cqrs`.

```sh
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name))" --stage cqrs
dgw plan "Orders.bulkInsert().include(p => p.details)" --stage cqrs
dgw execute "Categories.insert()" -d '{"name": "Lab"}' --stage cqrs
dgw execute "Categories.filter(p => p.name == name)" --var name=Lab --stage insights
```

[labs/cli/08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) ·
[CQRS](../../usage/Cqrs.md), [Listeners](../../schema/SchemaExample-Listener.md)

### 09 Client {#client}

The gateway as a service over REST, WebSocket and MCP, consumed from dgw and from any HTTP client (`curl`): queries,
and what λORM knows of a query before running it (its parameters, its model, its constraints, its plan).

```sh
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "x-api-key: $LAB_API_KEY" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).page(1,1)", "data": {"customerId": "CENTC"}, "options": {}}'
curl -s http://localhost:9291/openapi.json | head -c 300
dgw parameters "Orders.filter(p => p.id == id)"
dgw model "Orders.filter(p => p.id == id).include(p => p.customer.map(p => p.name))"
dgw constraints "Orders.bulkInsert().include(p => p.details)"
```

[labs/cli/09-client](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/09-client) ·
[REST](../../data-gateway/Rest.md)

### 10 Fetch and read {#fetch}

A database created by its own script (Northwind) and a schema with no entities: `dgw read` shows what λORM finds
there (tables, columns, types, keys and relations), and `dgw fetch` what one has that the other doesn't, with exit code
1 when they differ.

```sh
docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql
dgw read -o yaml > mapping.yaml
dgw fetch; echo "exit code: $?"
```

[labs/cli/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) ·
[Fetch](../../schema/SchemaSynchronization-Fetch.md)

### 11 Pull {#pull}

`dgw pull` brings what the database has to the schema: its entities, properties, keys and relations. The gateway
writes only what changed in the `lambdaORM.yaml`, keeping its comments; after it, `fetch` finds no differences and the
new entities can be queried.

```sh
dgw pull
dgw fetch; echo "exit code: $?"
dgw execute "Categories.map(p => [p.categoryId, p.categoryName]).page(1,3)" -o table
```

[labs/cli/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) ·
[Pull](../../schema/SchemaSynchronization-Pull.md)

### 12 Introspect {#introspect}

`dgw introspect` puts in the schema the entities of a JSON (their properties, keys and relations, inferred), and creates
their tables; the data is not imported.

```sh
wget https://raw.githubusercontent.com/lambda-orm/data-gateway-labs/main/source/countries/countries.json
dgw introspect -d @countries.json -n Countries
head -40 lambdaORM.yaml
```

[labs/cli/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) ·
[Introspect](../../schema/SchemaSynchronization-Introspect.md)

### 13 Incorporate {#incorporate}

`dgw incorporate` does it in one command: the entities of the data in the schema, their tables, and the data imported;
then the data is queried with its relations.

```sh
dgw incorporate -d @countries.json -n Countries
dgw execute "Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)" --var name=Argentina
```

[labs/cli/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) ·
[Incorporate](../../schema/SchemaSynchronization-Incorporate.md)
