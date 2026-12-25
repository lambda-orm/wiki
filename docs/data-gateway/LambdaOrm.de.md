# λORM {#orm}

λORM ist die Engine im Data Gateway: eine **Abfragesprache** über die Domäne eines Schemas und ihre Übersetzung für
jede Datenbank. Sie liest das Schema jedes Workspaces (`lambdaORM.yaml`), übersetzt jede Abfrage in die Sprache jeder
Quelle (SQL, eine MongoDB-Pipeline, Aufrufe einer API), führt sie aus und führt die Ergebnisse zusammen. Wie das
Gateway ist sie in **Rust** geschrieben: das Image [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway)
hat ein Binary, `data-gateway`, mit λORM und seinen Treibern darin. Es gibt nichts weiter zu installieren.

```text
  eine Abfrage (Text)       das Schema (lambdaORM.yaml)              die Quellen der Stage
  Orders.filter(…)   ──►   parsen · gegen die Domäne prüfen   ──►   PostgreSQL · MySQL · MongoDB · …
  .include(…)              · die Rolle der View anwenden          ein Statement pro Quelle und Ebene
                           · Plan pro Quelle · Cache              │
                                                                  ▼
                     ◄──  ein JSON-Baum (oder NDJSON, im Streaming) ◄── die Ergebnisse zusammenführen
```

