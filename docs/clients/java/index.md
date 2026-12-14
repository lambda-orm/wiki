# Java client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(0.8.0, package `io.github.lambdaorm.gateway`) is the Java client of the Data Gateway: the same API as the other
clients, over every transport, for Java 17 or later and for Kotlin. HTTP and WebSocket are those of `java.net.http`;
its only dependency is [Jackson](https://github.com/FasterXML/jackson-databind). On it, the [JPA providers](#jpa) let
an application of Jakarta Persistence or Spring Data JPA use the gateway in the place of Hibernate and JDBC.

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-client</artifactId>
  <version>0.8.0</version>
</dependency>
```

With Gradle: `implementation("io.github.lambda-orm:data-gateway-client:0.8.0")`.

## Step by step {#step-by-step}

These steps use the gateway of [Getting started](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
and the data imported). Its keys are `reader-demo-key` (reads) and `backend-demo-key` (writes too).

**1. The project.** A `pom.xml` with the dependency above, `<maven.compiler.release>17</maven.compiler.release>` and
`<exec.mainClass>shop.Main</exec.mainClass>` in its properties.

**2. Where the gateway is**, in the environment:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Connect, query, handle the errors.** `src/main/java/shop/Main.java`:

```java
package shop;

import com.fasterxml.jackson.core.type.TypeReference;
import io.github.lambdaorm.gateway.ErrorCode;
import io.github.lambdaorm.gateway.GatewayClient;
import io.github.lambdaorm.gateway.GatewayException;
import java.util.List;
import java.util.Map;

public class Main {
	record Product(String name, double price) {}

	public static void main(String[] args) {
		// null takes DATA_GATEWAY_URL; the key, DATA_GATEWAY_API_KEY
		try (GatewayClient gw = GatewayClient.connect(null)) {
			List<Product> products = gw.execute(
				"Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
				Map.of("minPrice", 50), null, new TypeReference<List<Product>>() {});
			products.forEach(p -> System.out.println(p.name() + " " + p.price()));
			try {
				gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
			} catch (GatewayException e) {
				System.out.println(e.is(ErrorCode.UNIQUE) ? "it already exists" : e.code() + ": " + e.getMessage());
			}
		}
	}
}
```

**4. Run it.**

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.0
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

With `DATA_GATEWAY_API_KEY=backend-demo-key` the write reaches the database, which refuses the repeated category: `it
already exists`, the code `UNIQUE` on every database. With `DATA_GATEWAY_URL=ws://localhost:8083/` or
`mcp+http://localhost:8081/` the same code goes by WebSocket or MCP.

## Connect {#connect}

`GatewayClient.connect(url, options)` gives a client that is safe to use from several threads; close it
(`try (…)`). The operations block until the gateway answers: with virtual threads, as many as you need.

| `GatewayOptions.builder()` | Environment | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | the connection string when `connect` gets `null` |
| `.apiKey(key)` | `DATA_GATEWAY_API_KEY` | sent as `X-Api-Key` |
| `.token(token)`, `.tokenSupplier(() -> …)` | `DATA_GATEWAY_TOKEN` | sent as `Authorization: Bearer`; the supplier is asked on every request |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | a user of the gateway and its password, as `Authorization: Basic` |
| `.header(name, value)`, `.timeout(duration)`, `.stage(stage)` | | another header, the time of each operation (30 s), the stage of every query |
| `.traceparent(supplier)` | | the W3C context of the trace of each request |
| `.truncatedRows()` | | MCP: a list cut at `mcp.maxRows` gives its rows instead of the error `TRUNCATED` |

## Queries {#queries}

`data` is a `Map`, a record, a POJO or a `JsonNode`; a result is a `JsonNode`, or a type of yours with a `Class` or a
`TypeReference`.

| | |
| --- | --- |
| `execute(query, data, options)`, `execute(…, Product.class)`, `execute(…, typeReference)` | runs a query: its rows, or what a write answers |
| `executeScript(script, data, options)` | a script of λORM in one transaction (`scripts.enabled`) |
| `queries()`, `query(name, data, options)` | the named queries, and one by its name |
| `callProcedure(name, parameters, options)` | a procedure or function of a database the schema declares: `{ out, rows, value }` |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | what a query would run, read, return, need and check |
| `schema().entities()`, `.entity(name)`, `.search(text)`, `.describe(List.of(…))`, … | the schema as the gateway loaded it |
| `stage().exists(s)`, `.export(s)`, `.importData(s, data)` | the data of a stage |
| `general().version()`, `.health()`, `.ping()`, `.schemas()`, `schema().typings()`, `whoami()` | [the gateway](../index.md#gateway-files) |

## Repositories {#repositories}

[`dgw build -l java`](../cli/index.md#build) writes the model of a schema (a class per entity) and a repository per entity, on
`Repository<T>` of the client: `insert`, `bulkInsert`, `update`, `merge`, `upsert`, `delete`, `bulkDelete`,
`bulkMerge`, `list`, and `query()`, a query by its clauses (`filter`, `include`, `having`, `map`, `sort`, `page`) that
runs with `execute`, `list`, `first`, `deleteAll`, `updateAll`.

```sh
dgw build -l java --out src/main/java/countries/domain    # Country.java, CountryRepository.java, State.java…
```

```java
CountryRepository countries = new CountryRepository(client);
countries.insert(country, "p => p.states");
Country arg = countries.query().filter("p => p.iso3 == iso3").include("p => p.states").first(Map.of("iso3", "ARG"));
arg.setName("Argentine Republic");
countries.update(arg);
```

## Typed queries {#typed}

`repository.query(QCountry::new)` builds a query with the metamodel of the entity, which `dgw build -l java` writes
next to its class (`QCountry.java`): checked by the compiler, with the expressions of λORM only (comparisons, `and`,
`or`, `not`, `in`, `between`, `isNull`, `like`, `startsWith`, the functions of texts, numbers and dates, aggregates).
Every value goes to the data of the query as a variable (`_v1`, `_v2`…), never into its text.

```java
record Row(String country, String code) {}

var query = countries.query(QCountry::new)
	.filter(p -> p.name.startsWith("A"))
	.map(p -> Projection.of("country", p.name).and("code", p.iso3))
	.sort(p -> p.name);
System.out.println(query.text());     // Countries.filter(p => startsWith(p.name, _v1)).map(…)
List<Row> rows = query.list(Row.class);

var argentina = countries.query(QCountry::new)
	.filter(p -> p.iso3.eq("ARG"))
	.include(c -> c.states().filter(s -> s.name.startsWith("B")).sort(s -> s.name))
	.first();
```

## Transactions {#transactions}

`executeScript` runs a script of λORM in one transaction. An interactive transaction (gateway ≥ 9.6,
`transactions.enabled` and the action `transaction`) is `begin(options)`: a `Transaction` whose queries see what it
wrote, over REST, WebSocket and MCP. `close()` rolls back one that was not committed.

```java
try (Transaction tx = client.begin(null)) {
	JsonNode category = tx.execute("Categories.insert()", Map.of("name", "Drinks"));
	tx.execute("Products.insert()", Map.of("name", "Mate", "categoryId", category.get("id").asLong(), "price", 10));
	tx.commit();
}
```

## Streams {#stream}

`stream(query, data, options)` gives a `RowStream` (REST and WebSocket): `nextBatch(type)` gives its rows a batch at a
time as the gateway reads them, `QueryOptions.batchSize(n)` rows each, until `null`; closing it before the end stops
the read in the gateway ([streaming](../index.md#stream)).

```java
try (RowStream s = gw.stream("Orders.include(p => p.details)", null, new QueryOptions().batchSize(500))) {
	for (List<Order> batch; (batch = s.nextBatch(Order.class)) != null; ) process(batch);
}
```

## Admin client {#admin}

`AdminClient` is the client of the `management` port: sessions, workspaces, the `lambdaORM.yaml`, the commands of
λORM as jobs, `build`, `structure`. Over REST by default, or over the MCP of management with `AdminTransport.MCP`
([the admin client](../index.md#admin)); `tools()` and `callTool(name, arguments)` on both. The tools that write need
`mcp.adminWrites: true` in the gateway: without it, `FORBIDDEN`.

```java
AdminClient admin = new AdminClient("http://localhost:9292", AdminTransport.MCP);
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));     // the session: always REST
JsonNode workspaces = admin.workspaces();                           // admin_workspaces
AdminClient.Job job = admin.command("lab", "push", Map.of("stage", "default"));
```

## Errors {#errors}

Every operation that fails throws a `GatewayException` (unchecked), with a `code()` that is the same on every
transport ([the codes](../index.md#errors)); `name()`, `status()`, `dbCode()`, `category()`, `entity()`, `action()` and
`suggestions()` say more.

```java
try {
	gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
} catch (GatewayException e) {
	if (e.is(ErrorCode.UNIQUE)) { /* already exists */ }
}
```

## Kotlin {#kotlin}

Kotlin uses the same client. [`dgw build -l kotlin`](../cli/index.md#build) writes the model as data classes (`Model.kt`), its
repositories and metamodels:

```kotlin
GatewayClient.connect("http://localhost:9291/lab", options).use { client ->
    val countries = CountryRepository(client)
    countries.insert(country, "p => p.states")
    val argentina = countries.query(::QCountry)
        .filter { it.iso3.eq("ARG") }
        .include { c -> c.states().filter { it.name.startsWith("B") }.sort { it.name } }
        .first()
}
```

## JPA {#jpa}

The JPA providers (0.2.1, in [`packages/client-java/jpa`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa))
are providers of Jakarta Persistence on the Java client: the `EntityManager` of an application runs queries and scripts
of λORM through the gateway, without Hibernate, JDBC nor a `DataSource`. The gateway knows nothing of JPA: the schema,
its sources, views and permissions are those of its `lambdaORM.yaml`.

| Artifact | Jakarta Persistence | For |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 3.1 | Jakarta EE 10, Spring Boot 3, the applications of Hibernate 6 |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 3.2 | Jakarta EE 11, Spring Boot 4, the applications of Hibernate 7 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3.1 | Spring Boot 3 and Spring Data JPA |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 3.2 | Spring Boot 4 and Spring Data JPA |

They run on Java 17, 21 and 25, and need a gateway with `scripts: { enabled: true }`.

**The persistence unit**, `META-INF/persistence.xml`:

```xml
<persistence xmlns="https://jakarta.ee/xml/ns/persistence" version="3.0">
  <persistence-unit name="lab">
    <provider>io.github.lambdaorm.gateway.jpa.GatewayPersistenceProvider</provider>
    <class>countries.domain.Country</class>
    <class>countries.domain.State</class>
    <properties>
      <property name="lambdaorm.gateway.url" value="http://localhost:9291/lab"/>
      <property name="lambdaorm.gateway.apiKey" value="${env.LAB_API_KEY}"/>
    </properties>
  </persistence-unit>
</persistence>
```

Its other properties: `lambdaorm.gateway.token`, `view`, `stage`, `validation` (`strict` or `lenient`) and
`transactions`: `auto` (the default: a script until a `flush()`, a query with changes pending or the `persist` of an
`IDENTITY` id need an interactive transaction), `script` (the writes in one script at the commit) or `interactive`
(`auto` and `interactive` need a gateway ≥ 9.6 with `transactions.enabled`).

**The entities** have the names of the domain of λORM (`@Entity(name = "Countries")`); `@Table` and `@Column` are not
needed, λORM maps the domain to its sources. [`dgw build -l java --jpa`](../cli/index.md#build) (or `-l kotlin --jpa`) writes
them from the schema. The factory checks them against the domain when it starts.

```java
EntityManagerFactory emf = Persistence.createEntityManagerFactory("lab");
EntityManager em = emf.createEntityManager();
em.getTransaction().begin();
em.persist(argentina);              // with its states, by the cascade
em.getTransaction().commit();       // one script of λORM: all of it is written, or none
List<Country> countries = em.createQuery("SELECT c FROM Countries c WHERE c.region = :region", Country.class)
	.setParameter("region", "Americas").getResultList();
```

`find`, `persist`, `merge`, `remove`, `refresh`, cascades, JPQL and Criteria (translated to queries of λORM), entity
graphs, `LAZY` collections read in batches, and native queries, which are queries of λORM (the gateway runs no SQL from
a client). What is not there yet (subqueries, `CASE`, locks) fails with an error that says so.

**Spring Boot.** The starter of each version brings the provider and Spring Data JPA, in the place of
`spring-boot-starter-data-jpa`:

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-jpa-spring-boot-4-starter</artifactId>
  <version>0.2.1</version>
</dependency>
```

```yaml
spring:
  lambdaorm:
    gateway:
      url: http://localhost:9291/shop   # the gateway, with its schema
      api-key: ${SHOP_API_KEY}          # or token
```

With `@EnableJpaRepositories` in the application, Spring Data JPA works as on Hibernate: `JpaRepository`, derived
queries, `@Query` of JPQL (or `nativeQuery = true` of λORM), `Pageable` and `Sort`, specifications, projections,
`@EntityGraph`, auditing. A `@Transactional` is a transaction on the gateway.

## Labs {#labs}

The [Java labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) | `dgw build`, insert and query into the model |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries) | include, sort, page, map, aggregates, variables |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) | the repositories `dgw build` writes |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) | the queries of a repository by their clauses |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) | several writes in one script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) | the metamodel `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) | the databases against the schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) | the schema from the databases |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) | the schema from a data file |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) | the schema, the tables and the data from a data file |
| [JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa) | Jakarta Persistence 3.2 with the provider of the gateway |
| [Spring Data JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa) | Spring Boot and Spring Data JPA on the gateway |

The [Kotlin labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin), with the Java client:
[Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/01-basic),
[Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/02-queries),
[Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/03-repository),
[Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/04-repository-query),
[Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/05-transaction),
[Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/06-typed-query),
[Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch),
[Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/11-pull),
[Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/12-introspect),
[Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/13-incorporate).
