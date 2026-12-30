# Cliente de Python {#python}

[`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) es el cliente de Python del
Data Gateway: la misma API que los otros clientes, sobre todos los transportes. El esquema de la cadena de conexión
elige el transporte (REST, WebSocket o MCP), y la misma consulta da el mismo resultado, y el mismo error el mismo
código, use el que use. Es síncrono: scripts, notebooks, servicios con hilos.

| | |
| --- | --- |
| Paquete | [`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) en PyPI, 0.6.0 |
| Import | `lambdaorm_gateway` (el cliente, los repositorios), `lambdaorm_gateway.typed` (las consultas tipadas), `lambdaorm_gateway.admin` (el cliente de administración) |
| Runtime | Python 3.10 o posterior |
| Dependencias | [websockets](https://websockets.readthedocs.io) ≥ 12, para los transportes sobre WebSocket; HTTP es el de la biblioteca estándar |
| Código | [packages/client-python](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-python) del repositorio del Data Gateway (Elastic License 2.0) |

```sh
pip install lambdaorm-data-gateway-client
```

## El gateway que necesita {#compatibility}

El Data Gateway y λORM, su motor, están escritos en Rust. El cliente funciona con todo gateway 9.x; algunas de sus
operaciones necesitan una versión o posterior, o un transporte:

| Qué | Gateway |
| --- | --- |
| Consultas, scripts, el schema, los stages; REST, WebSocket y MCP Streamable HTTP | cualquiera |
| [Lecturas en streaming](Streams.md) (`stream`) | cualquiera, REST y WebSocket |
| [Procedimientos](Queries.md#procedures) (`call_procedure`) | cualquiera sobre REST y WebSocket; MCP ≥ 9.6 |
| [Transacciones interactivas](Transactions.md), [el cliente de administración sobre MCP](Admin.md#mcp), `whoami`, `queries` y `typings` sobre WebSocket y MCP, la `category` de un error | ≥ 9.6 |
| [`dgw build -l python`](Repositories.md#build): el modelo, el metamodelo y los repositorios | ≥ 9.6 (dgw ≥ 0.6) |
| `mcp+sse://`, `mcp+ws://`; [`files`](Streams.md#files) (REST y WebSocket); [`subscribe` y `on`](Streams.md#notifications) (WebSocket) | ≥ 9.8 |
| `execute_queued`, `approval` | todavía no disponibles: el gateway responde 501 ([Streams y archivos](Streams.md#not-yet)) |

`lambdaorm_gateway.__version__` es la versión del cliente (`"0.6.0"`); `gw.general.version()` le pregunta al gateway
la suya.

## Paso a paso {#step-by-step}

Estos pasos usan el gateway de [Primeros pasos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
y los datos importados). Sus claves son `reader-demo-key` (lee) y `backend-demo-key` (también escribe).

**1. El proyecto.**

```sh
mkdir shop && cd shop
python3 -m venv .venv && .venv/bin/pip install lambdaorm-data-gateway-client
```

**2. Dónde está el gateway**, en el entorno:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, manejar los errores.** `main.py`:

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

**4. Ejecutarlo.**

```sh
.venv/bin/python main.py
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Con `DATA_GATEWAY_API_KEY=backend-demo-key` la escritura llega a la base de datos, que rechaza la categoría repetida:
`it already exists`. Con `DATA_GATEWAY_URL=ws://localhost:8083/` o `mcp+http://localhost:8081/` el mismo código va por
WebSocket o MCP.

Los valores de una consulta siempre van en sus datos, como variables (`minPrice`), nunca en su texto.

## Las páginas de esta sección {#map}

| Qué | Página |
| --- | --- |
| `connect(url, …)`, los transportes, la credencial, el timeout, el stage, la traza | [Conexión](Connection.md) |
| `execute`, `execute_script`, `query` (consultas con nombre), `call_procedure`, `plan`, `metadata`, `model`, `parameters`, `constraints`, `schema`, `stage`, `general`, `whoami`, `factory=` | [Consultas](Queries.md) |
| `stream`, `files`, `subscribe`, `on`, `execute_queued` | [Streams y archivos](Streams.md) |
| `Repository`, `query()`, `lambdaorm_gateway.typed`, `dgw build -l python` | [Repositorios y consultas tipadas](Repositories.md) |
| `begin`, `transaction`, `Transaction` | [Transacciones](Transactions.md) |
| `AdminClient`: sesiones, workspaces, el `lambdaORM.yaml`, los comandos como jobs, `build`, `structure`, el MCP de management | [Administración](Admin.md) |
| `GatewayError`, `ErrorCode` | [Errores](Errors.md) |
| Los tiempos contra SQLAlchemy, y cómo se escribe cada consulta | [Comparación](Comparison.md) |
| Los labs del cliente, de `dgw build` a `incorporate` | [Labs](Labs.md) |

Lo que comparten todos los clientes (la cadena de conexión, las opciones de una consulta, los códigos de los errores,
la suite de conformidad) está en [Clientes](../index.md).

## Pruebas y conformidad {#tests}

El cliente se prueba con `unittest` contra servidores falsos en 127.0.0.1, y con la
[suite de conformidad](../index.md#conformance) contra un gateway real, en todos los transportes. Desde
`packages/client-python` del repositorio (`scripts/python.sh` ejecuta Python en un venv en `.venv`, creado al primer
uso):

```sh
npm run lint          # compileall and an import check
npm run test          # python -m unittest
npm run build         # the wheel and the sdist in dist/
npm run conformance   # the conformance suite, with its environment up
scripts/python.sh conformance/run.py --transport http,ws,mcp+http --case <text>   # part of the suite
```

Los issues y pull requests van al repositorio [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway);
los cambios de cada versión están en su
[CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-python/CHANGELOG.md).
