# C#-Client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) (0.8.0, Namespace
`LambdaOrm.DataGateway`) ist der .NET-Client des Data Gateways: dieselbe API wie die anderen Clients, über jeden
Transport, `async` mit `Task`. Er braucht .NET 8 oder neuer und hat keine Abhängigkeiten (`HttpClient`,
`ClientWebSocket`, `System.Text.Json`).

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

## Schritt für Schritt {#step-by-step}

Diese Schritte nutzen das Gateway aus [Erste Schritte](../../data-gateway/GettingStarted.md) (Northwind:
`docker compose up -d` und die Daten importiert). Seine Schlüssel sind `reader-demo-key` (liest) und
`backend-demo-key` (schreibt auch).

**1. Das Projekt.**

```sh
dotnet new console -o Shop && cd Shop
dotnet add package LambdaOrm.DataGateway.Client
```

**2. Wo das Gateway ist**, in der Umgebung (in PowerShell `$env:DATA_GATEWAY_URL = "…"`):

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Verbinden, abfragen, die Fehler behandeln.** `Program.cs`:

```csharp
using LambdaOrm.DataGateway;

// null takes DATA_GATEWAY_URL; the key, DATA_GATEWAY_API_KEY
await using var gw = await GatewayClient.ConnectAsync(null);

var products = await gw.ExecuteAsync<List<Product>>(
    "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
    new { minPrice = 50 });
foreach (var p in products) Console.WriteLine($"{p.Name} {p.Price}");

try
{
    await gw.ExecuteAsync("Categories.insert()", new { name = "Beverages" });
}
catch (GatewayException e) when (e.Code == ErrorCode.Unique)
{
    Console.WriteLine("it already exists");
}
catch (GatewayException e)
{
    Console.WriteLine($"{e.Code.Text()}: {e.Message}");
}

record Product(string Name, double Price);
```

**4. Ausführen.**

```sh
dotnet run
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Mit `DATA_GATEWAY_API_KEY=backend-demo-key` erreicht das Schreiben die Datenbank, die die wiederholte Kategorie
ablehnt: `it already exists`. Mit `DATA_GATEWAY_URL=ws://localhost:8083/` oder `mcp+http://localhost:8081/` geht
derselbe Code über WebSocket oder MCP.

## Verbinden {#connect}

`GatewayClient.ConnectAsync(url, options)` gibt einen Client, den mehrere Threads nutzen können; `await using`
schließt ihn. Jede Operation nimmt ein optionales `CancellationToken`.

| `GatewayOptions` | Umgebung | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | die Verbindungszeichenfolge, wenn `ConnectAsync` `null` bekommt |
| `ApiKey` | `DATA_GATEWAY_API_KEY` | gesendet als `X-Api-Key` |
| `Token`, `TokenProvider` | `DATA_GATEWAY_TOKEN` | gesendet als `Authorization: Bearer`; der Provider wird bei jeder Anfrage gefragt |
| `User`, `Password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | ein Benutzer des Gateways und sein Passwort, als `Authorization: Basic` |
| `Headers`, `Timeout`, `Stage` | | weitere Header, die Zeit jeder Operation (30 s), der Stage jeder Abfrage |
| `Traceparent` | | der W3C-Kontext des Traces jeder Anfrage |
| `TruncatedRows` | | MCP: Eine bei `mcp.maxRows` abgeschnittene Liste gibt ihre Zeilen statt des Fehlers `Truncated` |

## Abfragen {#queries}

`data` ist ein beliebiges Objekt (`new { minPrice = 50 }`, ein Record, ein Dictionary, ein `JsonNode`), in camelCase
geschrieben.

| | |
| --- | --- |
| `ExecuteAsync(query, data, options)`, `ExecuteAsync<T>(…)` | führt eine Abfrage aus: ihre Zeilen, oder was ein Schreibvorgang antwortet |
| `ExecuteScriptAsync(script, data, options)` | ein Skript von λORM in einer Transaktion (`scripts.enabled`) |
| `QueriesAsync()`, `QueryAsync(name, data, options)` | die benannten Abfragen, und eine über ihren Namen |
| `PlanAsync`, `MetadataAsync`, `ModelAsync`, `ParametersAsync`, `ConstraintsAsync` | was eine Abfrage ausführen, lesen, zurückgeben, brauchen und prüfen würde |
| `Schema.EntitiesAsync()`, `Schema.EntityAsync(name)`, `Schema.SearchAsync(text)`, `Schema.DescribeAsync(entities)`, … | das Schema, wie das Gateway es geladen hat |
| `Stage.ExistsAsync`, `Stage.ExportAsync`, `Stage.ImportAsync` | die Daten eines Stage |
| `General.VersionAsync()`, `.HealthAsync()`, `.PingAsync()`, `.SchemasAsync()`, `Schema.TypingsAsync()`, `WhoamiAsync()` | [das Gateway](../index.md#gateway-files) |

## Repositories {#repositories}

[`dgw build -l csharp`](../cli/index.md#build) schreibt das Modell eines Schemas (`Model.cs`, eine Klasse pro Entität) und ein
Repository pro Entität, auf `Repository<T>` des Clients: `InsertAsync`, `BulkInsertAsync`, `UpdateAsync`,
`MergeAsync`, `UpsertAsync`, `DeleteAsync`, `BulkDeleteAsync`, `BulkMergeAsync`, `ListAsync`, und `Query()`, eine
Abfrage über ihre Klauseln (`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`), die mit `ExecuteAsync`,
`ListAsync`, `FirstAsync`, `DeleteAllAsync`, `UpdateAllAsync` läuft.

```sh
dgw build -l csharp --out Countries/Domain    # Model.cs, CountryRepository.cs, StateRepository.cs
```

```csharp
var countries = new CountryRepository(client);
await countries.InsertAsync(country, "p => p.states");
var arg = await countries.Query().Filter("p => p.iso3 == iso3").Include("p => p.states").FirstAsync(new { iso3 = "ARG" });
```

## Typisierte Abfragen {#typed}

`repository.Query(p => new QProduct(p))` baut eine Abfrage mit dem Metamodell der Entität, das `dgw build -l csharp`
in `Metamodel.cs` schreibt: vom Compiler geprüft, mit den Operatoren von C# (`>`, `>=`, `<`, `<=`, `&`, `|`, `!`,
`+ - * /`), `Eq`, `Ne`, `In`, `Between`, `IsNull`, `Like`, `StartsWith`, den Funktionen für Texte, Zahlen und
Datumswerte und den Aggregaten (`Fn.Count()`, `.Avg()`). Jeder Wert geht als Variable in die Daten der Abfrage, nie
in ihren Text.

```csharp
using LambdaOrm.DataGateway.Typed;

