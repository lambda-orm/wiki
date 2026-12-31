# JPA: was unterstützt wird {#jpa-support}

Was mit dem [JPA-Provider](Jpa.md) von λORM funktioniert und was nicht, und was man stattdessen tun kann.

Jede Zeile ist ein Test gegen ein echtes Gateway: 185 Fälle mit JPA 3.2 und 171 mit JPA 3.1, mit demselben Ergebnis in dem, was beide haben. Versionen: Provider 0.5.0, Gateway 9.52.1, PostgreSQL 16. Andere Datenbanken wurden hier nicht getestet.

**35** Funktionen gehen vollständig, **18** teilweise und **5** fehlen.

!!! warning "Zwei Fälle ohne Fehlermeldung"

    - Ein `Long` über 2 147 483 647 wird als 2 147 483 647 gespeichert, wenn seine Spalte `integer` ist, die Vorgabe.
    - `NULLS FIRST` und `NULLS LAST` werden ignoriert: die Reihenfolge ist die der Datenbank.

    Fast alle anderen schlagen mit einem Fehler fehl, der sagt, was fehlt.

Wie lange es dauert, neben Hibernate: [Vergleich](Comparison.md).

## Mapping {#mapping}

| Funktion | Unterstützt | Was geht | Was nicht |
| --- | :---: | --- | --- |
| Einfache Typen | Teilweise | `String` · `int`, `Long`, `Double` · `BigDecimal` · `boolean` · `LocalDate` · `LocalTime` · `LocalDateTime` · `Instant` · `UUID` · `byte[]` · `@Lob` | ein `Long` über 2 147 483 647 (gespeichert wird 2 147 483 647, ohne Fehler).<br>Für größere gib der Spalte den Typ `bigint` (`dbType` im Mapping): bis 9 007 199 254 740 991. |
| Enums (`@Enumerated`) | Ja | `STRING` · `ORDINAL` | — |
| Konverter (`@Convert`) | Ja | ein `AttributeConverter` | — |
| `@Transient` | Ja | wird nicht geschrieben | — |
| Eingebettete Werte (`@Embedded`) | Teilweise | `@Embedded` · `@AttributeOverride` | eine Relation in einem `@Embeddable`.<br>Setze die Relation in die Entität. |
| Generierte IDs (`@GeneratedValue`) | Ja | `IDENTITY` · `SEQUENCE` · `UUID` | — |
| Zusammengesetzte IDs | Ja | `@EmbeddedId` · `@IdClass` | — |
| ID aus einer Relation (`@MapsId`) | Ja | `@MapsId` | — |
| Relationen | Teilweise | `@OneToOne`, von beiden Seiten · `@ManyToOne` und `@OneToMany(mappedBy)` · `@OneToMany` mit `@JoinColumn` · `@OneToMany` mit `@JoinTable` · `@ManyToMany`, von beiden Seiten | `@OneToOne`: die andere Seite einer mit ihrem Besitzer gelesenen.<br>Sie ist null: setze sie, oder lies sie mit einer eigenen Abfrage in einem anderen `EntityManager`. |
| Collections von Werten (`@ElementCollection`) | Teilweise | von einfachen Werten · eines `@Embeddable` | eine `Map`.<br>Nimm eine `List` oder ein `Set` eines Embeddable mit Schlüssel und Wert. |
| Reihenfolge der Collections | Teilweise | `@OrderBy` · `@OrderColumn` von Werten · `@OrderColumn` von Entitäten | `@OrderColumn` einer `@ManyToMany`.<br>Nimm `@OrderBy` oder eine Entität für die Verknüpfung mit ihrer Position. |
| Maps von Entitäten | Teilweise | `@MapKey` · `@MapKeyColumn` | `@MapKeyJoinColumn` (eine Entität als Schlüssel).<br>Nimm `@MapKey` oder `@MapKeyColumn`. |
| Vererbung | Teilweise | `SINGLE_TABLE` · `JOINED` · `@MappedSuperclass` | `TABLE_PER_CLASS`.<br>Sie ist in der Spezifikation optional: nimm `SINGLE_TABLE` oder `JOINED`. |
| `@SecondaryTable` | Ja | geschrieben und gelesen | — |
| Zugriff über die Getter (`@Access`) | Ja | `PROPERTY` | — |

## EntityManager und Transaktionen {#entity-manager}

