# Repositories and typed queries {#repositories}

A query as text is enough for any program. For an application with a model, `dgw build -l java` writes the classes of
the entities of a schema, a repository for each one and their metamodels; the repositories run the queries of λORM on
the connection, and the metamodels write those queries with the compiler checking every name
([Repositories](../../usage/Repository.md), [Typed queries](../../usage/TypedQueries.md)).

## dgw build -l java {#build}

[`dgw build`](../cli/Build.md) asks the gateway (its `management` port, with a session of `dgw login`) for the
code of the domain of the schema in a language, and writes it to `--out`:

```sh
dgw build -l java --out src/main/java/countries/domain
ls src/main/java/countries/domain
```

```text
Country.java  CountryRepository.java  QCountry.java  QState.java  State.java  StateRepository.java
```

| What it writes | |
| --- | --- |
| `Country.java`, `State.java` | a class per entity: its properties and relations, with getters and setters that return the object (`new Country().setName("Argentina").setIso3("ARG")`); the values of the enums as constants. Rewritten on each build |
| `CountryRepository.java`, `StateRepository.java` | a repository per entity, a `Repository<Country>` of the client: `new CountryRepository(client)`. Yours once written: a build doesn't replace it |
| `QCountry.java`, `QState.java` | the metamodel of each entity (gateway ≥ 9.6), for the typed queries |

| Flag | |
| --- | --- |
| `-l java` | the language (`kotlin` for [Kotlin](Kotlin.md)) |
| `--out <folder>` | where it writes the files |
| `--namespace com.acme.shop` | the package; by default the one of `paths.domain` of the schema (`countries/domain` is `countries.domain`) |
| `-m`, `-r` | only the model, only the repositories (both when neither is given) |
| `--jpa` | the classes with the annotations of JPA, for the [JPA providers](Jpa.md) (no repositories) |
| `--view shop.seller` | the domain of a view: only the entities and properties that role sees |
| `--write` | also leaves the code in the workspace of the gateway |

