# Labs {#labs}

The [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) repository has a series of labs for each
client. Each one is a folder with a README that builds it step by step, from an empty folder: the files to create,
the commands to run and what they print. The [Java labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java)
use Maven; the [Kotlin labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) are the same labs in
Kotlin, with Gradle.

## What every lab has {#setup}

- **Pre-requisites**: Docker, Java 17 or later and Maven 3.9 (Gradle 8 for Kotlin); for the labs that prepare the
  schema with it, [`dgw`](../cli/index.md) (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`).
- **The gateway and the database in Docker Compose**: the image `flaviorita/data-gateway:latest`, its configuration at
  `/config/data-gateway.config.yaml`, the `lambdaORM.yaml` of the lab mounted as the workspace of the schema `lab`.
  The databases publish no port: only the gateway reaches them.
- **A `.env`** with the variables of the database, the connection of the source (`CNN_POSTGRES`, `CNN_MARIADB`) and
  `LAB_API_KEY`, the API key of the user `lab`.

```yaml
# data-gateway.config.yaml of the labs
orm:
  schemas:
    - path: lab
      workspace: /workspace/lab
authorization:
  users:
    # lab.default.owner: the whole schema lab, every stage and every action (push, drop, export, import…)
    lab: { roles: [lab.default.owner], keys: [{ name: lab, value: $LAB_API_KEY }] }
authentication:
  adapter: local
  type: apikey
transports:
  http: { port: 9291 }
  management: { port: 9292 }
```

The labs of the client then go:

```sh
docker compose up -d
set -a; . ./.env; set +a
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login
dgw build -l java --out src/main/java/countries/domain     # the model (and the repositories, the metamodels)
dgw push                                                  # the tables of the schema
mvn -q compile exec:java                                  # the application (Kotlin: gradle run -q --console=plain)
dgw drop --confirm default && dgw logout && docker compose down
```

The application connects to the data port (`http://localhost:9291/lab`) with the API key; `dgw` (or the
`AdminClient` of the application, in the labs 10 to 13) uses the `management` port (`http://localhost:9292`). The
data of the labs is in [`source/`](https://github.com/lambda-orm/data-gateway-labs/tree/main/source) of the repository:
`countries/data.json` (countries with their states), `countries/countries.json`, `northwind/northwind-mysql.sql`.

## Java {#java}

They need the Data Gateway 9.3.0 or later and the client 0.6.0 or later; the typed queries, 9.6.0 and 0.7.0; JPA and
Spring Data JPA, 9.6.0 and the providers 0.2.0.

### 01 Basic {#java-01-basic}

[labs/java/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic): the model of a
schema with `dgw build`; the countries of a file inserted with their states and queried with the client; the rows read
into the model. PostgreSQL, the entities `Countries` and `States`.

```java
List<Country> data = JSON.readValue(new File("data.json"), new TypeReference<List<Country>>() {});
client.execute("Countries.bulkInsert().include(p => p.states)", data, null);
List<Country> result = client.execute(
	"Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))",
	null, null, new TypeReference<List<Country>>() {});
```

### 02 Queries {#java-02-queries}

[labs/java/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries): queries of
λORM as text (`include`, `sort`, `page`, `map`, aggregates, variables), their rows read into the model or into a
record of the program (the shape of a `map`).

```java
record ByRegion(String region, int count) {}
List<ByRegion> regions = client.execute("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))",
	null, null, new TypeReference<List<ByRegion>>() {});
client.execute("Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
	Map.of("region", "Oceania"), null);
```

### 03 Repository {#java-03-repository}

[labs/java/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository): the
repositories `dgw build` writes: insert with relations, `first`, `update`, `delete`
([Repositories](Repositories.md#repository)).

```java
CountryRepository countries = new CountryRepository(client);
countries.insert(country, "p => p.states");
Country arg = countries.query().filter("p => p.iso3 == 'ARG'").first(null);
arg.setName(arg.getName() + "1");
countries.update(arg);
```

### 04 Repository query {#java-04-repository-query}

[labs/java/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query):
the queries of a repository by their clauses (`filter`, `include`, `map`, `sort`); insert, read the first row and
delete with a query of the repository ([Queries by their clauses](Repositories.md#query)).

```java
countries.query().include("p => p.states").bulkInsert(data);
Country first = countries.query()
	.filter("p => p.name.startsWith(letter)")
	.include("p => p.states.filter(s => s.name.startsWith('B'))")
	.sort("p => p.name")
	.first(Map.of("letter", "B"));
```

### 05 Transaction {#java-05-transaction}

[labs/java/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction): several
writes in one transaction, a script of λORM the gateway runs; a script that fails leaves nothing written. Its gateway
has `scripts: { enabled: true }` ([Transactions](Transactions.md#scripts)).

```java
Country[] committed = client.executeScript(INSERT_AND_RENAME, Map.of("country", country), null, Country[].class);
try {
	client.executeScript(INSERT_AND_FAIL, Map.of("country", new Country().setName("Brazil").setIso3("BRA")), null);
} catch (GatewayException e) {
	System.out.println("rolled back: " + e.status() + " " + e.getMessage());
}
```

### 06 Typed query {#java-06-typed-query}

[labs/java/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query): the
queries of a repository with the metamodel of its entity (`QCountry`), checked by the compiler; their values as
variables, never in their text; includes with their own clauses, aggregates with `having`, deletes
([Typed queries](Repositories.md#typed)).

```java
var many = states.query(QState::new)
	.having(s -> Fn.count().gt(30))
	.map(s -> Projection.of("country", s.country().name).and("states", Fn.count()))
	.sort(s -> s.country().name);
System.out.println(many.text());
for (Total total : many.list(Total.class)) System.out.println(total.country() + " " + total.states());
```

### 10 Fetch and read {#java-10-fetch}

[labs/java/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch): the administration
of the gateway from the application, with the `AdminClient` (a session with the API key, `command`); what a database
has as λORM reads it (`structure`: tables, columns, types, keys, relations); the differences between the database and
the schema (`fetch`, as a job). MariaDB with the tables of Northwind, created by its own script; no `dgw`
([Administration](Admin.md)).

```java
AdminClient admin = new AdminClient("http://localhost:9292");
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));
JsonNode structure = admin.structure("lab", null, null);
AdminClient.Job fetch = admin.command("lab", "fetch", null);
```

### 11 Pull {#java-11-pull}

[labs/java/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull): the command `pull`
from the application: its preview (the diff of the `lambdaORM.yaml`) and its job; the gateway writes the
`lambdaORM.yaml` keeping its comments, and after it `fetch` finds no differences. MariaDB with Northwind.

```java
JsonNode preview = admin.preview("lab", "pull", null);
AdminClient.Job pulled = admin.command("lab", "pull", null);
```

### 12 Introspect {#java-12-introspect}

[labs/java/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect): the
command `introspect` from the application: the entities of some data (`countries.json`) in the schema, and their
tables. MariaDB.

```java
Map<String, Object> request = Map.of("data", JSON.readTree(new File("countries.json")), "name", "Countries");
JsonNode preview = admin.preview("lab", "introspect", request);
AdminClient.Job job = admin.command("lab", "introspect", request);
```

### 13 Incorporate {#java-13-incorporate}

[labs/java/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate): the
command `incorporate` from the application: the entities of the data in the schema, their tables and the data; then
the data queried with the client. MariaDB.

```java
AdminClient.Job job = admin.command("lab", "incorporate", request);
JsonNode argentina = client.execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
	Map.of("name", "Argentina"), null);
```

### 20 JPA {#java-20-jpa}

[labs/java/20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): the gateway from
Jakarta Persistence 3.2, with the provider of the Data Gateway (`data-gateway-jpa-3.2`); the entity classes with the
annotations of JPA written by `dgw build -l java --jpa`; an `EntityManager` that persists, finds, queries with JPQL,
updates and removes. Its gateway has `scripts` and `transactions` enabled ([JPA](Jpa.md)).

```sh
dgw build -l java --jpa --out src/main/java/countries/domain     # Country.java, State.java
```

```java
try (EntityManagerFactory emf = Persistence.createEntityManagerFactory("lab")) {
	emf.runInTransaction(em -> {
		em.persist(argentina);                                   // with its states, by the cascade
		states.forEach(s -> System.out.println("persisted " + s.getName() + " with id " + s.getId()));
	});
	emf.runInTransaction(em -> {
		List<Country> countries = em.createQuery(
				"select c from Countries c where c.name like :pattern order by c.name", Country.class)
			.setParameter("pattern", "%a%").getResultList();
		em.find(Country.class, "ARG").setName("Argentina!");     // written at the commit
	});
}
```

### 21 Spring Data JPA {#java-21-spring-data-jpa}

[labs/java/21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa):
a Spring Boot 3 application with Spring Data JPA on the gateway: the starter `data-gateway-jpa-spring-boot-3-starter`
in the place of `spring-boot-starter-data-jpa`, no Hibernate, no JDBC, no `DataSource`; the repositories as usual
(`JpaRepository`, derived queries, pages and sorts, `@Query` of JPQL with projections); `@Transactional` as a
transaction on the gateway ([Spring Boot](Spring.md)).

```yaml
spring:
  lambdaorm:
    gateway:
      url: http://localhost:9291/lab
      api-key: ${LAB_API_KEY}
```

```java
countries.create("ARG", "Argentina", "Buenos Aires", "Cordoba", "Mendoza");
repository.findByNameStartingWithOrderByName("B").forEach(c -> System.out.println("starts with B: " + c.getName()));
repository.findAll(PageRequest.of(0, 2, Sort.by("name").descending()));
repository.withMoreStatesThan(1).forEach(t -> System.out.println(t.getCountry() + " has " + t.getStates() + " states"));
```

## Kotlin {#kotlin}

The same labs, in Kotlin with Gradle (`build.gradle.kts` with `kotlin("jvm")` and the Java client), run with
`gradle run -q --console=plain`. `dgw build -l kotlin` writes `Model.kt` (data classes), the repositories and
`Metamodel.kt` ([Kotlin](Kotlin.md)).

| Lab | What it shows |
| --- | --- |
| [01 Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/01-basic) | `dgw build -l kotlin`, the countries of a file inserted with their states and queried into the model |
| [02 Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/02-queries) | include, sort, page, map, aggregates, variables; rows into the model or into a class of the program |
| [03 Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/03-repository) | the repositories `dgw build` writes: insert with relations, first, update, delete |
| [04 Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/04-repository-query) | the queries of a repository by their clauses |
| [05 Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/05-transaction) | several writes in one script; a script that fails leaves nothing written |
| [06 Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/06-typed-query) | `countries.query(::QCountry)` with Kotlin lambdas |
| [10 Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch) | the `AdminClient`, `structure` and `fetch` |
| [11 Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/11-pull) | the preview and the job of `pull` |
| [12 Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/12-introspect) | `introspect` of some data |
| [13 Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/13-incorporate) | `incorporate` of some data, then queried |

```kotlin
val argentina = countries.query(::QCountry)
    .filter { it.iso3.eq("ARG") }
    .include { country -> country.states().filter { it.name.startsWith("B") }.sort { it.name } }
    .first() ?: error("no Argentina")
```

## The Spring lab of the repository {#spring-lab}

The [Spring lab](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) (`lab/spring-jpa` of the
repository of the Data Gateway) is a shop of Spring Boot 3.5 with Spring Data JPA, run unchanged on the provider of the
gateway and on Hibernate, against the same PostgreSQL, with a report side by side (`lab/spring-jpa/run.sh`). It runs
from a checkout of that repository and needs the provider installed from it. Its results are in
[Spring Boot](Spring.md#measured).
