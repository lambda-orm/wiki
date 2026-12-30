# Repositorios y consultas tipadas {#repositories}

Un repositorio es la entidad de un schema como una clase del programa: sus filas hechas en el modelo, sus escrituras
por métodos, sus consultas armadas por cláusulas. Cada método es una consulta de λORM que el gateway ejecuta con los
permisos de la credencial ([Repositorio](../../usage/Repository.md)).

## El código de un schema: dgw build {#build}

[`dgw build -l python`](../cli/index.md) le pide al gateway el código del dominio del schema (gateway ≥ 9.6) y lo
escribe en una carpeta, un paquete de Python:

```sh
dgw build -l python --out domain
```

```text
country_repository.py  __init__.py  model.py  state_repository.py
```

| Archivo | Qué tiene |
| --- | --- |
| `model.py` | una dataclass por entidad (`Country`, `State`), con `from_json` y `to_json` para los nombres del JSON; y el metamodelo de cada entidad (`Countries`, `States`): sus propiedades y relaciones, para las [consultas tipadas](#typed) |
| `<entity>_repository.py` | un repositorio por entidad, un `Repository` del cliente que hace un `Country` de cada fila: `CountryRepository(client)` |
| `__init__.py` | exporta todo: `from domain import Country, Countries, CountryRepository` |

| Flag | |
| --- | --- |
| `--out <carpeta>` | la carpeta de esta máquina donde van los archivos |
| `-m`, `-r` | solo el modelo, o solo los repositorios (los dos cuando no se da ninguno) |
| `--view <view.role>` | el dominio que ve ese rol |
| `--all-roles` | cada rol de `--view` en su carpeta |
| `--write` | también lo escribe en el workspace del schema |

El modelo y `__init__.py` se reescriben en cada build: vuelve a ejecutarlo cuando cambia el schema. Un repositorio es
tuyo una vez escrito: agrégale tus propios métodos. Lo mismo desde un programa: [`AdminClient.build`](Admin.md#build).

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

`name` es el nombre de la entidad en el dominio (`"Countries"`); `stage` y `view` dicen dónde corren sus consultas
(vacíos: los de la conexión); `factory` hace un objeto de cada fila (`Country.from_json`, `lambda row: Country(**row)`):
sin él las filas son dicts. Una entidad dada a una escritura puede ser un dict o una dataclass. Un repositorio generado
es uno de estos con su entidad y su factory fijados.

```python
from lambdaorm_gateway import Repository

countries = CountryRepository(client)
in_test = Repository(client, "Countries", stage="test", factory=Country.from_json)
```

| Método | Responde |
| --- | --- |
| `insert(entity, *include)` | inserta una entidad, con las relaciones de los includes dados después: lo que responde λORM (sus claves) |
| `bulk_insert(entities, *include)` | inserta varias |
| `update(entity, *include)` | `int`: actualiza una entidad por su clave, las filas |
| `merge(entity, *include)` | `int`: actualiza o inserta |
| `upsert(entity, *include)` | `int`: inserta o actualiza |
| `delete(entity, *include)` | `int`: borra una entidad por su clave |
| `bulk_delete(entities, *include)`, `bulk_merge(entities, *include)` | borra, o fusiona, varias; `bulk_delete` responde el número de filas borradas (`int`; gateway ≥ 9.38.7) |
| `list(data)` | todas las entidades |
| `execute(query, data, factory=)` | ejecuta una consulta dada después del nombre de la entidad: `.filter(p => p.id == id)` |
| `query()` | una [consulta por sus cláusulas](#query) |
| `run(q, data, factory=)`, `fetch(q, data)`, `count(q, data)` | una [consulta tipada](#typed): su resultado, sus filas, las filas de una escritura |

`include` es el texto de un include de λORM: `"p => p.states"`, `"p => [p.states, p.region]"`.

```python
country = Country(name="Argentina", iso3="ARG", states=[State(id=1, name="Bs As"), State(id=2, name="Cordoba")])
countries.insert(country, "p => p.states")

country.name = "Argentina!"
countries.update(country)
countries.delete(country, "p => p.states")
```

## Una consulta por sus cláusulas {#query}

`repository.query()` arma una `Query`, una consulta de la entidad por sus cláusulas como textos de λORM, en el orden
de λORM: filter, include, having, map, sort, page.

| Cláusula | |
| --- | --- |
| `filter(predicate)` | conserva las filas de un predicado: `"p => p.region == region"` |
| `include(relations)` | trae relaciones: `"p => p.states"`, `"p => [p.states, p.region]"` |
| `having(predicate)` | filtra los grupos de un `map` con agregados |
| `map(projection)` | lo que responde cada fila: `"p => { name: p.name, count: count(1) }"` |
| `sort(order)` | ordena las filas: `"p => p.name"`, `"p => [p.region, desc(p.name)]"` |
| `page(page, records)` | una página de las filas, desde 1 |

| Acción | Responde |
| --- | --- |
| `list(data)` | sus filas, hechas por el factory del repositorio |
| `first(data)` | la primera fila, o `None` |
| `execute(data, factory=)` | su resultado tal cual (un `map` responde su propia forma) |
| `delete_all(data)` | `int`: borra las filas de su `filter` |
| `update_all(set, data)` | `int`: pone `set` (`"p => { name: concat(p.name, '!') }"`) en las filas de su `filter` |
| `insert(entity)`, `bulk_insert(entities)` | inserta con las relaciones de su `include` |

`text()` es la consulta de λORM que ejecuta.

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

`lambdaorm_gateway.typed` escribe las consultas de λORM con Python, como SQLAlchemy: el metamodelo de cada entidad
(las clases de `model.py`), los operadores de Python y las funciones de λORM en `func`. Los valores que encuentra una
consulta van a sus datos como variables (`_v1`, `_v2`…), nunca a su texto; `var("name")` es una variable de tus datos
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

`repository.run(q, data)` responde el resultado tal cual (o hecho por `factory=`), `fetch` sus filas (hechas por el
factory del repositorio) y `count` las filas de una escritura. `q.build()` da su texto y sus valores; `q.text` su
texto.

### Las cláusulas y las escrituras {#clauses}

| `query(Entity)` | |
| --- | --- |
| `filter(condition)`, `having(condition)` | `.filter(p => …)`, `.having(p => …)` |
| `map(select(…))`, `map(expr)` | `.map(p => {…})` o `.map(p => <expresión>)` |
| `distinct(select(…))` | `.distinct(p => {…})` |
| `include(*relations)` | una o varias relaciones, una relación con sus propias cláusulas |
| `sort(*orders)` | uno o varios órdenes: `Products.price.desc()`, `Products.name` |
| `page(page, records)`, `first()`, `last()` | una página, la primera, la última |

| Escritura | Consulta de λORM |
| --- | --- |
| `insert(Countries)`, `bulk_insert(Countries)` | `Countries.insert()`, `Countries.bulkInsert()`: la entidad, o la lista, de los datos |
| `update(Countries)`, `update(Countries, select(…))` | `Countries.update()` por la clave de los datos, o con valores y un filtro |
| `update_all(Countries, select(…))` | `Countries.updateAll({…})`: todas las filas, o las de su filtro |
| `delete(Countries)`, `delete_all(Countries)` | `Countries.delete()` por la clave, `Countries.deleteAll()`: todas las filas, o las de su filtro |

```python
from lambdaorm_gateway.typed import delete_all, update_all, select

countries.count(delete_all(Countries).filter(Countries.region == "Antarctic"))
products.count(update_all(Products, select(discontinued=True)).filter(Products.price < 1))
```

### El metamodelo {#metamodel}

`model.py` tiene una clase por entidad sobre `Entity`: cada propiedad un `Field` de su tipo, cada relación una
`Relation`.

```python
from lambdaorm_gateway.typed import Entity, Number, Relation, Text

class Countries(Entity):
    __entity__ = "Countries"
    iso3 = Text("iso3")
    name = Text("name")
    states = Relation("states", "States")
```

| Field | Tipo de la propiedad |
| --- | --- |
| `Text` | `string` |
| `Number` | `integer`, `decimal` |
| `Date` | `date`, `dateTime` |
| `Bool` | `boolean`: una condición en sí |
| `Value` | otros (json, vectores, puntos) |

Una `Relation` llega a los campos de su entidad (`Products.category.name` es `p.category.name`), y con `filter`,
`map`, `sort` e `include` es un include con sus propias cláusulas.

### Expresiones {#expressions}

| | |
| --- | --- |
| `== != > >= < <=` | comparaciones (con `None`: `is_null`, `is_not_null`) |
| `&`, `\|`, `~` | y, o, no, entre paréntesis: `(a > 1) & (b < 2)`. `and`, `or` y `not` no se aplican a una expresión (Python no deja sobrecargarlos) |
| `+ - * /` | aritmética |
| `is_null()`, `is_not_null()`, `in_(values)`, `between(low, high)`, `nvl(other)` | |
| `like(pattern)`, `starts_with(text)`, `ends_with(text)`, `includes(text)`, `upper()`, `lower()` | de textos |
| `asc()`, `desc()` | los órdenes de `sort` |
| `var("name")` | una variable de los datos dados a `run`, `fetch`, `count` |
| `select(field, …, name=expr)` | lo que responde un `map`: campos por sus nombres, expresiones con un nombre |

`func` tiene las funciones de λORM, y solo ellas (otro nombre lanza `AttributeError`):

| | `func.` |
| --- | --- |
| agregados | `count`, `sum`, `avg`, `max`, `min` |
| fechas | `year`, `month`, `day`, `weekday`, `hour`, `today`, `now`, `add_day`, `add_month`, `add_year`, `day_diff`, `date_to_string` |
| textos | `upper`, `lower`, `concat`, `substr`, `trim`, `replace`, `lpad`, `rpad`, `str_count` |
| números | `round`, `abs`, `ceil`, `floor`, `trunc`, `to_number` |
| nulos | `nvl`, `is_null`, `is_not_null` |
| json, vectores, lugares | `json_has`, `json_set`, `cosine_distance`, `l2_distance`, `inner_product`, `point`, `distance`, `within`, `inside` |

Las funciones de λORM: [Operadores y funciones](../../queries/operatorsAndFunctions/OperatorsAndFunctions.md).
