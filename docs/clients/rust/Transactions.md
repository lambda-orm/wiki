# Transactions {#transactions}

Two ways to write several things, all or nothing:

| | One call | Several calls |
| --- | --- | --- |
| | **a script** of λORM, run by the gateway in one transaction | **an interactive transaction**, open across calls |
| The gateway needs | `scripts.enabled` | gateway ≥ 9.6, `transactions.enabled` and the action `transaction` for the role |
| In Rust | `execute_script`, `execute_script_as::<T>` | `transaction`, `begin`, `Transaction` |
| When | the logic fits in λORM: no round trips, nothing held between calls | the program decides between the writes (it reads, checks, calls something else) |

## Interactive transactions {#interactive}

```rust
pub async fn transaction<T, F, Fut>(&self, options: Option<&TransactionOptions>, work: F) -> Result<T>
where
    F: FnOnce(Arc<Transaction>) -> Fut,
    Fut: Future<Output = Result<T>>,
pub async fn begin(&self, options: Option<&TransactionOptions>) -> Result<Transaction>
```

`transaction` runs `work` in a transaction: it **commits** when `work` returns `Ok` (and answers its value), and
**rolls back** when it returns an `Err` (that error is returned). What runs in it sees what it wrote.

```rust
let inserted = gw
    .transaction(None, |tx| async move {
        tx.execute("Countries.insert().include(p => p.states)", &country, None).await?;
        // it sees the insert, before the commit
        let countries: Vec<Country> = tx
            .execute_as("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", json!({ "iso3": "ARG" }), None)
            .await?;
        // an Err here (the `?` of a failed execute) rolls back the insert
        tx.execute("Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)",
            json!({ "iso3": "ARG", "name": "Argentina!" }), None).await?;
        Ok(countries)
    })
    .await?;
```

`begin` gives the `Transaction` to end yourself. It holds a connection of the database in the gateway: end it always.
Dropping it without `commit` or `rollback` leaves it open in the gateway until its `idleTimeout`.

```rust
use lambdaorm_gateway::TransactionOptions;

let tx = gw.begin(Some(&TransactionOptions { stage: Some("default".into()), ..Default::default() })).await?;
match tx.execute("Categories.insert()", json!({ "name": "Drinks" }), None).await {
    Ok(_) => tx.commit().await?,
    Err(e) => {
        tx.rollback().await?;
        return Err(e.into());
    }
}
```

| `Transaction` | |
| --- | --- |
| `execute(query, data, options)` | a query in the transaction |
| `execute_as::<T>(query, data, options)` | the same, decoded into `T` |
| `execute_script(script, data, options)` | a script in the transaction (`scripts.enabled`) |
| `commit()` | makes it durable, and ends it |
| `rollback()` | undoes it, and ends it; nothing when it already ended |
| `ended()` | whether it was committed or rolled back |
| `id()`, `stage()`, `view()`, `expires_at()` | what the gateway answered on beginning it |

`TransactionOptions { stage, view }`: `None`, those of the connection. A `work` that commits or rolls back by itself is
fine: `transaction` doesn't end it twice. A panic in `work` doesn't roll it back: the gateway does at its
`idleTimeout`.

The repositories and the typed queries run on the connection, not in a transaction; inside one, use `tx.execute` with
the text of the query (`query.build()` of a typed query gives `text()` and `data(…)`).

### Over each transport {#transports}

Over REST, `begin` is `POST /transactions` and each call carries the header `X-Data-Gateway-Transaction`; over WebSocket
the transaction belongs to the connection; over MCP, the tools `transaction_begin`, `transaction_commit` and
`transaction_rollback`. The code is the same on the three.

### The configuration and its errors {#configuration}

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
| transactions not enabled, or the role without the action `transaction` | `begin` fails (`Forbidden` without the action) |
| a query with another stage or view than the transaction's | `Invalid` (400) |
| another statement while one runs | `Conflict` (409) |
| the transaction of another credential, or one the gateway already rolled back (`idleTimeout`, `maxLifetime`) | `NotFound` (404) |
| more than `maxPerCredential` or `maxTotal` open | `RateLimited` (429) |
| `tx.execute` after `commit` or `rollback` | `Invalid`, without calling the gateway |

With several databases the commit is done source by source: there is no two-phase commit. More:
[Transaction](../../usage/Transaction.md).

## Scripts {#scripts}

A script runs in the gateway in one transaction: if any statement fails, or the script throws, nothing is written.

```rust
const INSERT_AND_FAIL: &str = r#"
    orm.execute("Countries.insert()", country);
    throw { status: 422, message: "something went wrong after the insert" }
"#;
if let Err(failed) = gw.execute_script(INSERT_AND_FAIL, json!({ "country": brazil }), None).await {
    println!("{} {}", failed.status, failed.message); // 422 something went wrong after the insert
}
```

The options, the limits and the language: [Queries](Queries.md#scripts) and [Script](../../usage/Script.md).
