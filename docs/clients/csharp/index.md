# C# client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) (0.8.0, namespace
`LambdaOrm.DataGateway`) is the .NET client of the Data Gateway: the same API as the other clients, over every
transport, `async` with `Task`. It needs .NET 8 or later and has no dependencies (`HttpClient`, `ClientWebSocket`,
`System.Text.Json`).

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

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

## Connect {#connect}

`GatewayClient.ConnectAsync(url, options)` gives a client that is safe to use from several threads; `await using`
closes it. Every operation takes an optional `CancellationToken`.

| `GatewayOptions` | Environment | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | the connection string when `ConnectAsync` gets `null` |
| `ApiKey` | `DATA_GATEWAY_API_KEY` | sent as `X-Api-Key` |
| `Token`, `TokenProvider` | `DATA_GATEWAY_TOKEN` | sent as `Authorization: Bearer`; the provider is asked on every request |
| `User`, `Password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | a user of the gateway and its password, as `Authorization: Basic` |
| `Headers`, `Timeout`, `Stage` | | other headers, the time of each operation (30 s), the stage of every query |
| `Traceparent` | | the W3C context of the trace of each request |
| `TruncatedRows` | | MCP: a list cut at `mcp.maxRows` gives its rows instead of the error `Truncated` |

## Queries {#queries}

`data` is any object (`new { minPrice = 50 }`, a record, a dictionary, a `JsonNode`), written in camelCase.

| | |
| --- | --- |
| `ExecuteAsync(query, data, options)`, `ExecuteAsync<T>(…)` | runs a query: its rows, or what a write answers |
| `ExecuteScriptAsync(script, data, options)` | a script of λORM in one transaction (`scripts.enabled`) |
| `QueriesAsync()`, `QueryAsync(name, data, options)` | the named queries, and one by its name |
| `PlanAsync`, `MetadataAsync`, `ModelAsync`, `ParametersAsync`, `ConstraintsAsync` | what a query would run, read, return, need and check |
| `Schema.EntitiesAsync()`, `Schema.EntityAsync(name)`, `Schema.SearchAsync(text)`, `Schema.DescribeAsync(entities)`, … | the schema as the gateway loaded it |
| `Stage.ExistsAsync`, `Stage.ExportAsync`, `Stage.ImportAsync` | the data of a stage |
| `General.VersionAsync()`, `.HealthAsync()`, `.PingAsync()`, `.SchemasAsync()`, `Schema.TypingsAsync()`, `WhoamiAsync()` | [the gateway](../index.md#gateway-files) |

## Repositories {#repositories}

[`dgw build -l csharp`](../cli/index.md#build) writes the model of a schema (`Model.cs`, a class per entity) and a repository
per entity, on `Repository<T>` of the client: `InsertAsync`, `BulkInsertAsync`, `UpdateAsync`, `MergeAsync`,
`UpsertAsync`, `DeleteAsync`, `BulkDeleteAsync`, `BulkMergeAsync`, `ListAsync`, and `Query()`, a query by its clauses
(`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`) that runs with `ExecuteAsync`, `ListAsync`, `FirstAsync`,
`DeleteAllAsync`, `UpdateAllAsync`.

```sh
dgw build -l csharp --out Countries/Domain    # Model.cs, CountryRepository.cs, StateRepository.cs
```

```csharp
var countries = new CountryRepository(client);
await countries.InsertAsync(country, "p => p.states");
var arg = await countries.Query().Filter("p => p.iso3 == iso3").Include("p => p.states").FirstAsync(new { iso3 = "ARG" });
```

## Typed queries {#typed}

`repository.Query(p => new QProduct(p))` builds a query with the metamodel of the entity, which `dgw build -l csharp`
writes in `Metamodel.cs`: checked by the compiler, with the operators of C# (`>`, `>=`, `<`, `<=`, `&`, `|`, `!`,
`+ - * /`), `Eq`, `Ne`, `In`, `Between`, `IsNull`, `Like`, `StartsWith`, the functions of texts, numbers and dates, and
the aggregates (`Fn.Count()`, `.Avg()`). Every value goes to the data of the query as a variable, never into its text.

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

## Transactions {#transactions}

`ExecuteScriptAsync` runs a script of λORM in one transaction. An interactive transaction (gateway ≥ 9.6,
`transactions.enabled` and the action `transaction`) stays open across calls, over REST, WebSocket and MCP:

```csharp
await gw.TransactionAsync(async tx =>
{
    var category = await tx.ExecuteAsync("Categories.insert()", new { name = "Drinks" });
    await tx.ExecuteAsync("Products.insert()", new { name = "Mate", categoryId = (long)category!["id"]!, price = 10 });
});   // committed when the work ends, rolled back when it throws

await using var tx = await gw.BeginAsync();   // or by hand: CommitAsync(), RollbackAsync()
```

## Streams {#stream}

`StreamAsync<T>(query, data, options)` is an `IAsyncEnumerable` of the rows of a read as the gateway reads them (REST
and WebSocket), `QueryOptions.BatchSize` rows each batch; `StreamBatchesAsync` gives them a batch at a time. Leaving the
`await foreach` stops the read in the gateway ([streaming](../index.md#stream)).

```csharp
await foreach (var order in gw.StreamAsync<Order>("Orders.include(p => p.details)", null, new QueryOptions { BatchSize = 500 }))
    Process(order);
```

## Admin client {#admin}

`AdminClient` is the client of the `management` port: sessions, workspaces, the `lambdaORM.yaml`, the commands of
λORM as jobs (`CommandAsync`, from the preview to the result), `BuildAsync`, `StructureAsync`. Over REST by default,
or over the MCP of management with `AdminTransport.Mcp` ([the admin client](../index.md#admin)); `ToolsAsync()` and
`CallToolAsync(name, args)` on both. The tools that write need `mcp.adminWrites: true` in the gateway: without it,
`ErrorCode.Forbidden`.

```csharp
using var admin = new AdminClient("http://localhost:9292", new AdminOptions { Transport = AdminTransport.Mcp });
await admin.LoginAsync(AdminClient.ApiKey(Environment.GetEnvironmentVariable("LAB_API_KEY")!));   // always REST
var schema = await admin.ReadSchemaAsync("lab");                                                    // admin_schema_get
var job = await admin.CommandAsync("lab", "push", new CommandRequest { Stage = "default" });
```

## Errors {#errors}

Every operation that fails throws a `GatewayException`, with a `Code` that is the same on every transport
([the codes](../index.md#errors)); `Name`, `Status`, `DbCode`, `Category`, `Entity`, `Action` and `Suggestions` say more.
`code.Text()` is the code as the other clients write it (`not_found`, `foreign_key`…). A cancel of your token stays an
`OperationCanceledException`.

## Labs {#labs}

The [C# labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic) | `dgw build`, insert and query into the model |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries) | include, sort, page, map, aggregates, variables |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository) | the repositories `dgw build` writes |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/04-repository-query) | the queries of a repository by their clauses |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/05-transaction) | several writes in one script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query) | the metamodel `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch) | the databases against the schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull) | the schema from the databases |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect) | the schema from a data file |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate) | the schema, the tables and the data from a data file |
