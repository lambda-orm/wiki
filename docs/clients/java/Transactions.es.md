# Transacciones {#transactions}

Dos formas de escribir varias cosas, todo o nada ([Transacción](../../usage/Transaction.md)):

| | Un script | Una transacción interactiva |
| --- | --- | --- |
| Cómo | `gw.executeScript(script, data, options)` | `try (Transaction tx = gw.begin(options)) { …; tx.commit(); }` |
| Idas y vueltas | una: todo el trabajo va al gateway | una por sentencia, más `begin` y `commit` |
| Lógica entre las escrituras | en el script, en el lenguaje de λORM | en Java: leer, decidir, escribir |
| El gateway necesita | `scripts.enabled`, la acción `script` | gateway ≥ 9.6, `transactions.enabled`, la acción `transaction` |
| Transportes | REST, WebSocket, MCP | REST, WebSocket, MCP |

## Scripts {#scripts}

Un script de λORM corre en el gateway en una transacción: si falla, no queda nada de él. Responde el valor de su última
sentencia ([Scripts](Queries.md#scripts), [Script](../../usage/Script.md)).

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

## Transacciones interactivas {#interactive}

`gw.begin(options)` abre una transacción en el gateway y da una `Transaction`: lo que corre en ella ve lo que escribió,
y todo se confirma o se deshace junto.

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
| `gw.begin(options)` | empieza una; `options` da su stage y su vista (`new QueryOptions().stage("prod").view("shop.seller")`), null los de la conexión |
| `tx.execute(query, data)` | ejecuta una consulta en ella: `JsonNode` |
| `tx.executeScript(script, data)` | ejecuta un script en ella (el gateway necesita `scripts.enabled` y la acción `script`) |
| `tx.commit()` | confirma lo hecho; termina (también cuando el commit falla: entonces se deshace) |
| `tx.rollback()` | deshace lo hecho; termina |
| `tx.close()` | deshace si no terminó: try-with-resources deshace el trabajo de una excepción |
| `tx.id()`, `tx.stage()`, `tx.view()`, `tx.ended()` | su id, su stage y su vista como los eligió el gateway, si terminó |

La forma habitual, con una decisión en Java entre las escrituras:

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

### Cómo viaja {#wire}

- **REST**: `POST /transactions` la abre; cada petición lleva su id en la cabecera `X-Data-Gateway-Transaction`;
  `POST /transactions/{id}/commit` y `…/rollback` la terminan. Un gateway de varias réplicas necesita afinidad por esa
  cabecera: cada petición de una transacción tiene que llegar a la réplica que la tiene.
- **WebSocket**: una conexión la sostiene.
- **MCP** (gateway ≥ 9.6): las herramientas `transaction_begin`, `transaction_commit`, `transaction_rollback`, y su id
  en `orm_execute`.

Una sentencia a la vez: una transacción no es para varios hilos a la vez.

### El gateway {#config}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a statement for this long, the gateway rolls it back
  maxLifetime: 5m         # older than this, the gateway rolls it back
  maxPerCredential: 5     # open at once by one credential
  maxTotal: 100           # open at once in the gateway
```

El rol necesita la acción `transaction` (`owner` la tiene). Una transacción es una conexión de la base de datos
mantenida abierta: que sea corta. Una aplicación que abre una por hilo (un servidor web, el
[proveedor JPA](Jpa.md) en `auto` o `interactive`) necesita un `maxPerCredential` de al menos sus hilos.

### Errores {#errors}

- Sin `transactions.enabled`, con un gateway anterior a 9.6 o un rol sin la acción: `begin` falla (`FORBIDDEN`, o el
  status que responda el gateway).
- Una sentencia que falla es una `GatewayException` con el código de `execute`; deshaz la transacción (o deja que lo
  haga `close()`).
- Una sentencia o un commit sobre una transacción que ya terminó es `INVALID` (`the transaction … already ended`).
- Pasado el `idleTimeout` o el `maxLifetime` el gateway la deshizo: la siguiente sentencia o el commit fallan.
- Un `commit` que falla deshace; `tx.ended()` es true después.

## Cuál {#which}

- **Un script** cuando el trabajo se conoce antes de empezar (insertar un pedido con sus líneas, mover stock): una
  ida y vuelta, nada abierto entre llamadas.
- **Una transacción interactiva** cuando Java decide entre las escrituras, o lee lo que acaba de escribir; y para lo
  que necesita un bloqueo de filas mantenido entre sentencias (el [proveedor JPA](Jpa.md#transactions) la usa para eso).

## Labs {#labs}

[05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) ejecuta un script
que escribe y otro que falla y no deja nada escrito ([Labs](Labs.md)).
