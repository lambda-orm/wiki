# C#-Client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) (Namespace
`LambdaOrm.DataGateway`) ist derselbe Client in C#: dieselben Verbindungszeichenfolgen, dieselben fünf Transporte,
dieselben Operationen und dieselben Fehlercodes, und er besteht dieselbe Konformitätssuite. Er braucht .NET 8 oder
neuer und hat keine Abhängigkeiten: `HttpClient`, `ClientWebSocket` und `System.Text.Json`.

## Vorbereitung {#before-you-start}

Diese Schritte nutzen das Gateway aus
[Erste Schritte](../data-gateway/GettingStarted.md) (Northwind, seine Schritte 1 bis 3: `docker compose up -d` und die Daten
importiert):

| Transport | Verbindungszeichenfolge | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | die Standardwahl |
| WebSocket | `ws://localhost:8083/` | eine Verbindung für alle Operationen; Abonnements und Benachrichtigungen |
| MCP | `mcp+http://localhost:8081/` | wenn nur der Port des MCP offen ist |

Der Pfad nach dem Port ist die **Route des Schemas**: dort `/`, weil das Beispiel ein einziges Schema an der Wurzel
bereitstellt; in einem Gateway mit mehreren `http://gateway:8080/iot/v1`. Die Zugangsdaten sind seine Schlüssel
`reader-demo-key` (liest) und `backend-demo-key` (schreibt auch).

## 1. Das Projekt anlegen {#csharp-in-a-project}

```sh
dotnet new console -o Shop && cd Shop
```

## 2. Den Client hinzufügen

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

## 3. Sagen, wo das Gateway ist

Dieselben Variablen wie in Node und Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

(in PowerShell `$env:DATA_GATEWAY_URL = "http://localhost:8080/"`).

## 4. Verbinden, abfragen, die Fehler behandeln

`Program.cs`:

```csharp
using LambdaOrm.DataGateway;

// null nimmt DATA_GATEWAY_URL; den Schlüssel DATA_GATEWAY_API_KEY (oder new GatewayOptions { ApiKey = … })
await using var gw = await GatewayClient.ConnectAsync(null);

var products = await gw.ExecuteAsync<List<Product>>(
    "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
    new { minPrice = 50 });
foreach (var p in products)
    Console.WriteLine(FormattableString.Invariant($"{p.Name} {p.Price:F2}"));

try
{
    await gw.ExecuteAsync("Categories.insert()", new { name = "Beverages" });
    Console.WriteLine("added");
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

## 5. Ausführen

```sh
dotnet run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

und mit dem Schlüssel, der schreibt, lehnt die Datenbank die wiederholte Kategorie ab, mit demselben Code auf jeder
Datenbank:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key dotnet run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

`ExecuteAsync<T>` dekodiert das Ergebnis in einen Typ (ein Record oder eine Klasse über ihre Eigenschaften, eine Liste
davon); ohne `<T>` liefert es einen `JsonNode`. `data` ist ein beliebiges Objekt (`new { minPrice = 50 }`, ein Record,
ein Dictionary), in camelCase geschrieben wie beim Gateway. Jede Operation nimmt ein optionales `CancellationToken`.

## 6. Ein anderer Transport

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ dotnet run          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ dotnet run    # MCP
```

## 7. In einem Server

Ein `GatewayClient` bedient die ganze Anwendung (er ist von mehreren Anfragen gleichzeitig nutzbar): ein Singleton von
ASP.NET Core (`dotnet new web`):

```csharp
using LambdaOrm.DataGateway;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton(await GatewayClient.ConnectAsync(builder.Configuration["DataGateway:Url"]));
var app = builder.Build();

app.MapGet("/products", async (GatewayClient gw, CancellationToken cancel) =>
{
    try
    {
        return Results.Ok(await gw.ExecuteAsync("Products.map(p => ({ name: p.name, price: p.price })).page(1, 20)", cancel: cancel));
    }
    catch (GatewayException e) when (e.Code == ErrorCode.Forbidden)
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }
    catch (GatewayException e)
    {
        return Results.Problem(e.Message, statusCode: StatusCodes.Status502BadGateway);
    }
});

