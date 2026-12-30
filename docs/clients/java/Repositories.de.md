# Repositories und typisierte Abfragen {#repositories}

Eine Abfrage als Text genügt für jedes Programm. Für eine Anwendung mit einem Modell schreibt `dgw build -l java` die
Klassen der Entitäten eines Schemas, ein Repository für jede und ihre Metamodelle; die Repositories führen die Abfragen
von λORM auf der Verbindung aus, und die Metamodelle schreiben diese Abfragen, wobei der Compiler jeden Namen prüft
([Repositories](../../usage/Repository.md), [Typisierte Abfragen](../../usage/TypedQueries.md)).

## dgw build -l java {#build}

[`dgw build`](../cli/Build.md) fragt das Gateway (seinen `management`-Port, mit einer Sitzung von `dgw login`)
nach dem Code der Domäne des Schemas in einer Sprache und schreibt ihn nach `--out`:

```sh
dgw build -l java --out src/main/java/countries/domain
ls src/main/java/countries/domain
```

```text
Country.java  CountryRepository.java  QCountry.java  QState.java  State.java  StateRepository.java
```

| Was es schreibt | |
| --- | --- |
| `Country.java`, `State.java` | eine Klasse pro Entität: ihre Eigenschaften und Relationen, mit Gettern und Settern, die das Objekt zurückgeben (`new Country().setName("Argentina").setIso3("ARG")`); die Werte der Enums als Konstanten. Bei jedem Build neu geschrieben |
| `CountryRepository.java`, `StateRepository.java` | ein Repository pro Entität, ein `Repository<Country>` des Clients: `new CountryRepository(client)`. Einmal geschrieben gehört es Ihnen: ein Build ersetzt es nicht |
| `QCountry.java`, `QState.java` | das Metamodell jeder Entität (Gateway ≥ 9.6), für die typisierten Abfragen |

| Flag | |
| --- | --- |
| `-l java` | die Sprache (`kotlin` für [Kotlin](Kotlin.md)) |
| `--out <folder>` | wohin es die Dateien schreibt |
| `--namespace com.acme.shop` | das Paket; standardmäßig das von `paths.domain` des Schemas (`countries/domain` ist `countries.domain`) |
| `-m`, `-r` | nur das Modell, nur die Repositories (beides, wenn keins angegeben ist) |
| `--jpa` | die Klassen mit den Annotationen von JPA, für die [JPA-Provider](Jpa.md) (keine Repositories) |
| `--view shop.seller` | die Domäne einer View: nur die Entitäten und Eigenschaften, die diese Rolle sieht |
| `--write` | legt den Code auch im Workspace des Gateways ab |

