# Labs {#labs}

Die Labs sind vollständige, lauffähige Beispiele des Data Gateway: Jedes hat sein Schema (`lambdaORM.yaml`), die
Konfiguration des Gateways, eine `docker-compose.yaml` mit dem Gateway und seinen Datenbanken und den Code seiner
Anwendung, Schritt für Schritt in seiner README. Sie verwenden das Image `flaviorita/data-gateway` und `dgw`; wie sie
aufgebaut sind, steht unter [Verwendung](../usage/Usage.md#run-the-gateway).

Die Labs jedes Clients liegen im Repository [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs), mit den [Tests](#tests);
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

## Tests {#tests}

Der Ordner [test](https://github.com/lambda-orm/data-gateway-labs/tree/main/test) von data-gateway-labs enthält die automatischen Tests des Gateways. Jeder läuft in Docker mit einem
Befehl, für sich allein, und hinterlässt einen Bericht: sie sind auch Labs, um das Gateway mit Ihrer Engine oder Ihrer Sprache zu sehen.

```sh
./test/dialects/postgres/start --wait     # ein Test, etwa 30 Sekunden
./test/all                                # die Dialekte und die Clients, mit einer Zusammenfassung: etwa eine Stunde
```

Sie brauchen nur Docker mit Compose, `bash` und `flock` (Linux). [Die Fälle](https://github.com/lambda-orm/data-gateway-labs/blob/main/test/CASES.md) sagt, was jeder ausführt und was er antworten muss.

### Die Engines {#tests-engines}

[test/dialects](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects): dieselben 78 Fälle auf 22 Datenbank-Engines.

| Engine | Was es prüft |
| --- | --- |
| [PostgreSQL 17](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/postgres) | die Referenz der relationalen Engines |
| [MySQL 8.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mysql) | seine Typen und höchstens 65 535 Parameter pro Anweisung |
| [MariaDB 11.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mariadb) | dass es dasselbe antwortet wie MySQL, mit eigenem Dialekt |
| [SQL Server 2022](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/sqlserver) | seine Seiten, seine Typen und seine Fehler |
| [Oracle 23ai Free](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/oracle) | seine reservierten Namen, seine Datumswerte und ein leerer Text, der null ist |
| [MongoDB 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/mongodb) | die Abfragen als Aggregations-Pipelines, die Relationen als `$lookup`, und Transaktionen |
| [TimescaleDB](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/timescaledb) | dass die Erweiterung nichts an dem ändert, was auf PostgreSQL funktioniert |
| [Greenplum 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/greenplum) | das Protokoll von PostgreSQL auf einer verteilten Engine, die die Fremdschlüssel nicht prüft |
| [CrateDB 5.10](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/cratedb) | das Protokoll von PostgreSQL ohne Transaktionen, und Schreibvorgänge, die eine Sekunde später gelesen werden |
| [H2 2.3](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/h2) | das Protokoll von PostgreSQL auf einer Java-Engine |
| [libSQL](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/libsql) | der Dialekt von SQLite über HTTP, mit seiner Grenze für die Größe einer Antwort |
| [FerretDB 2.1](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/ferretdb) | das Protokoll von MongoDB auf PostgreSQL |
| [Redis 7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/redis) | dass λORM auf einer Key-Value-Engine selbst filtert, sortiert und aggregiert |
| [Valkey 8](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/valkey) | dass es dasselbe antwortet wie Redis |
| [etcd 3.5](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/etcd) | dasselbe auf der Key-Value-Engine von Kubernetes |
| [CouchDB 3.4](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/couchdb) | Dokumente über HTTP, mit ihren Revisionen |
| [Couchbase 7.6](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/couchbase) | Dokumente in einem Keyspace, über seinen Abfragedienst |
| [Elasticsearch 8.17](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/elasticsearch) | ein Suchindex als Datenbank: sein Mapping und sein Refresh |
| [OpenSearch 2.18](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/opensearch) | dass es dasselbe antwortet wie Elasticsearch |
| [Solr 9.7](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/solr) | ein Such-Core: sein Schema und seine Commits |
| [DynamoDB (dynamodb-local)](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/dynamodb) | Tabellen nach Schlüssel, mit der Version, die AWS zum Entwickeln gibt |
| [Azure Cosmos DB (Emulator)](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/dialects/cosmosdb) | Dokumente in einem Container, mit seinem Emulator |

### Die Sprachen {#tests-languages}

| Test | Was es zeigt | dgw | Node.js | Java | JPA | Kotlin | C# | Python | Go | Rust |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [clients](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients) | die 78 Fälle mit jedem Client: alle liefern dasselbe Ergebnis | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/dgw) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/node) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/java) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/java-jpa) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/kotlin) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/csharp) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/python) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/go) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/clients/rust) |
| [performance](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance) | große Abfragen, bis zu einer Million Zeilen: Zeit, Speicher und CPU jeder Sprache | — | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/node) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/java-client) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/java-jpa) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/kotlin) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/csharp) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/python) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/go) | [lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/performance/rust) |

