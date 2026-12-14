# Cliente Python {#python}

[`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) (0.3.0, pacote
`lambdaorm_gateway`) é o cliente Python do Data Gateway: a mesma API dos outros clientes, sobre todos os transportes.
É síncrono (scripts, notebooks, serviços com threads) e precisa do Python 3.10 ou posterior; sua única dependência é o
[websockets](https://websockets.readthedocs.io), para os transportes sobre WebSocket.

```sh
pip install lambdaorm-data-gateway-client
```

## Passo a passo {#step-by-step}

Estes passos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
e os dados importados). Suas chaves são `reader-demo-key` (lê) e `backend-demo-key` (também escreve).

**1. O projeto.**

```sh
mkdir shop && cd shop
python3 -m venv .venv && .venv/bin/pip install lambdaorm-data-gateway-client
```

**2. Onde está o gateway**, no ambiente:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, tratar os erros.** `main.py`:

```python
from lambdaorm_gateway import ErrorCode, GatewayError, connect

# connect() takes DATA_GATEWAY_URL and DATA_GATEWAY_API_KEY
with connect() as gw:
    products = gw.execute(
        "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
        {"minPrice": 50},
    )
    for p in products:
        print(p["name"], p["price"])
    try:
        gw.execute("Categories.insert()", {"name": "Beverages"})
    except GatewayError as error:
        print("it already exists" if error.code is ErrorCode.UNIQUE else f"{error.code.value}: {error.message}")
```

**4. Executar.**

```sh
.venv/bin/python main.py
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Com `DATA_GATEWAY_API_KEY=backend-demo-key` a escrita chega ao banco de dados, que recusa a categoria repetida: `it
already exists`. Com `DATA_GATEWAY_URL=ws://localhost:8083/` ou `mcp+http://localhost:8081/` o mesmo código vai por
WebSocket ou MCP.

## Conectar {#connect}

`connect(url, …)` dá um `Client`: um context manager que fecha a conexão, que pode ser usado por várias threads. Os
resultados são o que o gateway responde como JSON (`dict`, `list`, números, textos); `data` é qualquer coisa que o JSON
aceite, e também dataclasses, enums, datas, decimais e UUIDs.

| `connect(…)` | Ambiente | |
| --- | --- | --- |
| primeiro argumento | `DATA_GATEWAY_URL` | a string de conexão, quando `connect` não recebe nenhuma |
| `api_key=` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `token=`, `token_fn=` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer`; `token_fn` é consultada a cada requisição |
| `basic=(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | um usuário do gateway e sua senha, como `Authorization: Basic` |
| `headers=`, `timeout=`, `stage=` | | outros cabeçalhos, os segundos de cada operação (30), o stage de cada consulta |
| `traceparent=` | | uma função que dá o contexto W3C do trace de cada requisição |
| `truncated_rows=True` | | MCP: uma lista cortada em `mcp.maxRows` dá suas linhas em vez do erro `TRUNCATED` |

## Consultas {#queries}

`options` é uma `QueryOptions` (`stage`, `view`, `context`, `include_null`, `include_empty`, `batch_size`…) ou um
`dict` com os nomes do gateway. `factory=` faz um valor de cada linha: `factory=Total.from_json`, ou
`lambda row: Total(**row)`.

| | |
| --- | --- |
| `execute(query, data, options, factory=)` | executa uma consulta: suas linhas, ou o que uma escrita responde |
| `execute_script(script, data, options, factory=)` | um script de λORM em uma transação (`scripts.enabled`) |
| `queries()`, `query(name, data, options, factory=)` | as consultas nomeadas, e uma pelo seu nome |
| `call_procedure(name, parameters, options)` | um procedimento ou função de um banco de dados que o schema declara |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | o que uma consulta executaria, leria, retornaria, precisaria e verificaria |
| `schema.entities()`, `schema.entity(name)`, `schema.search(text)`, `schema.describe([…])`, … | o schema como o gateway o carregou |
| `stage.exists(s)`, `stage.export(s)`, `stage.import_(s, data)` | os dados de um stage |
| `general.version()`, `.health()`, `.ping()`, `.schemas()`, `schema.typings()`, `whoami()` | [o gateway](../index.md#gateway-files) |

## Repositórios {#repositories}

O [`dgw build -l python`](../cli/index.md#build) escreve `model.py` (uma dataclass por entidade, com `from_json` e `to_json`, e
o metamodelo de cada entidade para as consultas tipadas), um repositório por entidade e `__init__.py`. Um repositório é
um `Repository(client, "Countries", stage=, view=, factory=)`: `insert`, `bulk_insert`, `update`, `merge`, `upsert`,
`delete`, `bulk_delete`, `bulk_merge`, `list`, e `query()`, uma consulta pelas suas cláusulas (`filter`, `include`,
`having`, `map`, `sort`, `page`) que roda com `execute`, `list`, `first`, `delete_all`, `update_all`. Uma entidade dada
a uma escrita pode ser um dict ou uma dataclass.

```sh
dgw build -l python --out domain    # model.py, the repositories, __init__.py
```

```python
from domain import Country, CountryRepository, State

countries = CountryRepository(client)
countries.insert(country, "p => p.states")
argentina = countries.query().filter("p => p.iso3 == iso3").include("p => p.states").first({"iso3": "ARG"})
page = countries.query().sort("p => p.name").page(1, 20).list()
```

## Consultas tipadas {#typed}

`lambdaorm_gateway.typed` escreve as consultas de λORM com Python, como o SQLAlchemy: o metamodelo de cada entidade
(`Products`, `Countries`, em `model.py`), os operadores do Python (`== != > >= < <=`, `& | ~`, `+ - * /`) e as funções
de λORM em `func`. Os valores vão para os dados como variáveis (`_v1`, `_v2`…), nunca para o texto; `var("name")` é
uma variável dos seus dados. `and`, `or` e `not` não se aplicam a uma expressão (o Python não deixa sobrecarregá-los):
use `&`, `|` e `~`, entre parênteses.

```python
from lambdaorm_gateway.typed import func, query, select, var
from domain import ProductRepository, Products

products = ProductRepository(client)
q = (query(Products)
     .filter((Products.price > var("min")) & Products.category.name.starts_with("C"))
     .include(Products.category)
     .sort(Products.price.desc())
     .page(1, 3))
for product in products.fetch(q, {"min": 20}):     # Product, the dataclass of model.py
    print(product.name, product.category.name)

totals = products.run(query(Products)
                      .map(select(category=Products.category.name, products=func.count(Products.id)))
                      .having(func.count(Products.id) > 10))   # dicts: a map answers its own shape
```

`run(query, data)` responde o resultado como chega, `fetch` suas linhas feitas pela factory do repositório, e `count`
as linhas de uma escrita.

## Transações {#transactions}

`execute_script` executa um script de λORM em uma transação. Uma transação interativa (gateway ≥ 9.6,
`transactions.enabled` e a ação `transaction`) é `begin()`, um context manager que confirma quando seu bloco termina e
desfaz quando ele lança uma exceção; `transaction(work)` executa uma função em uma. Por REST, WebSocket e MCP.

```python
with gw.begin() as tx:
    category = tx.execute("Categories.insert()", {"name": "Drinks"})
    tx.execute("Products.insert()", {"name": "Mate", "categoryId": category["id"], "price": 10})
```

## Streams {#stream}

`stream(query, data, options)` dá um `Stream` (REST e WebSocket): percorra-o para ter seus lotes, `batch_size` linhas
cada, ou `rows()` para suas linhas; sair do seu `with` antes do fim para a leitura no gateway
([streaming](../index.md#stream)).

```python
with gw.stream("Orders.include(p => p.details)", options=QueryOptions(batch_size=500)) as stream:
    for batch in stream:
        process(batch)
```

## Cliente de administração {#admin}

`lambdaorm_gateway.admin.AdminClient` é o cliente da porta `management`: sessões, workspaces, o `lambdaORM.yaml`, os
comandos de λORM como jobs (`command`, da sua prévia ao seu resultado), `build`, `structure`. Por REST por padrão, ou
pelo MCP de management com `transport="mcp"` ([o cliente de administração](../index.md#admin)); `tools()` e
`call_tool(name, arguments)` nos dois. As ferramentas que escrevem precisam de `mcp.adminWrites: true` no gateway: sem
ele, `FORBIDDEN`. Uma rota que o gateway ainda não tem (501) é `UNSUPPORTED`.

```python
from lambdaorm_gateway.admin import AdminClient, ClientInfo, Credential

admin = AdminClient("http://localhost:9292", transport="mcp")
admin.login(Credential.api_key(os.environ["LAB_API_KEY"]), ClientInfo(app="my-tool"))   # always REST
schema = admin.read_schema("lab")                                                         # admin_schema_get
job = admin.command("lab", "push", {"stage": "default"})
admin.logout()
```

## Erros {#errors}

Toda operação que falha lança `GatewayError`, com um `code` (`ErrorCode`) que é o mesmo em todos os transportes
([os códigos](../index.md#errors)); `name`, `status`, `db_code`, `category`, `entity`, `action`, `message`,
`suggestions`, `transport` e `operation` dizem mais. Uma credencial na URL é um `ValueError`.

## Labs {#labs}

Os [labs de Python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic) | `dgw build`, inserir e consultar no modelo |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries) | include, sort, page, map, agregados, variáveis |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository) | os repositórios que o `dgw build` escreve |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/04-repository-query) | as consultas de um repositório pelas suas cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/05-transaction) | várias escritas em um script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query) | o metamodelo, os operadores do Python, as funções de λORM |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch) | os bancos de dados frente ao schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull) | o schema a partir dos bancos de dados |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect) | o schema a partir de um arquivo de dados |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate) | o schema, as tabelas e os dados a partir de um arquivo de dados |
