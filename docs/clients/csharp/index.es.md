# Cliente de C# {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) es el cliente .NET del
Data Gateway: la misma API que los otros clientes, sobre todos los transportes, `async` con `Task`. El esquema de la
cadena de conexión elige el transporte (REST, WebSocket o MCP), y la misma consulta da el mismo resultado, y el mismo
error el mismo código, use el que use.

| | |
| --- | --- |
| Paquete | [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) en NuGet, 0.11.0 |
| Namespaces | `LambdaOrm.DataGateway` (el cliente, los repositorios, el cliente de administración), `LambdaOrm.DataGateway.Typed` (las consultas tipadas) |
| Runtime | .NET 8 o posterior |
| Dependencias | ninguna: `HttpClient`, `ClientWebSocket` y `System.Text.Json` |
| Código | [packages/client-csharp](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-csharp) del repositorio del Data Gateway (Elastic License 2.0) |

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

## El gateway que necesita {#compatibility}

El Data Gateway y λORM, su motor, están escritos en Rust. El cliente funciona con todo gateway 9.x. Algunas de sus operaciones necesitan un gateway de una versión o
posterior, o un transporte:

| Qué | Gateway |
| --- | --- |
| Consultas, scripts, el schema, los stages; REST, WebSocket y MCP Streamable HTTP | cualquiera |
| [Lecturas en streaming](Streams.md) (`StreamAsync`) | cualquiera, REST y WebSocket |
| [Repositorios](Repositories.md) y `dgw build -l csharp` | ≥ 9.3 |
| [Transacciones interactivas](Transactions.md), [consultas tipadas](Repositories.md#typed) (`Metamodel.cs`), [el cliente de administración sobre MCP](Admin.md#mcp), `WhoamiAsync`, `QueriesAsync` y `TypingsAsync` sobre WebSocket y MCP, la `Category` de un error | ≥ 9.6 |
| `mcp+sse://`, `mcp+ws://`; [`Files`](Streams.md#files) (REST y WebSocket); [`SubscribeAsync` y `On`](Streams.md#notifications) (WebSocket) | ≥ 9.8 |
| `ExecuteQueuedAsync`, `ApprovalAsync` | todavía no disponibles: el gateway responde 501 ([Streams y archivos](Streams.md#not-yet)) |

`GatewayClient.Version` es la versión del cliente (`"0.11.0"`); `await gw.General.VersionAsync()` le pregunta al
gateway la suya.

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

## Las páginas de esta sección {#map}

| Qué | Página |
| --- | --- |
| `GatewayClient.ConnectAsync(url, options)`, los transportes, la credencial, el timeout, el stage, la traza | [Conexión](Connection.md) |
| `ExecuteAsync`, `ExecuteScriptAsync`, `QueryAsync` (consultas con nombre), `PlanAsync`, `MetadataAsync`, `ModelAsync`, `ParametersAsync`, `ConstraintsAsync`, `Schema`, `Stage`, `General`, `WhoamiAsync` | [Consultas](Queries.md) |
| `StreamAsync`, `StreamBatchesAsync`, `Files`, `SubscribeAsync`, `On` | [Streams y archivos](Streams.md) |
| `Repository<T>`, `Query()`, `Query(p => new QProduct(p))`, `dgw build -l csharp` | [Repositorios y consultas tipadas](Repositories.md) |
| `TransactionAsync`, `BeginAsync`, `Transaction` | [Transacciones](Transactions.md) |
| `AdminClient`: sesiones, workspaces, el `lambdaORM.yaml`, los comandos como jobs, `BuildAsync`, `StructureAsync`, el MCP de management | [Administración](Admin.md) |
| `GatewayException`, `ErrorCode` | [Errores](Errors.md) |
| Los tiempos contra EF Core, y cómo se escribe cada consulta | [Comparación](Comparison.md) |
| Los labs del cliente, de `dgw build` a `incorporate` | [Labs](Labs.md) |

Lo que comparten todos los clientes (la cadena de conexión, las opciones de una consulta, los códigos de los errores,
la suite de conformidad) está en [Clientes](../index.md).

## Pruebas y conformidad {#tests}

El cliente se prueba con xUnit sin gateway, y con la [suite de conformidad](../index.md#conformance) contra un gateway
real, en todos los transportes. Desde `packages/client-csharp` del repositorio:

```sh
scripts/dotnet.sh test                          # without a gateway
scripts/dotnet.sh run --project conformance     # the conformance suite on the five transports
```

`scripts/dotnet.sh` es `dotnet`, o el SDK en Docker cuando no está instalado. Los issues y pull requests van al
repositorio [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway); los cambios de cada versión están en
su [CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-csharp/CHANGELOG.md).
