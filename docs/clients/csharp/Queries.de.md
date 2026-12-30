# Abfragen {#queries}

Eine Abfrage ist der Text eines [λORM-Ausdrucks](../../queries/Query-Language.md) mit seinen Variablen in `data`. Das
Gateway führt sie mit den Berechtigungen der Anmeldedaten aus, auf dem Stage und der View, die die Optionen nennen.

## Ausführen {#execute}

```csharp
Task<JsonNode?> ExecuteAsync(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
Task<T> ExecuteAsync<T>(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
```

`data` ist ein beliebiges Objekt: ein anonymes (`new { minPrice = 50 }`), ein Record, eine Klasse des Modells, ein
Dictionary, ein `JsonNode`. Der Client schreibt es in camelCase mit `GatewayClient.Json` (den `JsonSerializerOptions`
des Webs) und liest ein Ergebnis mit denselben Optionen in `T`: eine Klasse oder ein Record über seine Eigenschaften,
eine Liste davon, eine Zahl.

```csharp
// a read: its rows
var products = await gw.ExecuteAsync<List<Product>>(
    "Products.filter(p => p.categoryId == categoryId).sort(p => p.name)", new { categoryId = 1 });

// the result as JSON, when its shape is not a type of the program
JsonNode? totals = await gw.ExecuteAsync(
    "Orders.map(p => ({ customer: p.customerId, total: sum(p.details.unitPrice * p.details.quantity) }))");

// a write: what λORM answers (an insert, the keys it generated; an update or a delete, the rows)
var created = await gw.ExecuteAsync("Categories.insert()", new { name = "Drinks", description = "soft drinks" });
long id = (long)created!["id"]!;
```

Ein Ergebnis, das sich nicht in `T` dekodieren lässt, ist eine `GatewayException` mit `ErrorCode.Internal`. Die
Abfragesprache, ihre Klauseln und Funktionen stehen unter [Abfragen](../../queries/Query-Language.md):
[select](../../queries/Select.md), [include](../../queries/Include.md), [Gruppierung](../../queries/Grouping.md),
[insert](../../queries/Insert.md), [update](../../queries/Update.md), [delete](../../queries/Delete.md).

## Wie die Zeilen ankommen {#rows}

Seit 0.11.0, mit einem Gateway ≥ 9.50.0 und über `http(s)://`, kommen die Zeilen binär an (`application/vnd.lambdaorm.rows`) und gehen
direkt in den Typ des Programms: `ExecuteAsync<T>`, die benannten Abfragen, die Transaktionen und `StreamAsync<T>`. Es ist nichts zu ändern: Die Werte sind dieselben wie mit JSON, und mit einem
älteren Gateway, über WebSocket und über MCP ist es JSON.

Sie werden dekodiert, während sie ankommen, die ganze Antwort liegt also nicht im Speicher. Typen mit Konvertern, Polymorphie oder
`required`-Eigenschaften liest weiterhin `System.Text.Json`, mit denselben Werten.

## Die Optionen einer Abfrage {#options}

`QueryOptions` ist ein Record: Jede Eigenschaft ist optional, und `null` ist der Standard des Gateways.

