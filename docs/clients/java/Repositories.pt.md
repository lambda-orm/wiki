# Repositórios e consultas tipadas {#repositories}

Uma consulta como texto basta para qualquer programa. Para uma aplicação com um modelo, `dgw build -l java` escreve as
classes das entidades de um schema, um repositório para cada uma e seus metamodelos; os repositórios executam as
consultas do λORM sobre a conexão, e os metamodelos escrevem essas consultas com o compilador verificando cada nome
([Repositórios](../../usage/Repository.md), [Consultas tipadas](../../usage/TypedQueries.md)).

## dgw build -l java {#build}

[`dgw build`](../cli/Build.md) pede ao gateway (sua porta `management`, com uma sessão de `dgw login`) o código
do domínio do schema numa linguagem, e o escreve em `--out`:

```sh
dgw build -l java --out src/main/java/countries/domain
ls src/main/java/countries/domain
```

```text
Country.java  CountryRepository.java  QCountry.java  QState.java  State.java  StateRepository.java
```

| O que escreve | |
| --- | --- |
| `Country.java`, `State.java` | uma classe por entidade: suas propriedades e relações, com getters e setters que retornam o objeto (`new Country().setName("Argentina").setIso3("ARG")`); os valores dos enums como constantes. Reescritas a cada build |
| `CountryRepository.java`, `StateRepository.java` | um repositório por entidade, um `Repository<Country>` do cliente: `new CountryRepository(client)`. Seu depois de escrito: um build não o substitui |
| `QCountry.java`, `QState.java` | o metamodelo de cada entidade (gateway ≥ 9.6), para as consultas tipadas |

| Flag | |
| --- | --- |
| `-l java` | a linguagem (`kotlin` para [Kotlin](Kotlin.md)) |
| `--out <folder>` | onde escreve os arquivos |
| `--namespace com.acme.shop` | o pacote; por padrão o de `paths.domain` do schema (`countries/domain` é `countries.domain`) |
| `-m`, `-r` | só o modelo, só os repositórios (ambos quando nenhum é dado) |
| `--jpa` | as classes com as anotações de JPA, para os [provedores JPA](Jpa.md) (sem repositórios) |
| `--view shop.seller` | o domínio de uma view: só as entidades e propriedades que esse papel vê |
| `--write` | deixa o código também no workspace do gateway |

