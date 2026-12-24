# Architektur

Das Data Gateway ist **ein in Rust geschriebener Prozess**, der mehrere Schemas bereitstellt. Jedes Schema hat sein
eigenes λORM; das Gateway legt die Transporte, die Sicherheit und die Administration um sie herum.

![Im Inneren des Data Gateway: die Schichten des Gateways (Ports und Adapter), ein λORM pro Schema und seine Komponenten](images/internals.svg)

## Im Inneren: Rust, Ports und Adapter {#inside}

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

## Das Hexagon: das Data Gateway und λORM {#hexagon}

Das Gateway mit einem Schema von λORM ist ein Hexagon: die Domäne in der Mitte, die Anwendung um sie herum und die
Infrastruktur außen.
Alles, was die Außenwelt berührt, liegt am Rand, und die Abhängigkeiten zeigen nach innen: die Domäne weiß weder, wer
fragt, noch wo die Daten liegen.

![Das Data Gateway als Hexagon: die Domäne in der Mitte, die Anwendung um sie herum und außen die Infrastruktur: eingehend die Transporte, die Views und die Rollen; ausgehend die Stages, die Mappings und die Quellen](images/position-hexagonal.svg)

- **Domäne.** Die [Entitäten](../schema/SchemaDefinition-Domain.md#domain), ihre Beziehungen, Enums und Regeln. Eine Abfrage
  nennt nur, was hier steht: `Orders`, `p.customer`, nie eine Tabelle oder eine Datenbank.
- **Anwendung.** Was auf der Domäne aufbaut, in [Projekten](../schema/SchemaDefinition-Application.md): benannte
  Abfragen, Skripte, Listener, Aufgaben und Funktionen. Sie verwendet nur die Namen der Domäne.
- **Infrastruktur, eingehend.** Die Transporte sind die Ports des Gateways. Dahinter durchläuft jede Anfrage zwei Filter
  des Schemas: ihre [View](../schema/Views.md) sagt, was existiert, und ihre [Rolle](../schema/Roles.md), was sie damit
  tun darf und mit welchen Zeilen.
- **Infrastruktur, ausgehend.** Der Weg jeder Entität zu ihren Daten: die
  [Stage](../schema/SchemaDefinition-Infrastructure.md#stage) wählt ihre Quelle, das
  [Mapping](../schema/SchemaDefinition-Infrastructure.md#mapping) gibt ihre Tabelle und ihre Spalten an, und die
  [Quelle](../schema/SchemaDefinition-Infrastructure.md#source) ist der Port zu einer Datenbank oder einer API, mit ihrem Dialekt und
  ihrer Verbindung.

Die Transporte gehören zum Gateway (`data-gateway.config.yaml`), der Rest zum Schema (`lambdaORM.yaml`). In dieser Datei
stehen die Views, die Rollen, die Stages, die Mappings und die Quellen alle unter `infrastructure`: *eingehend* und
*ausgehend* beschreiben, wie eine Anfrage sie durchläuft. So bleibt jede Änderung an ihrem Platz:

| Was sich ändert | Was bearbeitet wird |
| --- | --- |
| Eine Tabelle oder Spalte wird umbenannt | das Mapping |
| Eine Entität zieht in eine andere Datenbank um | die Quelle und die Regel der Stage |
| Jemand soll weniger oder andere Zeilen sehen | die View oder die Rolle |
| Die Clients verwenden ein anderes Protokoll | die Transporte des Gateways |

In keinem dieser Fälle ändert sich die Domäne, und die Abfragen bleiben, wie sie sind. Die Ausnahme ist eine View oder
eine Rolle, die eine Entität oder eine Eigenschaft verbirgt: eine Abfrage, die sie nennt, schlägt fehl.

## Eine Abfrage, vom Client zu den Quellen {#query}

Der Weg einer Abfrage durch das Hexagon. Ein Benutzer mit der Rolle `sales.clerk` fragt die Bestellungen mit ihrem Kunden
ab, in einer Stage, die die Bestellungen in SQL Server und die Kunden in PostgreSQL hält:

```typescript
Orders.include(p => p.customer)
```

![Ablauf einer Abfrage: der Client, der Transport, das Gateway, λORM und die zwei Quellen, in neun Schritten](images/query-sequence.svg)

1. Der Client sendet die Abfrage und ihre Werte mit seinem Berechtigungsnachweis. Über WebSocket oder MCP ist der Weg
   derselbe.
2. Der Transport findet das Schema der Route und authentifiziert den Benutzer, dessen Rolle dort `sales.clerk` ist.
3. Das Gateway wendet an, was es dieser Rolle hinzufügt: die [Stages, die Aktionen und `maxRows`](Security.md#roles).
4. λORM kompiliert die Abfrage **nur beim ersten Mal**: Es parst und typisiert das Lambda, prüft es gegen die Domäne der
   Rolle, findet die Quelle und die Tabelle jeder Entität und schreibt die Anweisung jedes Dialekts. Das Ergebnis behält
   es [in einem Cache](../Performance.md#compiled-once).
5. Es bindet die Werte und den Kontext der Filter der Rolle als Parameter: nie innerhalb der Anweisung.
6. Es liest die Bestellungen aus ihrer Quelle.
7. Mit den Schlüsseln dieser Bestellungen liest es ihre Kunden aus der anderen:
   [eine Anweisung pro Beziehung](../Performance.md#one-query-per-relation), nie eine pro Zeile.
8. Es setzt jeden Kunden in seine Bestellung ein, im Speicher.
9. Die Antwort geht über denselben Transport zurück: ein JSON-Baum, oder NDJSON im Streaming.

**Ein Schreibvorgang** (`insert`, `update`, `delete`…) nimmt denselben Weg, mit diesen Unterschieden:

- Die Rolle braucht `write` auf die Entität, und ihr [`writeExp`](../schema/Roles.md) sagt, welche Zeilen sie schreiben
  darf.
- Die [Listener](../schema/SchemaExample-Listener.md) des Schreibvorgangs laufen standardmäßig in seiner Transaktion:
  schlägt einer fehl, wird nichts geschrieben.
- Mehrere Schreibvorgänge gehören in eine [Transaktion](../usage/Transaction.md) oder ein [Skript](../usage/Script.md).
  Bei mehreren Datenbanken erfolgt der Commit Quelle für Quelle: es gibt keinen Zwei-Phasen-Commit.

Hat das Schema [Listener](../schema/SchemaDefinition-Application.md#listeners) für die Entität, laufen sie vor und nach
der Anweisung. Um die Schritte einer eigenen Abfrage zu sehen, fragen Sie ihren [Plan](../queries/Metadata.md) ab, der sie
nicht ausführt, oder den [Trace](Rest.md#trace) ihrer Ausführung.

## Die Komponenten {#components}

| Komponente | Was sie tut |
| --- | --- |
| `data-gateway` | das Gateway: die Transporte (REST, WebSocket, MCP, management), die Sicherheit, die Administration, die bereitgestellten Schemas |
| `lambdaorm` | die Engine: die Abfragesprache, die Pläne, die Dialekte, die Ausführung und die Verbindungen zu jeder Quelle |
| `lambdaorm-base` | das Schema (Domäne, Mapping, Quellen, Stages, Views) und die Typen der Abfragen und Anweisungen |
| `expr3` | die Ausdrücke: Lambdas parsen, typisieren und auswerten |
| `typ3s` | die Typen der Daten: ableiten, beschreiben und validieren |
| `h3lp` | dynamische Werte und Hilfsfunktionen, die die anderen teilen |

## Zwei Konfigurationsdateien {#configuration}

Was das Gateway bereitstellt, sagen zwei Arten von YAML-Dateien: **eine pro Schema** (`lambdaORM.yaml`, was die
Daten sind und wo sie liegen) und **eine für das Gateway** (`data-gateway.config.yaml`, wie die Schemas
bereitgestellt werden und wer sie nutzt). Das Schema kennt das Gateway nicht: dieselbe `lambdaORM.yaml` funktioniert
auf jedem Gateway.

### Das Schema: `lambdaORM.yaml` {#schema-file}

Jedes Schema ist ein Workspace (ein Ordner) mit seiner `lambdaORM.yaml`, gegliedert wie der Code: **domain**,
**application** und **infrastructure**.

| Abschnitt | Was er sagt | Mehr |
| --- | --- | --- |
| `domain` | das Geschäftsmodell: Entitäten, ihre Eigenschaften, Beziehungen, Schlüssel, Indizes und Constraints; Enums; abstrakte Entitäten | [Domain](../schema/SchemaDefinition-Domain.md#domain) |
| `application` | die Projekte der Anwendung: benannte Abfragen, Skripte, Listener, Tasks und Funktionen | [Application](../schema/SchemaDefinition-Application.md) |
| `infrastructure` | wo und wie die Daten gespeichert werden: Mappings, Quellen (mit Dialekt und Verbindung), Stages, Views und ihre Rollen, Migrationen, Outbox | [Infrastructure](../schema/SchemaDefinition-Infrastructure.md#infrastructure) |

Die Domäne nennt nie eine Datenbank: eine Abfrage spricht von `Orders`, und die Infrastruktur sagt, dass in diesem
Stage `Orders` eine Tabelle in PostgreSQL und `Customers` eine Collection in MongoDB ist.

### Das Gateway: `data-gateway.config.yaml` {#gateway-file}

Eine Datei für das ganze Gateway: welche Schemas es unter welcher Route bereitstellt, über welche Transporte, mit
welchen Benutzern und Rollen, und seine Grenzen.

| Abschnitt | Was er sagt |
| --- | --- |
| `orm` | die Workspaces und die bereitgestellten Schemas: `path` (ihre Route), `workspace`, `env` (ihre Variablen), Transporte und Grenzen jedes Schemas |
| `transports` | die Ports: `http`, `webSocket`, `mcpHttp` und `management` (jeder lauscht nur, wenn er einen Port hat) |
| `authentication` | wie eine Anfrage beweist, wer sie ist: API-Key, Bearer, Basic, JWT |
| `authorization` | die Benutzer, ihre Schlüssel oder Passwörter und ihre Rollen in jedem Schema (Rollen der Views von λORM) |
| `scripts`, `transactions`, `mcp`, `server` | die Grenzen von Skripten, interaktiven Transaktionen, MCP und Anfragen |
| `admin`, `state` | die Administration (Sitzungen, was sie schreiben darf) und wo das Gateway seinen Zustand hält |

Die Details und jeder Schlüssel: [Konfiguration](Configuration.md) und [Sicherheit](Security.md).

## Begriffe {#concepts}

| Begriff | Was es ist |
| --- | --- |
| **Schema** | ein λORM-Workspace (ein Ordner mit `lambdaORM.yaml`): Domäne, Quellen, Mappings, Stages, Views; unter einer Route bereitgestellt |
| **Route** | wo ein Schema erreicht wird: `/iot/v1/execute`, `/iot/v1/mcp`, `ws://host/iot/v1`; ein einzelnes Schema kann an der Wurzel liegen |
| **Transport** | ein Zugang, auf seinem eigenen Port: `http`, `mcpHttp`, `webSocket` und `management` (die Administration, für die IDE und `dgw`) |
| **Benutzer** | ein Name mit seinen **Rollen** und seinen Schlüsseln oder seinem Passwort (oder den Claims eines Tokens); der Client sendet seine Anmeldedaten in jeder Anfrage |
| **Rolle** | in einem Schema eine Rolle einer View von λORM (`shop.reader`): was sie liest und schreibt; das Gateway fügt ihre Aktionen hinzu (`script`, `transaction`, `stage.import`, `ddl`, …) |
| **Stage** | ein λORM-Szenario eines Schemas (welche Quellen welche Entitäten halten); gewählt mit `options.stage` |

## Eine Anfrage, Schritt für Schritt {#a-request-step-by-step}

1. Ein Client sendet `POST /iot/v1/execute` mit `X-Api-Key: …` und `{ "query": "Orders.filter(…)", "data": {…} }`.
2. Der Transport `http` findet den Benutzer (`agent`, dessen Rolle in `iot/v1` `iot.reader` ist) und das Schema
   `iot/v1`.
3. Die Abfrage wählt nur `Orders` aus, das ihre Rolle liest.
4. λORM übersetzt sie für jede Quelle der Stage, führt sie aus und führt die Ergebnisse zusammen.
5. Die Antwort geht als JSON zurück (oder als NDJSON, im Streaming). Hätte sie Daten geschrieben, hätte ihre Rolle
   `Orders` schreiben müssen.

Was es nicht tut: Es nimmt kein SQL an, nur λORM-Abfragen, übersetzt für jede Quelle; und es ersetzt nicht Ihren
Identitätsanbieter: ein Benutzer ist ein Schlüssel oder ein Passwort seiner Konfiguration oder ein Token Ihres Anbieters
([JWT / OIDC](Security.md#jwt)).
