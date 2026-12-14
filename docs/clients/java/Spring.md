# Spring Boot {#spring}

The starters run Spring Data JPA on the gateway: the [JPA provider](Jpa.md), Spring Data JPA and `spring-aspects`
(its auditing), in the place of `spring-boot-starter-data-jpa`, without Hibernate, JDBC, a driver nor a `DataSource`.

| Starter | Spring Boot | Jakarta Persistence |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3 (built on 3.5) | 3.1 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 4 (built on 4.2) | 3.2 |

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-jpa-spring-boot-4-starter</artifactId>
  <version>0.2.1</version>
</dependency>
```

The gateway needs `scripts: { enabled: true }` and, for the default mode of the transactions,
`transactions: { enabled: true }` with `maxPerCredential` at least the threads of the application
([below](#transactions)).

## Configuration {#configuration}

`application.yaml`:

```yaml
spring:
  lambdaorm:
    gateway:
      url: http://localhost:9291/shop   # the gateway, with its schema
      api-key: ${SHOP_API_KEY}          # or token
      # stage: prod
      # view: shop.seller
      # batch-size: 50
      # log-values: false
      # open-in-view: true
      # properties:                     # other properties of the persistence unit
      #   lambdaorm.gateway.transactions: auto
```

| `spring.lambdaorm.gateway.` | |
| --- | --- |
| `url` | the URL of the gateway with its schema; without it the starter configures nothing |
| `api-key`, `token` | the credential (an API key, or a bearer token) |
| `stage`, `view` | the stage and the view (a `view.role`) of the queries; by default those of the connection |
| `batch-size` | how many `LAZY` collections a read reads at once |
| `log-values` | the log of the queries (DEBUG of `io.github.lambdaorm.gateway.jpa.query`) shows their values |
| `open-in-view` | an `EntityManager` for each web request, so the `LAZY` relations can be read while the response is made (true by default, as Spring Boot does) |
| `properties` | any other property of the persistence unit ([JPA](Jpa.md#persistence-unit)) |

## What it configures {#auto-configuration}

With `spring.lambdaorm.gateway.url` the auto-configuration creates:

- the `EntityManagerFactory` of the entities of the packages of the application (those of `@SpringBootApplication`),
  unless the application defines one;
- its `JpaTransactionManager`: a `@Transactional` is a transaction of the gateway;
- the entity listeners as beans of Spring: the `AuditingEntityListener` of `@EnableJpaAuditing` gets its handler;
- the `ValidatorFactory` of the application, for Bean Validation;
- in a servlet web application, the `OpenEntityManagerInViewInterceptor` (`open-in-view`);
- the translation of the exceptions of the gateway to those of Spring ([Errors](#errors)).

The repositories need `@EnableJpaRepositories` in the application: the auto-configuration of Spring Boot for them asks
for a `DataSource`.

```java
@SpringBootApplication
@EnableJpaRepositories
public class Application {
	public static void main(String[] args) {
		SpringApplication.run(Application.class, args);
	}
}
```

## Spring Data JPA {#spring-data}

Spring Data JPA works on it as on any provider: `JpaRepository`, derived queries, `@Query` of JPQL (the names of the
domain of λORM), `@Query(nativeQuery = true)` of λORM, `Pageable` and `Sort`, `Slice`, `Stream`, specifications, query
by example, projections (interfaces and `SELECT NEW` of records), `@EntityGraph`, `@Modifying`, `@Lock`, auditing.

```java
public interface CountryRepository extends JpaRepository<Country, String> {
	// a derived query: Spring Data writes its JPQL from the name of the method
	List<Country> findByNameStartingWithOrderByName(String prefix);

	// JPQL with GROUP BY and HAVING, read into a projection
	@Query("select s.country.name as country, count(s) as states from States s group by s.country.name having count(s) > :minimum order by s.country.name")
	List<CountryStates> withMoreStatesThan(@Param("minimum") long minimum);

	// a native query is of λORM: its variables as :name
	@Query(value = "Countries.filter(p => p.region == :region)", nativeQuery = true)
	List<Country> ofRegion(@Param("region") String region);

	interface CountryStates {
		String getCountry();
		Long getStates();
	}
}
```

```java
@Service
public class Countries {
	private final CountryRepository repository;

	public Countries(CountryRepository repository) {
		this.repository = repository;
	}

	// one transaction: the country with its states (cascade), the ids of the states from the database
	@Transactional
	public Country create(String iso3, String name, String... states) {
		Country country = new Country().setIso3(iso3).setName(name);
		List<State> list = new ArrayList<>();
		for (String state : states) list.add(new State().setName(state).setCountry(country));
		country.setStates(list);
		return repository.save(country);
	}

