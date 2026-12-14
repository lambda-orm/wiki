# Transações {#transactions}

Duas formas de escrever várias coisas, tudo ou nada ([Transação](../../usage/Transaction.md)):

| | Um script | Uma transação interativa |
| --- | --- | --- |
| Como | `gw.executeScript(script, data, options)` | `try (Transaction tx = gw.begin(options)) { …; tx.commit(); }` |
| Idas e voltas | uma: todo o trabalho vai ao gateway | uma por instrução, mais `begin` e `commit` |
| Lógica entre as escritas | no script, na linguagem do λORM | em Java: ler, decidir, escrever |
| O gateway precisa | `scripts.enabled`, a ação `script` | gateway ≥ 9.6, `transactions.enabled`, a ação `transaction` |
| Transportes | REST, WebSocket, MCP | REST, WebSocket, MCP |

## Scripts {#scripts}

Um script do λORM roda no gateway numa transação: se falhar, nada dele fica. Responde o valor da sua última instrução
([Scripts](Queries.md#scripts), [Script](../../usage/Script.md)).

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

## Transações interativas {#interactive}

`gw.begin(options)` abre uma transação no gateway e dá uma `Transaction`: o que roda nela vê o que ela escreveu, e
tudo é confirmado ou desfeito junto.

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
| `gw.begin(options)` | começa uma; `options` dá seu stage e sua view (`new QueryOptions().stage("prod").view("shop.seller")`), null os da conexão |
| `tx.execute(query, data)` | executa uma consulta nela: `JsonNode` |
| `tx.executeScript(script, data)` | executa um script nela (o gateway precisa de `scripts.enabled` e da ação `script`) |
| `tx.commit()` | confirma o que foi feito; termina (também quando o commit falha: então é desfeita) |
| `tx.rollback()` | desfaz o que foi feito; termina |
| `tx.close()` | desfaz quando não terminou: try-with-resources desfaz o trabalho de uma exceção |
| `tx.id()`, `tx.stage()`, `tx.view()`, `tx.ended()` | seu id, seu stage e sua view como o gateway os escolheu, se terminou |

A forma usual, com uma decisão em Java entre as escritas:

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

### Como trafega {#wire}

- **REST**: `POST /transactions` a abre; cada requisição leva seu id no cabeçalho `X-Data-Gateway-Transaction`;
  `POST /transactions/{id}/commit` e `…/rollback` a terminam. Um gateway de várias réplicas precisa de afinidade por
  esse cabeçalho: cada requisição de uma transação tem que chegar à réplica que a mantém.
- **WebSocket**: uma conexão a mantém.
- **MCP** (gateway ≥ 9.6): as ferramentas `transaction_begin`, `transaction_commit`, `transaction_rollback`, e seu id
  em `orm_execute`.

Uma instrução de cada vez: uma transação não é para várias threads ao mesmo tempo.

### O gateway {#config}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a statement for this long, the gateway rolls it back
  maxLifetime: 5m         # older than this, the gateway rolls it back
  maxPerCredential: 5     # open at once by one credential
  maxTotal: 100           # open at once in the gateway
```

O papel precisa da ação `transaction` (`owner` a tem). Uma transação é uma conexão do banco de dados mantida aberta:
mantenha-a curta. Uma aplicação que abre uma por thread (um servidor web, o [provedor JPA](Jpa.md) em `auto` ou
`interactive`) precisa de um `maxPerCredential` de pelo menos suas threads.

### Erros {#errors}

- Sem `transactions.enabled`, com um gateway anterior ao 9.6 ou um papel sem a ação: `begin` falha (`FORBIDDEN`, ou o
  status que o gateway responder).
- Uma instrução que falha é uma `GatewayException` com o código do `execute`; desfaça a transação (ou deixe o
  `close()` fazer isso).
- Uma instrução ou um commit numa transação que já terminou é `INVALID` (`the transaction … already ended`).
- Depois do `idleTimeout` ou do `maxLifetime` o gateway a desfez: a próxima instrução ou o commit falham.
- Um `commit` que falha desfaz; `tx.ended()` é true depois.

## Qual {#which}

- **Um script** quando o trabalho é conhecido antes de começar (inserir um pedido com suas linhas, mover estoque): uma
  ida e volta, nada aberto entre chamadas.
- **Uma transação interativa** quando o Java decide entre as escritas, ou lê o que acabou de escrever; e para o que
  precisa de um bloqueio de linhas mantido entre instruções (o [provedor JPA](Jpa.md#transactions) a usa para isso).

## Labs {#labs}

[05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) executa um script
que escreve e outro que falha e não deixa nada escrito ([Labs](Labs.md)).
