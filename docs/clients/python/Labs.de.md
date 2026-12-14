# Labs {#labs}

Die [Python-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) des Repositorys
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) sind vollständige Programme, Schritt für Schritt,
ab einem leeren Ordner: das Gateway und die Datenbank in docker compose, das Schema und eine Anwendung mit
`lambdaorm-data-gateway-client`. Sie brauchen das Data Gateway 9.6.0 oder neuer (`dgw build -l python`) und den
Client 0.1.0 oder neuer.

| Lab | Was es zeigt | Datenbank |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l python`, Einfügen mit Relationen, Lesen ins Modell | PostgreSQL |
| [02 Queries](#queries) | include, sort, page, map, Aggregate, Variablen | PostgreSQL |
| [03 Repository](#repository) | die Repositories von `dgw build`: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | die Abfragen eines Repositorys über ihre Klauseln | PostgreSQL |
| [05 Transaction](#transaction) | mehrere Schreibvorgänge in einem Skript; ein scheiterndes Skript hinterlässt nichts | PostgreSQL |
| [06 Typed query](#typed-query) | das Metamodell `Countries`: typisierte Abfragen, wie SQLAlchemy | PostgreSQL |
| [10 Fetch and read](#fetch) | `AdminClient`: die Struktur einer Datenbank, `fetch` | MariaDB |
| [11 Pull](#pull) | `pull` aus der Anwendung: seine Vorschau und sein Job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: die Entitäten einiger Daten im Schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: das Schema, die Tabellen und die Daten aus einer Datendatei | MariaDB |

## Wie ein Lab läuft {#run}

Jede README legt alle Dateien des Labs an: `.env`, `lambdaORM.yaml`, `data-gateway.config.yaml`,
`docker-compose.yaml` und `main.py`. Was sie brauchen:

- [Python](https://www.python.org/downloads) 3.10 oder neuer, mit `venv`, und Docker;
- die Labs 01 bis 06: `dgw`, die Kommandozeile des Data Gateways
  (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, [dgw](../cli/index.md)).

Das Gateway jedes Labs bietet das Schema `lab` aus `/workspace/lab` an, mit einem Benutzer, der die Rolle
`lab.default.owner` und den API-Schlüssel aus `LAB_API_KEY` hat:

```yaml
# data-gateway.config.yaml
orm:
  schemas:
    - path: lab
      workspace: /workspace/lab
authorization:
  users:
    lab: { roles: [lab.default.owner], keys: [{ name: lab, value: $LAB_API_KEY }] }
authentication:
  adapter: local
  type: apikey
transports:
  http: { port: 9291 }
  management: { port: 9292 }
```

Die Schritte der Labs 01 bis 06:

```sh
mkdir lab && cd lab && mkdir orm_state
python3 -m venv .venv
.venv/bin/pip install -q lambdaorm-data-gateway-client
# create .env, lambdaORM.yaml, data-gateway.config.yaml, docker-compose.yaml (from the README)
docker compose up -d
set -a; . ./.env; set +a
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login
dgw build -l python --out domain     # model.py, country_repository.py, state_repository.py, __init__.py
dgw push                             # the tables
# create main.py (from the README)
.venv/bin/python main.py
dgw drop --confirm default && dgw logout && docker compose down
```

Die Labs 10 bis 13 nutzen `dgw` nicht: Die Anwendung selbst verwaltet das Gateway mit `AdminClient`. Ihre Datenbank
ist MariaDB mit Northwind (10, 11: `docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql`) oder
leer (12, 13: die Daten kommen aus `countries.json`), und `docker compose down` beendet sie.

## 01 Basic {#basic}

[labs/python/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic): das
Modell mit `dgw build` erzeugen, die Länder einer Datei mit ihren Bundesstaaten einfügen und eine Abfrage ins Modell
lesen.

```python
with connect("http://localhost:9291/lab", api_key=os.environ["LAB_API_KEY"]) as client:
    with open("data.json") as file:
        countries = [Country.from_json(row) for row in json.load(file)]
    client.execute("Countries.bulkInsert().include(p => p.states)", countries)

    query = "Countries.filter(p => p.iso3 == iso3).include(p => p.states.map(p => p.name).filter(p => p.name.startsWith(letter)))"
    result = [Country.from_json(row) for row in client.execute(query, {"iso3": "ARG", "letter": "C"})]
```

## 02 Queries {#queries}

[labs/python/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries): Abfragen von
λORM als Text, ihre Zeilen ins Modell gelesen, oder Dicts (die Form eines Maps).

```python
rows = client.execute("Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3)")
regions = client.execute("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))")
in_region = client.execute(
    "Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)", {"region": "Oceania"}
)
```

## 03 Repository {#repository}

[labs/python/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository): die
Repositories, die `dgw build` erzeugt, auf der Verbindung zum Gateway.

```python
countries = CountryRepository(client)
states = StateRepository(client)

