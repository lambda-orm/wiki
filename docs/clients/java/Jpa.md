# JPA {#jpa}

The JPA providers (0.5.0, in [`packages/client-java/jpa`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa))
are providers of Jakarta Persistence on the Java client: the `EntityManager` of an application runs queries and scripts
of λORM through the gateway, in the place of a provider on JDBC such as Hibernate or EclipseLink, and without JDBC, a
driver nor a `DataSource`. The gateway knows nothing of JPA: the schema, its sources, views and permissions are those
of its `lambdaORM.yaml`, and λORM (in Rust, inside the gateway) maps the domain to the databases.

## The artifacts {#artifacts}

One artifact for each version of Jakarta Persistence; the same code inside, the same configuration:

| Artifact | Jakarta Persistence | For |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 3.1 | Jakarta EE 10, Spring Boot 3, the applications of Hibernate 6 |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 3.2 | Jakarta EE 11, Spring Boot 4, the applications of Hibernate 7 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3.1 | Spring Boot 3 and Spring Data JPA ([Spring Boot](Spring.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 3.2 | Spring Boot 4 and Spring Data JPA ([Spring Boot](Spring.md)) |

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-jpa-3.2</artifactId>
  <version>0.5.0</version>
</dependency>
```

- **Java 17, 21 and 25** (the bytecode is of Java 17). No monitor is held while waiting on the gateway: virtual threads
  are not pinned.
- **The module path**: each jar has its name (`io.github.lambdaorm.gateway.jpa`, `…jpa.core`, `…jpa.adapter`), and the
  packages of the entities have to be open to the core, which reads and writes their fields by method handles:
  `opens com.acme.shop.domain to io.github.lambdaorm.gateway.jpa.core;` in `module-info.java`.
- **The gateway** needs `scripts: { enabled: true }` (the writes of a transaction go in one script) and, for the
  default mode of the transactions, `transactions: { enabled: true }` (gateway ≥ 9.6).

The modules inside: a core without Jakarta Persistence nor the client (`data-gateway-jpa-core`: the persistence
context, the unit of work as one script of λORM, the translation of JPQL), its adapters (`data-gateway-jpa-adapters`:
the Java client, the annotations of Jakarta) and the thin providers of 3.1 and 3.2, with the same class names: changing
the version is changing the dependency. 3.2 adds `runInTransaction` and `callInTransaction`,
`PersistenceConfiguration`, the options of `find`, `refresh` and `lock`, `getReference(entity)`, `callWithConnection`
(the connection is the `GatewayClient`) and the timeout of a transaction.

## The databases {#databases}

The provider runs on any source of λORM: the gateway, not the provider, talks to the database. The dialects (the
`dialect:` of a source):

| Group | Dialects |
| --- | --- |
| Relational SQL (server) | MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, DB2\*, DB2zOS\*, DB2iSeries\*, Informix\*, Firebird\*, MaxDB\*, Virtuoso\*, CrateDB |
| Relational SQL (cloud) | AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW |
| Analytical / data warehouse | Greenplum, Exasol\*, Vertica\*, Teradata\*, SapHana\*, Netezza\*, Databricks\*, Ocient\*, Kylin\* |
| Embedded | SQLite (alias SqlLite), SQLjs, LibSQL, H2, HSQLDB\*, Derby\*, Access\*, Dbf\* |
| Distributed columnar (CQL) | Cassandra\*, ScyllaDB\* |
| Time series with SQL | TimescaleDB, GreptimeDB, DolphinDB\* |
| Time series over Http | InfluxDB, TDengine, Machbase, IoTDB, TimechoDB, Timestream\* |
| Documents with the MongoDB protocol | MongoDB, FerretDB, CosmosDB\* (its MongoDB API) |
| Documents over Http | CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB |
| Key-value | Redis, Valkey, Etcd |
| Text search | Elasticsearch, OpenSearch, Solr |
| APIs | Http (REST), Grpc |

\* In development: see [the state of each dialect](../../schema/Engines.md#dialects).

What each source can do (`Source.capabilities()`: transactions, locks of rows, joins, sequences) decides what the
provider can do on its entities: a pessimistic lock on an entity whose source has no locks of rows fails with why
(`States is on the source docs (MongoDB): it has no pessimistic locks`), and an entity on a source without transactions
is warned at the start (a commit that writes it in several statements is not atomic).

## The persistence unit {#persistence-unit}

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

A value `${env.NAME}` is the variable of the environment `NAME`. Without `persistence.xml`:
`GatewayPersistence.createEntityManagerFactory(Map.of(GatewayPersistence.URL, "…"), Country.class, State.class)`, or
`GatewayPersistence.createEntityManagerFactory(client, Country.class, State.class)` with a `GatewayClient` already
connected. `META-INF/orm.xml` and the `<mapping-file>`s of the unit are read too, as the annotations of the classes.

| Property | |
| --- | --- |
| `lambdaorm.gateway.url` | the connection of the schema, as the Java client takes it (`http://host:port/schema`, `ws://…`, MCP) |
| `lambdaorm.gateway.apiKey`, `lambdaorm.gateway.token` | the credential |
| `lambdaorm.gateway.client` | a `GatewayClient` already connected, instead of the url (in the map of `createEntityManagerFactory`) |
| `lambdaorm.gateway.view` | the view (a `view.role`) the queries run with; also of an `EntityManager`, and a hint of a query |
| `lambdaorm.gateway.stage` | the stage the queries run on; also a hint of a query |
| `lambdaorm.gateway.transactions` | `auto` (the default), `script` or `interactive` ([below](#transactions)) |
| `lambdaorm.gateway.validation` | `strict` (the default) or `lenient`: a class with a problem against the domain is left out instead of an error at the start, and using it fails with why |
| `lambdaorm.gateway.batchSize` | how many `LAZY` collections a read reads at once (by default, 50 the first time a collection is used and 1 000 from the second one, since 0.5.0) |
| `lambdaorm.gateway.lazyToOne` | (0.3.0) `true`: a relation to one `LAZY` is not read with its entity; its field is `null` until a `JOIN FETCH`, an entity graph or `PersistenceUnitUtil.load` reads it (`false` by default) |
| `lambdaorm.gateway.readOnly` | (0.4.0) a hint of a query, `true`: its entities are only to read, take less memory, and their changes are not written; for large reads |
| `lambdaorm.gateway.logValues` | `true`: the log of the queries shows their values (masked by default) |
| `lambdaorm.gateway.listeners` | a `Function<Class<?>, Object>` that gives the instances of the entity listeners (the beans of Spring) |
| `lambdaorm.gateway.traceparent` | the context of the trace of each request: a `Supplier<String>` (in the map), or `opentelemetry` for the current span of OpenTelemetry (its API on the class path) |
| `lambdaorm.gateway.schemaTarget`, `lambdaorm.gateway.schemaMapping` | the `lambdaORM.yaml` to write from the annotations, and the name of its mapping ([JPA first](#jpa-first)) |
| `lambdaorm.gateway.admin.url`, `.admin.apiKey`, `.admin.token`, `.admin.user` | the `management` port, for the schema generation of JPA ([JPA first](#jpa-first)) |
| `lambdaorm.gateway.scripts.ifNotExists` | `false`: the DDL scripts of the schema generation without `IF NOT EXISTS` |
| `jakarta.persistence.validation.mode`, `…validation.factory`, `…validation.group.pre-persist`, `…pre-update`, `…pre-remove` | Bean Validation |
| `jakarta.persistence.lock.timeout` | 0: a pessimistic lock doesn't wait |

## The entities {#entities}

The names are those of the domain of λORM: `@Entity(name = "Countries")` is the entity `Countries` (the simple name of
the class by default), and the name of a field is its property or its relation. `@Table`, `@Column` and `@JoinColumn`
are not needed: λORM maps the domain to its sources. The factory checks the classes against the domain of the gateway
when it is created: an entity, a property or a relation it doesn't have is an error then, not in the first query.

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

[`dgw build -l java --jpa`](Repositories.md#build) (or `-l kotlin --jpa`) writes these classes from the domain of the
gateway: a relation `composite` of λORM goes with `cascade = ALL` and `orphanRemoval = true`, and a list `composite` is
`EAGER`. Classes that name their tables (`@Table`, `@Column`), or whose entity name is not in the domain, are
**associated by the mapping**: with the entity of λORM that maps that table, each field with the property that maps
its column, whatever their names; a JPA application runs on a schema made by `dgw introspect` or by another
application.

### What is mapped {#mapping}

| | |
| --- | --- |
| Ids | one `@Id`, an `@EmbeddedId`, several `@Id` with an `@IdClass`; derived identities (`@Id` on a `@ManyToOne` or `@OneToOne`, `@MapsId`). `@GeneratedValue` `IDENTITY`, `SEQUENCE`, `TABLE`, `AUTO`: the `autoIncrement` of λORM; `UUID` the provider gives at `persist` |
| Values | the types Jackson reads (the dates of `java.time` too); enums by name or `@Enumerated(ORDINAL)`; `@Convert`, `@Converter(autoApply = true)`; `@Column(insertable, updatable)` |
| Embedded | `@Embedded`, `@Embeddable` (records too), flattened: `@AttributeOverride`, else the prefix and the name (`addressStreet`) or the name |
| Relations | `@OneToMany`, `@ManyToOne`, `@OneToOne` (the side of `mappedBy` too), `@ManyToMany` on the entity of links of the domain, with `cascade`, `orphanRemoval`, `fetch`; a `@OneToMany` by a table of links; a `Map` by `@MapKey`, or by `@MapKeyColumn` of a `@OneToMany` by a foreign key |
| Collections of values | `@ElementCollection` of basic values or embeddables: a child entity of λORM |
| Order | `@OrderBy` (in memory, when read), `@OrderColumn` |
| Tables | `@SecondaryTable` |
| Inheritance | `SINGLE_TABLE` (a discriminator) and `JOINED` (a child entity per subclass), `@MappedSuperclass`; polymorphic reads. `TABLE_PER_CLASS` is not supported (optional in the specification) |
| Versions | `@Version` (`int`, `long`, `short`, a `Timestamp`, an `Instant`, a `LocalDateTime`): each update and delete filtered by it; a write that writes no row fails the commit with an `OptimisticLockException` |
| Callbacks | `@PrePersist`, `@PostPersist`, `@PreUpdate`, `@PostUpdate`, `@PreRemove`, `@PostRemove`, `@PostLoad`, `@EntityListeners`, `@ExcludeSuperclassListeners`, in the order of the specification |
| Bean Validation | with `jakarta.validation` and a provider on the class path: `AUTO`, `CALLBACK`, `NONE`, its groups |
| Access | field access, or property access (`@Id` on a getter, `@Access(PROPERTY)`) |

Not supported: a key of a `Map` in a column of a table of links or of values, `@MapKeyJoinColumn`,
`@SqlResultSetMapping`, CDI for the listeners.

### Checks at the start {#checks}

All together, when the factory is created: **errors** (a `PersistenceException` with the list) for what can't work —
the domain of λORM, the ids, a `mappedBy` without its owner, a discriminator value twice, two strategies in a
hierarchy, a converter of another type; **warnings** (`System.Logger` `io.github.lambdaorm.gateway.jpa`) for what may
not — a final class or method, a constructor not public nor protected, a class of an id without `equals`/`hashCode`, a
type of Java that doesn't fit the type of the property, a primitive on a property that may be null; and the
permissions of the credential (`/whoami`): an entity its role can only read, or can't read, and with a view, an entity
the view doesn't have or a property it hides.

## The EntityManager {#entity-manager}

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

- `find` reads the entity and its `EAGER` relations (`@ManyToOne` and `@OneToOne` by default) in one query of λORM;
  an entity already in the context is that one (the map of identity).
- `persist`, `merge`, `remove`, `refresh`, `detach`, `contains`, `getReference`, `clear`, `flush`, and the cascades.
- The commit writes the unit of work: the inserts (an entity after those it references), the updates (only the
  entities that changed, compared with what was read) and the deletes (the orphans too). The entities of a class go
  together in one `bulkInsert` as far as their dependencies let; three or more writes of the same statement go in a
  loop of the script, so its length doesn't grow with the rows.
- `GatewayEntityManager.query(type, query, data)` runs a query of λORM and gives its entities, managed, with the
  relations of its `include`.
- **LAZY**: a `LAZY` collection is read the first time it is used, with the same
  collection of the other entities of the context, in one query (up to `batchSize`: no N+1). A relation to one is
  read with its entity. Used after its `EntityManager` is closed, or its entity detached:
  `LazyInitializationException`. `PersistenceUnitUtil.isLoaded` says it; `load` (3.2) reads it.
- **`getReference`** (`getReferenceById` of Spring Data) gives the entity **without reading it** (since 0.5.0): it is read the first time one of
  its methods is called, but the getter of its id. To set it in a relation needs no request.
    - One that is not there: `EntityNotFoundException` when it is used, not at `getReference`. If it is only set in a relation, the foreign
      key fails at the commit. Used when its `EntityManager` is closed: `LazyInitializationException`.
    - It is an instance of a subclass (made with ByteBuddy, a dependency it brings): in `equals` compare with `instanceof`, not with
      `getClass()`, and read the other object by its getters.
    - Some classes are read at once, as with `find`: the ones that are `final` or have a `final` method, a field that is not private or
      protected (but the id), a private constructor without arguments or a relation in the id; the ones of a hierarchy of entities; and the
      ones another entity references by a column that is not their id.
- **`getResultStream`** reads by batches of 1 000 rows, without the whole result in memory (since 0.5.0). Its entities stay in the context: call
  `em.clear()` every few thousand, and close the stream if you leave it before its end. In an interactive transaction, with a lock, in a native
  query and over MCP it reads the whole list.
- **Entity graphs** (`@NamedEntityGraph`, `createEntityGraph`, the hints `jakarta.persistence.fetchgraph` and
  `loadgraph`) read their relations with the entities in the same query.
- `getMetamodel()`: the model of JPA of the unit, as Spring Data and Criteria read it; the static metamodel (`X_`) is
  filled when the factory is created.
- **The log**: each query and script of λORM at DEBUG of `io.github.lambdaorm.gateway.jpa.query` (`System.Logger`: to
  SLF4J, JUL…), its values masked unless `logValues`.
- **Procedures**: `createStoredProcedureQuery(name)` and `@NamedStoredProcedureQuery` call the procedures and functions
  the schema declares (`domain.procedures`, gateway ≥ 9.6), their parameters `IN`, `OUT`, `INOUT`; `FUNCTION('name', …)`
  in JPQL. A call runs on its own connection of the gateway, not in the transaction of the `EntityManager`.

## Transactions {#transactions}

`lambdaorm.gateway.transactions` chooses how a transaction of JPA goes to the gateway:

| Mode | What | Needs |
| --- | --- | --- |
| `auto` (default) | a script at the commit, until something needs an interactive transaction: a `flush()`, a query with changes pending, a `persist` of an entity whose id the source generates (`IDENTITY`: its id is there after `persist`), a pessimistic lock. A transaction that needs none stays one script | gateway ≥ 9.6 with `transactions.enabled` and the action `transaction`; without them `auto` is `script`, with a warning |
| `script` | the writes in one script at the commit: one round trip; an `IDENTITY` id is there at the commit, not after `persist` | `scripts.enabled` |
| `interactive` | an interactive transaction of the gateway from `begin()`: `flush()` writes, queries and `refresh` see what the transaction wrote | as `auto` |

In a transaction that is a script, `flush()` checks the unit of work but writes nothing, and the queries read what is
committed (what the transaction persisted is in the context, `find`, but not in the results of a query until the
commit). An application that opens a transaction per thread needs `transactions.maxPerCredential` of the gateway at
least its threads ([Transactions](Transactions.md#config)).

**Locks**: `OPTIMISTIC` (`READ`) checks the version of an entity read and not changed at the commit;
`OPTIMISTIC_FORCE_INCREMENT` (`WRITE`) increases it. `PESSIMISTIC_READ`, `PESSIMISTIC_WRITE` and
`PESSIMISTIC_FORCE_INCREMENT` lock the row in the interactive transaction (`auto` opens it, `interactive` has it,
`script` says it needs one), in `lock`, `find`, `refresh` and `setLockMode` of a query; `jakarta.persistence.lock.timeout`
0 doesn't wait. Without a transaction, `TransactionRequiredException`.

## JPQL and Criteria {#jpql}

`createQuery`, `@NamedQuery` (checked when the factory is created), `createNamedQuery`, `TypedQueryReference` (3.2) and
Criteria (`CriteriaQuery`, `CriteriaUpdate`, `CriteriaDelete`, written and planned as JPQL) are translated to queries
of λORM by a parser of the provider. The names are those of the domain (`select c from Countries c`).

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
| Select | entities (managed, with their `EAGER` relations and those of `JOIN FETCH`; `DISTINCT`), values, `Object[]`, `Tuple`, `NEW` |
| Clauses | `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`; bulk `UPDATE` and `DELETE` (`executeUpdate`); pages (`setFirstResult`, `setMaxResults`) |
| Paths and joins | fields, embedded values, relations; `JOIN` of a relation, a list, a many-to-many, an embedded value, a collection of values; `INNER JOIN … ON`; `LEFT JOIN` where it gives the rows of an inner join, or anywhere when the relation has `join: left` in the schema |
| Operators | `= <> < <= > >=`, `BETWEEN`, `LIKE … ESCAPE`, `IN`, `IS NULL`, `AND OR NOT`, `+ - * /`, `||` |
| Functions | `UPPER LOWER TRIM LENGTH CONCAT SUBSTRING LOCATE LEFT RIGHT REPLACE ABS MOD SQRT EXP LN SIGN FLOOR CEILING ROUND POWER COALESCE NULLIF`, `CASE`, `EXTRACT`, `CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP`, `COUNT SUM AVG MIN MAX`, `COUNT(DISTINCT …)`, `ID()`, `VERSION()`, `TYPE()`, `TREAT()` |
| Subqueries | `EXISTS`, `[NOT] IN (SELECT …)`, `ALL`, `ANY`/`SOME`, a subquery as a value; `IS [NOT] EMPTY`, `[NOT] MEMBER OF`, `SIZE` (gateway ≥ 9.6) |
| Hints | `lambdaorm.gateway.view`, `lambdaorm.gateway.stage`, `jakarta.persistence.fetchgraph`, `loadgraph`, `jakarta.persistence.lock.timeout` |

Not yet, with an error that says what it needs: `CAST`, `UNION` and the other set operations, `LEFT JOIN … ON`,
selecting the entities of a `JOIN`; in Criteria, `key()` and `entry()` of a `Map`.

**Native queries are of λORM** (`createNativeQuery`, and `@Query(nativeQuery = true)` of Spring Data): the native
language of this gateway, its variables by name (a position `n` is the variable `pn`), its entities (`resultClass`,
managed), a `Tuple`, a `Map` or values. A text of SQL is an `UnsupportedOperationException`: the gateway runs no SQL
from a client.

## Views {#views}

An `EntityManager` in a view (`lambdaorm.gateway.view`, of the unit or of the `EntityManager`) reads the domain of that
view from the gateway (≥ 9.5) and leaves out of its includes the relations to entities the view doesn't have; λORM
doesn't write the properties a view hides (an update keeps them, an insert writes their defaults). The role of the view
needs the action `script` (the commit): `authorization.roles: { public.writer: { actions: [script] } }`.

## Errors {#errors}

| From the gateway | Exception of JPA |
| --- | --- |
| a duplicate of the primary key | `EntityExistsException` |
| `category()` `lock_timeout` | `LockTimeoutException` |
| `category()` `deadlock`, `serialization` | `PessimisticLockException` |
| `category()` `query_timeout`, a timeout | `QueryTimeoutException` |
| a write that wrote no row (a version, a row changed by another) | `OptimisticLockException` |
| the others (a foreign key, a null, a unique key…) | `PersistenceException` |

The `GatewayException` is their cause; at the commit they are the cause of the `RollbackException`. A runtime exception
of an `EntityManager` or of a query marks the active transaction for rollback (but `NoResultException`,
`NonUniqueResultException`, `QueryTimeoutException`, `LockTimeoutException`), as §3.1.1 of the specification says.
`close()` with a transaction active lets the transaction go on until its `commit` or `rollback`; after it, the methods
of the `EntityManager` throw an `IllegalStateException`.

## JPA first: the schema from the annotations {#jpa-first}

An application with its entities annotated for JPA (`@Table`, `@Column`, `@JoinColumn`, `@JoinTable`,
`@CollectionTable`…) gets its `lambdaORM.yaml` from them: its domain and its mapping (the tables and columns of the
annotations, the defaults of JPA otherwise), to review and push as any change of the schema.

```bash
java -cp <the application and the provider> io.github.lambdaorm.gateway.jpa.adapter.SchemaGeneration <unit> lambdaORM.yaml
```

or `Persistence.generateSchema(unit, Map.of("lambdaorm.gateway.schemaTarget", "lambdaORM.yaml"))`. Add its sources and
stages, and push it (`dgw push`, with its preview).

The schema generation of Jakarta Persistence works too: with `jakarta.persistence.schema-generation.database.action`
or `scripts.action` other than `none`, the domain and the mapping of the classes go to the gateway by its command
`generate` (`lambdaorm.gateway.admin.url` and a credential of the owner role of the schema), with the stage and view of
the unit: the gateway adds the entities and their mappings to the sources of the stage and applies their DDL; the
scripts (`create-target`, `drop-target`) get its SQL. A script as a source (`create-script-source`,
`sql-load-script-source`) is SQL of the client: an error.

## The TCK {#tck}

The TCK of Jakarta Persistence 3.2.1 (Java SE, `RESOURCE_LOCAL`) on the provider: **1984 of 2130 pass (93%)**. All of
the entity graphs, callbacks, derived ids, enums, inheritance, the metamodel API, relationships, `se.entityManager` and
`resource_local` pass. Most of the failures are the schema generation from SQL scripts of the client (which the
gateway doesn't run), the second-level cache, and some cases of Criteria and JPQL. The status by area:
[TCK_STATUS.md](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-java/jpa/tck/TCK_STATUS.md).

## Labs {#labs}

[20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): JPA 3.2 with the provider,
the entities of `dgw build -l java --jpa`, persist, find, JPQL, update and remove; and
[21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa)
([Labs](Labs.md)).
