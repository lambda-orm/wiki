# Cliente de Python {#python}

[`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) (0.3.0, paquete
`lambdaorm_gateway`) es el cliente de Python del Data Gateway: la misma API que los otros clientes, sobre todos los
transportes. Es síncrono (scripts, notebooks, servicios con hilos) y necesita Python 3.10 o posterior; su única
dependencia es [websockets](https://websockets.readthedocs.io), para los transportes sobre WebSocket.

```sh
pip install lambdaorm-data-gateway-client
```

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

## Conectar {#connect}

`connect(url, …)` da un `Client`: un context manager que cierra la conexión, que se puede usar desde varios hilos. Los
resultados son lo que responde el gateway como JSON (`dict`, `list`, números, textos); `data` es cualquier cosa que
acepte JSON, y también dataclasses, enums, fechas, decimales y UUIDs.

| `connect(…)` | Entorno | |
| --- | --- | --- |
| primer argumento | `DATA_GATEWAY_URL` | la cadena de conexión, cuando `connect` no recibe ninguna |
| `api_key=` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `token=`, `token_fn=` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer`; `token_fn` se consulta en cada petición |
| `basic=(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | un usuario del gateway y su contraseña, como `Authorization: Basic` |
| `headers=`, `timeout=`, `stage=` | | otras cabeceras, los segundos de cada operación (30), el stage de cada consulta |
| `traceparent=` | | una función que da el contexto W3C de la traza de cada petición |
| `truncated_rows=True` | | MCP: una lista cortada en `mcp.maxRows` da sus filas en lugar del error `TRUNCATED` |

## Consultas {#queries}

`options` es una `QueryOptions` (`stage`, `view`, `context`, `include_null`, `include_empty`, `batch_size`…) o un
`dict` con los nombres del gateway. `factory=` hace un valor de cada fila: `factory=Total.from_json`, o
`lambda row: Total(**row)`.

| | |
| --- | --- |
| `execute(query, data, options, factory=)` | ejecuta una consulta: sus filas, o lo que responde una escritura |
| `execute_script(script, data, options, factory=)` | un script de λORM en una transacción (`scripts.enabled`) |
| `queries()`, `query(name, data, options, factory=)` | las consultas con nombre, y una por su nombre |
| `call_procedure(name, parameters, options)` | un procedimiento o función de una base de datos que declara el schema |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | lo que una consulta ejecutaría, leería, devolvería, necesitaría y comprobaría |
| `schema.entities()`, `schema.entity(name)`, `schema.search(text)`, `schema.describe([…])`, … | el schema tal como lo cargó el gateway |
| `stage.exists(s)`, `stage.export(s)`, `stage.import_(s, data)` | los datos de un stage |
| `general.version()`, `.health()`, `.ping()`, `.schemas()`, `schema.typings()`, `whoami()` | [el gateway](../index.md#gateway-files) |

## Repositorios {#repositories}

[`dgw build -l python`](../cli/index.md#build) escribe `model.py` (una dataclass por entidad, con `from_json` y `to_json`, y el
metamodelo de cada entidad para las consultas tipadas), un repositorio por entidad y `__init__.py`. Un repositorio es
un `Repository(client, "Countries", stage=, view=, factory=)`: `insert`, `bulk_insert`, `update`, `merge`, `upsert`,
`delete`, `bulk_delete`, `bulk_merge`, `list`, y `query()`, una consulta por sus cláusulas (`filter`, `include`,
`having`, `map`, `sort`, `page`) que se ejecuta con `execute`, `list`, `first`, `delete_all`, `update_all`. Una entidad
dada a una escritura puede ser un dict o una dataclass.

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

`lambdaorm_gateway.typed` escribe las consultas de λORM con Python, como SQLAlchemy: el metamodelo de cada entidad
(`Products`, `Countries`, en `model.py`), los operadores de Python (`== != > >= < <=`, `& | ~`, `+ - * /`) y las
funciones de λORM en `func`. Los valores van a los datos como variables (`_v1`, `_v2`…), nunca al texto; `var("name")`
es una variable de tus datos. `and`, `or` y `not` no se aplican a una expresión (Python no permite sobrecargarlos): usa
`&`, `|` y `~`, entre paréntesis.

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

`run(query, data)` responde el resultado tal como llega, `fetch` sus filas hechas por la factory del repositorio, y
`count` las filas de una escritura.

## Transacciones {#transactions}

`execute_script` ejecuta un script de λORM en una transacción. Una transacción interactiva (gateway ≥ 9.6,
`transactions.enabled` y la acción `transaction`) es `begin()`, un context manager que confirma cuando termina su
bloque y revierte cuando lanza una excepción; `transaction(work)` ejecuta una función en una. Por REST, WebSocket y
MCP.

```python
with gw.begin() as tx:
    category = tx.execute("Categories.insert()", {"name": "Drinks"})
    tx.execute("Products.insert()", {"name": "Mate", "categoryId": category["id"], "price": 10})
```

## Streams {#stream}

`stream(query, data, options)` da un `Stream` (REST y WebSocket): recórrelo para obtener sus lotes, `batch_size` filas
cada uno, o `rows()` para sus filas; salir de su `with` antes del final detiene la lectura en el gateway
([streaming](../index.md#stream)).

```python
with gw.stream("Orders.include(p => p.details)", options=QueryOptions(batch_size=500)) as stream:
    for batch in stream:
        process(batch)
```

## Cliente de administración {#admin}

`lambdaorm_gateway.admin.AdminClient` es el cliente del puerto `management`: sesiones, workspaces, el
`lambdaORM.yaml`, los comandos de λORM como jobs (`command`, de su vista previa a su resultado), `build`, `structure`.
Por REST por defecto, o por el MCP de management con `transport="mcp"` ([el cliente de administración](../index.md#admin));
`tools()` y `call_tool(name, arguments)` en ambos. Las herramientas que escriben necesitan `mcp.adminWrites: true` en
el gateway: sin él, `FORBIDDEN`. Una ruta que el gateway aún no tiene (501) es `UNSUPPORTED`.

```python
from lambdaorm_gateway.admin import AdminClient, ClientInfo, Credential

admin = AdminClient("http://localhost:9292", transport="mcp")
admin.login(Credential.api_key(os.environ["LAB_API_KEY"]), ClientInfo(app="my-tool"))   # always REST
schema = admin.read_schema("lab")                                                         # admin_schema_get
job = admin.command("lab", "push", {"stage": "default"})
admin.logout()
```

## Errores {#errors}

Toda operación que falla lanza `GatewayError`, con un `code` (`ErrorCode`) que es el mismo en todos los transportes
([los códigos](../index.md#errors)); `name`, `status`, `db_code`, `category`, `entity`, `action`, `message`,
`suggestions`, `transport` y `operation` dicen más. Una credencial en la URL es un `ValueError`.

## Labs {#labs}

Los [labs de Python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic) | `dgw build`, insertar y consultar en el modelo |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries) | include, sort, page, map, agregados, variables |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository) | los repositorios que escribe `dgw build` |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/04-repository-query) | las consultas de un repositorio por sus cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/05-transaction) | varias escrituras en un script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query) | el metamodelo, los operadores de Python, las funciones de λORM |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch) | las bases de datos frente al schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull) | el schema desde las bases de datos |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect) | el schema desde un archivo de datos |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate) | el schema, las tablas y los datos desde un archivo de datos |