app.Run();
```

## Was er noch kann {#csharp-more}

Die Optionen einer Abfrage, `QueryOptions`, haben seit 0.2.0 `IncludeNull` und `IncludeEmpty`: seit dem Gateway 6.0.0
lässt ein Lesen die Eigenschaften weg, deren Wert `null`, `""` oder `[]` ist, und mit diesen bleiben sie erhalten
(`new QueryOptions { IncludeNull = true }`; [die Optionen](index.md#options)).

Die Optionen von `ConnectAsync`, in `GatewayOptions`: `ApiKey`, `ApiKeyHeader`, `Token`, `TokenProvider` (das Token
eines Identitätsanbieters, bei jeder Anfrage abgefragt), `Headers`, `Timeout` (standardmäßig 30 s), `Stage`,
`TruncatedRows` (MCP: die bei `mcp.maxRows` abgeschnittenen Zeilen statt des Fehlers `Truncated`) und `HttpClient`. Der
Rest der API ist die von Node mit den Namen von .NET: `ExecuteScriptAsync`, `ExecuteQueuedAsync`, `PlanAsync`,
`MetadataAsync`, `QueriesAsync`, `QueryAsync`, `ApprovalAsync`, `WhoamiAsync`, `gw.Schema.SearchAsync`,
`gw.Stage.ExportAsync`, `gw.General.HealthAsync`, … Ein Fehler ist eine `GatewayException` mit ihrem `Code`, `Name`,
`Status`, `DbCode` und `Suggestions`. Über eine `ws://`-Verbindung erfährt `SubscribeAsync` von den
[Änderungen der Daten](../data-gateway/Changes.md), und `On` empfängt die [Benachrichtigungen](../data-gateway/WebSocket.md#notifications):

```csharp
await using var subscription = await gw.SubscribeAsync(new SubscribeTarget { Entity = "Orders" },
    e => Console.WriteLine($"{e.Type} {e.Params["action"]}")); // im Thread, der den Socket liest: nicht blockieren
```

### Das Gateway, seine Typen und seine Dateien {#gateway-files}

Seit 0.4.0 das, was das Gateway 8 neben den Abfragen bereitstellt: `gw.General.PingAsync()`, `gw.General.SchemasAsync()` (über eine Verbindung zur Wurzel des Gateways, `http://localhost:8080`), `gw.Schema.TypingsAsync()` und `gw.Files` (`ListAsync()`, `UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })`, `UrlAsync(entity, property, key)`). Typings, Schemas und die Dateien gibt es über REST und
WebSocket; über MCP schlagen sie mit dem Code `unsupported` fehl ([die Operationen](index.md#gateway-files)).

```csharp
var pong = await gw.General.PingAsync();           // pong.Message == "pong"
var typings = await gw.Schema.TypingsAsync();      // die TypeScript-Deklarationen der Domäne
var files = await gw.Files.ListAsync();            // die Eigenschaften, die Dateien speichern
```

### Lesen im Streaming {#stream}

Seit 0.5.0 liest `gw.StreamAsync<T>(query, data, options)` eine Abfrage im Streaming: ein `IAsyncEnumerable` ihrer
Zeilen, in `T` dekodiert, so wie das Gateway sie liest, nie das ganze Ergebnis im Speicher, in Batches von
`QueryOptions.BatchSize` Zeilen (1 bis 10 000); `StreamBatchesAsync` liefert sie Batch für Batch (je ein
`JsonArray`). Das `await foreach` vor dem Ende zu verlassen beendet das Lesen im Gateway.

```csharp
var options = new QueryOptions { BatchSize = 500 };
await foreach (var p in gw.StreamAsync<Product>("Products.map(p => ({ name: p.name, price: p.price }))", null, options))
    Console.WriteLine(FormattableString.Invariant($"{p.Name} {p.Price:F2}"));
```

Es braucht ein Gateway 8.2 oder neuer, über REST (`POST /execute` mit `Accept: application/x-ndjson`) und WebSocket
(`query.stream`); über MCP schlägt es mit dem Code `unsupported` fehl. Nur Lesezugriffe: ein Schreibzugriff oder eine
Abfrage über mehrere Quellen schlägt mit dem Code `invalid` fehl (`StreamNotSupportedError`). Ein Fehler nach den
ersten Zeilen kommt in der Schleife, mit demselben Code wie bei einer Abfrage; ein vor seinem Ende abgebrochener
Stream hat den Code `transport` ([alle Clients](index.md#stream)).

Seit 0.5.0 fordert REST seine Antworten komprimiert an (`gzip`, `br`: die `AutomaticDecompression` des `HttpClient`, den der Client erstellt; einer aus
`GatewayOptions.HttpClient` wird so verwendet, wie er ist) und entpackt sie: ein großes Ergebnis eines Gateways
mit `server.compression` (8.2) wird um ein Mehrfaches kleiner übertragen.
