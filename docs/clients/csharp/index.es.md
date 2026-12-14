# Cliente de C# {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) (0.8.0, namespace
`LambdaOrm.DataGateway`) es el cliente .NET del Data Gateway: la misma API que los otros clientes, sobre todos los
transportes, `async` con `Task`. Necesita .NET 8 o posterior y no tiene dependencias (`HttpClient`,
`ClientWebSocket`, `System.Text.Json`).

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

## Paso a paso {#step-by-step}

Estos pasos usan el gateway de [Primeros pasos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
y los datos importados). Sus claves son `reader-demo-key` (lee) y `backend-demo-key` (también escribe).

**1. El proyecto.**

```sh
dotnet new console -o Shop && cd Shop
dotnet add package LambdaOrm.DataGateway.Client
```

**2. Dónde está el gateway**, en el entorno (en PowerShell, `$env:DATA_GATEWAY_URL = "…"`):

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, manejar los errores.** `Program.cs`:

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

**4. Ejecutarlo.**

```sh
dotnet run
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Con `DATA_GATEWAY_API_KEY=backend-demo-key` la escritura llega a la base de datos, que rechaza la categoría repetida:
`it already exists`. Con `DATA_GATEWAY_URL=ws://localhost:8083/` o `mcp+http://localhost:8081/` el mismo código va por
WebSocket o MCP.

## Conectar {#connect}

`GatewayClient.ConnectAsync(url, options)` da un cliente que se puede usar desde varios hilos; `await using` lo
cierra. Cada operación recibe un `CancellationToken` opcional.

| `GatewayOptions` | Entorno | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | la cadena de conexión cuando `ConnectAsync` recibe `null` |
| `ApiKey` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `Token`, `TokenProvider` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer`; el provider se consulta en cada petición |
| `User`, `Password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | un usuario del gateway y su contraseña, como `Authorization: Basic` |
| `Headers`, `Timeout`, `Stage` | | otras cabeceras, el tiempo de cada operación (30 s), el stage de cada consulta |
| `Traceparent` | | el contexto W3C de la traza de cada petición |
| `TruncatedRows` | | MCP: una lista cortada en `mcp.maxRows` da sus filas en lugar del error `Truncated` |

## Consultas {#queries}

`data` es cualquier objeto (`new { minPrice = 50 }`, un record, un diccionario, un `JsonNode`), escrito en camelCase.

