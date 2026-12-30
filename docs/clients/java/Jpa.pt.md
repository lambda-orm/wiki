# JPA {#jpa}

Os provedores JPA (0.5.0, em [`packages/client-java/jpa`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa))
são provedores de Jakarta Persistence sobre o cliente Java: o `EntityManager` de uma aplicação executa consultas e
scripts do λORM através do gateway, no lugar de um provedor sobre JDBC como Hibernate ou EclipseLink, e sem JDBC,
driver nem `DataSource`. O gateway não sabe nada de JPA: o schema, suas fontes, views e permissões são os do seu
`lambdaORM.yaml`, e o λORM (em Rust, dentro do gateway) mapeia o domínio para os bancos de dados.

## Os artefatos {#artifacts}

Um artefato para cada versão de Jakarta Persistence; o mesmo código dentro, a mesma configuração:

| Artefato | Jakarta Persistence | Para |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 3.1 | Jakarta EE 10, Spring Boot 3, as aplicações do Hibernate 6 |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 3.2 | Jakarta EE 11, Spring Boot 4, as aplicações do Hibernate 7 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3.1 | Spring Boot 3 e Spring Data JPA ([Spring Boot](Spring.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 3.2 | Spring Boot 4 e Spring Data JPA ([Spring Boot](Spring.md)) |

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-jpa-3.2</artifactId>
  <version>0.5.0</version>
</dependency>
```

- **Java 17, 21 e 25** (o bytecode é de Java 17). Nenhum monitor é mantido enquanto espera o gateway: as threads
  virtuais não ficam presas.
- **O module path**: cada jar tem seu nome (`io.github.lambdaorm.gateway.jpa`, `…jpa.core`, `…jpa.adapter`), e os
  pacotes das entidades têm que estar abertos ao core, que lê e escreve seus campos por method handles:
  `opens com.acme.shop.domain to io.github.lambdaorm.gateway.jpa.core;` no `module-info.java`.
- **O gateway** precisa de `scripts: { enabled: true }` (as escritas de uma transação vão num script) e, para o modo
  padrão das transações, `transactions: { enabled: true }` (gateway ≥ 9.6).

Os módulos dentro: um core sem Jakarta Persistence nem cliente (`data-gateway-jpa-core`: o contexto de persistência,
a unidade de trabalho como um script do λORM, a tradução de JPQL), seus adaptadores (`data-gateway-jpa-adapters`: o
cliente Java, as anotações de Jakarta) e os provedores finos de 3.1 e 3.2, com os mesmos nomes de classe: mudar de
versão é mudar a dependência. 3.2 acrescenta `runInTransaction` e `callInTransaction`, `PersistenceConfiguration`, as
opções de `find`, `refresh` e `lock`, `getReference(entity)`, `callWithConnection` (a conexão é o `GatewayClient`) e o
timeout de uma transação.

## Os bancos de dados {#databases}

O provedor roda sobre qualquer fonte do λORM: o gateway, não o provedor, fala com o banco de dados. Os dialetos (o
`dialect:` de uma fonte):

| Grupo | Dialetos |
| --- | --- |
| SQL relacional (servidor) | MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, DB2\*, DB2zOS\*, DB2iSeries\*, Informix\*, Firebird\*, MaxDB\*, Virtuoso\*, CrateDB |
| SQL relacional (nuvem) | AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW |
| Analíticos / data warehouse | Greenplum, Exasol\*, Vertica\*, Teradata\*, SapHana\*, Netezza\*, Databricks\*, Ocient\*, Kylin\* |
| Embarcados | SQLite (alias SqlLite), SQLjs, LibSQL, H2, HSQLDB\*, Derby\*, Access\*, Dbf\* |
| Colunares distribuídos (CQL) | Cassandra\*, ScyllaDB\* |
| Séries temporais com SQL | TimescaleDB, GreptimeDB, DolphinDB\* |
| Séries temporais por Http | InfluxDB, TDengine, Machbase, IoTDB, TimechoDB, Timestream\* |
| Documentos com o protocolo do MongoDB | MongoDB, FerretDB, CosmosDB\* (sua API do MongoDB) |
| Documentos por Http | CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB |
| Chave-valor | Redis, Valkey, Etcd |
| Busca de texto | Elasticsearch, OpenSearch, Solr |
| APIs | Http (REST), Grpc |

\* Em desenvolvimento: veja [o estado de cada dialeto](../../schema/Engines.md#dialects).

O que cada fonte pode fazer (`Source.capabilities()`: transações, bloqueios de linhas, joins, sequências) decide o que
o provedor pode fazer com suas entidades: um bloqueio pessimista numa entidade cuja fonte não tem bloqueios de linhas
falha dizendo por quê (`States is on the source docs (MongoDB): it has no pessimistic locks`), e uma entidade numa
fonte sem transações recebe um aviso na inicialização (um commit que a escreve em várias instruções não é atômico).

## A unidade de persistência {#persistence-unit}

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

Um valor `${env.NAME}` é a variável de ambiente `NAME`. Sem `persistence.xml`:
`GatewayPersistence.createEntityManagerFactory(Map.of(GatewayPersistence.URL, "…"), Country.class, State.class)`, ou
`GatewayPersistence.createEntityManagerFactory(client, Country.class, State.class)` com um `GatewayClient` já
conectado. `META-INF/orm.xml` e os `<mapping-file>` da unidade também são lidos, como as anotações das classes.

| Propriedade | |
| --- | --- |
| `lambdaorm.gateway.url` | a conexão do schema, como o cliente Java a recebe (`http://host:port/schema`, `ws://…`, MCP) |
| `lambdaorm.gateway.apiKey`, `lambdaorm.gateway.token` | a credencial |
| `lambdaorm.gateway.client` | um `GatewayClient` já conectado, no lugar da url (no map de `createEntityManagerFactory`) |
| `lambdaorm.gateway.view` | a view (um `view.role`) com que as consultas rodam; também de um `EntityManager`, e hint de uma consulta |
| `lambdaorm.gateway.stage` | o stage onde as consultas rodam; também hint de uma consulta |
| `lambdaorm.gateway.transactions` | `auto` (padrão), `script` ou `interactive` ([abaixo](#transactions)) |
| `lambdaorm.gateway.validation` | `strict` (padrão) ou `lenient`: uma classe com um problema frente ao domínio fica de fora em vez de um erro na inicialização, e usá-la falha dizendo por quê |
| `lambdaorm.gateway.batchSize` | quantas coleções `LAZY` uma leitura lê de uma vez (por padrão, 50 na primeira vez que uma coleção é usada e 1 000 a partir da segunda, desde a 0.5.0) |
| `lambdaorm.gateway.lazyToOne` | (0.3.0) `true`: uma relação para um `LAZY` não é lida com sua entidade; seu campo é `null` até que um `JOIN FETCH`, um entity graph ou `PersistenceUnitUtil.load` a leia (`false` por padrão) |
| `lambdaorm.gateway.readOnly` | (0.4.0) um hint de uma consulta, `true`: suas entidades são só para ler, ocupam menos memória e suas mudanças não são gravadas; para leituras grandes |
| `lambdaorm.gateway.logValues` | `true`: o log das consultas mostra seus valores (mascarados por padrão) |
| `lambdaorm.gateway.listeners` | uma `Function<Class<?>, Object>` que dá as instâncias dos listeners das entidades (os beans do Spring) |
| `lambdaorm.gateway.traceparent` | o contexto do trace de cada requisição: um `Supplier<String>` (no map), ou `opentelemetry` para o span atual do OpenTelemetry (sua API no class path) |
| `lambdaorm.gateway.schemaTarget`, `lambdaorm.gateway.schemaMapping` | o `lambdaORM.yaml` a escrever a partir das anotações, e o nome do seu mapping ([JPA primeiro](#jpa-first)) |
| `lambdaorm.gateway.admin.url`, `.admin.apiKey`, `.admin.token`, `.admin.user` | a porta `management`, para a geração do schema de JPA ([JPA primeiro](#jpa-first)) |
| `lambdaorm.gateway.scripts.ifNotExists` | `false`: os scripts DDL da geração do schema sem `IF NOT EXISTS` |
| `jakarta.persistence.validation.mode`, `…validation.factory`, `…validation.group.pre-persist`, `…pre-update`, `…pre-remove` | Bean Validation |
| `jakarta.persistence.lock.timeout` | 0: um bloqueio pessimista não espera |

## As entidades {#entities}

Os nomes são os do domínio do λORM: `@Entity(name = "Countries")` é a entidade `Countries` (por padrão o nome simples
da classe), e o nome de um campo é sua propriedade ou sua relação. `@Table`, `@Column` e `@JoinColumn` não são
necessários: o λORM mapeia o domínio para suas fontes. A factory verifica as classes contra o domínio do gateway ao ser
criada: uma entidade, propriedade ou relação que ele não tem é um erro nesse momento, não na primeira consulta.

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

[`dgw build -l java --jpa`](Repositories.md#build) (ou `-l kotlin --jpa`) escreve essas classes a partir do domínio do
gateway: uma relação `composite` do λORM vai com `cascade = ALL` e `orphanRemoval = true`, e uma lista `composite` é
`EAGER`. As classes que nomeiam suas tabelas (`@Table`, `@Column`), ou cujo nome de entidade não está no domínio, são
**associadas pelo mapping**: com a entidade do λORM que mapeia essa tabela, cada campo com a propriedade que mapeia
sua coluna, sejam quais forem seus nomes; uma aplicação JPA roda sobre um schema feito pelo `dgw introspect` ou por
outra aplicação.

### O que é mapeado {#mapping}

| | |
| --- | --- |
| Ids | um `@Id`, um `@EmbeddedId`, vários `@Id` com um `@IdClass`; identidades derivadas (`@Id` num `@ManyToOne` ou `@OneToOne`, `@MapsId`). `@GeneratedValue` `IDENTITY`, `SEQUENCE`, `TABLE`, `AUTO`: o `autoIncrement` do λORM; `UUID` o provedor dá no `persist` |
| Valores | os tipos que o Jackson lê (também as datas de `java.time`); enums por nome ou `@Enumerated(ORDINAL)`; `@Convert`, `@Converter(autoApply = true)`; `@Column(insertable, updatable)` |
| Embutidos | `@Embedded`, `@Embeddable` (records também), achatados: `@AttributeOverride`, senão o prefixo e o nome (`addressStreet`) ou o nome |
| Relações | `@OneToMany`, `@ManyToOne`, `@OneToOne` (também o lado de `mappedBy`), `@ManyToMany` sobre a entidade de ligações do domínio, com `cascade`, `orphanRemoval`, `fetch`; um `@OneToMany` por uma tabela de ligações; um `Map` por `@MapKey`, ou por `@MapKeyColumn` de um `@OneToMany` por chave estrangeira |
| Coleções de valores | `@ElementCollection` de valores básicos ou embeddables: uma entidade filha do λORM |
| Ordem | `@OrderBy` (em memória, ao ler), `@OrderColumn` |
| Tabelas | `@SecondaryTable` |
| Herança | `SINGLE_TABLE` (um discriminador) e `JOINED` (uma entidade filha por subclasse), `@MappedSuperclass`; leituras polimórficas. `TABLE_PER_CLASS` não é suportado (opcional na especificação) |
| Versões | `@Version` (`int`, `long`, `short`, um `Timestamp`, um `Instant`, um `LocalDateTime`): cada update e delete filtrado por ela; uma escrita que não escreve nenhuma linha faz o commit falhar com uma `OptimisticLockException` |
| Callbacks | `@PrePersist`, `@PostPersist`, `@PreUpdate`, `@PostUpdate`, `@PreRemove`, `@PostRemove`, `@PostLoad`, `@EntityListeners`, `@ExcludeSuperclassListeners`, na ordem da especificação |
| Bean Validation | com `jakarta.validation` e um provedor no class path: `AUTO`, `CALLBACK`, `NONE`, seus grupos |
| Acesso | por campo, ou por propriedade (`@Id` num getter, `@Access(PROPERTY)`) |

Não suportado: uma chave de um `Map` numa coluna de uma tabela de ligações ou de valores, `@MapKeyJoinColumn`,
`@SqlResultSetMapping`, CDI para os listeners.

### Verificações na inicialização {#checks}

Todas juntas, ao criar a factory: **erros** (uma `PersistenceException` com a lista) para o que não pode funcionar — o
domínio do λORM, os ids, um `mappedBy` sem seu dono, um valor de discriminador repetido, duas estratégias numa
hierarquia, um converter de outro tipo; **avisos** (`System.Logger` `io.github.lambdaorm.gateway.jpa`) para o que pode
não funcionar — uma classe ou método final, um construtor que não é public nem protected, uma classe de id sem
`equals`/`hashCode`, um tipo de Java que não combina com o tipo da propriedade, um primitivo numa propriedade que pode
ser null; e as permissões da credencial (`/whoami`): uma entidade que seu papel só pode ler, ou não pode ler, e com
uma view, uma entidade que a view não tem ou uma propriedade que ela oculta.

## O EntityManager {#entity-manager}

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

- `find` lê a entidade e suas relações `EAGER` (`@ManyToOne` e `@OneToOne` por padrão) numa consulta do λORM; uma
  entidade que já está no contexto é essa (o mapa de identidade).
- `persist`, `merge`, `remove`, `refresh`, `detach`, `contains`, `getReference`, `clear`, `flush`, e as cascatas.
- O commit escreve a unidade de trabalho: os inserts (uma entidade depois das que ela referencia), os updates (só as
  entidades que mudaram, comparadas com o que foi lido) e os deletes (os órfãos também). As entidades de uma classe vão
  juntas num `bulkInsert` até onde suas dependências permitem; três ou mais escritas da mesma instrução vão num laço do
  script, então seu tamanho não cresce com as linhas.
- `GatewayEntityManager.query(type, query, data)` executa uma consulta do λORM e dá suas entidades, gerenciadas, com
  as relações do seu `include`.
- **LAZY**: uma coleção `LAZY` é lida na primeira vez que é usada, junto com a mesma coleção
  das outras entidades do contexto, numa consulta (até `batchSize`: sem N+1). Uma relação para um é lida com sua
  entidade. Usada depois de fechar seu `EntityManager`, ou com sua entidade desanexada: `LazyInitializationException`.
  `PersistenceUnitUtil.isLoaded` diz isso; `load` (3.2) a lê.
- **`getReference`** (`getReferenceById` do Spring Data) dá a entidade **sem lê-la** (desde a 0.5.0): ela é lida na primeira vez que um de seus
  métodos é chamado, exceto o getter do seu id. Colocá-la numa relação não precisa de nenhuma requisição.
    - Uma que não existe: `EntityNotFoundException` quando é usada, não em `getReference`. Se só for colocada numa relação, a chave estrangeira
      falha no commit. Usada com seu `EntityManager` fechado: `LazyInitializationException`.
    - É uma instância de uma subclasse (feita com ByteBuddy, uma dependência que traz): em `equals` compare com `instanceof`, não com
      `getClass()`, e leia o outro objeto pelos seus getters.
    - Algumas classes são lidas na hora, como com `find`: as que são `final` ou têm um método `final`, um campo que não é privado nem protegido
      (exceto o id), um construtor privado sem argumentos ou uma relação no id; as de uma hierarquia de entidades; e as que outra entidade
      referencia por uma coluna que não é o seu id.
- **`getResultStream`** lê em lotes de 1 000 linhas, sem o resultado inteiro em memória (desde a 0.5.0). Suas entidades ficam no contexto: chame
  `em.clear()` a cada alguns milhares, e feche o stream se o deixar antes do fim. Numa transação interativa, com um bloqueio, numa consulta
  nativa e por MCP lê a lista inteira.
- **Entity graphs** (`@NamedEntityGraph`, `createEntityGraph`, os hints `jakarta.persistence.fetchgraph` e
  `loadgraph`) leem suas relações com as entidades na mesma consulta.
- `getMetamodel()`: o modelo JPA da unidade, como o Spring Data e o Criteria o leem; o metamodelo estático (`X_`) é
  preenchido ao criar a factory.
- **O log**: cada consulta e script do λORM em DEBUG de `io.github.lambdaorm.gateway.jpa.query` (`System.Logger`: para
  SLF4J, JUL…), seus valores mascarados a menos que `logValues`.
- **Procedures**: `createStoredProcedureQuery(name)` e `@NamedStoredProcedureQuery` chamam as procedures e funções que
  o schema declara (`domain.procedures`, gateway ≥ 9.6), seus parâmetros `IN`, `OUT`, `INOUT`; `FUNCTION('name', …)`
  no JPQL. Uma chamada roda numa conexão própria do gateway, não na transação do `EntityManager`.

## Transações {#transactions}

`lambdaorm.gateway.transactions` escolhe como uma transação de JPA vai ao gateway:

| Modo | O quê | Precisa |
| --- | --- | --- |
| `auto` (padrão) | um script no commit, até algo precisar de uma transação interativa: um `flush()`, uma consulta com mudanças pendentes, um `persist` de uma entidade cujo id a fonte gera (`IDENTITY`: seu id está lá depois do `persist`), um bloqueio pessimista. Uma transação que não precisa de nada disso continua sendo um script | gateway ≥ 9.6 com `transactions.enabled` e a ação `transaction`; sem eles `auto` é `script`, com um aviso |
| `script` | as escritas num script no commit: uma ida e volta; um id `IDENTITY` está lá no commit, não depois do `persist` | `scripts.enabled` |
| `interactive` | uma transação interativa do gateway desde o `begin()`: `flush()` escreve, as consultas e o `refresh` veem o que a transação escreveu | como `auto` |

Numa transação que é um script, `flush()` verifica a unidade de trabalho mas não escreve nada, e as consultas leem o
que está confirmado (o que a transação persistiu está no contexto, `find`, mas não nos resultados de uma consulta até
o commit). Uma aplicação que abre uma transação por thread precisa de um `transactions.maxPerCredential` do gateway de
pelo menos suas threads ([Transações](Transactions.md#config)).

**Bloqueios**: `OPTIMISTIC` (`READ`) verifica no commit a versão de uma entidade lida e não alterada;
`OPTIMISTIC_FORCE_INCREMENT` (`WRITE`) a incrementa. `PESSIMISTIC_READ`, `PESSIMISTIC_WRITE` e
`PESSIMISTIC_FORCE_INCREMENT` bloqueiam a linha na transação interativa (`auto` a abre, `interactive` a tem, `script`
diz que precisa de uma), em `lock`, `find`, `refresh` e `setLockMode` de uma consulta;
`jakarta.persistence.lock.timeout` 0 não espera. Sem transação, `TransactionRequiredException`.

## JPQL e Criteria {#jpql}

`createQuery`, `@NamedQuery` (verificadas ao criar a factory), `createNamedQuery`, `TypedQueryReference` (3.2) e
Criteria (`CriteriaQuery`, `CriteriaUpdate`, `CriteriaDelete`, escritas e planejadas como JPQL) são traduzidas para
consultas do λORM por um parser do provedor. Os nomes são os do domínio (`select c from Countries c`).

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
| Select | entidades (gerenciadas, com suas relações `EAGER` e as de `JOIN FETCH`; `DISTINCT`), valores, `Object[]`, `Tuple`, `NEW` |
| Cláusulas | `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`; `UPDATE` e `DELETE` em massa (`executeUpdate`); páginas (`setFirstResult`, `setMaxResults`) |
| Caminhos e joins | campos, valores embutidos, relações; `JOIN` de uma relação, uma lista, um muitos-para-muitos, um valor embutido, uma coleção de valores; `INNER JOIN … ON`; `LEFT JOIN` onde dá as linhas de um inner join, ou em qualquer lugar quando a relação tem `join: left` no schema |
| Operadores | `= <> < <= > >=`, `BETWEEN`, `LIKE … ESCAPE`, `IN`, `IS NULL`, `AND OR NOT`, `+ - * /`, `||` |
| Funções | `UPPER LOWER TRIM LENGTH CONCAT SUBSTRING LOCATE LEFT RIGHT REPLACE ABS MOD SQRT EXP LN SIGN FLOOR CEILING ROUND POWER COALESCE NULLIF`, `CASE`, `EXTRACT`, `CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP`, `COUNT SUM AVG MIN MAX`, `COUNT(DISTINCT …)`, `ID()`, `VERSION()`, `TYPE()`, `TREAT()` |
| Subconsultas | `EXISTS`, `[NOT] IN (SELECT …)`, `ALL`, `ANY`/`SOME`, uma subconsulta como valor; `IS [NOT] EMPTY`, `[NOT] MEMBER OF`, `SIZE` (gateway ≥ 9.6) |
| Hints | `lambdaorm.gateway.view`, `lambdaorm.gateway.stage`, `jakarta.persistence.fetchgraph`, `loadgraph`, `jakarta.persistence.lock.timeout` |

Ainda não, com um erro que diz o que precisa: `CAST`, `UNION` e as outras operações de conjuntos, `LEFT JOIN … ON`,
selecionar as entidades de um `JOIN`; no Criteria, `key()` e `entry()` de um `Map`.

**As consultas nativas são do λORM** (`createNativeQuery`, e `@Query(nativeQuery = true)` do Spring Data): a
linguagem nativa deste gateway, suas variáveis por nome (uma posição `n` é a variável `pn`), suas entidades
(`resultClass`, gerenciadas), um `Tuple`, um `Map` ou valores. Um texto SQL é uma `UnsupportedOperationException`: o
gateway não executa SQL de um cliente.

## Views {#views}

Um `EntityManager` numa view (`lambdaorm.gateway.view`, da unidade ou do `EntityManager`) lê o domínio dessa view do
gateway (≥ 9.5) e deixa fora dos seus includes as relações para entidades que a view não tem; o λORM não escreve as
propriedades que uma view oculta (um update as mantém, um insert escreve seus valores padrão). O papel da view precisa
da ação `script` (o commit): `authorization.roles: { public.writer: { actions: [script] } }`.

## Erros {#errors}

| Do gateway | Exceção de JPA |
| --- | --- |
| uma duplicata da chave primária | `EntityExistsException` |
| `category()` `lock_timeout` | `LockTimeoutException` |
| `category()` `deadlock`, `serialization` | `PessimisticLockException` |
| `category()` `query_timeout`, um timeout | `QueryTimeoutException` |
| uma escrita que não escreveu nenhuma linha (uma versão, uma linha alterada por outro) | `OptimisticLockException` |
| as outras (uma chave estrangeira, um null, uma chave única…) | `PersistenceException` |

A `GatewayException` é sua causa; no commit elas são a causa da `RollbackException`. Uma exceção de runtime de um
`EntityManager` ou de uma consulta marca a transação ativa para rollback (exceto `NoResultException`,
`NonUniqueResultException`, `QueryTimeoutException`, `LockTimeoutException`), como diz o §3.1.1 da especificação.
`close()` com uma transação ativa deixa a transação seguir até seu `commit` ou `rollback`; depois, os métodos do
`EntityManager` lançam uma `IllegalStateException`.

## JPA primeiro: o schema a partir das anotações {#jpa-first}

Uma aplicação com suas entidades anotadas para JPA (`@Table`, `@Column`, `@JoinColumn`, `@JoinTable`,
`@CollectionTable`…) obtém delas seu `lambdaORM.yaml`: seu domínio e seu mapping (as tabelas e colunas das anotações,
senão os padrões de JPA), para revisar e fazer push como qualquer mudança do schema.

```bash
java -cp <the application and the provider> io.github.lambdaorm.gateway.jpa.adapter.SchemaGeneration <unit> lambdaORM.yaml
```

ou `Persistence.generateSchema(unit, Map.of("lambdaorm.gateway.schemaTarget", "lambdaORM.yaml"))`. Acrescente suas
fontes e stages, e faça o push (`dgw push`, com sua prévia).

A geração de schema de Jakarta Persistence também funciona: com `jakarta.persistence.schema-generation.database.action`
ou `scripts.action` diferente de `none`, o domínio e o mapping das classes vão ao gateway pelo seu comando `generate`
(`lambdaorm.gateway.admin.url` e uma credencial do papel owner do schema), com o stage e a view da unidade: o gateway
acrescenta as entidades e seus mappings às fontes do stage e aplica sua DDL; os scripts (`create-target`,
`drop-target`) recebem seu SQL. Um script como fonte (`create-script-source`, `sql-load-script-source`) é SQL do
cliente: um erro.

## O TCK {#tck}

O TCK de Jakarta Persistence 3.2.1 (Java SE, `RESOURCE_LOCAL`) sobre o provedor: **passam 1984 de 2130 (93%)**.
Passam inteiros os entity graphs, callbacks, ids derivados, enums, herança, a API do metamodelo, as relações,
`se.entityManager` e `resource_local`. A maioria das falhas é a geração do schema a partir de scripts SQL do cliente
(que o gateway não executa), o cache de segundo nível e alguns casos de Criteria e JPQL. O estado por área:
[TCK_STATUS.md](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-java/jpa/tck/TCK_STATUS.md).

## Labs {#labs}

[20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): JPA 3.2 com o provedor, as
entidades de `dgw build -l java --jpa`, persist, find, JPQL, update e remove; e
[21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa)
([Labs](Labs.md)).
