# Python-Client {#python}

[`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) ist der Python-Client des
Data Gateways: dieselbe API wie die anderen Clients, über alle Transporte. Das Schema der Verbindungszeichenfolge
wählt den Transport (REST, WebSocket oder MCP), und dieselbe Abfrage liefert dasselbe Ergebnis, derselbe Fehler
denselben Code, egal welchen man nutzt. Er ist synchron: Skripte, Notebooks, Dienste mit Threads.

| | |
| --- | --- |
| Paket | [`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) auf PyPI, 0.6.0 |
| Import | `lambdaorm_gateway` (der Client, die Repositories), `lambdaorm_gateway.typed` (die typisierten Abfragen), `lambdaorm_gateway.admin` (der Admin-Client) |
| Laufzeit | Python 3.10 oder neuer |
| Abhängigkeiten | [websockets](https://websockets.readthedocs.io) ≥ 12, für die Transporte über WebSocket; HTTP kommt aus der Standardbibliothek |
| Quellcode | [packages/client-python](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-python) im Repository des Data Gateways (Elastic License 2.0) |

```sh
pip install lambdaorm-data-gateway-client
```

## Das benötigte Gateway {#compatibility}

Das Data Gateway und λORM, seine Engine, sind in Rust geschrieben. Der Client funktioniert mit jedem Gateway 9.x;
einige seiner Operationen brauchen eine Version oder neuer oder einen bestimmten Transport:

| Was | Gateway |
| --- | --- |
| Abfragen, Skripte, das Schema, die Stages; REST, WebSocket und MCP Streamable HTTP | jedes |
| [Lesen im Streaming](Streams.md) (`stream`) | jedes, REST und WebSocket |
| [Prozeduren](Queries.md#procedures) (`call_procedure`) | jedes über REST und WebSocket; MCP ≥ 9.6 |
| [Interaktive Transaktionen](Transactions.md), [der Admin-Client über MCP](Admin.md#mcp), `whoami`, `queries` und `typings` über WebSocket und MCP, die `category` eines Fehlers | ≥ 9.6 |
| [`dgw build -l python`](Repositories.md#build): das Modell, das Metamodell und die Repositories | ≥ 9.6 (dgw ≥ 0.6) |
| `mcp+sse://`, `mcp+ws://`; [`files`](Streams.md#files) (REST und WebSocket); [`subscribe` und `on`](Streams.md#notifications) (WebSocket) | ≥ 9.8 |
| `execute_queued`, `approval` | noch nicht verfügbar: Das Gateway antwortet 501 ([Streams und Dateien](Streams.md#not-yet)) |

`lambdaorm_gateway.__version__` ist die Version des Clients (`"0.6.0"`); `gw.general.version()` fragt das Gateway nach
seiner eigenen.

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

**3. Verbinden, abfragen, Fehler behandeln.** `main.py`:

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

Die Werte einer Abfrage gehen immer in ihre Daten, als Variablen (`minPrice`), nie in ihren Text.

## Die Seiten dieses Abschnitts {#map}

| Was | Seite |
| --- | --- |
| `connect(url, …)`, die Transporte, die Anmeldedaten, das Timeout, der Stage, der Trace | [Verbindung](Connection.md) |
| `execute`, `execute_script`, `query` (benannte Abfragen), `call_procedure`, `plan`, `metadata`, `model`, `parameters`, `constraints`, `schema`, `stage`, `general`, `whoami`, `factory=` | [Abfragen](Queries.md) |
| `stream`, `files`, `subscribe`, `on`, `execute_queued` | [Streams und Dateien](Streams.md) |
| `Repository`, `query()`, `lambdaorm_gateway.typed`, `dgw build -l python` | [Repositories und typisierte Abfragen](Repositories.md) |
| `begin`, `transaction`, `Transaction` | [Transaktionen](Transactions.md) |
| `AdminClient`: Sitzungen, Workspaces, die `lambdaORM.yaml`, die Befehle als Jobs, `build`, `structure`, das MCP von management | [Administration](Admin.md) |
| `GatewayError`, `ErrorCode` | [Fehler](Errors.md) |
| Die Zeiten gegen SQLAlchemy, und wie jede Abfrage geschrieben wird | [Vergleich](Comparison.md) |
| Die Labs des Clients, von `dgw build` bis `incorporate` | [Labs](Labs.md) |

Was alle Clients gemeinsam haben (die Verbindungszeichenfolge, die Optionen einer Abfrage, die Fehlercodes, die
Konformitätssuite), steht unter [Clients](../index.md).

## Tests und Konformität {#tests}

Der Client wird mit `unittest` gegen Fake-Server auf 127.0.0.1 getestet, und mit der
[Konformitätssuite](../index.md#conformance) gegen ein echtes Gateway, auf allen Transporten. Aus
`packages/client-python` des Repositorys (`scripts/python.sh` führt Python in einem venv in `.venv` aus, beim ersten
Aufruf angelegt):

```sh
npm run lint          # compileall and an import check
npm run test          # python -m unittest
npm run build         # the wheel and the sdist in dist/
npm run conformance   # the conformance suite, with its environment up
scripts/python.sh conformance/run.py --transport http,ws,mcp+http --case <text>   # part of the suite
```

Issues und Pull Requests gehen an das Repository [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway);
die Änderungen jeder Version stehen in seinem
[CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-python/CHANGELOG.md).
