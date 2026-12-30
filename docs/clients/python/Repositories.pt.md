# Repositórios e consultas tipadas {#repositories}

Um repositório é a entidade de um schema como uma classe do programa: suas linhas feitas no modelo, suas escritas por
métodos, suas consultas montadas por cláusulas. Cada método é uma consulta de λORM que o gateway executa com as
permissões da credencial ([Repositório](../../usage/Repository.md)).

## O código de um schema: dgw build {#build}

[`dgw build -l python`](../cli/index.md) pede ao gateway o código do domínio do schema (gateway ≥ 9.6) e o escreve
numa pasta, um pacote Python:

```sh
dgw build -l python --out domain
```

```text
country_repository.py  __init__.py  model.py  state_repository.py
```

| Arquivo | O que tem |
| --- | --- |
| `model.py` | uma dataclass por entidade (`Country`, `State`), com `from_json` e `to_json` para os nomes do JSON; e o metamodelo de cada entidade (`Countries`, `States`): suas propriedades e relações, para as [consultas tipadas](#typed) |
| `<entity>_repository.py` | um repositório por entidade, um `Repository` do cliente que faz um `Country` de cada linha: `CountryRepository(client)` |
| `__init__.py` | exporta tudo: `from domain import Country, Countries, CountryRepository` |

| Flag | |
| --- | --- |
| `--out <pasta>` | a pasta desta máquina para onde vão os arquivos |
| `-m`, `-r` | só o modelo, ou só os repositórios (os dois quando nenhum é dado) |
| `--view <view.role>` | o domínio que esse papel vê |
| `--all-roles` | cada papel de `--view` na sua pasta |
| `--write` | também o escreve no workspace do schema |

O modelo e o `__init__.py` são reescritos a cada build: rode-o de novo quando o schema muda. Um repositório é seu uma
vez escrito: adicione a ele seus próprios métodos. O mesmo a partir de um programa: [`AdminClient.build`](Admin.md#build).

```python
from domain import Country, State

country = Country(name="Argentina", iso3="ARG", states=[State(id=1, name="Bs As"), State(id=2, name="Cordoba")])
rows = gw.execute("Countries.include(p => p.states)")
countries = [Country.from_json(row) for row in rows]   # or factory=Country.from_json
```

## Repository {#repository}

```python
Repository(client, name: str, *, stage="", view="", factory=None)
```

`name` é o nome da entidade no domínio (`"Countries"`); `stage` e `view` dizem onde rodam suas consultas (vazios: os
da conexão); `factory` faz um objeto de cada linha (`Country.from_json`, `lambda row: Country(**row)`): sem ele as
linhas são dicts. Uma entidade dada a uma escrita pode ser um dict ou uma dataclass. Um repositório gerado é um destes
com sua entidade e seu factory fixados.

```python
from lambdaorm_gateway import Repository

countries = CountryRepository(client)
in_test = Repository(client, "Countries", stage="test", factory=Country.from_json)
```

| Método | Responde |
| --- | --- |
| `insert(entity, *include)` | insere uma entidade, com as relações dos includes dados depois: o que λORM responde (suas chaves) |
| `bulk_insert(entities, *include)` | insere várias |
| `update(entity, *include)` | `int`: atualiza uma entidade pela chave, as linhas |
| `merge(entity, *include)` | `int`: atualiza ou insere |
| `upsert(entity, *include)` | `int`: insere ou atualiza |
| `delete(entity, *include)` | `int`: apaga uma entidade pela chave |
| `bulk_delete(entities, *include)`, `bulk_merge(entities, *include)` | apaga, ou mescla, várias; `bulk_delete` responde o número de linhas apagadas (`int`; gateway ≥ 9.38.7) |
| `list(data)` | todas as entidades |
| `execute(query, data, factory=)` | executa uma consulta dada depois do nome da entidade: `.filter(p => p.id == id)` |
| `query()` | uma [consulta por suas cláusulas](#query) |
| `run(q, data, factory=)`, `fetch(q, data)`, `count(q, data)` | uma [consulta tipada](#typed): seu resultado, suas linhas, as linhas de uma escrita |

`include` é o texto de um include de λORM: `"p => p.states"`, `"p => [p.states, p.region]"`.

```python
country = Country(name="Argentina", iso3="ARG", states=[State(id=1, name="Bs As"), State(id=2, name="Cordoba")])
countries.insert(country, "p => p.states")

country.name = "Argentina!"
countries.update(country)
countries.delete(country, "p => p.states")
```

## Uma consulta por suas cláusulas {#query}

`repository.query()` monta uma `Query`, uma consulta da entidade por suas cláusulas como textos de λORM, na ordem de
λORM: filter, include, having, map, sort, page.

| Cláusula | |
| --- | --- |
| `filter(predicate)` | mantém as linhas de um predicado: `"p => p.region == region"` |
| `include(relations)` | traz relações: `"p => p.states"`, `"p => [p.states, p.region]"` |
| `having(predicate)` | filtra os grupos de um `map` com agregados |
| `map(projection)` | o que cada linha responde: `"p => { name: p.name, count: count(1) }"` |
| `sort(order)` | ordena as linhas: `"p => p.name"`, `"p => [p.region, desc(p.name)]"` |
| `page(page, records)` | uma página das linhas, a partir de 1 |

| Ação | Responde |
| --- | --- |
| `list(data)` | suas linhas, feitas pelo factory do repositório |
| `first(data)` | a primeira linha, ou `None` |
| `execute(data, factory=)` | seu resultado como vem (um `map` responde sua própria forma) |
| `delete_all(data)` | `int`: apaga as linhas do seu `filter` |
| `update_all(set, data)` | `int`: põe `set` (`"p => { name: concat(p.name, '!') }"`) nas linhas do seu `filter` |
| `insert(entity)`, `bulk_insert(entities)` | insere com as relações do seu `include` |

`text()` é a consulta de λORM que executa.

```python
query = (countries.query()
         .filter("p => p.name.startsWith(letter)")
         .map("p => { country: p.name, code: p.iso3 }")
         .sort("p => p.country"))
print(query.text())
for row in query.execute({"letter": "A"}):
    print(row["code"], row["country"])

first = (countries.query()
         .filter("p => p.name.startsWith(letter)")
         .include("p => p.states.filter(s => s.name.startsWith(letter))")
         .first({"letter": "B"}))

countries.query().include("p => p.states").bulk_insert(data)
page = countries.query().sort("p => p.name").page(1, 20).list()
deleted = countries.query().filter("p => p.region == region").delete_all({"region": "Antarctic"})
```

## Consultas tipadas {#typed}

`lambdaorm_gateway.typed` escreve as consultas de λORM com Python, como o SQLAlchemy: o metamodelo de cada entidade (as
classes de `model.py`), os operadores do Python e as funções de λORM em `func`. Os valores que uma consulta encontra
vão para seus dados como variáveis (`_v1`, `_v2`…), nunca para seu texto; `var("name")` é uma variável dos seus dados
([Consultas tipadas](../../usage/TypedQueries.md)).

```python
from lambdaorm_gateway.typed import func, query, select, var

from domain import Orders, OrdersDetails, ProductRepository, Products

products = ProductRepository(client)
q = (query(Products)
     .filter((Products.price > var("min")) & Products.category.name.starts_with("C"))
     .include(Products.category)
     .sort(Products.price.desc())
     .page(1, 3))
# Products.filter(p => ((p.price > min) && startsWith(p.category.name, _v1))).include(p => p.category)...
for product in products.fetch(q, {"min": 20}):   # Product, the dataclass of model.py
    print(product.name, product.category.name)

totals = (query(Products)
          .map(select(category=Products.category.name, products=func.count(Products.id)))
          .having(func.count(Products.id) > 10))
rows = products.run(totals)                      # dicts: a map answers its own shape

details = query(Orders).include(
    Orders.details.filter(OrdersDetails.quantity >= 10).include(OrdersDetails.product))
```

`repository.run(q, data)` responde o resultado como vem (ou feito por `factory=`), `fetch` suas linhas (feitas pelo
factory do repositório) e `count` as linhas de uma escrita. `q.build()` dá seu texto e seus valores; `q.text` seu
texto.

### As cláusulas e as escritas {#clauses}

| `query(Entity)` | |
| --- | --- |
| `filter(condition)`, `having(condition)` | `.filter(p => …)`, `.having(p => …)` |
| `map(select(…))`, `map(expr)` | `.map(p => {…})` ou `.map(p => <expressão>)` |
| `distinct(select(…))` | `.distinct(p => {…})` |
| `include(*relations)` | uma ou várias relações, uma relação com suas próprias cláusulas |
| `sort(*orders)` | uma ou várias ordens: `Products.price.desc()`, `Products.name` |
| `page(page, records)`, `first()`, `last()` | uma página, a primeira, a última |

| Escrita | Consulta de λORM |
| --- | --- |
| `insert(Countries)`, `bulk_insert(Countries)` | `Countries.insert()`, `Countries.bulkInsert()`: a entidade, ou a lista, dos dados |
| `update(Countries)`, `update(Countries, select(…))` | `Countries.update()` pela chave dos dados, ou com valores e um filtro |
| `update_all(Countries, select(…))` | `Countries.updateAll({…})`: todas as linhas, ou as do seu filtro |
| `delete(Countries)`, `delete_all(Countries)` | `Countries.delete()` pela chave, `Countries.deleteAll()`: todas as linhas, ou as do seu filtro |

```python
from lambdaorm_gateway.typed import delete_all, update_all, select

countries.count(delete_all(Countries).filter(Countries.region == "Antarctic"))
products.count(update_all(Products, select(discontinued=True)).filter(Products.price < 1))
```

### O metamodelo {#metamodel}

`model.py` tem uma classe por entidade sobre `Entity`: cada propriedade um `Field` do seu tipo, cada relação uma
`Relation`.

```python
from lambdaorm_gateway.typed import Entity, Number, Relation, Text

class Countries(Entity):
    __entity__ = "Countries"
    iso3 = Text("iso3")
    name = Text("name")
    states = Relation("states", "States")
```

| Field | Tipo da propriedade |
| --- | --- |
| `Text` | `string` |
| `Number` | `integer`, `decimal` |
| `Date` | `date`, `dateTime` |
| `Bool` | `boolean`: uma condição em si |
| `Value` | outros (json, vetores, pontos) |

Uma `Relation` chega aos campos da sua entidade (`Products.category.name` é `p.category.name`), e com `filter`, `map`,
`sort` e `include` é um include com suas próprias cláusulas.

### Expressões {#expressions}

| | |
| --- | --- |
| `== != > >= < <=` | comparações (com `None`: `is_null`, `is_not_null`) |
| `&`, `\|`, `~` | e, ou, não, entre parênteses: `(a > 1) & (b < 2)`. `and`, `or` e `not` não se aplicam a uma expressão (o Python não deixa sobrecarregá-los) |
| `+ - * /` | aritmética |
| `is_null()`, `is_not_null()`, `in_(values)`, `between(low, high)`, `nvl(other)` | |
| `like(pattern)`, `starts_with(text)`, `ends_with(text)`, `includes(text)`, `upper()`, `lower()` | de textos |
| `asc()`, `desc()` | as ordens de `sort` |
| `var("name")` | uma variável dos dados dados a `run`, `fetch`, `count` |
| `select(field, …, name=expr)` | o que um `map` responde: campos pelos seus nomes, expressões com um nome |

`func` tem as funções de λORM, e só elas (outro nome lança `AttributeError`):

| | `func.` |
| --- | --- |
| agregados | `count`, `sum`, `avg`, `max`, `min` |
| datas | `year`, `month`, `day`, `weekday`, `hour`, `today`, `now`, `add_day`, `add_month`, `add_year`, `day_diff`, `date_to_string` |
| textos | `upper`, `lower`, `concat`, `substr`, `trim`, `replace`, `lpad`, `rpad`, `str_count` |
| números | `round`, `abs`, `ceil`, `floor`, `trunc`, `to_number` |
| nulos | `nvl`, `is_null`, `is_not_null` |
| json, vetores, lugares | `json_has`, `json_set`, `cosine_distance`, `l2_distance`, `inner_product`, `point`, `distance`, `within`, `inside` |

As funções de λORM: [Operadores e funções](../../queries/operatorsAndFunctions/OperatorsAndFunctions.md).