| `QueryOptions` | |
| --- | --- |
| `Stage` | der Stage, auf dem die Abfrage läuft (der `Stage` der Verbindung füllt ihn, wenn er leer ist) |
| `View` | die View des Schemas, die die Abfrage sieht: eine `view.role` ([Rolle und Stage](../../data-gateway/Security.md#choice)) |
| `Context` | ein `JsonObject`: der Kontext, den die Standardwerte und die Constraints lesen (nur die Schlüssel, die das Schema den Client wählen lässt: [Kontext](../../data-gateway/Security.md#context)) |
| `IncludeNull`, `IncludeEmpty` | ein Lesen behält die Eigenschaften, deren Wert `null` bzw. `""` und `[]` ist (standardmäßig lässt es sie weg) |
| `ChunkSize` | die Zeilen jeder Anweisung eines Includes |
| `TryAllCan` | prüft alle Constraints und meldet alle, die scheitern |
| `MaxRows` | eine Abfrage über mehrere Sources: die Zeilen, die sie zum Sortieren oder Gruppieren im Speicher holen darf |
| `BatchSize` | nur für ein [Lesen im Streaming](Streams.md): die Zeilen jedes Batches |

```csharp
var options = new QueryOptions
{
    Stage = "test",
    View = "shop.seller",
    Context = new JsonObject { ["region"] = "EU" },
    IncludeNull = true,
};
var customers = await gw.ExecuteAsync<List<Customer>>("Customers.filter(p => p.country == country)",
    new { country = "Germany" }, options);
```

## Was eine Abfrage tun würde {#plan}

Diese Operationen führen die Abfrage nicht aus:

| | Antwortet |
| --- | --- |
| `PlanAsync(query, options)` | `JsonObject`: die Anweisungen, die sie ausführen würde, auf welcher Source und in welchem Dialekt |
| `MetadataAsync(query)` | `JsonObject`: was sie liest und zurückgibt |
| `ModelAsync(query)` | `List<JsonObject>`: die Eigenschaften, die sie zurückgibt, mit ihren Typen |
| `ParametersAsync(query)` | `List<JsonObject>`: die Variablen, die sie braucht, mit ihren Typen |
| `ConstraintsAsync(query)` | `JsonObject`: die Constraints, die ein Schreibvorgang prüft |

```csharp
var plan = await gw.PlanAsync("Orders.include(p => p.details).filter(p => p.id == id)");
Console.WriteLine(plan.ToJsonString(new JsonSerializerOptions { WriteIndented = true }));

foreach (var p in await gw.ParametersAsync("Products.filter(p => p.price > minPrice)"))
    Console.WriteLine($"{p["name"]}: {p["type"]}");
```

Mehr unter [Metadaten](../../queries/Metadata.md).

## Benannte Abfragen {#named}

Die Projekte eines Schemas können Abfragen mit Namen deklarieren ([die Anwendung](../../schema/SchemaDefinition-Application.md)).
Ein Programm führt sie über ihren vollen Namen `<Projekt>.<Abfrage>` mit ihren Parametern aus, ohne ihren Text zu
kennen:

```csharp
foreach (var q in await gw.QueriesAsync())
    Console.WriteLine($"{q.Name} ({string.Join(", ", q.Parameters.Select(p => p["name"]))}) writes: {q.Writes}");

var beverages = await gw.QueryAsync<List<Category>>("Northwind.categoryByName", new { name = "Beverages" });
```

| | |
| --- | --- |
| `QueriesAsync()` | `List<NamedQuery>`: die, die die Anmeldedaten nutzen dürfen, jede mit `Name`, `Description`, `Parameters`, `Model` und `Writes` (nie ihr Text) |
| `QueryAsync(name, data, options)`, `QueryAsync<T>(…)` | führt eine über ihren Namen aus: `POST /queries/{name}` bei REST, das Tool `query_[<namespace>__]<Abfrage>` bei MCP |

Das Gateway führt über den Namen nur die Elemente vom `type: query` aus; ein Skript eines Projekts wird aus
einem Skript mit `orm.executeQuery` aufgerufen ([Skript](../../usage/Script.md#a-script-with-a-name-in-a-project)).
Benannte Abfragen auf jedem Transport: [REST](../../data-gateway/Rest.md#named-queries),
[MCP](../../data-gateway/Mcp.md#named-queries).

## Skripte {#scripts}

```csharp
Task<JsonNode?> ExecuteScriptAsync(string script, object? data = null, ScriptOptions? options = null, CancellationToken cancel = default)
Task<T> ExecuteScriptAsync<T>(string script, object? data = null, ScriptOptions? options = null, CancellationToken cancel = default)
```

Ein Skript von λORM läuft im Gateway in einer Transaktion: alle seine Schreibvorgänge oder keiner. Sein Wert ist der
seiner letzten Anweisung. Das Gateway braucht `scripts.enabled` in seiner Konfiguration ([Skript](../../usage/Script.md)).

```csharp
var categories = await gw.ExecuteScriptAsync<List<Category>>("""
    orm.execute("Categories.insert()", category);
    orm.execute("Categories.filter(p => p.name == name)", { name: category.name })
    """, new { category = new { name = "Drinks", description = "soft drinks" } });
```

Im Gateway ruft ein Skript nur `orm.execute(query, data)` und `orm.executeQuery(name, data, options)` auf, und
seine Grenzen sind die der Konfiguration (`scripts: { maxLength, timeoutMs, maxIterations }`): `Timeout` und
`MaxIterations` von `ScriptOptions` (eine `QueryOptions` mit diesen beiden zusätzlich) werden nicht übernommen. Um
mehrere Dinge mit eigenem Code dazwischen zu schreiben, nutzen Sie eine [interaktive Transaktion](Transactions.md).

## Das Schema {#schema}

`gw.Schema` liest das Schema, wie das Gateway es geladen hat, gefiltert nach dem, was die Anmeldedaten sehen. Ein Name,
den es nicht gibt, scheitert mit `ErrorCode.NotFound`.

| `gw.Schema` | Antwortet |
| --- | --- |
| `GetAsync()` | `JsonObject`: das ganze Schema |
| `VersionAsync()` | `VersionInfo`: die Version des Schemas |
| `DomainAsync()` | `JsonObject`: die Entitäten und die Enums |
| `EntitiesAsync()`, `EntityAsync(entity)` | die Entitäten, oder eine |
| `EnumsAsync()`, `EnumAsync(name)` | die Enums, oder eines |
| `SourcesAsync()`, `SourceAsync(source)` | `Source(Name, Dialect)`: die Sources, oder eine |
| `MappingsAsync()`, `MappingAsync(mapping)`, `EntityMappingAsync(mapping, entity)` | die Mappings, eines, oder eine Entität eines Mappings |
| `StagesAsync()`, `StageAsync(stage)` | die Stages, oder einer |
| `ViewsAsync()` | `List<string>`: die Views, die die Anmeldedaten nutzen dürfen |
| `SearchAsync(text)` | `DomainSearch`: die Entitäten, Eigenschaften und Relationen, deren Name den Text enthält, je eine Zeile (`Matches`; `More` über 40 hinaus, `DidYouMean`, wenn nichts passt) |
| `DescribeAsync(entities)` | `DescribedEntities`: zwei Zeilen pro Entität, und die Namen, die es nicht gibt, mit den nächstliegenden (`NotFound`) |
| `TypingsAsync()` | `string`: die TypeScript-Deklarationen der Domäne |

`SearchAsync` und `DescribeAsync` liefern ein großes Schema als kompakten Text, für ein Programm oder einen Agenten,
der es erkundet:

```csharp
var found = await gw.Schema.SearchAsync("price");
found.Matches.ToList().ForEach(Console.WriteLine);
var described = await gw.Schema.DescribeAsync(["Products", "Categories"]);
```

## Die Stages {#stages}

`gw.Stage` liest und lädt die Daten eines Stages, als `SchemaData` von λORM:

| `gw.Stage` | |
| --- | --- |
| `ExistsAsync(stage)` | `bool`: ob der Stage seine Tabellen hat |
| `ExportAsync(stage)` | `JsonObject`: die Daten des Stages |
| `ImportAsync(stage, data)` | lädt Daten (wie `ExportAsync` sie liefert) in den Stage |

```csharp
var data = await gw.Stage.ExportAsync("default");
await gw.Stage.ImportAsync("test", data);
```

Die Struktur des Stages (push, pull, drop…) ist ein Befehl des [Admin-Clients](Admin.md#commands).

## Das Gateway und die Anmeldedaten {#gateway}

| | Antwortet |
| --- | --- |
| `General.VersionAsync()` | `VersionInfo`: die Version des Gateways |
| `General.HealthAsync()` | `Health(Message, Time, Uptime)`: ob es läuft |
| `General.PingAsync()` | `Pong(Message, Time)`: es antwortet, ohne das Schema zu prüfen (bei MCP das eigene `ping` von MCP, ohne `Time`) |
| `General.SchemasAsync()` | `List<SchemaState>`: die Schemas und ihr Zustand, bei einer Verbindung zur [Wurzel](Connection.md#root) |
| `WhoamiAsync()` | `Whoami`: die Anmeldedaten (`Name`), ihre `Permissions`, das `Schema`, ob sie `Scripts` ausführen dürfen, und der Rest in `Other` (Rollen, Kontext…) |

```csharp
var me = await gw.WhoamiAsync();
Console.WriteLine($"{me.Name}: {string.Join(", ", me.Permissions)}");
```

## Freigaben {#approvals}

Ein Schreibvorgang, den das Gateway zurückhält, bis eine Person ihn freigibt, antwortet sofort mit einer offenen
Freigabe ([Freigaben](../../data-gateway/Security.md#approvals)). `GatewayClient.IsApprovalPending(result)` erkennt
sie, und `ApprovalAsync(id)` gibt ihren aktuellen Zustand (`pending`, `approved`, `done` mit ihrem `Result`, `failed`,
`rejected` mit ihrem `Reason`, `expired`). Die Freigaben sind noch nicht verfügbar: Das Gateway beantwortet sie mit
501.

```csharp
var result = await gw.ExecuteAsync("Orders.delete()", new { id = 10248 });
if (GatewayClient.IsApprovalPending(result) is { } pending)
{
    var approval = await gw.ApprovalAsync(pending.Approval);
    Console.WriteLine($"{approval.Status}, expires {approval.ExpiresAt}");
}
```
