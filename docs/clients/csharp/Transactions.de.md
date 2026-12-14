# Transaktionen {#transactions}

Es gibt zwei Wege, mehrere Dinge zu schreiben, alles oder nichts:

| | Ein Skript | Eine interaktive Transaktion |
| --- | --- | --- |
| Aufruf | `ExecuteScriptAsync(script, data)` | `TransactionAsync(async tx => …)`, `BeginAsync()` |
| Wo die Logik läuft | im Gateway: ein Skript von λORM | in Ihrem Programm: C#, zwischen den Aufrufen |
| Roundtrips | einer | einer pro Anweisung, plus Begin und Commit |
| Konfiguration des Gateways | `scripts.enabled` | `transactions.enabled` und die Aktion `transaction` für die Rolle (Gateway ≥ 9.6) |
| Transporte | alle | REST, WebSocket und MCP |

Ein Skript ist das Einfachste und Schnellste, wenn die Logik hineinpasst ([Skripte](Queries.md#scripts)). Eine
interaktive Transaktion lässt das Programm zwischen den Anweisungen entscheiden: lesen, rechnen, einen anderen Dienst
aufrufen, schreiben.

## TransactionAsync {#transaction}

```csharp
Task<T> TransactionAsync<T>(Func<Transaction, Task<T>> work, TransactionOptions? options = null, CancellationToken cancel = default)
Task TransactionAsync(Func<Transaction, Task> work, TransactionOptions? options = null, CancellationToken cancel = default)
```

Beginnt eine Transaktion, führt `work` mit ihr aus, committet sie, wenn `work` endet, und rollt sie zurück, wenn
`work` wirft (und wirft die Ausnahme erneut). Was in der Transaktion läuft, sieht, was sie vor dem Commit geschrieben
hat.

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

`TransactionOptions` nennt ihren `Stage` und ihre `View` (null: die der Verbindung). Jede Anweisung der Transaktion
läuft darauf.

```csharp
await gw.TransactionAsync(async tx => { /* … */ }, new TransactionOptions { Stage = "test", View = "shop.backend" });
```

## BeginAsync und Transaction {#begin}

```csharp
Task<Transaction> BeginAsync(TransactionOptions? options = null, CancellationToken cancel = default)
```

`BeginAsync` gibt die `Transaction`, die Sie selbst beenden. `await using` rollt eine nicht beendete zurück: Eine
Ausnahme vor dem `CommitAsync` hinterlässt nichts Geschriebenes.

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
| `Id` | ihre ID im Gateway |
| `Stage`, `View` | die ihres Begins |
| `ExpiresAt` | wann das Gateway sie zurückrollt, wenn sie untätig bleibt |
| `Ended` | sie wurde committet oder zurückgerollt |
| `ExecuteAsync(query, data, options)`, `ExecuteAsync<T>(…)` | führt eine Abfrage in der Transaktion aus |
| `ExecuteScriptAsync(script, data, options)` | führt ein Skript in der Transaktion aus (braucht auch `scripts.enabled`) |
| `CommitAsync()` | macht dauerhaft, was sie geschrieben hat, und beendet sie |
| `RollbackAsync()` | macht rückgängig, was sie geschrieben hat, und beendet sie (nichts, wenn sie schon beendet ist) |
| `DisposeAsync()` | rollt sie zurück, wenn sie nicht beendet ist |

Eine Transaktion hält eine Verbindung der Datenbank im Gateway: Beenden Sie sie bald, und warten Sie darin nicht auf
eine Person.

## Wie es auf jedem Transport läuft {#transports}

| Transport | Beginn | Jede Anweisung | Ende |
| --- | --- | --- | --- |
| REST | `POST /transactions` | der Header `X-Data-Gateway-Transaction` (`Operations.TransactionHeader`) | `POST /transactions/{id}/commit`, `/rollback` |
| WebSocket | ihre Methode | die Transaktion der Nachricht | ihre Methoden |
| MCP | das Tool `transaction_begin` | das Argument `transaction` von `orm_execute`, `orm_execute_script` | `transaction_commit`, `transaction_rollback` |

Der Client erledigt das für Sie; wichtig ist es nur beim Lesen des Logs des Gateways oder hinter einem Proxy: Über
HTTP trägt jede Anfrage die ID, also braucht ein Gateway mit mehreren Replikas Affinität danach.

## Die Konfiguration und ihre Fehler {#config}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a request, it is rolled back
  maxLifetime: 5m         # its whole life: then it is rolled back
  maxPerCredential: 5     # open at once by a credential
  maxTotal: 100           # open at once in the schema
```

| Was passiert | `ErrorCode` |
| --- | --- |
| Transaktionen nicht aktiviert, oder der Rolle fehlt die Aktion `transaction` | `Forbidden` (403) |
| Eine Anweisung mit anderem Stage oder anderer View als beim Begin | `Invalid` (400) |
| Eine weitere Anweisung, während eine in derselben Transaktion läuft | `Conflict` (409) |
| Eine Transaktion anderer Anmeldedaten, eine durch `idleTimeout` oder `maxLifetime` zurückgerollte, eine schon beendete | `NotFound` (404) |
| Mehr als `maxPerCredential` oder `maxTotal` offen | `RateLimited` (429) |

Die Anweisungen einer Transaktion laufen nacheinander: Führen Sie sie nicht parallel (`Task.WhenAll`) auf demselben
`tx` aus. Es gibt keinen Zwei-Phasen-Commit: Bei mehreren Datenbanken wird Source für Source committet
([Transaktion](../../usage/Transaction.md#behavior)).

## Stattdessen ein Skript {#script}

Dieselbe Arbeit als ein Skript, in einem Roundtrip, braucht keine Transaktion des Gateways:

```csharp
var committed = await gw.ExecuteScriptAsync<List<Country>>("""
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
    """, new { country });
```

Ein Skript, das wirft (`throw { status: 422, message: "…" }`), rollt alles zurück, was es geschrieben hat, und der
Client bekommt eine `GatewayException` mit diesem Status. Das [Transaktions-Lab](Labs.md#transaction) zeigt beide
Ausgänge.
