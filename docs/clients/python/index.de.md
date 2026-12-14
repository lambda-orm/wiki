# Python-Client {#python}

[`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) (0.3.0, Paket
`lambdaorm_gateway`) ist der Python-Client des Data Gateways: dieselbe API wie die anderen Clients, über jeden
Transport. Er ist synchron (Skripte, Notebooks, Dienste mit Threads) und braucht Python 3.10 oder neuer; seine einzige
Abhängigkeit ist [websockets](https://websockets.readthedocs.io), für die Transporte über WebSocket.

```sh
pip install lambdaorm-data-gateway-client
```

## Schritt für Schritt {#step-by-step}

Diese Schritte nutzen das Gateway aus [Erste Schritte](../../data-gateway/GettingStarted.md) (Northwind:
`docker compose up -d` und die Daten importiert). Seine Schlüssel sind `reader-demo-key` (liest) und
`backend-demo-key` (schreibt auch).

**1. Das Projekt.**

```sh
mkdir shop && cd shop
python3 -m venv .venv && .venv/bin/pip install lambdaorm-data-gateway-client
```

**2. Wo das Gateway ist**, in der Umgebung:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Verbinden, abfragen, die Fehler behandeln.** `main.py`:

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

**4. Ausführen.**

```sh
.venv/bin/python main.py
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Mit `DATA_GATEWAY_API_KEY=backend-demo-key` erreicht das Schreiben die Datenbank, die die wiederholte Kategorie
ablehnt: `it already exists`. Mit `DATA_GATEWAY_URL=ws://localhost:8083/` oder `mcp+http://localhost:8081/` geht
derselbe Code über WebSocket oder MCP.

## Verbinden {#connect}

`connect(url, …)` gibt einen `Client`: einen Context Manager, der die Verbindung schließt und von mehreren Threads
genutzt werden kann. Ergebnisse sind, was das Gateway als JSON antwortet (`dict`, `list`, Zahlen, Texte); `data` ist
alles, was JSON annimmt, und auch Dataclasses, Enums, Datumswerte, Decimals und UUIDs.

| `connect(…)` | Umgebung | |
| --- | --- | --- |
| erstes Argument | `DATA_GATEWAY_URL` | die Verbindungszeichenfolge, wenn `connect` keine bekommt |
| `api_key=` | `DATA_GATEWAY_API_KEY` | gesendet als `X-Api-Key` |
| `token=`, `token_fn=` | `DATA_GATEWAY_TOKEN` | gesendet als `Authorization: Bearer`; `token_fn` wird bei jeder Anfrage gefragt |
| `basic=(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | ein Benutzer des Gateways und sein Passwort, als `Authorization: Basic` |
| `headers=`, `timeout=`, `stage=` | | weitere Header, die Sekunden jeder Operation (30), der Stage jeder Abfrage |
| `traceparent=` | | eine Funktion, die den W3C-Kontext des Traces jeder Anfrage liefert |
| `truncated_rows=True` | | MCP: Eine bei `mcp.maxRows` abgeschnittene Liste gibt ihre Zeilen statt des Fehlers `TRUNCATED` |

## Abfragen {#queries}

`options` ist eine `QueryOptions` (`stage`, `view`, `context`, `include_null`, `include_empty`, `batch_size`…) oder
ein `dict` mit den Namen des Gateways. `factory=` macht aus jeder Zeile einen Wert: `factory=Total.from_json`, oder
`lambda row: Total(**row)`.

| | |
| --- | --- |
| `execute(query, data, options, factory=)` | führt eine Abfrage aus: ihre Zeilen, oder was ein Schreibvorgang antwortet |
| `execute_script(script, data, options, factory=)` | ein Skript von λORM in einer Transaktion (`scripts.enabled`) |
| `queries()`, `query(name, data, options, factory=)` | die benannten Abfragen, und eine über ihren Namen |
| `call_procedure(name, parameters, options)` | eine Prozedur oder Funktion einer Datenbank, die das Schema deklariert |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | was eine Abfrage ausführen, lesen, zurückgeben, brauchen und prüfen würde |
| `schema.entities()`, `schema.entity(name)`, `schema.search(text)`, `schema.describe([…])`, … | das Schema, wie das Gateway es geladen hat |
| `stage.exists(s)`, `stage.export(s)`, `stage.import_(s, data)` | die Daten eines Stage |
| `general.version()`, `.health()`, `.ping()`, `.schemas()`, `schema.typings()`, `whoami()` | [das Gateway](../index.md#gateway-files) |

## Repositories {#repositories}

[`dgw build -l python`](../cli/index.md#build) schreibt `model.py` (eine Dataclass pro Entität, mit `from_json` und `to_json`,
und das Metamodell jeder Entität für die typisierten Abfragen), ein Repository pro Entität und `__init__.py`. Ein
Repository ist ein `Repository(client, "Countries", stage=, view=, factory=)`: `insert`, `bulk_insert`, `update`,
`merge`, `upsert`, `delete`, `bulk_delete`, `bulk_merge`, `list`, und `query()`, eine Abfrage über ihre Klauseln
(`filter`, `include`, `having`, `map`, `sort`, `page`), die mit `execute`, `list`, `first`, `delete_all`, `update_all`
läuft. Eine Entität für einen Schreibvorgang kann ein Dict oder eine Dataclass sein.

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

## Typisierte Abfragen {#typed}

`lambdaorm_gateway.typed` schreibt die Abfragen von λORM mit Python, wie SQLAlchemy: das Metamodell jeder Entität
(`Products`, `Countries`, in `model.py`), die Operatoren von Python (`== != > >= < <=`, `& | ~`, `+ - * /`) und die
Funktionen von λORM in `func`. Die Werte gehen als Variablen (`_v1`, `_v2`…) in die Daten, nie in den Text;
`var("name")` ist eine Variable deiner Daten. `and`, `or` und `not` gelten nicht für einen Ausdruck (Python lässt sie
nicht überladen): Nimm `&`, `|` und `~`, in Klammern.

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

`run(query, data)` antwortet das Ergebnis, wie es kommt, `fetch` seine Zeilen, gemacht von der Factory des
Repositorys, und `count` die Zeilen eines Schreibvorgangs.

## Transaktionen {#transactions}

`execute_script` führt ein Skript von λORM in einer Transaktion aus. Eine interaktive Transaktion (Gateway ≥ 9.6,
`transactions.enabled` und die Aktion `transaction`) ist `begin()`, ein Context Manager, der bestätigt, wenn sein
Block endet, und zurückrollt, wenn er eine Ausnahme wirft; `transaction(work)` führt eine Funktion in einer aus. Über
REST, WebSocket und MCP.

```python
with gw.begin() as tx:
    category = tx.execute("Categories.insert()", {"name": "Drinks"})
    tx.execute("Products.insert()", {"name": "Mate", "categoryId": category["id"], "price": 10})
```

## Streams {#stream}

`stream(query, data, options)` gibt einen `Stream` (REST und WebSocket): Iteriere ihn für seine Stapel, `batch_size`
Zeilen pro Stapel, oder `rows()` für seine Zeilen; sein `with` vor dem Ende zu verlassen stoppt das Lesen im Gateway
([Streaming](../index.md#stream)).

```python
with gw.stream("Orders.include(p => p.details)", options=QueryOptions(batch_size=500)) as stream:
    for batch in stream:
        process(batch)
```

## Admin-Client {#admin}

`lambdaorm_gateway.admin.AdminClient` ist der Client des Ports `management`: Sitzungen, Workspaces, die
`lambdaORM.yaml`, die Befehle von λORM als Jobs (`command`, von seiner Vorschau bis zu seinem Ergebnis), `build`,
`structure`. Standardmäßig über REST, oder über das MCP von management mit `transport="mcp"`
([der Admin-Client](../index.md#admin)); `tools()` und `call_tool(name, arguments)` auf beiden. Die Tools, die schreiben,
brauchen `mcp.adminWrites: true` im Gateway: ohne das `FORBIDDEN`. Eine Route, die das Gateway noch nicht hat (501),
ist `UNSUPPORTED`.

```python
from lambdaorm_gateway.admin import AdminClient, ClientInfo, Credential

admin = AdminClient("http://localhost:9292", transport="mcp")
admin.login(Credential.api_key(os.environ["LAB_API_KEY"]), ClientInfo(app="my-tool"))   # always REST
schema = admin.read_schema("lab")                                                         # admin_schema_get
job = admin.command("lab", "push", {"stage": "default"})
admin.logout()
```

## Fehler {#errors}

Jede fehlgeschlagene Operation wirft `GatewayError`, mit einem `code` (`ErrorCode`), der auf jedem Transport gleich
ist ([die Codes](../index.md#errors)); `name`, `status`, `db_code`, `category`, `entity`, `action`, `message`,
`suggestions`, `transport` und `operation` sagen mehr. Zugangsdaten in der URL sind ein `ValueError`.

## Labs {#labs}

Die [Python-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic) | `dgw build`, einfügen und ins Modell abfragen |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries) | include, sort, page, map, Aggregate, Variablen |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository) | die Repositories, die `dgw build` schreibt |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/04-repository-query) | die Abfragen eines Repositorys über ihre Klauseln |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/05-transaction) | mehrere Schreibvorgänge in einem Skript |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query) | das Metamodell, die Operatoren von Python, die Funktionen von λORM |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch) | die Datenbanken gegenüber dem Schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull) | das Schema aus den Datenbanken |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect) | das Schema aus einer Datendatei |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate) | das Schema, die Tabellen und die Daten aus einer Datendatei |
