# JPA: o que é suportado {#jpa-support}

O que funciona e o que não com o [provedor JPA](Jpa.md) do λORM, e o que fazer em cada caso que não funciona.

Cada linha é um teste que roda contra um gateway real: 185 casos com JPA 3.2 e 171 com JPA 3.1, com o mesmo resultado no que têm em comum. Versões: provedor 0.5.0, gateway 9.52.1, PostgreSQL 16. Aqui não foram testados outros bancos de dados.

**35** características funcionam por completo, **18** em parte e **5** não estão.

!!! warning "Dois casos que não dão erro"

    - Um `Long` maior que 2 147 483 647 é gravado como 2 147 483 647 quando a sua coluna é `integer`, o padrão.
    - `NULLS FIRST` e `NULLS LAST` são ignorados: a ordem é a do banco de dados.

    Quase todos os outros falham com um erro que diz o que falta.

Quanto demora, ao lado do Hibernate: [Comparação](Comparison.md).

## Mapeamento {#mapping}

| Característica | Suportado | O que funciona | O que não |
| --- | :---: | --- | --- |
| Tipos básicos | Em parte | `String` · `int`, `Long`, `Double` · `BigDecimal` · `boolean` · `LocalDate` · `LocalTime` · `LocalDateTime` · `Instant` · `UUID` · `byte[]` · `@Lob` | um `Long` maior que 2 147 483 647 (é gravado 2 147 483 647, sem um erro).<br>Para maiores, dê à coluna o tipo `bigint` (`dbType` no mapping): até 9 007 199 254 740 991. |
| Enums (`@Enumerated`) | Sim | `STRING` · `ORDINAL` | — |
| Conversores (`@Convert`) | Sim | um `AttributeConverter` | — |
| `@Transient` | Sim | não é gravado | — |
| Valores embutidos (`@Embedded`) | Em parte | `@Embedded` · `@AttributeOverride` | uma relação dentro de um `@Embeddable`.<br>Ponha a relação na entidade. |
| Ids gerados (`@GeneratedValue`) | Sim | `IDENTITY` · `SEQUENCE` · `UUID` | — |
| Ids compostos | Sim | `@EmbeddedId` · `@IdClass` | — |
| Id tomado de uma relação (`@MapsId`) | Sim | `@MapsId` | — |
| Relações | Em parte | `@OneToOne`, dos dois lados · `@ManyToOne` e `@OneToMany(mappedBy)` · `@OneToMany` com `@JoinColumn` · `@OneToMany` com `@JoinTable` · `@ManyToMany`, dos dois lados | `@OneToOne`: o outro lado de uma lida com a sua dona.<br>Fica em null: atribua-a, ou leia-a com a sua própria consulta em outro `EntityManager`. |
| Coleções de valores (`@ElementCollection`) | Em parte | de valores básicos · de um `@Embeddable` | um `Map`.<br>Use uma `List` ou um `Set` de um embutido com a chave e o valor. |
| Ordem das coleções | Em parte | `@OrderBy` · `@OrderColumn` de valores · `@OrderColumn` de entidades | `@OrderColumn` de uma `@ManyToMany`.<br>Use `@OrderBy`, ou uma entidade para o vínculo com a sua posição. |
| Mapas de entidades | Em parte | `@MapKey` · `@MapKeyColumn` | `@MapKeyJoinColumn` (uma entidade como chave).<br>Use `@MapKey` ou `@MapKeyColumn`. |
| Herança | Em parte | `SINGLE_TABLE` · `JOINED` · `@MappedSuperclass` | `TABLE_PER_CLASS`.<br>É opcional na especificação: use `SINGLE_TABLE` ou `JOINED`. |
| `@SecondaryTable` | Sim | gravada e lida | — |
| Acesso pelos getters (`@Access`) | Sim | `PROPERTY` | — |

## EntityManager e transações {#entity-manager}

