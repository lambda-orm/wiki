# Node und Rust {#node-and-rust}

Das Data Gateway ist das Gateway auf dem **in Rust geschriebenen λORM**: das Image
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) (ab 9.0.0; 9.7.0 ist die letzte Version),
gebaut aus `packages/data-gateway` des [Repositorys des Data Gateway](https://github.com/lambda-orm/data-gateway). Es
ist das Gateway, das dieses Wiki beschreibt.

Das Gateway auf **Node**, auf [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib), ist **archiviert**: sein
Image ist [`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node) (seine letzte Version
ist 8.3.0; bis 8.2.1 wurde es als `flaviorita/data-gateway` veröffentlicht). Es bekommt keine neuen Versionen.
`@lambdaorm/lib` und seine Kommandozeile `@lambdaorm/cli` sind ebenfalls veraltet ([λORM](LambdaOrm.md#deprecated)).

## Warum Rust {#why-rust}

Dieselben Abfragen, in einem Bruchteil der Zeit: λORM in Rust kompiliert eine Abfrage 7- bis 11-mal schneller, liest
verschachtelte Includes, ohne geteilte Zeilen zu kopieren, verteilt die Lesevorgänge einer Ebene auf mehrere
Verbindungen und dekodiert sie auf anderen Kernen. Eine Seite mit 10 000 Kunden mit ihren Bestellungen, Positionen,
Teilen und Lieferanten (2,7 Millionen gelesene Zeilen, 690 MB NDJSON) braucht **12 s** über das Gateway auf Node und
**5,3 s** über das auf Rust. Siehe [Performance](../Performance.md#the-data-gateway-on-node-and-on-rust).

## Umstieg vom Gateway auf Node {#migration}

Das Gateway auf Rust liest dieselbe [Konfiguration](Configuration.md), lauscht auf denselben Ports und stellt dieselben
Transporte bereit, sodass sich die [IDE](../ide/index.md), [`dgw`](../clients/cli/index.md) und jeder
[Client](../clients/index.md) ohne Änderung damit verbinden. Die Schemas (`lambdaORM.yaml`) und die Abfragen ändern sich
nicht.

1. Ändern Sie das Image: `flaviorita/data-gateway-node:8.3.0` → `flaviorita/data-gateway:9.7.0`. Die Konfiguration wird
   an derselben Stelle eingebunden, `/config/data-gateway.config.yaml` (`DATA_GATEWAY_CONFIG_PATH`), und die Workspaces
   unter `/workspace`; es läuft als Benutzer `1000`.
2. Starten Sie es und lesen Sie sein Log: ein Abschnitt der Konfiguration, den es noch nicht unterstützt, wird gemeldet
   (`"queue" is not supported by data-gateway yet: ignored`), nie stillschweigend ignoriert. Jede Warnung ist eine
   Funktion der [Liste unten](#not-yet).
3. Das Image hat keinen Befehl `lambdaorm`: die Befehle einer Stage (`push`, `pull`, `import`, `migrate`…) laufen aus
   der IDE ([Administration](../ide/Administration.md)) oder mit `dgw` (`dgw push`), über `management`; eine Rolle
   braucht die Aktion `ddl` für `push`, `drop` und `migrate`.
4. Der Zustand des Gateways (die Sitzungen von `management`) wird standardmäßig in SQLite gehalten, unter
   `<orm.workspacePath>/.data-gateway/state.sqlite`; `state.source` legt ihn in PostgreSQL, MySQL, MariaDB, SQL Server
   oder Oracle ab, sodass mehrere Replikate ihn teilen.
5. Der für eine Anwendung generierte Code: `dgw build -l node` schreibt ihn für `@lambdaorm/data-gateway-client-node`,
   nicht für `@lambdaorm/lib` (und `-l java|kotlin|csharp|python|go|rust` für die anderen Clients).

## Unterschiede {#differences}

- **Ein Prozess.** Alle Schemas laufen im selben Prozess (je ein λORM), nicht in Workern: die Variablen ihrer `.env` und
  von `orm.schemas[].env` teilen sich eine Umgebung (eine Variable mit unterschiedlichen Werten in zwei Schemas wird
  gemeldet). `runtime` (Worker, Threads oder Prozesse) wird ignoriert.
- **Der Zustand.** Nur die Sitzungen von `management` liegen in der Datenbank des Zustands; der Zustand der UI, die
  Workbench und der Verlauf leben im Speicher und gehen bei einem Neustart verloren.
- **Überwachen der Workspaces.** Eine Änderung der `lambdaORM.yaml` auf der Festplatte wird nicht erkannt: ein
  Schreibvorgang über die Administration (die IDE, `dgw`) lädt das Schema neu.
- **Neu in Rust:** interaktive Transaktionen, Prozeduren und Funktionen der Datenbanken (`/call`), die Kategorien der
  Datenbankfehler, das MCP der Administration, der Test der Verbindungen und der Code einer Domäne für jede
  Client-Sprache.

## Noch nicht {#not-yet}

Was das Gateway auf Node konnte und das auf Rust (9.7.0) noch nicht kann:

| Bereich | Noch nicht |
| --- | --- |
| Transporte | `mcpWebSocket`, das alte SSE von MCP und zustandsbehaftetes MCP; `subscribe` (antwortet 501): die Abonnements auf Datenänderungen; `/metrics` (antwortet mit leerem Text) und der Export der Traces (der Kontext eines Traces wird fortgeführt, nicht exportiert); `trustedProxies`, `rateLimit`, `server.maxStreams` und Kompression |
| Sicherheit | die Audit-Zeilen der Schreiboperationen; der Ablauf von Schlüsseln (`expiresAt`); die Administration von Rollen und Benutzern (`/admin/roles`) |
| Administration | die Formulare der Projekte der Anwendung; der Verlauf; das Speichern der Workbench; das Schreiben von Dateien in `data/` und `src/` |
| Laufzeit | `queue` (Ausführungen in einer Warteschlange, Kafka: 501), der Dispatcher der `outbox` (λORM schreibt seine Ereignisse trotzdem, und Listener funktionieren), Freigaben von Schreiboperationen, `files`, `cache`, `cluster`, `observability`, `metrics` |

CQRS mit einem [Listener](../schema/SchemaExample-Listener.md) funktioniert auf Rust; [CQRS mit Kafka](../usage/CqrsKafka.md)
und die [Abonnements](Changes.md) gehören zum Gateway auf Node und sind noch nicht in Rust: die Clients haben
`subscribe`, und das Gateway auf Rust lehnt es ab.

## Labs {#labs}

Zwei Labs des [Repositorys des Data Gateway](https://github.com/lambda-orm/data-gateway) betreiben beide Gateways
nebeneinander, jedes auf eigenen Ports, mit einer IDE, die mit beiden verbunden ist:

| Lab | Was |
| --- | --- |
| `lab/two-gateways` | Northwind in PostgreSQL, die beiden Gateways aus einer Konfiguration, und die IDE mit einer Verbindung zu jedem |
| `lab/tpch` | TPC-H (Skalierungsfaktor 1 oder 10) in PostgreSQL 17, die beiden Gateways, die IDE und Grafana (`npm run ide`) |
