# Funktionen {#features}

Ein Überblick über das, was das Data Gateway heute kann (Gateway 9.52.2), mit Links zu den Seiten, die jede Funktion
beschreiben. Das Data Gateway und λORM, seine Engine, sind in Rust geschrieben: ein Binary in einem Docker-Image. Was
noch nicht verfügbar ist, steht am [Ende](#not-yet).

## Transporte und APIs {#transports-and-apis}

- [REST](data-gateway/Rest.md) mit seinem OpenAPI-Dokument (`/openapi.json`) und Swagger UI (`/doc`): Abfragen,
  Skripte, benannte Abfragen, das Schema und seine Elemente, die Stages; ein Lesevorgang als JSON mit einem `ETag` oder
  [im Streaming als NDJSON](data-gateway/Rest.md#streaming).
- [WebSocket](data-gateway/WebSocket.md): JSON-RPC 2.0, dieselben Methoden, `query.stream` mit Abbruch, und die
  Benachrichtigungen des Gateways (`schema.statusChanged`, `workspace.changed`).
- [Abonnements](data-gateway/Changes.md#subscriptions) auf Datenänderungen, über WebSocket und SSE: die in einer
  Entität geschriebenen Schlüssel oder das neue Ergebnis einer Abfrage, wenn es sich ändert, nur was die Rolle des
  Abonnenten sieht.
- [MCP](data-gateway/Mcp.md) für KI-Agenten (Streamable HTTP, das ältere HTTP+SSE und über WebSocket): jede Operation
  eines Schemas ist ein Tool, mit der Domäne in ihren Beschreibungen; die [Administration](data-gateway/Admin.md) hat
  ein eigenes MCP, dessen schreibende Tools standardmäßig aus sind.
- [Dateien von Eigenschaften](data-gateway/Rest.md#files): signierte URLs für S3 (AWS, MinIO, R2…) und Azure Blob, um
  eine Datei direkt beim Speicher hochzuladen und zu lesen.
- [Mehrere Schemas pro Instanz](data-gateway/Configuration.md), jedes unter seiner eigenen Route, mit eigenen Variablen
  und Verbindungen; ein einzelnes Schema kann an der Wurzel liegen.
- [Die Zeilen einer Abfrage in Dateien](data-gateway/Rest.md#exports) eines Storage des Gateways (ein Ordner, ein FTP oder ein
  S3): JSON Lines, aufgeteilt, komprimiert und verschlüsselt.
- Jeder [Transport](data-gateway/Transports.md) auf seinem eigenen Port, der aus einer Variable kommen kann: ein
  Transport ohne Port wird nicht bereitgestellt.

## Sicherheit {#security}

- [Authentifizierung](data-gateway/Security.md#authentication): API-Keys, Bearer, Basic (Passwörter als scrypt-Hashes)
  und die [Tokens eines Identitätsanbieters](data-gateway/Security.md#jwt) (JWT, OIDC-Discovery, JWKS); global, pro
  Transport oder pro Schema.
- [Benutzer und ihre Rollen](data-gateway/Security.md#roles): in jedem Schema eine Rolle einer View von λORM
  (Entitäten, Eigenschaften, Zeilen); das Gateway fügt seine [Aktionen](data-gateway/Security.md#permissions) hinzu
  (`script`, `transaction`, `call`, `stage.export`, `stage.import`, `ddl`, die Abschnitte des Schemas).
- [Limits pro Rolle](data-gateway/Security.md#roles): die Zeilen einer Lesung, die mit ihren Includes, die Größe einer
  Antwort, die Abfragen pro Minute und die Dauer einer Abfrage.
- [Die Schlüssel des Kontexts, die ein Client wählt](data-gateway/Security.md#context) (`options.context`), geprüft
  durch eine Abfrage des Schemas.
- [Benutzer und Rollen](data-gateway/Admin.md#roles), in der Administration verwaltet, über denen der Konfiguration,
  mit jeder Änderung protokolliert (wer, wann, vorher, nachher, warum).
- [Sitzungen](data-gateway/Transports.md#sessions) von `management`, im Zustand des Gateways gespeichert (standardmäßig
  SQLite, oder eine von seinen Replikaten geteilte Datenbank), sodass sie einen Neustart überstehen.
- Fehler der Datenbanken mit einer `category`, die auf jeder Engine gleich ist (`unique`, `foreign_key`, `not_null`,
  `deadlock`, `query_timeout`…), und die Entität und Aktion, die fehlschlug.

## Administration {#administration}

- [Workspaces](data-gateway/Admin.md), in der [IDE](ide/Administration.md) oder mit `dgw` angelegt, bearbeitet und
  entfernt: die `lambdaORM.yaml` als YAML oder Element für Element (Kommentare, Reihenfolge und Stil bleiben erhalten),
  die Variablen ihrer `.env`; das Schema wird ohne Neustart neu geladen.
- Die Befehle von λORM (`push`, `pull`, `fetch`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`,
  `seed`, `test`) als Jobs, die jeweils nur das ausführen, was ihre Vorschau gezeigt hat.
- Der Code einer Domäne für die Clients: Node, Java (auch mit den Annotationen von JPA), Kotlin, C#, Python, Go und Rust
  (`dgw build -l <Sprache>`).
- [Eine Source, Schritt für Schritt hinzugefügt](ide/SourceWizard.md): aus der Datenbank eines [bekannten
  Produkts](schema/KnownSchemas.md) (411 davon: Keycloak, Grafana, Odoo…), aus jeder anderen Datenbank oder aus
  einer REST-API mit ihrem OpenAPI-Dokument, wobei ihre Entitäten und Eigenschaften gewählt werden. Einige Produkte
  bringen Beispieldaten mit, und einige sind öffentliche Quellen, die sich sofort abfragen lassen.
- [Backups](data-gateway/Rest.md#backups) einer Source oder einer ganzen [Stage](data-gateway/Rest.md#stage-backups), in einen
  [Storage](data-gateway/Configuration.md#storages): angehalten und fortgesetzt, komprimiert, verschlüsselt und signiert, und in
  derselben oder einer anderen Source wiederhergestellt.
- Die [Einstellungen des Gateways](data-gateway/Admin.md#settings): seine Konfiguration angesehen und geändert, und in einem
  Git-Repository aufbewahrt.
- Die Verbindungen der Quellen, getestet bevor sie gespeichert werden, und die Struktur der Datenbanken, wie λORM sie
  liest.
- Der [Verlauf eines Schemas](data-gateway/Admin.md#history): jede Änderung der Administration, mit wer, vorher,
  nachher und ihrem JSON Patch.
- Die [Projekte der Anwendung](data-gateway/Admin.md#projects): ihre Dateien und ihre Elemente (Abfragen, Skripte,
  Funktionen…); eine Funktion oder ein Skript wird nur gespeichert, wenn seine Tests bestehen.
- Die [Workbench](data-gateway/Admin.md#workbench) jedes Workspaces (Projekte, Ordner, Abfragen, Skripte, Diagramme,
  Panels, Leistungstests) und der Zustand der IDE jedes Benutzers, vom Gateway gespeichert.

## Betrieb {#operations}

- Ein Binary im Docker-Image [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), mit dem
  Oracle-Client darin; die Konfiguration wird eingebunden, nie ins Image gebacken.
- [Die Geheimnisse des Deployments](data-gateway/Configuration.md#secrets) in einem Ordner: Ein rotiertes Passwort wird ohne
  Neustart verwendet.
- [Health-Probes](data-gateway/Operations.md) für Kubernetes.
- [OpenTelemetry](data-gateway/Operations.md#opentelemetry): Traces, Metriken (über OTLP und unter `/metrics` für
  Prometheus) und Logs, mit den Standardvariablen `OTEL_*`; der Trace des Aufrufers (`traceparent`) geht im Gateway und
  in λORM weiter.
- [Das Audit der Schreibvorgänge](data-gateway/Security.md#audit): eine JSON-Zeile für jeden, mit wer, was und seinem
  Trace.
- [Der Trace einer Ausführung](data-gateway/Rest.md#trace) (`options.trace`): was λORM für eine Abfrage getan hat, als
  Baum von Spans mit ihren Zeiten (ihre Kompilierung, die Verbindungen, jede Anweisung und ihre Includes).
- Ein Abschnitt der Konfiguration, den es noch nicht unterstützt, wird beim Start gemeldet, nie stillschweigend
  ignoriert.

## Quellen {#sources}

- Jeder [Dialekt von λORM](schema/Engines.md#dialects), nach Art:
  - Relationales SQL (Server): MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, DB2\*, DB2zOS\*, DB2iSeries\*, Informix\*, Firebird\*, MaxDB\*, Virtuoso\*, CrateDB
  - Relationales SQL in der Cloud: AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW
  - Analytisch / Data Warehouse: Greenplum, Exasol\*, Vertica\*, Teradata\*, SapHana\*, Netezza\*, Databricks\*, Ocient\*, Kylin\*
  - Eingebettet: SQLite (alias SqlLite), SQLjs, LibSQL, H2, HSQLDB\*, Derby\*, Access\*, Dbf\*
  - Verteilt spaltenorientiert (CQL): Cassandra\*, ScyllaDB\*
  - Zeitreihen, mit SQL: TimescaleDB, GreptimeDB, DolphinDB\*
  - Zeitreihen, über HTTP: InfluxDB, TDengine, Machbase, IoTDB, TimechoDB, Timestream\*
  - Dokumente, mit dem MongoDB-Protokoll: MongoDB, FerretDB, CosmosDB\* (seine MongoDB-API)
  - Dokumente, über HTTP: CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB
  - Key-Value: Redis, Valkey, Etcd
  - Textsuche: Elasticsearch, OpenSearch, Solr
  - APIs: Http (REST), Grpc
  - \* In Entwicklung: siehe [den Stand jedes Dialekts](schema/Engines.md#dialects).
- [Eine REST-API als Quelle](schema/HttpSource.md): der Dialekt `Http`, mit OAuth2 Client Credentials und aus dem
  Kontext des Aufrufers weitergereichten Headern.
- [Eine gRPC-API als Quelle](schema/GrpcSource.md): der Dialekt `Grpc`, mit der `.proto` der API und den Methoden der
  AIP von Google.
- Eine Abfrage kann mehrere Quellen umfassen, auch verschiedener Engines; die
  [Stages](schema/SchemaExample-MultiplesStages.md) entscheiden, wo jede Entität gespeichert wird.
- [Engines](schema/Engines.md): was zwischen ihnen verschieden ist (Typen, leere Strings, `upsert`, …).

## Abfragesprache {#query-language}

- Eine [Abfragesprache](queries/Query-Language.md) auf Basis von JavaScript-Lambda-Ausdrücken, derselbe Text auf jedem
  Kanal.
- [Select](queries/Select.md), [insert](queries/Insert.md), [bulk insert](queries/BulkInsert.md),
  [update](queries/Update.md) und [delete](queries/Delete.md).
- Implizite [Joins](queries/Join.md) und [Gruppierung](queries/Grouping.md).
- Eager Loading von Beziehungen mit [include](queries/Include.md), auch über Datenbanken hinweg: eine Abfrage pro
  Beziehung, nie eine pro Zeile.
- [Abfragen über Quellen hinweg](queries/CrossSource.md): filtern, abbilden, gruppieren und sortieren nach Feldern von
  Beziehungen, die in anderen Quellen gespeichert sind.
- [JSON-Pfade, Vektoren und Punkte](queries/JsonVectorsPoints.md): `p.meta.address.zip` und `jsonSet`;
  `cosineDistance`, `l2Distance` und `innerProduct` für die Ähnlichkeitssuche (RAG); `distance`, `within` und `inside`
  für Geografie.
- [Operatoren und Funktionen](queries/operatorsAndFunctions/OperatorsAndFunctions.md).
- [Metadaten einer Abfrage](queries/Metadata.md): die Parameter, das Modell, die Constraints und der Ausführungsplan
  einer Abfrage, ohne sie auszuführen; und ihre vollständigen [Metadaten](data-gateway/Rest.md#metadata) (die Source,
  das Mapping und die Tabelle jeder Anweisung, ihre Klauseln wie geschrieben und wie aufgelöst, die Filter des Mappings
  und der View, wie jedes Feld gelesen und geschrieben wird), mit der Aktion `metadata.read`.

## Schreiboperationen und Transaktionen {#writes-and-transactions}

- Inserts mit ihren Kindern (`Orders.insert().include(p => p.details)`), [bulk insert](queries/BulkInsert.md),
  `upsert`, `bulkMerge` und `bulkDelete`.
- `update` und `delete` antworten mit der Zahl der betroffenen Zeilen: 0 bedeutet nicht gefunden oder einen Konflikt
  beim optimistischen Sperren.
- `update().include()` einer Composite-Beziehung speichert das ganze Aggregat.
- [Skripte](usage/Script.md): ein ganzer Anwendungsfall (Variablen, Bedingungen, Schleifen und mehrere Abfragen) in
  einer Transaktion und einem Aufruf.
- [Interaktive Transaktionen](usage/Transaction.md): begin, mehrere Anfragen, commit oder rollback, mit Grenzen für
  Zeit und Anzahl.
- Die Prozeduren und Funktionen der Datenbanken, die das Schema deklariert, über ihren Namen aufgerufen.

## Schema {#schema}

- Ein [Schema](schema/Schema.md) in YAML oder JSON, das die Domäne von der Infrastruktur entkoppelt.
- [Mappings](schema/SchemaDefinition.md) zwischen der Domäne und den Datenbanken, und
  [Vererbung von Entitäten](schema/SchemaExample-Extend.md) (`extends`, von einer oder mehreren Entitäten; die
  abstrakten in `domain.abstracts`).
- [Umgebungsvariablen](schema/SchemaDefinition-EnvironmentVariables.md) für Verbindungen und Geheimnisse.
- Indizes, eindeutige Schlüssel, Constraints, Standardwerte und berechnete Eigenschaften, geschrieben als
  [Ausdrücke](schema/SchemaDefinition-Expressions.md).
- [Stages](schema/SchemaExample-MultiplesStages.md): mehrere Infrastrukturen für dieselbe Domäne (Entwicklung,
  Produktion, CQRS).
- [Listener](schema/SchemaExample-Listener.md), ausgeführt in der Transaktion des Statements, das sie auslöst.
- [Anwendung](schema/SchemaDefinition-Application.md): Projekte mit benannten Abfragen, Skripten und Funktionen.

## Zugriffskontrolle {#access-control}

- [Views](schema/Views.md): Entitäten und Eigenschaften einschränken, maskieren, berechnete hinzufügen, personenbezogene
  Daten (PII) kennzeichnen.
- [Rollen](schema/Roles.md): was jede Rolle einer View liest und schreibt, welche Zeilen und welche Eigenschaften;
  geprüft, wenn das Statement gebaut wird, und sichtbar in seinem Plan.
- [Kontext und Zeilenfilter](schema/Context.md): wer eine Abfrage ausführt, und die Zeilen, die jede View sieht.

## Synchronisation und Migrationen {#synchronization-and-migrations}

- [Synchronisation](schema/SchemaSynchronization.md) zwischen dem Schema und den Datenbanken:
  [push](schema/SchemaSynchronization-Push.md), [pull](schema/SchemaSynchronization-Pull.md),
  [fetch](schema/SchemaSynchronization-Fetch.md) (die Abweichung), [introspect](schema/SchemaSynchronization-Introspect.md)
  und [incorporate](schema/SchemaSynchronization-Incorporate.md), aus der IDE oder mit `dgw`, jeweils mit Vorschau.
- Stage-Befehle auf [einigen Quellen oder Entitäten](schema/SchemaSynchronization.md#some-sources-or-entities).
- [Migrationen](schema/SchemaSynchronization-Migrations.md): Änderungen, die Daten verlieren können, stoppen `push`,
  sofern sie nicht erlaubt sind; jede Änderung wird mit ihrem Rückgängigmachen geschrieben, und `migrate` kehrt zu
  einer Version zurück.
- [Seed](schema/SchemaSynchronization-Seed.md): die Daten, mit denen eine Stage beginnt, nur dort eingefügt, wo sie
  fehlen.

## Performance {#performance}

- [Performance](Performance.md): was es schnell macht und was gemessen wurde.
- Abfragen werden einmal kompiliert und gecacht, mit ihren Werten als Parameter.
- Includes, die die Schlüssel jeder Ebene mit `IN` lesen; die Lesevorgänge einer Ebene auf mehrere Verbindungen
  verteilt und auf anderen Kernen dekodiert.
- Verbindungspools auf jeder Engine; Lesen im Streaming, mit dem Speicher eines Batches.

## Werkzeuge und Clients {#tools-and-clients}

- Die [IDE](ide/index.md) des Data Gateway, im Browser (Docker) oder als [Desktop-App](ide/Download.md):
  Verbindungen, Explorer, Entitätsformulare, Abfragen mit Autovervollständigung, der Abfrage-Assistent, der
  Assistent einer neuen Source, Diagramme und Administration; ihre React-Komponenten sind
  [`@lambdaorm/ui`](ide/Embedding.md).
- [`dgw`](clients/cli/index.md), die Kommandozeile: Abfragen, Skripte, das Schema, die Befehle einer Stage und der Code einer
  Domäne, für Terminals und Pipelines.
- [Clients](clients/index.md) in Node.js, Java, C#, Python, Go und Rust: eine API über REST, WebSocket und MCP,
  Repositories, typisierte Abfragen und Transaktionen; in Java außerdem zwei JPA-Provider (3.1 und 3.2) und die
  Starter für Spring Boot.
- Jede andere Sprache: das OpenAPI-Dokument des Gateways.

## Noch nicht verfügbar {#not-yet}

Das Gateway kann das noch nicht: Ausführungen in einer Warteschlange (Kafka) und die Zustellung der Outbox,
Schreiboperationen, die auf eine Person warten, der Ergebnis-Cache, Ratenlimits pro Adresse, zustandsbehaftetes MCP
und die Replikas zusammen (Valkey). Eine Ausführung in der Warteschlange oder eine Freigabe wird mit `501` beantwortet
([Noch nicht verfügbar](data-gateway/Comparison.md#not-yet)).
