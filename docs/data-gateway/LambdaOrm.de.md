# λORM {#orm}

λORM ist die Engine im Data Gateway. Sie liest das Schema jedes Workspaces (`lambdaORM.yaml`), übersetzt jede Abfrage
in die Sprache jeder Quelle (SQL, eine MongoDB-Pipeline, Aufrufe einer API), führt sie aus und führt die Ergebnisse
zusammen. Sie ist in Rust geschrieben und steckt im Gateway: das Image
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) hat ein Binary, `data-gateway`, mit λORM
darin. Es gibt nichts weiter zu installieren.

```text
  eine Abfrage (Text)       das Schema (lambdaORM.yaml)              die Quellen der Stage
  Orders.filter(…)   ──►   parsen · gegen die Domäne prüfen   ──►   PostgreSQL · MySQL · MongoDB · …
  .include(…)              · die Rolle der View anwenden          ein Statement pro Quelle und Ebene
                           · Plan pro Quelle · Cache              │
                                                                  ▼
                     ◄──  ein JSON-Baum (oder NDJSON, im Streaming) ◄── die Ergebnisse zusammenführen
```

## Die Abfragesprache {#query-language}

Eine Abfrage ist ein **Lambda-Ausdruck** über den Entitäten der Domäne, der Code, den Sie über einem Array von Objekten
schreiben würden: `filter`, `map`, `sort`, `page`, `include`, `groupBy` und die Schreiboperationen `insert`, `update`,
`delete`, `bulkInsert`, `upsert`. Beziehungen werden über ihren Namen verfolgt (`p.customer.name`): der Join wird aus
dem Schema abgeleitet. Die Werte reisen als Variablen, immer als Parameter des Statements.

```typescript
Products
  .filter(p => p.price > minPrice && p.category.name == category)
  .map(p => ({ name: p.name, price: p.price }))
  .sort(p => desc(p.price))
  .page(1, 10)
```

Dieselbe Abfrage ist der Text von `POST /execute`, von `dgw execute`, von `orm_execute` in MCP, von `execute` in jedem
Client und die Abfrage, die die IDE beim Tippen vervollständigt. Die ganze Sprache steht unter
[Abfragen](../queries/Query-Language.md): [select](../queries/Select.md), [join](../queries/Join.md),
[Gruppierung](../queries/Grouping.md), [include](../queries/Include.md), [insert](../queries/Insert.md),
[update](../queries/Update.md), [delete](../queries/Delete.md), [über Quellen hinweg](../queries/CrossSource.md) und die
[Operatoren und Funktionen](../queries/operatorsAndFunctions/OperatorsAndFunctions.md).

Ohne eine Abfrage auszuführen, antwortet λORM, was es tun würde: `plan` (das Statement jeder Quelle), `model` (die Form
ihres Ergebnisses), `parameters`, `constraints` und `metadata` ([Metadaten](../queries/Metadata.md)). Im Gateway sind
das Methoden der [REST-API](Rest.md), von [WebSocket](WebSocket.md) und Tools von [MCP](Mcp.md).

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

Jede Quelle eines Schemas hat einen `dialect`. Das λORM des Gateways führt mit eigenen Treibern in Rust diese aus:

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
das Schema von λORM, dieselben über das Gateway. Einige ihrer Beispiele stammen aus der Zeit der Node-Bibliothek und
rufen `orm.execute(query, data)` auf: über das Gateway ist das `execute` eines [Clients](../clients/index.md),
`POST /execute` der [REST-API](Rest.md) oder `dgw execute`, mit derselben Abfrage und denselben Daten. Ein Befehl wie
`lambdaorm push` ist `dgw push` oder **push** in der IDE.

## Die Node-Bibliothek und ihre CLI sind veraltet {#deprecated}

λORM begann als Node-Bibliothek, [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib), mit einer
Kommandozeile, [`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) (der Befehl `lambdaorm`). Beide sind
**veraltet**, und das darauf gebaute Gateway, `flaviorita/data-gateway-node`, ist archiviert. λORM geht in Rust weiter,
im Gateway:

| Vorher (Node) | Jetzt |
| --- | --- |
| `orm.execute(query, data)` in Ihrem Prozess | `execute(query, data)` eines [Clients](../clients/index.md) des Gateways, in Node.js, Java, C#, Python, Go oder Rust |
| `lambdaorm execute`, `lambdaorm push`, `pull`, `import`, `export`… | [`dgw`](../clients/cli/index.md) (`dgw execute`, `dgw push`…) oder die IDE |
| `lambdaorm build` (das Modell und die Repositories in TypeScript) | `dgw build -l node` (und `java`, `kotlin`, `csharp`, `python`, `go`, `rust`) |
| `flaviorita/data-gateway-node` | `flaviorita/data-gateway` ([Node und Rust](Rust.md)) |

Die Schemas (`lambdaORM.yaml`) und die Abfragen ändern sich nicht.
