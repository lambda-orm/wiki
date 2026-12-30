# Cliente Python {#python}

[`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) é o cliente Python do Data
Gateway: a mesma API dos outros clientes, sobre todos os transportes. O esquema da string de conexão escolhe o
transporte (REST, WebSocket ou MCP), e a mesma consulta dá o mesmo resultado, e o mesmo erro o mesmo código, qualquer
que seja o usado. É síncrono: scripts, notebooks, serviços com threads.

| | |
| --- | --- |
| Pacote | [`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) no PyPI, 0.6.0 |
| Import | `lambdaorm_gateway` (o cliente, os repositórios), `lambdaorm_gateway.typed` (as consultas tipadas), `lambdaorm_gateway.admin` (o cliente de administração) |
| Runtime | Python 3.10 ou posterior |
| Dependências | [websockets](https://websockets.readthedocs.io) ≥ 12, para os transportes sobre WebSocket; o HTTP é o da biblioteca padrão |
| Código | [packages/client-python](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-python) do repositório do Data Gateway (Elastic License 2.0) |

```sh
pip install lambdaorm-data-gateway-client
```

## O gateway de que precisa {#compatibility}

O Data Gateway e o λORM, seu motor, são escritos em Rust. O cliente funciona com todo gateway 9.x; algumas de suas
operações precisam de uma versão ou posterior, ou de um transporte:

| O quê | Gateway |
| --- | --- |
| Consultas, scripts, o schema, os stages; REST, WebSocket e MCP Streamable HTTP | qualquer |
| [Leituras em streaming](Streams.md) (`stream`) | qualquer, REST e WebSocket |
| [Procedimentos](Queries.md#procedures) (`call_procedure`) | qualquer sobre REST e WebSocket; MCP ≥ 9.6 |
| [Transações interativas](Transactions.md), [o cliente de administração sobre MCP](Admin.md#mcp), `whoami`, `queries` e `typings` sobre WebSocket e MCP, a `category` de um erro | ≥ 9.6 |
| [`dgw build -l python`](Repositories.md#build): o modelo, o metamodelo e os repositórios | ≥ 9.6 (dgw ≥ 0.6) |
| `mcp+sse://`, `mcp+ws://`; [`files`](Streams.md#files) (REST e WebSocket); [`subscribe` e `on`](Streams.md#notifications) (WebSocket) | ≥ 9.8 |
| `execute_queued`, `approval` | ainda não disponíveis: o gateway responde 501 ([Streams e arquivos](Streams.md#not-yet)) |

`lambdaorm_gateway.__version__` é a versão do cliente (`"0.6.0"`); `gw.general.version()` pergunta ao gateway a dele.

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

Os valores de uma consulta sempre vão nos seus dados, como variáveis (`minPrice`), nunca no seu texto.

## As páginas desta seção {#map}

| O quê | Página |
| --- | --- |
| `connect(url, …)`, os transportes, a credencial, o timeout, o stage, o trace | [Conexão](Connection.md) |
| `execute`, `execute_script`, `query` (consultas nomeadas), `call_procedure`, `plan`, `metadata`, `model`, `parameters`, `constraints`, `schema`, `stage`, `general`, `whoami`, `factory=` | [Consultas](Queries.md) |
| `stream`, `files`, `subscribe`, `on`, `execute_queued` | [Streams e arquivos](Streams.md) |
| `Repository`, `query()`, `lambdaorm_gateway.typed`, `dgw build -l python` | [Repositórios e consultas tipadas](Repositories.md) |
| `begin`, `transaction`, `Transaction` | [Transações](Transactions.md) |
| `AdminClient`: sessões, workspaces, o `lambdaORM.yaml`, os comandos como jobs, `build`, `structure`, o MCP de management | [Administração](Admin.md) |
| `GatewayError`, `ErrorCode` | [Erros](Errors.md) |
| Os tempos contra SQLAlchemy, e como cada consulta é escrita | [Comparação](Comparison.md) |
| Os labs do cliente, de `dgw build` a `incorporate` | [Labs](Labs.md) |

O que todos os clientes compartilham (a string de conexão, as opções de uma consulta, os códigos dos erros, a suíte de
conformidade) está em [Clientes](../index.md).

## Testes e conformidade {#tests}

O cliente é testado com `unittest` contra servidores falsos em 127.0.0.1, e com a
[suíte de conformidade](../index.md#conformance) contra um gateway real, em todos os transportes. A partir de
`packages/client-python` do repositório (`scripts/python.sh` roda Python num venv em `.venv`, criado no primeiro uso):

```sh
npm run lint          # compileall and an import check
npm run test          # python -m unittest
npm run build         # the wheel and the sdist in dist/
npm run conformance   # the conformance suite, with its environment up
scripts/python.sh conformance/run.py --transport http,ws,mcp+http --case <text>   # part of the suite
```

Issues e pull requests vão para o repositório [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway); as
mudanças de cada versão estão no seu
[CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-python/CHANGELOG.md).
