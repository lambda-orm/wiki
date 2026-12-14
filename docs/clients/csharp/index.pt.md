# Cliente C# {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) (0.8.0, namespace
`LambdaOrm.DataGateway`) é o cliente .NET do Data Gateway: a mesma API dos outros clientes, sobre todos os
transportes, `async` com `Task`. Precisa do .NET 8 ou posterior e não tem dependências (`HttpClient`,
`ClientWebSocket`, `System.Text.Json`).

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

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

## Conectar {#connect}

`GatewayClient.ConnectAsync(url, options)` dá um cliente que pode ser usado por várias threads; `await using` o fecha.
Cada operação recebe um `CancellationToken` opcional.

| `GatewayOptions` | Ambiente | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | a string de conexão quando `ConnectAsync` recebe `null` |
| `ApiKey` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `Token`, `TokenProvider` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer`; o provider é consultado a cada requisição |
| `User`, `Password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | um usuário do gateway e sua senha, como `Authorization: Basic` |
| `Headers`, `Timeout`, `Stage` | | outros cabeçalhos, o tempo de cada operação (30 s), o stage de cada consulta |
| `Traceparent` | | o contexto W3C do trace de cada requisição |
| `TruncatedRows` | | MCP: uma lista cortada em `mcp.maxRows` dá suas linhas em vez do erro `Truncated` |

## Consultas {#queries}

`data` é qualquer objeto (`new { minPrice = 50 }`, um record, um dicionário, um `JsonNode`), escrito em camelCase.

