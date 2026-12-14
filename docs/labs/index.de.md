# Labs {#labs}

Die Labs sind vollständige, lauffähige Beispiele des Data Gateway: Jedes hat sein Schema (`lambdaORM.yaml`), die
Konfiguration des Gateways, eine `docker-compose.yaml` mit dem Gateway und seinen Datenbanken und den Code seiner
Anwendung, Schritt für Schritt in seiner README. Sie verwenden das Image `flaviorita/data-gateway` und `dgw`; wie sie
aufgebaut sind, steht unter [Verwendung](../usage/Usage.md#run-the-gateway).

Die Labs jedes Clients liegen im Repository [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs);
einige größere, die das Gateway testen, liegen im [Repository data-gateway](#labs-of-the-data-gateway-repository).

## dgw {#dgw}

[labs/cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli): das Gateway von der Kommandozeile aus, mit [dgw](../clients/cli/index.md).

| Lab | Was es zeigt |
| --- | --- |
| [01-simple](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple) | Die Befehle von `dgw`; ein vom Gateway bereitgestelltes Schema; ein Bulk-Insert aus einer Datei; Export und Import. |
| [02-extend-model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) | Entitäten, die abstrakte erweitern; Abfragen mit `dgw`: Filter, Includes, Projektionen und Gruppierungen. |
| [03-two-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages) | Zwei Quellen mit verschiedenen Mappings und zwei Stages (`--stage`); eine Stage exportieren und in eine andere importieren. |
| [04-two-datasource-same-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) | Eine Stage, deren Entitäten in verschiedenen Datenbanken liegen; `dgw plan` zeigt, welche Datenbank welchen Teil einer Abfrage ausführt. |
| [05-northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind) | Die Datenbank Northwind: Tabellen und Spalten mit Leerzeichen, zusammengesetzte Schlüssel; Abfragen mit `--var` und `-o table`. |
| [06-northwind-multiples-datasources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) | Northwind in MariaDB, PostgreSQL und MongoDB: Abfragen, die aus mehreren zugleich lesen. |
| [07-northwind-multiples-stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages) | Mehrere Quellen und mehrere Stages: Dieselbe Abfrage liefert dasselbe Ergebnis in einer Quelle oder in mehreren. |
| [08-northwind-cqrs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) | [CQRS](../usage/Cqrs.md): die Stages `default`, `insights` und `cqrs` und ein Listener, der `insights` aktuell hält. |
| [09-client](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/09-client) | Das Gateway als Dienst (REST, WebSocket, MCP): Abfragen, Pläne, Modelle und Constraints mit `dgw` und `curl`. |
| [10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) | `dgw read` und `dgw fetch`: was eine Datenbank enthält und worin sie vom Schema abweicht. |
| [11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) | `dgw pull`: was eine Datenbank enthält, ins Schema übernommen. |
| [12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) | `dgw introspect`: die Entitäten eines JSON im Schema und ihre Tabellen. |
| [13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) | `dgw incorporate`: Entitäten, Tabellen und Daten eines JSON in einem Befehl. |

## Die Clients {#clients}

Die Labs der Clients sind in jeder Sprache dieselben: [Node.js](../clients/node/index.md), [Java](../clients/java/index.md)
(und Kotlin, mit dem Java-Client), [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md)
und [Rust](../clients/rust/index.md). Jedes verbindet sich mit seinem Client mit dem Gateway und verwendet den Code, den
`dgw build` für seine Sprache schreibt.

| Lab | Was es zeigt | Node.js | Java | Kotlin | C# | Python | Go | Rust |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01-basic | Ein Schema bereitstellen, das Modell mit `dgw build` und eine erste Abfrage mit dem Client. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic) |
| 02-queries | Mehrere Abfragen: Includes, Felder, Sortierungen, Seiten und Gruppierungen. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries) |
| 03-repository | Die Repositories von `dgw build`: eine Entität mit ihren Beziehungen einfügen, lesen, ändern, löschen. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository) |
| 04-repository-query | Abfragen, die aus einem Repository Klausel für Klausel gebaut werden: ein Bulk-Insert, ein Filter, eine Projektion, eine Sortierung. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/04-repository-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/04-repository-query) |
| 05-transaction | Mehrere Schreibvorgänge in einer [Transaktion](../usage/Transaction.md), mit einem [Skript](../usage/Script.md); ein fehlschlagendes Skript hinterlässt nichts. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction) |
| 06-typed-query | [Typisierte Abfragen](../usage/TypedQueries.md): mit dem Modell gebaut, vom Compiler geprüft; die Werte gehen als Variablen. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query) |
| 10-fetch | Die Administration aus der Anwendung: die Struktur einer Datenbank und worin sie vom Schema abweicht. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch) |
| 11-pull | Der Befehl `pull` aus der Anwendung: seine Vorschau und sein Job. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull) |
| 12-introspect | Der Befehl `introspect` aus der Anwendung: die Entitäten einiger Daten im Schema. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect) |
| 13-incorporate | Der Befehl `incorporate` aus der Anwendung: Entitäten, Tabellen und Daten, danach abgefragt. | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate) |

