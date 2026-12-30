# Queries {#queries}

A query is the text of a [λORM expression](../../queries/Query-Language.md) with its variables in `data`. The gateway
runs it with the permissions of the credential, on the stage and the view the options say.

## Execute {#execute}

```csharp
Task<JsonNode?> ExecuteAsync(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
Task<T> ExecuteAsync<T>(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
```

`data` is any object: an anonymous one (`new { minPrice = 50 }`), a record, a class of the model, a dictionary, a
`JsonNode`. The client writes it in camelCase with `GatewayClient.Json` (the `JsonSerializerOptions` of the web), and
reads a result into `T` with the same options: a class or a record by its properties, a list of them, a number.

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

A result that doesn't decode into `T` is a `GatewayException` with `ErrorCode.Internal`. The query language, its
clauses and its functions are in [Queries](../../queries/Query-Language.md): [select](../../queries/Select.md),
[include](../../queries/Include.md), [grouping](../../queries/Grouping.md), [insert](../../queries/Insert.md),
[update](../../queries/Update.md), [delete](../../queries/Delete.md).

## How the rows arrive {#rows}

Since 0.11.0, with a gateway ≥ 9.50.0 and over `http(s)://`, the rows come in binary (`application/vnd.lambdaorm.rows`) and go straight
into the type of the program: `ExecuteAsync<T>`, the named queries, the transactions and `StreamAsync<T>`. There is nothing to change: the values are the same as with JSON, and with an
older gateway, over WebSocket and over MCP it is JSON.

They are decoded while they arrive, so the whole answer is not in memory. The types with converters, polymorphism or `required`
properties are still read by `System.Text.Json`, with the same values.

## The options of a query {#options}

`QueryOptions` is a record: every property is optional, and `null` is the default of the gateway.

