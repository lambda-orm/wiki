# Repositorios y consultas tipadas {#repositories}

Una consulta como texto basta para cualquier programa. Para una aplicación con un modelo, `dgw build -l java` escribe
las clases de las entidades de un esquema, un repositorio para cada una y sus metamodelos; los repositorios ejecutan
las consultas de λORM sobre la conexión, y los metamodelos escriben esas consultas con el compilador comprobando cada
nombre ([Repositorios](../../usage/Repository.md), [Consultas tipadas](../../usage/TypedQueries.md)).

## dgw build -l java {#build}

[`dgw build`](../cli/Build.md) pide al gateway (su puerto `management`, con una sesión de `dgw login`) el código
del dominio del esquema en un lenguaje, y lo escribe en `--out`:

```sh
dgw build -l java --out src/main/java/countries/domain
ls src/main/java/countries/domain
```

```text
Country.java  CountryRepository.java  QCountry.java  QState.java  State.java  StateRepository.java
```

| Lo que escribe | |
| --- | --- |
| `Country.java`, `State.java` | una clase por entidad: sus propiedades y relaciones, con getters y setters que devuelven el objeto (`new Country().setName("Argentina").setIso3("ARG")`); los valores de los enums como constantes. Se reescriben en cada build |
| `CountryRepository.java`, `StateRepository.java` | un repositorio por entidad, un `Repository<Country>` del cliente: `new CountryRepository(client)`. Tuyo una vez escrito: un build no lo reemplaza |
| `QCountry.java`, `QState.java` | el metamodelo de cada entidad (gateway ≥ 9.6), para las consultas tipadas |

| Flag | |
| --- | --- |
| `-l java` | el lenguaje (`kotlin` para [Kotlin](Kotlin.md)) |
| `--out <folder>` | dónde escribe los archivos |
| `--namespace com.acme.shop` | el paquete; por defecto el de `paths.domain` del esquema (`countries/domain` es `countries.domain`) |
| `-m`, `-r` | solo el modelo, solo los repositorios (ambos cuando no se da ninguno) |
| `--jpa` | las clases con las anotaciones de JPA, para los [proveedores JPA](Jpa.md) (sin repositorios) |
| `--view shop.seller` | el dominio de una vista: solo las entidades y propiedades que ve ese rol |
| `--write` | deja también el código en el workspace del gateway |

