# JPA: what is supported {#jpa-support}

What works and what does not with the [JPA provider](Jpa.md) of λORM, with what to do instead.

Each row is a test that runs on a real gateway: 185 cases with JPA 3.2 and 171 with JPA 3.1, with the same result in what both have. Versions: provider 0.5.0, gateway 9.52.1, PostgreSQL 16. Other databases were not tested here.

**35** features work whole, **18** in part and **5** are not there.

!!! warning "Two cases that give no error"

    - A `Long` greater than 2 147 483 647 is written as 2 147 483 647 when its column is `integer`, the default.
    - `NULLS FIRST` and `NULLS LAST` are ignored: the order is the one of the database.

    Most of the others fail with an error that says what is missing.

How long it takes, next to Hibernate: [Comparison](Comparison.md).

## Mapping {#mapping}

| Feature | Supported | What works | What does not |
| --- | :---: | --- | --- |
| Basic types | In part | `String` · `int`, `Long`, `Double` · `BigDecimal` · `boolean` · `LocalDate` · `LocalTime` · `LocalDateTime` · `Instant` · `UUID` · `byte[]` · `@Lob` | a `Long` greater than 2 147 483 647 (written as 2 147 483 647, without an error).<br>For greater ones, give the column the type `bigint` (`dbType` in the mapping): up to 9 007 199 254 740 991. |
| Enums (`@Enumerated`) | Yes | `STRING` · `ORDINAL` | — |
| Converters (`@Convert`) | Yes | an `AttributeConverter` | — |
| `@Transient` | Yes | not written | — |
| Embedded values (`@Embedded`) | In part | `@Embedded` · `@AttributeOverride` | a relation inside an `@Embeddable`.<br>Put the relation in the entity. |
| Generated ids (`@GeneratedValue`) | Yes | `IDENTITY` · `SEQUENCE` · `UUID` | — |
| Composite ids | Yes | `@EmbeddedId` · `@IdClass` | — |
| Id taken from a relation (`@MapsId`) | Yes | `@MapsId` | — |
| Relations | In part | `@OneToOne`, of both sides · `@ManyToOne` and `@OneToMany(mappedBy)` · `@OneToMany` with `@JoinColumn` · `@OneToMany` with `@JoinTable` · `@ManyToMany`, of both sides | `@OneToOne`: the other side of one read with its owner.<br>It is null: set it, or read it by its own query in another `EntityManager`. |
| Collections of values (`@ElementCollection`) | In part | of basic values · of an `@Embeddable` | a `Map`.<br>Use a `List` or a `Set` of an embeddable with the key and the value. |
| Order of the collections | In part | `@OrderBy` · `@OrderColumn` of values · `@OrderColumn` of entities | `@OrderColumn` of a `@ManyToMany`.<br>Use `@OrderBy`, or an entity for the link with its position. |
| Maps of entities | In part | `@MapKey` · `@MapKeyColumn` | `@MapKeyJoinColumn` (an entity as the key).<br>Use `@MapKey` or `@MapKeyColumn`. |
| Inheritance | In part | `SINGLE_TABLE` · `JOINED` · `@MappedSuperclass` | `TABLE_PER_CLASS`.<br>It is optional in the specification: use `SINGLE_TABLE` or `JOINED`. |
| `@SecondaryTable` | Yes | written and read | — |
| Access by the getters (`@Access`) | Yes | `PROPERTY` | — |

## EntityManager and transactions {#entity-manager}