| Funktion | Unterstützt | Was geht | Was nicht |
| --- | :---: | --- | --- |
| `EntityManager` | Ja | `persist`, `find`, `remove` · die Änderungen einer Entität werden beim Commit geschrieben · `merge` · `refresh`, `detach`, `contains`, `clear` · `getReference` | — |
| `cascade` und `orphanRemoval` | Ja | beim Speichern, beim Löschen und die Waisen | — |
| `LAZY` und `EAGER` | Teilweise | eine Collection `LAZY`, gelesen bei der Benutzung | eine Relation zu einer Entität `LAZY`, gelesen bei der Benutzung.<br>Sie wird mit ihrer Entität gelesen. Mit `lambdaorm.gateway.lazyToOne=true` nicht, und sie ist `null`, bis ein `JOIN FETCH` oder ein Graph sie liest. |
| Entity Graphs | Ja | `@NamedEntityGraph` in einer Abfrage und in `find` · `createEntityGraph` mit einem Teilgraphen | — |
| Metamodell | Ja | `getMetamodel` | — |
| Second-Level-Cache | Nein | — | eine Entität, die zwischen EntityManagern bleibt.<br>Jeder `EntityManager` liest seine eigenen. |
| Transaktionen (`RESOURCE_LOCAL`) | Ja | Commit und Rollback · eine Abfrage sieht, was die Transaktion schrieb (mit `lambdaorm.gateway.transactions=auto`) | — |
| JTA | Nein | — | `joinTransaction`.<br>Nimm `getTransaction()` oder den `JpaTransactionManager` von Spring. |
| Optimistische Sperren | Ja | `@Version`: ein Schreiben auf eine alte Version schlägt fehl · `OPTIMISTIC_FORCE_INCREMENT` | — |
| Pessimistische Sperren | Ja | `PESSIMISTIC_WRITE` (mit `lambdaorm.gateway.transactions=interactive`) | — |
| Callbacks und Listener | Ja | `@PrePersist`, `@PostPersist` · `@PostLoad`, `@PreUpdate`, `@PostUpdate`, `@PreRemove`, `@PostRemove` · `@EntityListeners` | — |
| Bean Validation | Ja | ein ungültiger Wert | — |
| Ausnahmen der Spezifikation | Ja | ein doppelter Primärschlüssel: `EntityExistsException` · kein Ergebnis: `NoResultException` · mehrere Ergebnisse: `NonUniqueResultException` | — |

## JPQL {#jpql}

| Funktion | Unterstützt | Was geht | Was nicht |
| --- | :---: | --- | --- |
| `SELECT` | Teilweise | ein Wert · mehrere Werte · Entitäten · `DISTINCT` · `NEW` · `Tuple` · ein Wert einer Relation | die Entitäten eines `JOIN`.<br>Wähle die Entitäten von `FROM` mit einem `JOIN FETCH`. |
| `WHERE` | Ja | `= <> < <= > >=` · `AND`, `OR`, `NOT` · `BETWEEN` · `LIKE`, mit `ESCAPE` · `IN`, mit einer Liste und mit einem Parameter · `IS NULL`, `IS NOT NULL` · ein Enum · ein Enum als Parameter · ein eingebetteter Wert · `+ - * /` | — |
| `JOIN` | Teilweise | `JOIN` einer Relation und einer Liste · `JOIN` einer Viele-zu-viele-Relation · `JOIN FETCH` · `INNER JOIN … ON` | `LEFT JOIN`, der die Zeilen ohne die Relation behält, außer wenn die Relation im Schema `join: left` hat · `LEFT JOIN … ON` · `JOIN` einer Entität (nicht einer Relation) · zwei Entitäten in `FROM`.<br>Verbinde über die Relationen der Entität. |
| `GROUP BY`, `HAVING` und Aggregate | Ja | `COUNT`, `SUM`, `MIN`, `MAX` · `AVG` · `COUNT(DISTINCT …)` · `GROUP BY` und `HAVING` | — |
| `ORDER BY` und Seiten | Ja | `ASC`, `DESC`, nach mehreren Feldern · `setFirstResult`, `setMaxResults` · `getResultStream` | — |
| Unterabfragen | Ja | `EXISTS`, `NOT EXISTS` · `IN (SELECT …)` · `ALL`, `ANY` · als Wert · `IS EMPTY` · `SIZE` · `MEMBER OF` | — |
| Textfunktionen | Teilweise | `UPPER`, `LOWER`, `CONCAT` · `LENGTH`, `SUBSTRING` · `TRIM` · `LOCATE` | `LOCATE` ab einer Position.<br>Schlägt in PostgreSQL fehl. |
| Zahlenfunktionen | Ja | `ABS`, `MOD`, `SQRT` · `CEILING`, `FLOOR`, `ROUND` · `EXP`, `LN`, `POWER`, `SIGN` | — |
| Datumsfunktionen | Teilweise | `CURRENT_DATE`, `CURRENT_TIMESTAMP` als Werte · `EXTRACT` von Jahr, Monat und Tag · `EXTRACT` von Stunde und Minuten eines Zeitpunkts | ein Datum im Vergleich mit `CURRENT_DATE` · ein Zeitpunkt im Vergleich mit `CURRENT_TIMESTAMP` · `EXTRACT` einer Uhrzeit ohne Datum (`LocalTime`).<br>Sie schlagen in PostgreSQL fehl: übergib das heutige Datum oder die aktuelle Zeit als Parameter. |
| `CASE`, `COALESCE`, `NULLIF` | Ja | `CASE` · `COALESCE`, `NULLIF` | — |
| `TYPE` und `TREAT` | Ja | `TYPE` · `TREAT` in `WHERE` | — |
| `CAST` | Nein | — | `CAST`.<br>Wandle den Wert in Java um. |
| `FUNCTION(…)`: eine Funktion der Datenbank, im Schema deklariert | Ja | `FUNCTION` | — |
| `UPDATE` und `DELETE` in Masse | Ja | `UPDATE`, `DELETE` · mit einer Unterabfrage | — |
| `@NamedQuery` | Ja | `createNamedQuery` | — |

