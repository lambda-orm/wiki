# C#-Client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) ist der .NET-Client des
Data Gateways: dieselbe API wie die anderen Clients, über alle Transporte, `async` mit `Task`. Das Schema der
Verbindungszeichenfolge wählt den Transport (REST, WebSocket oder MCP), und dieselbe Abfrage liefert dasselbe
Ergebnis, derselbe Fehler denselben Code, egal welchen man nutzt.

| | |
| --- | --- |
| Paket | [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) auf NuGet, 0.11.0 |
| Namespaces | `LambdaOrm.DataGateway` (der Client, die Repositories, der Admin-Client), `LambdaOrm.DataGateway.Typed` (die typisierten Abfragen) |
| Laufzeit | .NET 8 oder neuer |
| Abhängigkeiten | keine: `HttpClient`, `ClientWebSocket` und `System.Text.Json` |
| Quellcode | [packages/client-csharp](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-csharp) im Repository des Data Gateways (Elastic License 2.0) |

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

## Das benötigte Gateway {#compatibility}

Das Data Gateway und λORM, seine Engine, sind in Rust geschrieben. Der Client funktioniert mit jedem Gateway 9.x. Einige seiner Operationen brauchen ein Gateway ab einer
Version oder einen bestimmten Transport:

| Was | Gateway |
| --- | --- |
| Abfragen, Skripte, das Schema, die Stages; REST, WebSocket und MCP Streamable HTTP | jedes |
| [Lesen im Streaming](Streams.md) (`StreamAsync`) | jedes, REST und WebSocket |
| [Repositories](Repositories.md) und `dgw build -l csharp` | ≥ 9.3 |
| [Interaktive Transaktionen](Transactions.md), [typisierte Abfragen](Repositories.md#typed) (`Metamodel.cs`), [der Admin-Client über MCP](Admin.md#mcp), `WhoamiAsync`, `QueriesAsync` und `TypingsAsync` über WebSocket und MCP, die `Category` eines Fehlers | ≥ 9.6 |
| `mcp+sse://`, `mcp+ws://`; [`Files`](Streams.md#files) (REST und WebSocket); [`SubscribeAsync` und `On`](Streams.md#notifications) (WebSocket) | ≥ 9.8 |
| `ExecuteQueuedAsync`, `ApprovalAsync` | noch nicht verfügbar: Das Gateway antwortet 501 ([Streams und Dateien](Streams.md#not-yet)) |

`GatewayClient.Version` ist die Version des Clients (`"0.11.0"`); `await gw.General.VersionAsync()` fragt das Gateway
nach seiner eigenen.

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

**3. Verbinden, abfragen, Fehler behandeln.** `Program.cs`:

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

## Die Seiten dieses Abschnitts {#map}

| Was | Seite |
| --- | --- |
| `GatewayClient.ConnectAsync(url, options)`, die Transporte, die Anmeldedaten, das Timeout, der Stage, der Trace | [Verbindung](Connection.md) |
| `ExecuteAsync`, `ExecuteScriptAsync`, `QueryAsync` (benannte Abfragen), `PlanAsync`, `MetadataAsync`, `ModelAsync`, `ParametersAsync`, `ConstraintsAsync`, `Schema`, `Stage`, `General`, `WhoamiAsync` | [Abfragen](Queries.md) |
| `StreamAsync`, `StreamBatchesAsync`, `Files`, `SubscribeAsync`, `On` | [Streams und Dateien](Streams.md) |
| `Repository<T>`, `Query()`, `Query(p => new QProduct(p))`, `dgw build -l csharp` | [Repositories und typisierte Abfragen](Repositories.md) |
| `TransactionAsync`, `BeginAsync`, `Transaction` | [Transaktionen](Transactions.md) |
| `AdminClient`: Sitzungen, Workspaces, die `lambdaORM.yaml`, die Befehle als Jobs, `BuildAsync`, `StructureAsync`, das MCP von management | [Administration](Admin.md) |
| `GatewayException`, `ErrorCode` | [Fehler](Errors.md) |
| Die Zeiten gegen EF Core, und wie jede Abfrage geschrieben wird | [Vergleich](Comparison.md) |
| Die Labs des Clients, von `dgw build` bis `incorporate` | [Labs](Labs.md) |

Was alle Clients gemeinsam haben (die Verbindungszeichenfolge, die Optionen einer Abfrage, die Fehlercodes, die
Konformitätssuite), steht unter [Clients](../index.md).

## Tests und Konformität {#tests}

Der Client wird mit xUnit ohne Gateway getestet, und mit der [Konformitätssuite](../index.md#conformance) gegen ein
echtes Gateway, auf allen Transporten. Aus `packages/client-csharp` des Repositorys:

```sh
scripts/dotnet.sh test                          # without a gateway
scripts/dotnet.sh run --project conformance     # the conformance suite on the five transports
```

`scripts/dotnet.sh` ist `dotnet`, oder das SDK in Docker, wenn es nicht installiert ist. Issues und Pull Requests
gehen an das Repository [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway); die Änderungen jeder
Version stehen in seinem [CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-csharp/CHANGELOG.md).
