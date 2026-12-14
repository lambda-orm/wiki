# Cliente de Java {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(0.8.0, paquete `io.github.lambdaorm.gateway`) es el cliente de Java del Data Gateway: la misma API que los otros
clientes, sobre todos los transportes, para Java 17 o posterior y para Kotlin. HTTP y WebSocket son los de
`java.net.http`; su única dependencia es [Jackson](https://github.com/FasterXML/jackson-databind). Sobre él, los
[proveedores de JPA](#jpa) permiten que una aplicación de Jakarta Persistence o Spring Data JPA use el gateway en lugar
de Hibernate y JDBC.

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-client</artifactId>
  <version>0.8.0</version>
</dependency>
```

Con Gradle: `implementation("io.github.lambda-orm:data-gateway-client:0.8.0")`.

## Paso a paso {#step-by-step}

Estos pasos usan el gateway de [Primeros pasos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
y los datos importados). Sus claves son `reader-demo-key` (lee) y `backend-demo-key` (también escribe).

**1. El proyecto.** Un `pom.xml` con la dependencia de arriba, `<maven.compiler.release>17</maven.compiler.release>` y
`<exec.mainClass>shop.Main</exec.mainClass>` en sus propiedades.

**2. Dónde está el gateway**, en el entorno:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, manejar los errores.** `src/main/java/shop/Main.java`:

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

**4. Ejecutarlo.**

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.0
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Con `DATA_GATEWAY_API_KEY=backend-demo-key` la escritura llega a la base de datos, que rechaza la categoría repetida:
`it already exists`, el código `UNIQUE` en cualquier base de datos. Con `DATA_GATEWAY_URL=ws://localhost:8083/` o
`mcp+http://localhost:8081/` el mismo código va por WebSocket o MCP.

## Conectar {#connect}

`GatewayClient.connect(url, options)` da un cliente que se puede usar desde varios hilos; ciérralo (`try (…)`). Las
operaciones bloquean hasta que el gateway responde: con hilos virtuales, tantos como necesites.

| `GatewayOptions.builder()` | Entorno | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | la cadena de conexión cuando `connect` recibe `null` |
| `.apiKey(key)` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `.token(token)`, `.tokenSupplier(() -> …)` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer`; el supplier se consulta en cada petición |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | un usuario del gateway y su contraseña, como `Authorization: Basic` |
| `.header(name, value)`, `.timeout(duration)`, `.stage(stage)` | | otra cabecera, el tiempo de cada operación (30 s), el stage de cada consulta |
| `.traceparent(supplier)` | | el contexto W3C de la traza de cada petición |
| `.truncatedRows()` | | MCP: una lista cortada en `mcp.maxRows` da sus filas en lugar del error `TRUNCATED` |

## Consultas {#queries}

`data` es un `Map`, un record, un POJO o un `JsonNode`; un resultado es un `JsonNode`, o un tipo tuyo con una `Class` o
un `TypeReference`.

| | |
| --- | --- |
| `execute(query, data, options)`, `execute(…, Product.class)`, `execute(…, typeReference)` | ejecuta una consulta: sus filas, o lo que responde una escritura |
| `executeScript(script, data, options)` | un script de λORM en una transacción (`scripts.enabled`) |
| `queries()`, `query(name, data, options)` | las consultas con nombre, y una por su nombre |
| `callProcedure(name, parameters, options)` | un procedimiento o función de una base de datos que declara el schema: `{ out, rows, value }` |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | lo que una consulta ejecutaría, leería, devolvería, necesitaría y comprobaría |
| `schema().entities()`, `.entity(name)`, `.search(text)`, `.describe(List.of(…))`, … | el schema tal como lo cargó el gateway |
| `stage().exists(s)`, `.export(s)`, `.importData(s, data)` | los datos de un stage |
| `general().version()`, `.health()`, `.ping()`, `.schemas()`, `schema().typings()`, `whoami()` | [el gateway](../index.md#gateway-files) |

## Repositorios {#repositories}

[`dgw build -l java`](../cli/index.md#build) escribe el modelo de un schema (una clase por entidad) y un repositorio por
entidad, sobre `Repository<T>` del cliente: `insert`, `bulkInsert`, `update`, `merge`, `upsert`, `delete`,
`bulkDelete`, `bulkMerge`, `list`, y `query()`, una consulta por sus cláusulas (`filter`, `include`, `having`, `map`,
`sort`, `page`) que se ejecuta con `execute`, `list`, `first`, `deleteAll`, `updateAll`.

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

## Consultas tipadas {#typed}

`repository.query(QCountry::new)` construye una consulta con el metamodelo de la entidad, que `dgw build -l java`
escribe junto a su clase (`QCountry.java`): comprobada por el compilador, solo con las expresiones de λORM
(comparaciones, `and`, `or`, `not`, `in`, `between`, `isNull`, `like`, `startsWith`, las funciones de textos, números
y fechas, agregados). Cada valor va a los datos de la consulta como variable (`_v1`, `_v2`…), nunca a su texto.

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

## Transacciones {#transactions}

`executeScript` ejecuta un script de λORM en una transacción. Una transacción interactiva (gateway ≥ 9.6,
`transactions.enabled` y la acción `transaction`) es `begin(options)`: una `Transaction` cuyas consultas ven lo que
escribió, por REST, WebSocket y MCP. `close()` revierte una que no se confirmó.

```java
try (Transaction tx = client.begin(null)) {
	JsonNode category = tx.execute("Categories.insert()", Map.of("name", "Drinks"));
	tx.execute("Products.insert()", Map.of("name", "Mate", "categoryId", category.get("id").asLong(), "price", 10));
	tx.commit();
}
```

## Streams {#stream}

`stream(query, data, options)` da un `RowStream` (REST y WebSocket): `nextBatch(type)` da sus filas de a un lote a
medida que el gateway las lee, `QueryOptions.batchSize(n)` filas cada uno, hasta `null`; cerrarlo antes del final
detiene la lectura en el gateway ([streaming](../index.md#stream)).

```java
try (RowStream s = gw.stream("Orders.include(p => p.details)", null, new QueryOptions().batchSize(500))) {
	for (List<Order> batch; (batch = s.nextBatch(Order.class)) != null; ) process(batch);
}
```

## Cliente de administración {#admin}

`AdminClient` es el cliente del puerto `management`: sesiones, workspaces, el `lambdaORM.yaml`, los comandos de λORM
como jobs, `build`, `structure`. Por REST por defecto, o por el MCP de management con `AdminTransport.MCP`
([el cliente de administración](../index.md#admin)); `tools()` y `callTool(name, arguments)` en ambos. Las herramientas
que escriben necesitan `mcp.adminWrites: true` en el gateway: sin él, `FORBIDDEN`.

```java
AdminClient admin = new AdminClient("http://localhost:9292", AdminTransport.MCP);
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));     // the session: always REST
JsonNode workspaces = admin.workspaces();                           // admin_workspaces
AdminClient.Job job = admin.command("lab", "push", Map.of("stage", "default"));
```

## Errores {#errors}

Toda operación que falla lanza una `GatewayException` (no comprobada), con un `code()` que es el mismo en todos los
transportes ([los códigos](../index.md#errors)); `name()`, `status()`, `dbCode()`, `category()`, `entity()`, `action()` y
`suggestions()` dicen más.

```java
try {
	gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
} catch (GatewayException e) {
	if (e.is(ErrorCode.UNIQUE)) { /* already exists */ }
}
```

## Kotlin {#kotlin}

Kotlin usa el mismo cliente. [`dgw build -l kotlin`](../cli/index.md#build) escribe el modelo como data classes (`Model.kt`),
sus repositorios y metamodelos:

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

Los proveedores de JPA (0.2.1, en [`packages/client-java/jpa`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa))
son proveedores de Jakarta Persistence sobre el cliente de Java: el `EntityManager` de una aplicación ejecuta consultas
y scripts de λORM a través del gateway, sin Hibernate, JDBC ni un `DataSource`. El gateway no sabe nada de JPA: el
schema, sus sources, views y permisos son los de su `lambdaORM.yaml`.

| Artefacto | Jakarta Persistence | Para |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 3.1 | Jakarta EE 10, Spring Boot 3, las aplicaciones de Hibernate 6 |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 3.2 | Jakarta EE 11, Spring Boot 4, las aplicaciones de Hibernate 7 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3.1 | Spring Boot 3 y Spring Data JPA |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 3.2 | Spring Boot 4 y Spring Data JPA |

Funcionan en Java 17, 21 y 25, y necesitan un gateway con `scripts: { enabled: true }`.

**La unidad de persistencia**, `META-INF/persistence.xml`:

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

Sus otras propiedades: `lambdaorm.gateway.token`, `view`, `stage`, `validation` (`strict` o `lenient`) y
`transactions`: `auto` (por defecto: un script hasta que un `flush()`, una consulta con cambios pendientes o el
`persist` de un id `IDENTITY` necesitan una transacción interactiva), `script` (las escrituras en un script en el
commit) o `interactive` (`auto` e `interactive` necesitan un gateway ≥ 9.6 con `transactions.enabled`).

**Las entidades** tienen los nombres del dominio de λORM (`@Entity(name = "Countries")`); `@Table` y `@Column` no hacen
falta, λORM mapea el dominio a sus sources. [`dgw build -l java --jpa`](../cli/index.md#build) (o `-l kotlin --jpa`) las escribe
a partir del schema. La factory las comprueba contra el dominio al arrancar.

```java
EntityManagerFactory emf = Persistence.createEntityManagerFactory("lab");
EntityManager em = emf.createEntityManager();
em.getTransaction().begin();
em.persist(argentina);              // with its states, by the cascade
em.getTransaction().commit();       // one script of λORM: all of it is written, or none
List<Country> countries = em.createQuery("SELECT c FROM Countries c WHERE c.region = :region", Country.class)
	.setParameter("region", "Americas").getResultList();
