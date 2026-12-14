# Transacciones {#transactions}

Hay dos formas de escribir varias cosas, todo o nada:

| | Un script | Una transacción interactiva |
| --- | --- | --- |
| Llamada | `execute_script(script, data)` | `with gw.begin() as tx:`, `gw.transaction(work)` |
| Dónde corre la lógica | en el gateway: un script de λORM | en tu programa: Python, entre las llamadas |
| Idas y vueltas | una | una por sentencia, más begin y commit |
| Configuración del gateway | `scripts.enabled` | `transactions.enabled` y la acción `transaction` para el rol (gateway ≥ 9.6) |
| Transportes | todos | REST, WebSocket y MCP |

Un script es lo más simple y lo más rápido cuando la lógica cabe en él ([Scripts](Queries.md#scripts)). Una
transacción interactiva deja que el programa decida entre las sentencias: leer, calcular, llamar a otro servicio,
escribir.

## begin {#begin}

```python
gw.begin(options: TransactionOptions = None, *, stage="", view="") -> Transaction
```

`begin` da una `Transaction`. Como context manager **confirma cuando termina su bloque** y la deshace cuando el bloque
lanza (y la excepción sigue). Lo que corre en la transacción ve lo que ella escribió antes del commit.

```python
with gw.begin() as tx:
    category = tx.execute("Categories.insert()", {"name": "Drinks"})
    tx.execute("Products.insert()", {"name": "Mate", "categoryId": category["id"], "price": 10})
    products = tx.execute("Products.filter(p => p.categoryId == id)", {"id": category["id"]})
    if len(products) != 1:
        raise RuntimeError("the product is not there")   # rolls back both
```

`stage=` y `view=` (o un `TransactionOptions(stage=, view=)`) dicen dónde corre; vacíos, los de la conexión. Toda
sentencia de la transacción corre en ellos.

```python
with gw.begin(stage="test", view="shop.backend") as tx:
    ...
```

Sin `with`, termínala tú:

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
| `id` | su id en el gateway |
| `stage`, `view` | los de su begin |
| `expires_at` | cuándo el gateway la deshace si queda inactiva |
| `ended` | fue confirmada o deshecha |
| `execute(query, data, options, factory=)` | ejecuta una consulta en la transacción |
| `execute_script(script, data, options, factory=)` | ejecuta un script en la transacción (necesita también `scripts.enabled`) |
| `commit()` | hace durable lo que escribió, y la termina |
| `rollback()` | deshace lo que escribió, y la termina (nada si ya terminó) |

Una sentencia en una transacción que ya terminó lanza el código `INVALID` sin ir al gateway. Una transacción retiene
una conexión de la base de datos en el gateway: termínala pronto, y no esperes a una persona dentro de ella.

## transaction {#transaction}

```python
gw.transaction(work: Callable[[Transaction], T], options: TransactionOptions = None) -> T
```

Lo mismo con una función: confirmada cuando `work` retorna (se devuelve su valor), deshecha cuando lanza.

```python
def move_stock(tx):
    tx.execute("Products.updateAll(p => ({ unitsInStock: p.unitsInStock - qty })).filter(p => p.id == id)", {"id": 1, "qty": 5})
    tx.execute("Products.updateAll(p => ({ unitsInStock: p.unitsInStock + qty })).filter(p => p.id == id)", {"id": 2, "qty": 5})
    return tx.execute("Products.filter(p => p.id == 1 || p.id == 2)")

products = gw.transaction(move_stock)
```

## Cómo va en cada transporte {#transports}

| Transporte | Comienzo | Cada sentencia | Fin |
| --- | --- | --- | --- |
| REST | `POST /transactions` | el header `X-Data-Gateway-Transaction` (`TRANSACTION_HEADER`) | `POST /transactions/{id}/commit`, `/rollback` |
| WebSocket | su método | la transacción del mensaje | sus métodos |
| MCP | la herramienta `transaction_begin` | el argumento `transaction` de `orm_execute`, `orm_execute_script` | `transaction_commit`, `transaction_rollback` |

El cliente lo hace por ti; importa solo para leer el log del gateway, o detrás de un proxy: sobre HTTP cada petición
lleva el id, así que un gateway con varias réplicas necesita afinidad por él.

## La configuración y sus errores {#config}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a request, it is rolled back
  maxLifetime: 5m         # its whole life: then it is rolled back
  maxPerCredential: 5     # open at once by a credential
  maxTotal: 100           # open at once in the schema
```

| Qué pasa | `ErrorCode` |
| --- | --- |
| Transacciones no habilitadas, o el rol no tiene la acción `transaction` | `FORBIDDEN` (403) |
| Una sentencia con otro stage o view que los del begin; una sentencia después de terminada | `INVALID` (400) |
| Otra sentencia mientras una corre en la misma transacción | `CONFLICT` (409) |
| Una transacción de otra credencial, una deshecha por `idleTimeout` o `maxLifetime` | `NOT_FOUND` (404) |
| Más de `maxPerCredential` o `maxTotal` abiertas | `RATE_LIMITED` (429) |

Las sentencias de una transacción corren de a una: no las ejecutes desde varios hilos sobre el mismo `tx`. No hay
commit en dos fases: con varias bases de datos el commit se hace source por source
([Transacción](../../usage/Transaction.md#behavior)).

## Un script en su lugar {#script}

El mismo trabajo como un script, en una sola ida y vuelta, no necesita transacción del gateway:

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

Un script que lanza (`throw { status: 422, message: "…" }`) deshace todo lo que escribió, y el cliente recibe un
`GatewayError` con ese status. El [lab de transacción](Labs.md#transaction) muestra los dos resultados.
