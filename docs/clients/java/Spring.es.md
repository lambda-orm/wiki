# Spring Boot {#spring}

Los starters ejecutan Spring Data JPA sobre el gateway: el [proveedor JPA](Jpa.md), Spring Data JPA y `spring-aspects`
(su auditoría), en lugar de `spring-boot-starter-data-jpa`, sin Hibernate, JDBC, driver ni `DataSource`.

| Starter | Spring Boot | Jakarta Persistence |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3 (construido sobre 3.5) | 3.1 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 4 (construido sobre 4.2) | 3.2 |

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-jpa-spring-boot-4-starter</artifactId>
  <version>0.2.1</version>
</dependency>
```

El gateway necesita `scripts: { enabled: true }` y, para el modo por defecto de las transacciones,
`transactions: { enabled: true }` con un `maxPerCredential` de al menos los hilos de la aplicación ([abajo](#transactions)).

## Configuración {#configuration}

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
| `url` | la URL del gateway con su esquema; sin ella el starter no configura nada |
| `api-key`, `token` | la credencial (una API key, o un token bearer) |
| `stage`, `view` | el stage y la vista (un `view.role`) de las consultas; por defecto los de la conexión |
| `batch-size` | cuántas colecciones `LAZY` lee una lectura a la vez |
| `log-values` | el log de las consultas (DEBUG de `io.github.lambdaorm.gateway.jpa.query`) muestra sus valores |
| `open-in-view` | un `EntityManager` por cada petición web, para poder leer las relaciones `LAZY` mientras se arma la respuesta (true por defecto, como hace Spring Boot) |
| `properties` | cualquier otra propiedad de la unidad de persistencia ([JPA](Jpa.md#persistence-unit)) |

## Lo que configura {#auto-configuration}

Con `spring.lambdaorm.gateway.url` la autoconfiguración crea:

- el `EntityManagerFactory` de las entidades de los paquetes de la aplicación (los de `@SpringBootApplication`), salvo
  que la aplicación defina uno;
- su `JpaTransactionManager`: un `@Transactional` es una transacción del gateway;
- los listeners de entidades como beans de Spring: el `AuditingEntityListener` de `@EnableJpaAuditing` recibe su handler;
- el `ValidatorFactory` de la aplicación, para Bean Validation;
- en una aplicación web servlet, el `OpenEntityManagerInViewInterceptor` (`open-in-view`);
- la traducción de las excepciones del gateway a las de Spring ([Errores](#errors)).

Los repositorios necesitan `@EnableJpaRepositories` en la aplicación: la autoconfiguración de Spring Boot para ellos
pide un `DataSource`.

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

Spring Data JPA funciona sobre él como sobre cualquier proveedor: `JpaRepository`, consultas derivadas, `@Query` de
JPQL (los nombres del dominio de λORM), `@Query(nativeQuery = true)` de λORM, `Pageable` y `Sort`, `Slice`, `Stream`,
specifications, query by example, proyecciones (interfaces y `SELECT NEW` de records), `@EntityGraph`, `@Modifying`,
`@Lock`, auditoría.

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

Las entidades son las de [`dgw build -l java --jpa`](Repositories.md#build) (escritas en un paquete bajo el de la
aplicación, para que Spring las encuentre) o las tuyas, con los nombres del dominio ([JPA](Jpa.md#entities)).

**JPQL, no HQL.** Con un proveedor que no es Hibernate, Spring Data valida cada `@Query` con la gramática de JPQL al
arrancar el contexto: lo que solo acepta HQL lo detiene (`BadJpqlGrammarException`). Visto en aplicaciones escritas
para Hibernate: un parámetro llamado `:min` (una función de JPQL), `ORDER BY sum(…)` (ordenar por un agregado del
`SELECT`), un alias en un `JOIN FETCH` (usa un `@EntityGraph`).

Ordenar por una propiedad de una relación opcional (`Sort.by("country.name")`, un `LEFT JOIN` en el `ORDER BY`)
necesita la relación declarada con `join: left` en el esquema; sin eso, el error lo dice.

## Transacciones {#transactions}

Un `@Transactional` es una transacción del proveedor, en el modo de `lambdaorm.gateway.transactions`
([JPA](Jpa.md#transactions)):

- **`auto`** (por defecto) es lo que espera una aplicación Spring: una transacción es un script en su commit hasta que
  necesita una interactiva, y un `save` de una entidad cuyo id genera la base de datos (`IDENTITY`) es uno de esos
  casos, así `repository.save(order).getId()` dentro de un `@Transactional` tiene el id, como en JDBC.
- **`script`** escribe un commit en una ida y vuelta (un `saveAll` de muchas entidades es rápido), pero un id
  `IDENTITY` solo está después del commit: para aplicaciones que asignan sus ids (un `UUID`) o no los leen dentro de
  la transacción.
- **`interactive`**: toda transacción es interactiva desde su inicio.

Una transacción interactiva retiene una conexión del gateway mientras dura: el gateway necesita un
`transactions.maxPerCredential` (5 por defecto) de al menos los hilos de la aplicación que abren una a la vez (los del
servidor web, por ejemplo 32). Un gateway sin transacciones interactivas convierte `auto` en `script`, con una
advertencia. `PESSIMISTIC_WRITE` (`@Lock`) funciona en ellas.

```yaml
# data-gateway.config.yaml
scripts: { enabled: true }
transactions: { enabled: true, maxPerCredential: 32 }
```

## Errores {#errors}

Las excepciones del proveedor son las de JPA, y Spring las traduce como para cualquier proveedor: una
`OptimisticLockException` es una `ObjectOptimisticLockingFailureException`… El starter agrega lo que nombra el gateway:

| Del gateway | Excepción de Spring |
| --- | --- |
| una clave única, una clave duplicada | `DuplicateKeyException` |
| una clave foránea, un not null, un check | `DataIntegrityViolationException` |

Un `@RestControllerAdvice` puede llevarlas a 409, como con cualquier otro proveedor.

## Medido {#measured}

El [lab de Spring](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) del repositorio ejecuta una
tienda de Spring Boot 3.5 y Spring Data JPA (un catálogo, clientes y pedidos, una API REST, Bean Validation, auditoría,
la capa de servicios de una aplicación real) **sin cambios** sobre el proveedor del gateway y sobre Hibernate con
JDBC, contra el mismo PostgreSQL, con las mismas comprobaciones (gateway 9.6, Hibernate 6.6.53, 2000 productos, 500
clientes):

| | gateway (`auto`) | gateway (`script`) | gateway (`interactive`) | Hibernate 6.6 |
| --- | --- | --- | --- | --- |
| comprobaciones | 45 ok, 1 hueco | 36 ok, 8 fallos, 2 huecos | 45 ok, 1 hueco | 46 ok |
| seed: 2000 productos con tags | 5,1 s | 0,39 s | 5,4 s | 0,91 s |
| 8 hilos × 25 pedidos sobre 5 productos | 404 pedidos/s | — | 474 pedidos/s | 575 pedidos/s |
| GET de una página de una búsqueda | 7,9 ms | 7,2 ms | 18,3 ms | 7,5 ms |
| GET de un pedido con sus líneas | 4,7 ms | 5,5 ms | 6,0 ms | 3,5 ms |
| POST de un pedido | 10,5 ms | 10,3 ms | 10,7 ms | 6,0 ms |

El hueco que queda es una consulta nativa SQL (el gateway no ejecuta SQL de un cliente); los fallos de `script` son
los ids leídos dentro de la transacción. Las lecturas tardan más o menos lo de Hibernate sobre JDBC hasta 1,4 veces
(el HTTP del gateway, la traducción de cada consulta), las escrituras 1,7 veces; la concurrencia de versiones funciona
igual (ni stock perdido ni sobrevendido).

## Labs {#labs}

[21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa): Spring
Boot 3 y Spring Data JPA sobre el gateway, paso a paso ([Labs](Labs.md)); y el
[lab de Spring](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) del repositorio, arriba.
