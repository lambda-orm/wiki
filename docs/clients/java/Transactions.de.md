# Transaktionen {#transactions}

Zwei Wege, mehrere Dinge zu schreiben, alles oder nichts ([Transaktion](../../usage/Transaction.md)):

| | Ein Skript | Eine interaktive Transaktion |
| --- | --- | --- |
| Wie | `gw.executeScript(script, data, options)` | `try (Transaction tx = gw.begin(options)) { …; tx.commit(); }` |
| Roundtrips | einer: die ganze Arbeit geht zum Gateway | einer pro Anweisung, plus `begin` und `commit` |
| Logik zwischen den Schreibvorgängen | im Skript, in der Sprache von λORM | in Java: lesen, entscheiden, schreiben |
| Das Gateway braucht | `scripts.enabled`, die Aktion `script` | Gateway ≥ 9.6, `transactions.enabled`, die Aktion `transaction` |
| Transporte | REST, WebSocket, MCP | REST, WebSocket, MCP |

## Skripte {#scripts}

Ein Skript von λORM läuft im Gateway in einer Transaktion: scheitert es, bleibt nichts davon. Es antwortet den Wert
seiner letzten Anweisung ([Skripte](Queries.md#scripts), [Skript](../../usage/Script.md)).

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

## Interaktive Transaktionen {#interactive}

`gw.begin(options)` öffnet eine Transaktion im Gateway und gibt eine `Transaction`: was darin läuft, sieht, was sie
geschrieben hat, und alles wird gemeinsam bestätigt oder rückgängig gemacht.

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
| `gw.begin(options)` | beginnt eine; `options` gibt Stage und View (`new QueryOptions().stage("prod").view("shop.seller")`), null die der Verbindung |
| `tx.execute(query, data)` | führt eine Abfrage darin aus: `JsonNode` |
| `tx.executeScript(script, data)` | führt ein Skript darin aus (das Gateway braucht `scripts.enabled` und die Aktion `script`) |
| `tx.commit()` | bestätigt, was getan wurde; sie endet (auch wenn der Commit scheitert: dann wird zurückgerollt) |
| `tx.rollback()` | macht rückgängig, was getan wurde; sie endet |
| `tx.close()` | rollt zurück, wenn sie nicht beendet wurde: try-with-resources macht die Arbeit einer Exception rückgängig |
| `tx.id()`, `tx.stage()`, `tx.view()`, `tx.ended()` | ihre ID, Stage und View, wie das Gateway sie gewählt hat, ob sie beendet ist |

Die übliche Form, mit einer Entscheidung in Java zwischen den Schreibvorgängen:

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

### Wie sie übertragen wird {#wire}

- **REST**: `POST /transactions` öffnet sie; jede Anfrage trägt ihre ID im Header `X-Data-Gateway-Transaction`;
  `POST /transactions/{id}/commit` und `…/rollback` beenden sie. Ein Gateway mit mehreren Replikas braucht Affinität
  nach diesem Header: jede Anfrage einer Transaktion muss die Replika erreichen, die sie hält.
- **WebSocket**: eine Verbindung hält sie.
- **MCP** (Gateway ≥ 9.6): die Tools `transaction_begin`, `transaction_commit`, `transaction_rollback`, und ihre ID in
  `orm_execute`.

Eine Anweisung nach der anderen: eine Transaktion ist nicht für mehrere Threads gleichzeitig.

### Das Gateway {#config}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a statement for this long, the gateway rolls it back
  maxLifetime: 5m         # older than this, the gateway rolls it back
  maxPerCredential: 5     # open at once by one credential
  maxTotal: 100           # open at once in the gateway
```

Die Rolle braucht die Aktion `transaction` (`owner` hat sie). Eine Transaktion ist eine offen gehaltene Verbindung zur
Datenbank: halten Sie sie kurz. Eine Anwendung, die eine pro Thread öffnet (ein Webserver, der
[JPA-Provider](Jpa.md) in `auto` oder `interactive`), braucht ein `maxPerCredential` von mindestens ihren Threads.

### Fehler {#errors}

- Ohne `transactions.enabled`, mit einem Gateway älter als 9.6 oder einer Rolle ohne die Aktion: `begin` scheitert
  (`FORBIDDEN`, oder der Status, den das Gateway antwortet).
- Eine scheiternde Anweisung ist eine `GatewayException` mit dem Code von `execute`; rollen Sie die Transaktion
  zurück (oder überlassen Sie es `close()`).
- Eine Anweisung oder ein Commit auf einer bereits beendeten Transaktion ist `INVALID` (`the transaction … already ended`).
- Nach dem `idleTimeout` oder der `maxLifetime` hat das Gateway sie zurückgerollt: die nächste Anweisung oder der
  Commit scheitert.
- Ein gescheiterter `commit` rollt zurück; `tx.ended()` ist danach true.

## Welche {#which}

- **Ein Skript**, wenn die Arbeit vor ihrem Beginn bekannt ist (eine Bestellung mit ihren Positionen einfügen, Bestand
  verschieben): ein Roundtrip, nichts bleibt zwischen Aufrufen offen.
- **Eine interaktive Transaktion**, wenn Java zwischen den Schreibvorgängen entscheidet oder liest, was es gerade
  geschrieben hat; und für eine Zeilensperre, die über mehrere Anweisungen gehalten wird (der
  [JPA-Provider](Jpa.md#transactions) nutzt sie dafür).

## Labs {#labs}

[05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) führt ein Skript
aus, das schreibt, und ein weiteres, das scheitert und nichts geschrieben zurücklässt ([Labs](Labs.md)).
