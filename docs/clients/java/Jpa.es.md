# JPA {#jpa}

Los proveedores JPA (0.5.0, en [`packages/client-java/jpa`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa))
son proveedores de Jakarta Persistence sobre el cliente Java: el `EntityManager` de una aplicación ejecuta consultas y
scripts de λORM a través del gateway, en lugar de un proveedor sobre JDBC como Hibernate o EclipseLink, y sin JDBC,
driver ni `DataSource`. El gateway no sabe nada de JPA: el esquema, sus fuentes, vistas y permisos son los de su
`lambdaORM.yaml`, y λORM (en Rust, dentro del gateway) mapea el dominio a las bases de datos.

## Los artefactos {#artifacts}

Un artefacto por cada versión de Jakarta Persistence; el mismo código dentro, la misma configuración:

| Artefacto | Jakarta Persistence | Para |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 3.1 | Jakarta EE 10, Spring Boot 3, las aplicaciones de Hibernate 6 |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 3.2 | Jakarta EE 11, Spring Boot 4, las aplicaciones de Hibernate 7 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3.1 | Spring Boot 3 y Spring Data JPA ([Spring Boot](Spring.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 3.2 | Spring Boot 4 y Spring Data JPA ([Spring Boot](Spring.md)) |

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-jpa-3.2</artifactId>
  <version>0.5.0</version>
</dependency>
```

- **Java 17, 21 y 25** (el bytecode es de Java 17). No se retiene ningún monitor mientras se espera al gateway: los
  hilos virtuales no quedan fijados.
- **El module path**: cada jar tiene su nombre (`io.github.lambdaorm.gateway.jpa`, `…jpa.core`, `…jpa.adapter`), y los
  paquetes de las entidades tienen que estar abiertos al core, que lee y escribe sus campos por method handles:
  `opens com.acme.shop.domain to io.github.lambdaorm.gateway.jpa.core;` en `module-info.java`.
- **El gateway** necesita `scripts: { enabled: true }` (las escrituras de una transacción van en un script) y, para el
  modo por defecto de las transacciones, `transactions: { enabled: true }` (gateway ≥ 9.6).

Los módulos de dentro: un core sin Jakarta Persistence ni cliente (`data-gateway-jpa-core`: el contexto de
persistencia, la unidad de trabajo como un script de λORM, la traducción de JPQL), sus adaptadores
(`data-gateway-jpa-adapters`: el cliente Java, las anotaciones de Jakarta) y los proveedores finos de 3.1 y 3.2, con
los mismos nombres de clase: cambiar de versión es cambiar la dependencia. 3.2 agrega `runInTransaction` y
`callInTransaction`, `PersistenceConfiguration`, las opciones de `find`, `refresh` y `lock`, `getReference(entity)`,
`callWithConnection` (la conexión es el `GatewayClient`) y el timeout de una transacción.

## Las bases de datos {#databases}

El proveedor funciona sobre cualquier fuente de λORM: el gateway, no el proveedor, habla con la base de datos. Los
dialectos (el `dialect:` de una fuente):

| Grupo | Dialectos |
| --- | --- |
| SQL relacional (servidor) | MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, DB2\*, DB2zOS\*, DB2iSeries\*, Informix\*, Firebird\*, MaxDB\*, Virtuoso\*, CrateDB |
| SQL relacional (nube) | AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW |
| Analíticas / data warehouse | Greenplum, Exasol\*, Vertica\*, Teradata\*, SapHana\*, Netezza\*, Databricks\*, Ocient\*, Kylin\* |
| Embebidas | SQLite (alias SqlLite), SQLjs, LibSQL, H2, HSQLDB\*, Derby\*, Access\*, Dbf\* |
| Columnares distribuidas (CQL) | Cassandra\*, ScyllaDB\* |
| Series temporales con SQL | TimescaleDB, GreptimeDB, DolphinDB\* |
| Series temporales por Http | InfluxDB, TDengine, Machbase, IoTDB, TimechoDB, Timestream\* |
| Documentos con el protocolo de MongoDB | MongoDB, FerretDB, CosmosDB\* (su API de MongoDB) |
| Documentos por Http | CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB |
| Clave-valor | Redis, Valkey, Etcd |
| Búsqueda de texto | Elasticsearch, OpenSearch, Solr |
| APIs | Http (REST), Grpc |

\* En desarrollo: ver [el estado de cada dialecto](../../schema/Engines.md#dialects).

Lo que puede hacer cada fuente (`Source.capabilities()`: transacciones, bloqueos de filas, joins, secuencias) decide
lo que el proveedor puede hacer con sus entidades: un bloqueo pesimista sobre una entidad cuya fuente no tiene
bloqueos de filas falla diciendo por qué (`States is on the source docs (MongoDB): it has no pessimistic locks`), y una
entidad sobre una fuente sin transacciones se advierte al arrancar (un commit que la escribe en varias sentencias no es
atómico).

## La unidad de persistencia {#persistence-unit}

`META-INF/persistence.xml`:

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

```java
EntityManagerFactory emf = Persistence.createEntityManagerFactory("lab");
```

Un valor `${env.NAME}` es la variable de entorno `NAME`. Sin `persistence.xml`:
`GatewayPersistence.createEntityManagerFactory(Map.of(GatewayPersistence.URL, "…"), Country.class, State.class)`, o
`GatewayPersistence.createEntityManagerFactory(client, Country.class, State.class)` con un `GatewayClient` ya
conectado. También se leen `META-INF/orm.xml` y los `<mapping-file>` de la unidad, como las anotaciones de las clases.

| Propiedad | |
| --- | --- |
| `lambdaorm.gateway.url` | la conexión del esquema, como la toma el cliente Java (`http://host:port/schema`, `ws://…`, MCP) |
| `lambdaorm.gateway.apiKey`, `lambdaorm.gateway.token` | la credencial |
| `lambdaorm.gateway.client` | un `GatewayClient` ya conectado, en lugar de la url (en el map de `createEntityManagerFactory`) |
| `lambdaorm.gateway.view` | la vista (un `view.role`) con que corren las consultas; también de un `EntityManager`, y hint de una consulta |
| `lambdaorm.gateway.stage` | el stage donde corren las consultas; también hint de una consulta |
| `lambdaorm.gateway.transactions` | `auto` (por defecto), `script` o `interactive` ([abajo](#transactions)) |
| `lambdaorm.gateway.validation` | `strict` (por defecto) o `lenient`: una clase con un problema frente al dominio se deja fuera en lugar de un error al arrancar, y usarla falla diciendo por qué |
| `lambdaorm.gateway.batchSize` | cuántas colecciones `LAZY` lee una lectura a la vez (por defecto, 50 la primera vez que se usa una colección y 1 000 desde la segunda, desde la 0.5.0) |
| `lambdaorm.gateway.lazyToOne` | (0.3.0) `true`: una relación a uno `LAZY` no se lee con su entidad; su campo es `null` hasta que la lee un `JOIN FETCH`, un entity graph o `PersistenceUnitUtil.load` (`false` por defecto) |
| `lambdaorm.gateway.readOnly` | (0.4.0) un hint de una consulta, `true`: sus entidades son solo para leer, ocupan menos memoria y sus cambios no se escriben; para lecturas grandes |
| `lambdaorm.gateway.logValues` | `true`: el log de las consultas muestra sus valores (enmascarados por defecto) |
| `lambdaorm.gateway.listeners` | una `Function<Class<?>, Object>` que da las instancias de los listeners de entidades (los beans de Spring) |
| `lambdaorm.gateway.traceparent` | el contexto de la traza de cada petición: un `Supplier<String>` (en el map), u `opentelemetry` para el span actual de OpenTelemetry (su API en el class path) |
| `lambdaorm.gateway.schemaTarget`, `lambdaorm.gateway.schemaMapping` | el `lambdaORM.yaml` a escribir desde las anotaciones, y el nombre de su mapping ([JPA primero](#jpa-first)) |
| `lambdaorm.gateway.admin.url`, `.admin.apiKey`, `.admin.token`, `.admin.user` | el puerto `management`, para la generación del esquema de JPA ([JPA primero](#jpa-first)) |
| `lambdaorm.gateway.scripts.ifNotExists` | `false`: los scripts DDL de la generación del esquema sin `IF NOT EXISTS` |
| `jakarta.persistence.validation.mode`, `…validation.factory`, `…validation.group.pre-persist`, `…pre-update`, `…pre-remove` | Bean Validation |
| `jakarta.persistence.lock.timeout` | 0: un bloqueo pesimista no espera |

## Las entidades {#entities}

Los nombres son los del dominio de λORM: `@Entity(name = "Countries")` es la entidad `Countries` (por defecto el nombre
simple de la clase), y el nombre de un campo es su propiedad o su relación. `@Table`, `@Column` y `@JoinColumn` no
hacen falta: λORM mapea el dominio a sus fuentes. La factory comprueba las clases contra el dominio del gateway al
crearse: una entidad, propiedad o relación que no tiene es un error entonces, no en la primera consulta.

```java
@Entity(name = "Countries")
public class Country {
    @Id
    private String iso3;
    private String name;
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)   // the relation manyToOne of λORM (a list)
    private List<State> states;
}

@Entity(name = "States")
public class State {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)       // autoIncrement
    private Long id;
    private String name;
    @ManyToOne                                                    // the relation oneToMany of λORM (one entity)
    private Country country;
}
```

[`dgw build -l java --jpa`](Repositories.md#build) (o `-l kotlin --jpa`) escribe estas clases desde el dominio del
gateway: una relación `composite` de λORM va con `cascade = ALL` y `orphanRemoval = true`, y una lista `composite` es
`EAGER`. Las clases que nombran sus tablas (`@Table`, `@Column`), o cuyo nombre de entidad no está en el dominio, se
**asocian por el mapping**: con la entidad de λORM que mapea esa tabla, cada campo con la propiedad que mapea su
columna, sean cuales sean sus nombres; una aplicación JPA corre sobre un esquema hecho por `dgw introspect` o por otra
aplicación.

### Lo que se mapea {#mapping}

| | |
| --- | --- |
| Ids | un `@Id`, un `@EmbeddedId`, varios `@Id` con un `@IdClass`; identidades derivadas (`@Id` sobre un `@ManyToOne` o `@OneToOne`, `@MapsId`). `@GeneratedValue` `IDENTITY`, `SEQUENCE`, `TABLE`, `AUTO`: el `autoIncrement` de λORM; `UUID` lo da el proveedor en `persist` |
| Valores | los tipos que lee Jackson (también las fechas de `java.time`); enums por nombre o `@Enumerated(ORDINAL)`; `@Convert`, `@Converter(autoApply = true)`; `@Column(insertable, updatable)` |
| Embebidos | `@Embedded`, `@Embeddable` (también records), aplanados: `@AttributeOverride`, si no el prefijo y el nombre (`addressStreet`) o el nombre |
| Relaciones | `@OneToMany`, `@ManyToOne`, `@OneToOne` (también el lado de `mappedBy`), `@ManyToMany` sobre la entidad de enlaces del dominio, con `cascade`, `orphanRemoval`, `fetch`; un `@OneToMany` por una tabla de enlaces; un `Map` por `@MapKey`, o por `@MapKeyColumn` de un `@OneToMany` por clave foránea |
| Colecciones de valores | `@ElementCollection` de valores básicos o embeddables: una entidad hija de λORM |
| Orden | `@OrderBy` (en memoria, al leer), `@OrderColumn` |
| Tablas | `@SecondaryTable` |
| Herencia | `SINGLE_TABLE` (un discriminador) y `JOINED` (una entidad hija por subclase), `@MappedSuperclass`; lecturas polimórficas. `TABLE_PER_CLASS` no se soporta (opcional en la especificación) |
| Versiones | `@Version` (`int`, `long`, `short`, un `Timestamp`, un `Instant`, un `LocalDateTime`): cada update y delete filtrado por ella; una escritura que no escribe ninguna fila hace fallar el commit con una `OptimisticLockException` |
| Callbacks | `@PrePersist`, `@PostPersist`, `@PreUpdate`, `@PostUpdate`, `@PreRemove`, `@PostRemove`, `@PostLoad`, `@EntityListeners`, `@ExcludeSuperclassListeners`, en el orden de la especificación |
| Bean Validation | con `jakarta.validation` y un proveedor en el class path: `AUTO`, `CALLBACK`, `NONE`, sus grupos |
| Acceso | por campo, o por propiedad (`@Id` en un getter, `@Access(PROPERTY)`) |

No se soporta: una clave de un `Map` en una columna de una tabla de enlaces o de valores, `@MapKeyJoinColumn`,
`@SqlResultSetMapping`, CDI para los listeners.

### Comprobaciones al arrancar {#checks}

Todas juntas, al crear la factory: **errores** (una `PersistenceException` con la lista) para lo que no puede funcionar
— el dominio de λORM, los ids, un `mappedBy` sin su dueño, un valor de discriminador repetido, dos estrategias en una
jerarquía, un converter de otro tipo; **advertencias** (`System.Logger` `io.github.lambdaorm.gateway.jpa`) para lo que
puede no funcionar — una clase o método final, un constructor que no es public ni protected, una clase de id sin
`equals`/`hashCode`, un tipo de Java que no encaja con el tipo de la propiedad, un primitivo en una propiedad que puede
ser null; y los permisos de la credencial (`/whoami`): una entidad que su rol solo puede leer, o no puede leer, y con
una vista, una entidad que la vista no tiene o una propiedad que oculta.

## El EntityManager {#entity-manager}

```java
EntityManager em = emf.createEntityManager();
em.getTransaction().begin();
em.persist(argentina);              // with its states, by the cascade
em.getTransaction().commit();       // all of it is written, or none

State cordoba = em.find(State.class, 1L);    // States.filter(p => p.id == key).include(p => p.country)
em.getTransaction().begin();
cordoba.setName("Córdoba");
em.getTransaction().commit();       // States.update(), only what changed

List<Country> countries = em.unwrap(GatewayEntityManager.class).query(Country.class,
    "Countries.filter(p => p.region == region).include(p => p.states)", Map.of("region", "Americas"));
```

- `find` lee la entidad y sus relaciones `EAGER` (`@ManyToOne` y `@OneToOne` por defecto) en una consulta de λORM; una
  entidad que ya está en el contexto es esa (el mapa de identidad).
- `persist`, `merge`, `remove`, `refresh`, `detach`, `contains`, `getReference`, `clear`, `flush`, y las cascadas.
- El commit escribe la unidad de trabajo: los inserts (una entidad después de las que referencia), los updates (solo
  las entidades que cambiaron, comparadas con lo leído) y los deletes (también los huérfanos). Las entidades de una
  clase van juntas en un `bulkInsert` hasta donde lo permiten sus dependencias; tres o más escrituras de la misma
  sentencia van en un bucle del script, así su longitud no crece con las filas.
- `GatewayEntityManager.query(type, query, data)` ejecuta una consulta de λORM y da sus entidades, gestionadas, con las
  relaciones de su `include`.
- **LAZY**: una colección `LAZY` se lee la primera vez que se usa, junto con la misma
  colección de las demás entidades del contexto, en una consulta (hasta `batchSize`: sin N+1). Una relación a uno se
  lee con su entidad. Usada después de cerrar su `EntityManager`, o con su entidad desconectada:
  `LazyInitializationException`. `PersistenceUnitUtil.isLoaded` lo dice; `load` (3.2) la lee.
- **`getReference`** (`getReferenceById` de Spring Data) da la entidad **sin leerla** (desde la 0.5.0): se lee la primera vez que se llama a uno
  de sus métodos, salvo el getter de su id. Ponerla en una relación no necesita ninguna petición.
    - Una que no existe: `EntityNotFoundException` cuando se usa, no en `getReference`. Si solo se pone en una relación, la clave foránea falla
      en el commit. Usada con su `EntityManager` cerrado: `LazyInitializationException`.
    - Es una instancia de una subclase (hecha con ByteBuddy, una dependencia que trae): en `equals` compare con `instanceof`, no con
      `getClass()`, y lea el otro objeto por sus getters.
    - Algunas clases se leen en el momento, como con `find`: las que son `final` o tienen un método `final`, un campo que no es privado ni
      protegido (salvo el id), un constructor privado sin argumentos o una relación en el id; las de una jerarquía de entidades; y las que otra
      entidad referencia por una columna que no es su id.
- **`getResultStream`** lee en lotes de 1 000 filas, sin todo el resultado en memoria (desde la 0.5.0). Sus entidades quedan en el contexto:
  llame a `em.clear()` cada algunos miles, y cierre el stream si lo deja antes del final. En una transacción interactiva, con un bloqueo, en una
  consulta nativa y por MCP lee la lista entera.
- **Entity graphs** (`@NamedEntityGraph`, `createEntityGraph`, los hints `jakarta.persistence.fetchgraph` y
  `loadgraph`) leen sus relaciones con las entidades en la misma consulta.
- `getMetamodel()`: el modelo JPA de la unidad, como lo leen Spring Data y Criteria; el metamodelo estático (`X_`) se
  llena al crear la factory.
- **El log**: cada consulta y script de λORM en DEBUG de `io.github.lambdaorm.gateway.jpa.query` (`System.Logger`: a
  SLF4J, JUL…), sus valores enmascarados salvo con `logValues`.
- **Procedimientos**: `createStoredProcedureQuery(name)` y `@NamedStoredProcedureQuery` llaman a los procedimientos y
  funciones que declara el esquema (`domain.procedures`, gateway ≥ 9.6), sus parámetros `IN`, `OUT`, `INOUT`;
  `FUNCTION('name', …)` en JPQL. Una llamada corre en su propia conexión del gateway, no en la transacción del
  `EntityManager`.

## Transacciones {#transactions}

`lambdaorm.gateway.transactions` elige cómo va una transacción de JPA al gateway:

| Modo | Qué | Necesita |
| --- | --- | --- |
| `auto` (por defecto) | un script en el commit, hasta que algo necesita una transacción interactiva: un `flush()`, una consulta con cambios pendientes, un `persist` de una entidad cuyo id genera la fuente (`IDENTITY`: su id está después de `persist`), un bloqueo pesimista. Una transacción que no necesita nada de eso sigue siendo un script | gateway ≥ 9.6 con `transactions.enabled` y la acción `transaction`; sin ellos `auto` es `script`, con una advertencia |
| `script` | las escrituras en un script en el commit: una ida y vuelta; un id `IDENTITY` está en el commit, no después de `persist` | `scripts.enabled` |
| `interactive` | una transacción interactiva del gateway desde `begin()`: `flush()` escribe, las consultas y `refresh` ven lo que escribió la transacción | como `auto` |

En una transacción que es un script, `flush()` comprueba la unidad de trabajo pero no escribe nada, y las consultas
leen lo confirmado (lo que la transacción persistió está en el contexto, `find`, pero no en los resultados de una
consulta hasta el commit). Una aplicación que abre una transacción por hilo necesita un
`transactions.maxPerCredential` del gateway de al menos sus hilos ([Transacciones](Transactions.md#config)).

**Bloqueos**: `OPTIMISTIC` (`READ`) comprueba en el commit la versión de una entidad leída y no cambiada;
`OPTIMISTIC_FORCE_INCREMENT` (`WRITE`) la incrementa. `PESSIMISTIC_READ`, `PESSIMISTIC_WRITE` y
`PESSIMISTIC_FORCE_INCREMENT` bloquean la fila en la transacción interactiva (`auto` la abre, `interactive` la tiene,
`script` dice que necesita una), en `lock`, `find`, `refresh` y `setLockMode` de una consulta;
`jakarta.persistence.lock.timeout` 0 no espera. Sin transacción, `TransactionRequiredException`.

## JPQL y Criteria {#jpql}

`createQuery`, `@NamedQuery` (comprobadas al crear la factory), `createNamedQuery`, `TypedQueryReference` (3.2) y
Criteria (`CriteriaQuery`, `CriteriaUpdate`, `CriteriaDelete`, escritas y planificadas como JPQL) se traducen a
consultas de λORM con un parser del proveedor. Los nombres son los del dominio (`select c from Countries c`).

```java
List<Country> countries = em.createQuery(
		"select c from Countries c where c.name like :pattern order by c.name", Country.class)
	.setParameter("pattern", "%a%")
	.getResultList();
List<Object[]> totals = em.createQuery(
		"select s.country.name, count(s) from States s group by s.country.name having count(s) > :min", Object[].class)
	.setParameter("min", 1L)
	.getResultList();
```

| | |
| --- | --- |
| Select | entidades (gestionadas, con sus relaciones `EAGER` y las de `JOIN FETCH`; `DISTINCT`), valores, `Object[]`, `Tuple`, `NEW` |
| Cláusulas | `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`; `UPDATE` y `DELETE` masivos (`executeUpdate`); páginas (`setFirstResult`, `setMaxResults`) |
| Rutas y joins | campos, valores embebidos, relaciones; `JOIN` de una relación, una lista, una muchos a muchos, un valor embebido, una colección de valores; `INNER JOIN … ON`; `LEFT JOIN` donde da las filas de un inner join, o en cualquier lugar cuando la relación tiene `join: left` en el esquema |
| Operadores | `= <> < <= > >=`, `BETWEEN`, `LIKE … ESCAPE`, `IN`, `IS NULL`, `AND OR NOT`, `+ - * /`, `||` |
| Funciones | `UPPER LOWER TRIM LENGTH CONCAT SUBSTRING LOCATE LEFT RIGHT REPLACE ABS MOD SQRT EXP LN SIGN FLOOR CEILING ROUND POWER COALESCE NULLIF`, `CASE`, `EXTRACT`, `CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP`, `COUNT SUM AVG MIN MAX`, `COUNT(DISTINCT …)`, `ID()`, `VERSION()`, `TYPE()`, `TREAT()` |
| Subconsultas | `EXISTS`, `[NOT] IN (SELECT …)`, `ALL`, `ANY`/`SOME`, una subconsulta como valor; `IS [NOT] EMPTY`, `[NOT] MEMBER OF`, `SIZE` (gateway ≥ 9.6) |
| Hints | `lambdaorm.gateway.view`, `lambdaorm.gateway.stage`, `jakarta.persistence.fetchgraph`, `loadgraph`, `jakarta.persistence.lock.timeout` |

Todavía no, con un error que dice lo que necesita: `CAST`, `UNION` y las demás operaciones de conjuntos,
`LEFT JOIN … ON`, seleccionar las entidades de un `JOIN`; en Criteria, `key()` y `entry()` de un `Map`.

**Las consultas nativas son de λORM** (`createNativeQuery`, y `@Query(nativeQuery = true)` de Spring Data): el
lenguaje nativo de este gateway, sus variables por nombre (una posición `n` es la variable `pn`), sus entidades
(`resultClass`, gestionadas), un `Tuple`, un `Map` o valores. Un texto SQL es una `UnsupportedOperationException`: el
gateway no ejecuta SQL de un cliente.

## Vistas {#views}

Un `EntityManager` en una vista (`lambdaorm.gateway.view`, de la unidad o del `EntityManager`) lee el dominio de esa
vista del gateway (≥ 9.5) y deja fuera de sus includes las relaciones a entidades que la vista no tiene; λORM no
escribe las propiedades que una vista oculta (un update las conserva, un insert escribe sus valores por defecto). El
rol de la vista necesita la acción `script` (el commit): `authorization.roles: { public.writer: { actions: [script] } }`.

## Errores {#errors}

| Del gateway | Excepción de JPA |
| --- | --- |
| un duplicado de la clave primaria | `EntityExistsException` |
| `category()` `lock_timeout` | `LockTimeoutException` |
| `category()` `deadlock`, `serialization` | `PessimisticLockException` |
| `category()` `query_timeout`, un timeout | `QueryTimeoutException` |
| una escritura que no escribió ninguna fila (una versión, una fila cambiada por otro) | `OptimisticLockException` |
| las demás (una clave foránea, un null, una clave única…) | `PersistenceException` |

La `GatewayException` es su causa; en el commit son la causa de la `RollbackException`. Una excepción en tiempo de
ejecución de un `EntityManager` o de una consulta marca la transacción activa para rollback (salvo
`NoResultException`, `NonUniqueResultException`, `QueryTimeoutException`, `LockTimeoutException`), como dice el
§3.1.1 de la especificación. `close()` con una transacción activa deja seguir la transacción hasta su `commit` o
`rollback`; después, los métodos del `EntityManager` lanzan una `IllegalStateException`.

## JPA primero: el esquema desde las anotaciones {#jpa-first}

Una aplicación con sus entidades anotadas para JPA (`@Table`, `@Column`, `@JoinColumn`, `@JoinTable`,
`@CollectionTable`…) obtiene de ellas su `lambdaORM.yaml`: su dominio y su mapping (las tablas y columnas de las
anotaciones, si no los valores por defecto de JPA), para revisarlo y hacer push como cualquier cambio del esquema.

```bash
java -cp <the application and the provider> io.github.lambdaorm.gateway.jpa.adapter.SchemaGeneration <unit> lambdaORM.yaml
```

o `Persistence.generateSchema(unit, Map.of("lambdaorm.gateway.schemaTarget", "lambdaORM.yaml"))`. Agrega sus fuentes y
stages, y haz push (`dgw push`, con su vista previa).

También funciona la generación del esquema de Jakarta Persistence: con
`jakarta.persistence.schema-generation.database.action` o `scripts.action` distinto de `none`, el dominio y el mapping
de las clases van al gateway por su comando `generate` (`lambdaorm.gateway.admin.url` y una credencial del rol owner
del esquema), con el stage y la vista de la unidad: el gateway agrega las entidades y sus mappings a las fuentes del
stage y aplica su DDL; los scripts (`create-target`, `drop-target`) reciben su SQL. Un script como fuente
(`create-script-source`, `sql-load-script-source`) es SQL del cliente: un error.

## El TCK {#tck}

El TCK de Jakarta Persistence 3.2.1 (Java SE, `RESOURCE_LOCAL`) sobre el proveedor: **pasan 1984 de 2130 (93 %)**.
Pasan enteros los entity graphs, callbacks, ids derivados, enums, herencia, la API del metamodelo, las relaciones,
`se.entityManager` y `resource_local`. La mayoría de los fallos son la generación del esquema desde scripts SQL del
cliente (que el gateway no ejecuta), la caché de segundo nivel y algunos casos de Criteria y JPQL. El estado por área:
[TCK_STATUS.md](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-java/jpa/tck/TCK_STATUS.md).

## Labs {#labs}

[20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): JPA 3.2 con el proveedor, las
entidades de `dgw build -l java --jpa`, persist, find, JPQL, update y remove; y
[21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa)
([Labs](Labs.md)).