| Feature | Supported | What works | What does not |
| --- | :---: | --- | --- |
| `EntityManager` | Yes | `persist`, `find`, `remove` · dirty checking: a change is written at the commit · `merge` · `refresh`, `detach`, `contains`, `clear` · `getReference` | — |
| cascade and `orphanRemoval` | Yes | persist, orphan and remove | — |
| `LAZY` and `EAGER` | In part | a collection `LAZY`, read when it is used | a relation to one `LAZY`, read when it is used.<br>It is read with its entity. With `lambdaorm.gateway.lazyToOne=true` it is not, and it is `null` until a `JOIN FETCH` or a graph reads it. |
| Entity graphs | Yes | `@NamedEntityGraph` in a query and in find · `createEntityGraph` with a subgraph | — |
| Metamodel | Yes | `getMetamodel` | — |
| Second-level cache | No | — | an entity kept between EntityManagers.<br>Each `EntityManager` reads its own. |
| Transactions (`RESOURCE_LOCAL`) | Yes | commit and rollback · a query sees what the transaction wrote (transactions: auto) | — |
| JTA | No | — | `joinTransaction`.<br>Use `getTransaction()`, or the `JpaTransactionManager` of Spring. |
| Optimistic locks | Yes | `@Version`: a stale write fails · `OPTIMISTIC_FORCE_INCREMENT` | — |
| Pessimistic locks | Yes | `PESSIMISTIC_WRITE` (transactions: interactive) | — |
| Callbacks and listeners | Yes | `@PrePersist`, `@PostPersist` · `@PostLoad`, `@PreUpdate`, `@PostUpdate`, `@PreRemove`, `@PostRemove` · `@EntityListeners` | — |
| Bean Validation | Yes | a value that is not valid | — |
| Exceptions of the specification | Yes | a duplicate of the primary key: `EntityExistsException` · no result: `NoResultException` · several results: `NonUniqueResultException` | — |

## JPQL {#jpql}

| Feature | Supported | What works | What does not |
| --- | :---: | --- | --- |
| `SELECT` | In part | one value · several values · entities · `DISTINCT` · `NEW` · `Tuple` · a value of a relation | the entities of a `JOIN`.<br>Select the entities of `FROM` with a `JOIN FETCH`. |
| `WHERE` | Yes | `= <> < <= > >=` · `AND`, `OR`, `NOT` · `BETWEEN` · `LIKE`, with `ESCAPE` · `IN`, a list and a parameter · `IS NULL`, `IS NOT NULL` · an enum · an enum as a parameter · an embedded value · `+ - * /` | — |
| `JOIN` | In part | `JOIN` of a relation and of a list · `JOIN` of a many-to-many · `JOIN FETCH` · `INNER JOIN … ON` | `LEFT JOIN` that keeps the rows without the relation, unless the schema has join: left in it · `LEFT JOIN … ON` · `JOIN` of an entity (not of a relation) · two entities in `FROM`.<br>Join by the relations of the entity. |
| `GROUP BY`, `HAVING` and aggregates | Yes | `COUNT`, `SUM`, `MIN`, `MAX` · `AVG` · `COUNT(DISTINCT …)` · `GROUP BY` and `HAVING` | — |
| `ORDER BY` and pages | Yes | `ASC`, `DESC`, several · `setFirstResult`, `setMaxResults` · `getResultStream` | — |
| Subqueries | Yes | `EXISTS`, `NOT EXISTS` · `IN (SELECT …)` · `ALL`, `ANY` · as a value · `IS EMPTY` · `SIZE` · `MEMBER OF` | — |
| Functions of text | In part | `UPPER`, `LOWER`, `CONCAT` · `LENGTH`, `SUBSTRING` · `TRIM` · `LOCATE` | `LOCATE` from a position.<br>It fails in PostgreSQL. |
| Functions of numbers | Yes | `ABS`, `MOD`, `SQRT` · `CEILING`, `FLOOR`, `ROUND` · `EXP`, `LN`, `POWER`, `SIGN` | — |
| Functions of dates | In part | `CURRENT_DATE`, `CURRENT_TIMESTAMP` as values · `EXTRACT` of a date · `EXTRACT` of a date and time | a date compared with `CURRENT_DATE` · a date and time compared with `CURRENT_TIMESTAMP` · `EXTRACT` of a time.<br>They fail in PostgreSQL: give today or now as a parameter. |
| `CASE`, `COALESCE`, `NULLIF` | Yes | `CASE` · `COALESCE`, `NULLIF` | — |
| `TYPE` and `TREAT` | Yes | `TYPE` · `TREAT` in `WHERE` | — |
| `CAST` | No | — | `CAST`.<br>Convert the value in Java. |
| `FUNCTION(…)`: a function of the database, declared in the schema | Yes | `FUNCTION` | — |
| `UPDATE` and `DELETE` in bulk | Yes | `UPDATE`, `DELETE` · with a subquery | — |
| `@NamedQuery` | Yes | `createNamedQuery` | — |

