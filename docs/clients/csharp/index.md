# C# client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) is the .NET client of the
Data Gateway: the same API as the other clients, over every transport, `async` with `Task`. The scheme of the
connection string chooses the transport (REST, WebSocket or MCP), and the same query gives the same result, and the
same error the same code, whichever you use.

| | |
| --- | --- |
| Package | [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) on NuGet, 0.11.0 |
| Namespaces | `LambdaOrm.DataGateway` (the client, the repositories, the admin client), `LambdaOrm.DataGateway.Typed` (the typed queries) |
| Runtime | .NET 8 or later |
| Dependencies | none: `HttpClient`, `ClientWebSocket` and `System.Text.Json` |
| Source | [packages/client-csharp](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-csharp) of the repository of the Data Gateway (Elastic License 2.0) |

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

## The gateway it needs {#compatibility}

The Data Gateway and λORM, its engine, are written in Rust. The client works with every gateway 9.x. Some of its operations need a gateway of a version or later, or a
transport:

| What | Gateway |
| --- | --- |
| Queries, scripts, the schema, the stages; REST, WebSocket and MCP Streamable HTTP | any |
| [Reads in streaming](Streams.md) (`StreamAsync`) | any, REST and WebSocket |
| [Repositories](Repositories.md) and `dgw build -l csharp` | ≥ 9.3 |
| [Interactive transactions](Transactions.md), [typed queries](Repositories.md#typed) (`Metamodel.cs`), [the admin client over MCP](Admin.md#mcp), `WhoamiAsync`, `QueriesAsync` and `TypingsAsync` over WebSocket and MCP, the `Category` of an error | ≥ 9.6 |
| `mcp+sse://`, `mcp+ws://`; [`Files`](Streams.md#files) (REST and WebSocket); [`SubscribeAsync` and `On`](Streams.md#notifications) (WebSocket) | ≥ 9.8 |
| `ExecuteQueuedAsync`, `ApprovalAsync` | not available yet: the gateway answers 501 ([Streams and files](Streams.md#not-yet)) |

`GatewayClient.Version` is the version of the client (`"0.11.0"`); `await gw.General.VersionAsync()` asks the gateway
for its own.

## Step by step {#step-by-step}

These steps use the gateway of [Getting started](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
and the data imported). Its keys are `reader-demo-key` (reads) and `backend-demo-key` (writes too).

**1. The project.**

```sh
dotnet new console -o Shop && cd Shop
dotnet add package LambdaOrm.DataGateway.Client
```

**2. Where the gateway is**, in the environment (in PowerShell, `$env:DATA_GATEWAY_URL = "…"`):

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Connect, query, handle the errors.** `Program.cs`:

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

**4. Run it.**

```sh
dotnet run
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

With `DATA_GATEWAY_API_KEY=backend-demo-key` the write reaches the database, which refuses the repeated category: `it
already exists`. With `DATA_GATEWAY_URL=ws://localhost:8083/` or `mcp+http://localhost:8081/` the same code goes by
WebSocket or MCP.

## The pages of this section {#map}

| What | Page |
| --- | --- |
| `GatewayClient.ConnectAsync(url, options)`, the transports, the credential, the timeout, the stage, the trace | [Connection](Connection.md) |
| `ExecuteAsync`, `ExecuteScriptAsync`, `QueryAsync` (named queries), `PlanAsync`, `MetadataAsync`, `ModelAsync`, `ParametersAsync`, `ConstraintsAsync`, `Schema`, `Stage`, `General`, `WhoamiAsync` | [Queries](Queries.md) |
| `StreamAsync`, `StreamBatchesAsync`, `Files`, `SubscribeAsync`, `On` | [Streams and files](Streams.md) |
| `Repository<T>`, `Query()`, `Query(p => new QProduct(p))`, `dgw build -l csharp` | [Repositories and typed queries](Repositories.md) |
| `TransactionAsync`, `BeginAsync`, `Transaction` | [Transactions](Transactions.md) |
| `AdminClient`: sessions, workspaces, the `lambdaORM.yaml`, the commands as jobs, `BuildAsync`, `StructureAsync`, the MCP of management | [Administration](Admin.md) |
| `GatewayException`, `ErrorCode` | [Errors](Errors.md) |
| The times against EF Core, and how each query is written | [Comparison](Comparison.md) |
| The labs of the client, from `dgw build` to `incorporate` | [Labs](Labs.md) |

What every client shares (the connection string, the options of a query, the codes of the errors, the conformance
suite) is in [Clients](../index.md).

## Tests and conformance {#tests}

The client is tested with xUnit without a gateway, and with the [conformance suite](../index.md#conformance) against a
real gateway, on every transport. From `packages/client-csharp` of the repository:

```sh
scripts/dotnet.sh test                          # without a gateway
scripts/dotnet.sh run --project conformance     # the conformance suite on the five transports
```

`scripts/dotnet.sh` is `dotnet`, or the SDK in Docker when it is not installed. Issues and pull requests go to the
repository [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway); the changes of each version are in
its [CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-csharp/CHANGELOG.md).