| Característica | Suportado | O que funciona | O que não |
| --- | :---: | --- | --- |
| `EntityManager` | Sim | `persist`, `find`, `remove` · as mudanças de uma entidade são gravadas no commit · `merge` · `refresh`, `detach`, `contains`, `clear` · `getReference` | — |
| `cascade` e `orphanRemoval` | Sim | ao gravar, ao apagar e os órfãos | — |
| `LAZY` e `EAGER` | Em parte | uma coleção `LAZY`, lida quando é usada | uma relação para um `LAZY`, lida quando é usada.<br>É lida com a sua entidade. Com `lambdaorm.gateway.lazyToOne=true` não, e é `null` até que um `JOIN FETCH` ou um grafo a leia. |
| Grafos de entidades | Sim | `@NamedEntityGraph` numa consulta e em `find` · `createEntityGraph` com um subgrafo | — |
| Metamodelo | Sim | `getMetamodel` | — |
| Cache de segundo nível | Não | — | uma entidade guardada entre um `EntityManager` e outro.<br>Cada `EntityManager` lê as suas. |
| Transações (`RESOURCE_LOCAL`) | Sim | commit e rollback · uma consulta vê o que a transação gravou (com `lambdaorm.gateway.transactions=auto`) | — |
| JTA | Não | — | `joinTransaction`.<br>Use `getTransaction()`, ou o `JpaTransactionManager` do Spring. |
| Bloqueios otimistas | Sim | `@Version`: falha uma gravação sobre uma versão antiga · `OPTIMISTIC_FORCE_INCREMENT` | — |
| Bloqueios pessimistas | Sim | `PESSIMISTIC_WRITE` (com `lambdaorm.gateway.transactions=interactive`) | — |
| Callbacks e listeners | Sim | `@PrePersist`, `@PostPersist` · `@PostLoad`, `@PreUpdate`, `@PostUpdate`, `@PreRemove`, `@PostRemove` · `@EntityListeners` | — |
| Bean Validation | Sim | um valor que não é válido | — |
| Exceções da especificação | Sim | uma chave primária repetida: `EntityExistsException` · nenhum resultado: `NoResultException` · vários resultados: `NonUniqueResultException` | — |

## JPQL {#jpql}

| Característica | Suportado | O que funciona | O que não |
| --- | :---: | --- | --- |
| `SELECT` | Em parte | um valor · vários valores · entidades · `DISTINCT` · `NEW` · `Tuple` · um valor de uma relação | as entidades de um `JOIN`.<br>Peça as entidades de `FROM` com um `JOIN FETCH`. |
| `WHERE` | Sim | `= <> < <= > >=` · `AND`, `OR`, `NOT` · `BETWEEN` · `LIKE`, com `ESCAPE` · `IN`, com uma lista e com um parâmetro · `IS NULL`, `IS NOT NULL` · um enum · um enum como parâmetro · um valor embutido · `+ - * /` | — |
| `JOIN` | Em parte | `JOIN` de uma relação e de uma lista · `JOIN` de uma muitos para muitos · `JOIN FETCH` · `INNER JOIN … ON` | `LEFT JOIN` que mantém as linhas sem a relação, a não ser que a relação tenha `join: left` no schema · `LEFT JOIN … ON` · `JOIN` de uma entidade (não de uma relação) · duas entidades em `FROM`.<br>Faça os `JOIN` pelas relações da entidade. |
| `GROUP BY`, `HAVING` e totais | Sim | `COUNT`, `SUM`, `MIN`, `MAX` · `AVG` · `COUNT(DISTINCT …)` · `GROUP BY` e `HAVING` | — |
| `ORDER BY` e páginas | Sim | `ASC`, `DESC`, por vários campos · `setFirstResult`, `setMaxResults` · `getResultStream` | — |
| Subconsultas | Sim | `EXISTS`, `NOT EXISTS` · `IN (SELECT …)` · `ALL`, `ANY` · como um valor · `IS EMPTY` · `SIZE` · `MEMBER OF` | — |
| Funções de texto | Em parte | `UPPER`, `LOWER`, `CONCAT` · `LENGTH`, `SUBSTRING` · `TRIM` · `LOCATE` | `LOCATE` a partir de uma posição.<br>Falha no PostgreSQL. |
| Funções de números | Sim | `ABS`, `MOD`, `SQRT` · `CEILING`, `FLOOR`, `ROUND` · `EXP`, `LN`, `POWER`, `SIGN` | — |
| Funções de datas | Em parte | `CURRENT_DATE`, `CURRENT_TIMESTAMP` como valores · `EXTRACT` do ano, do mês e do dia · `EXTRACT` da hora e dos minutos de uma data e hora | uma data comparada com `CURRENT_DATE` · uma data e hora comparada com `CURRENT_TIMESTAMP` · `EXTRACT` de uma hora sem data (`LocalTime`).<br>Falham no PostgreSQL: passe a data de hoje ou a hora atual como parâmetro. |
| `CASE`, `COALESCE`, `NULLIF` | Sim | `CASE` · `COALESCE`, `NULLIF` | — |
| `TYPE` e `TREAT` | Sim | `TYPE` · `TREAT` em `WHERE` | — |
| `CAST` | Não | — | `CAST`.<br>Converta o valor em Java. |
| `FUNCTION(…)`: uma função do banco, declarada no schema | Sim | `FUNCTION` | — |
| `UPDATE` e `DELETE` em massa | Sim | `UPDATE`, `DELETE` · com uma subconsulta | — |
| `@NamedQuery` | Sim | `createNamedQuery` | — |