O [cliente de administração](Admin.md#build) faz o mesmo a partir de um programa: `admin.build(schema, request)`.

## Repository {#repository}

`Repository<T>` é o repositório de uma entidade sobre uma conexão: os métodos do repositório do λORM, cada um uma
consulta que o gateway executa com as permissões da credencial, suas linhas lidas em `T`. O `CountryRepository`
gerado é um; sem `dgw build`, crie-o você:

```java
Repository<Country> countries = new Repository<>(client, "Countries", Country.class);
Repository<Country> asSeller = new Repository<>(client, "Countries", Country.class, RepositoryOptions.view("shop.seller"));
```

`RepositoryOptions(stage, view)` diz onde suas consultas rodam; `RepositoryOptions.none()` (o padrão) é o stage e a
view da conexão, `RepositoryOptions.view(view)` uma view do schema.

| Método | Responde | |
| --- | --- | --- |
| `insert(entity)`, `insert(entity, include)` | `JsonNode` (suas chaves) | insere uma entidade; com `include` (`"p => p.states"`), também suas relações |
| `bulkInsert(entities)`, `bulkInsert(entities, include)` | `JsonNode` | insere várias |
| `update(entity)`, `update(entity, include)` | `long` (linhas) | atualiza uma entidade pela chave |
| `merge(entity)` | `long` | atualiza ou insere |
| `upsert(entity)` | `long` | insere ou atualiza |
| `delete(entity)`, `delete(entity, include)` | `long` | apaga uma entidade pela chave, com suas relações |
| `bulkDelete(entities)`, `bulkDelete(entities, include)` | `long` | apaga várias pelas chaves; responde o número de linhas apagadas (gateway ≥ 9.38.7) |
| `bulkMerge(entities)` | `JsonNode` | atualiza ou insere várias |
| `list()` | `List<T>` | todas as entidades |
| `execute(query, data)` | `JsonNode` | uma consulta da entidade dada depois do nome: `".filter(p => p.id == id)"` |
| `query()` | `Query<T>` | uma consulta por suas cláusulas ([abaixo](#query)) |
| `query(QCountry::new)` | `TypedQuery<T, QCountry>` | uma consulta tipada ([abaixo](#typed)) |
| `name()`, `client()`, `type()` | | a entidade, a conexão, a classe |

```java
CountryRepository countries = new CountryRepository(client);
Country argentina = new Country().setName("Argentina").setIso3("ARG")
	.setStates(List.of(new State().setId(1L).setName("Bs As"), new State().setId(2L).setName("Cordoba")));
countries.insert(argentina, "p => p.states");
argentina.setName("Argentine Republic");
countries.update(argentina);
countries.delete(argentina, "p => p.states");
```

## Consultas por suas cláusulas {#query}

`repository.query()` constrói uma consulta da entidade por suas cláusulas, como textos do λORM, na ordem do λORM:
`filter`, `include`, `having`, `map`, `sort`, `page`. Ela roda com uma ação.

| `Query<T>` | |
| --- | --- |
| `.filter("p => p.region == region")` | mantém as linhas de um predicado |
| `.include("p => p.states")`, `.include("p => [p.states, p.region]")` | traz relações; uma relação com suas próprias cláusulas: `"p => p.states.filter(s => s.name.startsWith('B'))"` |
| `.having("p => count(1) > 1")` | filtra os grupos de um map com agregados |
| `.map("p => { name: p.name, count: count(1) }")` | o que cada linha responde |
| `.sort("p => p.name")`, `.sort("p => [p.region, desc(p.name)]")` | ordena as linhas |
| `.page(page, records)` | uma página, a partir de 1 |
| `.text()` | a consulta do λORM que executa (`Countries.filter(p => p.iso3 == iso3).include(p => p.states)`) |
| `.actionText("deleteAll()")` | a consulta de uma ação com estas cláusulas |

| Ação | Responde | |
| --- | --- | --- |
| `.list(data)` | `List<T>` | as linhas, lidas em `T` |
| `.first(data)` | `T` ou null | a primeira linha |
| `.execute(data)` | `JsonNode` | o resultado como vem (um `map` responde outras formas que `T`) |
| `.execute(data, Row[].class)` | `R` | o resultado lido numa classe: a forma do seu `map` |
| `.deleteAll(data)` | `long` | apaga as linhas do seu filtro |
| `.updateAll("p => { name: concat(p.name, '!') }", data)` | `long` | define valores nas linhas do seu filtro |
| `.insert(entity)`, `.bulkInsert(entities)` | `JsonNode` | insere com as relações do seu `include` |

`data` tem suas variáveis (um map, um record, um POJO, ou null).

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

`repository.query(QCountry::new)` constrói a mesma consulta com o metamodelo da entidade: uma lambda de Java em vez de
um texto, verificada pelo compilador. Escreve o mesmo texto do λORM, e cada valor que encontra vai para os dados da
consulta como uma variável (`_v1`, `_v2`…), nunca para o seu texto.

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
| `.filter(p -> condition)` | mantém as linhas de uma condição |
| `.include(p -> p.customer())`, `.include(p -> Many.of(p.customer(), p.details()))` | traz relações; uma lista com suas próprias cláusulas: `p -> p.details().filter(…).include(d -> d.product())` |
| `.having(p -> Fn.count().gt(1))` | filtra os grupos de um map |
| `.map(p -> Projection.of("name", p.name).and("total", p.price.sum()))` | o que cada linha responde |
| `.sort(p -> p.name)`, `.sort(p -> p.name.desc())`, `.sort(p -> Many.of(p.region, p.name.desc()))` | ordena as linhas |
| `.page(page, records)` | uma página, a partir de 1 |
| `.text()`, `.values()`, `.data(other)` | a consulta do λORM, seus valores por variável, os dados com que roda |
| `.list()`, `.list(Row.class)`, `.first()` | as linhas em `T` ou numa classe, a primeira linha ou null |
| `.execute()`, `.execute(data)` | o resultado como JSON; `data` com outras variáveis (`Var.of("name")`) |
| `.deleteAll()` | apaga as linhas do seu filtro (sem filtro, todas) |
| `.updateAll(p -> Projection.of("price", Fn.value(price)))` | define valores nas linhas do seu filtro |

### As expressões {#expressions}

O metamodelo (`io.github.lambdaorm.gateway.query`) tem só as expressões do λORM, pelo tipo de cada propriedade:

| Tipo | Expressões |
| --- | --- |
| Qualquer (`Expr`) | `eq`, `ne`, `isNull`, `isNotNull`, `in(collection)`, `in(Var)`, `count()`, `nvl(other)`, `asc()`, `desc()` |
| Comparável | `gt`, `ge`, `lt`, `le`, `between(from, to)`, `max()`, `min()` |
| Texto (`StringExpr`) | `like`, `startsWith`, `includes`, `upper`, `lower`, `trim`, `substr(from, length)`, `concat(…)` |
| Número (`NumberExpr`) | `plus`, `minus`, `times`, `div`, `sum`, `avg`, `round(decimals)`, `abs`, `ceil`, `floor` |
| Data (`DateExpr`) | `year`, `month`, `day`, `addDay(n)`, `addMonth(n)`, `dayDiff(other)` |
| Condição | `and`, `or`, `not`; `Condition.all(…)`, `Condition.any(…)` |
| Funções (`Fn`) | `Fn.count()`, `Fn.today()`, `Fn.now()`, `Fn.value(v)` |
| Outras | `Var.of("name")` (uma variável dos dados dados a `execute(data)`), `Projection.of(name, expr).and(…)`, `Many.of(…)` |

Uma relação para um é um método que dá o metamodelo da sua entidade (`p.category().name`); uma relação para muitos é
um `ListPath`, com seus próprios `filter`, `map`, `sort` e `include`. Uma propriedade booleana é uma `Condition`. Uma
propriedade de um tipo sem operações próprias (json, vector, point) é comparada com `eq`, `ne`, `isNull`.

```java
var expensive = products.query(QProduct::new)
	.filter(p -> p.price.gt(minPrice).and(p.category().name.eq("Beverages")))
	.include(p -> p.category())
	.sort(p -> Many.of(p.category().name, p.price.desc()))
	.page(1, 20)
	.list();
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…
```

Sem `dgw build`, um metamodelo é uma classe que você pode escrever:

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

[01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) (o modelo de `dgw build`),
[03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository),
[04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) e
[06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query): [Labs](Labs.md).
