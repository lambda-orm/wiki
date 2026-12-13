# Das Data Gateway auf Rust

**data-gateway** ist das Data Gateway auf dem **in Rust geschriebenen λORM**
([lambdaorm-rust](https://github.com/lambda-orm/lambdaorm-rust): die Crates `lambdaorm`, `lambdaorm-base`, `expr3`,
`h3lp`) statt auf `@lambdaorm/lib` unter Node. Es liest dieselbe [Konfiguration](Configuration.md), lauscht auf denselben
Ports und bedient dieselben Transporte, sodass sich die [IDE](../ide/index.md) und alle [Clients](../clients/index.md) (Node, Go,
Rust, C#, Java, `dgw`) ohne Änderung mit jedem der beiden verbinden.

**Es ist experimentell.** Sein Image ist [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), ab
9.0.0 (`docker pull flaviorita/data-gateway:9.0.1`; bis 8.2.1 war dieses Image das Gateway auf Node, jetzt
[`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node)), gebaut aus
`packages/data-gateway` des [Repositorys des Data Gateway](https://github.com/lambda-orm/data-gateway); die Crates von
λORM in Rust sind noch nicht auf crates.io. Es bedient bereits genug, damit sich die IDE verbindet, ein Schema
durchsucht und abfragt und seine `lambdaORM.yaml` bearbeitet, und für die Clients und MCP; was es noch nicht kann, steht
[weiter unten](#not-yet).

## Warum {#why}

Dieselben Abfragen in einem Bruchteil der Zeit: λORM in Rust kompiliert eine Abfrage 7- bis 11-mal schneller, liest
verschachtelte Includes, ohne geteilte Zeilen zu kopieren, verteilt die Lesevorgänge einer Ebene auf mehrere
Verbindungen und dekodiert sie auf anderen Kernen. Eine Seite mit 10.000 Kunden samt Bestellungen, Positionen, Teilen
und Lieferanten (2,7 Millionen gelesene Zeilen, 690 MB NDJSON) dauert über das Gateway auf Node **12 s** und über das auf
Rust **5,3 s**. Siehe [Performance](../Performance.md#the-data-gateway-on-node-and-on-rust).

## Was es bedient {#what-it-serves}

| Transport | Was |
| --- | --- |
| `http` | `/schemas`, `/transports`, `/openapi.json`, `/doc`; pro Schema: `version`, `health`, `ping`, `whoami`, `typings`, `execute` (JSON mit ETag oder [NDJSON](Rest.md#streaming) mit `Accept: application/x-ndjson`), `plan`, `metadata`, `model`, `parameters`, `constraints`, `queries` und die [benannten Abfragen](Rest.md#named-queries), `script`, das Schema und seine Elemente, `search`, `describe` und die Stages (`exists`, `export`, `import`) |
| `webSocket` | JSON-RPC 2.0 pro Schema, mit den Methoden des Gateways auf Node (`query.stream` mit `query.rows` und `query.cancel`); die Wurzel beantwortet `general.*` und `gateway.schemas`; die Benachrichtigungen `schema.statusChanged` und `workspace.changed`; der Berechtigungsnachweis auch in den Subprotokollen |
| `mcpHttp` | MCP Streamable HTTP, zustandslos, unter `/{schema}/mcp`: die Tools, Ressourcen und Prompts des Gateways auf Node |
| `management` | die Routen von `http` hinter einer [Sitzung](Transports.md#sessions), `/sessions`, was die IDE von `/admin` braucht (wer Sie sind, die Workspaces, die `lambdaORM.yaml` gelesen, validiert und mit ihrer Version geschrieben, Dateien von `data/` und `src/`, Variablen, der Zustand der UI), `/observability` und der WebSocket der Ereignisse |

Authentifizierung `none` und `local` (ein API-Key in einem Header, Bearer, Basic mit Klartext-Passwörtern) und die
[Autorisierung](Security.md) von `authorization.roles` und `users` und von `orm.schemas[].authorization.roles` mit den
Views und Rollen von λORM, wie sie das Gateway auf Node macht. Jeder Port kommt aus seiner Variable (`port:
$DATA_GATEWAY_HTTP_PORT`), und ein Transport, dessen Variable nicht definiert ist, wird nicht bereitgestellt, wie auf
Node.

## Unterschiede zum Gateway auf Node {#differences-with-the-gateway-on-node}

- **Ein Prozess.** Alle Schemas laufen im selben Prozess (je ein λORM), nicht in Workern: Die Variablen ihrer `.env` und
  von `orm.schemas[].env` teilen sich eine Umgebung (eine Variable mit verschiedenen Werten in zwei Schemas wird
  gemeldet).
- **Keine Zustandsdatenbank.** Sitzungen, der Zustand der UI und die Workbench liegen im Speicher: Sie gehen beim
  Neustart verloren.
- **Was es nicht unterstützt, wird beim Start gemeldet**: Ein Abschnitt der Konfiguration, den es ignoriert, sagt es im
  Log.

## Noch nicht {#not-yet}

| Bereich | Noch nicht |
| --- | --- |
| Transporte | `mcpWebSocket`, das veraltete SSE von MCP und zustandsbehaftetes MCP; `subscribe` (501); `/metrics` und die Traces (OTLP); `trustedProxies`, `rateLimit`, `server.maxConcurrent`, `server.maxStreams` und die Kompression |
| Authentifizierung | `jwt`; mit scrypt gehashte Passwörter; das Ablaufen der Keys; die Verwaltung von Rollen und Benutzern |
| Administration | Workspaces anlegen und entfernen; die Formulare der Projekte; die Befehle (`push`, `pull`, `migrate`…) mit ihrer Vorschau; `build`; die Historie; die Workbench speichern; Dateien schreiben |
| Laufzeit | `state` und `cluster` (alles im Speicher); `queue`, `outbox`, Freigaben, `files`, `cache`; das Beobachten der Workspaces (nur ein Schreiben über `/admin` lädt ein Schema neu) |

## Ausführen {#run-it}

Aus einem Checkout des Repositorys des Data Gateway, mit einem Checkout von
[lambdaorm-rust](https://github.com/lambda-orm/lambdaorm-rust) daneben:

```bash
cd packages/data-gateway
cargo build --release
DATA_GATEWAY_CONFIG_PATH=../data-gateway-node/dev/data-gateway.config.yaml cargo run --release

scripts/docker-build.sh       # das Image flaviorita/data-gateway:local
```

Die Konfiguration wird unter `/config/data-gateway.config.yaml` eingehängt (`DATA_GATEWAY_CONFIG_PATH`), wie im Image
auf Node. Zwei Labs führen beide Gateways nebeneinander aus, jedes auf seinen Ports, mit einer IDE, die mit beiden
verbunden ist:

| Lab | Was |
| --- | --- |
| `lab/two-gateways` | Northwind in PostgreSQL, die beiden Gateways aus einer Konfiguration und die IDE mit einer Verbindung zu jedem |
| `lab/tpch` | TPC-H (Skalierungsfaktor 1 oder 10) in PostgreSQL 17, die beiden Gateways, die IDE und Grafana (`npm run ide`) |