```

`find`, `persist`, `merge`, `remove`, `refresh`, cascadas, JPQL y Criteria (traducidos a consultas de λORM), entity
graphs, colecciones `LAZY` leídas por lotes, y consultas nativas, que son consultas de λORM (el gateway no ejecuta SQL
de un cliente). Lo que aún no está (subconsultas, `CASE`, locks) falla con un error que lo dice.

**Spring Boot.** El starter de cada versión trae el proveedor y Spring Data JPA, en lugar de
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

Con `@EnableJpaRepositories` en la aplicación, Spring Data JPA funciona como sobre Hibernate: `JpaRepository`,
consultas derivadas, `@Query` de JPQL (o `nativeQuery = true` de λORM), `Pageable` y `Sort`, specifications,
proyecciones, `@EntityGraph`, auditoría. Un `@Transactional` es una transacción en el gateway.

## Labs {#labs}

Los [labs de Java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) | `dgw build`, insertar y consultar en el modelo |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries) | include, sort, page, map, agregados, variables |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) | los repositorios que escribe `dgw build` |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) | las consultas de un repositorio por sus cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) | varias escrituras en un script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) | el metamodelo `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) | las bases de datos frente al schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) | el schema desde las bases de datos |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) | el schema desde un archivo de datos |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) | el schema, las tablas y los datos desde un archivo de datos |
| [JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa) | Jakarta Persistence 3.2 con el proveedor del gateway |
| [Spring Data JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa) | Spring Boot y Spring Data JPA sobre el gateway |

Los [labs de Kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin), con el cliente de Java:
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
