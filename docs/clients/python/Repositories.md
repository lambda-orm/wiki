# Repositories and typed queries {#repositories}

A repository is the entity of a schema as a class of the program: its rows made into the model, its writes by
methods, its queries built by clauses. Each method is a query of λORM that the gateway runs with the permissions of
the credential ([Repository](../../usage/Repository.md)).

## The code of a schema: dgw build {#build}

[`dgw build -l python`](../cli/index.md) asks the gateway for the code of the domain of the schema (gateway ≥ 9.6)
and writes it in a folder, a package of Python:

```sh
dgw build -l python --out domain
```

```text
country_repository.py  __init__.py  model.py  state_repository.py
```

| File | What it has |
| --- | --- |
| `model.py` | a dataclass per entity (`Country`, `State`), with `from_json` and `to_json` for the names of the JSON; and the metamodel of each entity (`Countries`, `States`): its properties and relations, for the [typed queries](#typed) |
| `<entity>_repository.py` | a repository per entity, a `Repository` of the client that makes a `Country` of each row: `CountryRepository(client)` |
| `__init__.py` | exports all of it: `from domain import Country, Countries, CountryRepository` |

| Flag | |
| --- | --- |
| `--out <folder>` | the folder of this machine the files go to |
| `-m`, `-r` | only the model, or only the repositories (both when neither is given) |
| `--view <view.role>` | the domain that role sees |
| `--all-roles` | each role of `--view` in its folder |
| `--write` | also write it in the workspace of the schema |

The model and `__init__.py` are rewritten on each build: run it again when the schema changes. A repository is yours
once written: add your own methods to it. The same from a program: [`AdminClient.build`](Admin.md#build).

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

`name` is the name of the entity in the domain (`"Countries"`); `stage` and `view` say where its queries run (empty:
those of the connection); `factory` makes an object of each row (`Country.from_json`, `lambda row: Country(**row)`):
without it the rows are dicts. An entity given to a write may be a dict or a dataclass. A generated repository is one
of these with its entity and its factory set.

```python
from lambdaorm_gateway import Repository

countries = CountryRepository(client)
in_test = Repository(client, "Countries", stage="test", factory=Country.from_json)
```

| Method | Answers |
| --- | --- |
| `insert(entity, *include)` | inserts an entity, with the relations of the includes given after it: what λORM answers (its keys) |
| `bulk_insert(entities, *include)` | inserts several |
| `update(entity, *include)` | `int`: updates an entity by its key, the rows |
| `merge(entity, *include)` | `int`: updates or inserts |
| `upsert(entity, *include)` | `int`: inserts or updates |
| `delete(entity, *include)` | `int`: deletes an entity by its key |
| `bulk_delete(entities, *include)`, `bulk_merge(entities, *include)` | deletes, or merges, several; `bulk_delete` answers the number of rows deleted (`int`; gateway ≥ 9.38.7) |
| `list(data)` | every entity |
| `execute(query, data, factory=)` | runs a query given after the name of the entity: `.filter(p => p.id == id)` |
| `query()` | a [query by its clauses](#query) |
| `run(q, data, factory=)`, `fetch(q, data)`, `count(q, data)` | a [typed query](#typed): its result, its rows, the rows of a write |

`include` is the text of an include of λORM: `"p => p.states"`, `"p => [p.states, p.region]"`.

```python
country = Country(name="Argentina", iso3="ARG", states=[State(id=1, name="Bs As"), State(id=2, name="Cordoba")])
countries.insert(country, "p => p.states")

country.name = "Argentina!"
countries.update(country)
countries.delete(country, "p => p.states")
```

## A query by its clauses {#query}

`repository.query()` builds a `Query`, a query of the entity by its clauses as texts of λORM, in the order of λORM:
filter, include, having, map, sort, page.

| Clause | |
| --- | --- |
| `filter(predicate)` | keeps the rows of a predicate: `"p => p.region == region"` |
| `include(relations)` | brings relations: `"p => p.states"`, `"p => [p.states, p.region]"` |
| `having(predicate)` | filters the groups of a `map` with aggregates |
| `map(projection)` | what each row answers: `"p => { name: p.name, count: count(1) }"` |
| `sort(order)` | orders the rows: `"p => p.name"`, `"p => [p.region, desc(p.name)]"` |
| `page(page, records)` | a page of the rows, from 1 |

| Action | Answers |
| --- | --- |
| `list(data)` | its rows, made by the factory of the repository |
| `first(data)` | the first row, or `None` |
| `execute(data, factory=)` | its result as it comes (a `map` answers its own shape) |
| `delete_all(data)` | `int`: deletes the rows of its `filter` |
| `update_all(set, data)` | `int`: sets `set` (`"p => { name: concat(p.name, '!') }"`) in the rows of its `filter` |
| `insert(entity)`, `bulk_insert(entities)` | inserts with the relations of its `include` |

`text()` is the query of λORM it runs.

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

## Typed queries {#typed}

`lambdaorm_gateway.typed` writes the queries of λORM with Python, like SQLAlchemy: the metamodel of each entity (the
classes of `model.py`), the operators of Python and the functions of λORM in `func`. The values a query meets go to
its data as variables (`_v1`, `_v2`…), never into its text; `var("name")` is a variable of your data
([Typed queries](../../usage/TypedQueries.md)).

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

`repository.run(q, data)` answers the result as it comes (or made by `factory=`), `fetch` its rows (made by the
factory of the repository) and `count` the rows of a write. `q.build()` gives its text and its values; `q.text` its
text.

### The clauses and the writes {#clauses}

| `query(Entity)` | |
| --- | --- |
| `filter(condition)`, `having(condition)` | `.filter(p => …)`, `.having(p => …)` |
| `map(select(…))`, `map(expr)` | `.map(p => {…})` or `.map(p => <expression>)` |
| `distinct(select(…))` | `.distinct(p => {…})` |
| `include(*relations)` | one or several relations, a relation with its own clauses |
| `sort(*orders)` | one or several orders: `Products.price.desc()`, `Products.name` |
| `page(page, records)`, `first()`, `last()` | a page, the first, the last |

| Write | Query of λORM |
| --- | --- |
| `insert(Countries)`, `bulk_insert(Countries)` | `Countries.insert()`, `Countries.bulkInsert()`: the entity, or the list, of the data |
| `update(Countries)`, `update(Countries, select(…))` | `Countries.update()` by the key of the data, or with values and a filter |
| `update_all(Countries, select(…))` | `Countries.updateAll({…})`: every row, or those of its filter |
| `delete(Countries)`, `delete_all(Countries)` | `Countries.delete()` by the key, `Countries.deleteAll()`: every row, or those of its filter |

```python
from lambdaorm_gateway.typed import delete_all, update_all, select

countries.count(delete_all(Countries).filter(Countries.region == "Antarctic"))
products.count(update_all(Products, select(discontinued=True)).filter(Products.price < 1))
```

### The metamodel {#metamodel}

`model.py` has a class per entity on `Entity`: each property a `Field` of its type, each relation a `Relation`.

```python
from lambdaorm_gateway.typed import Entity, Number, Relation, Text

class Countries(Entity):
    __entity__ = "Countries"
    iso3 = Text("iso3")
    name = Text("name")
    states = Relation("states", "States")
```

| Field | Type of the property |
| --- | --- |
| `Text` | `string` |
| `Number` | `integer`, `decimal` |
| `Date` | `date`, `dateTime` |
| `Bool` | `boolean`: a condition itself |
| `Value` | others (json, vectors, points) |

A `Relation` reaches the fields of its entity (`Products.category.name` is `p.category.name`), and with `filter`,
`map`, `sort` and `include` it is an include with its own clauses.

### Expressions {#expressions}

| | |
| --- | --- |
| `== != > >= < <=` | comparisons (with `None`: `is_null`, `is_not_null`) |
| `&`, `\|`, `~` | and, or, not, between parentheses: `(a > 1) & (b < 2)`. `and`, `or` and `not` don't apply to an expression (Python can't overload them) |
| `+ - * /` | arithmetic |
| `is_null()`, `is_not_null()`, `in_(values)`, `between(low, high)`, `nvl(other)` | |
| `like(pattern)`, `starts_with(text)`, `ends_with(text)`, `includes(text)`, `upper()`, `lower()` | of texts |
| `asc()`, `desc()` | the orders of `sort` |
| `var("name")` | a variable of the data given to `run`, `fetch`, `count` |
| `select(field, …, name=expr)` | what a `map` answers: fields by their names, expressions with a name |

`func` has the functions of λORM, and only them (another name raises `AttributeError`):

| | `func.` |
| --- | --- |
| aggregates | `count`, `sum`, `avg`, `max`, `min` |
| dates | `year`, `month`, `day`, `weekday`, `hour`, `today`, `now`, `add_day`, `add_month`, `add_year`, `day_diff`, `date_to_string` |
| texts | `upper`, `lower`, `concat`, `substr`, `trim`, `replace`, `lpad`, `rpad`, `str_count` |
| numbers | `round`, `abs`, `ceil`, `floor`, `trunc`, `to_number` |
| nulls | `nvl`, `is_null`, `is_not_null` |
| json, vectors, places | `json_has`, `json_set`, `cosine_distance`, `l2_distance`, `inner_product`, `point`, `distance`, `within`, `inside` |

The functions of λORM: [Operators and functions](../../queries/operatorsAndFunctions/OperatorsAndFunctions.md).
