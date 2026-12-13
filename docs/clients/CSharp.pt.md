# Cliente C# {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) (namespace
`LambdaOrm.DataGateway`) é o mesmo cliente em C#: as mesmas strings de conexão, os mesmos cinco transportes, as
mesmas operações e os mesmos códigos de erro, e passa na mesma suíte de conformidade. Precisa de .NET 8 ou posterior e
não tem dependências: `HttpClient`, `ClientWebSocket` e `System.Text.Json`.

## Antes de começar {#before-you-start}

Estes passos usam o gateway de [Primeiros passos](../data-gateway/GettingStarted.md)
(Northwind, seus passos 1 a 3: `docker compose up -d` e os dados importados):

| Transporte | String de conexão | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | a escolha padrão |
| WebSocket | `ws://localhost:8083/` | uma conexão para todas as operações; assinaturas e notificações |
| MCP | `mcp+http://localhost:8081/` | quando só a porta do MCP está aberta |

O caminho depois da porta é a **rota do esquema**: `/` ali, porque esse exemplo serve um só esquema na raiz; num gateway
com vários, `http://gateway:8080/iot/v1`. As credenciais são suas chaves `reader-demo-key` (lê) e `backend-demo-key`
(também grava).

## 1. Criar o projeto {#csharp-in-a-project}

```sh
dotnet new console -o Shop && cd Shop
```

## 2. Adicionar o cliente

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

## 3. Dizer onde está o gateway

As mesmas variáveis que em Node e Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

(no PowerShell, `$env:DATA_GATEWAY_URL = "http://localhost:8080/"`).

## 4. Conectar, consultar, tratar os erros

`Program.cs`:

```csharp
using LambdaOrm.DataGateway;

// null usa DATA_GATEWAY_URL; a chave, DATA_GATEWAY_API_KEY (ou new GatewayOptions { ApiKey = … })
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

## 5. Executar

```sh
dotnet run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

e com a chave que grava, o banco recusa a categoria repetida, com o mesmo código em todos os bancos:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key dotnet run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

`ExecuteAsync<T>` decodifica o resultado num tipo (um record ou uma classe pelas suas propriedades, uma lista deles);
sem `<T>` o dá como um `JsonNode`. `data` é qualquer objeto (`new { minPrice = 50 }`, um record, um dicionário),
escrito em camelCase como o gateway. Toda operação recebe um `CancellationToken` opcional.

## 6. Outro transporte

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ dotnet run          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ dotnet run    # MCP
```

## 7. Num servidor

Um `GatewayClient` atende toda a aplicação (pode ser usado por várias requisições ao mesmo tempo): um singleton do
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

## O que mais faz {#csharp-more}

As opções de uma consulta, `QueryOptions`, têm desde a 0.2.0 `IncludeNull` e `IncludeEmpty`: desde o gateway 6.0.0
uma leitura omite as propriedades cujo valor é `null`, `""` ou `[]`, e elas as mantêm
(`new QueryOptions { IncludeNull = true }`; [as opções](index.md#options)).

As opções de `ConnectAsync`, em `GatewayOptions`: `ApiKey`, `ApiKeyHeader`, `Token`, `TokenProvider` (o token de um
provedor de identidade, pedido a cada requisição), `Headers`, `Timeout` (30 s por padrão), `Stage`, `TruncatedRows`
(MCP: as linhas cortadas em `mcp.maxRows` em vez do erro `Truncated`) e `HttpClient`. O resto da API é o do Node com
os nomes do .NET: `ExecuteScriptAsync`, `ExecuteQueuedAsync`, `PlanAsync`, `MetadataAsync`, `QueriesAsync`,
`QueryAsync`, `ApprovalAsync`, `WhoamiAsync`, `gw.Schema.SearchAsync`, `gw.Stage.ExportAsync`,
`gw.General.HealthAsync`, … Um erro é uma `GatewayException` com seu `Code`, `Name`, `Status`, `DbCode` e
`Suggestions`. Com uma conexão `ws://`, `SubscribeAsync` fica sabendo das [mudanças dos dados](../data-gateway/Changes.md) e `On`
recebe as [notificações](../data-gateway/WebSocket.md#notifications):

```csharp
await using var subscription = await gw.SubscribeAsync(new SubscribeTarget { Entity = "Orders" },
    e => Console.WriteLine($"{e.Type} {e.Params["action"]}")); // na thread que lê o socket: não bloqueá-la
```

### O gateway, seus tipos e seus arquivos {#gateway-files}

Desde a 0.4.0, o que o gateway 8 serve além das consultas: `gw.General.PingAsync()`, `gw.General.SchemasAsync()` (numa conexão à raiz do gateway, `http://localhost:8080`), `gw.Schema.TypingsAsync()` e `gw.Files` (`ListAsync()`, `UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })`, `UrlAsync(entity, property, key)`). Os tipos, os esquemas e os arquivos estão em REST e
WebSocket; em MCP falham com o código `unsupported` ([as operações](index.md#gateway-files)).

```csharp
var pong = await gw.General.PingAsync();           // pong.Message == "pong"
var typings = await gw.Schema.TypingsAsync();      // as declarações TypeScript do domínio
var files = await gw.Files.ListAsync();            // as propriedades que guardam arquivos
```

### Ler em streaming {#stream}

Desde a 0.5.0, `gw.StreamAsync<T>(query, data, options)` lê uma consulta em streaming: um `IAsyncEnumerable` das
linhas, decodificadas em `T`, à medida que o gateway as lê, nunca o resultado inteiro em memória, em lotes de
`QueryOptions.BatchSize` linhas (de 1 a 10 000); `StreamBatchesAsync` as dá um lote de cada vez (um `JsonArray`
cada). Sair do `await foreach` antes do fim interrompe a leitura no gateway.

```csharp
var options = new QueryOptions { BatchSize = 500 };
await foreach (var p in gw.StreamAsync<Product>("Products.map(p => ({ name: p.name, price: p.price }))", null, options))
    Console.WriteLine(FormattableString.Invariant($"{p.Name} {p.Price:F2}"));
```

Precisa de um gateway 8.2 ou posterior, em REST (`POST /execute` com `Accept: application/x-ndjson`) e WebSocket
(`query.stream`); em MCP falha com o código `unsupported`. Só leituras: uma escrita, ou uma consulta entre várias
fontes, falha com o código `invalid` (`StreamNotSupportedError`). Um erro depois das primeiras linhas chega no laço,
com o mesmo código que o de uma consulta; um stream cortado antes do fim é o código `transport`
([todos os clientes](index.md#stream)).

Desde a 0.5.0, o REST pede as respostas comprimidas (`gzip`, `br`: a `AutomaticDecompression` do `HttpClient` que o cliente cria; um passado em
`GatewayOptions.HttpClient` é usado como está) e as descomprime: um resultado grande de um gateway com
`server.compression` (8.2) viaja várias vezes menor.
