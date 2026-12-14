# Labs {#labs}

The [Python labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) of the repository
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) are complete programs, step by step, from an empty
folder: the gateway and the database in docker compose, the schema, and an application with
`lambdaorm-data-gateway-client`. They need the Data Gateway 9.6.0 or later (`dgw build -l python`) and the client
0.1.0 or later.

| Lab | What it shows | Database |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l python`, insert with relations, read into the model | PostgreSQL |
| [02 Queries](#queries) | include, sort, page, map, aggregates, variables | PostgreSQL |
| [03 Repository](#repository) | the repositories of `dgw build`: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | the queries of a repository by their clauses | PostgreSQL |
| [05 Transaction](#transaction) | several writes in one script; a script that fails leaves nothing | PostgreSQL |
| [06 Typed query](#typed-query) | the metamodel `Countries`: typed queries, like SQLAlchemy | PostgreSQL |
| [10 Fetch and read](#fetch) | `AdminClient`: the structure of a database, `fetch` | MariaDB |
| [11 Pull](#pull) | `pull` from the application: its preview and its job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: the entities of some data in the schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: the schema, the tables and the data from a data file | MariaDB |

## How a lab runs {#run}

Each README creates every file of the lab: `.env`, `lambdaORM.yaml`, `data-gateway.config.yaml`,
`docker-compose.yaml` and `main.py`. What they need:

- [Python](https://www.python.org/downloads) 3.10 or later, with `venv`, and Docker;
- labs 01 to 06: `dgw`, the command line of the Data Gateway
  (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, [dgw](../cli/index.md)).

The gateway of every lab serves the schema `lab` from `/workspace/lab`, with a user that has the role
`lab.default.owner` and the API key of `LAB_API_KEY`:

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

The steps of labs 01 to 06:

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

Labs 10 to 13 don't use `dgw`: the application itself administers the gateway with `AdminClient`. Their database is
MariaDB with Northwind (10, 11: `docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql`) or empty
(12, 13: the data comes from `countries.json`), and `docker compose down` ends them.

## 01 Basic {#basic}

[labs/python/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic): generate the
model with `dgw build`, insert the countries of a file with their states, and read a query into the model.

```python
with connect("http://localhost:9291/lab", api_key=os.environ["LAB_API_KEY"]) as client:
    with open("data.json") as file:
        countries = [Country.from_json(row) for row in json.load(file)]
    client.execute("Countries.bulkInsert().include(p => p.states)", countries)

    query = "Countries.filter(p => p.iso3 == iso3).include(p => p.states.map(p => p.name).filter(p => p.name.startsWith(letter)))"
    result = [Country.from_json(row) for row in client.execute(query, {"iso3": "ARG", "letter": "C"})]
```

## 02 Queries {#queries}

[labs/python/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries): queries of
λORM as text, their rows read into the model, or dicts (the shape of a map).

```python
rows = client.execute("Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3)")
regions = client.execute("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))")
in_region = client.execute(
    "Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)", {"region": "Oceania"}
)
```

## 03 Repository {#repository}

[labs/python/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository): the
repositories `dgw build` generates, on the connection to the gateway.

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
the queries of a repository by their clauses ([A query by its clauses](Repositories.md#query)).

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
several writes in one script of λORM (the gateway with `scripts: { enabled: true }`); a script that fails after it
wrote leaves nothing written ([Transactions](Transactions.md)).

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
typed queries with the metamodels `Countries` and `States` of `model.py`, the operators of Python and the functions
of λORM; their values go to the data as variables ([Typed queries](Repositories.md#typed)).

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

[labs/python/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch): the
`AdminClient` with a session of the API key; what λORM reads of a database (`structure`) and how it differs from the
schema (`fetch`) ([Administration](Admin.md)).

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

[labs/python/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull): `pull` from the
application: its preview (the diff of the `lambdaORM.yaml`) and its job; the gateway writes the `lambdaORM.yaml`
keeping its comments, and a `fetch` after it finds no differences.

```python
preview = admin.preview("lab", "pull")
diff = preview.get("diff") or {}
print(f"pull will change the lambdaORM.yaml: +{diff.get('added', 0)} -{diff.get('removed', 0)} lines")
job = admin.command("lab", "pull")
```

## 12 Introspect {#introspect}

[labs/python/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect):
`introspect` from the application: the entities of the data of `countries.json` in the schema, and their tables.

```python
with open("countries.json") as file:
    request = {"data": json.load(file), "name": "Countries"}
preview = admin.preview("lab", "introspect", request)   # the diff, the rows, the sentences
job = admin.command("lab", "introspect", request)
```

## 13 Incorporate {#incorporate}

[labs/python/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate):
`incorporate`: the schema, the tables and the data from `countries.json`, then a query with the client.

```python
job = admin.command("lab", "incorporate", request)
with connect("http://localhost:9291/lab", api_key=os.environ["LAB_API_KEY"]) as client:
    argentina = client.execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
                               {"name": "Argentina"})
```

The labs of every client and of `dgw`: [Labs](../../labs/index.md).
