# Labs {#labs}

El repositorio [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) tiene una serie de labs para cada
cliente. Cada uno es una carpeta con un README que lo construye paso a paso, desde una carpeta vacía: los archivos a
crear, los comandos a ejecutar y lo que imprimen. Los
[labs de Java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java) usan Maven; los
[labs de Kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) son los mismos labs en Kotlin,
con Gradle.

## Lo que tiene cada lab {#setup}

- **Requisitos**: Docker, Java 17 o posterior y Maven 3.9 (Gradle 8 para Kotlin); para los labs que preparan el
  esquema con él, [`dgw`](../cli/index.md) (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`).
- **El gateway y la base de datos en Docker Compose**: la imagen `flaviorita/data-gateway:latest`, su configuración en
  `/config/data-gateway.config.yaml`, el `lambdaORM.yaml` del lab montado como el workspace del esquema `lab`. Las
  bases de datos no publican ningún puerto: solo el gateway llega a ellas.
- **Un `.env`** con las variables de la base de datos, la conexión de la fuente (`CNN_POSTGRES`, `CNN_MARIADB`) y
  `LAB_API_KEY`, la API key del usuario `lab`.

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

Los labs del cliente siguen así:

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

La aplicación se conecta al puerto de datos (`http://localhost:9291/lab`) con la API key; `dgw` (o el `AdminClient` de
la aplicación, en los labs 10 a 13) usa el puerto `management` (`http://localhost:9292`). Los datos de los labs están
en [`source/`](https://github.com/lambda-orm/data-gateway-labs/tree/main/source) del repositorio: `countries/data.json`
(países con sus estados), `countries/countries.json`, `northwind/northwind-mysql.sql`.

## Java {#java}

Necesitan el Data Gateway 9.3.0 o posterior y el cliente 0.6.0 o posterior; las consultas tipadas, 9.6.0 y 0.7.0;
JPA y Spring Data JPA, 9.6.0 y los proveedores 0.2.0.

### 01 Basic {#java-01-basic}

[labs/java/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic): el modelo de un
esquema con `dgw build`; los países de un archivo insertados con sus estados y consultados con el cliente; las filas
leídas en el modelo. PostgreSQL, las entidades `Countries` y `States`.

```java
List<Country> data = JSON.readValue(new File("data.json"), new TypeReference<List<Country>>() {});
client.execute("Countries.bulkInsert().include(p => p.states)", data, null);
List<Country> result = client.execute(
	"Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))",
	null, null, new TypeReference<List<Country>>() {});
```

### 02 Queries {#java-02-queries}

[labs/java/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries): consultas de
λORM como texto (`include`, `sort`, `page`, `map`, agregados, variables), sus filas leídas en el modelo o en un record
del programa (la forma de un `map`).

```java
record ByRegion(String region, int count) {}
List<ByRegion> regions = client.execute("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))",
	null, null, new TypeReference<List<ByRegion>>() {});
client.execute("Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
	Map.of("region", "Oceania"), null);
```

### 03 Repository {#java-03-repository}

[labs/java/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository): los
repositorios que escribe `dgw build`: insertar con relaciones, `first`, `update`, `delete`
([Repositorios](Repositories.md#repository)).

```java
CountryRepository countries = new CountryRepository(client);
countries.insert(country, "p => p.states");
Country arg = countries.query().filter("p => p.iso3 == 'ARG'").first(null);
arg.setName(arg.getName() + "1");
countries.update(arg);
```

### 04 Repository query {#java-04-repository-query}

[labs/java/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query):
las consultas de un repositorio por sus cláusulas (`filter`, `include`, `map`, `sort`); insertar, leer la primera fila y
borrar con una consulta del repositorio ([Consultas por sus cláusulas](Repositories.md#query)).

```java
countries.query().include("p => p.states").bulkInsert(data);
Country first = countries.query()
	.filter("p => p.name.startsWith(letter)")
	.include("p => p.states.filter(s => s.name.startsWith('B'))")
	.sort("p => p.name")
	.first(Map.of("letter", "B"));
```

### 05 Transaction {#java-05-transaction}

[labs/java/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction): varias
escrituras en una transacción, un script de λORM que ejecuta el gateway; un script que falla no deja nada escrito. Su
gateway tiene `scripts: { enabled: true }` ([Transacciones](Transactions.md#scripts)).

```java
Country[] committed = client.executeScript(INSERT_AND_RENAME, Map.of("country", country), null, Country[].class);
try {
	client.executeScript(INSERT_AND_FAIL, Map.of("country", new Country().setName("Brazil").setIso3("BRA")), null);
} catch (GatewayException e) {
	System.out.println("rolled back: " + e.status() + " " + e.getMessage());
}
```

### 06 Typed query {#java-06-typed-query}

[labs/java/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query): las
consultas de un repositorio con el metamodelo de su entidad (`QCountry`), comprobadas por el compilador; sus valores
como variables, nunca en su texto; includes con sus propias cláusulas, agregados con `having`, borrados
([Consultas tipadas](Repositories.md#typed)).

```java
var many = states.query(QState::new)
	.having(s -> Fn.count().gt(30))
	.map(s -> Projection.of("country", s.country().name).and("states", Fn.count()))
	.sort(s -> s.country().name);
System.out.println(many.text());
for (Total total : many.list(Total.class)) System.out.println(total.country() + " " + total.states());
```

### 10 Fetch and read {#java-10-fetch}

[labs/java/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch): la administración
del gateway desde la aplicación, con el `AdminClient` (una sesión con la API key, `command`); lo que tiene una base de
datos tal como la lee λORM (`structure`: tablas, columnas, tipos, claves, relaciones); las diferencias entre la base de
datos y el esquema (`fetch`, como job). MariaDB con las tablas de Northwind, creadas por su propio script; sin `dgw`
([Administración](Admin.md)).

```java
AdminClient admin = new AdminClient("http://localhost:9292");
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));
JsonNode structure = admin.structure("lab", null, null);
AdminClient.Job fetch = admin.command("lab", "fetch", null);
```

### 11 Pull {#java-11-pull}

[labs/java/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull): el comando `pull`
desde la aplicación: su vista previa (el diff del `lambdaORM.yaml`) y su job; el gateway escribe el `lambdaORM.yaml`
conservando sus comentarios, y después `fetch` no encuentra diferencias. MariaDB con Northwind.

```java
JsonNode preview = admin.preview("lab", "pull", null);
AdminClient.Job pulled = admin.command("lab", "pull", null);
```

### 12 Introspect {#java-12-introspect}

[labs/java/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect): el
comando `introspect` desde la aplicación: las entidades de unos datos (`countries.json`) en el esquema, y sus tablas.
MariaDB.

```java
Map<String, Object> request = Map.of("data", JSON.readTree(new File("countries.json")), "name", "Countries");
JsonNode preview = admin.preview("lab", "introspect", request);
AdminClient.Job job = admin.command("lab", "introspect", request);
```

### 13 Incorporate {#java-13-incorporate}

[labs/java/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate): el
comando `incorporate` desde la aplicación: las entidades de los datos en el esquema, sus tablas y los datos; luego los
datos consultados con el cliente. MariaDB.

```java
AdminClient.Job job = admin.command("lab", "incorporate", request);
JsonNode argentina = client.execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
	Map.of("name", "Argentina"), null);
```

### 20 JPA {#java-20-jpa}

[labs/java/20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): el gateway desde
Jakarta Persistence 3.2, con el proveedor del Data Gateway (`data-gateway-jpa-3.2`); las clases de entidades con las
anotaciones de JPA escritas por `dgw build -l java --jpa`; un `EntityManager` que persiste, busca, consulta con JPQL,
actualiza y elimina. Su gateway tiene `scripts` y `transactions` habilitados ([JPA](Jpa.md)).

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
una aplicación Spring Boot 3 con Spring Data JPA sobre el gateway: el starter `data-gateway-jpa-spring-boot-3-starter`
en lugar de `spring-boot-starter-data-jpa`, sin Hibernate, sin JDBC, sin `DataSource`; los repositorios como siempre
(`JpaRepository`, consultas derivadas, páginas y ordenamientos, `@Query` de JPQL con proyecciones); `@Transactional`
como una transacción en el gateway ([Spring Boot](Spring.md)).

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

Los mismos labs, en Kotlin con Gradle (`build.gradle.kts` con `kotlin("jvm")` y el cliente Java), ejecutados con
`gradle run -q --console=plain`. `dgw build -l kotlin` escribe `Model.kt` (data classes), los repositorios y
`Metamodel.kt` ([Kotlin](Kotlin.md)).

| Lab | Lo que muestra |
| --- | --- |
| [01 Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/01-basic) | `dgw build -l kotlin`, los países de un archivo insertados con sus estados y consultados en el modelo |
| [02 Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/02-queries) | include, sort, page, map, agregados, variables; filas en el modelo o en una clase del programa |
| [03 Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/03-repository) | los repositorios de `dgw build`: insertar con relaciones, first, update, delete |
| [04 Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/04-repository-query) | las consultas de un repositorio por sus cláusulas |
| [05 Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/05-transaction) | varias escrituras en un script; un script que falla no deja nada escrito |
| [06 Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/06-typed-query) | `countries.query(::QCountry)` con lambdas de Kotlin |
| [10 Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch) | el `AdminClient`, `structure` y `fetch` |
| [11 Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/11-pull) | la vista previa y el job de `pull` |
| [12 Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/12-introspect) | `introspect` de unos datos |
| [13 Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/13-incorporate) | `incorporate` de unos datos, luego consultados |

```kotlin
val argentina = countries.query(::QCountry)
    .filter { it.iso3.eq("ARG") }
    .include { country -> country.states().filter { it.name.startsWith("B") }.sort { it.name } }
    .first() ?: error("no Argentina")
```

## El lab de Spring del repositorio {#spring-lab}

El [lab de Spring](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) (`lab/spring-jpa` del
repositorio del Data Gateway) es una tienda de Spring Boot 3.5 con Spring Data JPA, ejecutada sin cambios sobre el
proveedor del gateway y sobre Hibernate, contra el mismo PostgreSQL, con un informe lado a lado
(`lab/spring-jpa/run.sh`). Corre desde un checkout de ese repositorio y necesita el proveedor instalado desde él. Sus
resultados están en [Spring Boot](Spring.md#measured).