| `QueryOptions` | |
| --- | --- |
| `Stage` | the stage the query runs on (the `Stage` of the connection fills it when empty) |
| `View` | the view of the schema the query sees: a `view.role` ([the role and the stage](../../data-gateway/Security.md#choice)) |
| `Context` | a `JsonObject`: the context the defaults and the constraints read (only the keys the schema lets the client choose: [context](../../data-gateway/Security.md#context)) |
| `IncludeNull`, `IncludeEmpty` | a read keeps the properties whose value is `null`, or `""` and `[]` (by default it leaves them out) |
| `ChunkSize` | the rows of each sentence of an include |
| `TryAllCan` | tries every constraint and answers all that fail |
| `MaxRows` | a query across sources: the rows it can bring to sort or group in memory |
| `BatchSize` | only for a [read in streaming](Streams.md): the rows of each batch |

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

## What a query would do {#plan}

These operations don't run the query:

| | Answers |
| --- | --- |
| `PlanAsync(query, options)` | `JsonObject`: the sentences it would run, on which source and dialect |
| `MetadataAsync(query)` | `JsonObject`: what it reads and returns |
| `ModelAsync(query)` | `List<JsonObject>`: the properties it returns, with their types |
| `ParametersAsync(query)` | `List<JsonObject>`: the variables it needs, with their types |
| `ConstraintsAsync(query)` | `JsonObject`: the constraints a write checks |

```csharp
var plan = await gw.PlanAsync("Orders.include(p => p.details).filter(p => p.id == id)");
Console.WriteLine(plan.ToJsonString(new JsonSerializerOptions { WriteIndented = true }));

foreach (var p in await gw.ParametersAsync("Products.filter(p => p.price > minPrice)"))
    Console.WriteLine($"{p["name"]}: {p["type"]}");
```

More in [Metadata](../../queries/Metadata.md).

## Named queries {#named}

The projects of a schema can declare queries with a name ([the application](../../schema/SchemaDefinition-Application.md)).
A program runs them by their full name, `<project>.<query>`, with their parameters, without knowing their text:

```csharp
foreach (var q in await gw.QueriesAsync())
    Console.WriteLine($"{q.Name} ({string.Join(", ", q.Parameters.Select(p => p["name"]))}) writes: {q.Writes}");

var beverages = await gw.QueryAsync<List<Category>>("Northwind.categoryByName", new { name = "Beverages" });
```

| | |
| --- | --- |
| `QueriesAsync()` | `List<NamedQuery>`: those the credential can use, each with `Name`, `Description`, `Parameters`, `Model` and `Writes` (never its text) |
| `QueryAsync(name, data, options)`, `QueryAsync<T>(…)` | runs one by its name: `POST /queries/{name}` on REST, the tool `query_[<namespace>__]<query>` on MCP |

The gateway runs by name only the elements of `type: query`; a script of a project is called from a script
with `orm.executeQuery` ([Script](../../usage/Script.md#a-script-with-a-name-in-a-project)). Named queries on each
transport: [REST](../../data-gateway/Rest.md#named-queries), [MCP](../../data-gateway/Mcp.md#named-queries).

## Scripts {#scripts}

```csharp
Task<JsonNode?> ExecuteScriptAsync(string script, object? data = null, ScriptOptions? options = null, CancellationToken cancel = default)
Task<T> ExecuteScriptAsync<T>(string script, object? data = null, ScriptOptions? options = null, CancellationToken cancel = default)
```

A script of λORM runs in the gateway in one transaction: all its writes, or none. Its value is the one of its last
statement. The gateway needs `scripts.enabled` in its configuration ([Script](../../usage/Script.md)).

```csharp
var categories = await gw.ExecuteScriptAsync<List<Category>>("""
    orm.execute("Categories.insert()", category);
    orm.execute("Categories.filter(p => p.name == name)", { name: category.name })
    """, new { category = new { name = "Drinks", description = "soft drinks" } });
```

In the gateway a script calls only `orm.execute(query, data)` and `orm.executeQuery(name, data, options)`, and
its limits are those of the configuration (`scripts: { maxLength, timeoutMs, maxIterations }`): the `Timeout` and
`MaxIterations` of `ScriptOptions` (a `QueryOptions` with those two more) are not taken. To write several things with
your own code between them, use an [interactive transaction](Transactions.md).

## The schema {#schema}

`gw.Schema` reads the schema as the gateway loaded it, filtered by what the credential sees. A name that doesn't exist
fails with `ErrorCode.NotFound`.

| `gw.Schema` | Answers |
| --- | --- |
| `GetAsync()` | `JsonObject`: the whole schema |
| `VersionAsync()` | `VersionInfo`: the version of the schema |
| `DomainAsync()` | `JsonObject`: the entities and the enums |
| `EntitiesAsync()`, `EntityAsync(entity)` | the entities, or one |
| `EnumsAsync()`, `EnumAsync(name)` | the enums, or one |
| `SourcesAsync()`, `SourceAsync(source)` | `Source(Name, Dialect)`: the sources, or one |
| `MappingsAsync()`, `MappingAsync(mapping)`, `EntityMappingAsync(mapping, entity)` | the mappings, one, or an entity of one |
| `StagesAsync()`, `StageAsync(stage)` | the stages, or one |
| `ViewsAsync()` | `List<string>`: the views the credential can use |
| `SearchAsync(text)` | `DomainSearch`: the entities, properties and relations whose name contains the text, a line each (`Matches`; `More` beyond 40, `DidYouMean` when nothing matches) |
| `DescribeAsync(entities)` | `DescribedEntities`: two lines per entity, and the names that don't exist with the closest ones (`NotFound`) |
| `TypingsAsync()` | `string`: the declarations of TypeScript of the domain |

`SearchAsync` and `DescribeAsync` give a large schema as compact text, for a program or an agent that explores it:

```csharp
var found = await gw.Schema.SearchAsync("price");
found.Matches.ToList().ForEach(Console.WriteLine);
var described = await gw.Schema.DescribeAsync(["Products", "Categories"]);
```

## The stages {#stages}

`gw.Stage` reads and loads the data of a stage, as the `SchemaData` of λORM:

| `gw.Stage` | |
| --- | --- |
| `ExistsAsync(stage)` | `bool`: whether the stage has its tables |
| `ExportAsync(stage)` | `JsonObject`: the data of the stage |
| `ImportAsync(stage, data)` | loads data (as `ExportAsync` gives it) into the stage |

```csharp
var data = await gw.Stage.ExportAsync("default");
await gw.Stage.ImportAsync("test", data);
```

The structure of the stage (push, pull, drop…) is a command of the [admin client](Admin.md#commands).

## The gateway and the credential {#gateway}

| | Answers |
| --- | --- |
| `General.VersionAsync()` | `VersionInfo`: the version of the gateway |
| `General.HealthAsync()` | `Health(Message, Time, Uptime)`: whether it is up |
| `General.PingAsync()` | `Pong(Message, Time)`: it answers, without checking the schema (on MCP, MCP's own `ping`, without `Time`) |
| `General.SchemasAsync()` | `List<SchemaState>`: the schemas and their state, on a connection to the [root](Connection.md#root) |
| `WhoamiAsync()` | `Whoami`: the credential (`Name`), its `Permissions`, the `Schema`, whether it can run `Scripts`, and the rest in `Other` (roles, context…) |

```csharp
var me = await gw.WhoamiAsync();
Console.WriteLine($"{me.Name}: {string.Join(", ", me.Permissions)}");
```

## Approvals {#approvals}

A write the gateway holds until a person approves it answers at once with a pending approval
([approvals](../../data-gateway/Security.md#approvals)). `GatewayClient.IsApprovalPending(result)` tells it, and
`ApprovalAsync(id)` its state now (`pending`, `approved`, `done` with its `Result`, `failed`, `rejected` with its
`Reason`, `expired`). The approvals are not available yet: the gateway answers them with 501.

```csharp
var result = await gw.ExecuteAsync("Orders.delete()", new { id = 10248 });
if (GatewayClient.IsApprovalPending(result) is { } pending)
{
    var approval = await gw.ApprovalAsync(pending.Approval);
    Console.WriteLine($"{approval.Status}, expires {approval.ExpiresAt}");
}
```
