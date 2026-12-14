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
| `domain` | das Geschäftsmodell: Entitäten, ihre Eigenschaften, Beziehungen, Schlüssel, Indizes und Constraints; Enums; abstrakte Entitäten | [Domain](../schema/SchemaDefinition.md#domain) |
| `application` | die Projekte der Anwendung: benannte Abfragen, Skripte, Listener, Tasks und Funktionen | [Application](../schema/SchemaDefinition-Application.md) |
| `infrastructure` | wo und wie die Daten gespeichert werden: Mappings, Quellen (mit Dialekt und Verbindung), Stages, Views und ihre Rollen, Migrationen, Outbox | [Infrastructure](../schema/SchemaDefinition.md#infrastructure) |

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
