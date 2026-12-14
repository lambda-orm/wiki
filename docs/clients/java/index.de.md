# Java-Client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(0.8.0, Paket `io.github.lambdaorm.gateway`) ist der Java-Client des Data Gateways: dieselbe API wie die anderen
Clients, über jeden Transport, für Java 17 oder neuer und für Kotlin. HTTP und WebSocket sind die von
`java.net.http`; seine einzige Abhängigkeit ist [Jackson](https://github.com/FasterXML/jackson-databind). Darauf
aufbauend lassen die [JPA-Provider](#jpa) eine Anwendung mit Jakarta Persistence oder Spring Data JPA das Gateway
anstelle von Hibernate und JDBC nutzen.

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-client</artifactId>
  <version>0.8.0</version>
</dependency>
```

Mit Gradle: `implementation("io.github.lambda-orm:data-gateway-client:0.8.0")`.

## Schritt für Schritt {#step-by-step}

Diese Schritte nutzen das Gateway aus [Erste Schritte](../../data-gateway/GettingStarted.md) (Northwind:
`docker compose up -d` und die Daten importiert). Seine Schlüssel sind `reader-demo-key` (liest) und
`backend-demo-key` (schreibt auch).

**1. Das Projekt.** Eine `pom.xml` mit der Abhängigkeit oben, `<maven.compiler.release>17</maven.compiler.release>`
und `<exec.mainClass>shop.Main</exec.mainClass>` in ihren Properties.

**2. Wo das Gateway ist**, in der Umgebung:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Verbinden, abfragen, die Fehler behandeln.** `src/main/java/shop/Main.java`:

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

**4. Ausführen.**

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.0
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Mit `DATA_GATEWAY_API_KEY=backend-demo-key` erreicht das Schreiben die Datenbank, die die wiederholte Kategorie
ablehnt: `it already exists`, der Code `UNIQUE` in jeder Datenbank. Mit `DATA_GATEWAY_URL=ws://localhost:8083/` oder
`mcp+http://localhost:8081/` geht derselbe Code über WebSocket oder MCP.

## Verbinden {#connect}

`GatewayClient.connect(url, options)` gibt einen Client, den mehrere Threads nutzen können; schließe ihn
(`try (…)`). Die Operationen blockieren, bis das Gateway antwortet: mit virtuellen Threads so viele, wie du brauchst.

| `GatewayOptions.builder()` | Umgebung | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | die Verbindungszeichenfolge, wenn `connect` `null` bekommt |
| `.apiKey(key)` | `DATA_GATEWAY_API_KEY` | gesendet als `X-Api-Key` |
| `.token(token)`, `.tokenSupplier(() -> …)` | `DATA_GATEWAY_TOKEN` | gesendet als `Authorization: Bearer`; der Supplier wird bei jeder Anfrage gefragt |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | ein Benutzer des Gateways und sein Passwort, als `Authorization: Basic` |
| `.header(name, value)`, `.timeout(duration)`, `.stage(stage)` | | ein weiterer Header, die Zeit jeder Operation (30 s), der Stage jeder Abfrage |
| `.traceparent(supplier)` | | der W3C-Kontext des Traces jeder Anfrage |
| `.truncatedRows()` | | MCP: Eine bei `mcp.maxRows` abgeschnittene Liste gibt ihre Zeilen statt des Fehlers `TRUNCATED` |

## Abfragen {#queries}

`data` ist eine `Map`, ein Record, ein POJO oder ein `JsonNode`; ein Ergebnis ist ein `JsonNode`, oder ein eigener Typ
mit einer `Class` oder einer `TypeReference`.

| | |
| --- | --- |
| `execute(query, data, options)`, `execute(…, Product.class)`, `execute(…, typeReference)` | führt eine Abfrage aus: ihre Zeilen, oder was ein Schreibvorgang antwortet |
| `executeScript(script, data, options)` | ein Skript von λORM in einer Transaktion (`scripts.enabled`) |
| `queries()`, `query(name, data, options)` | die benannten Abfragen, und eine über ihren Namen |
| `callProcedure(name, parameters, options)` | eine Prozedur oder Funktion einer Datenbank, die das Schema deklariert: `{ out, rows, value }` |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | was eine Abfrage ausführen, lesen, zurückgeben, brauchen und prüfen würde |
| `schema().entities()`, `.entity(name)`, `.search(text)`, `.describe(List.of(…))`, … | das Schema, wie das Gateway es geladen hat |
| `stage().exists(s)`, `.export(s)`, `.importData(s, data)` | die Daten eines Stage |
| `general().version()`, `.health()`, `.ping()`, `.schemas()`, `schema().typings()`, `whoami()` | [das Gateway](../index.md#gateway-files) |

## Repositories {#repositories}

[`dgw build -l java`](../cli/index.md#build) schreibt das Modell eines Schemas (eine Klasse pro Entität) und ein Repository pro
Entität, auf `Repository<T>` des Clients: `insert`, `bulkInsert`, `update`, `merge`, `upsert`, `delete`,
`bulkDelete`, `bulkMerge`, `list`, und `query()`, eine Abfrage über ihre Klauseln (`filter`, `include`, `having`,
`map`, `sort`, `page`), die mit `execute`, `list`, `first`, `deleteAll`, `updateAll` läuft.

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

## Typisierte Abfragen {#typed}

`repository.query(QCountry::new)` baut eine Abfrage mit dem Metamodell der Entität, das `dgw build -l java` neben ihre
Klasse schreibt (`QCountry.java`): vom Compiler geprüft, nur mit den Ausdrücken von λORM (Vergleiche, `and`, `or`,
`not`, `in`, `between`, `isNull`, `like`, `startsWith`, die Funktionen für Texte, Zahlen und Datumswerte, Aggregate).
Jeder Wert geht als Variable (`_v1`, `_v2`…) in die Daten der Abfrage, nie in ihren Text.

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

## Transaktionen {#transactions}

`executeScript` führt ein Skript von λORM in einer Transaktion aus. Eine interaktive Transaktion (Gateway ≥ 9.6,
`transactions.enabled` und die Aktion `transaction`) ist `begin(options)`: eine `Transaction`, deren Abfragen sehen,
was sie geschrieben hat, über REST, WebSocket und MCP. `close()` rollt eine nicht bestätigte zurück.

```java
try (Transaction tx = client.begin(null)) {
	JsonNode category = tx.execute("Categories.insert()", Map.of("name", "Drinks"));
	tx.execute("Products.insert()", Map.of("name", "Mate", "categoryId", category.get("id").asLong(), "price", 10));
	tx.commit();
}
```

## Streams {#stream}

`stream(query, data, options)` gibt einen `RowStream` (REST und WebSocket): `nextBatch(type)` gibt seine Zeilen
stapelweise, so wie das Gateway sie liest, `QueryOptions.batchSize(n)` Zeilen pro Stapel, bis `null`; ihn vor dem Ende
zu schließen stoppt das Lesen im Gateway ([Streaming](../index.md#stream)).

```java
try (RowStream s = gw.stream("Orders.include(p => p.details)", null, new QueryOptions().batchSize(500))) {
	for (List<Order> batch; (batch = s.nextBatch(Order.class)) != null; ) process(batch);
}
```

## Admin-Client {#admin}

`AdminClient` ist der Client des Ports `management`: Sitzungen, Workspaces, die `lambdaORM.yaml`, die Befehle von λORM
als Jobs, `build`, `structure`. Standardmäßig über REST, oder über das MCP von management mit `AdminTransport.MCP`
([der Admin-Client](../index.md#admin)); `tools()` und `callTool(name, arguments)` auf beiden. Die Tools, die schreiben,
brauchen `mcp.adminWrites: true` im Gateway: ohne das `FORBIDDEN`.

```java
AdminClient admin = new AdminClient("http://localhost:9292", AdminTransport.MCP);
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));     // the session: always REST
JsonNode workspaces = admin.workspaces();                           // admin_workspaces
AdminClient.Job job = admin.command("lab", "push", Map.of("stage", "default"));
```

## Fehler {#errors}

Jede fehlgeschlagene Operation wirft eine `GatewayException` (unchecked), mit einem `code()`, der auf jedem Transport
gleich ist ([die Codes](../index.md#errors)); `name()`, `status()`, `dbCode()`, `category()`, `entity()`, `action()` und
`suggestions()` sagen mehr.

```java
try {
	gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
} catch (GatewayException e) {
	if (e.is(ErrorCode.UNIQUE)) { /* already exists */ }
}
```

## Kotlin {#kotlin}

Kotlin nutzt denselben Client. [`dgw build -l kotlin`](../cli/index.md#build) schreibt das Modell als Data Classes
(`Model.kt`), seine Repositories und Metamodelle:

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

Die JPA-Provider (0.2.1, in [`packages/client-java/jpa`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa))
sind Provider von Jakarta Persistence auf dem Java-Client: Der `EntityManager` einer Anwendung führt Abfragen und
Skripte von λORM über das Gateway aus, ohne Hibernate, JDBC oder eine `DataSource`. Das Gateway weiß nichts von JPA:
Das Schema, seine Sources, Views und Berechtigungen sind die seiner `lambdaORM.yaml`.

| Artefakt | Jakarta Persistence | Für |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 3.1 | Jakarta EE 10, Spring Boot 3, die Anwendungen von Hibernate 6 |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 3.2 | Jakarta EE 11, Spring Boot 4, die Anwendungen von Hibernate 7 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3.1 | Spring Boot 3 und Spring Data JPA |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 3.2 | Spring Boot 4 und Spring Data JPA |

Sie laufen auf Java 17, 21 und 25 und brauchen ein Gateway mit `scripts: { enabled: true }`.

**Die Persistence Unit**, `META-INF/persistence.xml`:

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

Ihre weiteren Properties: `lambdaorm.gateway.token`, `view`, `stage`, `validation` (`strict` oder `lenient`) und
`transactions`: `auto` (der Standard: ein Skript, bis ein `flush()`, eine Abfrage mit ausstehenden Änderungen oder der
`persist` einer `IDENTITY`-Id eine interaktive Transaktion braucht), `script` (die Schreibvorgänge in einem Skript beim
Commit) oder `interactive` (`auto` und `interactive` brauchen ein Gateway ≥ 9.6 mit `transactions.enabled`).

**Die Entitäten** haben die Namen der Domäne von λORM (`@Entity(name = "Countries")`); `@Table` und `@Column` sind
nicht nötig, λORM bildet die Domäne auf ihre Sources ab. [`dgw build -l java --jpa`](../cli/index.md#build) (oder
`-l kotlin --jpa`) schreibt sie aus dem Schema. Die Factory prüft sie beim Start gegen die Domäne.

```java
EntityManagerFactory emf = Persistence.createEntityManagerFactory("lab");
EntityManager em = emf.createEntityManager();
em.getTransaction().begin();
em.persist(argentina);              // with its states, by the cascade
em.getTransaction().commit();       // one script of λORM: all of it is written, or none
List<Country> countries = em.createQuery("SELECT c FROM Countries c WHERE c.region = :region", Country.class)
	.setParameter("region", "Americas").getResultList();
```

`find`, `persist`, `merge`, `remove`, `refresh`, Kaskaden, JPQL und Criteria (in Abfragen von λORM übersetzt), Entity
Graphs, `LAZY`-Collections, stapelweise gelesen, und native Abfragen, die Abfragen von λORM sind (das Gateway führt
kein SQL eines Clients aus). Was es noch nicht gibt (Unterabfragen, `CASE`, Locks), schlägt mit einem Fehler fehl, der
das sagt.

**Spring Boot.** Der Starter jeder Version bringt den Provider und Spring Data JPA mit, anstelle von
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

Mit `@EnableJpaRepositories` in der Anwendung funktioniert Spring Data JPA wie auf Hibernate: `JpaRepository`,
abgeleitete Abfragen, `@Query` mit JPQL (oder `nativeQuery = true` mit λORM), `Pageable` und `Sort`, Specifications,
Projektionen, `@EntityGraph`, Auditing. Ein `@Transactional` ist eine Transaktion auf dem Gateway.

## Labs {#labs}

Die [Java-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) | `dgw build`, einfügen und ins Modell abfragen |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries) | include, sort, page, map, Aggregate, Variablen |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) | die Repositories, die `dgw build` schreibt |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) | die Abfragen eines Repositorys über ihre Klauseln |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) | mehrere Schreibvorgänge in einem Skript |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) | das Metamodell `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) | die Datenbanken gegenüber dem Schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) | das Schema aus den Datenbanken |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) | das Schema aus einer Datendatei |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) | das Schema, die Tabellen und die Daten aus einer Datendatei |
| [JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa) | Jakarta Persistence 3.2 mit dem Provider des Gateways |
| [Spring Data JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa) | Spring Boot und Spring Data JPA auf dem Gateway |

Die [Kotlin-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin), mit dem Java-Client:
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
