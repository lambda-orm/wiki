# Erros {#errors}

Toda operação que falha lança uma `GatewayException`, em qualquer transporte. Decida pelo seu `Code`: é o mesmo em
REST, WebSocket e MCP, e em todos os clientes do Data Gateway ([os códigos](../index.md#errors)).

```csharp
try
{
    await gw.ExecuteAsync("Categories.insert()", new { name = "Beverages" });
}
catch (GatewayException e) when (e.Code == ErrorCode.Unique)
{
    Console.WriteLine($"already exists ({e.Category} on {e.Entity}, database code {e.DbCode})");
}
catch (GatewayException e) when (e.Is(ErrorCode.Forbidden))
{
    Console.WriteLine($"not allowed: {e.Message}");
}
catch (GatewayException e)
{
    Console.WriteLine(e);   // "invalid (SchemaError): …": the code, the name and the message
}
```

## GatewayException {#exception}

| Propriedade | |
| --- | --- |
| `Code` | o `ErrorCode`, o mesmo em todo transporte |
| `Message` | o que o gateway disse |
| `Name` | o nome que o gateway deu ao erro: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `Status` | o status HTTP que o gateway respondeu (também em WebSocket e MCP); 0 quando não há |
| `DbCode` | o código do banco de dados para um erro do banco (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `Category` | que tipo de falha do banco de dados é, a mesma para todo dialeto (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `Entity`, `Action` | a entidade e a ação (`insert`, `update`, `delete`, `select`) da sentença que falhou |
| `Suggestions` | para nomes da consulta que não existem: `Suggestion(Name, DidYouMean)` com os mais próximos do schema |
| `Transport` | o transporte pelo qual a operação foi |
| `Operation` | a operação da API que falhou: `execute`, `entities`, … |

`e.Is(code)` é `e.Code == code`. `ToString()` dá `code (Name): message`.

## Os códigos {#codes}

| `ErrorCode` | `Text()` | Quando |
| --- | --- | --- |
| `Invalid` | `invalid` | 400, 415 ou 422: a consulta, o modelo ou um valor está errado (`SchemaError`, `SintaxisError`, `ValidationError`…); um stream de uma escrita; um arquivo de um tipo que seu armazenamento não aceita |
| `Unauthorized` | `unauthorized` | 401: sem credencial, ou uma errada |
| `Forbidden` | `forbidden` | 403: falta a permissão à credencial; transações interativas desabilitadas; uma ferramenta de management que escreve sem `mcp.adminWrites` |
| `NotFound` | `not_found` | 404: um nome que o schema não tem, uma transação que não existe, ou um `throw { status: 404 }` de um script |
| `Unique` | `unique` | 409: uma chave única |
| `ForeignKey` | `foreign_key` | 409: uma chave estrangeira |
| `Conflict` | `conflict` | qualquer outro 409: uma transação ocupada, um comando enquanto outro roda, um `lambdaORM.yaml` escrito nesse meio-tempo |
| `Timeout` | `timeout` | 408 ou 504, ou a operação demorou mais que o `Timeout` da conexão |
| `TooLarge` | `too_large` | 413 |
| `RateLimited` | `rate_limited` | 429: requisições demais, ou transações abertas demais |
| `Unavailable` | `unavailable` | 503: o schema não está pronto (está carregando, ou falhou) |
| `Internal` | `internal` | qualquer outro status (500, 501 do que [ainda não está disponível](Streams.md#not-yet)), ou um resultado que não decodifica em `T` |
| `Truncated` | `truncated` | MCP: a lista foi cortada em `mcp.maxRows` (veja [`TruncatedRows`](Connection.md#options)) |
| `Unsupported` | `unsupported` | a operação não existe nesse transporte: um stream no MCP, `On` e `SubscribeAsync` fora do WebSocket, `SchemasAsync` e `Files` no MCP, `RequestAsync` de um cliente de administração sobre MCP |
| `Transport` | `transport` | a conexão falhou: recusada, fechada, um handshake rejeitado, um stream cortado antes do fim |

`Unique` e `ForeignKey` saem da `Category` que o gateway dá; sem ela, dos códigos dos bancos de dados
(`ErrorCodes.Of(status, dbCode, category)` é a regra). `code.Text()` é o código como os outros clientes e o `dgw` o
escrevem.

## Cancelamento e timeout {#cancel}

Um cancelamento do seu `CancellationToken` continua sendo uma `OperationCanceledException`: é decisão sua, não um erro
do gateway. Quando o `Timeout` da conexão se esgota, o cliente lança uma `GatewayException` com `ErrorCode.Timeout`.

```csharp
using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
try
{
    await gw.ExecuteAsync("Orders.include(p => p.details)", null, null, cts.Token);
}
catch (OperationCanceledException) { /* cancelled by us */ }
catch (GatewayException e) when (e.Code == ErrorCode.Timeout) { /* the timeout of the connection */ }
```

## Um nome que não existe {#suggestions}

Uma consulta com uma entidade ou uma propriedade que o schema não tem falha com `Invalid` ou `NotFound`, e
`Suggestions` dá os nomes mais próximos:

```csharp
catch (GatewayException e) when (e.Suggestions.Count > 0)
{
    foreach (var s in e.Suggestions)
        Console.WriteLine($"{s.Name}? did you mean {string.Join(", ", s.DidYouMean ?? [])}");
}
```

## Repetições {#retries}

O cliente não repete: uma repetição é uma decisão do programa, porque uma escrita que falhou pode ter sido feita.

| Código | Repetir? |
| --- | --- |
| `Unavailable`, `RateLimited`, `Transport` | sim, com uma espera que cresce: o gateway ou a rede vão voltar |
| `Timeout` | uma leitura, sim; uma escrita, só se for idempotente (um `UpsertAsync`, um `MergeAsync`), ou depois de ler se foi feita |
| `Conflict` com `Category` `deadlock`, `serialization` ou `lock_timeout` | sim, a transação ou o script inteiro de novo |
| `Invalid`, `Unauthorized`, `Forbidden`, `NotFound`, `Unique`, `ForeignKey`, `TooLarge`, `Truncated`, `Unsupported` | não: a mesma requisição falha de novo |

```csharp
async Task<T> WithRetry<T>(Func<Task<T>> call, int attempts = 4)
{
    for (var i = 1; ; i++)
    {
        try { return await call(); }
        catch (GatewayException e) when (i < attempts && e.Code is ErrorCode.Unavailable or ErrorCode.RateLimited or ErrorCode.Transport)
        {
            await Task.Delay(TimeSpan.FromMilliseconds(200 * Math.Pow(2, i)));
        }
    }
}

var products = await WithRetry(() => gw.ExecuteAsync<List<Product>>("Products.sort(p => p.name)"));
```

Com `Microsoft.Extensions.Http.Resilience` ou Polly a mesma regra vai numa política que trata `GatewayException` pelo
seu `Code`.

## Erros do cliente de administração {#admin}

`AdminClient` lança a mesma `GatewayException`. `CommandAsync` transforma um job que falhou em uma, com o status e a
mensagem do job (`JobError`), e o nome do comando como `Operation`. Uma prévia vencida ou um `lambdaORM.yaml` que mudou
é `Conflict` (409): peça a prévia de novo.
