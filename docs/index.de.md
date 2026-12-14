# λORM Data Gateway {#orm-data-gateway}

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Ihre Daten, ein Modell, jeder Kanal: REST, MCP und WebSocket, per Konfiguration.**

Das Data Gateway veröffentlicht die Schemas von [λORM](data-gateway/LambdaOrm.md) im Netzwerk. Sie beschreiben Ihre
**Domäne** einmal (Entitäten, Beziehungen, Regeln) und wo ihre Daten liegen (eine oder mehrere Datenbanken
verschiedener Engines); das Gateway stellt sie Anwendungen, KI-Agenten und Menschen bereit, mit Benutzern und Rollen und
ohne ein Backend zu schreiben:

- eine **Anwendung**, in jeder Sprache, fragt sie ab und schreibt sie über eine REST-API oder eine WebSocket-Verbindung,
  mit den [Clients](clients/index.md) des Gateways (Node.js, Java, C#, Python, Go, Rust) oder mit einfachem HTTP;
- ein **KI-Agent** erkundet die Domäne und fragt sie über [MCP](data-gateway/Mcp.md) ab, mit der Rolle seines
  Benutzers, nie mehr;
- ein **Mensch** erkundet die Schemas, liest jede Entität als Formular, schreibt Abfragen und zeichnet Diagramme in der
  [IDE](ide/index.md) und führt sie mit [`dgw`](clients/cli/index.md) in einem Terminal oder einer Pipeline aus.

## Eine Abfragesprache {#query-language}

Eine Abfrage ist ein **Lambda-Ausdruck** über der Domäne: der Code, den Sie über ein Array von Objekten schreiben
würden, mit den Beziehungen über ihren Namen. Die Bestellungen der Kunden eines Landes, mit dem Namen des Kunden und
den Positionen jeder Bestellung mit ihrem Produkt, die neuesten zuerst:

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

- **Einfach.** Kein SQL in Strings und keine Joins zu schreiben: `p.customer.country` folgt einer Beziehung, und der
  Join wird aus dem Schema abgeleitet. Dieselbe Abfrage in Prisma, SQLAlchemy, Entity Framework Core oder Hasura ist
  länger ([Vergleich](data-gateway/Comparison.md)).
- **Eine Sprache für jede Client-Sprache und jeden Transport.** Die Abfrage ist ein Text, und derselbe Text läuft aus
  den Client-Bibliotheken für Node.js, Java, Python, Go, C# und Rust, aus [`dgw`](clients/cli/index.md), über HTTP
  (die [REST-API](data-gateway/Rest.md) oder [WebSocket](data-gateway/WebSocket.md)) und über
  [MCP](data-gateway/Mcp.md) für KI-Agenten.
- **Schnell.** Sie wird einmal kompiliert und aufbewahrt; die Datenbank erledigt Filter, Joins, Gruppierungen und
  Seiten; eine Beziehung ist eine Abfrage pro Ebene, nie eine pro Zeile; ein großer Lesevorgang läuft als Stream
  ([Performance](Performance.md)).
- **Über jede Datenbank, oder mehrere.** λORM, die Engine im Gateway, übersetzt sie in SQL, in eine
  Aggregations-Pipeline von MongoDB oder in Aufrufe einer API, auch wenn die Entitäten einer Abfrage in
  **verschiedenen Quellen** liegen.

Die Dialekte von λORM, nach Art (der `dialect:` einer Quelle):

| Art | Dialekte |
| --- | --- |
| Relationales SQL (Server) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`; `DB2`, `DB2zOS`, `DB2iSeries`, `Informix`, `Firebird`, `MaxDB`, `Virtuoso`, `CrateDB`; in der Cloud: `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analytisch, Data Warehouse | `Greenplum`, `Exasol`, `Vertica`, `Teradata`, `SapHana`, `Netezza`, `Databricks`, `Ocient`, `Kylin` |
| Eingebettet | `SQLite` (Alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`, `Derby`, `Access`, `Dbf` |
| Verteilt spaltenorientiert (CQL) | `Cassandra`, `ScyllaDB` |
| Zeitreihen | mit SQL: `TimescaleDB`, `GreptimeDB`, `DolphinDB`; über HTTP: `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream` |
| Dokumente | mit dem MongoDB-Protokoll: `MongoDB`, `FerretDB`, `CosmosDB` (seine MongoDB-API); über HTTP: `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Key-Value | `Redis`, `Valkey`, `Etcd` |
| Textsuche | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc` |

**λORM und das Data Gateway sind in Rust geschrieben**: ein Binary im Docker-Image
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), mit λORM darin.

![Data Gateway](data-gateway/images/architecture.svg)

## Warum das Data Gateway {#why-the-data-gateway}

- **Ein Modell, jede Datenbank.** Abfragen sprechen von `Orders` und `Customers`, nicht von Tabellen, Dialekten oder
  davon, wo jede Entität gespeichert ist. Dieselbe Domäne auf einer SQLite in der Entwicklung und verteilt auf drei
  Engines in der Produktion ist eine Frage der [Stages](schema/SchemaExample-MultiplesStages.md), nicht des Codes.
- **Eine Abfrage über mehrere Datenbanken.** Bestellungen in MongoDB, Kunden in PostgreSQL, Produkte in MySQL: eine
  Abfrage, ein Ergebnis. λORM teilt sie pro Quelle auf und führt die Ergebnisse zusammen, mit einer Abfrage pro
  Beziehung, nie einer pro Zeile.
- **Eine Abfragesprache, jeder Client.** Derselbe Text aus Node.js, Java, Python, Go, C# und Rust, aus `dgw`, über
  HTTP und über MCP; die IDE und die typisierten Clients vervollständigen ihn
  ([warum das zählt](queries/Query-Language.md#javascript-over-your-domain)).
- **Jeder Kanal, ein Satz Rollen.** REST (mit OpenAPI), WebSocket (JSON-RPC) und MCP stellen dieselben Schemas mit
  denselben [Rollen der Views von λORM](data-gateway/Security.md#roles) bereit: ein Agent, dessen Rolle nur liest, kann
  abfragen, nie schreiben, über keinen Transport.
- **Mehrere Schemas pro Instanz**, jedes unter seiner eigenen Route (`/crm`, `/iot/v2`), mit eigenen Variablen und
  Verbindungen.
- **Administration ohne Neustart.** Die Schemas werden in der IDE oder mit `dgw` bearbeitet (als YAML oder Element für
  Element), und die Befehle von λORM (`push`, `pull`, `import`, `migrate`…) laufen nach einer Vorschau dessen, was sie
  tun werden.
- **Schnell, in Rust.** λORM und das Gateway sind in Rust geschrieben: eine Abfrage einmal kompiliert, die Arbeit
  erledigt die Datenbank, eine Abfrage pro Beziehung, Streams mit dem Speicher eines Batches
  ([Performance](Performance.md)).

Die [Funktionen](Features.md) enthalten eine vollständige Liste.

## Architektur {#architecture}

![Im Inneren des Data Gateway: die Schichten des Gateways (Ports und Adapter), ein λORM pro Schema und seine Komponenten](data-gateway/images/internals.svg)

Das Gateway liest **eine Konfigurationsdatei** (`data-gateway.config.yaml`), die sagt, wo die Schemas liegen, wie sie
bereitgestellt werden und wer sie nutzen darf; jedes Schema bleibt in seinem λORM-Workspace (einem Ordner mit seiner
`lambdaORM.yaml`). Jeder Transport lauscht nur, wenn er einen Port hat. Eine Anfrage kommt über einen Transport herein,
wird authentifiziert, erreicht das Schema ihrer Route und wird gegen die Rolle ihres Benutzers dort geprüft; dann
übersetzt λORM die Abfrage für jede Quelle der Stage, führt sie aus und führt die Ergebnisse zusammen.

### Im Inneren {#inside}

Das Data Gateway und λORM sind **in Rust geschrieben**: ein Binary (auf `axum` und `tokio`), ohne zu installierende Laufzeit.

- **Saubere Architektur, Ports und Adapter.** Gateway und λORM sind gleich aufgeteilt: die **Domäne** (die
  Konfiguration, die Benutzer und Rollen, das Schema, die Typen der Abfragen und Anweisungen), die **Anwendung** (die
  Anwendungsfälle: ausführen, Stream, Transaktionen, Skripte, die Administration) und die **Infrastruktur** (die
  Adapter: die eingehenden Transporte, die ausgehenden Verbindungen). Die Anwendung spricht nur mit Ports: ein
  Transport oder eine Datenbank ist ein Adapter hinter einem Port, und ein neuer berührt den Rest nicht.
- **SOLID.** Jede Komponente hat eine einzige Verantwortung und hängt von Abstraktionen ab, nicht von einer Datenbank
  oder einem Transport: ein neuer Dialekt, Transport oder Berechtigungsnachweis ist eine neue Implementierung eines
  Ports, keine Änderung der vorhandenen.
- **Ein λORM pro Schema.** Jedes Schema, das das Gateway bereitstellt, lädt sein eigenes λORM aus seinem Workspace
  (`lambdaORM.yaml`), mit eigenen Variablen und Verbindungspools: die Schemas sind voneinander isoliert und werden
  einzeln neu geladen.
- **Die Dialekte sind Konfiguration.** Jeder Dialekt ist eine YAML-Datei, die die seiner Familie erweitert (SQL,
  NoSQL, Http): seine reservierten Wörter, seine Typen, die Vorlagen seiner DDL und DML, seine Operatoren und
  Funktionen. Eine neue Datenbank einer bekannten Familie ist vor allem eine neue YAML; der Adapter ihrer Verbindung
  ist der einzige Code.
- **Die Abfrage, Schritt für Schritt.** `expr3` parst und typisiert das Lambda; λORM plant es pro Quelle, schreibt die
  Anweisung jedes Dialekts, führt sie aus (parallel, wenn möglich) und verbindet die Ergebnisse im Speicher.

Die Komponenten:

| Komponente | Was sie tut |
| --- | --- |
| `data-gateway` | das Gateway: die Transporte (REST, WebSocket, MCP, management), die Sicherheit, die Administration, die bereitgestellten Schemas |
| `lambdaorm` | die Engine: die Abfragesprache, die Pläne, die Dialekte, die Ausführung und die Verbindungen zu jeder Quelle |
| `lambdaorm-base` | das Schema (Domäne, Mapping, Quellen, Stages, Views) und die Typen der Abfragen und Anweisungen |
| `expr3` | die Ausdrücke: Lambdas parsen, typisieren und auswerten |
| `typ3s` | die Typen der Daten: ableiten, beschreiben und validieren |
| `h3lp` | dynamische Werte und Hilfsfunktionen, die die anderen teilen |

### Begriffe {#concepts}

| Begriff | Was es ist |
| --- | --- |
| **Schema** | ein λORM-Workspace (ein Ordner mit `lambdaORM.yaml`): Domäne, Quellen, Mappings, Stages, Views; unter einer Route bereitgestellt |
| **Route** | wo ein Schema erreicht wird: `/iot/v1/execute`, `/iot/v1/mcp`, `ws://host/iot/v1`; ein einzelnes Schema kann an der Wurzel liegen |
| **Transport** | ein Zugang, auf seinem eigenen Port: `http`, `mcpHttp`, `webSocket` und `management` (die Administration, für die IDE und `dgw`) |
| **Benutzer** | ein Name mit seinen **Rollen** und seinen Schlüsseln oder seinem Passwort (oder den Claims eines Tokens); der Client sendet seine Anmeldedaten in jeder Anfrage |
| **Rolle** | in einem Schema eine Rolle einer View von λORM (`shop.reader`): was sie liest und schreibt; das Gateway fügt ihre Aktionen hinzu (`script`, `transaction`, `stage.import`, `ddl`, …) |
| **Stage** | ein λORM-Szenario eines Schemas (welche Quellen welche Entitäten halten); gewählt mit `options.stage` |

### Eine Anfrage, Schritt für Schritt {#a-request-step-by-step}

1. Ein Client sendet `POST /iot/v1/execute` mit `X-Api-Key: …` und `{ "query": "Orders.filter(…)", "data": {…} }`.
2. Der Transport `http` findet den Benutzer (`agent`, dessen Rolle in `iot/v1` `iot.reader` ist) und das Schema
   `iot/v1`.
3. Die Abfrage wählt nur `Orders` aus, das ihre Rolle liest.
4. λORM übersetzt sie für jede Quelle der Stage, führt sie aus und führt die Ergebnisse zusammen.
5. Die Antwort geht als JSON zurück (oder als NDJSON, im Streaming). Hätte sie Daten geschrieben, hätte ihre Rolle
   `Orders` schreiben müssen.

Was es nicht tut: Es nimmt kein SQL an, nur λORM-Abfragen, übersetzt für jede Quelle; und es ersetzt nicht Ihren
Identitätsanbieter: ein Benutzer ist ein Schlüssel oder ein Passwort seiner Konfiguration oder ein Token Ihres Anbieters
([JWT / OIDC](data-gateway/Security.md#jwt)).

## Schnellstart {#quick-start}

Mit Docker (und Docker Compose), das Northwind-Beispiel aus [Erste Schritte](data-gateway/GettingStarted.md):
PostgreSQL, das Gateway und seine IDE.

```sh
mkdir -p northwind/workspace && cd northwind
W=https://lambda-orm.github.io/wiki/data-gateway/northwind
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/data.json
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
docker compose up -d
```

Legen Sie die Tabellen mit [`dgw`](clients/cli/index.md#install) an und importieren Sie die Daten:

```sh
export BACKEND_KEY=backend-demo-key
dgw profile set northwind --url http://localhost:8080 --admin-url http://localhost:9090 --api-key-env BACKEND_KEY
dgw profile use northwind && dgw login
dgw push --schema /
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: $BACKEND_KEY" \
  -H "Content-Type: application/json" -d @data.json
```

Und fragen Sie sie ab, von überall:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])", "data": {"minPrice": 50}}'
```

Die IDE ist unter `http://localhost:8090`. Die Anleitung erklärt jeden Schritt, MCP und WebSocket:
[Erste Schritte](data-gateway/GettingStarted.md).

## Dieselbe Abfrage, von überall {#the-same-query-from-everywhere}

Der Ausdruck `Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])` ist auf jedem Kanal derselbe.

### Ein Client des Gateways {#a-client-of-the-gateway}

Eine API über REST, WebSocket und MCP, der Transport gewählt durch das Schema der URL, in [Node.js](clients/node/index.md),
[Java](clients/java/index.md), [C#](clients/csharp/index.md), [Python](clients/python/index.md), [Go](clients/go/index.md) und
[Rust](clients/rust/index.md). In Node.js:

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('ws://gateway:8083/northwind', { apiKey: key })
const products = await gateway.execute('Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])', { minPrice: 50 })
```

### Die Kommandozeile {#the-command-line}

[`dgw`](clients/cli/index.md), für Terminals, Skripte und Pipelines:

```sh
dgw execute 'Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])' --var minPrice=50 -o table
```

### REST, aus jeder Sprache {#rest-from-any-language}

Siehe [REST-API](data-gateway/Rest.md); das OpenAPI-Dokument liegt unter `/openapi.json`.

```python
import requests

products = requests.post("http://gateway:8080/northwind/execute", headers={"X-Api-Key": key}, json={
    "query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])",
    "data": {"minPrice": 50},
}).json()
```

### KI-Agenten {#ai-agents}

Das Gateway spricht [MCP](data-gateway/Mcp.md): ein Agent erkundet die Domäne und fragt sie mit der Rolle seines
Benutzers ab.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *„Welche Produkte kosten mehr als 50?“*: Der Agent liest die Domäne des Schemas aus den Tools und ruft `orm_execute`
> mit `Products.filter(p => p.price > 50).map(p => [p.name, p.price])` auf. Mit einer Rolle, die nur liest, kann er
> nichts ändern.

### Die IDE {#the-ide}

Die [IDE](ide/index.md), im Browser oder als [Desktop-App](ide/Download.md): sich mit Gateways verbinden, die Schemas
durchsuchen, jede Entität als Formular lesen, Abfragen mit Autovervollständigung schreiben, Diagramme zeichnen und die
Schemas administrieren.

![Die IDE des Data Gateway](ide/images/ide-query.png)

## Eine Abfrage, drei Datenbanken {#one-query-three-databases}

Eine Stage, die den Katalog in MySQL, die Kunden in PostgreSQL und die Bestellungen in MongoDB hält:

```yaml
stages:
  - name: default
    sources:
      - name: Catalog                                   # MySQL
        condition: entity.in(["Categories","Products"])
      - name: Crm                                       # PostgreSQL
        condition: entity.in(["Address","Customers"])
      - name: Ordering                                  # MongoDB
        condition: entity.in(["Orders","Orders.details"])
```

Die Anwendung weiß es nicht. Sie fragt nach den Bestellungen eines Kunden mit dem Namen des Kunden und, für jede
Position, dem Produkt und seiner Kategorie:

```typescript
Orders
  .filter(p => p.customerId == customerId)
  .include(p => [
    p.customer.map(c => c.name),
    p.details
      .include(d => d.product.include(pr => pr.category.map(c => c.name)).map(pr => pr.name))
      .map(d => [d.quantity, d.unitPrice])
  ])
```

und `plan` zeigt, was λORM ausführen wird, ohne es auszuführen (gekürzt):

```text
Orders            MongoDB     Ordering   aggregate [{ $match: { CustomerID: … } }, { $project: … }]
├─ Customers      PostgreSQL  Crm        SELECT c.CompanyName AS "name", … FROM Customers c WHERE c.CustomerID IN ($1)
└─ Orders.details MongoDB     Ordering   aggregate [{ $unwind: … }, { $match: { OrderID: { $in: … } } }, …]
   └─ Products    MySQL       Catalog    SELECT p.ProductName AS name, … FROM Products p WHERE p.ProductID IN (?)
      └─ Categories MySQL     Catalog    SELECT c1.CategoryName AS name, … FROM Categories c1 WHERE c1.CategoryID IN (?)
```

**Eine Abfrage pro Beziehung, nie eine pro Zeile:** Jede Ebene liest die Schlüssel der Ebene darüber mit einem `IN`.
Das Ergebnis ist ein einziger JSON-Baum, als läge alles in einer Datenbank. Siehe [include](queries/Include.md) und das
[Lab mit mehreren Quellen](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources).

## Kontrollierter Zugriff {#governed-access}

```yaml
authorization:
  users:
    agent:   { roles: [ northwind.shop.reader ],  keys: [ { name: agent,   value: $AGENT_KEY } ] }
    backend: { roles: [ northwind.shop.backend ], keys: [ { name: backend, value: $BACKEND_KEY } ] }
authentication:
  adapter: local
  type: apikey
transports:
  http:       { port: 8080 }    # REST, OpenAPI
  mcpHttp:    { port: 8081 }    # KI-Agenten
  management: { port: 9090 }    # die Administration, für die IDE und dgw (nur internes Netz)
```

- Dieselben Rollen auf jedem Transport: was jeder liest und schreibt, ist die [Rolle von λORM](schema/Roles.md) seiner
  View, die außerdem Zeilen filtern und Eigenschaften maskieren kann; das Gateway fügt die Aktionen hinzu (`script`,
  `transaction`, `stage.import`, `ddl`…).
- Jeder Port kommt aus der Konfiguration (oder einer Variable): ein Transport ohne Port wird nicht bereitgestellt.
- Health-Probes für Kubernetes und der Kontext eines W3C-Traces, in jeder Anfrage fortgeführt
  ([Betrieb](data-gateway/Operations.md)).

## Das Ökosystem {#the-ecosystem}

| Projekt | Veröffentlicht als | Was es ist |
| --- | --- | --- |
| [Data Gateway](data-gateway/GettingStarted.md) | Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | das Gateway in Rust, mit [λORM](data-gateway/LambdaOrm.md) darin: die Schemas über REST, MCP und WebSocket |
| [Data Gateway IDE](ide/index.md) | Docker [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) · [Desktop: Linux, Windows, macOS](ide/Download.md) | die IDE der Gateways: Verbindungen, Explorer, Abfragen, Diagramme, Administration |
| [dgw](clients/cli/index.md) | [Binaries für Linux, Windows, macOS](Downloads.md#dgw) · `go install` | die Kommandozeile eines Data Gateway: Terminals, Skripte und Pipelines |
| [Clients](clients/index.md) | npm, Maven Central, NuGet, PyPI, der Go-Proxy, crates.io ([Downloads](Downloads.md#clients)) | der Client eines Data Gateway in Node.js, Java (und JPA), C#, Python, Go und Rust: eine API über REST, WebSocket und MCP |
| [UI-Komponenten](ide/Embedding.md) | [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) | React-Komponenten: der Abfrage-Editor, die Ergebnisse, der Explorer und die Diagramme |

Alles, was installiert oder heruntergeladen wird, auf einer Seite: [Downloads](Downloads.md). Der Quellcode des
Gateways, seiner IDE, seiner Clients und von `dgw` liegt in
[github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).

## Wie es weitergeht {#where-to-go-next}

| Ich möchte… | Hier beginnen |
| --- | --- |
| ein Gateway auf einer Datenbank betreiben, Schritt für Schritt | [Erste Schritte](data-gateway/GettingStarted.md) |
| die Schemas im Browser oder auf dem Desktop erkunden und administrieren | [IDE](ide/index.md) |
| das Gateway aus meinem Code oder einem Terminal nutzen | [Clients](clients/index.md) |
| die Abfragesprache lernen | [Abfragen](queries/Query-Language.md) |
| die Domäne, die Quellen und die Stages definieren | [Schema](schema/Schema.md) |
| vollständige Beispiele sehen, für jeden Client | [Verwendung](usage/Usage.md) und die [Labs](labs/index.md) |
| das Gateway konfigurieren, absichern und bereitstellen | [Konfiguration](data-gateway/Configuration.md), [Sicherheit](data-gateway/Security.md), [Betrieb](data-gateway/Operations.md) |

## In diesem Abschnitt {#in-this-section}

- [Erste Schritte](data-gateway/GettingStarted.md): von einem leeren Ordner zur REST-API, zur IDE, zu MCP und WebSocket.
- [Funktionen](Features.md): alles, was das Gateway und λORM tun, mit Links.
- [λORM](data-gateway/LambdaOrm.md): die Engine im Gateway: die Abfragesprache, das Schema, die Dialekte.
- [Konfiguration](data-gateway/Configuration.md): die Konfigurationsdatei, Schemas, Umgebung und jeder Schlüssel.
- [Transporte](data-gateway/Transports.md): die Transporte, ihre Routen und Optionen.
- [REST-API](data-gateway/Rest.md), [MCP](data-gateway/Mcp.md), [WebSocket-API](data-gateway/WebSocket.md).
- [Sicherheit](data-gateway/Security.md): Authentifizierung, Benutzer, Rollen und Aktionen, Limits und Fehler.
- [Administration](data-gateway/Admin.md): die in der IDE und mit `dgw` bearbeiteten Workspaces, die Befehle.
- [Betrieb](data-gateway/Operations.md): Docker, Kubernetes, Health und Logs.
- [Vergleich](data-gateway/Comparison.md): λORM und das Data Gateway im Vergleich mit ORMs und Data Gateways des Markts.
- [Performance](Performance.md), [Downloads](Downloads.md), [Änderungsprotokoll](data-gateway/CHANGELOG.md).

## Community {#community}

Fragen, Ideen und Feedback sind willkommen in den [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions)
und auf [Discord](https://discord.com/invite/yXT6XBX2); Issues und Pull Requests in
[github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).
