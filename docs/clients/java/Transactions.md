# Transactions {#transactions}

Two ways to write several things, all or nothing ([Transaction](../../usage/Transaction.md)):

| | A script | An interactive transaction |
| --- | --- | --- |
| How | `gw.executeScript(script, data, options)` | `try (Transaction tx = gw.begin(options)) { …; tx.commit(); }` |
| Round trips | one: the whole work goes to the gateway | one per statement, plus `begin` and `commit` |
| Logic between the writes | in the script, in the language of λORM | in Java: read, decide, write |
| The gateway needs | `scripts.enabled`, the action `script` | gateway ≥ 9.6, `transactions.enabled`, the action `transaction` |
| Transports | REST, WebSocket, MCP | REST, WebSocket, MCP |

## Scripts {#scripts}

A script of λORM runs in the gateway in one transaction: if it fails, nothing of it stays. It answers the value of its
last statement ([Scripts](Queries.md#scripts), [Script](../../usage/Script.md)).

```java
static final String INSERT_AND_RENAME = """
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
	""";

static final String INSERT_AND_FAIL = """
	orm.execute("Countries.insert()", country);
	throw { status: 422, message: "something went wrong after the insert" }
	""";

Country[] committed = client.executeScript(INSERT_AND_RENAME, Map.of("country", argentina), null, Country[].class);
try {
	client.executeScript(INSERT_AND_FAIL, Map.of("country", brazil), null);
} catch (GatewayException e) {
	System.out.println("rolled back: " + e.status() + " " + e.getMessage());   // 422: Brazil is not there
}
```

```yaml
# data-gateway.config.yaml
scripts: { enabled: true }      # maxLength 20000, timeoutMs 30000, maxIterations 100000 by default
```

## Interactive transactions {#interactive}

`gw.begin(options)` opens a transaction in the gateway and gives a `Transaction`: what runs in it sees what it wrote,
and all of it is confirmed or undone together.

```java
try (Transaction tx = client.begin(null)) {
	JsonNode category = tx.execute("Categories.insert()", Map.of("name", "Drinks"));
	JsonNode found = tx.execute("Categories.filter(p => p.name == name)", Map.of("name", "Drinks"));   // sees it
	tx.execute("Products.insert()", Map.of("name", "Mate", "categoryId", category.get("id").asLong(), "price", 10));
	tx.commit();
}   // close() rolls back a transaction that was not committed
```

| `Transaction` | |
| --- | --- |
| `gw.begin(options)` | begins one; `options` gives its stage and view (`new QueryOptions().stage("prod").view("shop.seller")`), null those of the connection |
| `tx.execute(query, data)` | runs a query in it: `JsonNode` |
| `tx.executeScript(script, data)` | runs a script in it (the gateway needs `scripts.enabled` and the action `script`) |
| `tx.commit()` | confirms what was done; it ends (also when the commit fails: then it is rolled back) |
| `tx.rollback()` | undoes what was done; it ends |
| `tx.close()` | rolls back when it didn't end: try-with-resources undoes the work of an exception |
| `tx.id()`, `tx.stage()`, `tx.view()`, `tx.ended()` | its id, its stage and view as the gateway chose them, whether it ended |

The usual shape, with a decision in Java between the writes:

```java
try (Transaction tx = client.begin(null)) {
	JsonNode product = tx.execute("Products.filter(p => p.id == id)", Map.of("id", 11)).get(0);
	if (product.get("stock").asInt() < quantity) throw new IllegalStateException("out of stock");
	tx.execute("Products.update(p => ({ stock: p.stock - quantity })).filter(p => p.id == id)",
		Map.of("id", 11, "quantity", quantity));
	tx.execute("Orders.insert()", order);
	tx.commit();
}   // the exception leaves the try: close() rolls back
```

### How it travels {#wire}

- **REST**: `POST /transactions` opens it; each request carries its id in the header `X-Data-Gateway-Transaction`;
  `POST /transactions/{id}/commit` and `…/rollback` end it. A gateway of several replicas needs affinity by that
  header: every request of a transaction must reach the replica that holds it.
- **WebSocket**: one connection holds it.
- **MCP** (gateway ≥ 9.6): the tools `transaction_begin`, `transaction_commit`, `transaction_rollback`, and its id in
  `orm_execute`.

One statement at a time: a transaction is not for several threads at once.

### The gateway {#config}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a statement for this long, the gateway rolls it back
  maxLifetime: 5m         # older than this, the gateway rolls it back
  maxPerCredential: 5     # open at once by one credential
  maxTotal: 100           # open at once in the gateway
```

The role needs the action `transaction` (`owner` has it). A transaction is a connection of the database held open:
keep it short. An application that opens one per thread (a web server, the [JPA provider](Jpa.md) in `auto` or
`interactive`) needs `maxPerCredential` at least its threads.

### Errors {#errors}

- Without `transactions.enabled`, a gateway older than 9.6 or a role without the action: `begin` fails
  (`FORBIDDEN`, or the status the gateway answers).
- A statement that fails is a `GatewayException` with the code of `execute`; roll the transaction back (or let
  `close()` do it).
- A statement or a commit on a transaction that already ended is `INVALID` (`the transaction … already ended`).
- After the `idleTimeout` or the `maxLifetime` the gateway has rolled it back: the next statement or the commit fails.
- A failed `commit` rolls back; `tx.ended()` is true after it.

## Which one {#which}

- **A script** when the work is known before it starts (insert an order with its lines, move stock): one round trip,
  nothing held open between calls.
- **An interactive transaction** when Java decides between the writes, or reads what it just wrote; and for what
  needs a lock of rows held across statements (the [JPA provider](Jpa.md#transactions) uses it for that).

## Labs {#labs}

[05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) runs a script that
writes and another that fails and leaves nothing written ([Labs](Labs.md)).
