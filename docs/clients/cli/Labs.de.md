# Labs von dgw {#labs}

Die [Labs von dgw](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) sind dreizehn Schritt-für-Schritt-Anleitungen.
In jedem laufen das Data Gateway (das Image `flaviorita/data-gateway`) und seine Datenbanken in docker compose, und
`dgw` läuft in deinem Terminal. Die Labs der anderen Clients: [Labs](../../labs/index.md).

## Wie ein Lab funktioniert {#how}

Jedes README baut das Lab aus einem leeren Ordner auf: die `.env` (die Variablen der Datenbanken und der API-Schlüssel),
die `lambdaORM.yaml` des Schemas `lab`, die Konfiguration des Gateways und die `docker-compose.yaml`. Der Ordner `lab`
jedes Labs hat diese Dateien fertig.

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

Das Gateway bindet die `lambdaORM.yaml` und die `.env` in `/workspace/lab` ein, und `orm_state` bewahrt, was λORM über
die Datenbanken weiß. Die Schritte, die alle Labs gemeinsam haben:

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

## Die Labs {#list}

| Lab | Datenbanken | Was es zeigt |
| --- | --- | --- |
| [01 Simple](#simple) | MariaDB | ein Schema bereitstellen, push, bulkInsert aus einer Datei, export und import |
| [02 Extend Model](#extend-model) | MariaDB | abstrakte Entitäten; Filter, Includes, Projektionen und Gruppierungen |
| [03 Two stages](#two-stages) | MariaDB, PostgreSQL | zwei Sources mit verschiedenen Mappings, `--stage` |
| [04 Two data sources, the same query](#two-sources) | MariaDB, PostgreSQL | ein Stage über zwei Datenbanken, `dgw plan` |
| [05 Northwind](#northwind) | MariaDB | die Datenbank Northwind, Abfragen mit `--var` und `-o table` |
| [06 Northwind, multiple data sources](#northwind-sources) | MariaDB, PostgreSQL, MongoDB | eine Abfrage über drei Datenbanken |
| [07 Northwind, multiple stages](#northwind-stages) | MariaDB, PostgreSQL, MongoDB | mehrere Sources und Stages, export und import zwischen ihnen |
| [08 Northwind, CQRS](#northwind-cqrs) | MariaDB, PostgreSQL, MongoDB | drei Stages und ein Listener, der einen davon aktuell hält |
| [09 Client](#client) | PostgreSQL | das Gateway als Dienst: `dgw`, `curl`, was λORM über eine Abfrage weiß |
| [10 Fetch and read](#fetch) | MariaDB | `dgw read` und `dgw fetch` auf einer bestehenden Datenbank |
| [11 Pull](#pull) | MariaDB | `dgw pull` |
| [12 Introspect](#introspect) | MariaDB | `dgw introspect` |
| [13 Incorporate](#incorporate) | MariaDB | `dgw incorporate` |

### 01 Simple {#simple}

Wie man ein Schema mit dem Data Gateway bereitstellt, es definiert, seine Tabellen mit `dgw push` anlegt (die Vorschau
und die Bestätigung), einen bulkInsert aus einer Datei ausführt, die Daten exportiert und wieder importiert.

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

Entitäten, die abstrakte Entitäten erweitern, und die Abfragen von λORM aus dgw: Filter, Includes, Projektionen und
Gruppierungen.

```sh
dgw execute "Countries.sort(p => p.name).page(1,3).include(p => p.states.map(p => [p.name, p.latitude, p.longitude]))"
dgw execute "Countries.map(p => {region: p.region, count: count(p.iso3)}).sort(p => desc(p.count))" -o table
```

[labs/cli/02-extend-model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) ·
[Extend](../../schema/SchemaExample-Extend.md)

### 03 Two stages {#two-stages}

Zwei Sources mit verschiedenen Mappings (MariaDB und PostgreSQL), jede ein Stage; die Verbindungen aus
Umgebungsvariablen; die Daten eines Stage exportiert und in den anderen importiert.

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
[Mehrere Stages](../../schema/SchemaExample-MultiplesStages.md)

### 04 Two data sources, the same query {#two-sources}

Ein Stage, dessen Entitäten in zwei Datenbanken liegen; ein bulkInsert über beide, und `dgw plan`, um zu sehen, welche
Datenbank welchen Teil einer Abfrage ausführt.

```sh
dgw execute "Countries.bulkInsert().include(p => p.states)" -d @data.json > /dev/null
dgw plan "Countries.sort(p => p.name).page(1,3).include(p => p.states)"
```

[labs/cli/04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) ·
[Ein Stage über mehrere Sources](../../schema/SchemaExample-StageMultiplesSources.md)

### 05 Northwind {#northwind}

Die Tabellen der Beispieldatenbank Northwind und ihre Daten, mit ihren Sonderfällen (Namen mit Leerzeichen,
zusammengesetzte Schlüssel, numerische IDs und Text-IDs), und Abfragen mit Variablen und als Tabelle.

```sh
dgw push
dgw import -d @data.json
dgw execute "Orders.details.filter(p => between(p.order.orderDate, from, to) && p.unitPrice > minValue).map(p => ({ category: p.product.category.name, product: p.product.name, unitPrice: p.unitPrice, quantity: p.quantity })).sort(p => [p.category, p.product]).page(1,5)" --var minValue=10 --var from=1997-01-01 --var to=1997-12-31
dgw execute "Products.having(p => max(p.price) > 100).map(p => ({ category: p.category.name, largestPrice: max(p.price) })).sort(p => desc(p.largestPrice))" -o table
```

[labs/cli/05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind)

### 06 Northwind, multiple data sources {#northwind-sources}

Northwind verteilt auf MariaDB, PostgreSQL und MongoDB: Abfragen, die ihre Daten aus mehreren gleichzeitig holen, und
`dgw plan`, um zu sehen, welche Source welchen Teil ausführt.

```sh
dgw execute "Orders.filter(p => p.customerId == customerId).include(p => [p.customer.map(p => p.name), p.details.include(p => p.product.include(p => p.category.map(p => p.name)).map(p => p.name)).map(p => [p.quantity, p.unitPrice])]).sort(p => p.id).page(1,2)" --var customerId=HANAR
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name))"
```

[labs/cli/06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) ·
[Abfragen über Sources hinweg](../../queries/CrossSource.md)

### 07 Northwind, multiple stages {#northwind-stages}

Zwei Stages derselben Domäne: `default` über drei Datenbanken und `insights` in einer. Die Daten von `default`
exportiert und in `insights` importiert; dieselbe Abfrage liefert in beiden dasselbe Ergebnis, und `dgw plan` zeigt den
Unterschied.

```sh
dgw push && dgw push --stage insights
dgw import -d @data.json
dgw export > default-export.json
dgw import -d @default-export.json --stage insights
dgw plan "Orders.filter(p => p.customerId == customerId).sort(p => p.id).page(1,1)" --stage insights
```

[labs/cli/07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages)

### 08 Northwind, CQRS {#northwind-cqrs}

Drei Stages derselben Domäne: `default`, über drei Datenbanken; `insights`, alles in einer; und `cqrs`, das aus
`insights` liest und in die Datenbanken von `default` schreibt. Ein Listener des Schemas (`syncInsights`) schreibt
jeden Schreibvorgang von `default` oder `cqrs` auch in `insights`.

```sh
dgw plan "Orders.filter(p => p.customerId == customerId).include(p => p.customer.map(p => p.name))" --stage cqrs
dgw plan "Orders.bulkInsert().include(p => p.details)" --stage cqrs
dgw execute "Categories.insert()" -d '{"name": "Lab"}' --stage cqrs
dgw execute "Categories.filter(p => p.name == name)" --var name=Lab --stage insights
```

[labs/cli/08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) ·
[CQRS](../../usage/Cqrs.md), [Listeners](../../schema/SchemaExample-Listener.md)

### 09 Client {#client}

Das Gateway als Dienst über REST, WebSocket und MCP, genutzt aus dgw und aus jedem HTTP-Client (`curl`): Abfragen,
und was λORM über eine Abfrage weiß, bevor sie läuft (ihre Parameter, ihr Modell, ihre Constraints, ihr Plan).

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

Eine Datenbank, die ihr eigenes Skript angelegt hat (Northwind), und ein Schema ohne Entitäten: `dgw read` zeigt, was
λORM dort findet (Tabellen, Spalten, Typen, Schlüssel und Relationen), und `dgw fetch`, was das eine hat und das
andere nicht, mit Exit-Code 1, wenn sie sich unterscheiden.

```sh
docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql
dgw read -o yaml > mapping.yaml
dgw fetch; echo "exit code: $?"
```

[labs/cli/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) ·
[Fetch](../../schema/SchemaSynchronization-Fetch.md)

### 11 Pull {#pull}

`dgw pull` bringt, was die Datenbank hat, ins Schema: ihre Entitäten, Eigenschaften, Schlüssel und Relationen. Das
Gateway schreibt nur, was sich in der `lambdaORM.yaml` geändert hat, und behält ihre Kommentare; danach findet `fetch`
keine Unterschiede, und die neuen Entitäten lassen sich abfragen.

```sh
dgw pull
dgw fetch; echo "exit code: $?"
dgw execute "Categories.map(p => [p.categoryId, p.categoryName]).page(1,3)" -o table
```

[labs/cli/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) ·
[Pull](../../schema/SchemaSynchronization-Pull.md)

### 12 Introspect {#introspect}

`dgw introspect` setzt die Entitäten eines JSON (ihre Eigenschaften, Schlüssel und Relationen, abgeleitet) ins Schema
und legt ihre Tabellen an; die Daten werden nicht importiert.

```sh
wget https://raw.githubusercontent.com/lambda-orm/data-gateway-labs/main/source/countries/countries.json
dgw introspect -d @countries.json -n Countries
head -40 lambdaORM.yaml
```

[labs/cli/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) ·
[Introspect](../../schema/SchemaSynchronization-Introspect.md)

### 13 Incorporate {#incorporate}

`dgw incorporate` erledigt es in einem Befehl: die Entitäten der Daten im Schema, ihre Tabellen und die importierten
Daten; danach werden die Daten mit ihren Relationen abgefragt.

```sh
dgw incorporate -d @countries.json -n Countries
dgw execute "Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)" --var name=Argentina
```

[labs/cli/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) ·
[Incorporate](../../schema/SchemaSynchronization-Incorporate.md)
