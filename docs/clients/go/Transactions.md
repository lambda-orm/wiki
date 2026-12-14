# Transactions {#transactions}

Two ways to write several things, all or nothing:

| | One call | Several calls |
| --- | --- | --- |
| | **a script** of λORM, run by the gateway in one transaction | **an interactive transaction**, open across calls |
| The gateway needs | `scripts.enabled` | gateway ≥ 9.6, `transactions.enabled` and the action `transaction` for the role |
| In Go | `ExecuteScript`, `ExecuteScriptInto[T]` | `Transaction`, `Begin`, `ExecuteInTx[T]` |
| When | the logic fits in λORM: no round trips, nothing held between calls | the program decides between the writes (it reads, checks, calls something else) |

## Interactive transactions {#interactive}

```go
func (c *Client) Transaction(ctx context.Context, options *TransactionOptions, work func(tx *Transaction) error) error
func (c *Client) Begin(ctx context.Context, options *TransactionOptions) (*Transaction, error)
```

`Transaction` runs `work` in a transaction: it **commits** when `work` returns `nil`, and **rolls back** when it
returns an error (that error is returned) or panics (the panic goes on). What runs in it sees what it wrote.

```go
err := gw.Transaction(ctx, nil, func(tx *gateway.Transaction) error {
	if _, err := tx.Execute(ctx, "Countries.insert().include(p => p.states)", country, nil); err != nil {
		return err
	}
	inserted, err := gateway.ExecuteInTx[[]domain.Country](ctx, tx,
		"Countries.filter(p => p.iso3 == iso3).include(p => p.states)", map[string]any{"iso3": "ARG"}, nil)
	if err != nil {
		return err
	}
	if len(inserted[0].States) != 2 {
		return errors.New("the states are not there") // rolls back the insert
	}
	_, err = tx.Execute(ctx, "Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)",
		map[string]any{"iso3": "ARG", "name": "Argentina!"}, nil)
	return err
})
```

`Begin` gives the `*Transaction` to end yourself. It holds a connection of the database in the gateway: end it always.

```go
tx, err := gw.Begin(ctx, &gateway.TransactionOptions{Stage: "default"})
if err != nil {
	return err
}
defer tx.Rollback(context.Background()) // nothing when it already ended
if _, err := tx.Execute(ctx, "Categories.insert()", map[string]any{"name": "Drinks"}, nil); err != nil {
	return err
}
return tx.Commit(ctx)
```

| | |
| --- | --- |
| `tx.Execute(ctx, query, data, *QueryOptions)` | a query in the transaction |
| `gateway.ExecuteInTx[T](ctx, tx, query, data, *QueryOptions)` | the same, decoded into `T` |
| `tx.ExecuteScript(ctx, script, data, *ScriptOptions)` | a script in the transaction (`scripts.enabled`) |
| `tx.Commit(ctx)` | makes it durable, and ends it |
| `tx.Rollback(ctx)` | undoes it, and ends it; nothing when it already ended |
| `tx.Ended()` | whether it was committed or rolled back |
| `tx.ID`, `tx.Stage`, `tx.View`, `tx.ExpiresAt` | what the gateway answered on beginning it |

`TransactionOptions{Stage, View}`: empty, those of the connection. A `work` that commits or rolls back by itself is
fine: `Transaction` doesn't end it twice.

The repositories and the typed queries run on the connection, not in a transaction; inside one, use `tx.Execute` with
the text of the query (`q.Text()` and `q.Values()` of a typed query give it).

### Over each transport {#transports}

Over REST, `Begin` is `POST /transactions` and each call carries the header `X-Data-Gateway-Transaction`
(`gateway.TransactionHeader`); over WebSocket the transaction belongs to the connection; over MCP, the tools
`transaction_begin`, `transaction_commit` and `transaction_rollback`. The code is the same on the three.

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

| What happens | Code |
| --- | --- |
| transactions not enabled, or the role without the action `transaction` | `Begin` fails (`forbidden` without the action) |
| a query with another stage or view than the transaction's | `invalid` (400) |
| another statement while one runs | `conflict` (409) |
| the transaction of another credential, or one the gateway already rolled back (`idleTimeout`, `maxLifetime`) | `not_found` (404) |
| more than `maxPerCredential` or `maxTotal` open | `rate_limited` (429) |
| `tx.Execute` after `Commit` or `Rollback` | `invalid`, without calling the gateway |

With several databases the commit is done source by source: there is no two-phase commit. More:
[Transaction](../../usage/Transaction.md).

## Scripts {#scripts}

A script runs in the gateway in one transaction: if any statement fails, or the script throws, nothing is written.

```go
const insertAndFail = `
	orm.execute("Countries.insert()", country);
	throw { status: 422, message: "something went wrong after the insert" }
`
_, err := gw.ExecuteScript(ctx, insertAndFail, map[string]any{"country": domain.Country{Name: "Brazil", Iso3: "BRA"}}, nil)
var failed *gateway.Error
if errors.As(err, &failed) {
	fmt.Println(failed.Status, failed.Message) // 422 something went wrong after the insert
}
```

The options, the limits and the language: [Queries](Queries.md#scripts) and [Script](../../usage/Script.md).
