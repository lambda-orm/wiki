# JPA {#jpa}

Die JPA-Provider (0.5.0, in [`packages/client-java/jpa`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa))
sind Provider für Jakarta Persistence auf dem Java-Client: der `EntityManager` einer Anwendung führt Abfragen und
Skripte von λORM über das Gateway aus, anstelle eines Providers auf JDBC wie Hibernate oder EclipseLink, und ohne JDBC,
Treiber oder `DataSource`. Das Gateway weiß nichts von JPA: das Schema, seine Quellen, Views und Berechtigungen sind
die seiner `lambdaORM.yaml`, und λORM (in Rust, im Gateway) bildet die Domäne auf die Datenbanken ab.

## Die Artefakte {#artifacts}

Ein Artefakt pro Version von Jakarta Persistence; derselbe Code darin, dieselbe Konfiguration:

| Artefakt | Jakarta Persistence | Für |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 3.1 | Jakarta EE 10, Spring Boot 3, die Anwendungen von Hibernate 6 |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 3.2 | Jakarta EE 11, Spring Boot 4, die Anwendungen von Hibernate 7 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3.1 | Spring Boot 3 und Spring Data JPA ([Spring Boot](Spring.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 3.2 | Spring Boot 4 und Spring Data JPA ([Spring Boot](Spring.md)) |

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-jpa-3.2</artifactId>
  <version>0.5.0</version>
</dependency>
```

- **Java 17, 21 und 25** (der Bytecode ist der von Java 17). Beim Warten auf das Gateway wird kein Monitor gehalten:
  virtuelle Threads werden nicht festgehalten.
- **Der Modulpfad**: jedes Jar hat seinen Namen (`io.github.lambdaorm.gateway.jpa`, `…jpa.core`, `…jpa.adapter`), und
  die Pakete der Entitäten müssen für den Core geöffnet sein, der ihre Felder über Method Handles liest und schreibt:
  `opens com.acme.shop.domain to io.github.lambdaorm.gateway.jpa.core;` in `module-info.java`.
- **Das Gateway** braucht `scripts: { enabled: true }` (die Schreibvorgänge einer Transaktion gehen in ein Skript) und,
  für den Standardmodus der Transaktionen, `transactions: { enabled: true }` (Gateway ≥ 9.6).

Die Module darin: ein Core ohne Jakarta Persistence und ohne Client (`data-gateway-jpa-core`: der
Persistenzkontext, die Unit of Work als ein Skript von λORM, die Übersetzung von JPQL), seine Adapter
(`data-gateway-jpa-adapters`: der Java-Client, die Annotationen von Jakarta) und die dünnen Provider für 3.1 und 3.2,
mit denselben Klassennamen: die Version wechseln heißt die Abhängigkeit wechseln. 3.2 ergänzt `runInTransaction` und
`callInTransaction`, `PersistenceConfiguration`, die Optionen von `find`, `refresh` und `lock`,
`getReference(entity)`, `callWithConnection` (die Verbindung ist der `GatewayClient`) und das Timeout einer
Transaktion.

## Die Datenbanken {#databases}

Der Provider läuft auf jeder Quelle von λORM: das Gateway, nicht der Provider, spricht mit der Datenbank. Die Dialekte
(das `dialect:` einer Quelle):

| Gruppe | Dialekte |
| --- | --- |
| Relationales SQL (Server) | MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, DB2\*, DB2zOS\*, DB2iSeries\*, Informix\*, Firebird\*, MaxDB\*, Virtuoso\*, CrateDB |
| Relationales SQL (Cloud) | AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW |
| Analytisch / Data Warehouse | Greenplum, Exasol\*, Vertica\*, Teradata\*, SapHana\*, Netezza\*, Databricks\*, Ocient\*, Kylin\* |
| Eingebettet | SQLite (Alias SqlLite), SQLjs, LibSQL, H2, HSQLDB\*, Derby\*, Access\*, Dbf\* |
| Verteilt spaltenorientiert (CQL) | Cassandra\*, ScyllaDB\* |
| Zeitreihen mit SQL | TimescaleDB, GreptimeDB, DolphinDB\* |
| Zeitreihen über Http | InfluxDB, TDengine, Machbase, IoTDB, TimechoDB, Timestream\* |
| Dokumente mit dem MongoDB-Protokoll | MongoDB, FerretDB, CosmosDB\* (seine MongoDB-API) |
| Dokumente über Http | CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB |
| Schlüssel-Wert | Redis, Valkey, Etcd |
| Textsuche | Elasticsearch, OpenSearch, Solr |
| APIs | Http (REST), Grpc |

\* In Entwicklung: siehe [den Stand jedes Dialekts](../../schema/Engines.md#dialects).

Was jede Quelle kann (`Source.capabilities()`: Transaktionen, Zeilensperren, Joins, Sequenzen), entscheidet, was der
Provider mit ihren Entitäten tun kann: eine pessimistische Sperre auf einer Entität, deren Quelle keine Zeilensperren
hat, scheitert mit Begründung (`States is on the source docs (MongoDB): it has no pessimistic locks`), und für eine
Entität auf einer Quelle ohne Transaktionen gibt es beim Start eine Warnung (ein Commit, der sie in mehreren
Anweisungen schreibt, ist nicht atomar).

## Die Persistence Unit {#persistence-unit}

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

Ein Wert `${env.NAME}` ist die Umgebungsvariable `NAME`. Ohne `persistence.xml`:
`GatewayPersistence.createEntityManagerFactory(Map.of(GatewayPersistence.URL, "…"), Country.class, State.class)`, oder
`GatewayPersistence.createEntityManagerFactory(client, Country.class, State.class)` mit einem bereits verbundenen
`GatewayClient`. `META-INF/orm.xml` und die `<mapping-file>`s der Unit werden ebenfalls gelesen, wie die Annotationen
der Klassen.

| Property | |
| --- | --- |
| `lambdaorm.gateway.url` | die Verbindung des Schemas, wie der Java-Client sie nimmt (`http://host:port/schema`, `ws://…`, MCP) |
| `lambdaorm.gateway.apiKey`, `lambdaorm.gateway.token` | die Anmeldedaten |
| `lambdaorm.gateway.client` | ein bereits verbundener `GatewayClient` statt der URL (in der Map von `createEntityManagerFactory`) |
| `lambdaorm.gateway.view` | die View (eine `view.role`), mit der die Abfragen laufen; auch für einen `EntityManager` und als Hint einer Abfrage |
| `lambdaorm.gateway.stage` | der Stage, auf dem die Abfragen laufen; auch als Hint einer Abfrage |
| `lambdaorm.gateway.transactions` | `auto` (Standard), `script` oder `interactive` ([unten](#transactions)) |
| `lambdaorm.gateway.validation` | `strict` (Standard) oder `lenient`: eine Klasse mit einem Problem gegenüber der Domäne wird ausgelassen statt eines Fehlers beim Start, und ihre Nutzung scheitert mit Begründung |
| `lambdaorm.gateway.batchSize` | wie viele `LAZY`-Collections ein Lesen auf einmal liest (standardmäßig 50 beim ersten Gebrauch einer Collection und 1 000 ab dem zweiten, seit 0.5.0) |
| `lambdaorm.gateway.lazyToOne` | (0.3.0) `true`: Eine `LAZY`-Relation zu einem wird nicht mit ihrer Entität gelesen; ihr Feld ist `null`, bis ein `JOIN FETCH`, ein Entity Graph oder `PersistenceUnitUtil.load` sie liest (standardmäßig `false`) |
| `lambdaorm.gateway.readOnly` | (0.4.0) ein Hint einer Abfrage, `true`: Ihre Entitäten sind nur zum Lesen, brauchen weniger Speicher, und ihre Änderungen werden nicht geschrieben; für große Lesevorgänge |
| `lambdaorm.gateway.logValues` | `true`: das Log der Abfragen zeigt ihre Werte (standardmäßig maskiert) |
| `lambdaorm.gateway.listeners` | eine `Function<Class<?>, Object>`, die die Instanzen der Entity-Listener liefert (die Beans von Spring) |
| `lambdaorm.gateway.traceparent` | der Kontext der Trace jeder Anfrage: ein `Supplier<String>` (in der Map), oder `opentelemetry` für den aktuellen Span von OpenTelemetry (seine API im Classpath) |
| `lambdaorm.gateway.schemaTarget`, `lambdaorm.gateway.schemaMapping` | die aus den Annotationen zu schreibende `lambdaORM.yaml` und der Name ihres Mappings ([JPA zuerst](#jpa-first)) |
| `lambdaorm.gateway.admin.url`, `.admin.apiKey`, `.admin.token`, `.admin.user` | der `management`-Port, für die Schemagenerierung von JPA ([JPA zuerst](#jpa-first)) |
| `lambdaorm.gateway.scripts.ifNotExists` | `false`: die DDL-Skripte der Schemagenerierung ohne `IF NOT EXISTS` |
| `jakarta.persistence.validation.mode`, `…validation.factory`, `…validation.group.pre-persist`, `…pre-update`, `…pre-remove` | Bean Validation |
| `jakarta.persistence.lock.timeout` | 0: eine pessimistische Sperre wartet nicht |

## Die Entitäten {#entities}

Die Namen sind die der Domäne von λORM: `@Entity(name = "Countries")` ist die Entität `Countries` (standardmäßig der
einfache Name der Klasse), und der Name eines Feldes ist seine Eigenschaft oder seine Relation. `@Table`, `@Column`
und `@JoinColumn` sind nicht nötig: λORM bildet die Domäne auf ihre Quellen ab. Die Factory prüft die Klassen beim
Erzeugen gegen die Domäne des Gateways: eine Entität, Eigenschaft oder Relation, die sie nicht hat, ist dann ein
Fehler, nicht erst bei der ersten Abfrage.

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

[`dgw build -l java --jpa`](Repositories.md#build) (oder `-l kotlin --jpa`) schreibt diese Klassen aus der Domäne des
Gateways: eine `composite`-Relation von λORM bekommt `cascade = ALL` und `orphanRemoval = true`, und eine
`composite`-Liste ist `EAGER`. Klassen, die ihre Tabellen nennen (`@Table`, `@Column`), oder deren Entitätsname nicht
in der Domäne ist, werden **über das Mapping zugeordnet**: der Entität von λORM, die diese Tabelle abbildet, jedes Feld
der Eigenschaft, die seine Spalte abbildet, egal wie sie heißen; eine JPA-Anwendung läuft so auf einem Schema, das
`dgw introspect` oder eine andere Anwendung erstellt hat.

### Was abgebildet wird {#mapping}

| | |
| --- | --- |
| IDs | ein `@Id`, eine `@EmbeddedId`, mehrere `@Id` mit einer `@IdClass`; abgeleitete Identitäten (`@Id` auf einem `@ManyToOne` oder `@OneToOne`, `@MapsId`). `@GeneratedValue` `IDENTITY`, `SEQUENCE`, `TABLE`, `AUTO`: das `autoIncrement` von λORM; `UUID` vergibt der Provider bei `persist` |
| Werte | die Typen, die Jackson liest (auch die Datumstypen von `java.time`); Enums nach Namen oder `@Enumerated(ORDINAL)`; `@Convert`, `@Converter(autoApply = true)`; `@Column(insertable, updatable)` |
| Eingebettet | `@Embedded`, `@Embeddable` (auch Records), abgeflacht: `@AttributeOverride`, sonst Präfix und Name (`addressStreet`) oder der Name |
| Relationen | `@OneToMany`, `@ManyToOne`, `@OneToOne` (auch die Seite von `mappedBy`), `@ManyToMany` über die Verknüpfungsentität der Domäne, mit `cascade`, `orphanRemoval`, `fetch`; ein `@OneToMany` über eine Verknüpfungstabelle; eine `Map` über `@MapKey`, oder über `@MapKeyColumn` eines `@OneToMany` per Fremdschlüssel |
| Wertesammlungen | `@ElementCollection` von Basiswerten oder Embeddables: eine Kindentität von λORM |
| Reihenfolge | `@OrderBy` (im Speicher, beim Lesen), `@OrderColumn` |
| Tabellen | `@SecondaryTable` |
| Vererbung | `SINGLE_TABLE` (ein Diskriminator) und `JOINED` (eine Kindentität pro Unterklasse), `@MappedSuperclass`; polymorphes Lesen. `TABLE_PER_CLASS` wird nicht unterstützt (optional in der Spezifikation) |
| Versionen | `@Version` (`int`, `long`, `short`, ein `Timestamp`, ein `Instant`, ein `LocalDateTime`): jedes Update und Delete danach gefiltert; ein Schreiben, das keine Zeile schreibt, lässt den Commit mit einer `OptimisticLockException` scheitern |
| Callbacks | `@PrePersist`, `@PostPersist`, `@PreUpdate`, `@PostUpdate`, `@PreRemove`, `@PostRemove`, `@PostLoad`, `@EntityListeners`, `@ExcludeSuperclassListeners`, in der Reihenfolge der Spezifikation |
| Bean Validation | mit `jakarta.validation` und einem Provider im Classpath: `AUTO`, `CALLBACK`, `NONE`, ihre Gruppen |
| Zugriff | Feldzugriff, oder Property-Zugriff (`@Id` auf einem Getter, `@Access(PROPERTY)`) |

Nicht unterstützt: ein Schlüssel einer `Map` in einer Spalte einer Verknüpfungs- oder Wertetabelle,
`@MapKeyJoinColumn`, `@SqlResultSetMapping`, CDI für die Listener.

### Prüfungen beim Start {#checks}

Alle zusammen, beim Erzeugen der Factory: **Fehler** (eine `PersistenceException` mit der Liste) für das, was nicht
funktionieren kann — die Domäne von λORM, die IDs, ein `mappedBy` ohne seinen Besitzer, ein doppelter
Diskriminatorwert, zwei Strategien in einer Hierarchie, ein Konverter eines anderen Typs; **Warnungen**
(`System.Logger` `io.github.lambdaorm.gateway.jpa`) für das, was es vielleicht nicht tut — eine finale Klasse oder
Methode, ein Konstruktor, der weder public noch protected ist, eine ID-Klasse ohne `equals`/`hashCode`, ein Java-Typ,
der nicht zum Typ der Eigenschaft passt, ein Primitiv auf einer Eigenschaft, die null sein kann; und die
Berechtigungen der Anmeldedaten (`/whoami`): eine Entität, die ihre Rolle nur lesen oder gar nicht lesen darf, und mit
einer View eine Entität, die die View nicht hat, oder eine Eigenschaft, die sie verbirgt.

## Der EntityManager {#entity-manager}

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

- `find` liest die Entität und ihre `EAGER`-Relationen (standardmäßig `@ManyToOne` und `@OneToOne`) in einer Abfrage
  von λORM; eine bereits im Kontext vorhandene Entität ist diese (die Identity Map).
- `persist`, `merge`, `remove`, `refresh`, `detach`, `contains`, `getReference`, `clear`, `flush` und die Kaskaden.
- Der Commit schreibt die Unit of Work: die Inserts (eine Entität nach denen, die sie referenziert), die Updates (nur
  die geänderten Entitäten, verglichen mit dem Gelesenen) und die Deletes (auch die Waisen). Die Entitäten einer Klasse
  gehen zusammen in ein `bulkInsert`, soweit ihre Abhängigkeiten es erlauben; drei oder mehr Schreibvorgänge derselben
  Anweisung gehen in eine Schleife des Skripts, sodass seine Länge nicht mit den Zeilen wächst.
- `GatewayEntityManager.query(type, query, data)` führt eine Abfrage von λORM aus und gibt ihre Entitäten, verwaltet,
  mit den Relationen ihres `include`.
- **LAZY**: eine `LAZY`-Collection wird beim ersten Gebrauch gelesen, zusammen mit derselben
  Collection der anderen Entitäten des Kontexts, in einer Abfrage (bis `batchSize`: kein N+1). Eine Relation zu einem
  wird mit ihrer Entität gelesen. Nach dem Schließen ihres `EntityManager` oder mit einer abgelösten Entität benutzt:
  `LazyInitializationException`. `PersistenceUnitUtil.isLoaded` sagt es; `load` (3.2) liest sie.
- **`getReference`** (`getReferenceById` von Spring Data) gibt die Entität, **ohne sie zu lesen** (seit 0.5.0): gelesen wird sie beim ersten Aufruf
  einer ihrer Methoden, außer dem Getter ihrer Id. Sie in eine Relation zu setzen braucht keine Anfrage.
    - Eine, die es nicht gibt: `EntityNotFoundException`, wenn sie benutzt wird, nicht bei `getReference`. Wird sie nur in eine Relation gesetzt,
      scheitert der Fremdschlüssel beim Commit. Benutzt mit geschlossenem `EntityManager`: `LazyInitializationException`.
    - Sie ist eine Instanz einer Unterklasse (mit ByteBuddy erzeugt, eine mitgebrachte Abhängigkeit): in `equals` mit `instanceof` vergleichen,
      nicht mit `getClass()`, und das andere Objekt über seine Getter lesen.
    - Manche Klassen werden sofort gelesen, wie mit `find`: die `final` sind oder eine `final`-Methode haben, ein Feld, das weder privat noch
      geschützt ist (außer der Id), einen privaten Konstruktor ohne Argumente oder eine Relation in der Id; die einer Hierarchie von Entitäten;
      und die, die eine andere Entität über eine Spalte referenziert, die nicht ihre Id ist.
- **`getResultStream`** liest in Batches von 1 000 Zeilen, ohne das ganze Ergebnis im Speicher (seit 0.5.0). Seine Entitäten bleiben im Kontext:
  `em.clear()` alle paar Tausend aufrufen, und den Stream schließen, wenn er vor dem Ende verlassen wird. In einer interaktiven Transaktion, mit
  einer Sperre, in einer nativen Abfrage und über MCP liest er die ganze Liste.
- **Entity Graphs** (`@NamedEntityGraph`, `createEntityGraph`, die Hints `jakarta.persistence.fetchgraph` und
  `loadgraph`) lesen ihre Relationen mit den Entitäten in derselben Abfrage.
- `getMetamodel()`: das JPA-Modell der Unit, wie Spring Data und Criteria es lesen; das statische Metamodell (`X_`)
  wird beim Erzeugen der Factory befüllt.
- **Das Log**: jede Abfrage und jedes Skript von λORM auf DEBUG von `io.github.lambdaorm.gateway.jpa.query`
  (`System.Logger`: nach SLF4J, JUL…), seine Werte maskiert außer mit `logValues`.
- **Prozeduren**: `createStoredProcedureQuery(name)` und `@NamedStoredProcedureQuery` rufen die Prozeduren und
  Funktionen auf, die das Schema deklariert (`domain.procedures`, Gateway ≥ 9.6), ihre Parameter `IN`, `OUT`, `INOUT`;
  `FUNCTION('name', …)` in JPQL. Ein Aufruf läuft auf einer eigenen Verbindung des Gateways, nicht in der Transaktion
  des `EntityManager`.

## Transaktionen {#transactions}

`lambdaorm.gateway.transactions` wählt, wie eine Transaktion von JPA zum Gateway geht:

| Modus | Was | Braucht |
| --- | --- | --- |
| `auto` (Standard) | ein Skript beim Commit, bis etwas eine interaktive Transaktion braucht: ein `flush()`, eine Abfrage mit ausstehenden Änderungen, ein `persist` einer Entität, deren ID die Quelle erzeugt (`IDENTITY`: ihre ID ist nach `persist` da), eine pessimistische Sperre. Eine Transaktion, die nichts davon braucht, bleibt ein Skript | Gateway ≥ 9.6 mit `transactions.enabled` und der Aktion `transaction`; ohne sie ist `auto` gleich `script`, mit einer Warnung |
| `script` | die Schreibvorgänge in einem Skript beim Commit: ein Roundtrip; eine `IDENTITY`-ID ist beim Commit da, nicht nach `persist` | `scripts.enabled` |
| `interactive` | eine interaktive Transaktion des Gateways ab `begin()`: `flush()` schreibt, Abfragen und `refresh` sehen, was die Transaktion geschrieben hat | wie `auto` |

In einer Transaktion, die ein Skript ist, prüft `flush()` die Unit of Work, schreibt aber nichts, und die Abfragen
lesen, was committet ist (was die Transaktion persistiert hat, ist im Kontext, `find`, aber nicht in den Ergebnissen
einer Abfrage bis zum Commit). Eine Anwendung, die eine Transaktion pro Thread öffnet, braucht ein
`transactions.maxPerCredential` des Gateways von mindestens ihren Threads ([Transaktionen](Transactions.md#config)).

**Sperren**: `OPTIMISTIC` (`READ`) prüft beim Commit die Version einer gelesenen und nicht geänderten Entität;
`OPTIMISTIC_FORCE_INCREMENT` (`WRITE`) erhöht sie. `PESSIMISTIC_READ`, `PESSIMISTIC_WRITE` und
`PESSIMISTIC_FORCE_INCREMENT` sperren die Zeile in der interaktiven Transaktion (`auto` öffnet sie, `interactive` hat
sie, `script` sagt, dass es eine braucht), in `lock`, `find`, `refresh` und `setLockMode` einer Abfrage;
`jakarta.persistence.lock.timeout` 0 wartet nicht. Ohne Transaktion: `TransactionRequiredException`.

## JPQL und Criteria {#jpql}

`createQuery`, `@NamedQuery` (beim Erzeugen der Factory geprüft), `createNamedQuery`, `TypedQueryReference` (3.2) und
Criteria (`CriteriaQuery`, `CriteriaUpdate`, `CriteriaDelete`, als JPQL geschrieben und geplant) werden von einem
Parser des Providers in Abfragen von λORM übersetzt. Die Namen sind die der Domäne (`select c from Countries c`).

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
| Select | Entitäten (verwaltet, mit ihren `EAGER`-Relationen und denen von `JOIN FETCH`; `DISTINCT`), Werte, `Object[]`, `Tuple`, `NEW` |
| Klauseln | `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`; Massen-`UPDATE` und -`DELETE` (`executeUpdate`); Seiten (`setFirstResult`, `setMaxResults`) |
| Pfade und Joins | Felder, eingebettete Werte, Relationen; `JOIN` einer Relation, einer Liste, einer Many-to-Many, eines eingebetteten Werts, einer Wertesammlung; `INNER JOIN … ON`; `LEFT JOIN`, wo es die Zeilen eines Inner Join gibt, oder überall, wenn die Relation im Schema `join: left` hat |
| Operatoren | `= <> < <= > >=`, `BETWEEN`, `LIKE … ESCAPE`, `IN`, `IS NULL`, `AND OR NOT`, `+ - * /`, `||` |
| Funktionen | `UPPER LOWER TRIM LENGTH CONCAT SUBSTRING LOCATE LEFT RIGHT REPLACE ABS MOD SQRT EXP LN SIGN FLOOR CEILING ROUND POWER COALESCE NULLIF`, `CASE`, `EXTRACT`, `CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP`, `COUNT SUM AVG MIN MAX`, `COUNT(DISTINCT …)`, `ID()`, `VERSION()`, `TYPE()`, `TREAT()` |
| Unterabfragen | `EXISTS`, `[NOT] IN (SELECT …)`, `ALL`, `ANY`/`SOME`, eine Unterabfrage als Wert; `IS [NOT] EMPTY`, `[NOT] MEMBER OF`, `SIZE` (Gateway ≥ 9.6) |
| Hints | `lambdaorm.gateway.view`, `lambdaorm.gateway.stage`, `jakarta.persistence.fetchgraph`, `loadgraph`, `jakarta.persistence.lock.timeout` |

Noch nicht, mit einem Fehler, der sagt, was fehlt: `CAST`, `UNION` und die anderen Mengenoperationen,
`LEFT JOIN … ON`, das Auswählen der Entitäten eines `JOIN`; in Criteria `key()` und `entry()` einer `Map`.

**Native Abfragen sind von λORM** (`createNativeQuery`, und `@Query(nativeQuery = true)` von Spring Data): die native
Sprache dieses Gateways, ihre Variablen nach Namen (eine Position `n` ist die Variable `pn`), ihre Entitäten
(`resultClass`, verwaltet), ein `Tuple`, eine `Map` oder Werte. Ein SQL-Text ist eine
`UnsupportedOperationException`: das Gateway führt kein SQL eines Clients aus.

## Views {#views}

Ein `EntityManager` in einer View (`lambdaorm.gateway.view`, der Unit oder des `EntityManager`) liest die Domäne dieser
View vom Gateway (≥ 9.5) und lässt aus seinen Includes die Relationen zu Entitäten weg, die die View nicht hat; λORM
schreibt die Eigenschaften nicht, die eine View verbirgt (ein Update behält sie, ein Insert schreibt ihre Defaults).
Die Rolle der View braucht die Aktion `script` (der Commit): `authorization.roles: { public.writer: { actions: [script] } }`.

## Fehler {#errors}

| Vom Gateway | Exception von JPA |
| --- | --- |
| ein Duplikat des Primärschlüssels | `EntityExistsException` |
| `category()` `lock_timeout` | `LockTimeoutException` |
| `category()` `deadlock`, `serialization` | `PessimisticLockException` |
| `category()` `query_timeout`, ein Timeout | `QueryTimeoutException` |
| ein Schreiben, das keine Zeile schrieb (eine Version, eine von anderen geänderte Zeile) | `OptimisticLockException` |
| die anderen (ein Fremdschlüssel, ein Null, ein eindeutiger Schlüssel…) | `PersistenceException` |

Die `GatewayException` ist ihre Ursache; beim Commit sind sie die Ursache der `RollbackException`. Eine
Laufzeit-Exception eines `EntityManager` oder einer Abfrage markiert die aktive Transaktion für Rollback (außer
`NoResultException`, `NonUniqueResultException`, `QueryTimeoutException`, `LockTimeoutException`), wie §3.1.1 der
Spezifikation sagt. `close()` mit aktiver Transaktion lässt die Transaktion bis zu ihrem `commit` oder `rollback`
weiterlaufen; danach werfen die Methoden des `EntityManager` eine `IllegalStateException`.

## JPA zuerst: das Schema aus den Annotationen {#jpa-first}

Eine Anwendung mit für JPA annotierten Entitäten (`@Table`, `@Column`, `@JoinColumn`, `@JoinTable`,
`@CollectionTable`…) bekommt daraus ihre `lambdaORM.yaml`: ihre Domäne und ihr Mapping (die Tabellen und Spalten der
Annotationen, sonst die Defaults von JPA), zum Prüfen und Pushen wie jede Änderung des Schemas.

```bash
java -cp <the application and the provider> io.github.lambdaorm.gateway.jpa.adapter.SchemaGeneration <unit> lambdaORM.yaml
```

oder `Persistence.generateSchema(unit, Map.of("lambdaorm.gateway.schemaTarget", "lambdaORM.yaml"))`. Ergänzen Sie
Quellen und Stages und pushen Sie es (`dgw push`, mit seiner Vorschau).

Auch die Schemagenerierung von Jakarta Persistence funktioniert: mit
`jakarta.persistence.schema-generation.database.action` oder `scripts.action` ungleich `none` gehen Domäne und Mapping
der Klassen über den Befehl `generate` an das Gateway (`lambdaorm.gateway.admin.url` und Anmeldedaten der
Owner-Rolle des Schemas), mit Stage und View der Unit: das Gateway fügt die Entitäten und ihre Mappings zu den Quellen
des Stages hinzu und wendet ihre DDL an; die Skripte (`create-target`, `drop-target`) bekommen ihr SQL. Ein Skript als
Quelle (`create-script-source`, `sql-load-script-source`) ist SQL des Clients: ein Fehler.

## Das TCK {#tck}

Das TCK von Jakarta Persistence 3.2.1 (Java SE, `RESOURCE_LOCAL`) auf dem Provider: **1984 von 2130 bestehen (93 %)**.
Entity Graphs, Callbacks, abgeleitete IDs, Enums, Vererbung, die Metamodel-API, Relationen, `se.entityManager` und
`resource_local` bestehen vollständig. Die meisten Fehlschläge sind die Schemagenerierung aus SQL-Skripten des Clients
(die das Gateway nicht ausführt), der Second-Level-Cache und einige Fälle von Criteria und JPQL. Der Stand je Bereich:
[TCK_STATUS.md](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-java/jpa/tck/TCK_STATUS.md).

## Labs {#labs}

[20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): JPA 3.2 mit dem Provider, die
Entitäten von `dgw build -l java --jpa`, persist, find, JPQL, Update und Remove; und
[21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa)
([Labs](Labs.md)).
