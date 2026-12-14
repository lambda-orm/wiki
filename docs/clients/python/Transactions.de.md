# Transaktionen {#transactions}

Es gibt zwei Wege, mehrere Dinge zu schreiben, alles oder nichts:

| | Ein Skript | Eine interaktive Transaktion |
| --- | --- | --- |
| Aufruf | `execute_script(script, data)` | `with gw.begin() as tx:`, `gw.transaction(work)` |
| Wo die Logik läuft | im Gateway: ein Skript von λORM | in Ihrem Programm: Python, zwischen den Aufrufen |
| Roundtrips | einer | einer pro Anweisung, plus Begin und Commit |
| Konfiguration des Gateways | `scripts.enabled` | `transactions.enabled` und die Aktion `transaction` für die Rolle (Gateway ≥ 9.6) |
| Transporte | alle | REST, WebSocket und MCP |

Ein Skript ist das Einfachste und Schnellste, wenn die Logik hineinpasst ([Skripte](Queries.md#scripts)). Eine
interaktive Transaktion lässt das Programm zwischen den Anweisungen entscheiden: lesen, rechnen, einen anderen Dienst
aufrufen, schreiben.

## begin {#begin}

```python
gw.begin(options: TransactionOptions = None, *, stage="", view="") -> Transaction
```

`begin` gibt eine `Transaction`. Als Context Manager **committet sie, wenn ihr Block endet**, und rollt zurück, wenn
der Block eine Ausnahme wirft (die weitergeht). Was in der Transaktion läuft, sieht, was sie vor dem Commit
geschrieben hat.

```python
with gw.begin() as tx:
    category = tx.execute("Categories.insert()", {"name": "Drinks"})
    tx.execute("Products.insert()", {"name": "Mate", "categoryId": category["id"], "price": 10})
    products = tx.execute("Products.filter(p => p.categoryId == id)", {"id": category["id"]})
    if len(products) != 1:
        raise RuntimeError("the product is not there")   # rolls back both
```

`stage=` und `view=` (oder eine `TransactionOptions(stage=, view=)`) sagen, wo sie läuft; leer: die der Verbindung.
Jede Anweisung der Transaktion läuft darauf.

```python
with gw.begin(stage="test", view="shop.backend") as tx:
    ...
```

Ohne `with` beenden Sie sie selbst:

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
| `id` | ihre ID im Gateway |
| `stage`, `view` | die ihres Begins |
| `expires_at` | wann das Gateway sie zurückrollt, wenn sie untätig bleibt |
| `ended` | sie wurde committet oder zurückgerollt |
| `execute(query, data, options, factory=)` | führt eine Abfrage in der Transaktion aus |
| `execute_script(script, data, options, factory=)` | führt ein Skript in der Transaktion aus (braucht auch `scripts.enabled`) |
| `commit()` | macht dauerhaft, was sie geschrieben hat, und beendet sie |
| `rollback()` | macht rückgängig, was sie geschrieben hat, und beendet sie (nichts, wenn sie schon beendet ist) |

Eine Anweisung in einer schon beendeten Transaktion wirft den Code `INVALID`, ohne zum Gateway zu gehen. Eine
Transaktion hält eine Verbindung der Datenbank im Gateway: Beenden Sie sie bald, und warten Sie darin nicht auf eine
Person.

## transaction {#transaction}

```python
gw.transaction(work: Callable[[Transaction], T], options: TransactionOptions = None) -> T
```

Dasselbe mit einer Funktion: committet, wenn `work` zurückkehrt (ihr Wert wird zurückgegeben), zurückgerollt, wenn sie
eine Ausnahme wirft.

```python
def move_stock(tx):
    tx.execute("Products.updateAll(p => ({ unitsInStock: p.unitsInStock - qty })).filter(p => p.id == id)", {"id": 1, "qty": 5})
    tx.execute("Products.updateAll(p => ({ unitsInStock: p.unitsInStock + qty })).filter(p => p.id == id)", {"id": 2, "qty": 5})
    return tx.execute("Products.filter(p => p.id == 1 || p.id == 2)")

products = gw.transaction(move_stock)
```

## Wie es auf jedem Transport läuft {#transports}

| Transport | Beginn | Jede Anweisung | Ende |
| --- | --- | --- | --- |
| REST | `POST /transactions` | der Header `X-Data-Gateway-Transaction` (`TRANSACTION_HEADER`) | `POST /transactions/{id}/commit`, `/rollback` |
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
| Transaktionen nicht aktiviert, oder der Rolle fehlt die Aktion `transaction` | `FORBIDDEN` (403) |
| Eine Anweisung mit anderem Stage oder anderer View als beim Begin; eine Anweisung nach dem Ende | `INVALID` (400) |
| Eine weitere Anweisung, während eine in derselben Transaktion läuft | `CONFLICT` (409) |
| Eine Transaktion anderer Anmeldedaten, eine durch `idleTimeout` oder `maxLifetime` zurückgerollte | `NOT_FOUND` (404) |
| Mehr als `maxPerCredential` oder `maxTotal` offen | `RATE_LIMITED` (429) |

Die Anweisungen einer Transaktion laufen nacheinander: Führen Sie sie nicht aus mehreren Threads auf demselben `tx`
aus. Es gibt keinen Zwei-Phasen-Commit: Bei mehreren Datenbanken wird Source für Source committet
([Transaktion](../../usage/Transaction.md#behavior)).

## Stattdessen ein Skript {#script}

Dieselbe Arbeit als ein Skript, in einem Roundtrip, braucht keine Transaktion des Gateways:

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

Ein Skript, das wirft (`throw { status: 422, message: "…" }`), rollt alles zurück, was es geschrieben hat, und der
Client bekommt einen `GatewayError` mit diesem Status. Das [Transaktions-Lab](Labs.md#transaction) zeigt beide
Ausgänge.
