# Cliente C# {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) é o cliente .NET do Data
Gateway: a mesma API dos outros clientes, sobre todos os transportes, `async` com `Task`. O esquema da string de
conexão escolhe o transporte (REST, WebSocket ou MCP), e a mesma consulta dá o mesmo resultado, e o mesmo erro o mesmo
código, qualquer que seja o usado.

| | |
| --- | --- |
| Pacote | [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) no NuGet, 0.11.0 |
| Namespaces | `LambdaOrm.DataGateway` (o cliente, os repositórios, o cliente de administração), `LambdaOrm.DataGateway.Typed` (as consultas tipadas) |
| Runtime | .NET 8 ou posterior |
| Dependências | nenhuma: `HttpClient`, `ClientWebSocket` e `System.Text.Json` |
| Código | [packages/client-csharp](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-csharp) do repositório do Data Gateway (Elastic License 2.0) |

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

## O gateway de que precisa {#compatibility}

O Data Gateway e o λORM, seu motor, são escritos em Rust. O cliente funciona com todo gateway 9.x. Algumas de suas operações precisam de um gateway a partir de uma
versão, ou de um transporte:

| O quê | Gateway |
| --- | --- |
| Consultas, scripts, o schema, os stages; REST, WebSocket e MCP Streamable HTTP | qualquer |
| [Leituras em streaming](Streams.md) (`StreamAsync`) | qualquer, REST e WebSocket |
| [Repositórios](Repositories.md) e `dgw build -l csharp` | ≥ 9.3 |
| [Transações interativas](Transactions.md), [consultas tipadas](Repositories.md#typed) (`Metamodel.cs`), [o cliente de administração sobre MCP](Admin.md#mcp), `WhoamiAsync`, `QueriesAsync` e `TypingsAsync` sobre WebSocket e MCP, a `Category` de um erro | ≥ 9.6 |
| `mcp+sse://`, `mcp+ws://`; [`Files`](Streams.md#files) (REST e WebSocket); [`SubscribeAsync` e `On`](Streams.md#notifications) (WebSocket) | ≥ 9.8 |
| `ExecuteQueuedAsync`, `ApprovalAsync` | ainda não disponíveis: o gateway responde 501 ([Streams e arquivos](Streams.md#not-yet)) |

`GatewayClient.Version` é a versão do cliente (`"0.11.0"`); `await gw.General.VersionAsync()` pergunta ao gateway a
dele.

## Passo a passo {#step-by-step}

Estes passos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
e os dados importados). Suas chaves são `reader-demo-key` (lê) e `backend-demo-key` (também escreve).

**1. O projeto.**

```sh
dotnet new console -o Shop && cd Shop
dotnet add package LambdaOrm.DataGateway.Client
```

**2. Onde está o gateway**, no ambiente (no PowerShell, `$env:DATA_GATEWAY_URL = "…"`):

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, tratar os erros.** `Program.cs`:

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

**4. Executar.**

```sh
dotnet run
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Com `DATA_GATEWAY_API_KEY=backend-demo-key` a escrita chega ao banco de dados, que recusa a categoria repetida: `it
already exists`. Com `DATA_GATEWAY_URL=ws://localhost:8083/` ou `mcp+http://localhost:8081/` o mesmo código vai por
WebSocket ou MCP.

## As páginas desta seção {#map}

| O quê | Página |
| --- | --- |
| `GatewayClient.ConnectAsync(url, options)`, os transportes, a credencial, o timeout, o stage, o trace | [Conexão](Connection.md) |
| `ExecuteAsync`, `ExecuteScriptAsync`, `QueryAsync` (consultas nomeadas), `PlanAsync`, `MetadataAsync`, `ModelAsync`, `ParametersAsync`, `ConstraintsAsync`, `Schema`, `Stage`, `General`, `WhoamiAsync` | [Consultas](Queries.md) |
| `StreamAsync`, `StreamBatchesAsync`, `Files`, `SubscribeAsync`, `On` | [Streams e arquivos](Streams.md) |
| `Repository<T>`, `Query()`, `Query(p => new QProduct(p))`, `dgw build -l csharp` | [Repositórios e consultas tipadas](Repositories.md) |
| `TransactionAsync`, `BeginAsync`, `Transaction` | [Transações](Transactions.md) |
| `AdminClient`: sessões, workspaces, o `lambdaORM.yaml`, os comandos como jobs, `BuildAsync`, `StructureAsync`, o MCP de management | [Administração](Admin.md) |
| `GatewayException`, `ErrorCode` | [Erros](Errors.md) |
| Os tempos contra EF Core, e como cada consulta é escrita | [Comparação](Comparison.md) |
| Os labs do cliente, de `dgw build` a `incorporate` | [Labs](Labs.md) |

O que todos os clientes compartilham (a string de conexão, as opções de uma consulta, os códigos dos erros, a suíte de
conformidade) está em [Clientes](../index.md).

## Testes e conformidade {#tests}

O cliente é testado com xUnit sem gateway, e com a [suíte de conformidade](../index.md#conformance) contra um gateway
real, em todos os transportes. A partir de `packages/client-csharp` do repositório:

```sh
scripts/dotnet.sh test                          # without a gateway
scripts/dotnet.sh run --project conformance     # the conformance suite on the five transports
```

`scripts/dotnet.sh` é `dotnet`, ou o SDK em Docker quando não está instalado. Issues e pull requests vão para o
repositório [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway); as mudanças de cada versão estão no
seu [CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-csharp/CHANGELOG.md).
