# Warum ein Data Gateway {#why}

Diese Seite erklärt, was eine Organisation gewinnt, wenn das Data Gateway zwischen denen steht, die die Daten nutzen, und
den Datenbanken: eine Domäne, Sicherheit, Performance und ein Ort für den Betrieb. Am Ende steht dieselbe Abfrage von
jedem Kanal und über drei Datenbanken.

## Eine Domäne für die ganze Organisation {#domain}

- **Ein Modell über viele Datenbanken.** Die Entitäten von PostgreSQL, SQL Server, Oracle, MongoDB… und von REST- oder
  gRPC-APIs erscheinen als eine Domäne, mit ihren Beziehungen, Enums und Regeln. Eine Abfrage liefert eine Bestellung
  mit ihrem Kunden und dem Produkt jeder Position, auch wenn jedes in einer anderen Engine liegt: λORM teilt sie pro
  Quelle auf und führt die Ergebnisse zusammen ([Eine Abfrage, drei Datenbanken](#one-query-three-databases)).
- **Die Namen der Domäne, nicht die der Tabellen.** Eine Spalte umbenennen, eine Entität in eine andere Datenbank
  verschieben oder eine Tabelle aufteilen ändert die Mappings und die [Stages](../schema/SchemaExample-MultiplesStages.md)
  des Schemas, nicht den Code jedes Verbrauchers. Dieselbe Domäne läuft auf einer SQLite in der Entwicklung und über
  drei Engines in der Produktion.
- **Eine Abfragesprache, aus jeder Sprache.** Dieselbe Abfrage aus den [Clients](../clients/index.md) für Node.js, Java,
  C#, Python, Go und Rust, aus [`dgw`](../clients/cli/index.md), über HTTP und über MCP
  ([Eine Abfragesprache](../index.md#query-language)).
- **KI-Agenten ohne Backend.** Ein Agent entdeckt die Entitäten, ihre Beziehungen und die Abfragesprache über
  [MCP](Mcp.md) und fragt die Daten mit der Rolle seines Benutzers ab, nie mit mehr.

## Sicherheit {#security}

- **Eine View auf die Domäne für jede Rolle.** Jeder Benutzer hat in jedem Schema eine
  [Rolle](Security.md#roles) einer [View](../schema/Views.md): Der Bestelldienst liest und schreibt
  `Orders`, der Support-Agent sieht `Customers` mit maskierten personenbezogenen Daten, die Berichte lesen und schreiben
  nie. Was nicht in seiner View ist, existiert für diesen Benutzer nicht: weder in seinen Abfragen noch in den
  Metadaten noch in dem, was ein KI-Agent über MCP entdeckt.
- **Berechtigungen auf Entitäten, Eigenschaften und Zeilen.** Eine [Rolle](../schema/Roles.md) sagt, welche Entitäten sie
  liest und welche sie schreibt, welche Eigenschaften sie sieht und welche sie ändern darf, und filtert die Zeilen nach
  dem [Kontext](Security.md#context) des Fragenden (sein Mandant, sein Land, seine ID): ein Filter, den
  keine Anwendung vergessen kann.
- **Masken und Verschlüsselung.** Eine View liest eine Eigenschaft durch eine Maske (`maskEmail`, `maskLeft`…) oder
  maskiert, hasht oder entfernt alle [personenbezogenen Daten](../schema/Views.md#personal-data-pii) auf einmal; der
  maskierte Wert ist auch der, nach dem gefiltert und sortiert wird, sodass ein Filter ihn nicht verraten kann. Eine
  Eigenschaft kann [verschlüsselt](../schema/SchemaDefinition-Expressions.md) gespeichert werden, mit einem Schlüssel,
  den nur das Gateway kennt, und nur in den Views entschlüsselt gelesen werden, die sie entschlüsseln.
- **Die Zugangsdaten der Quellen verlassen nie das Gateway.** Die Dienste und Agenten haben einen Schlüssel oder ein
  Token des Gateways oder Ihres Identitätsanbieters ([JWT / OIDC](Security.md#jwt)), nie Benutzer und
  Passwort einer Datenbank. Ein Schlüssel wird im Gateway widerrufen, und kein Verbraucher kann eine Verbindung zu einer
  Datenbank öffnen oder SQL auf ihr ausführen.
- **Kein SQL von außen.** Das Gateway akzeptiert nur λORM-Abfragen: Jede wird vor der Ausführung gegen die Rolle
  geprüft, und ihre Werte reisen als Parameter, nie im Satz.
- **Limits pro Rolle.** Jede Rolle hat ihr `maxRows`, sodass kein Verbraucher versehentlich eine ganze Tabelle liest
  ([Sicherheit](Security.md)).

## Performance {#performance}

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
  hinter einem Load Balancer bringen mehr Durchsatz ([Betrieb](Operations.md)).

Was gemessen wurde, wie Sie es selbst messen und wie Sie es abstimmen: [Performance](../Performance.md).

## Ein Ort für den Betrieb {#operations}

- **Mehrere Schemas pro Instanz**, jedes unter seiner eigenen Route (`/crm`, `/iot/v2`), mit eigenen Variablen und
  Verbindungen: Zwei Versionen einer Domäne können nebeneinander bereitgestellt werden.
- **Administration ohne Neustart.** Die Schemas werden in der [IDE](../ide/index.md) oder mit `dgw` bearbeitet (als YAML
  oder Element für Element), und die Befehle von λORM (`push`, `pull`, `import`, `migrate`…) laufen nach einer Vorschau
  dessen, was sie tun werden.
- **Observability in einer Komponente.** Health-Probes für Kubernetes, Metriken, Logs und der Trace jeder Abfrage
  kommen aus einer Stelle ([Betrieb](Operations.md)).
- **Datenänderungen für alle.** Ein Verbraucher abonniert die Schreibvorgänge einer Entität oder das Ergebnis einer
  Abfrage ([Datenänderungen](Changes.md)).

Siehe die [Funktionen](../Features.md) für eine vollständige Liste.

![Data Gateway](images/architecture.svg)

## Dieselbe Abfrage, von überall {#the-same-query-from-everywhere}

Der Ausdruck `Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])` ist auf jedem Kanal derselbe.

### Ein Client des Gateways {#a-client-of-the-gateway}

Eine API über REST, WebSocket und MCP, der Transport gewählt durch das Schema der URL, in [Node.js](../clients/node/index.md),
[Java](../clients/java/index.md), [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) und
[Rust](../clients/rust/index.md). In Node.js:

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('ws://gateway:8083/northwind', { apiKey: key })
const products = await gateway.execute('Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])', { minPrice: 50 })
```

### Die Kommandozeile {#the-command-line}

[`dgw`](../clients/cli/index.md), für Terminals, Skripte und Pipelines:

```sh
dgw execute 'Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])' --var minPrice=50 -o table
```

### REST, aus jeder Sprache {#rest-from-any-language}

Siehe [REST-API](Rest.md); das OpenAPI-Dokument liegt unter `/openapi.json`.

```python
import requests

products = requests.post("http://gateway:8080/northwind/execute", headers={"X-Api-Key": key}, json={
    "query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])",
    "data": {"minPrice": 50},
}).json()
```

### KI-Agenten {#ai-agents}

Das Gateway spricht [MCP](Mcp.md): ein Agent erkundet die Domäne und fragt sie mit der Rolle seines
Benutzers ab.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *„Welche Produkte kosten mehr als 50?“*: Der Agent liest die Domäne des Schemas aus den Tools und ruft `orm_execute`
> mit `Products.filter(p => p.price > 50).map(p => [p.name, p.price])` auf. Mit einer Rolle, die nur liest, kann er
> nichts ändern.

### Die IDE {#the-ide}

Die [IDE](../ide/index.md), im Browser oder als [Desktop-App](../ide/Download.md): sich mit Gateways verbinden, die Schemas
durchsuchen, jede Entität als Formular lesen, Abfragen mit Autovervollständigung schreiben, Diagramme zeichnen und die
Schemas administrieren.

![Die IDE des Data Gateway](../ide/images/ide-query.png)

## Eine Abfrage, drei Datenbanken {#one-query-three-databases}

Ein weiteres Beispiel, mit einer anderen Aufteilung als im Diagramm des [Überblicks](../index.md). Eine Stage, die den Katalog in MySQL, die Kunden in PostgreSQL und die Bestellungen in MongoDB hält:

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

und ihr Plan in der [IDE](../ide/Plan.md) zeigt, was λORM ausführen wird, ohne es auszuführen: jede Ebene der
Abfrage in der **Domäne**, die Tabelle oder Collection ihres **Mappings**, den Satz im **Dialekt** ihrer Quelle (eine
Aggregation-Pipeline von MongoDB, das SQL von PostgreSQL oder MySQL) und die **Quelle**, auf der er läuft:

![Der Plan der Abfrage: Domäne, Mapping, Dialekt und Quelle jeder Ebene](images/plan-three-databases.svg)

**Eine Abfrage pro Beziehung, nie eine pro Zeile:** Jede Ebene liest die Schlüssel der Ebene darüber mit einem `IN`.
Das Ergebnis ist ein einziger JSON-Baum, als läge alles in einer Datenbank. Siehe [include](../queries/Include.md) und das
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

- Dieselben Rollen auf jedem Transport: was jeder liest und schreibt, ist die [Rolle von λORM](../schema/Roles.md) seiner
  View, die außerdem Zeilen filtern und Eigenschaften maskieren kann; das Gateway fügt die Aktionen hinzu (`script`,
  `transaction`, `stage.import`, `ddl`…).
- Jeder Port kommt aus der Konfiguration (oder einer Variable): ein Transport ohne Port wird nicht bereitgestellt.
- Health-Probes für Kubernetes und der Kontext eines W3C-Traces, in jeder Anfrage fortgeführt
  ([Betrieb](Operations.md)); der [Trace einer Ausführung](Rest.md#trace) zeigt, was λORM für
  eine Abfrage getan hat, Span für Span.
