# Transactions {#transactions}

Two ways to write several things, all or nothing ([Transaction](../../usage/Transaction.md)):

- an **interactive transaction** (gateway 9.6 or later): the application begins it, runs queries in it one call at a
  time, with its own code between them, and commits or rolls it back;
- a **script**: the whole use case in one call, which the gateway runs in one transaction ([Scripts](#scripts)).

## Enabling them in the gateway {#enabling}

The interactive transactions are off by default: they hold a connection of the database, and its locks, between
requests. The configuration of the gateway enables them, and the role of the credential needs the action
`transaction` (the role `<schema>.<stage>.owner` has it):

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a request, it is rolled back
  maxLifetime: 5m         # its whole life: then it is rolled back
  maxPerCredential: 5     # open at once by a credential
  maxTotal: 100           # open at once in the schema
```

## transaction(work) {#transaction}

`transaction<T>(work)` and `transaction<T>(options, work)` run `work(tx)` in a transaction: committed when `work`
ends, rolled back when it throws, and the error thrown again. `tx.execute()` and `tx.executeScript()` see what the
transaction wrote. It answers what `work` answers.

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const country = { name: 'Argentina', iso3: 'ARG', states: [{ id: 1, name: 'Bs As' }, { id: 2, name: 'Cordoba' }] }

const states = await gateway.transaction({ stage: 'default' }, async tx => {
	await tx.execute('Countries.insert().include(p => p.states)', country)
	const [inserted] = await tx.execute('Countries.filter(p => p.iso3 == iso3).include(p => p.states)', { iso3: 'ARG' })
	if (inserted.states.length !== 2) throw new Error('the states are not there')   // rolls back the insert
	await tx.execute('Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)', { iso3: 'ARG', name: 'Argentina!' })
	return inserted.states.length
})
```

The options are `{ stage?, view? }`: the stage and the [view and role](../../data-gateway/Security.md#choice) of every
query of the transaction. Without them, the stage of the connection, or the gateway's default.

## begin() {#begin}

`begin(options?)` gives the `Transaction`, to end it yourself:

```ts
const tx = await gateway.begin({ stage: 'default' })
try {
	const category = await tx.execute('Categories.insert()', { name: 'Drinks' })
	await tx.execute('Products.insert()', { name: 'Mate', categoryId: category.id, price: 10 })
	await tx.commit()
} catch (error) {
	await tx.rollback()
	throw error
}
```

| Member | |
| --- | --- |
| `id`, `stage`, `view`, `expiresAt` | what the gateway answered when it began it |
| `execute(query, data?, options?)` | runs a query in the transaction |
| `executeScript(script, data?, options?)` | runs a script in the transaction (`scripts.enabled`) |
| `commit()` | makes what it wrote durable, and ends it |
| `rollback()` | undoes what it wrote, and ends it; nothing when it already ended |
| `ended` | it was committed or rolled back |

Each transaction holds a connection of the database in the gateway until it ends: end it always. `transaction()` does.

## On each transport {#transports}

The API is the same on the three transports of the gateway:

- **REST**: `POST /transactions` begins it; each `execute` or `script` carries its id in the header
  `X-Data-Gateway-Transaction`; `POST /transactions/{id}/commit` or `/rollback` ends it. Each request carries the id,
  so a gateway with several replicas needs affinity by it.
- **WebSocket**: the methods `transaction.begin`, `transaction.commit` and `transaction.rollback`; a transaction left
  open is rolled back by the gateway after its `idleTimeout`.
- **MCP**: the tools `transaction_begin`, `transaction_commit` and `transaction_rollback`, listed only when
  `transactions.enabled` is on (without it, the tool is unknown: the code `invalid`).

## Errors {#errors}

| When | Code |
| --- | --- |
| `transactions.enabled` is off, or the role lacks the action `transaction` | `forbidden` |
| More than `maxPerCredential` or `maxTotal` open at once | `rate_limited` (429) |
| A query with another stage or view than the transaction's | `invalid` (400) |
| Another statement while one runs in the same transaction | `conflict` (409) |
| Its id for another credential, or a transaction the gateway already rolled back (`idleTimeout`, `maxLifetime`) | `not_found` (404) |
| `execute`, `executeScript` or `commit` on a `Transaction` that already ended | `invalid`, from the client, without a request |

A failed query doesn't end the transaction: `transaction()` rolls it back because `work` throws; with `begin()`, the
code decides. A `unique` or `foreign_key` inside a transaction is the same [error](Errors.md) as outside.

!!! warning
    There is no two-phase commit: with several databases, the commit is done source by source. If a later commit
    fails, the earlier ones are kept.

## Scripts as the alternative {#scripts}

A [script](Queries.md#scripts) runs the whole use case in the gateway, in one call and one transaction: it holds
nothing between requests and needs only `scripts.enabled`. It is the choice when the logic fits in the language of
the scripts; an interactive transaction, when the logic must stay in the application (it calls other services, it
asks the user).

```ts
await gateway.executeScript(`
	category = orm.execute("Categories.insert()", { name: name });
	orm.execute("Products.insert()", { name: product, categoryId: category.id, price: price })
`, { name: 'Drinks', product: 'Mate', price: 10 })
```

The lab [Transaction](Labs.md#transaction) writes with a script, and shows that one that fails leaves nothing.
