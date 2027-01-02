# Erste Schritte {#getting-started}

Diese Anleitung führt von einem leeren Ordner bis zur Datenbank northwind, die von einem Data Gateway veröffentlicht
wird: seine REST API, seine IDE, MCP für einen KI-Agenten und seine WebSocket API. Sie dauert etwa zehn Minuten und
benötigt **Docker** (mit Docker Compose) und, für einen Schritt, [`dgw`](../clients/cli/index.md#install).

![Überblick](images/architecture.svg)

## 1. Die Dateien {#1-the-files}

Erstellen Sie einen Ordner mit dieser Struktur (die Dateien können aus diesem Wiki heruntergeladen werden):

```text
northwind/
├── docker-compose.yml          ← PostgreSQL, the Data Gateway and its IDE
├── data-gateway.config.yaml    ← how the gateway exposes the schema and who can use it
├── data.json                   ← the rows of northwind, to import
└── workspace/
    └── lambdaORM.yaml          ← the λORM schema: domain, mapping, source, stage
```

```sh
mkdir -p northwind/workspace && cd northwind
W=https://lambda-orm.github.io/wiki/data-gateway/northwind
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/data.json
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
```

### Das Schema: `workspace/lambdaORM.yaml` {#the-schema-workspacelambdaormyaml}

Ein normales λORM-[Schema](../schema/SchemaDefinition.md): die **Domäne** (Entitäten, Eigenschaften, Beziehungen), das
**Mapping** auf die Tabellen, eine **Quelle** (PostgreSQL), der **Stage** `default` und eine [View](../schema/Views.md)
`shop` mit zwei [Rollen](../schema/Roles.md), `reader` und `backend`. Ein Auszug:

```yaml
domain:
  entities:
  - name: Products
    primaryKey: ["id"]
    uniqueKey: ["name", "supplierId"]
    properties:
    - { name: id, type: integer, required: true, autoIncrement: true }
    - { name: name, required: true }
    - { name: categoryId, type: integer }
    - { name: price, type: decimal, default: "0" }
    relations:
    - { name: category, from: categoryId, entity: Categories, to: id, target: products }
  # … Categories, Customers, Orders, Orders.details
infrastructure:
  views:
  - name: shop                       # jede Entität; was jede Rolle liest und schreibt
    entities:
    - { name: "*" }
    roles:
    - name: reader
      entities:
      - { name: "*", read: true }
    - name: backend
      entities:
      - { name: "*", read: true, write: true }
  mappings:
  - name: default
    entities:
    - name: Products
      mapping: Products
      properties:
      - { name: id, mapping: ProductID }
      - { name: name, mapping: ProductName }
      # …
  sources:
  - name: Northwind
    dialect: PostgreSQL
    mapping: default
    connection: ${NORTHWIND_DB}      # an environment variable: the gateway gives it to this schema
  stages:
  - name: default
    sources:
    - name: Northwind
```

### Das Gateway: `data-gateway.config.yaml` {#the-gateway-data-gatewayconfigyaml}

```yaml
orm:
  workspacePath: /workspace            # the folder with lambdaORM.yaml (a single schema: served at the root)
  schemas:
    - path: ""                         # that schema: it receives only the variables given here
      env: { NORTHWIND_DB: $NORTHWIND_DB }
      authorization:                   # was das Gateway den Rollen von λORM der lambdaORM.yaml hinzufügt (View shop)
        roles:
          shop.backend: { actions: [ script, stage.import, ddl ] }
authorization:
  users:                               # jeder Benutzer: seine Rolle im Schema (/.<view>.<role>: die Wurzel) und sein Schlüssel
    reader:  { roles: [ /.shop.reader ],  keys: [ { name: reader,  value: $READER_KEY } ] }
    backend: { roles: [ /.shop.backend ], keys: [ { name: backend, value: $BACKEND_KEY } ] }
authentication:
  adapter: local
  type: apikey
  header: X-Api-Key
scripts:
  enabled: true
transports:
  http:
    port: 8080
  mcpHttp:
    port: 8081
  webSocket:
    port: 8083
  management:
    port: 9090
```

- **Zwei Benutzer, jeder mit seinem Schlüssel:** `reader` hat die Rolle `shop.reader` des Schemas, die nur liest;
  `backend` die Rolle `shop.backend`, die auch schreibt, und das Gateway fügt ihr die Aktionen hinzu, Skripte
  auszuführen, Daten zu importieren und die Tabellen zu ändern (`ddl`). Was ein Benutzer liest und schreibt, sagt seine
  [Rolle von λORM](Security.md#roles); das Gateway fügt hinzu, was λORM nicht kennt.
- **Vier Transporte:** REST auf 8080, MCP auf 8081, WebSocket auf 8083 und `management` auf 9090: die Administration,
  für die IDE und `dgw`, nur auf diesem Rechner veröffentlicht (`127.0.0.1`).
- **Die Variablen des Schemas:** Jedes Schema erhält zu seiner Sicherheit nur seine eigenen Variablen; `env` übergibt
  ihm die Verbindung.

### `docker-compose.yml` {#docker-composeyml}

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: northwind
      POSTGRES_PASSWORD: northwind
      POSTGRES_DB: northwind
    healthcheck:
      test: [ "CMD", "pg_isready", "-U", "northwind" ]
      interval: 2s
      retries: 30

  data-gateway:
    image: flaviorita/data-gateway:9.53.0
    depends_on:
      postgres: { condition: service_healthy }
    environment:
      NORTHWIND_DB: '{"host":"postgres","port":5432,"user":"northwind","password":"northwind","database":"northwind"}'
      READER_KEY: ${READER_KEY:-reader-demo-key}
      BACKEND_KEY: ${BACKEND_KEY:-backend-demo-key}
    volumes:
      - ./data-gateway.config.yaml:/config/data-gateway.config.yaml:ro
      - ./workspace:/workspace
    ports:                                  # management (9090) only on this machine, for dgw
      - "${HTTP_PORT:-8080}:8080"
      - "${MCP_PORT:-8081}:8081"
      - "${WS_PORT:-8083}:8083"
      - "127.0.0.1:${ADMIN_PORT:-9090}:9090"

  ide:
    image: flaviorita/data-gateway-ide:1.52.0
    environment:
      DATA_GATEWAY_IDE_TARGETS: "http://data-gateway:9090,http://data-gateway:8080,http://data-gateway:8081,http://data-gateway:8083"
    ports:
      - "${IDE_PORT:-8090}:8080"
```

Die Keys `reader-demo-key` und `backend-demo-key` sind nur für dieses Beispiel gedacht: Geben Sie `READER_KEY` und
`BACKEND_KEY` bei jeder echten Verwendung lange Zufallswerte (`openssl rand -hex 24`).

Das Gateway läuft als Benutzer `1000` und schreibt in `workspace/` (den Zustand der Stage, den `push` anlegt, und die
Sitzungen von `management` in `.data-gateway/state.sqlite`). Ist Ihr Benutzer ein anderer (`id -u`), ergänzen Sie den Dienst `data-gateway` um
`user: "<uid>:<gid>"` mit Ihren IDs, oder machen Sie den Ordner für `1000` beschreibbar.

## 2. Starten {#2-start-it}

```sh
docker compose up -d
curl http://localhost:8080/schemas
```

```json
[ { "path": "", "status": "ready", "since": "2026-12-13T18:39:45.147Z", "restarts": 0 } ]
```

Das Schema ist `ready`: Es wird an der Wurzel bereitgestellt (`/execute`, `/mcp`, …). Steht dort `error`, nennt
`reason` den Grund (eine nicht erreichbare Datenbank, eine nicht angegebene Variable); das Gateway versucht es weiterhin
erneut.

## 3. Die Tabellen erstellen {#3-create-the-tables}

`push` erstellt die Tabellen der Stage aus dem Schema. Es läuft im Gateway, über `management`, und das Image hat keine
andere Kommandozeile: führen Sie es mit [`dgw`](../clients/cli/index.md#install) aus, der Kommandozeile des Gateways (oder in
der IDE, Schritt 9: **Administration › push**). `backend` darf es, weil seine Rolle die Aktion `ddl` hat:

```sh
export BACKEND_KEY=backend-demo-key
dgw profile set northwind --url http://localhost:8080 --admin-url http://localhost:9090 --api-key-env BACKEND_KEY
dgw profile use northwind
dgw login
dgw push --schema /
```

`--schema /` ist das Schema an der Wurzel. dgw zeigt, was push ausführen wird, und fragt vor dem Ausführen (`--yes` fragt nicht):

```text
push on the stage default:
-- source Northwind
CREATE TABLE IF NOT EXISTS Categories (…);
…
```

## 4. Die Daten importieren, über die REST API {#4-import-the-data-through-the-rest-api}

Der Import erfordert die Aktion `stage.import`, daher kann `reader` es nicht:

```sh
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: reader-demo-key" \
  -H "Content-Type: application/json" -d @data.json
```

```json
{ "error": "ForbiddenError", "message": "the credential \"reader\" does not have the \"stage.import\" permission" }
```

`backend` dagegen schon (die Antwort ist `204`):

```sh
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: backend-demo-key" \
  -H "Content-Type: application/json" -d @data.json
```

## 5. Abfragen {#5-query}

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: reader-demo-key" \
  -H "Content-Type: application/json" -d '{
    "query": "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, category: p.category.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
    "data": { "minPrice": 50 }
  }'
```

```json
[
  { "name": "Côte de Blaye", "category": "Beverages", "price": 263.5 },
  { "name": "Thüringer Rostbratwurst", "category": "Meat/Poultry", "price": 123.79 },
  { "name": "Mishi Kobe Niku", "category": "Meat/Poultry", "price": 97 }
]
```

`p.category.name` folgt der Beziehung: λORM verknüpft `Categories`. `plan` zeigt, wie, ohne die Abfrage auszuführen:

```sh
curl -X POST "http://localhost:8080/plan?format=beautiful" -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, category: p.category.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)"}'
```

```json
{
  "entity": "Products",
  "dialect": "PostgreSQL",
  "source": "Northwind",
  "sentence": "SELECT p.ProductName AS \"name\", c.CategoryName AS \"category\", p.UnitPrice AS \"price\" FROM Products p INNER JOIN Categories c ON c.CategoryID = p.CategoryID WHERE p.UnitPrice > $1 ORDER BY p.UnitPrice desc  OFFSET 0 LIMIT 3 "
}
```

## 6. Schreiben und die Rollen {#6-write-and-the-permissions}

Eine schreibende Abfrage mit `reader`:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Products.update(p => ({ price: price })).filter(p => p.id == id)", "data": {"id": 38, "price": 270}}'
```

```json
{ "error": "AuthorizationError", "message": "the role reader of the view shop can't write Products", "details": { "view": "shop", "role": "reader", "entity": "Products", "action": "write" } }
```

Das Gateway hat sie **abgelehnt, bevor sie die Datenbank erreichte**, weil die Rolle `shop.reader` `Products` nicht
schreibt. Mit `backend` liefert sie die Anzahl der aktualisierten Zeilen, `1`.

Ein Lesen liefert die Eigenschaften nicht, deren Wert `null`, `""` oder `[]` ist; `"options":
{ "includeNull": true, "includeEmpty": true }` behält sie ([REST](Rest.md#execute)).

## 7. Ein Skript: mehrere Abfragen in einer Transaktion {#7-a-script-several-queries-in-one-transaction}

```sh
curl -X POST "http://localhost:8080/script?format=beautiful" -H "X-Api-Key: backend-demo-key" -H "Content-Type: application/json" -d '{
  "script": "orders = orm.execute(\"Orders.filter(p => p.customerId == customerId).map(p => p.id)\", { customerId: customerId }); { customer: customerId, orders: orders.length() }",
  "data": { "customerId": "ALFKI" }
}'
```

```json
{ "customer": "ALFKI", "orders": 6 }
```

Ein Skript bestimmt den Status der Antwort mit `throw { status, message }`: Ein `customer not found` mit `status: 404`
liefert `404`. Siehe [Skript](../usage/Script.md).

## 8. Die API-Dokumentation {#8-the-api-documentation}

`http://localhost:8080/doc/` (auch `/api-docs`) ist die Swagger UI der REST API: jede
Methode des Schemas mit ihrem Body und ihren Antworten. **Authorize** fragt nach dem API-Key im Header `X-Api-Key`;
danach kann jede Methode mit **Try it out** direkt auf der Seite ausprobiert werden. Das Dokument selbst, um einen
Client zu generieren, ist `http://localhost:8080/openapi.json`.

![Swagger](images/swagger.png)

![Authorize](images/swagger-authorize.png)

## 9. Die UI {#9-the-ui}

Öffnen Sie `http://localhost:8090`: Die IDE öffnet sich mit einer **Neuen Verbindung**. Füllen Sie sie aus:

- **Name:** `northwind`;
- **Adresse:** `data-gateway:9090`, das `management` des Gateways, wie die IDE es im Compose erreicht;
- **Authentifizierung:** API-Key, der Header `X-Api-Key` und der Key `reader-demo-key` (**Anzeigen** zeigt das
  Eingegebene an).

**Testen** sagt, wer der Key ist; **Verbinden** fügt die Verbindung hinzu. Ihre Seite zeigt, wer der Key dort ist:
seine Rolle im Schema, was sie liest und schreibt, und seine Aktionen. Seine REST API, sein WebSocket und sein MCP lassen sich unter
**Administration › Schnittstellen › Endpoints** im Explorer ausprobieren.

Links der **Explorer**: die Verbindung, ihr Schema, die Domäne, ihre Entitäten mit ihren Eigenschaften und Beziehungen. Das
**+** der Leiste → **Neue Abfrage** fragt nach ihrem Namen und öffnet sie auf dem Schema `/`: Schreiben Sie sie (der Editor vervollständigt beim Tippen Entitäten und Eigenschaften), ihre
Daten, und klicken Sie auf **execute** (Strg+Enter). Das Ergebnis kann als Tabelle, Baum, JSON oder YAML angezeigt,
kopiert und exportiert werden:

![Eine Abfrage](../ide/images/ide-query.png)

![Autovervollständigung](../ide/images/ide-autocomplete.png)

**Speichern Sie sie** mit Strg+S. Eine, die noch keinen Namen hat, fragt danach, mit einer Beschreibung und einem Ordner
(auch Ordner werden mit dem **+** der Leiste erstellt):

![Eine Abfrage speichern](../ide/images/ide-save-query.png)

Ein Klick auf eine Entität zeigt ihr **Formular**: ihre Informationen, Eigenschaften,
Beziehungen, Schlüssel und Indizes, ihre Zeilen und ihr Diagramm.

![Entitätsformular](../ide/images/ide-entity-properties.png)

![Beziehungen einer Entität](../ide/images/ide-entity-relations.png)

**Ein Diagramm:** das **+** der Leiste → **Neues Diagramm**, wählen Sie `Orders` und **Nachbarn hinzufügen**:

![Neues Diagramm](../ide/images/ide-new-diagram.png)

Die Kästen werden automatisch angeordnet; sie und die Linien lassen sich ziehen, und **Speichern** behält sie dort, wo
sie abgelegt wurden:

![Diagramm](../ide/images/ide-diagram.png)

Alles wird unter [UI](../ide/index.md) erklärt.

## 10. Ein KI-Agent über MCP {#10-an-ai-agent-through-mcp}

Mit [Claude Code](https://claude.com/claude-code):

```sh
claude mcp add --transport http northwind http://localhost:8081/mcp --header "X-Api-Key: reader-demo-key"
```

Fragen Sie ihn dann zum Beispiel: *„Wie viele Produkte hat jede Kategorie?“*. Der Agent sieht die Tools, die der
Benutzer `reader` verwenden darf (`orm_execute`, `orm_plan`, `schema_domain`, …; nicht die schreibenden), mit der
Domäne von northwind in ihren Beschreibungen, und antwortet mit einer Abfrage wie:

```json
{ "name": "orm_execute", "arguments": { "query": "Categories.map(p => ({ category: p.name, products: count(p.products.id) }))" } }
```

```json
[ { "category": "Grains/Cereals", "products": 7 }, { "category": "Beverages", "products": 12 }, … ]
```

Mit `reader` kann der Agent nichts ändern, egal worum er gebeten wird. Siehe [MCP](Mcp.md).

## 11. Aus deinem Code: Node und Go {#11-websocket}

Die [Clients](../clients/index.md) des Gateways bieten dieselbe API über REST, WebSocket und MCP: das Schema der URL wählt den
Transport. In Node:

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('ws://localhost:8083/', { apiKey: 'reader-demo-key' })
const customers = await gateway.execute('Customers.filter(p => p.country == country).map(p => p.name)', { country: 'Argentina' })
// [ { name: 'Cactus Comidas para llevar' }, { name: 'Océano Atlántico Ltda.' }, { name: 'Rancho grande' } ]
await gateway.close()
```

und in Go dieselbe Abfrage:

```go
gw, err := gateway.Connect(ctx, "ws://localhost:8083/", gateway.WithAPIKey("reader-demo-key"))
if err != nil {
	log.Fatal(err)
}
defer gw.Close()
customers, err := gw.Execute(ctx, "Customers.filter(p => p.country == country).map(p => p.name)", map[string]any{"country": "Argentina"}, nil)
```

Über WebSocket sind es JSON-RPC-Nachrichten:

```json
→ { "jsonrpc": "2.0", "id": 1, "method": "query.execute", "params": { "query": "Customers.filter(p => p.country == country).map(p => p.name)", "data": { "country": "Argentina" } } }
← { "jsonrpc": "2.0", "id": 1, "result": [ { "name": "Cactus Comidas para llevar" }, { "name": "Océano Atlántico Ltda." }, { "name": "Rancho grande" } ] }
```

Die Clients Schritt für Schritt in einem eigenen Projekt: [Node](../clients/node/index.md), [Java](../clients/java/index.md),
[C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) und [Rust](../clients/rust/index.md). Die Nachrichten:
[WebSocket API](WebSocket.md).

## 12. Beenden {#12-stop-it}

```sh
docker compose down            # keeps nothing: the database is in the container
```

## Nächste Schritte {#next-steps}

- Mehrere Schemas, jedes mit eigener Route, und die Umgebung jedes Schemas: [Konfiguration](Configuration.md#schemas).
- Benutzer und ihre Rollen, die Limits: [Sicherheit](Security.md).
- Jede REST-Methode: [REST API](Rest.md). Produktion: [Betrieb](Operations.md).