El [cliente de administración](Admin.md#build) hace lo mismo desde un programa: `admin.build(schema, request)`.

## Repository {#repository}

`Repository<T>` es el repositorio de una entidad sobre una conexión: los métodos del repositorio de λORM, cada uno una
consulta que el gateway ejecuta con los permisos de la credencial, sus filas leídas en `T`. El `CountryRepository`
generado es uno; sin `dgw build`, créalo tú:

```java
Repository<Country> countries = new Repository<>(client, "Countries", Country.class);
Repository<Country> asSeller = new Repository<>(client, "Countries", Country.class, RepositoryOptions.view("shop.seller"));
```

`RepositoryOptions(stage, view)` dice dónde corren sus consultas; `RepositoryOptions.none()` (por defecto) es el stage
y la vista de la conexión, `RepositoryOptions.view(view)` una vista del esquema.

| Método | Responde | |
| --- | --- | --- |
| `insert(entity)`, `insert(entity, include)` | `JsonNode` (sus claves) | inserta una entidad; con `include` (`"p => p.states"`), también sus relaciones |
| `bulkInsert(entities)`, `bulkInsert(entities, include)` | `JsonNode` | inserta varias |
| `update(entity)`, `update(entity, include)` | `long` (filas) | actualiza una entidad por su clave |
| `merge(entity)` | `long` | actualiza o inserta |
| `upsert(entity)` | `long` | inserta o actualiza |
| `delete(entity)`, `delete(entity, include)` | `long` | borra una entidad por su clave, con sus relaciones |
| `bulkDelete(entities)`, `bulkDelete(entities, include)` | `long` | borra varias por sus claves; responde el número de filas borradas (gateway ≥ 9.38.7) |
| `bulkMerge(entities)` | `JsonNode` | actualiza o inserta varias |
| `list()` | `List<T>` | todas las entidades |
| `execute(query, data)` | `JsonNode` | una consulta de la entidad dada después de su nombre: `".filter(p => p.id == id)"` |
| `query()` | `Query<T>` | una consulta por sus cláusulas ([abajo](#query)) |
| `query(QCountry::new)` | `TypedQuery<T, QCountry>` | una consulta tipada ([abajo](#typed)) |
| `name()`, `client()`, `type()` | | la entidad, la conexión, la clase |

```java
CountryRepository countries = new CountryRepository(client);
Country argentina = new Country().setName("Argentina").setIso3("ARG")
	.setStates(List.of(new State().setId(1L).setName("Bs As"), new State().setId(2L).setName("Cordoba")));
countries.insert(argentina, "p => p.states");
argentina.setName("Argentine Republic");
countries.update(argentina);
countries.delete(argentina, "p => p.states");
```

## Consultas por sus cláusulas {#query}

`repository.query()` construye una consulta de la entidad por sus cláusulas, como textos de λORM, en el orden de
λORM: `filter`, `include`, `having`, `map`, `sort`, `page`. Se ejecuta con una acción.

| `Query<T>` | |
| --- | --- |
| `.filter("p => p.region == region")` | conserva las filas de un predicado |
| `.include("p => p.states")`, `.include("p => [p.states, p.region]")` | trae relaciones; una relación con sus propias cláusulas: `"p => p.states.filter(s => s.name.startsWith('B'))"` |
| `.having("p => count(1) > 1")` | filtra los grupos de un map con agregados |
| `.map("p => { name: p.name, count: count(1) }")` | lo que responde cada fila |
| `.sort("p => p.name")`, `.sort("p => [p.region, desc(p.name)]")` | ordena las filas |
| `.page(page, records)` | una página, desde 1 |
| `.text()` | la consulta de λORM que ejecuta (`Countries.filter(p => p.iso3 == iso3).include(p => p.states)`) |
| `.actionText("deleteAll()")` | la consulta de una acción con estas cláusulas |

| Acción | Responde | |
| --- | --- | --- |
| `.list(data)` | `List<T>` | las filas, leídas en `T` |
| `.first(data)` | `T` o null | la primera fila |
| `.execute(data)` | `JsonNode` | el resultado tal como llega (un `map` responde otras formas que `T`) |
| `.execute(data, Row[].class)` | `R` | el resultado leído en una clase: la forma de su `map` |
| `.deleteAll(data)` | `long` | borra las filas de su filtro |
| `.updateAll("p => { name: concat(p.name, '!') }", data)` | `long` | pone valores en las filas de su filtro |
| `.insert(entity)`, `.bulkInsert(entities)` | `JsonNode` | inserta con las relaciones de su `include` |

`data` tiene sus variables (un map, un record, un POJO, o null).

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

## Consultas tipadas {#typed}

`repository.query(QCountry::new)` construye la misma consulta con el metamodelo de la entidad: una lambda de Java en
lugar de un texto, comprobada por el compilador. Escribe el mismo texto de λORM, y cada valor que encuentra va a los
datos de la consulta como una variable (`_v1`, `_v2`…), nunca a su texto.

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
| `.filter(p -> condition)` | conserva las filas de una condición |
| `.include(p -> p.customer())`, `.include(p -> Many.of(p.customer(), p.details()))` | trae relaciones; una lista con sus propias cláusulas: `p -> p.details().filter(…).include(d -> d.product())` |
| `.having(p -> Fn.count().gt(1))` | filtra los grupos de un map |
| `.map(p -> Projection.of("name", p.name).and("total", p.price.sum()))` | lo que responde cada fila |
| `.sort(p -> p.name)`, `.sort(p -> p.name.desc())`, `.sort(p -> Many.of(p.region, p.name.desc()))` | ordena las filas |
| `.page(page, records)` | una página, desde 1 |
| `.text()`, `.values()`, `.data(other)` | la consulta de λORM, sus valores por sus variables, los datos con que se ejecuta |
| `.list()`, `.list(Row.class)`, `.first()` | las filas en `T` o en una clase, la primera fila o null |
| `.execute()`, `.execute(data)` | el resultado como JSON; `data` con otras variables (`Var.of("name")`) |
| `.deleteAll()` | borra las filas de su filtro (sin filtro, todas) |
| `.updateAll(p -> Projection.of("price", Fn.value(price)))` | pone valores en las filas de su filtro |

### Las expresiones {#expressions}

El metamodelo (`io.github.lambdaorm.gateway.query`) tiene solo las expresiones de λORM, según el tipo de cada
propiedad:

| Tipo | Expresiones |
| --- | --- |
| Cualquiera (`Expr`) | `eq`, `ne`, `isNull`, `isNotNull`, `in(collection)`, `in(Var)`, `count()`, `nvl(other)`, `asc()`, `desc()` |
| Comparable | `gt`, `ge`, `lt`, `le`, `between(from, to)`, `max()`, `min()` |
| Texto (`StringExpr`) | `like`, `startsWith`, `includes`, `upper`, `lower`, `trim`, `substr(from, length)`, `concat(…)` |
| Número (`NumberExpr`) | `plus`, `minus`, `times`, `div`, `sum`, `avg`, `round(decimals)`, `abs`, `ceil`, `floor` |
| Fecha (`DateExpr`) | `year`, `month`, `day`, `addDay(n)`, `addMonth(n)`, `dayDiff(other)` |
| Condición | `and`, `or`, `not`; `Condition.all(…)`, `Condition.any(…)` |
| Funciones (`Fn`) | `Fn.count()`, `Fn.today()`, `Fn.now()`, `Fn.value(v)` |
| Otras | `Var.of("name")` (una variable de los datos dados a `execute(data)`), `Projection.of(name, expr).and(…)`, `Many.of(…)` |

Una relación a uno es un método que da el metamodelo de su entidad (`p.category().name`); una relación a muchos es un
`ListPath`, con sus propios `filter`, `map`, `sort` e `include`. Una propiedad booleana es una `Condition`. Una
propiedad de un tipo sin operaciones propias (json, vector, point) se compara con `eq`, `ne`, `isNull`.

```java
var expensive = products.query(QProduct::new)
	.filter(p -> p.price.gt(minPrice).and(p.category().name.eq("Beverages")))
	.include(p -> p.category())
	.sort(p -> Many.of(p.category().name, p.price.desc()))
	.page(1, 20)
	.list();
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…
```

Sin `dgw build`, un metamodelo es una clase que puedes escribir:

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

[01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) (el modelo de `dgw build`),
[03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository),
[04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) y
[06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query): [Labs](Labs.md).
