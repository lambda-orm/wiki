# Transações {#transactions}

Há duas formas de escrever várias coisas, tudo ou nada:

| | Um script | Uma transação interativa |
| --- | --- | --- |
| Chamada | `execute_script(script, data)` | `with gw.begin() as tx:`, `gw.transaction(work)` |
| Onde a lógica roda | no gateway: um script de λORM | no seu programa: Python, entre as chamadas |
| Idas e voltas | uma | uma por sentença, mais begin e commit |
| Configuração do gateway | `scripts.enabled` | `transactions.enabled` e a ação `transaction` para o papel (gateway ≥ 9.6) |
| Transportes | todos | REST, WebSocket e MCP |

Um script é o mais simples e o mais rápido quando a lógica cabe nele ([Scripts](Queries.md#scripts)). Uma transação
interativa deixa o programa decidir entre as sentenças: ler, calcular, chamar outro serviço, escrever.

## begin {#begin}

```python
gw.begin(options: TransactionOptions = None, *, stage="", view="") -> Transaction
```

`begin` dá uma `Transaction`. Como context manager ela **confirma quando seu bloco termina** e desfaz quando o bloco
lança (e a exceção segue). O que roda na transação vê o que ela escreveu antes do commit.

```python
with gw.begin() as tx:
    category = tx.execute("Categories.insert()", {"name": "Drinks"})
    tx.execute("Products.insert()", {"name": "Mate", "categoryId": category["id"], "price": 10})
    products = tx.execute("Products.filter(p => p.categoryId == id)", {"id": category["id"]})
    if len(products) != 1:
        raise RuntimeError("the product is not there")   # rolls back both
```

`stage=` e `view=` (ou um `TransactionOptions(stage=, view=)`) dizem onde roda; vazios, os da conexão. Toda sentença da
transação roda neles.

```python
with gw.begin(stage="test", view="shop.backend") as tx:
    ...
```

Sem `with`, termine-a você:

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
| `id` | seu id no gateway |
| `stage`, `view` | os do seu begin |
| `expires_at` | quando o gateway a desfaz se ficar ociosa |
| `ended` | foi confirmada ou desfeita |
| `execute(query, data, options, factory=)` | executa uma consulta na transação |
| `execute_script(script, data, options, factory=)` | executa um script na transação (precisa também de `scripts.enabled`) |
| `commit()` | torna durável o que escreveu, e a termina |
| `rollback()` | desfaz o que escreveu, e a termina (nada se já terminou) |

Uma sentença numa transação que já terminou lança o código `INVALID` sem ir ao gateway. Uma transação retém uma
conexão do banco de dados no gateway: termine-a logo, e não espere por uma pessoa dentro dela.

## transaction {#transaction}

```python
gw.transaction(work: Callable[[Transaction], T], options: TransactionOptions = None) -> T
```

O mesmo com uma função: confirmada quando `work` retorna (seu valor é devolvido), desfeita quando lança.

```python
def move_stock(tx):
    tx.execute("Products.updateAll(p => ({ unitsInStock: p.unitsInStock - qty })).filter(p => p.id == id)", {"id": 1, "qty": 5})
    tx.execute("Products.updateAll(p => ({ unitsInStock: p.unitsInStock + qty })).filter(p => p.id == id)", {"id": 2, "qty": 5})
    return tx.execute("Products.filter(p => p.id == 1 || p.id == 2)")

products = gw.transaction(move_stock)
```

## Como funciona em cada transporte {#transports}

| Transporte | Começo | Cada sentença | Fim |
| --- | --- | --- | --- |
| REST | `POST /transactions` | o cabeçalho `X-Data-Gateway-Transaction` (`TRANSACTION_HEADER`) | `POST /transactions/{id}/commit`, `/rollback` |
| WebSocket | seu método | a transação da mensagem | seus métodos |
| MCP | a ferramenta `transaction_begin` | o argumento `transaction` de `orm_execute`, `orm_execute_script` | `transaction_commit`, `transaction_rollback` |

O cliente faz isso por você; importa só para ler o log do gateway, ou atrás de um proxy: sobre HTTP cada requisição
leva o id, então um gateway com várias réplicas precisa de afinidade por ele.

## A configuração e seus erros {#config}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a request, it is rolled back
  maxLifetime: 5m         # its whole life: then it is rolled back
  maxPerCredential: 5     # open at once by a credential
  maxTotal: 100           # open at once in the schema
```

| O que acontece | `ErrorCode` |
| --- | --- |
| Transações não habilitadas, ou o papel não tem a ação `transaction` | `FORBIDDEN` (403) |
| Uma sentença com outro stage ou view que os do begin; uma sentença depois de terminada | `INVALID` (400) |
| Outra sentença enquanto uma roda na mesma transação | `CONFLICT` (409) |
| Uma transação de outra credencial, uma desfeita por `idleTimeout` ou `maxLifetime` | `NOT_FOUND` (404) |
| Mais de `maxPerCredential` ou `maxTotal` abertas | `RATE_LIMITED` (429) |

As sentenças de uma transação rodam uma de cada vez: não as rode a partir de várias threads sobre o mesmo `tx`. Não há
commit em duas fases: com vários bancos de dados o commit é feito source por source
([Transação](../../usage/Transaction.md#behavior)).

## Um script no lugar {#script}

O mesmo trabalho como um script, numa só ida e volta, não precisa de transação do gateway:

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

Um script que lança (`throw { status: 422, message: "…" }`) desfaz tudo o que escreveu, e o cliente recebe um
`GatewayError` com esse status. O [lab de transação](Labs.md#transaction) mostra os dois resultados.
