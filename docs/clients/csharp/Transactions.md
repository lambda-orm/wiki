# Transactions {#transactions}

There are two ways to write several things, all or nothing:

| | A script | An interactive transaction |
| --- | --- | --- |
| Call | `ExecuteScriptAsync(script, data)` | `TransactionAsync(async tx => …)`, `BeginAsync()` |
| Where the logic runs | in the gateway: a script of λORM | in your program: C#, between the calls |
| Round trips | one | one per statement, plus begin and commit |
| Configuration of the gateway | `scripts.enabled` | `transactions.enabled` and the action `transaction` for the role (gateway ≥ 9.6) |
| Transports | all | REST, WebSocket and MCP |

A script is the simplest and the fastest when the logic fits in it ([Scripts](Queries.md#scripts)). An interactive
transaction lets the program decide between the statements: read, compute, call another service, write.

## TransactionAsync {#transaction}

```csharp
Task<T> TransactionAsync<T>(Func<Transaction, Task<T>> work, TransactionOptions? options = null, CancellationToken cancel = default)
Task TransactionAsync(Func<Transaction, Task> work, TransactionOptions? options = null, CancellationToken cancel = default)
```

It begins a transaction, runs `work` with it, commits it when `work` ends, and rolls it back when `work` throws (and
throws the exception again). What runs in the transaction sees what it wrote before the commit.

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

`TransactionOptions` says its `Stage` and its `View` (null: those of the connection). Every statement of the
transaction runs on them.

```csharp
await gw.TransactionAsync(async tx => { /* … */ }, new TransactionOptions { Stage = "test", View = "shop.backend" });
```

## BeginAsync and Transaction {#begin}

```csharp
Task<Transaction> BeginAsync(TransactionOptions? options = null, CancellationToken cancel = default)
```

`BeginAsync` gives the `Transaction` to end yourself. `await using` rolls back one that didn't end: an exception
before the `CommitAsync` leaves nothing written.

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
| `Id` | its id in the gateway |
| `Stage`, `View` | those of its begin |
| `ExpiresAt` | when the gateway rolls it back if it stays idle |
| `Ended` | it was committed or rolled back |
| `ExecuteAsync(query, data, options)`, `ExecuteAsync<T>(…)` | runs a query in the transaction |
| `ExecuteScriptAsync(script, data, options)` | runs a script in the transaction (needs `scripts.enabled` too) |
| `CommitAsync()` | makes what it wrote durable, and ends it |
| `RollbackAsync()` | undoes what it wrote, and ends it (nothing when it already ended) |
| `DisposeAsync()` | rolls it back when it didn't end |

A transaction holds a connection of the database in the gateway: end it soon, and don't wait for a person inside it.

## How it goes on each transport {#transports}

| Transport | Begin | Each statement | End |
| --- | --- | --- | --- |
| REST | `POST /transactions` | the header `X-Data-Gateway-Transaction` (`Operations.TransactionHeader`) | `POST /transactions/{id}/commit`, `/rollback` |
| WebSocket | its method | the transaction of the message | its methods |
| MCP | the tool `transaction_begin` | the argument `transaction` of `orm_execute`, `orm_execute_script` | `transaction_commit`, `transaction_rollback` |

The client does it for you; it matters only to read the log of the gateway, or behind a proxy: over HTTP each request
carries the id, so a gateway with several replicas needs affinity by it.

## The configuration and its errors {#config}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a request, it is rolled back
  maxLifetime: 5m         # its whole life: then it is rolled back
  maxPerCredential: 5     # open at once by a credential
  maxTotal: 100           # open at once in the schema
```

| What happens | `ErrorCode` |
| --- | --- |
| Transactions not enabled, or the role lacks the action `transaction` | `Forbidden` (403) |
| A statement with another stage or view than the begin's | `Invalid` (400) |
| Another statement while one runs in the same transaction | `Conflict` (409) |
| A transaction of another credential, one rolled back by `idleTimeout` or `maxLifetime`, one already ended | `NotFound` (404) |
| More than `maxPerCredential` or `maxTotal` open | `RateLimited` (429) |

Statements of one transaction run one at a time: don't run them in parallel (`Task.WhenAll`) on the same `tx`. There
is no two-phase commit: with several databases the commit is done source by source
([Transaction](../../usage/Transaction.md#behavior)).

## A script instead {#script}

The same work as one script, in one round trip, needs no transaction of the gateway:

```csharp
var committed = await gw.ExecuteScriptAsync<List<Country>>("""
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
    """, new { country });
```

A script that throws (`throw { status: 422, message: "…" }`) rolls back everything it wrote, and the client gets a
`GatewayException` with that status. The [transaction lab](Labs.md#transaction) shows both outcomes.
