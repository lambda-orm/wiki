# Transacciones {#transactions}

Hay dos formas de escribir varias cosas, todo o nada:

| | Un script | Una transacción interactiva |
| --- | --- | --- |
| Llamada | `ExecuteScriptAsync(script, data)` | `TransactionAsync(async tx => …)`, `BeginAsync()` |
| Dónde corre la lógica | en el gateway: un script de λORM | en tu programa: C#, entre las llamadas |
| Idas y vueltas | una | una por sentencia, más begin y commit |
| Configuración del gateway | `scripts.enabled` | `transactions.enabled` y la acción `transaction` para el rol (gateway ≥ 9.6) |
| Transportes | todos | REST, WebSocket y MCP |

Un script es lo más simple y lo más rápido cuando la lógica cabe en él ([Scripts](Queries.md#scripts)). Una
transacción interactiva deja que el programa decida entre las sentencias: leer, calcular, llamar a otro servicio,
escribir.

## TransactionAsync {#transaction}

```csharp
Task<T> TransactionAsync<T>(Func<Transaction, Task<T>> work, TransactionOptions? options = null, CancellationToken cancel = default)
Task TransactionAsync(Func<Transaction, Task> work, TransactionOptions? options = null, CancellationToken cancel = default)
```

Comienza una transacción, ejecuta `work` con ella, la confirma cuando `work` termina y la deshace cuando `work` lanza
(y vuelve a lanzar la excepción). Lo que corre en la transacción ve lo que ella escribió antes del commit.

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

`TransactionOptions` dice su `Stage` y su `View` (null: los de la conexión). Toda sentencia de la transacción corre en
ellos.

```csharp
await gw.TransactionAsync(async tx => { /* … */ }, new TransactionOptions { Stage = "test", View = "shop.backend" });
```

## BeginAsync y Transaction {#begin}

```csharp
Task<Transaction> BeginAsync(TransactionOptions? options = null, CancellationToken cancel = default)
```

`BeginAsync` da la `Transaction` para terminarla tú. `await using` deshace una que no terminó: una excepción antes del
`CommitAsync` no deja nada escrito.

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
| `Id` | su id en el gateway |
| `Stage`, `View` | los de su begin |
| `ExpiresAt` | cuándo el gateway la deshace si queda inactiva |
| `Ended` | fue confirmada o deshecha |
| `ExecuteAsync(query, data, options)`, `ExecuteAsync<T>(…)` | ejecuta una consulta en la transacción |
| `ExecuteScriptAsync(script, data, options)` | ejecuta un script en la transacción (necesita también `scripts.enabled`) |
| `CommitAsync()` | hace durable lo que escribió, y la termina |
| `RollbackAsync()` | deshace lo que escribió, y la termina (nada si ya terminó) |
| `DisposeAsync()` | la deshace si no terminó |

Una transacción retiene una conexión de la base de datos en el gateway: termínala pronto, y no esperes a una persona
dentro de ella.

## Cómo va en cada transporte {#transports}

| Transporte | Comienzo | Cada sentencia | Fin |
| --- | --- | --- | --- |
| REST | `POST /transactions` | el header `X-Data-Gateway-Transaction` (`Operations.TransactionHeader`) | `POST /transactions/{id}/commit`, `/rollback` |
| WebSocket | su método | la transacción del mensaje | sus métodos |
| MCP | la herramienta `transaction_begin` | el argumento `transaction` de `orm_execute`, `orm_execute_script` | `transaction_commit`, `transaction_rollback` |

El cliente lo hace por ti; importa solo para leer el log del gateway, o detrás de un proxy: sobre HTTP cada petición
lleva el id, así que un gateway con varias réplicas necesita afinidad por él.

## La configuración y sus errores {#config}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a request, it is rolled back
  maxLifetime: 5m         # its whole life: then it is rolled back
  maxPerCredential: 5     # open at once by a credential
  maxTotal: 100           # open at once in the schema
```

| Qué pasa | `ErrorCode` |
| --- | --- |
| Transacciones no habilitadas, o el rol no tiene la acción `transaction` | `Forbidden` (403) |
| Una sentencia con otro stage o view que los del begin | `Invalid` (400) |
| Otra sentencia mientras una corre en la misma transacción | `Conflict` (409) |
| Una transacción de otra credencial, una deshecha por `idleTimeout` o `maxLifetime`, una ya terminada | `NotFound` (404) |
| Más de `maxPerCredential` o `maxTotal` abiertas | `RateLimited` (429) |

Las sentencias de una transacción corren de a una: no las ejecutes en paralelo (`Task.WhenAll`) sobre el mismo `tx`.
No hay commit en dos fases: con varias bases de datos el commit se hace source por source
([Transacción](../../usage/Transaction.md#behavior)).

## Un script en su lugar {#script}

El mismo trabajo como un script, en una sola ida y vuelta, no necesita transacción del gateway:

```csharp
var committed = await gw.ExecuteScriptAsync<List<Country>>("""
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
    """, new { country });
```

Un script que lanza (`throw { status: 422, message: "…" }`) deshace todo lo que escribió, y el cliente recibe una
`GatewayException` con ese status. El [lab de transacción](Labs.md#transaction) muestra los dos resultados.