var expensive = await products.Query(p => new QProduct(p))
    .Filter(p => p.Price > minPrice & p.Category.Name.Eq("Beverages"))
    .Include(p => p.Category)
    .Sort(p => Many.Of(p.Category.Name, p.Price.Desc()))
    .Page(1, 20)
    .ListAsync();
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…

var byCategory = await products.Query(p => new QProduct(p))
    .Having(p => Fn.Count() > 5)
    .Map(p => Projection.Of("category", p.Category.Name).And("products", Fn.Count()))
    .ExecuteAsync<List<Row>>();
```

## Transaktionen {#transactions}

`ExecuteScriptAsync` führt ein Skript von λORM in einer Transaktion aus. Eine interaktive Transaktion (Gateway ≥ 9.6,
`transactions.enabled` und die Aktion `transaction`) bleibt über mehrere Aufrufe offen, über REST, WebSocket und MCP:

```csharp
await gw.TransactionAsync(async tx =>
{
    var category = await tx.ExecuteAsync("Categories.insert()", new { name = "Drinks" });
    await tx.ExecuteAsync("Products.insert()", new { name = "Mate", categoryId = (long)category!["id"]!, price = 10 });
});   // committed when the work ends, rolled back when it throws

await using var tx = await gw.BeginAsync();   // or by hand: CommitAsync(), RollbackAsync()
```

## Streams {#stream}

`StreamAsync<T>(query, data, options)` ist ein `IAsyncEnumerable` der Zeilen eines Lesevorgangs, so wie das Gateway
sie liest (REST und WebSocket), `QueryOptions.BatchSize` Zeilen pro Stapel; `StreamBatchesAsync` gibt sie
stapelweise. Das `await foreach` zu verlassen stoppt das Lesen im Gateway ([Streaming](../index.md#stream)).

```csharp
await foreach (var order in gw.StreamAsync<Order>("Orders.include(p => p.details)", null, new QueryOptions { BatchSize = 500 }))
    Process(order);
```

## Admin-Client {#admin}

`AdminClient` ist der Client des Ports `management`: Sitzungen, Workspaces, die `lambdaORM.yaml`, die Befehle von λORM
als Jobs (`CommandAsync`, von der Vorschau bis zum Ergebnis), `BuildAsync`, `StructureAsync`. Standardmäßig über REST,
oder über das MCP von management mit `AdminTransport.Mcp` ([der Admin-Client](../index.md#admin)); `ToolsAsync()` und
`CallToolAsync(name, args)` auf beiden. Die Tools, die schreiben, brauchen `mcp.adminWrites: true` im Gateway: ohne
das `ErrorCode.Forbidden`.

```csharp
using var admin = new AdminClient("http://localhost:9292", new AdminOptions { Transport = AdminTransport.Mcp });
await admin.LoginAsync(AdminClient.ApiKey(Environment.GetEnvironmentVariable("LAB_API_KEY")!));   // always REST
var schema = await admin.ReadSchemaAsync("lab");                                                    // admin_schema_get
var job = await admin.CommandAsync("lab", "push", new CommandRequest { Stage = "default" });
```

## Fehler {#errors}

Jede fehlgeschlagene Operation wirft eine `GatewayException`, mit einem `Code`, der auf jedem Transport gleich ist
([die Codes](../index.md#errors)); `Name`, `Status`, `DbCode`, `Category`, `Entity`, `Action` und `Suggestions` sagen
mehr. `code.Text()` ist der Code, wie die anderen Clients ihn schreiben (`not_found`, `foreign_key`…). Ein Abbruch
über dein Token bleibt eine `OperationCanceledException`.

## Labs {#labs}

Die [C#-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic) | `dgw build`, einfügen und ins Modell abfragen |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries) | include, sort, page, map, Aggregate, Variablen |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository) | die Repositories, die `dgw build` schreibt |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/04-repository-query) | die Abfragen eines Repositorys über ihre Klauseln |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/05-transaction) | mehrere Schreibvorgänge in einem Skript |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query) | das Metamodell `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch) | die Datenbanken gegenüber dem Schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull) | das Schema aus den Datenbanken |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect) | das Schema aus einer Datendatei |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate) | das Schema, die Tabellen und die Daten aus einer Datendatei |
