# Transações {#transactions}

Há duas formas de escrever várias coisas, tudo ou nada:

| | Um script | Uma transação interativa |
| --- | --- | --- |
| Chamada | `ExecuteScriptAsync(script, data)` | `TransactionAsync(async tx => …)`, `BeginAsync()` |
| Onde a lógica roda | no gateway: um script de λORM | no seu programa: C#, entre as chamadas |
| Idas e voltas | uma | uma por sentença, mais begin e commit |
| Configuração do gateway | `scripts.enabled` | `transactions.enabled` e a ação `transaction` para o papel (gateway ≥ 9.6) |
| Transportes | todos | REST, WebSocket e MCP |

Um script é o mais simples e o mais rápido quando a lógica cabe nele ([Scripts](Queries.md#scripts)). Uma transação
interativa deixa o programa decidir entre as sentenças: ler, calcular, chamar outro serviço, escrever.

## TransactionAsync {#transaction}

```csharp
Task<T> TransactionAsync<T>(Func<Transaction, Task<T>> work, TransactionOptions? options = null, CancellationToken cancel = default)
Task TransactionAsync(Func<Transaction, Task> work, TransactionOptions? options = null, CancellationToken cancel = default)
```

Começa uma transação, roda `work` com ela, a confirma quando `work` termina e a desfaz quando `work` lança (e lança a
exceção de novo). O que roda na transação vê o que ela escreveu antes do commit.

```csharp
var categoryId = await gw.TransactionAsync(async tx =>
{
    var category = await tx.ExecuteAsync("Categories.insert()", new { name = "Drinks" });
    var id = (long)category!["id"]!;
    await tx.ExecuteAsync("Products.insert()", new { name = "Mate", categoryId = id, price = 10 });

    var products = await tx.ExecuteAsync<List<Product>>("Products.filter(p => p.categoryId == id)", new { id });
    if (products.Count != 1) throw new InvalidOperationException("the product is not there");   // rolls back both
    return id;
});
```

`TransactionOptions` diz seu `Stage` e sua `View` (null: os da conexão). Toda sentença da transação roda neles.

```csharp
await gw.TransactionAsync(async tx => { /* … */ }, new TransactionOptions { Stage = "test", View = "shop.backend" });
```

## BeginAsync e Transaction {#begin}

```csharp
Task<Transaction> BeginAsync(TransactionOptions? options = null, CancellationToken cancel = default)
```

`BeginAsync` dá a `Transaction` para você terminar. `await using` desfaz uma que não terminou: uma exceção antes do
`CommitAsync` não deixa nada escrito.

```csharp
await using var tx = await gw.BeginAsync();
await tx.ExecuteAsync("Countries.insert().include(p => p.states)", country);
var inserted = await tx.ExecuteAsync<List<Country>>("Countries.filter(p => p.iso3 == iso3).include(p => p.states)",
    new { iso3 = "ARG" });
await tx.ExecuteAsync("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)",
    new { iso3 = "ARG", name = "Argentina!" });
await tx.CommitAsync();
```

| `Transaction` | |
| --- | --- |
| `Id` | seu id no gateway |
| `Stage`, `View` | os do seu begin |
| `ExpiresAt` | quando o gateway a desfaz se ficar ociosa |
| `Ended` | foi confirmada ou desfeita |
| `ExecuteAsync(query, data, options)`, `ExecuteAsync<T>(…)` | executa uma consulta na transação |
| `ExecuteScriptAsync(script, data, options)` | executa um script na transação (precisa também de `scripts.enabled`) |
| `CommitAsync()` | torna durável o que escreveu, e a termina |
| `RollbackAsync()` | desfaz o que escreveu, e a termina (nada se já terminou) |
| `DisposeAsync()` | a desfaz se não terminou |

Uma transação retém uma conexão do banco de dados no gateway: termine-a logo, e não espere por uma pessoa dentro dela.

## Como funciona em cada transporte {#transports}

| Transporte | Começo | Cada sentença | Fim |
| --- | --- | --- | --- |
| REST | `POST /transactions` | o cabeçalho `X-Data-Gateway-Transaction` (`Operations.TransactionHeader`) | `POST /transactions/{id}/commit`, `/rollback` |
| WebSocket | seu método | a transação da mensagem | seus métodos |
| MCP | a ferramenta `transaction_begin` | o argumento `transaction` de `orm_execute`, `orm_execute_script` | `transaction_commit`, `transaction_rollback` |

O cliente faz isso por você; importa só para ler o log do gateway, ou atrás de um proxy: sobre HTTP cada requisição
leva o id, então um gateway com várias réplicas precisa de afinidade por ele.

## A configuração e seus erros {#config}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a request, it is rolled back
  maxLifetime: 5m         # its whole life: then it is rolled back
  maxPerCredential: 5     # open at once by a credential
  maxTotal: 100           # open at once in the schema
```

| O que acontece | `ErrorCode` |
| --- | --- |
| Transações não habilitadas, ou o papel não tem a ação `transaction` | `Forbidden` (403) |
| Uma sentença com outro stage ou view que os do begin | `Invalid` (400) |
| Outra sentença enquanto uma roda na mesma transação | `Conflict` (409) |
| Uma transação de outra credencial, uma desfeita por `idleTimeout` ou `maxLifetime`, uma já terminada | `NotFound` (404) |
| Mais de `maxPerCredential` ou `maxTotal` abertas | `RateLimited` (429) |

As sentenças de uma transação rodam uma de cada vez: não as rode em paralelo (`Task.WhenAll`) sobre o mesmo `tx`. Não
há commit em duas fases: com vários bancos de dados o commit é feito source por source
([Transação](../../usage/Transaction.md#behavior)).

## Um script no lugar {#script}

O mesmo trabalho como um script, numa só ida e volta, não precisa de transação do gateway:

```csharp
var committed = await gw.ExecuteScriptAsync<List<Country>>("""
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
    """, new { country });
```

Um script que lança (`throw { status: 422, message: "…" }`) desfaz tudo o que escreveu, e o cliente recebe uma
`GatewayException` com esse status. O [lab de transação](Labs.md#transaction) mostra os dois resultados.