country = Country(name="Argentina", iso3="ARG", states=[State(id=1, name="Bs As"), State(id=2, name="Cordoba")])
countries.insert(country, "p => p.states")
arg = countries.query().filter("p => p.iso3 == iso3").first({"iso3": "ARG"})
arg.name = arg.name + "1"
countries.update(arg)
states.query().filter("p => p.countryCode == iso3").delete_all({"iso3": "ARG"})
countries.delete(arg)
```

## 04 Repository query {#repository-query}

[labs/python/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/04-repository-query):
die Abfragen eines Repositorys über ihre Klauseln ([Eine Abfrage über ihre Klauseln](Repositories.md#query)).

```python
countries.query().include("p => p.states").bulk_insert(data)
query = (countries.query()
         .filter("p => p.name.startsWith(letter)")
         .map("p => { country: p.name, code: p.iso3 }")
         .sort("p => p.country"))
print(query.text())
first = (countries.query()
         .filter("p => p.name.startsWith(letter)")
         .include("p => p.states.filter(s => s.name.startsWith(letter))")
         .sort("p => p.name")
         .first({"letter": "B"}))
```

## 05 Transaction {#transaction}

[labs/python/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/05-transaction):
mehrere Schreibvorgänge in einem Skript von λORM (das Gateway mit `scripts: { enabled: true }`); ein Skript, das nach
dem Schreiben scheitert, hinterlässt nichts ([Transaktionen](Transactions.md)).

```python
INSERT_AND_FAIL = """
    orm.execute("Countries.insert()", country);
    throw { status: 422, message: "something went wrong after the insert" }
"""
try:
    client.execute_script(INSERT_AND_FAIL, {"country": Country(name="Brazil", iso3="BRA")})
except GatewayError as failed:
    print(f"rolled back: {failed.status} {failed.message}")
bra = client.execute("Countries.filter(p => p.iso3 == iso3)", {"iso3": "BRA"})   # empty
```

## 06 Typed query {#typed-query}

[labs/python/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query):
typisierte Abfragen mit den Metamodellen `Countries` und `States` aus `model.py`, den Operatoren von Python und den
Funktionen von λORM; ihre Werte gehen als Variablen in die Daten ([Typisierte Abfragen](Repositories.md#typed)).

```python
by_letter = (query(Countries)
             .filter(Countries.name.starts_with("A"))
             .map(select(country=Countries.name, code=Countries.iso3))
             .sort(Countries.name.asc()))
text, values = by_letter.build()
rows = countries.run(by_letter)

many = (query(States)
        .map(select(country=States.country.name, states=func.count(States.id)))
        .having(func.count(States.id) > 30)
        .sort(States.country.name.asc()))
print("states deleted:", states.count(delete_all(States)))
```

## 10 Fetch and read {#fetch}

[labs/python/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch): der
`AdminClient` mit einer Sitzung des API-Schlüssels; was λORM von einer Datenbank liest (`structure`) und wie sie sich
vom Schema unterscheidet (`fetch`) ([Administration](Admin.md)).

```python
admin = AdminClient("http://localhost:9292")
admin.login(Credential.api_key(os.environ["LAB_API_KEY"]), ClientInfo(app="lab"))
try:
    structure = admin.structure("lab")
    job = admin.command("lab", "fetch")
finally:
    admin.logout()
```

## 11 Pull {#pull}

[labs/python/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull): `pull` aus der
Anwendung: seine Vorschau (der Diff der `lambdaORM.yaml`) und sein Job; das Gateway schreibt die `lambdaORM.yaml` mit
ihren Kommentaren, und ein `fetch` danach findet keine Unterschiede.

```python
preview = admin.preview("lab", "pull")
diff = preview.get("diff") or {}
print(f"pull will change the lambdaORM.yaml: +{diff.get('added', 0)} -{diff.get('removed', 0)} lines")
job = admin.command("lab", "pull")
```

## 12 Introspect {#introspect}

[labs/python/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect):
`introspect` aus der Anwendung: die Entitäten der Daten von `countries.json` im Schema, und ihre Tabellen.

```python
with open("countries.json") as file:
    request = {"data": json.load(file), "name": "Countries"}
preview = admin.preview("lab", "introspect", request)   # the diff, the rows, the sentences
job = admin.command("lab", "introspect", request)
```

## 13 Incorporate {#incorporate}

[labs/python/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate):
`incorporate`: das Schema, die Tabellen und die Daten aus `countries.json`, danach eine Abfrage mit dem Client.

```python
job = admin.command("lab", "incorporate", request)
with connect("http://localhost:9291/lab", api_key=os.environ["LAB_API_KEY"]) as client:
    argentina = client.execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
                               {"name": "Argentina"})
```

Die Labs aller Clients und von `dgw`: [Labs](../../labs/index.md).
