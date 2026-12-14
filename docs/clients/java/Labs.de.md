# Labs {#labs}

Das Repository [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) hat eine Reihe von Labs für jeden
Client. Jedes ist ein Ordner mit einer README, die es Schritt für Schritt aus einem leeren Ordner aufbaut: die
anzulegenden Dateien, die auszuführenden Befehle und was sie ausgeben. Die
[Java-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java) nutzen Maven; die
[Kotlin-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) sind dieselben Labs in Kotlin,
mit Gradle.

## Was jedes Lab hat {#setup}

- **Voraussetzungen**: Docker, Java 17 oder neuer und Maven 3.9 (Gradle 8 für Kotlin); für die Labs, die das Schema
  damit vorbereiten, [`dgw`](../cli/index.md) (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`).
- **Das Gateway und die Datenbank in Docker Compose**: das Image `flaviorita/data-gateway:latest`, seine Konfiguration
  unter `/config/data-gateway.config.yaml`, die `lambdaORM.yaml` des Labs als Workspace des Schemas `lab` eingebunden.
  Die Datenbanken veröffentlichen keinen Port: nur das Gateway erreicht sie.
- **Eine `.env`** mit den Variablen der Datenbank, der Verbindung der Quelle (`CNN_POSTGRES`, `CNN_MARIADB`) und
  `LAB_API_KEY`, dem API-Schlüssel des Benutzers `lab`.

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

Die Labs des Clients laufen dann so:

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

Die Anwendung verbindet sich mit dem Datenport (`http://localhost:9291/lab`) mit dem API-Schlüssel; `dgw` (oder der
`AdminClient` der Anwendung, in den Labs 10 bis 13) nutzt den `management`-Port (`http://localhost:9292`). Die Daten
der Labs liegen in [`source/`](https://github.com/lambda-orm/data-gateway-labs/tree/main/source) des Repositorys:
`countries/data.json` (Länder mit ihren Bundesstaaten), `countries/countries.json`, `northwind/northwind-mysql.sql`.

## Java {#java}

Sie brauchen das Data Gateway 9.3.0 oder neuer und den Client 0.6.0 oder neuer; die typisierten Abfragen 9.6.0 und
0.7.0; JPA und Spring Data JPA 9.6.0 und die Provider 0.2.0.

### 01 Basic {#java-01-basic}

[labs/java/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic): das Modell eines
Schemas mit `dgw build`; die Länder einer Datei mit ihren Bundesstaaten eingefügt und mit dem Client abgefragt; die
Zeilen in das Modell gelesen. PostgreSQL, die Entitäten `Countries` und `States`.

```java
List<Country> data = JSON.readValue(new File("data.json"), new TypeReference<List<Country>>() {});
client.execute("Countries.bulkInsert().include(p => p.states)", data, null);
List<Country> result = client.execute(
	"Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))",
	null, null, new TypeReference<List<Country>>() {});
```

### 02 Queries {#java-02-queries}

[labs/java/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries): Abfragen von
λORM als Text (`include`, `sort`, `page`, `map`, Aggregate, Variablen), ihre Zeilen in das Modell oder in einen Record
des Programms gelesen (die Form eines `map`).

```java
record ByRegion(String region, int count) {}
List<ByRegion> regions = client.execute("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))",
	null, null, new TypeReference<List<ByRegion>>() {});
client.execute("Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
	Map.of("region", "Oceania"), null);
```

### 03 Repository {#java-03-repository}

[labs/java/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository): die
Repositories, die `dgw build` schreibt: Einfügen mit Relationen, `first`, `update`, `delete`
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
die Abfragen eines Repositorys nach ihren Klauseln (`filter`, `include`, `map`, `sort`); Einfügen, die erste Zeile
lesen und Löschen mit einer Abfrage des Repositorys ([Abfragen nach ihren Klauseln](Repositories.md#query)).

```java
countries.query().include("p => p.states").bulkInsert(data);
Country first = countries.query()
	.filter("p => p.name.startsWith(letter)")
	.include("p => p.states.filter(s => s.name.startsWith('B'))")
	.sort("p => p.name")
	.first(Map.of("letter", "B"));
```

### 05 Transaction {#java-05-transaction}

[labs/java/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction): mehrere
Schreibvorgänge in einer Transaktion, ein Skript von λORM, das das Gateway ausführt; ein scheiterndes Skript hinterlässt
nichts. Sein Gateway hat `scripts: { enabled: true }` ([Transaktionen](Transactions.md#scripts)).

```java
Country[] committed = client.executeScript(INSERT_AND_RENAME, Map.of("country", country), null, Country[].class);
try {
	client.executeScript(INSERT_AND_FAIL, Map.of("country", new Country().setName("Brazil").setIso3("BRA")), null);
} catch (GatewayException e) {
	System.out.println("rolled back: " + e.status() + " " + e.getMessage());
}
```

### 06 Typed query {#java-06-typed-query}

[labs/java/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query): die
Abfragen eines Repositorys mit dem Metamodell seiner Entität (`QCountry`), vom Compiler geprüft; ihre Werte als
Variablen, nie in ihrem Text; Includes mit eigenen Klauseln, Aggregate mit `having`, Löschen
([Typisierte Abfragen](Repositories.md#typed)).

```java
var many = states.query(QState::new)
	.having(s -> Fn.count().gt(30))
	.map(s -> Projection.of("country", s.country().name).and("states", Fn.count()))
	.sort(s -> s.country().name);
System.out.println(many.text());
for (Total total : many.list(Total.class)) System.out.println(total.country() + " " + total.states());
```

### 10 Fetch and read {#java-10-fetch}

[labs/java/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch): die Administration
des Gateways aus der Anwendung, mit dem `AdminClient` (eine Sitzung mit dem API-Schlüssel, `command`); was eine
Datenbank hat, wie λORM es liest (`structure`: Tabellen, Spalten, Typen, Schlüssel, Relationen); die Unterschiede
zwischen Datenbank und Schema (`fetch`, als Job). MariaDB mit den Tabellen von Northwind, von ihrem eigenen Skript
angelegt; kein `dgw` ([Administration](Admin.md)).

```java
AdminClient admin = new AdminClient("http://localhost:9292");
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));
JsonNode structure = admin.structure("lab", null, null);
AdminClient.Job fetch = admin.command("lab", "fetch", null);
```

### 11 Pull {#java-11-pull}

[labs/java/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull): der Befehl `pull` aus
der Anwendung: seine Vorschau (das Diff der `lambdaORM.yaml`) und sein Job; das Gateway schreibt die `lambdaORM.yaml`
mit ihren Kommentaren, und danach findet `fetch` keine Unterschiede. MariaDB mit Northwind.

```java
JsonNode preview = admin.preview("lab", "pull", null);
AdminClient.Job pulled = admin.command("lab", "pull", null);
```

### 12 Introspect {#java-12-introspect}

[labs/java/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect): der
Befehl `introspect` aus der Anwendung: die Entitäten einiger Daten (`countries.json`) im Schema, und ihre Tabellen.
MariaDB.

```java
Map<String, Object> request = Map.of("data", JSON.readTree(new File("countries.json")), "name", "Countries");
JsonNode preview = admin.preview("lab", "introspect", request);
AdminClient.Job job = admin.command("lab", "introspect", request);
```

### 13 Incorporate {#java-13-incorporate}

[labs/java/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate): der
Befehl `incorporate` aus der Anwendung: die Entitäten der Daten im Schema, ihre Tabellen und die Daten; dann die Daten
mit dem Client abgefragt. MariaDB.

```java
AdminClient.Job job = admin.command("lab", "incorporate", request);
JsonNode argentina = client.execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
	Map.of("name", "Argentina"), null);
```

### 20 JPA {#java-20-jpa}

[labs/java/20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): das Gateway aus Jakarta
Persistence 3.2, mit dem Provider des Data Gateways (`data-gateway-jpa-3.2`); die Entitätsklassen mit den Annotationen
von JPA, geschrieben von `dgw build -l java --jpa`; ein `EntityManager`, der persistiert, findet, mit JPQL abfragt,
aktualisiert und entfernt. Sein Gateway hat `scripts` und `transactions` aktiviert ([JPA](Jpa.md)).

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
eine Spring-Boot-3-Anwendung mit Spring Data JPA auf dem Gateway: der Starter `data-gateway-jpa-spring-boot-3-starter`
anstelle von `spring-boot-starter-data-jpa`, kein Hibernate, kein JDBC, keine `DataSource`; die Repositories wie
gewohnt (`JpaRepository`, abgeleitete Abfragen, Seiten und Sortierungen, `@Query` mit JPQL und Projektionen);
`@Transactional` als Transaktion auf dem Gateway ([Spring Boot](Spring.md)).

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

Dieselben Labs in Kotlin mit Gradle (`build.gradle.kts` mit `kotlin("jvm")` und dem Java-Client), ausgeführt mit
`gradle run -q --console=plain`. `dgw build -l kotlin` schreibt `Model.kt` (Data Classes), die Repositories und
`Metamodel.kt` ([Kotlin](Kotlin.md)).

| Lab | Was es zeigt |
| --- | --- |
| [01 Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/01-basic) | `dgw build -l kotlin`, die Länder einer Datei mit ihren Bundesstaaten eingefügt und in das Modell abgefragt |
| [02 Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/02-queries) | include, sort, page, map, Aggregate, Variablen; Zeilen in das Modell oder in eine Klasse des Programms |
| [03 Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/03-repository) | die Repositories von `dgw build`: Einfügen mit Relationen, first, update, delete |
| [04 Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/04-repository-query) | die Abfragen eines Repositorys nach ihren Klauseln |
| [05 Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/05-transaction) | mehrere Schreibvorgänge in einem Skript; ein scheiterndes Skript hinterlässt nichts |
| [06 Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/06-typed-query) | `countries.query(::QCountry)` mit Kotlin-Lambdas |
| [10 Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch) | der `AdminClient`, `structure` und `fetch` |
| [11 Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/11-pull) | Vorschau und Job von `pull` |
| [12 Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/12-introspect) | `introspect` einiger Daten |
| [13 Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/13-incorporate) | `incorporate` einiger Daten, danach abgefragt |

```kotlin
val argentina = countries.query(::QCountry)
    .filter { it.iso3.eq("ARG") }
    .include { country -> country.states().filter { it.name.startsWith("B") }.sort { it.name } }
    .first() ?: error("no Argentina")
```

## Das Spring-Lab des Repositorys {#spring-lab}

Das [Spring-Lab](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) (`lab/spring-jpa` des
Repositorys des Data Gateways) ist ein Shop mit Spring Boot 3.5 und Spring Data JPA, unverändert auf dem Provider des
Gateways und auf Hibernate ausgeführt, gegen dasselbe PostgreSQL, mit einem Bericht nebeneinander
(`lab/spring-jpa/run.sh`). Es läuft aus einem Checkout dieses Repositorys und braucht den daraus installierten
Provider. Seine Ergebnisse stehen unter [Spring Boot](Spring.md#measured).