Java hat außerdem zwei Labs zu JPA:

- [JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): Jakarta Persistence 3.2 mit dem Provider des Data Gateway statt Hibernate und JDBC; `dgw build -l java --jpa` schreibt die Entitäten.
- [Spring Data JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa): eine Spring-Boot-Anwendung mit `JpaRepository`, abgeleiteten Abfragen und `@Transactional` auf dem Gateway, über den Starter seines Providers.

## Labs des Repositorys data-gateway {#labs-of-the-data-gateway-repository}

Das [Repository data-gateway](https://github.com/lambda-orm/data-gateway) hat unter `lab/` größere Labs, die das
Gateway während der Entwicklung testen und messen. Sie laufen aus einem Checkout dieses Repositorys, nicht allein mit
den veröffentlichten Paketen; einige READMEs sind auf Spanisch.

- **[TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch)** (`lab/tpch`): TPC-H mit Skalierungsfaktor 10 in PostgreSQL 17 (60 Millionen Zeilen): λORM im Streaming bis zu
  60 Millionen Zeilen, mit Blick auf Speicher und Pool; und das Gateway auf Node und auf Rust nebeneinander, mit der IDE
  und Grafana (`npm run stress`, `npm run ide`). Seine Lasttests laufen auf `@lambdaorm/lib`, und sein Rust-Gateway wird
  aus dem Quellcode gebaut, wofür der Quellcode der λORM-Engine nötig ist (nicht öffentlich).
- **[Ilusor](https://github.com/lambda-orm/data-gateway/tree/main/lab/ilusor)** (`lab/ilusor`): Das Gateway und die IDE auf den Datenbanken von Ilusor Cloud, mit seinem Schema, seinen Views,
  Rollen und Benutzern, dazu Observability (Prometheus, OpenTelemetry, Tempo, Loki, Grafana) und Performancetests. Es
  braucht die Datenbanken von Ilusor Cloud: ohne sie läuft es nicht.
- **[neondatabase](https://github.com/lambda-orm/data-gateway/tree/main/lab/neondatabase)** (`lab/neondatabase`): Das Gateway und die IDE in Kubernetes mit Helm, auf PostgreSQL mit der Datenbank
  `employees` von Neon, die Infrastruktur mit Terraform und Ansible. **Im Aufbau**: Heute funktionieren das Lab in
  Docker und sein Ziel `k3s`; die Azure-Ziele sind geplant.
- **[Spring JPA](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa)** (`lab/spring-jpa`): Ein Shop mit Spring Boot 3.5 und Spring Data JPA, unverändert auf dem JPA-Provider des
  Gateways und auf Hibernate ausgeführt, gegen dasselbe PostgreSQL, mit einem Bericht nebeneinander
  (`lab/spring-jpa/run.sh`). Es braucht den Provider, aus dem Repository installiert (`client-java`).
- **[Zwei Gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways)** (`lab/two-gateways`): Das Gateway auf Node und das auf Rust auf demselben Northwind, aus einer
  Konfiguration, jedes auf seinen Ports, und eine IDE, die mit beiden verbunden ist. Es verwendet ältere Images (Gateway
  9.0.1, Node-Gateway 8.3.0, IDE 1.13.2): Das Node-Gateway ist archiviert.

!!! note
    Die Labs von `@lambdaorm/lib` und des Befehls `lambdaorm`
    ([lambdaorm-labs](https://github.com/lambda-orm/lambdaorm-labs)) gehören zur veralteten Node-Bibliothek: Die Labs oben
    sind ihre Fassungen auf dem Data Gateway.
