# Transactions {#transactions}

There are two ways to write several things, all or nothing:

| | A script | An interactive transaction |
| --- | --- | --- |
| Call | `execute_script(script, data)` | `with gw.begin() as tx:`, `gw.transaction(work)` |
| Where the logic runs | in the gateway: a script of λORM | in your program: Python, between the calls |
| Round trips | one | one per statement, plus begin and commit |
| Configuration of the gateway | `scripts.enabled` | `transactions.enabled` and the action `transaction` for the role (gateway ≥ 9.6) |
| Transports | all | REST, WebSocket and MCP |

A script is the simplest and the fastest when the logic fits in it ([Scripts](Queries.md#scripts)). An interactive
transaction lets the program decide between the statements: read, compute, call another service, write.

## begin {#begin}

```python
gw.begin(options: TransactionOptions = None, *, stage="", view="") -> Transaction
```

`begin` gives a `Transaction`. As a context manager it **commits when its block ends** and rolls back when the block
raises (and the exception goes on). What runs in the transaction sees what it wrote before the commit.

```python
with gw.begin() as tx:
    category = tx.execute("Categories.insert()", {"name": "Drinks"})
    tx.execute("Products.insert()", {"name": "Mate", "categoryId": category["id"], "price": 10})
    products = tx.execute("Products.filter(p => p.categoryId == id)", {"id": category["id"]})
    if len(products) != 1:
        raise RuntimeError("the product is not there")   # rolls back both
```

`stage=` and `view=` (or a `TransactionOptions(stage=, view=)`) say where it runs; empty, those of the connection.
Every statement of the transaction runs on them.

```python
with gw.begin(stage="test", view="shop.backend") as tx:
    ...
```

Without `with`, end it yourself:

```python
tx = gw.begin()
try:
    tx.execute("Countries.insert().include(p => p.states)", country)
    tx.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", {"iso3": "ARG", "name": "Argentina!"})
    tx.commit()
except Exception:
    tx.rollback()
    raise
```

| `Transaction` | |
| --- | --- |
| `id` | its id in the gateway |
| `stage`, `view` | those of its begin |
| `expires_at` | when the gateway rolls it back if it stays idle |
| `ended` | it was committed or rolled back |
| `execute(query, data, options, factory=)` | runs a query in the transaction |
| `execute_script(script, data, options, factory=)` | runs a script in the transaction (needs `scripts.enabled` too) |
| `commit()` | makes what it wrote durable, and ends it |
| `rollback()` | undoes what it wrote, and ends it (nothing when it already ended) |

A statement in a transaction that already ended raises the code `INVALID` without going to the gateway. A transaction
holds a connection of the database in the gateway: end it soon, and don't wait for a person inside it.

## transaction {#transaction}

```python
gw.transaction(work: Callable[[Transaction], T], options: TransactionOptions = None) -> T
```

The same with a function: committed when `work` returns (its value is returned), rolled back when it raises.

```python
def move_stock(tx):
    tx.execute("Products.updateAll(p => ({ unitsInStock: p.unitsInStock - qty })).filter(p => p.id == id)", {"id": 1, "qty": 5})
    tx.execute("Products.updateAll(p => ({ unitsInStock: p.unitsInStock + qty })).filter(p => p.id == id)", {"id": 2, "qty": 5})
    return tx.execute("Products.filter(p => p.id == 1 || p.id == 2)")

products = gw.transaction(move_stock)
```

## How it goes on each transport {#transports}

| Transport | Begin | Each statement | End |
| --- | --- | --- | --- |
| REST | `POST /transactions` | the header `X-Data-Gateway-Transaction` (`TRANSACTION_HEADER`) | `POST /transactions/{id}/commit`, `/rollback` |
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
| Transactions not enabled, or the role lacks the action `transaction` | `FORBIDDEN` (403) |
| A statement with another stage or view than the begin's; a statement after it ended | `INVALID` (400) |
| Another statement while one runs in the same transaction | `CONFLICT` (409) |
| A transaction of another credential, one rolled back by `idleTimeout` or `maxLifetime` | `NOT_FOUND` (404) |
| More than `maxPerCredential` or `maxTotal` open | `RATE_LIMITED` (429) |

Statements of one transaction run one at a time: don't run them from several threads on the same `tx`. There is no
two-phase commit: with several databases the commit is done source by source
([Transaction](../../usage/Transaction.md#behavior)).

## A script instead {#script}

The same work as one script, in one round trip, needs no transaction of the gateway:

```python
committed = gw.execute_script(
    """
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: name, iso3: country.iso3 });
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
    """,
    {"country": country, "name": "Argentina!"},
)
```

A script that raises (`throw { status: 422, message: "…" }`) rolls back everything it wrote, and the client gets a
`GatewayError` with that status. The [transaction lab](Labs.md#transaction) shows both outcomes.
