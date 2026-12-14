# Labs {#labs}

Os [labs de Python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) do repositório
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) são programas completos, passo a passo, a partir
de uma pasta vazia: o gateway e o banco de dados em docker compose, o schema, e uma aplicação com
`lambdaorm-data-gateway-client`. Precisam do Data Gateway 9.6.0 ou posterior (`dgw build -l python`) e do cliente
0.1.0 ou posterior.

| Lab | O que mostra | Banco de dados |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l python`, inserir com relações, ler no modelo | PostgreSQL |
| [02 Queries](#queries) | include, sort, page, map, agregados, variáveis | PostgreSQL |
| [03 Repository](#repository) | os repositórios de `dgw build`: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | as consultas de um repositório por suas cláusulas | PostgreSQL |
| [05 Transaction](#transaction) | várias escritas num script; um script que falha não deixa nada | PostgreSQL |
| [06 Typed query](#typed-query) | o metamodelo `Countries`: consultas tipadas, como o SQLAlchemy | PostgreSQL |
| [10 Fetch and read](#fetch) | `AdminClient`: a estrutura de um banco de dados, `fetch` | MariaDB |
| [11 Pull](#pull) | `pull` a partir da aplicação: sua prévia e seu job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: as entidades de uns dados no schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: o schema, as tabelas e os dados a partir de um arquivo de dados | MariaDB |

## Como um lab roda {#run}

Cada README cria todos os arquivos do lab: `.env`, `lambdaORM.yaml`, `data-gateway.config.yaml`,
`docker-compose.yaml` e `main.py`. O que precisam:

- [Python](https://www.python.org/downloads) 3.10 ou posterior, com `venv`, e Docker;
- os labs 01 a 06: `dgw`, a linha de comando do Data Gateway
  (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, [dgw](../cli/index.md)).

O gateway de cada lab serve o schema `lab` a partir de `/workspace/lab`, com um usuário que tem o papel
`lab.default.owner` e a API key de `LAB_API_KEY`:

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

Os passos dos labs 01 a 06:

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

Os labs 10 a 13 não usam `dgw`: a própria aplicação administra o gateway com `AdminClient`. Seu banco de dados é
MariaDB com Northwind (10, 11: `docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql`) ou vazio
(12, 13: os dados vêm de `countries.json`), e `docker compose down` os termina.

## 01 Basic {#basic}

[labs/python/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/01-basic): gerar o
modelo com `dgw build`, inserir os países de um arquivo com seus estados, e ler uma consulta no modelo.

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
λORM como texto, suas linhas lidas no modelo, ou dicts (a forma de um map).

```python
rows = client.execute("Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3)")
regions = client.execute("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))")
in_region = client.execute(
    "Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)", {"region": "Oceania"}
)
```

## 03 Repository {#repository}

[labs/python/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/03-repository): os
repositórios que `dgw build` gera, sobre a conexão ao gateway.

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
as consultas de um repositório por suas cláusulas ([Uma consulta por suas cláusulas](Repositories.md#query)).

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
várias escritas num script de λORM (o gateway com `scripts: { enabled: true }`); um script que falha depois de
escrever não deixa nada escrito ([Transações](Transactions.md)).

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
consultas tipadas com os metamodelos `Countries` e `States` de `model.py`, os operadores do Python e as funções
de λORM; seus valores vão para os dados como variáveis ([Consultas tipadas](Repositories.md#typed)).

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

[labs/python/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/10-fetch): o
`AdminClient` com uma sessão da API key; o que λORM lê de um banco de dados (`structure`) e em que difere do
schema (`fetch`) ([Administração](Admin.md)).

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

[labs/python/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/11-pull): `pull` a partir da
aplicação: sua prévia (o diff do `lambdaORM.yaml`) e seu job; o gateway escreve o `lambdaORM.yaml` mantendo seus
comentários, e um `fetch` depois não encontra diferenças.

```python
preview = admin.preview("lab", "pull")
diff = preview.get("diff") or {}
print(f"pull will change the lambdaORM.yaml: +{diff.get('added', 0)} -{diff.get('removed', 0)} lines")
job = admin.command("lab", "pull")
```

## 12 Introspect {#introspect}

[labs/python/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/12-introspect):
`introspect` a partir da aplicação: as entidades dos dados de `countries.json` no schema, e suas tabelas.

```python
with open("countries.json") as file:
    request = {"data": json.load(file), "name": "Countries"}
preview = admin.preview("lab", "introspect", request)   # the diff, the rows, the sentences
job = admin.command("lab", "introspect", request)
```

## 13 Incorporate {#incorporate}

[labs/python/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/13-incorporate):
`incorporate`: o schema, as tabelas e os dados a partir de `countries.json`, e depois uma consulta com o cliente.

```python
job = admin.command("lab", "incorporate", request)
with connect("http://localhost:9291/lab", api_key=os.environ["LAB_API_KEY"]) as client:
    argentina = client.execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
                               {"name": "Argentina"})
```

Os labs de todos os clientes e do `dgw`: [Labs](../../labs/index.md).
