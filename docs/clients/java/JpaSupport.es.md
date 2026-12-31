# JPA: qué está soportado {#jpa-support}

Qué funciona y qué no con el [proveedor de JPA](Jpa.md) de λORM, y qué hacer en cada caso que no funciona.

Cada fila es una prueba que corre contra un gateway real: 185 casos con JPA 3.2 y 171 con JPA 3.1, con el mismo resultado en lo que tienen en común. Versiones: proveedor 0.5.0, gateway 9.52.1, PostgreSQL 16. Aquí no se probaron otras bases de datos.

**35** características funcionan completas, **18** en parte y **5** no están.

!!! warning "Dos casos que no dan error"

    - Un `Long` mayor que 2 147 483 647 se guarda como 2 147 483 647 cuando su columna es `integer`, que es lo predeterminado.
    - `NULLS FIRST` y `NULLS LAST` se ignoran: el orden es el de la base de datos.

    Casi todos los demás fallan con un error que dice qué falta.

Cuánto tarda, al lado de Hibernate: [Comparación](Comparison.md).

## Mapeo {#mapping}

| Característica | Soportado | Qué funciona | Qué no |
| --- | :---: | --- | --- |
| Tipos básicos | En parte | `String` · `int`, `Long`, `Double` · `BigDecimal` · `boolean` · `LocalDate` · `LocalTime` · `LocalDateTime` · `Instant` · `UUID` · `byte[]` · `@Lob` | un `Long` mayor que 2 147 483 647 (se guarda 2 147 483 647, sin un error).<br>Para mayores, da a la columna el tipo `bigint` (`dbType` en el mapping): hasta 9 007 199 254 740 991. |
| Enums (`@Enumerated`) | Sí | `STRING` · `ORDINAL` | — |
| Conversores (`@Convert`) | Sí | un `AttributeConverter` | — |
| `@Transient` | Sí | no se escribe | — |
| Valores embebidos (`@Embedded`) | En parte | `@Embedded` · `@AttributeOverride` | una relación dentro de un `@Embeddable`.<br>Pon la relación en la entidad. |
| Ids generados (`@GeneratedValue`) | Sí | `IDENTITY` · `SEQUENCE` · `UUID` | — |
| Ids compuestos | Sí | `@EmbeddedId` · `@IdClass` | — |
| Id tomado de una relación (`@MapsId`) | Sí | `@MapsId` | — |
| Relaciones | En parte | `@OneToOne`, de los dos lados · `@ManyToOne` y `@OneToMany(mappedBy)` · `@OneToMany` con `@JoinColumn` · `@OneToMany` con `@JoinTable` · `@ManyToMany`, de los dos lados | `@OneToOne`: el otro lado de una que se leyó con su dueña.<br>Queda en null: asígnala, o léela con su propia consulta en otro `EntityManager`. |
| Colecciones de valores (`@ElementCollection`) | En parte | de valores básicos · de un `@Embeddable` | un `Map`.<br>Usa una `List` o un `Set` de un embebido con la clave y el valor. |
| Orden de las colecciones | En parte | `@OrderBy` · `@OrderColumn` de valores · `@OrderColumn` de entidades | `@OrderColumn` de una `@ManyToMany`.<br>Usa `@OrderBy`, o una entidad para el vínculo con su posición. |
| Mapas de entidades | En parte | `@MapKey` · `@MapKeyColumn` | `@MapKeyJoinColumn` (una entidad como clave).<br>Usa `@MapKey` o `@MapKeyColumn`. |
| Herencia | En parte | `SINGLE_TABLE` · `JOINED` · `@MappedSuperclass` | `TABLE_PER_CLASS`.<br>Es opcional en la especificación: usa `SINGLE_TABLE` o `JOINED`. |
| `@SecondaryTable` | Sí | se escribe y se lee | — |
| Acceso por los getters (`@Access`) | Sí | `PROPERTY` | — |

## EntityManager y transacciones {#entity-manager}

