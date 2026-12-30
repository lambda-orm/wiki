# Repositories und typisierte Abfragen {#repositories}

Ein Repository ist die Entität eines Schemas als Klasse des Programms: ihre Zeilen ins Modell gebracht, ihre
Schreibvorgänge als Methoden, ihre Abfragen aus Klauseln gebaut. Jede Methode ist eine Abfrage von λORM, die das
Gateway mit den Berechtigungen der Anmeldedaten ausführt ([Repository](../../usage/Repository.md)).

## Der Code eines Schemas: dgw build {#build}

[`dgw build -l python`](../cli/index.md) fragt das Gateway nach dem Code der Domäne des Schemas (Gateway ≥ 9.6) und
schreibt ihn in einen Ordner, ein Python-Paket:

```sh
dgw build -l python --out domain
```

```text
country_repository.py  __init__.py  model.py  state_repository.py
```

| Datei | Inhalt |
| --- | --- |
| `model.py` | eine Dataclass pro Entität (`Country`, `State`), mit `from_json` und `to_json` für die Namen des JSON; und das Metamodell jeder Entität (`Countries`, `States`): ihre Eigenschaften und Relationen, für die [typisierten Abfragen](#typed) |
| `<entity>_repository.py` | ein Repository pro Entität, ein `Repository` des Clients, das aus jeder Zeile ein `Country` macht: `CountryRepository(client)` |
| `__init__.py` | exportiert alles: `from domain import Country, Countries, CountryRepository` |

| Flag | |
| --- | --- |
| `--out <Ordner>` | der Ordner dieser Maschine, in den die Dateien kommen |
| `-m`, `-r` | nur das Modell oder nur die Repositories (beides, wenn keines angegeben ist) |
| `--view <view.role>` | die Domäne, die diese Rolle sieht |
| `--all-roles` | jede Rolle von `--view` in ihrem Ordner |
| `--write` | schreibt es auch in den Workspace des Schemas |

Das Modell und `__init__.py` werden bei jedem Build neu geschrieben: Führen Sie ihn erneut aus, wenn sich das Schema
ändert. Ein Repository gehört Ihnen, sobald es geschrieben ist: Fügen Sie eigene Methoden hinzu. Dasselbe aus einem
Programm: [`AdminClient.build`](Admin.md#build).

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

`name` ist der Name der Entität in der Domäne (`"Countries"`); `stage` und `view` sagen, wo ihre Abfragen laufen
(leer: die der Verbindung); `factory` macht aus jeder Zeile ein Objekt (`Country.from_json`,
`lambda row: Country(**row)`): ohne sie sind die Zeilen Dicts. Eine Entität für einen Schreibvorgang kann ein Dict oder
eine Dataclass sein. Ein generiertes Repository ist eines davon mit festgelegter Entität und Factory.

```python
from lambdaorm_gateway import Repository

countries = CountryRepository(client)
in_test = Repository(client, "Countries", stage="test", factory=Country.from_json)
```

| Methode | Antwortet |
| --- | --- |
| `insert(entity, *include)` | fügt eine Entität ein, mit den Relationen der danach angegebenen Includes: was λORM antwortet (ihre Schlüssel) |
| `bulk_insert(entities, *include)` | fügt mehrere ein |
| `update(entity, *include)` | `int`: aktualisiert eine Entität über ihren Schlüssel, die Zeilen |
| `merge(entity, *include)` | `int`: aktualisiert oder fügt ein |
| `upsert(entity, *include)` | `int`: fügt ein oder aktualisiert |
| `delete(entity, *include)` | `int`: löscht eine Entität über ihren Schlüssel |
| `bulk_delete(entities, *include)`, `bulk_merge(entities, *include)` | löscht bzw. mergt mehrere; `bulk_delete` antwortet die Anzahl der gelöschten Zeilen (`int`; Gateway ≥ 9.38.7) |
| `list(data)` | alle Entitäten |
| `execute(query, data, factory=)` | führt eine Abfrage aus, die nach dem Namen der Entität folgt: `.filter(p => p.id == id)` |
| `query()` | eine [Abfrage über ihre Klauseln](#query) |
| `run(q, data, factory=)`, `fetch(q, data)`, `count(q, data)` | eine [typisierte Abfrage](#typed): ihr Ergebnis, ihre Zeilen, die Zeilen eines Schreibvorgangs |

`include` ist der Text eines Includes von λORM: `"p => p.states"`, `"p => [p.states, p.region]"`.

```python
country = Country(name="Argentina", iso3="ARG", states=[State(id=1, name="Bs As"), State(id=2, name="Cordoba")])
countries.insert(country, "p => p.states")

country.name = "Argentina!"
countries.update(country)
countries.delete(country, "p => p.states")
```

## Eine Abfrage über ihre Klauseln {#query}

`repository.query()` baut eine `Query`, eine Abfrage der Entität über ihre Klauseln als Texte von λORM, in der
Reihenfolge von λORM: filter, include, having, map, sort, page.

| Klausel | |
| --- | --- |
| `filter(predicate)` | behält die Zeilen eines Prädikats: `"p => p.region == region"` |
| `include(relations)` | holt Relationen: `"p => p.states"`, `"p => [p.states, p.region]"` |
| `having(predicate)` | filtert die Gruppen eines `map` mit Aggregaten |
| `map(projection)` | was jede Zeile antwortet: `"p => { name: p.name, count: count(1) }"` |
| `sort(order)` | sortiert die Zeilen: `"p => p.name"`, `"p => [p.region, desc(p.name)]"` |
| `page(page, records)` | eine Seite der Zeilen, ab 1 |

| Aktion | Antwortet |
| --- | --- |
| `list(data)` | ihre Zeilen, gemacht von der Factory des Repositorys |
| `first(data)` | die erste Zeile, oder `None` |
| `execute(data, factory=)` | ihr Ergebnis, wie es kommt (ein `map` antwortet seine eigene Form) |
| `delete_all(data)` | `int`: löscht die Zeilen ihres `filter` |
| `update_all(set, data)` | `int`: setzt `set` (`"p => { name: concat(p.name, '!') }"`) in den Zeilen ihres `filter` |
| `insert(entity)`, `bulk_insert(entities)` | fügt mit den Relationen ihres `include` ein |

`text()` ist die Abfrage von λORM, die sie ausführt.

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

## Typisierte Abfragen {#typed}

`lambdaorm_gateway.typed` schreibt die Abfragen von λORM mit Python, wie SQLAlchemy: das Metamodell jeder Entität (die
Klassen von `model.py`), die Operatoren von Python und die Funktionen von λORM in `func`. Die Werte, auf die eine
Abfrage trifft, gehen als Variablen (`_v1`, `_v2`…) in ihre Daten, nie in ihren Text; `var("name")` ist eine Variable
Ihrer Daten ([Typisierte Abfragen](../../usage/TypedQueries.md)).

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

`repository.run(q, data)` antwortet das Ergebnis, wie es kommt (oder von `factory=` gemacht), `fetch` ihre Zeilen (von
der Factory des Repositorys gemacht) und `count` die Zeilen eines Schreibvorgangs. `q.build()` liefert ihren Text und
ihre Werte; `q.text` ihren Text.

### Die Klauseln und die Schreibvorgänge {#clauses}

| `query(Entity)` | |
| --- | --- |
| `filter(condition)`, `having(condition)` | `.filter(p => …)`, `.having(p => …)` |
| `map(select(…))`, `map(expr)` | `.map(p => {…})` oder `.map(p => <Ausdruck>)` |
| `distinct(select(…))` | `.distinct(p => {…})` |
| `include(*relations)` | eine oder mehrere Relationen, eine Relation mit eigenen Klauseln |
| `sort(*orders)` | eine oder mehrere Sortierungen: `Products.price.desc()`, `Products.name` |
| `page(page, records)`, `first()`, `last()` | eine Seite, die erste, die letzte |

| Schreibvorgang | Abfrage von λORM |
| --- | --- |
| `insert(Countries)`, `bulk_insert(Countries)` | `Countries.insert()`, `Countries.bulkInsert()`: die Entität bzw. die Liste der Daten |
| `update(Countries)`, `update(Countries, select(…))` | `Countries.update()` über den Schlüssel der Daten, oder mit Werten und einem Filter |
| `update_all(Countries, select(…))` | `Countries.updateAll({…})`: alle Zeilen, oder die ihres Filters |
| `delete(Countries)`, `delete_all(Countries)` | `Countries.delete()` über den Schlüssel, `Countries.deleteAll()`: alle Zeilen, oder die ihres Filters |

```python
from lambdaorm_gateway.typed import delete_all, update_all, select

countries.count(delete_all(Countries).filter(Countries.region == "Antarctic"))
products.count(update_all(Products, select(discontinued=True)).filter(Products.price < 1))
```

### Das Metamodell {#metamodel}

`model.py` hat eine Klasse pro Entität auf `Entity`: jede Eigenschaft ein `Field` ihres Typs, jede Relation eine
`Relation`.

```python
from lambdaorm_gateway.typed import Entity, Number, Relation, Text

class Countries(Entity):
    __entity__ = "Countries"
    iso3 = Text("iso3")
    name = Text("name")
    states = Relation("states", "States")
```

| Field | Typ der Eigenschaft |
| --- | --- |
| `Text` | `string` |
| `Number` | `integer`, `decimal` |
| `Date` | `date`, `dateTime` |
| `Bool` | `boolean`: selbst eine Bedingung |
| `Value` | andere (json, Vektoren, Punkte) |

Eine `Relation` erreicht die Felder ihrer Entität (`Products.category.name` ist `p.category.name`), und mit `filter`,
`map`, `sort` und `include` ist sie ein Include mit eigenen Klauseln.

### Ausdrücke {#expressions}

| | |
| --- | --- |
| `== != > >= < <=` | Vergleiche (mit `None`: `is_null`, `is_not_null`) |
| `&`, `\|`, `~` | und, oder, nicht, in Klammern: `(a > 1) & (b < 2)`. `and`, `or` und `not` gelten nicht für einen Ausdruck (Python lässt sie nicht überladen) |
| `+ - * /` | Arithmetik |
| `is_null()`, `is_not_null()`, `in_(values)`, `between(low, high)`, `nvl(other)` | |
| `like(pattern)`, `starts_with(text)`, `ends_with(text)`, `includes(text)`, `upper()`, `lower()` | von Texten |
| `asc()`, `desc()` | die Sortierungen von `sort` |
| `var("name")` | eine Variable der Daten, die `run`, `fetch`, `count` übergeben werden |
| `select(field, …, name=expr)` | was ein `map` antwortet: Felder über ihre Namen, Ausdrücke mit einem Namen |

`func` hat die Funktionen von λORM, und nur diese (ein anderer Name wirft `AttributeError`):

| | `func.` |
| --- | --- |
| Aggregate | `count`, `sum`, `avg`, `max`, `min` |
| Datumswerte | `year`, `month`, `day`, `weekday`, `hour`, `today`, `now`, `add_day`, `add_month`, `add_year`, `day_diff`, `date_to_string` |
| Texte | `upper`, `lower`, `concat`, `substr`, `trim`, `replace`, `lpad`, `rpad`, `str_count` |
| Zahlen | `round`, `abs`, `ceil`, `floor`, `trunc`, `to_number` |
| Nullwerte | `nvl`, `is_null`, `is_not_null` |
| JSON, Vektoren, Orte | `json_has`, `json_set`, `cosine_distance`, `l2_distance`, `inner_product`, `point`, `distance`, `within`, `inside` |

Die Funktionen von λORM: [Operatoren und Funktionen](../../queries/operatorsAndFunctions/OperatorsAndFunctions.md).