Der [Admin-Client](Admin.md#build) tut dasselbe aus einem Programm: `admin.build(schema, request)`.

## Repository {#repository}

`Repository<T>` ist das Repository einer Entität auf einer Verbindung: die Methoden des Repositorys von λORM, jede eine
Abfrage, die das Gateway mit den Berechtigungen der Anmeldedaten ausführt, ihre Zeilen in `T` gelesen. Das erzeugte
`CountryRepository` ist eines; ohne `dgw build` legen Sie es selbst an:

```java
Repository<Country> countries = new Repository<>(client, "Countries", Country.class);
Repository<Country> asSeller = new Repository<>(client, "Countries", Country.class, RepositoryOptions.view("shop.seller"));
```

`RepositoryOptions(stage, view)` sagt, wo seine Abfragen laufen; `RepositoryOptions.none()` (der Standard) sind Stage
und View der Verbindung, `RepositoryOptions.view(view)` eine View des Schemas.

| Methode | Antwortet | |
| --- | --- | --- |
| `insert(entity)`, `insert(entity, include)` | `JsonNode` (ihre Schlüssel) | fügt eine Entität ein; mit `include` (`"p => p.states"`) auch ihre Relationen |
| `bulkInsert(entities)`, `bulkInsert(entities, include)` | `JsonNode` | fügt mehrere ein |
| `update(entity)`, `update(entity, include)` | `long` (Zeilen) | aktualisiert eine Entität über ihren Schlüssel |
| `merge(entity)` | `long` | aktualisiert oder fügt ein |
| `upsert(entity)` | `long` | fügt ein oder aktualisiert |
| `delete(entity)`, `delete(entity, include)` | `long` | löscht eine Entität über ihren Schlüssel, mit ihren Relationen |
| `bulkDelete(entities)`, `bulkDelete(entities, include)` | `long` | löscht mehrere über ihre Schlüssel; antwortet die Anzahl der gelöschten Zeilen (Gateway ≥ 9.38.7) |
| `bulkMerge(entities)` | `JsonNode` | aktualisiert oder fügt mehrere ein |
| `list()` | `List<T>` | alle Entitäten |
| `execute(query, data)` | `JsonNode` | eine Abfrage der Entität, nach ihrem Namen angegeben: `".filter(p => p.id == id)"` |
| `query()` | `Query<T>` | eine Abfrage nach ihren Klauseln ([unten](#query)) |
| `query(QCountry::new)` | `TypedQuery<T, QCountry>` | eine typisierte Abfrage ([unten](#typed)) |
| `name()`, `client()`, `type()` | | die Entität, die Verbindung, die Klasse |

```java
CountryRepository countries = new CountryRepository(client);
Country argentina = new Country().setName("Argentina").setIso3("ARG")
	.setStates(List.of(new State().setId(1L).setName("Bs As"), new State().setId(2L).setName("Cordoba")));
countries.insert(argentina, "p => p.states");
argentina.setName("Argentine Republic");
countries.update(argentina);
countries.delete(argentina, "p => p.states");
```

## Abfragen nach ihren Klauseln {#query}

`repository.query()` baut eine Abfrage der Entität nach ihren Klauseln, als Texte von λORM, in der Reihenfolge von
λORM: `filter`, `include`, `having`, `map`, `sort`, `page`. Sie läuft mit einer Aktion.

| `Query<T>` | |
| --- | --- |
| `.filter("p => p.region == region")` | behält die Zeilen eines Prädikats |
| `.include("p => p.states")`, `.include("p => [p.states, p.region]")` | bringt Relationen; eine Relation mit eigenen Klauseln: `"p => p.states.filter(s => s.name.startsWith('B'))"` |
| `.having("p => count(1) > 1")` | filtert die Gruppen eines Map mit Aggregaten |
| `.map("p => { name: p.name, count: count(1) }")` | was jede Zeile antwortet |
| `.sort("p => p.name")`, `.sort("p => [p.region, desc(p.name)]")` | ordnet die Zeilen |
| `.page(page, records)` | eine Seite, ab 1 |
| `.text()` | die Abfrage von λORM, die sie ausführt (`Countries.filter(p => p.iso3 == iso3).include(p => p.states)`) |
| `.actionText("deleteAll()")` | die Abfrage einer Aktion mit diesen Klauseln |

| Aktion | Antwortet | |
| --- | --- | --- |
| `.list(data)` | `List<T>` | die Zeilen, in `T` gelesen |
| `.first(data)` | `T` oder null | die erste Zeile |
| `.execute(data)` | `JsonNode` | das Ergebnis, wie es kommt (ein `map` antwortet andere Formen als `T`) |
| `.execute(data, Row[].class)` | `R` | das Ergebnis in eine Klasse gelesen: die Form ihres `map` |
| `.deleteAll(data)` | `long` | löscht die Zeilen ihres Filters |
| `.updateAll("p => { name: concat(p.name, '!') }", data)` | `long` | setzt Werte in den Zeilen ihres Filters |
| `.insert(entity)`, `.bulkInsert(entities)` | `JsonNode` | fügt mit den Relationen ihres `include` ein |

`data` enthält ihre Variablen (eine Map, ein Record, ein POJO oder null).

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

## Typisierte Abfragen {#typed}

`repository.query(QCountry::new)` baut dieselbe Abfrage mit dem Metamodell der Entität: ein Java-Lambda statt eines
Textes, vom Compiler geprüft. Sie schreibt denselben Text von λORM, und jeder Wert, auf den sie trifft, geht als
Variable (`_v1`, `_v2`…) in die Daten der Abfrage, nie in ihren Text.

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
| `.filter(p -> condition)` | behält die Zeilen einer Bedingung |
| `.include(p -> p.customer())`, `.include(p -> Many.of(p.customer(), p.details()))` | bringt Relationen; eine Liste mit eigenen Klauseln: `p -> p.details().filter(…).include(d -> d.product())` |
| `.having(p -> Fn.count().gt(1))` | filtert die Gruppen eines Map |
| `.map(p -> Projection.of("name", p.name).and("total", p.price.sum()))` | was jede Zeile antwortet |
| `.sort(p -> p.name)`, `.sort(p -> p.name.desc())`, `.sort(p -> Many.of(p.region, p.name.desc()))` | ordnet die Zeilen |
| `.page(page, records)` | eine Seite, ab 1 |
| `.text()`, `.values()`, `.data(other)` | die Abfrage von λORM, ihre Werte nach Variablen, die Daten, mit denen sie läuft |
| `.list()`, `.list(Row.class)`, `.first()` | die Zeilen in `T` oder in eine Klasse, die erste Zeile oder null |
| `.execute()`, `.execute(data)` | das Ergebnis als JSON; `data` mit weiteren Variablen (`Var.of("name")`) |
| `.deleteAll()` | löscht die Zeilen ihres Filters (ohne Filter alle) |
| `.updateAll(p -> Projection.of("price", Fn.value(price)))` | setzt Werte in den Zeilen ihres Filters |

### Die Ausdrücke {#expressions}

Das Metamodell (`io.github.lambdaorm.gateway.query`) hat nur die Ausdrücke von λORM, nach dem Typ jeder Eigenschaft:

| Typ | Ausdrücke |
| --- | --- |
| Jeder (`Expr`) | `eq`, `ne`, `isNull`, `isNotNull`, `in(collection)`, `in(Var)`, `count()`, `nvl(other)`, `asc()`, `desc()` |
| Vergleichbar | `gt`, `ge`, `lt`, `le`, `between(from, to)`, `max()`, `min()` |
| Text (`StringExpr`) | `like`, `startsWith`, `includes`, `upper`, `lower`, `trim`, `substr(from, length)`, `concat(…)` |
| Zahl (`NumberExpr`) | `plus`, `minus`, `times`, `div`, `sum`, `avg`, `round(decimals)`, `abs`, `ceil`, `floor` |
| Datum (`DateExpr`) | `year`, `month`, `day`, `addDay(n)`, `addMonth(n)`, `dayDiff(other)` |
| Bedingung | `and`, `or`, `not`; `Condition.all(…)`, `Condition.any(…)` |
| Funktionen (`Fn`) | `Fn.count()`, `Fn.today()`, `Fn.now()`, `Fn.value(v)` |
| Weitere | `Var.of("name")` (eine Variable der Daten, die `execute(data)` bekommt), `Projection.of(name, expr).and(…)`, `Many.of(…)` |

Eine Relation zu einem ist eine Methode, die das Metamodell ihrer Entität gibt (`p.category().name`); eine Relation
zu vielen ist ein `ListPath` mit eigenem `filter`, `map`, `sort` und `include`. Eine boolesche Eigenschaft ist eine
`Condition`. Eine Eigenschaft eines Typs ohne eigene Operationen (json, vector, point) wird mit `eq`, `ne`, `isNull`
verglichen.

```java
var expensive = products.query(QProduct::new)
	.filter(p -> p.price.gt(minPrice).and(p.category().name.eq("Beverages")))
	.include(p -> p.category())
	.sort(p -> Many.of(p.category().name, p.price.desc()))
	.page(1, 20)
	.list();
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…
```

Ohne `dgw build` ist ein Metamodell eine Klasse, die Sie selbst schreiben können:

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

[01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) (das Modell von `dgw build`),
[03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository),
[04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) und
[06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query): [Labs](Labs.md).