| | |
| --- | --- |
| `ExecuteAsync(query, data, options)`, `ExecuteAsync<T>(…)` | ejecuta una consulta: sus filas, o lo que responde una escritura |
| `ExecuteScriptAsync(script, data, options)` | un script de λORM en una transacción (`scripts.enabled`) |
| `QueriesAsync()`, `QueryAsync(name, data, options)` | las consultas con nombre, y una por su nombre |
| `PlanAsync`, `MetadataAsync`, `ModelAsync`, `ParametersAsync`, `ConstraintsAsync` | lo que una consulta ejecutaría, leería, devolvería, necesitaría y comprobaría |
| `Schema.EntitiesAsync()`, `Schema.EntityAsync(name)`, `Schema.SearchAsync(text)`, `Schema.DescribeAsync(entities)`, … | el schema tal como lo cargó el gateway |
| `Stage.ExistsAsync`, `Stage.ExportAsync`, `Stage.ImportAsync` | los datos de un stage |
| `General.VersionAsync()`, `.HealthAsync()`, `.PingAsync()`, `.SchemasAsync()`, `Schema.TypingsAsync()`, `WhoamiAsync()` | [el gateway](../index.md#gateway-files) |

## Repositorios {#repositories}

[`dgw build -l csharp`](../cli/index.md#build) escribe el modelo de un schema (`Model.cs`, una clase por entidad) y un
repositorio por entidad, sobre `Repository<T>` del cliente: `InsertAsync`, `BulkInsertAsync`, `UpdateAsync`,
`MergeAsync`, `UpsertAsync`, `DeleteAsync`, `BulkDeleteAsync`, `BulkMergeAsync`, `ListAsync`, y `Query()`, una consulta
por sus cláusulas (`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`) que se ejecuta con `ExecuteAsync`,
`ListAsync`, `FirstAsync`, `DeleteAllAsync`, `UpdateAllAsync`.

```sh
dgw build -l csharp --out Countries/Domain    # Model.cs, CountryRepository.cs, StateRepository.cs
```

```csharp
var countries = new CountryRepository(client);
await countries.InsertAsync(country, "p => p.states");
var arg = await countries.Query().Filter("p => p.iso3 == iso3").Include("p => p.states").FirstAsync(new { iso3 = "ARG" });
```

## Consultas tipadas {#typed}

`repository.Query(p => new QProduct(p))` construye una consulta con el metamodelo de la entidad, que
`dgw build -l csharp` escribe en `Metamodel.cs`: comprobada por el compilador, con los operadores de C# (`>`, `>=`,
`<`, `<=`, `&`, `|`, `!`, `+ - * /`), `Eq`, `Ne`, `In`, `Between`, `IsNull`, `Like`, `StartsWith`, las funciones de
textos, números y fechas, y los agregados (`Fn.Count()`, `.Avg()`). Cada valor va a los datos de la consulta como
variable, nunca a su texto.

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

## Transacciones {#transactions}

`ExecuteScriptAsync` ejecuta un script de λORM en una transacción. Una transacción interactiva (gateway ≥ 9.6,
`transactions.enabled` y la acción `transaction`) queda abierta entre llamadas, por REST, WebSocket y MCP:

```csharp
await gw.TransactionAsync(async tx =>
{
    var category = await tx.ExecuteAsync("Categories.insert()", new { name = "Drinks" });
    await tx.ExecuteAsync("Products.insert()", new { name = "Mate", categoryId = (long)category!["id"]!, price = 10 });
});   // committed when the work ends, rolled back when it throws

await using var tx = await gw.BeginAsync();   // or by hand: CommitAsync(), RollbackAsync()
```

## Streams {#stream}

`StreamAsync<T>(query, data, options)` es un `IAsyncEnumerable` de las filas de una lectura a medida que el gateway las
lee (REST y WebSocket), `QueryOptions.BatchSize` filas por lote; `StreamBatchesAsync` las da de a un lote. Salir del
`await foreach` detiene la lectura en el gateway ([streaming](../index.md#stream)).

```csharp
await foreach (var order in gw.StreamAsync<Order>("Orders.include(p => p.details)", null, new QueryOptions { BatchSize = 500 }))
    Process(order);
```

## Cliente de administración {#admin}

`AdminClient` es el cliente del puerto `management`: sesiones, workspaces, el `lambdaORM.yaml`, los comandos de λORM
como jobs (`CommandAsync`, de la vista previa al resultado), `BuildAsync`, `StructureAsync`. Por REST por defecto, o
por el MCP de management con `AdminTransport.Mcp` ([el cliente de administración](../index.md#admin)); `ToolsAsync()` y
`CallToolAsync(name, args)` en ambos. Las herramientas que escriben necesitan `mcp.adminWrites: true` en el gateway:
sin él, `ErrorCode.Forbidden`.

```csharp
using var admin = new AdminClient("http://localhost:9292", new AdminOptions { Transport = AdminTransport.Mcp });
await admin.LoginAsync(AdminClient.ApiKey(Environment.GetEnvironmentVariable("LAB_API_KEY")!));   // always REST
var schema = await admin.ReadSchemaAsync("lab");                                                    // admin_schema_get
var job = await admin.CommandAsync("lab", "push", new CommandRequest { Stage = "default" });
```

## Errores {#errors}

Toda operación que falla lanza una `GatewayException`, con un `Code` que es el mismo en todos los transportes
([los códigos](../index.md#errors)); `Name`, `Status`, `DbCode`, `Category`, `Entity`, `Action` y `Suggestions` dicen
más. `code.Text()` es el código como lo escriben los otros clientes (`not_found`, `foreign_key`…). Una cancelación de
tu token sigue siendo una `OperationCanceledException`.

## Labs {#labs}

Los [labs de C#](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic) | `dgw build`, insertar y consultar en el modelo |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries) | include, sort, page, map, agregados, variables |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository) | los repositorios que escribe `dgw build` |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/04-repository-query) | las consultas de un repositorio por sus cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/05-transaction) | varias escrituras en un script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query) | el metamodelo `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch) | las bases de datos frente al schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull) | el schema desde las bases de datos |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect) | el schema desde un archivo de datos |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate) | el schema, las tablas y los datos desde un archivo de datos |