	// a managed entity: its change is written at the commit
	@Transactional
	public void rename(String iso3, String name) {
		repository.findById(iso3).orElseThrow().setName(name);
	}
}
```

The entities are those of [`dgw build -l java --jpa`](Repositories.md#build) (written in a package under the one of the
application, so that Spring finds them) or yours, with the names of the domain ([JPA](Jpa.md#entities)).

**JPQL, not HQL.** On a provider other than Hibernate, Spring Data validates each `@Query` with the grammar of JPQL
when the context starts: what only HQL takes stops it (`BadJpqlGrammarException`). Seen in applications written for
Hibernate: a parameter named `:min` (a function of JPQL), `ORDER BY sum(…)` (ordering by an aggregate of the
`SELECT`), an alias on a `JOIN FETCH` (use an `@EntityGraph`).

A sort by a property of an optional relation (`Sort.by("country.name")`, a `LEFT JOIN` in the `ORDER BY`) needs the
relation declared with `join: left` in the schema; without it, the error says so.

## Transactions {#transactions}

A `@Transactional` is a transaction of the provider, in the mode of `lambdaorm.gateway.transactions`
([JPA](Jpa.md#transactions)):

- **`auto`** (the default) is what a Spring application expects: a transaction is one script at its commit until it
  needs an interactive one, and a `save` of an entity whose id the database generates (`IDENTITY`) is one, so
  `repository.save(order).getId()` inside a `@Transactional` has the id, as on JDBC.
- **`script`** writes a commit in one round trip (a `saveAll` of many entities is fast), but an `IDENTITY` id is there
  only after the commit: for applications that assign their ids (a `UUID`) or don't read them inside the transaction.
- **`interactive`**: every transaction is an interactive one from its start.

An interactive transaction holds a connection of the gateway while it lasts: the gateway needs
`transactions.maxPerCredential` (5 by default) at least the threads of the application that open one at once (the
threads of the web server, say 32). A gateway without interactive transactions makes `auto` a `script`, with a
warning. `PESSIMISTIC_WRITE` (`@Lock`) works in them.

```yaml
# data-gateway.config.yaml
scripts: { enabled: true }
transactions: { enabled: true, maxPerCredential: 32 }
```

## Errors {#errors}

The exceptions of the provider are those of JPA, and Spring translates them as it does for any provider: an
`OptimisticLockException` is an `ObjectOptimisticLockingFailureException`… The starter adds what the gateway names:

| From the gateway | Exception of Spring |
| --- | --- |
| a unique key, a duplicate key | `DuplicateKeyException` |
| a foreign key, a not null, a check | `DataIntegrityViolationException` |

A `@RestControllerAdvice` can map them to 409, as with any other provider.

## Measured {#measured}

The [Spring lab](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) of the repository runs a shop of
Spring Boot 3.5 and Spring Data JPA (a catalog, customers and orders, a REST API, Bean Validation, auditing, the
service layer of a real application) **unchanged** on the provider of the gateway and on Hibernate with JDBC, against
the same PostgreSQL, with the same checks (gateway 9.6, Hibernate 6.6.53, 2000 products, 500 customers):

| | gateway (`auto`) | gateway (`script`) | gateway (`interactive`) | Hibernate 6.6 |
| --- | --- | --- | --- | --- |
| checks | 45 ok, 1 gap | 36 ok, 8 fail, 2 gap | 45 ok, 1 gap | 46 ok |
| seed: 2000 products with tags | 5.1 s | 0.39 s | 5.4 s | 0.91 s |
| 8 threads × 25 orders on 5 products | 404 orders/s | — | 474 orders/s | 575 orders/s |
| GET a page of a search | 7.9 ms | 7.2 ms | 18.3 ms | 7.5 ms |
| GET an order with its lines | 4.7 ms | 5.5 ms | 6.0 ms | 3.5 ms |
| POST an order | 10.5 ms | 10.3 ms | 10.7 ms | 6.0 ms |

The gap that stays is a native query of SQL (the gateway runs no SQL from a client); the failures of `script` are
the ids read inside the transaction. The reads take about the time of Hibernate on JDBC to 1.4 times (the HTTP of the
gateway, the translation of each query), the writes 1.7 times; the concurrency of versions works the same (no stock
lost nor oversold).

## Labs {#labs}

[21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa): Spring
Boot 3 and Spring Data JPA on the gateway, step by step ([Labs](Labs.md)); and the
[Spring lab](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) of the repository, above.