Schritt für Schritt, mit einem Sequenzdiagramm: [Eine Abfrage, vom Client zu den Quellen](Architecture.md#query). Wo jeder
Teil des Schemas wirkt: [Das Hexagon](Architecture.md#hexagon).

## Die Abfragesprache {#query-language}

Eine Abfrage ist ein **Lambda-Ausdruck** über die Entitäten der Domäne, der Code, den Sie über ein Array von Objekten
schreiben würden: `filter`, `map`, `sort`, `page`, `include`, `groupBy` und die Schreibvorgänge `insert`, `update`,
`delete`, `bulkInsert`, `upsert`. Die Bestellungen der Kunden eines Landes, mit dem Namen des Kunden und den Positionen
jeder Bestellung mit ihrem Produkt, die neuesten zuerst:

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

- **Einfach.** Kein SQL in Strings, keine neue Syntax zu lernen: die Arrow Functions von JavaScript oder die Lambdas
  von C# und Java, über der Domäne. Beziehungen werden über ihren Namen verfolgt (`p.customer.country`): der Join wird
  aus dem Schema abgeleitet. Ein Include bringt eine Beziehung als verschachteltes Objekt, mit den Eigenschaften, die
  Sie wählen.
- **Eine Sprache für jede Client-Sprache und jeden Transport.** Die Abfrage ist ein Text, und derselbe Text ist der
  Body von `POST /execute`, das Argument von `dgw execute`, das Tool `orm_execute` von MCP, eine Nachricht über
  WebSocket und `execute` in den [Clients](../clients/index.md) für Node.js, Java, C#, Python, Go und Rust. Die IDE
  vervollständigt sie beim Tippen, ein KI-Agent schreibt sie wie ein Mensch, und
  [typisierte Abfragen](../usage/TypedQueries.md) bauen sie aus dem Modell jeder Sprache.
- **Sicher.** Die Werte reisen als Variablen, immer als Parameter der Anweisung, nie in ihr. Die Rolle des Aufrufers
  entscheidet, welche Entitäten, Eigenschaften und Zeilen die Abfrage erreicht.
- **Schnell.** Eine Abfrage wird einmal kompiliert und aufbewahrt; Filter, Joins, Gruppierungen, Sortierungen und
  Seiten laufen in der Datenbank; eine Beziehung ist eine Abfrage pro Ebene, nie eine pro Zeile; ein großer
  Lesevorgang läuft als Stream. Siehe [Performance](../Performance.md).
- **Über Datenbanken hinweg.** Eine Abfrage kann Entitäten mehrerer Quellen lesen, SQL und NoSQL: λORM teilt sie nach
  Quelle auf und führt die Ergebnisse zusammen.

Die ganze Sprache steht unter [Abfragen](../queries/Query-Language.md):
[select](../queries/Select.md), [join](../queries/Join.md), [Gruppierung](../queries/Grouping.md),
[include](../queries/Include.md), [insert](../queries/Insert.md), [update](../queries/Update.md),
[delete](../queries/Delete.md), [über Quellen hinweg](../queries/CrossSource.md) und die
[Operatoren und Funktionen](../queries/operatorsAndFunctions/OperatorsAndFunctions.md). Wie dieselbe Abfrage in
Prisma, SQLAlchemy, Entity Framework Core und Hasura aussieht: [Vergleich](Comparison.md).

Ohne eine Abfrage auszuführen, antwortet λORM, was es tun würde: `plan` (die Anweisung jeder Quelle), `model` (die
Form ihres Ergebnisses), `parameters`, `constraints` und `metadata` ([Metadaten](../queries/Metadata.md)). Über das
Gateway sind das Methoden der [REST-API](Rest.md), von [WebSocket](WebSocket.md) und Tools von [MCP](Mcp.md).

## Das Schema {#schema}

Ein Schema ist eine YAML- (oder JSON-)Datei, `lambdaORM.yaml`, im Ordner seines Workspaces. Es trennt, **was** die Daten
sind, davon, **wo** sie gespeichert werden:

| Abschnitt | Was er sagt | Siehe |
| --- | --- | --- |
| `domain` | die Entitäten, ihre Eigenschaften, Schlüssel, Indizes, Beziehungen, Constraints und Standardwerte; Enums; abstrakte Entitäten und `extends` | [Definition](../schema/SchemaDefinition.md), [Composite](../schema/SchemaDefinition-Composite.md) |
| `infrastructure.mappings` | wie jede Entität und Eigenschaft in einer Datenbank heißt (`Products` → `Products`, `price` → `UnitPrice`) | [Definition](../schema/SchemaDefinition.md) |
| `infrastructure.sources` | jede Datenbank oder API: ihr Dialekt, ihr Mapping und ihre Verbindung (meist eine Variable, `${NORTHWIND_DB}`) | [Engines](../schema/Engines.md), [Variablen](../schema/SchemaDefinition-EnvironmentVariables.md) |
| `infrastructure.stages` | welche Quellen welche Entitäten halten: eine Stage für die Entwicklung, eine andere für die Produktion, eine Schreib- und eine Leseseite | [mehrere Stages](../schema/SchemaExample-MultiplesStages.md), [mehrere Quellen](../schema/SchemaExample-StageMultiplesSources.md) |
| `infrastructure.views` | was jeder Aufrufer sieht: Entitäten, Eigenschaften, Masken und die **Rollen** jeder View (was jede liest und schreibt, welche Zeilen) | [Views](../schema/Views.md), [Rollen](../schema/Roles.md), [Kontext](../schema/Context.md) |
| `application` | Projekte mit benannten Abfragen, Skripten, Listenern, Tasks und Funktionen | [Anwendung](../schema/SchemaDefinition-Application.md), [Listener](../schema/SchemaExample-Listener.md) |

Das Gateway übernimmt die Rollen der Views, wie sie sind: ein Benutzer des Gateways hat in jedem Schema eine Rolle einer
View von λORM, und das Gateway fügt nur die Aktionen hinzu, die λORM nicht kennt (`script`, `transaction`,
`stage.import`, `ddl`…). Siehe [Sicherheit](Security.md#roles).

Das Schema wird in der IDE ([Administration](../ide/Administration.md)), mit `dgw schema …` oder als Datei in seinem
Workspace bearbeitet. Alles darüber steht unter [Schema](../schema/Schema.md).

## Die Dialekte {#dialects}

Jede Quelle eines Schemas hat einen `dialect`, den Wert von `dialect:` in ihrer Definition. λORM spricht mit eigenen Treibern in Rust diese, nach Art:

| Art | Dialekte |
| --- | --- |
| Relationales SQL (Server) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`; `DB2`\*, `DB2zOS`\*, `DB2iSeries`\*, `Informix`\*, `Firebird`\*, `MaxDB`\*, `Virtuoso`\*, `CrateDB`; in der Cloud: `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analytisch, Data Warehouse | `Greenplum`, `Exasol`\*, `Vertica`\*, `Teradata`\*, `SapHana`\*, `Netezza`\*, `Databricks`\*, `Ocient`\*, `Kylin`\* |
| Eingebettet | `SQLite` (Alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`\*, `Derby`\*, `Access`\*, `Dbf`\* |
| Verteilt spaltenorientiert (CQL) | `Cassandra`\*, `ScyllaDB`\* |
| Zeitreihen | mit SQL: `TimescaleDB`, `GreptimeDB`, `DolphinDB`\*; über HTTP: `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream`\* |
| Dokumente | mit dem MongoDB-Protokoll: `MongoDB`, `FerretDB`, `CosmosDB`\* (seine MongoDB-API); über HTTP: `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Key-Value | `Redis`, `Valkey`, `Etcd` |
| Textsuche | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc` |

\* In Entwicklung: siehe [den Stand jedes Dialekts](../schema/Engines.md#dialects).

Die Fähigkeiten der meistgenutzten:

| Dialekt | Quelle | Transaktionen | Sperren | Joins in der Datenbank | Sequenzen |
| --- | --- | --- | --- | --- | --- |
| `PostgreSQL` | PostgreSQL | ja | ja | ja | ja |
| `MySQL` | MySQL | ja | ja | ja | nein |
| `MariaDB` | MariaDB | ja | ja | ja | ja |
| `SqlServer` | SQL Server | ja | ja | ja | ja |
| `Oracle` | Oracle (das Image enthält seinen Client) | ja | ja | ja | ja |
| `SQLjs` | SQLite, eine Datei im Workspace | ja | nein | ja | nein |
| `MongoDB` | MongoDB | nein | nein | nein | nein |
| `Http` | eine REST-API ([REST-API als Quelle](../schema/HttpSource.md)) | nein | nein | nein | nein |
| `Grpc` | eine gRPC-API ([gRPC-API als Quelle](../schema/GrpcSource.md)) | nein | nein | nein | nein |

Die Tabelle ist das, was `GET /sources` für jede Quelle antwortet (`capabilities`), damit ein Client eine Operation
prüft, bevor er sie sendet: eine pessimistische Sperre auf MongoDB scheitert mit einer klaren Meldung statt mit dem
Fehler der Quelle. Die Einzelheiten jeder Engine (Typen, leere Strings, `upsert`, Schlüssel) stehen unter
[Engines](../schema/Engines.md).

Eine Abfrage kann mehrere Quellen umfassen, auch verschiedener Dialekte: λORM teilt sie pro Quelle auf und führt die
Ergebnisse zusammen ([über Quellen hinweg](../queries/CrossSource.md)).

## Was λORM im Gateway tut {#in-the-gateway}

| Was | Wie man es erreicht |
| --- | --- |
| Abfragen und Schreiboperationen | `POST /execute` (JSON oder NDJSON im Streaming), `query.execute` über WebSocket, `orm_execute` in MCP, `execute` in den Clients, `dgw execute` |
| benannte Abfragen der Projekte | `POST /queries/{name}`, `dgw query`, die Repositories der Clients |
| Skripte: mehrere Abfragen in einer Transaktion | `POST /script` mit `scripts.enabled` ([Script](../usage/Script.md)) |
| interaktive Transaktionen | `POST /transactions` mit `transactions.enabled` ([Transaktion](../usage/Transaction.md)) |
| Prozeduren und Funktionen, die das Schema deklariert | `POST /call/{name}` |
| die Stage: ihre Daten exportieren und importieren | `/stages/{stage}/export`, `/stages/{stage}/import`, `dgw stage …` |
| die Befehle: `push`, `pull`, `fetch`, `drop`, `introspect`, `incorporate`, `migrate`, `seed`, `test` | die IDE ([Administration](../ide/Administration.md)) und `dgw`, jeder mit einer Vorschau ([Synchronisation](../schema/SchemaSynchronization.md)) |
| der Code einer Domäne für einen Client: Node, Java, Kotlin, C#, Python, Go, Rust | `dgw build -l <Sprache>`, die IDE ([Typisierte Abfragen](../usage/TypedQueries.md)) |

## Abfragen und Schema, in diesem Wiki {#queries-and-schema}

Die Abschnitte [Abfragen](../queries/Query-Language.md) und [Schema](../schema/Schema.md) beschreiben die Sprache und
das Schema von λORM. Einige ihrer Beispiele rufen `orm.execute(query, data)` auf: über das Gateway ist das `execute`
eines [Clients](../clients/index.md), `POST /execute` der [REST-API](Rest.md) oder `dgw execute`, mit derselben Abfrage
und denselben Daten.
