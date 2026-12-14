# Python client {#python}

[`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) (0.3.0, package
`lambdaorm_gateway`) is the Python client of the Data Gateway: the same API as the other clients, over every
transport. It is synchronous (scripts, notebooks, services with threads) and needs Python 3.10 or later; its one
dependency is [websockets](https://websockets.readthedocs.io), for the transports over WebSocket.

```sh
pip install lambdaorm-data-gateway-client
```

## Step by step {#step-by-step}

These steps use the gateway of [Getting started](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
and the data imported). Its keys are `reader-demo-key` (reads) and `backend-demo-key` (writes too).

**1. The project.**

```sh
mkdir shop && cd shop
python3 -m venv .venv && .venv/bin/pip install lambdaorm-data-gateway-client
```

**2. Where the gateway is**, in the environment:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Connect, query, handle the errors.** `main.py`:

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

**4. Run it.**

```sh
.venv/bin/python main.py
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

With `DATA_GATEWAY_API_KEY=backend-demo-key` the write reaches the database, which refuses the repeated category: `it
already exists`. With `DATA_GATEWAY_URL=ws://localhost:8083/` or `mcp+http://localhost:8081/` the same code goes by
WebSocket or MCP.

## Connect {#connect}

`connect(url, …)` gives a `Client`: a context manager that closes the connection, safe to use from several threads.
Results are what the gateway answers as JSON (`dict`, `list`, numbers, strings); `data` is anything JSON takes, and
dataclasses, enums, dates, decimals and UUIDs too.

| `connect(…)` | Environment | |
| --- | --- | --- |
| first argument | `DATA_GATEWAY_URL` | the connection string, when `connect` gets none |
| `api_key=` | `DATA_GATEWAY_API_KEY` | sent as `X-Api-Key` |
| `token=`, `token_fn=` | `DATA_GATEWAY_TOKEN` | sent as `Authorization: Bearer`; `token_fn` is asked on every request |
| `basic=(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | a user of the gateway and its password, as `Authorization: Basic` |
| `headers=`, `timeout=`, `stage=` | | other headers, the seconds of each operation (30), the stage of every query |
| `traceparent=` | | a function that gives the W3C context of the trace of each request |
| `truncated_rows=True` | | MCP: a list cut at `mcp.maxRows` gives its rows instead of the error `TRUNCATED` |

## Queries {#queries}

`options` is a `QueryOptions` (`stage`, `view`, `context`, `include_null`, `include_empty`, `batch_size`…) or a `dict`
with the names of the gateway. `factory=` makes a value of each row: `factory=Total.from_json`, or
`lambda row: Total(**row)`.

| | |
| --- | --- |
| `execute(query, data, options, factory=)` | runs a query: its rows, or what a write answers |
| `execute_script(script, data, options, factory=)` | a script of λORM in one transaction (`scripts.enabled`) |
| `queries()`, `query(name, data, options, factory=)` | the named queries, and one by its name |
| `call_procedure(name, parameters, options)` | a procedure or function of a database the schema declares |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | what a query would run, read, return, need and check |
| `schema.entities()`, `schema.entity(name)`, `schema.search(text)`, `schema.describe([…])`, … | the schema as the gateway loaded it |
| `stage.exists(s)`, `stage.export(s)`, `stage.import_(s, data)` | the data of a stage |
| `general.version()`, `.health()`, `.ping()`, `.schemas()`, `schema.typings()`, `whoami()` | [the gateway](../index.md#gateway-files) |

## Repositories {#repositories}

[`dgw build -l python`](../cli/index.md#build) writes `model.py` (a dataclass per entity, with `from_json` and `to_json`, and
the metamodel of each entity for the typed queries), a repository per entity and `__init__.py`. A repository is a
`Repository(client, "Countries", stage=, view=, factory=)`: `insert`, `bulk_insert`, `update`, `merge`, `upsert`,
`delete`, `bulk_delete`, `bulk_merge`, `list`, and `query()`, a query by its clauses (`filter`, `include`, `having`,
`map`, `sort`, `page`) that runs with `execute`, `list`, `first`, `delete_all`, `update_all`. An entity given to a write
may be a dict or a dataclass.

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

## Typed queries {#typed}

`lambdaorm_gateway.typed` writes the queries of λORM with Python, like SQLAlchemy: the metamodel of each entity
(`Products`, `Countries`, in `model.py`), the operators of Python (`== != > >= < <=`, `& | ~`, `+ - * /`) and the
functions of λORM in `func`. The values go to the data as variables (`_v1`, `_v2`…), never into the text; `var("name")`
is a variable of your data. `and`, `or` and `not` don't apply to an expression (Python can't overload them): use `&`,
`|` and `~`, between parentheses.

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

`run(query, data)` answers the result as it comes, `fetch` its rows made by the factory of the repository, and `count`
the rows of a write.

## Transactions {#transactions}

`execute_script` runs a script of λORM in one transaction. An interactive transaction (gateway ≥ 9.6,
`transactions.enabled` and the action `transaction`) is `begin()`, a context manager that commits when its block ends
and rolls back when it raises; `transaction(work)` runs a function in one. Over REST, WebSocket and MCP.

```python
with gw.begin() as tx:
    category = tx.execute("Categories.insert()", {"name": "Drinks"})
    tx.execute("Products.insert()", {"name": "Mate", "categoryId": category["id"], "price": 10})
```

## Streams {#stream}

`stream(query, data, options)` gives a `Stream` (REST and WebSocket): iterate it for its batches, `batch_size` rows
each, or `rows()` for its rows; leaving its `with` before the end stops the read in the gateway
([streaming](../index.md#stream)).

```python
with gw.stream("Orders.include(p => p.details)", options=QueryOptions(batch_size=500)) as stream:
    for batch in stream:
        process(batch)
```

## Admin client {#admin}

`lambdaorm_gateway.admin.AdminClient` is the client of the `management` port: sessions, workspaces, the
`lambdaORM.yaml`, the commands of λORM as jobs (`command`, from its preview to its result), `build`, `structure`. Over
REST by default, or over the MCP of management with `transport="mcp"` ([the admin client](../index.md#admin)); `tools()`
and `call_tool(name, arguments)` on both. The tools that write need `mcp.adminWrites: true` in the gateway: without
it, `FORBIDDEN`. A route the gateway doesn't have yet (501) is `UNSUPPORTED`.

```python
from lambdaorm_gateway.admin import AdminClient, ClientInfo, Credential

admin = AdminClient("http://localhost:9292", transport="mcp")
admin.login(Credential.api_key(os.environ["LAB_API_KEY"]), ClientInfo(app="my-tool"))   # always REST
schema = admin.read_schema("lab")                                                         # admin_schema_get
job = admin.command("lab", "push", {"stage": "default"})
admin.logout()
```

## Errors {#errors}

Every operation that fails raises `GatewayError`, with a `code` (`ErrorCode`) that is the same on every transport
([the codes](../index.md#errors)); `name`, `status`, `db_code`, `category`, `entity`, `action`, `message`, `suggestions`,
`transport` and `operation` say more. A credential in the URL is a `ValueError`.

## Labs {#labs}

The [Python labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic) | `dgw build`, insert and query into the model |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries) | include, sort, page, map, aggregates, variables |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository) | the repositories `dgw build` writes |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/04-repository-query) | the queries of a repository by their clauses |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/05-transaction) | several writes in one script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query) | the metamodel, the operators of Python, the functions of λORM |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch) | the databases against the schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull) | the schema from the databases |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect) | the schema from a data file |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate) | the schema, the tables and the data from a data file |
