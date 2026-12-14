# Labs {#labs}

Los [labs de Python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) del repositorio
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) son programas completos, paso a paso, desde una
carpeta vacía: el gateway y la base de datos en docker compose, el schema, y una aplicación con
`lambdaorm-data-gateway-client`. Necesitan el Data Gateway 9.6.0 o posterior (`dgw build -l python`) y el cliente
0.1.0 o posterior.

| Lab | Qué muestra | Base de datos |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l python`, insertar con relaciones, leer en el modelo | PostgreSQL |
| [02 Queries](#queries) | include, sort, page, map, agregados, variables | PostgreSQL |
| [03 Repository](#repository) | los repositorios de `dgw build`: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | las consultas de un repositorio por sus cláusulas | PostgreSQL |
| [05 Transaction](#transaction) | varias escrituras en un script; un script que falla no deja nada | PostgreSQL |
| [06 Typed query](#typed-query) | el metamodelo `Countries`: consultas tipadas, como SQLAlchemy | PostgreSQL |
| [10 Fetch and read](#fetch) | `AdminClient`: la estructura de una base de datos, `fetch` | MariaDB |
| [11 Pull](#pull) | `pull` desde la aplicación: su vista previa y su job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: las entidades de unos datos en el schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: el schema, las tablas y los datos desde un archivo de datos | MariaDB |

## Cómo se ejecuta un lab {#run}

Cada README crea todos los archivos del lab: `.env`, `lambdaORM.yaml`, `data-gateway.config.yaml`,
`docker-compose.yaml` y `main.py`. Lo que necesitan:

- [Python](https://www.python.org/downloads) 3.10 o posterior, con `venv`, y Docker;
- los labs 01 a 06: `dgw`, la línea de comandos del Data Gateway
  (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, [dgw](../cli/index.md)).

El gateway de cada lab sirve el schema `lab` desde `/workspace/lab`, con un usuario que tiene el rol
`lab.default.owner` y la API key de `LAB_API_KEY`:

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

Los pasos de los labs 01 a 06:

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

Los labs 10 a 13 no usan `dgw`: la propia aplicación administra el gateway con `AdminClient`. Su base de datos es
MariaDB con Northwind (10, 11: `docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql`) o vacía
(12, 13: los datos vienen de `countries.json`), y `docker compose down` los termina.

## 01 Basic {#basic}

[labs/python/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic): generar el
modelo con `dgw build`, insertar los países de un archivo con sus estados, y leer una consulta en el modelo.

```python
with connect("http://localhost:9291/lab", api_key=os.environ["LAB_API_KEY"]) as client:
    with open("data.json") as file:
        countries = [Country.from_json(row) for row in json.load(file)]
    client.execute("Countries.bulkInsert().include(p => p.states)", countries)

    query = "Countries.filter(p => p.iso3 == iso3).include(p => p.states.map(p => p.name).filter(p => p.name.startsWith(letter)))"
    result = [Country.from_json(row) for row in client.execute(query, {"iso3": "ARG", "letter": "C"})]
```

## 02 Queries {#queries}

[labs/python/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/02-queries): consultas de
λORM como texto, sus filas leídas en el modelo, o dicts (la forma de un map).

```python
rows = client.execute("Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3)")
regions = client.execute("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))")
in_region = client.execute(
    "Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)", {"region": "Oceania"}
)
```

## 03 Repository {#repository}

[labs/python/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository): los
repositorios que genera `dgw build`, sobre la conexión al gateway.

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
las consultas de un repositorio por sus cláusulas ([Una consulta por sus cláusulas](Repositories.md#query)).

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
varias escrituras en un script de λORM (el gateway con `scripts: { enabled: true }`); un script que falla después de
escribir no deja nada escrito ([Transacciones](Transactions.md)).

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
consultas tipadas con los metamodelos `Countries` y `States` de `model.py`, los operadores de Python y las funciones
de λORM; sus valores van a los datos como variables ([Consultas tipadas](Repositories.md#typed)).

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

[labs/python/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch): el
`AdminClient` con una sesión de la API key; lo que λORM lee de una base de datos (`structure`) y en qué difiere del
schema (`fetch`) ([Administración](Admin.md)).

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

[labs/python/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull): `pull` desde la
aplicación: su vista previa (el diff del `lambdaORM.yaml`) y su job; el gateway escribe el `lambdaORM.yaml`
conservando sus comentarios, y un `fetch` después no encuentra diferencias.

```python
preview = admin.preview("lab", "pull")
diff = preview.get("diff") or {}
print(f"pull will change the lambdaORM.yaml: +{diff.get('added', 0)} -{diff.get('removed', 0)} lines")
job = admin.command("lab", "pull")
```

## 12 Introspect {#introspect}

[labs/python/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect):
`introspect` desde la aplicación: las entidades de los datos de `countries.json` en el schema, y sus tablas.

```python
with open("countries.json") as file:
    request = {"data": json.load(file), "name": "Countries"}
preview = admin.preview("lab", "introspect", request)   # the diff, the rows, the sentences
job = admin.command("lab", "introspect", request)
```

## 13 Incorporate {#incorporate}

[labs/python/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate):
`incorporate`: el schema, las tablas y los datos desde `countries.json`, y luego una consulta con el cliente.

```python
job = admin.command("lab", "incorporate", request)
with connect("http://localhost:9291/lab", api_key=os.environ["LAB_API_KEY"]) as client:
    argentina = client.execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
                               {"name": "Argentina"})
```

Los labs de todos los clientes y de `dgw`: [Labs](../../labs/index.md).