## Criteria {#criteria}

| Feature | Supported | What works | What does not |
| --- | :---: | --- | --- |
| Predicates | Yes | `equal`, `gt`, `and`, `or`, `not` · `like`, `in`, `between`, `isNull` | — |
| `SELECT`, `GROUP BY`, `ORDER BY` | Yes | `tuple`, `groupBy`, `having`, `count` · `construct` | — |
| Joins and fetches | In part | join of a list and of a relation · `fetch` · value() of a join of a `Map` | key() of a join of a `Map` · `RIGHT` join |
| Subqueries | In part | exists, in a query | in a `CriteriaDelete` or `CriteriaUpdate`.<br>In JPQL they work. |
| Types of the numbers | Yes | `sum`, `diff`, `prod`, `mod` · `sumAsLong` · `toLong`, `toDouble` · `toFloat` · `toBigDecimal` · `toBigInteger` | — |
| Functions | Yes | `upper`, `concat`, `substring`, `length`, `locate` · `selectCase` · function: one of the database, declared in the schema | — |
| treat | No | — | treat of a root.<br>In JPQL it works, in `WHERE`. |
| `CriteriaUpdate` and `CriteriaDelete` | Yes | `update`, `delete` | — |

## Native queries, procedures and schema {#native-and-schema}

| Feature | Supported | What works | What does not |
| --- | :---: | --- | --- |
| Native queries | In part | of λORM, with the entities they give | of SQL · `@SqlResultSetMapping`.<br>The gateway runs no SQL from a client, on purpose. |
| Stored procedures, declared in the schema | Yes | a parameter `OUT` · `@NamedStoredProcedureQuery` · the rows it gives, as entities · `getSingleResult` | — |
| Schema generation | In part | the `lambdaORM`.yaml from the annotations | a `@OneToOne` of both sides · the column of `@OrderColumn` of a list of entities · the column of `@MapKeyColumn` · the key of `@MapsId`, when its column has another name · a `@Lob` longer than 255 · from a script of SQL.<br>Correct the generated `lambdaORM.yaml` before the push. The scripts of SQL are left out on purpose. |

## New in Jakarta Persistence 3.2 {#jpa-32}

| Feature | Supported | What works | What does not |
| --- | :---: | --- | --- |
| `EntityManager` and its factory | Yes | `getSingleResultOrNull` · `runInTransaction`, `callInTransaction` · find with options and with a graph · `getReference` of an entity · `PersistenceConfiguration` | — |
| `SchemaManager` | No | — | `validate`, `create`, `drop`, `truncate`.<br>The schema is the one of the gateway: `dgw push`, `dgw fetch`, `dgw drop`. |
| JPQL | In part | a query without `SELECT` · `\|\|` of texts · `LEFT`, `RIGHT`, `REPLACE` · `ID()`, `VERSION()` | `NULLS FIRST`, `NULLS LAST` (ignored, without an error) · `UNION`, `INTERSECT`, `EXCEPT` |
| Criteria | In part | `and(List)`, `equalTo` | `union`, `intersect`, `except` |

The tests are ours, written from the specification, and are in [`jpa/support`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa/support). They are not a certification, and the provider makes no claim of compatibility with Jakarta Persistence.