| | |
| --- | --- |
| `ExecuteAsync(query, data, options)`, `ExecuteAsync<T>(…)` | executa uma consulta: suas linhas, ou o que uma escrita responde |
| `ExecuteScriptAsync(script, data, options)` | um script de λORM em uma transação (`scripts.enabled`) |
| `QueriesAsync()`, `QueryAsync(name, data, options)` | as consultas nomeadas, e uma pelo seu nome |
| `PlanAsync`, `MetadataAsync`, `ModelAsync`, `ParametersAsync`, `ConstraintsAsync` | o que uma consulta executaria, leria, retornaria, precisaria e verificaria |
| `Schema.EntitiesAsync()`, `Schema.EntityAsync(name)`, `Schema.SearchAsync(text)`, `Schema.DescribeAsync(entities)`, … | o schema como o gateway o carregou |
| `Stage.ExistsAsync`, `Stage.ExportAsync`, `Stage.ImportAsync` | os dados de um stage |
| `General.VersionAsync()`, `.HealthAsync()`, `.PingAsync()`, `.SchemasAsync()`, `Schema.TypingsAsync()`, `WhoamiAsync()` | [o gateway](../index.md#gateway-files) |

## Repositórios {#repositories}

O [`dgw build -l csharp`](../cli/index.md#build) escreve o modelo de um schema (`Model.cs`, uma classe por entidade) e um
repositório por entidade, sobre o `Repository<T>` do cliente: `InsertAsync`, `BulkInsertAsync`, `UpdateAsync`,
`MergeAsync`, `UpsertAsync`, `DeleteAsync`, `BulkDeleteAsync`, `BulkMergeAsync`, `ListAsync`, e `Query()`, uma consulta
pelas suas cláusulas (`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`) que roda com `ExecuteAsync`, `ListAsync`,
`FirstAsync`, `DeleteAllAsync`, `UpdateAllAsync`.

```sh
dgw build -l csharp --out Countries/Domain    # Model.cs, CountryRepository.cs, StateRepository.cs
```

```csharp
var countries = new CountryRepository(client);
await countries.InsertAsync(country, "p => p.states");
var arg = await countries.Query().Filter("p => p.iso3 == iso3").Include("p => p.states").FirstAsync(new { iso3 = "ARG" });
```

## Consultas tipadas {#typed}

`repository.Query(p => new QProduct(p))` monta uma consulta com o metamodelo da entidade, que o `dgw build -l csharp`
escreve em `Metamodel.cs`: verificada pelo compilador, com os operadores de C# (`>`, `>=`, `<`, `<=`, `&`, `|`, `!`,
`+ - * /`), `Eq`, `Ne`, `In`, `Between`, `IsNull`, `Like`, `StartsWith`, as funções de textos, números e datas, e os
agregados (`Fn.Count()`, `.Avg()`). Cada valor vai para os dados da consulta como variável, nunca para o seu texto.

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

## Transações {#transactions}

`ExecuteScriptAsync` executa um script de λORM em uma transação. Uma transação interativa (gateway ≥ 9.6,
`transactions.enabled` e a ação `transaction`) fica aberta entre chamadas, por REST, WebSocket e MCP:

```csharp
await gw.TransactionAsync(async tx =>
{
    var category = await tx.ExecuteAsync("Categories.insert()", new { name = "Drinks" });
    await tx.ExecuteAsync("Products.insert()", new { name = "Mate", categoryId = (long)category!["id"]!, price = 10 });
});   // committed when the work ends, rolled back when it throws

await using var tx = await gw.BeginAsync();   // or by hand: CommitAsync(), RollbackAsync()
```

## Streams {#stream}

`StreamAsync<T>(query, data, options)` é um `IAsyncEnumerable` das linhas de uma leitura conforme o gateway as lê
(REST e WebSocket), `QueryOptions.BatchSize` linhas por lote; `StreamBatchesAsync` as dá um lote por vez. Sair do
`await foreach` para a leitura no gateway ([streaming](../index.md#stream)).

```csharp
await foreach (var order in gw.StreamAsync<Order>("Orders.include(p => p.details)", null, new QueryOptions { BatchSize = 500 }))
    Process(order);
```

## Cliente de administração {#admin}

`AdminClient` é o cliente da porta `management`: sessões, workspaces, o `lambdaORM.yaml`, os comandos de λORM como
jobs (`CommandAsync`, da prévia ao resultado), `BuildAsync`, `StructureAsync`. Por REST por padrão, ou pelo MCP de
management com `AdminTransport.Mcp` ([o cliente de administração](../index.md#admin)); `ToolsAsync()` e
`CallToolAsync(name, args)` nos dois. As ferramentas que escrevem precisam de `mcp.adminWrites: true` no gateway: sem
ele, `ErrorCode.Forbidden`.

```csharp
using var admin = new AdminClient("http://localhost:9292", new AdminOptions { Transport = AdminTransport.Mcp });
await admin.LoginAsync(AdminClient.ApiKey(Environment.GetEnvironmentVariable("LAB_API_KEY")!));   // always REST
var schema = await admin.ReadSchemaAsync("lab");                                                    // admin_schema_get
var job = await admin.CommandAsync("lab", "push", new CommandRequest { Stage = "default" });
```

## Erros {#errors}

Toda operação que falha lança uma `GatewayException`, com um `Code` que é o mesmo em todos os transportes
([os códigos](../index.md#errors)); `Name`, `Status`, `DbCode`, `Category`, `Entity`, `Action` e `Suggestions` dizem mais.
`code.Text()` é o código como os outros clientes o escrevem (`not_found`, `foreign_key`…). Um cancelamento do seu
token continua sendo uma `OperationCanceledException`.

## Labs {#labs}

Os [labs de C#](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic) | `dgw build`, inserir e consultar no modelo |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries) | include, sort, page, map, agregados, variáveis |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository) | os repositórios que o `dgw build` escreve |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/04-repository-query) | as consultas de um repositório pelas suas cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/05-transaction) | várias escritas em um script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query) | o metamodelo `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch) | os bancos de dados frente ao schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull) | o schema a partir dos bancos de dados |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect) | o schema a partir de um arquivo de dados |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate) | o schema, as tabelas e os dados a partir de um arquivo de dados |
