# Python client {#python}

[`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) is the Python client of the
Data Gateway: the same API as the other clients, over every transport. The scheme of the connection string chooses
the transport (REST, WebSocket or MCP), and the same query gives the same result, and the same error the same code,
whichever you use. It is synchronous: scripts, notebooks, services with threads.

| | |
| --- | --- |
| Package | [`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) on PyPI, 0.6.0 |
| Import | `lambdaorm_gateway` (the client, the repositories), `lambdaorm_gateway.typed` (the typed queries), `lambdaorm_gateway.admin` (the admin client) |
| Runtime | Python 3.10 or later |
| Dependencies | [websockets](https://websockets.readthedocs.io) ≥ 12, for the transports over WebSocket; HTTP is the standard library's |
| Source | [packages/client-python](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-python) of the repository of the Data Gateway (Elastic License 2.0) |

```sh
pip install lambdaorm-data-gateway-client
```

## The gateway it needs {#compatibility}

The Data Gateway and λORM, its engine, are written in Rust. The client works with every gateway 9.x; some of its
operations need a version or later, or a transport:

| What | Gateway |
| --- | --- |
| Queries, scripts, the schema, the stages; REST, WebSocket and MCP Streamable HTTP | any |
| [Reads in streaming](Streams.md) (`stream`) | any, REST and WebSocket |
| [Procedures](Queries.md#procedures) (`call_procedure`) | any over REST and WebSocket; MCP ≥ 9.6 |
| [Interactive transactions](Transactions.md), [the admin client over MCP](Admin.md#mcp), `whoami`, `queries` and `typings` over WebSocket and MCP, the `category` of an error | ≥ 9.6 |
| [`dgw build -l python`](Repositories.md#build): the model, the metamodel and the repositories | ≥ 9.6 (dgw ≥ 0.6) |
| `mcp+sse://`, `mcp+ws://`; [`files`](Streams.md#files) (REST and WebSocket); [`subscribe` and `on`](Streams.md#notifications) (WebSocket) | ≥ 9.8 |
| `execute_queued`, `approval` | not available yet: the gateway answers 501 ([Streams and files](Streams.md#not-yet)) |

`lambdaorm_gateway.__version__` is the version of the client (`"0.6.0"`); `gw.general.version()` asks the gateway for
its own.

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

The values of a query always go in its data, as variables (`minPrice`), never into its text.

## The pages of this section {#map}

| What | Page |
| --- | --- |
| `connect(url, …)`, the transports, the credential, the timeout, the stage, the trace | [Connection](Connection.md) |
| `execute`, `execute_script`, `query` (named queries), `call_procedure`, `plan`, `metadata`, `model`, `parameters`, `constraints`, `schema`, `stage`, `general`, `whoami`, `factory=` | [Queries](Queries.md) |
| `stream`, `files`, `subscribe`, `on`, `execute_queued` | [Streams and files](Streams.md) |
| `Repository`, `query()`, `lambdaorm_gateway.typed`, `dgw build -l python` | [Repositories and typed queries](Repositories.md) |
| `begin`, `transaction`, `Transaction` | [Transactions](Transactions.md) |
| `AdminClient`: sessions, workspaces, the `lambdaORM.yaml`, the commands as jobs, `build`, `structure`, the MCP of management | [Administration](Admin.md) |
| `GatewayError`, `ErrorCode` | [Errors](Errors.md) |
| The times against SQLAlchemy, and how each query is written | [Comparison](Comparison.md) |
| The labs of the client, from `dgw build` to `incorporate` | [Labs](Labs.md) |

What every client shares (the connection string, the options of a query, the codes of the errors, the conformance
suite) is in [Clients](../index.md).

## Tests and conformance {#tests}

The client is tested with `unittest` against fake servers on 127.0.0.1, and with the
[conformance suite](../index.md#conformance) against a real gateway, on every transport. From `packages/client-python`
of the repository (`scripts/python.sh` runs Python in a venv in `.venv`, created on first use):

```sh
npm run lint          # compileall and an import check
npm run test          # python -m unittest
npm run build         # the wheel and the sdist in dist/
npm run conformance   # the conformance suite, with its environment up
scripts/python.sh conformance/run.py --transport http,ws,mcp+http --case <text>   # part of the suite
```

Issues and pull requests go to the repository [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway);
the changes of each version are in its
[CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-python/CHANGELOG.md).
