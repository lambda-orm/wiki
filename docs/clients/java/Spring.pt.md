# Spring Boot {#spring}

Os starters rodam o Spring Data JPA sobre o gateway: o [provedor JPA](Jpa.md), o Spring Data JPA e o `spring-aspects`
(sua auditoria), no lugar do `spring-boot-starter-data-jpa`, sem Hibernate, JDBC, driver nem `DataSource`.

| Starter | Spring Boot | Jakarta Persistence |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3 (construído sobre 3.5) | 3.1 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 4 (construído sobre 4.2) | 3.2 |

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-jpa-spring-boot-4-starter</artifactId>
  <version>0.2.1</version>
</dependency>
```

O gateway precisa de `scripts: { enabled: true }` e, para o modo padrão das transações,
`transactions: { enabled: true }` com um `maxPerCredential` de pelo menos as threads da aplicação ([abaixo](#transactions)).

## Configuração {#configuration}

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
| `url` | a URL do gateway com seu schema; sem ela o starter não configura nada |
| `api-key`, `token` | a credencial (uma API key, ou um token bearer) |
| `stage`, `view` | o stage e a view (um `view.role`) das consultas; por padrão os da conexão |
| `batch-size` | quantas coleções `LAZY` uma leitura lê de uma vez |
| `log-values` | o log das consultas (DEBUG de `io.github.lambdaorm.gateway.jpa.query`) mostra seus valores |
| `open-in-view` | um `EntityManager` para cada requisição web, para que as relações `LAZY` possam ser lidas enquanto a resposta é montada (true por padrão, como o Spring Boot faz) |
| `properties` | qualquer outra propriedade da unidade de persistência ([JPA](Jpa.md#persistence-unit)) |

## O que ele configura {#auto-configuration}

Com `spring.lambdaorm.gateway.url` a autoconfiguração cria:

- o `EntityManagerFactory` das entidades dos pacotes da aplicação (os do `@SpringBootApplication`), a menos que a
  aplicação defina um;
- seu `JpaTransactionManager`: um `@Transactional` é uma transação do gateway;
- os listeners das entidades como beans do Spring: o `AuditingEntityListener` do `@EnableJpaAuditing` recebe seu handler;
- o `ValidatorFactory` da aplicação, para o Bean Validation;
- numa aplicação web servlet, o `OpenEntityManagerInViewInterceptor` (`open-in-view`);
- a tradução das exceções do gateway para as do Spring ([Erros](#errors)).

Os repositórios precisam de `@EnableJpaRepositories` na aplicação: a autoconfiguração do Spring Boot para eles pede um
`DataSource`.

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

O Spring Data JPA funciona sobre ele como sobre qualquer provedor: `JpaRepository`, consultas derivadas, `@Query` de
JPQL (os nomes do domínio do λORM), `@Query(nativeQuery = true)` do λORM, `Pageable` e `Sort`, `Slice`, `Stream`,
specifications, query by example, projeções (interfaces e `SELECT NEW` de records), `@EntityGraph`, `@Modifying`,
`@Lock`, auditoria.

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

As entidades são as de [`dgw build -l java --jpa`](Repositories.md#build) (escritas num pacote abaixo do da aplicação,
para o Spring encontrá-las) ou as suas, com os nomes do domínio ([JPA](Jpa.md#entities)).

**JPQL, não HQL.** Com um provedor que não é o Hibernate, o Spring Data valida cada `@Query` com a gramática de JPQL ao
iniciar o contexto: o que só o HQL aceita o interrompe (`BadJpqlGrammarException`). Visto em aplicações escritas para
o Hibernate: um parâmetro chamado `:min` (uma função de JPQL), `ORDER BY sum(…)` (ordenar por um agregado do
`SELECT`), um alias num `JOIN FETCH` (use um `@EntityGraph`).

Ordenar por uma propriedade de uma relação opcional (`Sort.by("country.name")`, um `LEFT JOIN` no `ORDER BY`) precisa
da relação declarada com `join: left` no schema; sem isso, o erro diz.

## Transações {#transactions}

Um `@Transactional` é uma transação do provedor, no modo de `lambdaorm.gateway.transactions`
([JPA](Jpa.md#transactions)):

- **`auto`** (padrão) é o que uma aplicação Spring espera: uma transação é um script no seu commit até precisar de uma
  interativa, e um `save` de uma entidade cujo id o banco gera (`IDENTITY`) é um desses casos, então
  `repository.save(order).getId()` dentro de um `@Transactional` tem o id, como no JDBC.
- **`script`** escreve um commit numa ida e volta (um `saveAll` de muitas entidades é rápido), mas um id `IDENTITY` só
  está lá depois do commit: para aplicações que atribuem seus ids (um `UUID`) ou não os leem dentro da transação.
- **`interactive`**: toda transação é interativa desde o início.

Uma transação interativa mantém uma conexão do gateway enquanto dura: o gateway precisa de um
`transactions.maxPerCredential` (5 por padrão) de pelo menos as threads da aplicação que abrem uma ao mesmo tempo (as
do servidor web, digamos 32). Um gateway sem transações interativas transforma `auto` em `script`, com um aviso.
`PESSIMISTIC_WRITE` (`@Lock`) funciona nelas.

```yaml
# data-gateway.config.yaml
scripts: { enabled: true }
transactions: { enabled: true, maxPerCredential: 32 }
```

## Erros {#errors}

As exceções do provedor são as de JPA, e o Spring as traduz como faz com qualquer provedor: uma
`OptimisticLockException` vira uma `ObjectOptimisticLockingFailureException`… O starter acrescenta o que o gateway
nomeia:

| Do gateway | Exceção do Spring |
| --- | --- |
| uma chave única, uma chave duplicada | `DuplicateKeyException` |
| uma chave estrangeira, um not null, um check | `DataIntegrityViolationException` |

Um `@RestControllerAdvice` pode levá-las a 409, como com qualquer outro provedor.

## Medido {#measured}

O [lab de Spring](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) do repositório roda uma loja de
Spring Boot 3.5 e Spring Data JPA (um catálogo, clientes e pedidos, uma API REST, Bean Validation, auditoria, a camada
de serviços de uma aplicação real) **sem mudanças** sobre o provedor do gateway e sobre o Hibernate com JDBC, contra o
mesmo PostgreSQL, com as mesmas verificações (gateway 9.6, Hibernate 6.6.53, 2000 produtos, 500 clientes):

| | gateway (`auto`) | gateway (`script`) | gateway (`interactive`) | Hibernate 6.6 |
| --- | --- | --- | --- | --- |
| verificações | 45 ok, 1 lacuna | 36 ok, 8 falhas, 2 lacunas | 45 ok, 1 lacuna | 46 ok |
| seed: 2000 produtos com tags | 5,1 s | 0,39 s | 5,4 s | 0,91 s |
| 8 threads × 25 pedidos sobre 5 produtos | 404 pedidos/s | — | 474 pedidos/s | 575 pedidos/s |
| GET de uma página de uma busca | 7,9 ms | 7,2 ms | 18,3 ms | 7,5 ms |
| GET de um pedido com suas linhas | 4,7 ms | 5,5 ms | 6,0 ms | 3,5 ms |
| POST de um pedido | 10,5 ms | 10,3 ms | 10,7 ms | 6,0 ms |

A lacuna que fica é uma consulta nativa SQL (o gateway não executa SQL de um cliente); as falhas do `script` são os
ids lidos dentro da transação. As leituras levam mais ou menos o tempo do Hibernate sobre JDBC até 1,4 vez (o HTTP do
gateway, a tradução de cada consulta), as escritas 1,7 vez; a concorrência de versões funciona igual (nenhum estoque
perdido nem vendido a mais).

## Labs {#labs}

[21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa): Spring
Boot 3 e Spring Data JPA sobre o gateway, passo a passo ([Labs](Labs.md)); e o
[lab de Spring](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) do repositório, acima.