| Característica | Soportado | Qué funciona | Qué no |
| --- | :---: | --- | --- |
| `EntityManager` | Sí | `persist`, `find`, `remove` · los cambios de una entidad se escriben en el commit · `merge` · `refresh`, `detach`, `contains`, `clear` · `getReference` | — |
| `cascade` y `orphanRemoval` | Sí | al guardar, al borrar y los huérfanos | — |
| `LAZY` y `EAGER` | En parte | una colección `LAZY`, que se lee al usarla | una relación a uno `LAZY`, que se lea al usarla.<br>Se lee con su entidad. Con `lambdaorm.gateway.lazyToOne=true` no, y es `null` hasta que la lee un `JOIN FETCH` o un grafo. |
| Grafos de entidades | Sí | `@NamedEntityGraph` en una consulta y en `find` · `createEntityGraph` con un subgrafo | — |
| Metamodelo | Sí | `getMetamodel` | — |
| Caché de segundo nivel | No | — | una entidad guardada entre un `EntityManager` y otro.<br>Cada `EntityManager` lee las suyas. |
| Transacciones (`RESOURCE_LOCAL`) | Sí | commit y rollback · una consulta ve lo que escribió la transacción (con `lambdaorm.gateway.transactions=auto`) | — |
| JTA | No | — | `joinTransaction`.<br>Usa `getTransaction()`, o el `JpaTransactionManager` de Spring. |
| Bloqueos optimistas | Sí | `@Version`: falla una escritura sobre una versión vieja · `OPTIMISTIC_FORCE_INCREMENT` | — |
| Bloqueos pesimistas | Sí | `PESSIMISTIC_WRITE` (con `lambdaorm.gateway.transactions=interactive`) | — |
| Callbacks y listeners | Sí | `@PrePersist`, `@PostPersist` · `@PostLoad`, `@PreUpdate`, `@PostUpdate`, `@PreRemove`, `@PostRemove` · `@EntityListeners` | — |
| Bean Validation | Sí | un valor que no es válido | — |
| Excepciones de la especificación | Sí | una clave primaria repetida: `EntityExistsException` · ningún resultado: `NoResultException` · varios resultados: `NonUniqueResultException` | — |

## JPQL {#jpql}

| Característica | Soportado | Qué funciona | Qué no |
| --- | :---: | --- | --- |
| `SELECT` | En parte | un valor · varios valores · entidades · `DISTINCT` · `NEW` · `Tuple` · un valor de una relación | las entidades de un `JOIN`.<br>Pide las entidades de `FROM` con un `JOIN FETCH`. |
| `WHERE` | Sí | `= <> < <= > >=` · `AND`, `OR`, `NOT` · `BETWEEN` · `LIKE`, con `ESCAPE` · `IN`, con una lista y con un parámetro · `IS NULL`, `IS NOT NULL` · un enum · un enum como parámetro · un valor embebido · `+ - * /` | — |
| `JOIN` | En parte | `JOIN` de una relación y de una lista · `JOIN` de una muchos a muchos · `JOIN FETCH` · `INNER JOIN … ON` | `LEFT JOIN` que conserva las filas sin la relación, salvo que la relación tenga `join: left` en el esquema · `LEFT JOIN … ON` · `JOIN` de una entidad (no de una relación) · dos entidades en `FROM`.<br>Haz los `JOIN` por las relaciones de la entidad. |
| `GROUP BY`, `HAVING` y totales | Sí | `COUNT`, `SUM`, `MIN`, `MAX` · `AVG` · `COUNT(DISTINCT …)` · `GROUP BY` y `HAVING` | — |
| `ORDER BY` y páginas | Sí | `ASC`, `DESC`, por varios campos · `setFirstResult`, `setMaxResults` · `getResultStream` | — |
| Subconsultas | Sí | `EXISTS`, `NOT EXISTS` · `IN (SELECT …)` · `ALL`, `ANY` · como un valor · `IS EMPTY` · `SIZE` · `MEMBER OF` | — |
| Funciones de texto | En parte | `UPPER`, `LOWER`, `CONCAT` · `LENGTH`, `SUBSTRING` · `TRIM` · `LOCATE` | `LOCATE` desde una posición.<br>Falla en PostgreSQL. |
| Funciones de números | Sí | `ABS`, `MOD`, `SQRT` · `CEILING`, `FLOOR`, `ROUND` · `EXP`, `LN`, `POWER`, `SIGN` | — |
| Funciones de fechas | En parte | `CURRENT_DATE`, `CURRENT_TIMESTAMP` como valores · `EXTRACT` del año, el mes y el día · `EXTRACT` de la hora y los minutos de una fecha y hora | una fecha comparada con `CURRENT_DATE` · una fecha y hora comparada con `CURRENT_TIMESTAMP` · `EXTRACT` de una hora sin fecha (`LocalTime`).<br>Fallan en PostgreSQL: pasa la fecha de hoy o la hora actual como parámetro. |
| `CASE`, `COALESCE`, `NULLIF` | Sí | `CASE` · `COALESCE`, `NULLIF` | — |
| `TYPE` y `TREAT` | Sí | `TYPE` · `TREAT` en `WHERE` | — |
| `CAST` | No | — | `CAST`.<br>Convierte el valor en Java. |
| `FUNCTION(…)`: una función de la base, declarada en el esquema | Sí | `FUNCTION` | — |
| `UPDATE` y `DELETE` masivos | Sí | `UPDATE`, `DELETE` · con una subconsulta | — |
| `@NamedQuery` | Sí | `createNamedQuery` | — |

