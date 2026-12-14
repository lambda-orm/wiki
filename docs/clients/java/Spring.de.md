# Spring Boot {#spring}

Die Starter führen Spring Data JPA auf dem Gateway aus: den [JPA-Provider](Jpa.md), Spring Data JPA und
`spring-aspects` (sein Auditing), anstelle von `spring-boot-starter-data-jpa`, ohne Hibernate, JDBC, Treiber oder
`DataSource`.

| Starter | Spring Boot | Jakarta Persistence |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3 (gebaut auf 3.5) | 3.1 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 4 (gebaut auf 4.2) | 3.2 |

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-jpa-spring-boot-4-starter</artifactId>
  <version>0.2.1</version>
</dependency>
```

Das Gateway braucht `scripts: { enabled: true }` und, für den Standardmodus der Transaktionen,
`transactions: { enabled: true }` mit einem `maxPerCredential` von mindestens den Threads der Anwendung
([unten](#transactions)).

## Konfiguration {#configuration}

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
| `url` | die URL des Gateways mit seinem Schema; ohne sie konfiguriert der Starter nichts |
| `api-key`, `token` | die Anmeldedaten (ein API-Schlüssel oder ein Bearer-Token) |
| `stage`, `view` | Stage und View (eine `view.role`) der Abfragen; standardmäßig die der Verbindung |
| `batch-size` | wie viele `LAZY`-Collections ein Lesen auf einmal liest |
| `log-values` | das Log der Abfragen (DEBUG von `io.github.lambdaorm.gateway.jpa.query`) zeigt ihre Werte |
| `open-in-view` | ein `EntityManager` pro Webanfrage, damit die `LAZY`-Relationen beim Erzeugen der Antwort gelesen werden können (standardmäßig true, wie bei Spring Boot) |
| `properties` | jede andere Property der Persistence Unit ([JPA](Jpa.md#persistence-unit)) |

## Was er konfiguriert {#auto-configuration}

Mit `spring.lambdaorm.gateway.url` erzeugt die Autokonfiguration:

- die `EntityManagerFactory` der Entitäten in den Paketen der Anwendung (denen von `@SpringBootApplication`), sofern die
  Anwendung keine eigene definiert;
- ihren `JpaTransactionManager`: ein `@Transactional` ist eine Transaktion des Gateways;
- die Entity-Listener als Beans von Spring: der `AuditingEntityListener` von `@EnableJpaAuditing` bekommt seinen Handler;
- die `ValidatorFactory` der Anwendung, für Bean Validation;
- in einer Servlet-Webanwendung den `OpenEntityManagerInViewInterceptor` (`open-in-view`);
- die Übersetzung der Exceptions des Gateways in die von Spring ([Fehler](#errors)).

Die Repositories brauchen `@EnableJpaRepositories` in der Anwendung: die Autokonfiguration von Spring Boot für sie
verlangt eine `DataSource`.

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

Spring Data JPA funktioniert darauf wie auf jedem Provider: `JpaRepository`, abgeleitete Abfragen, `@Query` mit JPQL
(die Namen der Domäne von λORM), `@Query(nativeQuery = true)` von λORM, `Pageable` und `Sort`, `Slice`, `Stream`,
Specifications, Query by Example, Projektionen (Interfaces und `SELECT NEW` von Records), `@EntityGraph`,
`@Modifying`, `@Lock`, Auditing.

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

Die Entitäten sind die von [`dgw build -l java --jpa`](Repositories.md#build) (in ein Paket unterhalb dessen der
Anwendung geschrieben, damit Spring sie findet) oder Ihre eigenen, mit den Namen der Domäne ([JPA](Jpa.md#entities)).

**JPQL, nicht HQL.** Auf einem anderen Provider als Hibernate validiert Spring Data jede `@Query` beim Start des
Kontexts mit der Grammatik von JPQL: was nur HQL akzeptiert, stoppt ihn (`BadJpqlGrammarException`). Gesehen in für
Hibernate geschriebenen Anwendungen: ein Parameter namens `:min` (eine Funktion von JPQL), `ORDER BY sum(…)` (Sortieren
nach einem Aggregat des `SELECT`), ein Alias auf einem `JOIN FETCH` (nutzen Sie einen `@EntityGraph`).

Eine Sortierung nach einer Eigenschaft einer optionalen Relation (`Sort.by("country.name")`, ein `LEFT JOIN` im
`ORDER BY`) braucht die Relation im Schema mit `join: left`; ohne das sagt es der Fehler.

## Transaktionen {#transactions}

Ein `@Transactional` ist eine Transaktion des Providers, im Modus von `lambdaorm.gateway.transactions`
([JPA](Jpa.md#transactions)):

- **`auto`** (Standard) ist, was eine Spring-Anwendung erwartet: eine Transaktion ist ein Skript beim Commit, bis sie
  eine interaktive braucht, und ein `save` einer Entität, deren ID die Datenbank erzeugt (`IDENTITY`), ist so ein
  Fall; daher hat `repository.save(order).getId()` in einem `@Transactional` die ID, wie auf JDBC.
- **`script`** schreibt einen Commit in einem Roundtrip (ein `saveAll` vieler Entitäten ist schnell), aber eine
  `IDENTITY`-ID gibt es erst nach dem Commit: für Anwendungen, die ihre IDs selbst vergeben (eine `UUID`) oder sie in
  der Transaktion nicht lesen.
- **`interactive`**: jede Transaktion ist von Beginn an eine interaktive.

Eine interaktive Transaktion hält eine Verbindung des Gateways, solange sie dauert: das Gateway braucht ein
`transactions.maxPerCredential` (standardmäßig 5) von mindestens den Threads der Anwendung, die gleichzeitig eine
öffnen (etwa die 32 Threads des Webservers). Ein Gateway ohne interaktive Transaktionen macht aus `auto` ein `script`,
mit einer Warnung. `PESSIMISTIC_WRITE` (`@Lock`) funktioniert darin.

```yaml
# data-gateway.config.yaml
scripts: { enabled: true }
transactions: { enabled: true, maxPerCredential: 32 }
```

## Fehler {#errors}

Die Exceptions des Providers sind die von JPA, und Spring übersetzt sie wie für jeden Provider: eine
`OptimisticLockException` wird zur `ObjectOptimisticLockingFailureException`… Der Starter ergänzt, was das Gateway
benennt:

| Vom Gateway | Exception von Spring |
| --- | --- |
| ein eindeutiger Schlüssel, ein doppelter Schlüssel | `DuplicateKeyException` |
| ein Fremdschlüssel, ein Not Null, ein Check | `DataIntegrityViolationException` |

Ein `@RestControllerAdvice` kann sie auf 409 abbilden, wie bei jedem anderen Provider.

## Gemessen {#measured}

Das [Spring-Lab](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) des Repositorys führt einen Shop
mit Spring Boot 3.5 und Spring Data JPA (Katalog, Kunden und Bestellungen, eine REST-API, Bean Validation, Auditing,
die Serviceschicht einer echten Anwendung) **unverändert** auf dem Provider des Gateways und auf Hibernate mit JDBC
aus, gegen dasselbe PostgreSQL, mit denselben Prüfungen (Gateway 9.6, Hibernate 6.6.53, 2000 Produkte, 500 Kunden):

| | Gateway (`auto`) | Gateway (`script`) | Gateway (`interactive`) | Hibernate 6.6 |
| --- | --- | --- | --- | --- |
| Prüfungen | 45 ok, 1 Lücke | 36 ok, 8 Fehler, 2 Lücken | 45 ok, 1 Lücke | 46 ok |
| Seed: 2000 Produkte mit Tags | 5,1 s | 0,39 s | 5,4 s | 0,91 s |
| 8 Threads × 25 Bestellungen auf 5 Produkte | 404 Bestellungen/s | — | 474 Bestellungen/s | 575 Bestellungen/s |
| GET einer Seite einer Suche | 7,9 ms | 7,2 ms | 18,3 ms | 7,5 ms |
| GET einer Bestellung mit ihren Positionen | 4,7 ms | 5,5 ms | 6,0 ms | 3,5 ms |
| POST einer Bestellung | 10,5 ms | 10,3 ms | 10,7 ms | 6,0 ms |

Die verbleibende Lücke ist eine native SQL-Abfrage (das Gateway führt kein SQL eines Clients aus); die Fehler von
`script` sind die in der Transaktion gelesenen IDs. Lesevorgänge brauchen etwa die Zeit von Hibernate auf JDBC bis zum
1,4-Fachen (das HTTP des Gateways, die Übersetzung jeder Abfrage), Schreibvorgänge das 1,7-Fache; die Nebenläufigkeit
der Versionen funktioniert gleich (kein Bestand verloren oder überverkauft).

## Labs {#labs}

[21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa): Spring
Boot 3 und Spring Data JPA auf dem Gateway, Schritt für Schritt ([Labs](Labs.md)); und das
[Spring-Lab](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) des Repositorys, oben.