## Criteria {#criteria}

| Característica | Suportado | O que funciona | O que não |
| --- | :---: | --- | --- |
| Predicados | Sim | `equal`, `gt`, `and`, `or`, `not` · `like`, `in`, `between`, `isNull` | — |
| `SELECT`, `GROUP BY`, `ORDER BY` | Sim | `tuple`, `groupBy`, `having`, `count` · `construct` | — |
| `join` e `fetch` | Em parte | `join` de uma lista e de uma relação · `fetch` · `value()` de um `join` de um `Map` | `key()` de um `join` de um `Map` · `join` do tipo `RIGHT` |
| Subconsultas | Em parte | `exists`, numa consulta | num `CriteriaDelete` ou `CriteriaUpdate`.<br>Em JPQL funcionam. |
| Tipos dos números | Sim | `sum`, `diff`, `prod`, `mod` · `sumAsLong` · `toLong`, `toDouble` · `toFloat` · `toBigDecimal` · `toBigInteger` | — |
| Funções | Sim | `upper`, `concat`, `substring`, `length`, `locate` · `selectCase` · `function`: uma do banco de dados, declarada no schema | — |
| `treat` | Não | — | `treat` de uma raiz.<br>Em JPQL funciona, em `WHERE`. |
| `CriteriaUpdate` e `CriteriaDelete` | Sim | `update`, `delete` | — |

## Consultas nativas, procedimentos e schema {#native-and-schema}

| Característica | Suportado | O que funciona | O que não |
| --- | :---: | --- | --- |
| Consultas nativas | Em parte | do λORM, com as entidades que dão | de SQL · `@SqlResultSetMapping`.<br>O gateway não executa SQL de um cliente, de propósito. |
| Procedimentos, declarados no schema | Sim | um parâmetro `OUT` · `@NamedStoredProcedureQuery` · as linhas que dá, como entidades · `getSingleResult` | — |
| Geração do schema | Em parte | o `lambdaORM.yaml` a partir das anotações | uma `@OneToOne` dos dois lados · a coluna de `@OrderColumn` de uma lista de entidades · a coluna de `@MapKeyColumn` · a chave de `@MapsId`, quando a sua coluna tem outro nome · um `@Lob` de mais de 255 caracteres · a partir de um script de SQL.<br>Corrija o `lambdaORM.yaml` gerado antes do push. Os scripts de SQL ficam de fora de propósito. |

## O novo do Jakarta Persistence 3.2 {#jpa-32}

| Característica | Suportado | O que funciona | O que não |
| --- | :---: | --- | --- |
| `EntityManager` e a sua fábrica | Sim | `getSingleResultOrNull` · `runInTransaction`, `callInTransaction` · `find` com opções e com um grafo · `getReference` de uma entidade · `PersistenceConfiguration` | — |
| `SchemaManager` | Não | — | `validate`, `create`, `drop`, `truncate`.<br>O schema é o do gateway: `dgw push`, `dgw fetch`, `dgw drop`. |
| JPQL | Em parte | uma consulta sem `SELECT` · `\|\|` de textos · `LEFT`, `RIGHT`, `REPLACE` · `ID()`, `VERSION()` | `NULLS FIRST`, `NULLS LAST` (ignorados, sem um erro) · `UNION`, `INTERSECT`, `EXCEPT` |
| Criteria | Em parte | `and(List)`, `equalTo` | `union`, `intersect`, `except` |

Os testes são nossos, escritos a partir da especificação, e estão em [`jpa/support`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa/support). Não são uma certificação, e o provedor não se declara compatível com o Jakarta Persistence.
