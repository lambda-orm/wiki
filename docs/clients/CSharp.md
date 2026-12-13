# C# client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) (namespace
`LambdaOrm.DataGateway`) is the same client in C#: the same connection strings, the same five transports, the same
operations and the same error codes, and it passes the same conformance suite. It needs .NET 8 or later and has no
dependencies: `HttpClient`, `ClientWebSocket` and `System.Text.Json`.

## Before you start {#before-you-start}

These steps use the gateway of [Getting started](../data-gateway/GettingStarted.md)
(Northwind, its steps 1 to 3: `docker compose up -d` and the data imported):

| Transport | Connection string | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | the default choice |
| WebSocket | `ws://localhost:8083/` | one connection for every operation; subscriptions and notifications |
| MCP | `mcp+http://localhost:8081/` | when only the port of MCP is open |

The path after the port is the **route of the schema**: `/` there, because that example serves a single schema at the
root; in a gateway with several, `http://gateway:8080/iot/v1`. The credentials are its keys `reader-demo-key` (reads)
and `backend-demo-key` (writes too).

## 1. Create the project {#csharp-in-a-project}

```sh
dotnet new console -o Shop && cd Shop
```

## 2. Add the client

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

## 3. Say where the gateway is

The same variables as in Node and Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

(in PowerShell, `$env:DATA_GATEWAY_URL = "http://localhost:8080/"`).

## 4. Connect, query, handle the errors

`Program.cs`:

```csharp
using LambdaOrm.DataGateway;

// null takes DATA_GATEWAY_URL; the key, DATA_GATEWAY_API_KEY (or new GatewayOptions { ApiKey = … })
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

## 5. Run it

```sh
dotnet run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

and with the key that writes, the database refuses the repeated category, with the same code on every database:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key dotnet run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

`ExecuteAsync<T>` decodes the result into a type (a record or a class by its properties, a list of them); without
`<T>` it gives a `JsonNode`. `data` is any object (`new { minPrice = 50 }`, a record, a dictionary), written in
camelCase like the gateway. Every operation takes an optional `CancellationToken`.

## 6. Another transport

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ dotnet run          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ dotnet run    # MCP
```

## 7. In a server

One `GatewayClient` serves the whole application (it is safe to use from several requests at once): a singleton of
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

## What else it does {#csharp-more}

The options of a query, `QueryOptions`, have since 0.2.0 `IncludeNull` and `IncludeEmpty`: since the gateway 6.0.0 a
read leaves out the properties whose value is `null`, `""` or `[]`, and they keep them
(`new QueryOptions { IncludeNull = true }`; [the options](index.md#options)).

The options of `ConnectAsync`, in `GatewayOptions`: `ApiKey`, `ApiKeyHeader`, `Token`, `TokenProvider` (the token of
an identity provider, asked for on every request), `Headers`, `Timeout` (30 s by default), `Stage`, `TruncatedRows`
(MCP: the rows cut at `mcp.maxRows` instead of the error `Truncated`) and `HttpClient`. The rest of the API is the one
of Node with the names of .NET: `ExecuteScriptAsync`, `ExecuteQueuedAsync`, `PlanAsync`, `MetadataAsync`,
`QueriesAsync`, `QueryAsync`, `ApprovalAsync`, `WhoamiAsync`, `gw.Schema.SearchAsync`, `gw.Stage.ExportAsync`,
`gw.General.HealthAsync`, … An error is a `GatewayException` with its `Code`, `Name`, `Status`, `DbCode` and
`Suggestions`. Over a `ws://` connection, `SubscribeAsync` is told of the [changes of the data](../data-gateway/Changes.md) and `On`
receives the [notifications](../data-gateway/WebSocket.md#notifications):

```csharp
await using var subscription = await gw.SubscribeAsync(new SubscribeTarget { Entity = "Orders" },
    e => Console.WriteLine($"{e.Type} {e.Params["action"]}")); // on the thread that reads the socket: don't block it
```

### The gateway, its types and its files {#gateway-files}

Since 0.4.0, what the gateway 8 serves besides the queries: `gw.General.PingAsync()`, `gw.General.SchemasAsync()` (on a connection to the root of the gateway, `http://localhost:8080`), `gw.Schema.TypingsAsync()` and `gw.Files` (`ListAsync()`, `UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })`, `UrlAsync(entity, property, key)`). Typings, schemas and the files are on REST and
WebSocket; on MCP they fail with the code `unsupported` ([the operations](index.md#gateway-files)).

```csharp
var pong = await gw.General.PingAsync();           // pong.Message == "pong"
var typings = await gw.Schema.TypingsAsync();      // the TypeScript declarations of the domain
var files = await gw.Files.ListAsync();            // the properties that keep files
```

### Reading in streaming {#stream}

Since 0.5.0, `gw.StreamAsync<T>(query, data, options)` reads a query in streaming: an `IAsyncEnumerable` of its rows,
decoded into `T`, as the gateway reads them, never the whole result in memory, in batches of `QueryOptions.BatchSize`
rows (1 to 10 000); `StreamBatchesAsync` gives them a batch at a time (a `JsonArray` each). Leaving the
`await foreach` before its end stops the read in the gateway.

```csharp
var options = new QueryOptions { BatchSize = 500 };
await foreach (var p in gw.StreamAsync<Product>("Products.map(p => ({ name: p.name, price: p.price }))", null, options))
    Console.WriteLine(FormattableString.Invariant($"{p.Name} {p.Price:F2}"));
```

It needs a gateway 8.2 or later, on REST (`POST /execute` with `Accept: application/x-ndjson`) and WebSocket
(`query.stream`); on MCP it fails with the code `unsupported`. Only reads: a write, or a query across sources, fails
with the code `invalid` (`StreamNotSupportedError`). An error after the first rows comes in the loop, with the same
code as a query's; a stream cut before its end is the code `transport` ([all the clients](index.md#stream)).

Since 0.5.0, REST asks for its answers compressed (`gzip`, `br`: the `AutomaticDecompression` of the `HttpClient` the client creates; one given in
`GatewayOptions.HttpClient` is used as it is) and uncompresses them: a large result of a gateway with
`server.compression` (8.2) travels several times smaller.
