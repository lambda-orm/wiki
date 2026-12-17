# λORM Data Gateway {#orm-data-gateway}

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: Elastic 2.0](https://img.shields.io/badge/License-Elastic%202.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Ein einziger Zugangspunkt zu den Daten der Organisation, für jeden Dienst und jeden KI-Agenten.**

Das Data Gateway ist ein **Dienst, der zwischen denen steht, die die Daten nutzen, und den Datenbanken, die sie
halten**. Dienste in beliebigen Sprachen, KI-Agenten und Menschen verbinden sich nicht mit den Datenbanken: Sie rufen
das Gateway auf, über REST, WebSocket oder [MCP](data-gateway/Mcp.md), und sehen **eine Domäne** (`Customers`,
`Orders`, `Products`), ohne zu wissen, welche Datenbank jede Entität hält, welchen Dialekt sie spricht oder welche
Zugangsdaten sie hat. Das Gateway entscheidet an einer Stelle, wer was sieht und ändert, übersetzt jede Abfrage für
jede Quelle und liefert das Ergebnis zurück.

![Das Data Gateway zwischen den Diensten und KI-Agenten, die die Daten nutzen, und den Datenbanken und APIs, die sie halten](data-gateway/images/position.svg)

Im Beispiel nutzen ein Dienst in Java, einer in Go, eine Web-App und ein Bericht in C# die REST- und WebSocket-APIs,
und zwei KI-Agenten nutzen MCP. Keiner von ihnen hat eine Verbindung zu PostgreSQL, SQL Server, Oracle, MongoDB oder
zur Versand-API: Nur das Gateway hat sie. Für sie ist es eine Blackbox mit einer Domäne darin.

Intern läuft im Gateway [λORM](data-gateway/LambdaOrm.md), seine Engine: λORM macht aus jeder Abfrage der Domäne die
Abfragen jeder Quelle, führt ihre Ergebnisse zusammen und wendet die Views und Rollen an. Seine Abfragesprache, seine
Schemas und seine Dialekte sind in diesem Wiki dokumentiert: [Abfragen](queries/Query-Language.md) und
[Schema](schema/Schema.md).

## Warum ein Data Gateway {#why-the-data-gateway}

### Eine Domäne für die ganze Organisation {#domain}

- **Ein Modell über viele Datenbanken.** Die Entitäten von PostgreSQL, SQL Server, Oracle, MongoDB… und von REST- oder
  gRPC-APIs erscheinen als eine Domäne, mit ihren Beziehungen, Enums und Regeln. Eine Abfrage liefert eine Bestellung
  mit ihrem Kunden und dem Produkt jeder Position, auch wenn jedes in einer anderen Engine liegt: λORM teilt sie pro
  Quelle auf und führt die Ergebnisse zusammen ([Eine Abfrage, drei Datenbanken](#one-query-three-databases)).
- **Die Namen der Domäne, nicht die der Tabellen.** Eine Spalte umbenennen, eine Entität in eine andere Datenbank
  verschieben oder eine Tabelle aufteilen ändert die Mappings und die [Stages](schema/SchemaExample-MultiplesStages.md)
  des Schemas, nicht den Code jedes Verbrauchers. Dieselbe Domäne läuft auf einer SQLite in der Entwicklung und über
  drei Engines in der Produktion.
- **Eine Abfragesprache, aus jeder Sprache.** Dieselbe Abfrage aus den [Clients](clients/index.md) für Node.js, Java,
  C#, Python, Go und Rust, aus [`dgw`](clients/cli/index.md), über HTTP und über MCP
  ([Eine Abfragesprache](#query-language)).
- **KI-Agenten ohne Backend.** Ein Agent entdeckt die Entitäten, ihre Beziehungen und die Abfragesprache über
  [MCP](data-gateway/Mcp.md) und fragt die Daten mit der Rolle seines Benutzers ab, nie mit mehr.

### Sicherheit {#security}

- **Eine Sicht auf die Domäne für jede Rolle.** Jeder Benutzer hat in jedem Schema eine
  [Rolle](data-gateway/Security.md#roles) einer [View](schema/Views.md): Der Bestelldienst liest und schreibt
  `Orders`, der Support-Agent sieht `Customers` mit maskierten personenbezogenen Daten, die Berichte lesen und schreiben
  nie. Was nicht in seiner View ist, existiert für diesen Benutzer nicht: weder in seinen Abfragen noch in den
  Metadaten noch in dem, was ein KI-Agent über MCP entdeckt.
- **Berechtigungen auf Entitäten, Eigenschaften und Zeilen.** Eine [Rolle](schema/Roles.md) sagt, welche Entitäten sie
  liest und welche sie schreibt, welche Eigenschaften sie sieht und welche sie ändern darf, und filtert die Zeilen nach
  dem [Kontext](data-gateway/Security.md#context) des Fragenden (sein Mandant, sein Land, seine ID): ein Filter, den
  keine Anwendung vergessen kann.
- **Masken und Verschlüsselung.** Eine View liest eine Eigenschaft durch eine Maske (`maskEmail`, `maskLeft`…) oder
  maskiert, hasht oder entfernt alle [personenbezogenen Daten](schema/Views.md#personal-data-pii) auf einmal; der
  maskierte Wert ist auch der, nach dem gefiltert und sortiert wird, sodass ein Filter ihn nicht verraten kann. Eine
  Eigenschaft kann [verschlüsselt](schema/SchemaDefinition-Expressions.md) gespeichert werden, mit einem Schlüssel,
  den nur das Gateway kennt, und nur in den Views entschlüsselt gelesen werden, die sie entschlüsseln.
- **Die Zugangsdaten der Quellen verlassen nie das Gateway.** Die Dienste und Agenten haben einen Schlüssel oder ein
  Token des Gateways oder Ihres Identitätsanbieters ([JWT / OIDC](data-gateway/Security.md#jwt)), nie Benutzer und
  Passwort einer Datenbank. Ein Schlüssel wird im Gateway widerrufen, und kein Verbraucher kann eine Verbindung zu einer
  Datenbank öffnen oder SQL auf ihr ausführen.
- **Kein SQL von außen.** Das Gateway akzeptiert nur λORM-Abfragen: Jede wird vor der Ausführung gegen die Rolle
  geprüft, und ihre Werte reisen als Parameter, nie im Satz.
- **Limits pro Rolle.** Jede Rolle hat ihr `maxRows`, sodass kein Verbraucher versehentlich eine ganze Tabelle liest
  ([Sicherheit](data-gateway/Security.md)).

### Performance {#performance}

Ein Gateway fügt einen Netzwerksprung hinzu: Zwischen einem Dienst und seiner Datenbank liegt ein HTTP-Aufruf mehr.
Dieser Sprung ist klein und fest, während das, was das Gateway einspart, mit den Daten wächst:

- **So wenige Abfragen wie möglich, parallel.** Eine Abfrage mit ihren Beziehungen ist ein Satz pro Ebene, nie einer
  pro Zeile (kein „N+1"): eine Seite von 10 000 Bestellungen mit ihrem Kunden und ihren Positionen sind drei Sätze,
  nicht 20 001. Die Lesevorgänge einer Ebene und die verschiedener Quellen laufen gleichzeitig.
- **Ergebnisse, während sie gelesen werden.** Ein großer Lesevorgang geht als Stream (NDJSON über REST, `query.stream`
  über WebSocket, die Streams jedes Clients): Das Gateway sendet die Zeilen in Batches, während es sie liest, und der
  Verbraucher arbeitet mit den ersten, während die übrigen ankommen. Auf PostgreSQL liest es mit einem Cursor der
  Datenbank, mit dem Speicher eines Batches.
- **Das Gateway baut das JSON.** Die Zeilen jeder Ebene zusammenführen, sie unter ihre Eltern hängen (eine Bestellung,
  ihre Positionen, das Produkt jeder Position, ihr Kunde) und das JSON schreiben übernimmt das Gateway, direkt von den
  Zeilen zu den Bytes der Antwort. Jeder Dienst erhält das Dokument, das er braucht, fertig zur Verwendung, statt es in
  seinem eigenen Prozess zu bauen.
- **In Rust.** Das Gateway und λORM sind ein Binary in Rust, auf einer asynchronen Runtime über alle Kerne und ohne
  Garbage Collector: Ein großer Lesevorgang belegt einen Thread, während die kleinen Abfragen anderer in anderen
  weiterlaufen. Eine Abfrage wird einmal kompiliert und aufbewahrt; die folgenden Ausführungen binden nur ihre Werte.
- **Ein Pool statt einem pro Dienst.** Zehn Dienste mit Pools von 10 sind 100 Verbindungen zur Datenbank; das Gateway
  hat seinen Pool, einmal dimensioniert.
- **Es skaliert horizontal.** REST, WebSocket und zustandsloses MCP brauchen keine Session-Affinität: Mehr Replikas
  hinter einem Load Balancer bringen mehr Durchsatz ([Betrieb](data-gateway/Operations.md)).

Was gemessen wurde, wie Sie es selbst messen und wie Sie es abstimmen: [Performance](Performance.md).

### Ein Ort für den Betrieb {#operations}

- **Mehrere Schemas pro Instanz**, jedes unter seiner eigenen Route (`/crm`, `/iot/v2`), mit eigenen Variablen und
  Verbindungen: Zwei Versionen einer Domäne können nebeneinander bereitgestellt werden.
- **Administration ohne Neustart.** Die Schemas werden in der [IDE](ide/index.md) oder mit `dgw` bearbeitet (als YAML
  oder Element für Element), und die Befehle von λORM (`push`, `pull`, `import`, `migrate`…) laufen nach einer Vorschau
  dessen, was sie tun werden.
- **Observability in einer Komponente.** Health-Probes für Kubernetes, Metriken, Logs und der Trace jeder Abfrage
  kommen aus einer Stelle ([Betrieb](data-gateway/Operations.md)).
- **Datenänderungen für alle.** Ein Verbraucher abonniert die Schreibvorgänge einer Entität oder das Ergebnis einer
  Abfrage ([Datenänderungen](data-gateway/Changes.md)).

Siehe die [Funktionen](Features.md) für eine vollständige Liste.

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

## Architektur {#architecture}

Das Gateway liest **eine Konfigurationsdatei** (`data-gateway.config.yaml`), die sagt, wo die Schemas liegen, wie sie
bereitgestellt werden und wer sie nutzen darf; jedes Schema bleibt in seinem λORM-Workspace (einem Ordner mit seiner
`lambdaORM.yaml`). Jeder Transport lauscht nur, wenn er einen Port hat. Eine Anfrage kommt über einen Transport herein,
wird authentifiziert, erreicht das Schema ihrer Route und wird gegen die Rolle ihres Benutzers dort geprüft; dann
übersetzt λORM die Abfrage für jede Quelle der Stage, führt sie aus und führt die Ergebnisse zusammen.

Das Innere des Gateways, seine zwei Konfigurationsdateien und seine Komponenten: [Architektur](data-gateway/Architecture.md).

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
  ([Betrieb](data-gateway/Operations.md)); der [Trace einer Ausführung](data-gateway/Rest.md#trace) zeigt, was λORM für
  eine Abfrage getan hat, Span für Span.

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

## Lizenz {#license}

Das Data Gateway, seine IDE und λORM sind source-available unter der [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2): Sie dürfen sie
kostenlos nutzen, ändern und weitergeben, auch in kommerziellen Produkten und in Produktion, aber nicht Dritten als
gehosteten oder verwalteten Dienst (Managed Service) anbieten. Wer sie als verwalteten Dienst anbieten möchte, wendet
sich an den Autor (flaviolrita@proton.me). Die Clients und `dgw` stehen unter der MIT-Lizenz. Was die Lizenz erlaubt: [Lizenz](usage/License.md).