## Criteria {#criteria}

| Característica | Soportado | Qué funciona | Qué no |
| --- | :---: | --- | --- |
| Predicados | Sí | `equal`, `gt`, `and`, `or`, `not` · `like`, `in`, `between`, `isNull` | — |
| `SELECT`, `GROUP BY`, `ORDER BY` | Sí | `tuple`, `groupBy`, `having`, `count` · `construct` | — |
| `join` y `fetch` | En parte | `join` de una lista y de una relación · `fetch` · `value()` de un `join` de un `Map` | `key()` de un `join` de un `Map` · `join` de tipo `RIGHT` |
| Subconsultas | En parte | `exists`, en una consulta | en un `CriteriaDelete` o `CriteriaUpdate`.<br>En JPQL funcionan. |
| Tipos de los números | Sí | `sum`, `diff`, `prod`, `mod` · `sumAsLong` · `toLong`, `toDouble` · `toFloat` · `toBigDecimal` · `toBigInteger` | — |
| Funciones | Sí | `upper`, `concat`, `substring`, `length`, `locate` · `selectCase` · `function`: una de la base de datos, declarada en el esquema | — |
| `treat` | No | — | `treat` de una raíz.<br>En JPQL funciona, en `WHERE`. |
| `CriteriaUpdate` y `CriteriaDelete` | Sí | `update`, `delete` | — |

## Consultas nativas, procedimientos y esquema {#native-and-schema}

| Característica | Soportado | Qué funciona | Qué no |
| --- | :---: | --- | --- |
| Consultas nativas | En parte | de λORM, con las entidades que dan | de SQL · `@SqlResultSetMapping`.<br>El gateway no ejecuta SQL de un cliente, a propósito. |
| Procedimientos, declarados en el esquema | Sí | un parámetro `OUT` · `@NamedStoredProcedureQuery` · las filas que da, como entidades · `getSingleResult` | — |
| Generación del esquema | En parte | el `lambdaORM.yaml` desde las anotaciones | una `@OneToOne` de los dos lados · la columna de `@OrderColumn` de una lista de entidades · la columna de `@MapKeyColumn` · la clave de `@MapsId`, cuando su columna tiene otro nombre · un `@Lob` de más de 255 caracteres · desde un script de SQL.<br>Corrige el `lambdaORM.yaml` generado antes del push. Los scripts de SQL quedan afuera a propósito. |

## Lo nuevo de Jakarta Persistence 3.2 {#jpa-32}

| Característica | Soportado | Qué funciona | Qué no |
| --- | :---: | --- | --- |
| `EntityManager` y su fábrica | Sí | `getSingleResultOrNull` · `runInTransaction`, `callInTransaction` · `find` con opciones y con un grafo · `getReference` de una entidad · `PersistenceConfiguration` | — |
| `SchemaManager` | No | — | `validate`, `create`, `drop`, `truncate`.<br>El esquema es el del gateway: `dgw push`, `dgw fetch`, `dgw drop`. |
| JPQL | En parte | una consulta sin `SELECT` · `\|\|` de textos · `LEFT`, `RIGHT`, `REPLACE` · `ID()`, `VERSION()` | `NULLS FIRST`, `NULLS LAST` (se ignoran, sin un error) · `UNION`, `INTERSECT`, `EXCEPT` |
| Criteria | En parte | `and(List)`, `equalTo` | `union`, `intersect`, `except` |

Las pruebas son nuestras, escritas a partir de la especificación, y están en [`jpa/support`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa/support). No son una certificación, y el proveedor no se declara compatible con Jakarta Persistence.