### Der Vergleich mit anderen ORMs {#tests-comparison}

[test/comparison](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison): dieselben Abfragen mit λORM und mit den ORMs jeder Sprache. Die Ergebnisse stehen in
[Performance](../Performance.md) und im Vergleich jedes Clients.

| Lab | Gegen | Ergebnisse |
| --- | --- | --- |
| [Java](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java) | Hibernate, und der JPA-Provider des Gateways | [Vergleich](../clients/java/Comparison.md) |
| [Java, Schreibvorgänge](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/java-writes) | die Schreibvorgänge mit dem Client, mit JPA und mit Hibernate | [Vergleich](../clients/java/Comparison.md) |
| [Node.js](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/node) | Prisma, TypeORM | [Vergleich](../clients/node/Comparison.md) |
| [Python](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/python) | SQLAlchemy | [Vergleich](../clients/python/Comparison.md) |
| [C#](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/csharp) | EF Core | [Vergleich](../clients/csharp/Comparison.md) |
| [Go](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/go) | GORM | [Vergleich](../clients/go/Comparison.md) |
| [Rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust) | Diesel, SeaORM | [Vergleich](../clients/rust/Comparison.md) |
| [Rust, λORM im Programm](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/comparison/rust-direct) | λORM als ORM von Rust, ohne das Gateway | [Vergleich](../clients/rust/Comparison.md) |

### Nebenläufigkeit {#tests-concurrency}

[test/concurrency](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency): viele gleichzeitige Aufrufe gegen eine oder mehrere Repliken, hinter einem Load Balancer.

| Lab | Was es zeigt |
| --- | --- |
| [load](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/load) | eine Replik mit immer mehr gleichzeitigen Aufrufen: wie viel sie gut beantwortet |
| [scale](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/scale) | dieselbe Last mit 1, 2 und 4 Repliken: wie viel mehr sie beantworten |
| [elastic](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/elastic) | bei konstanter Last werden Repliken hinzugefügt, entfernt und beendet: das Gateway ändert seine Größe ohne Unterbrechung |
| [consistency](https://github.com/lambda-orm/data-gateway-labs/tree/main/test/concurrency/consistency) | gleichzeitige Schreibvorgänge auf denselben Daten, von 3 Repliken: nichts geht verloren und nichts wird verdoppelt |

## Labs des Repositorys data-gateway {#labs-of-the-data-gateway-repository}

Das [Repository data-gateway](https://github.com/lambda-orm/data-gateway) hat unter `lab/` größere Labs, die das
Gateway während der Entwicklung testen und messen. Sie laufen aus einem Checkout dieses Repositorys, nicht allein mit
den veröffentlichten Paketen; einige READMEs sind auf Spanisch.

- **[TPC-H](https://github.com/lambda-orm/data-gateway/tree/main/lab/tpch)** (`lab/tpch`): TPC-H mit Skalierungsfaktor 10 in PostgreSQL 17 (60 Millionen Zeilen): λORM im Streaming bis zu
  60 Millionen Zeilen, mit Blick auf Speicher und Pool, und das Gateway mit der IDE und Grafana (`npm run stress`,
  `npm run ide`). Sein Gateway wird aus dem Quellcode des Repositorys kompiliert, mit den Crates von λORM aus
  crates.io (der erste Start dauert einige Minuten); sein Vergleich mit JPA (`jpa/run.sh`) verwendet das Image
  `flaviorita/data-gateway:latest`. [Seine Konfiguration](https://github.com/lambda-orm/data-gateway-lab-tpch-config) ist ein Beispiel für eine in einem
  [Repository](../data-gateway/Configuration.md#repository): die Einstellungen des Gateways, das Schema und die Workbench.
- **[Ilusor](https://github.com/lambda-orm/data-gateway/tree/main/lab/ilusor)** (`lab/ilusor`): Das Gateway (`flaviorita/data-gateway:9.38.2`) und die IDE (beim Start aus dem Quellcode gebaut) auf
  den Datenbanken von Ilusor Cloud, mit seinem Schema, seinen Views, Rollen und Benutzern, dazu Observability
  (Prometheus, OpenTelemetry, Tempo, Loki, Grafana) und Performancetests. Es braucht die Datenbanken von Ilusor Cloud:
  ohne sie läuft es nicht.
- **[neondatabase](https://github.com/lambda-orm/data-gateway/tree/main/lab/neondatabase)** (`lab/neondatabase`): Das Gateway (`flaviorita/data-gateway` 9.38.2) und die IDE (`flaviorita/data-gateway-ide` 1.38.1) in
  Kubernetes mit Helm, auf PostgreSQL mit der Datenbank `employees` von Neon, die Infrastruktur mit Terraform und
  Ansible. **Im Aufbau**: Heute funktionieren das Lab in Docker und sein Ziel `k3s`; die Azure-Ziele sind geplant.
- **[Spring JPA](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa)** (`lab/spring-jpa`): Ein Shop mit Spring Boot 3.5 und Spring Data JPA, unverändert auf dem JPA-Provider des
  Gateways und auf Hibernate ausgeführt, gegen dasselbe PostgreSQL, mit einem Bericht nebeneinander
  (`lab/spring-jpa/run.sh`). Es braucht den Provider, aus dem Repository installiert (`client-java`); das Gateway ist
  `flaviorita/data-gateway:latest` (`DATA_GATEWAY_IMAGE` für ein anderes Tag).
- **[Nebenläufigkeit](https://github.com/lambda-orm/data-gateway/tree/main/lab/concurrency)** (`lab/concurrency`): Viele verschiedene Abfragen gleichzeitig gegen das Gateway eines Images, immer mehr, bis es nicht mehr gut
  antwortet, auf einem Shop mit eigenem PostgreSQL. Es nimmt auch eigene Abfragen (`./lab.sh up`, `./lab.sh run`). Es
  braucht Docker, Node.js und Rust.
- **[RNAcentral](https://github.com/lambda-orm/data-gateway/tree/main/lab/rnacentral)** (`lab/rnacentral`): Das Gateway und die IDE auf einer echten öffentlichen Datenbank, dem PostgreSQL von RNAcentral (EMBL-EBI),
  nur lesend: um den [Assistenten der IDE](../ide/SourceWizard.md) zu testen, der die Entitäten aus einer Datenbank
  übernimmt, mit einem Benutzer pro Rolle (`lab/rnacentral/lab.sh start`). Es braucht Zugang zum Internet.
- **[Zwei Gateways](https://github.com/lambda-orm/data-gateway/tree/main/lab/two-gateways)** (`lab/two-gateways`): Das Gateway in Rust (`flaviorita/data-gateway:9.38.2`) und das frühere in Node.js nebeneinander auf derselben
  Northwind, und eine IDE mit einer Verbindung zu jedem.