The [admin client](Admin.md#build) does the same from a program: `admin.build(schema, request)`.

## Repository {#repository}

`Repository<T>` is the repository of an entity on a connection: the methods of λORM's repository, each one a query the
gateway runs with the permissions of the credential, its rows read into `T`. The generated `CountryRepository` is one;
without `dgw build`, make it yourself:

```java
Repository<Country> countries = new Repository<>(client, "Countries", Country.class);
Repository<Country> asSeller = new Repository<>(client, "Countries", Country.class, RepositoryOptions.view("shop.seller"));
```

`RepositoryOptions(stage, view)` says where its queries run; `RepositoryOptions.none()` (the default) is the stage and
view of the connection, `RepositoryOptions.view(view)` a view of the schema.

| Method | Answers | |
| --- | --- | --- |
| `insert(entity)`, `insert(entity, include)` | `JsonNode` (its keys) | inserts an entity; with `include` (`"p => p.states"`), its relations too |
| `bulkInsert(entities)`, `bulkInsert(entities, include)` | `JsonNode` | inserts several |
| `update(entity)`, `update(entity, include)` | `long` (rows) | updates an entity by its key |
| `merge(entity)` | `long` | updates or inserts |
| `upsert(entity)` | `long` | inserts or updates |
| `delete(entity)`, `delete(entity, include)` | `long` | deletes an entity by its key, with its relations |
| `bulkDelete(entities)`, `bulkDelete(entities, include)` | `long` | deletes several by their keys; answers the number of rows deleted (gateway ≥ 9.38.7) |
| `bulkMerge(entities)` | `JsonNode` | updates or inserts several |
| `list()` | `List<T>` | every entity |
| `execute(query, data)` | `JsonNode` | a query of the entity given after its name: `".filter(p => p.id == id)"` |
| `query()` | `Query<T>` | a query by its clauses ([below](#query)) |
| `query(QCountry::new)` | `TypedQuery<T, QCountry>` | a typed query ([below](#typed)) |
| `name()`, `client()`, `type()` | | the entity, the connection, the class |

```java
CountryRepository countries = new CountryRepository(client);
Country argentina = new Country().setName("Argentina").setIso3("ARG")
	.setStates(List.of(new State().setId(1L).setName("Bs As"), new State().setId(2L).setName("Cordoba")));
countries.insert(argentina, "p => p.states");
argentina.setName("Argentine Republic");
countries.update(argentina);
countries.delete(argentina, "p => p.states");
```

## Queries by their clauses {#query}

`repository.query()` builds a query of the entity by its clauses, as texts of λORM, in the order of λORM: `filter`,
`include`, `having`, `map`, `sort`, `page`. It runs with an action.

| `Query<T>` | |
| --- | --- |
| `.filter("p => p.region == region")` | keeps the rows of a predicate |
| `.include("p => p.states")`, `.include("p => [p.states, p.region]")` | brings relations; a relation with its own clauses: `"p => p.states.filter(s => s.name.startsWith('B'))"` |
| `.having("p => count(1) > 1")` | filters the groups of a map with aggregates |
| `.map("p => { name: p.name, count: count(1) }")` | what each row answers |
| `.sort("p => p.name")`, `.sort("p => [p.region, desc(p.name)]")` | orders the rows |
| `.page(page, records)` | a page, from 1 |
| `.text()` | the query of λORM it runs (`Countries.filter(p => p.iso3 == iso3).include(p => p.states)`) |
| `.actionText("deleteAll()")` | the query of an action with these clauses |

| Action | Answers | |
| --- | --- | --- |
| `.list(data)` | `List<T>` | the rows, read into `T` |
| `.first(data)` | `T` or null | the first row |
| `.execute(data)` | `JsonNode` | the result as it comes (a `map` answers other shapes than `T`) |
| `.execute(data, Row[].class)` | `R` | the result read into a class: the shape of its `map` |
| `.deleteAll(data)` | `long` | deletes the rows of its filter |
| `.updateAll("p => { name: concat(p.name, '!') }", data)` | `long` | sets values in the rows of its filter |
| `.insert(entity)`, `.bulkInsert(entities)` | `JsonNode` | inserts with the relations of its `include` |

`data` holds its variables (a map, a record, a POJO, or null).

```java
record Row(String country, String code) {}

var query = countries.query()
	.filter("p => p.name.startsWith('A')")
	.map("p => { country: p.name, code: p.iso3 }")
	.sort("p => p.country");
System.out.println(query.text());
for (Row row : query.execute(null, Row[].class)) System.out.println(row.code() + " " + row.country());

Country first = countries.query()
	.filter("p => p.name.startsWith(letter)")
	.include("p => p.states.filter(s => s.name.startsWith('B'))")
	.sort("p => p.name")
	.first(Map.of("letter", "B"));

countries.query().include("p => p.states").bulkInsert(data);     // the countries with their states
long deleted = countries.query().filter("p => p.region == region").deleteAll(Map.of("region", "Antarctic"));
```

## Typed queries {#typed}

`repository.query(QCountry::new)` builds the same query with the metamodel of the entity: a lambda of Java instead of
a text, checked by the compiler. It writes the same text of λORM, and every value it meets goes to the data of the query
as a variable (`_v1`, `_v2`…), never into its text.

```java
var query = countries.query(QCountry::new)
	.filter(p -> p.name.startsWith("A"))
	.map(p -> Projection.of("country", p.name).and("code", p.iso3))
	.sort(p -> p.name);
System.out.println(query.text());     // Countries.filter(p => startsWith(p.name, _v1)).map(…).sort(…)
System.out.println(query.values());   // {_v1=A}
List<Row> rows = query.list(Row.class);

Country argentina = countries.query(QCountry::new)
	.filter(p -> p.iso3.eq("ARG"))
	.include(p -> p.states().filter(s -> s.name.startsWith("B")).sort(s -> s.name))
	.first();

record Total(String country, long states) {}
List<Total> many = states.query(QState::new)
	.having(s -> Fn.count().gt(30))
	.map(s -> Projection.of("country", s.country().name).and("states", Fn.count()))
	.sort(s -> s.country().name)
	.list(Total.class);
```

| `TypedQuery<T, M>` | |
| --- | --- |
| `.filter(p -> condition)` | keeps the rows of a condition |
| `.include(p -> p.customer())`, `.include(p -> Many.of(p.customer(), p.details()))` | brings relations; a list with its own clauses: `p -> p.details().filter(…).include(d -> d.product())` |
| `.having(p -> Fn.count().gt(1))` | filters the groups of a map |
| `.map(p -> Projection.of("name", p.name).and("total", p.price.sum()))` | what each row answers |
| `.sort(p -> p.name)`, `.sort(p -> p.name.desc())`, `.sort(p -> Many.of(p.region, p.name.desc()))` | orders the rows |
| `.page(page, records)` | a page, from 1 |
| `.text()`, `.values()`, `.data(other)` | the query of λORM, its values by their variables, the data it runs with |
| `.list()`, `.list(Row.class)`, `.first()` | the rows into `T` or into a class, the first row or null |
| `.execute()`, `.execute(data)` | the result as JSON; `data` with other variables (`Var.of("name")`) |
| `.deleteAll()` | deletes the rows of its filter (without one, all) |
| `.updateAll(p -> Projection.of("price", Fn.value(price)))` | sets values in the rows of its filter |

### The expressions {#expressions}

The metamodel (`io.github.lambdaorm.gateway.query`) has the expressions of λORM only, by the type of each property:

| Type | Expressions |
| --- | --- |
| Any (`Expr`) | `eq`, `ne`, `isNull`, `isNotNull`, `in(collection)`, `in(Var)`, `count()`, `nvl(other)`, `asc()`, `desc()` |
| Comparable | `gt`, `ge`, `lt`, `le`, `between(from, to)`, `max()`, `min()` |
| Text (`StringExpr`) | `like`, `startsWith`, `includes`, `upper`, `lower`, `trim`, `substr(from, length)`, `concat(…)` |
| Number (`NumberExpr`) | `plus`, `minus`, `times`, `div`, `sum`, `avg`, `round(decimals)`, `abs`, `ceil`, `floor` |
| Date (`DateExpr`) | `year`, `month`, `day`, `addDay(n)`, `addMonth(n)`, `dayDiff(other)` |
| Condition | `and`, `or`, `not`; `Condition.all(…)`, `Condition.any(…)` |
| Functions (`Fn`) | `Fn.count()`, `Fn.today()`, `Fn.now()`, `Fn.value(v)` |
| Others | `Var.of("name")` (a variable of the data given to `execute(data)`), `Projection.of(name, expr).and(…)`, `Many.of(…)` |

A relation to one is a method that gives the metamodel of its entity (`p.category().name`); a relation to many is a
`ListPath`, with its own `filter`, `map`, `sort` and `include`. A boolean property is a `Condition`. A property of a type without operations of its own
(json, vector, point) is compared with `eq`, `ne`, `isNull`.

```java
var expensive = products.query(QProduct::new)
	.filter(p -> p.price.gt(minPrice).and(p.category().name.eq("Beverages")))
	.include(p -> p.category())
	.sort(p -> Many.of(p.category().name, p.price.desc()))
	.page(1, 20)
	.list();
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…
```

Without `dgw build`, a metamodel is a class you can write:

```java
public final class QProduct extends EntityPath {
	public QProduct(String path) { super(path); }
	public final NumberExpr<Integer> id = number("id");
	public final StringExpr name = string("name");
	public final NumberExpr<BigDecimal> price = number("price");
	public QCategory category() { return one("category", QCategory::new); }
	public ListPath<QOrderDetail> details() { return many("details", QOrderDetail::new); }
}
```

## Labs {#labs}

[01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) (the model of `dgw build`),
[03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository),
[04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) and
[06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query): [Labs](Labs.md).