## Criteria {#criteria}

| Funktion | Unterstützt | Was geht | Was nicht |
| --- | :---: | --- | --- |
| Prädikate | Ja | `equal`, `gt`, `and`, `or`, `not` · `like`, `in`, `between`, `isNull` | — |
| `SELECT`, `GROUP BY`, `ORDER BY` | Ja | `tuple`, `groupBy`, `having`, `count` · `construct` | — |
| `join` und `fetch` | Teilweise | `join` einer Liste und einer Relation · `fetch` · `value()` eines `join` einer `Map` | `key()` eines `join` einer `Map` · `join` vom Typ `RIGHT` |
| Unterabfragen | Teilweise | `exists`, in einer Abfrage | in einem `CriteriaDelete` oder `CriteriaUpdate`.<br>In JPQL funktionieren sie. |
| Typen der Zahlen | Ja | `sum`, `diff`, `prod`, `mod` · `sumAsLong` · `toLong`, `toDouble` · `toFloat` · `toBigDecimal` · `toBigInteger` | — |
| Funktionen | Ja | `upper`, `concat`, `substring`, `length`, `locate` · `selectCase` · `function`: eine der Datenbank, im Schema deklariert | — |
| `treat` | Nein | — | `treat` einer Wurzel.<br>In JPQL funktioniert es, in `WHERE`. |
| `CriteriaUpdate` und `CriteriaDelete` | Ja | `update`, `delete` | — |

## Native Abfragen, Prozeduren und Schema {#native-and-schema}

| Funktion | Unterstützt | Was geht | Was nicht |
| --- | :---: | --- | --- |
| Native Abfragen | Teilweise | von λORM, mit den Entitäten, die sie liefern | von SQL · `@SqlResultSetMapping`.<br>Das Gateway führt absichtlich kein SQL eines Clients aus. |
| Prozeduren, im Schema deklariert | Ja | ein Parameter `OUT` · `@NamedStoredProcedureQuery` · die gelieferten Zeilen als Entitäten · `getSingleResult` | — |
| Schemagenerierung | Teilweise | die `lambdaORM.yaml` aus den Annotationen | eine `@OneToOne` von beiden Seiten · die Spalte von `@OrderColumn` einer Liste von Entitäten · die Spalte von `@MapKeyColumn` · der Schlüssel von `@MapsId`, wenn seine Spalte anders heißt · ein `@Lob` mit mehr als 255 Zeichen · aus einem SQL-Skript.<br>Korrigiere die erzeugte `lambdaORM.yaml` vor dem Push. SQL-Skripte sind absichtlich ausgelassen. |

## Neu in Jakarta Persistence 3.2 {#jpa-32}

| Funktion | Unterstützt | Was geht | Was nicht |
| --- | :---: | --- | --- |
| `EntityManager` und seine Factory | Ja | `getSingleResultOrNull` · `runInTransaction`, `callInTransaction` · `find` mit Optionen und mit einem Graphen · `getReference` einer Entität · `PersistenceConfiguration` | — |
| `SchemaManager` | Nein | — | `validate`, `create`, `drop`, `truncate`.<br>Das Schema ist das des Gateways: `dgw push`, `dgw fetch`, `dgw drop`. |
| JPQL | Teilweise | eine Abfrage ohne `SELECT` · `\|\|` von Texten · `LEFT`, `RIGHT`, `REPLACE` · `ID()`, `VERSION()` | `NULLS FIRST`, `NULLS LAST` (werden ohne Fehler ignoriert) · `UNION`, `INTERSECT`, `EXCEPT` |
| Criteria | Teilweise | `and(List)`, `equalTo` | `union`, `intersect`, `except` |

Die Tests sind unsere eigenen, aus der Spezifikation geschrieben, und liegen in [`jpa/support`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa/support). Sie sind keine Zertifizierung, und der Provider erhebt keinen Anspruch auf Kompatibilität mit Jakarta Persistence.
