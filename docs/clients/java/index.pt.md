# Cliente Java {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(0.8.0, pacote `io.github.lambdaorm.gateway`) é o cliente Java do Data Gateway: a mesma API dos outros clientes, sobre
todos os transportes, para Java 17 ou posterior e para Kotlin. HTTP e WebSocket são os do `java.net.http`; sua única
dependência é o [Jackson](https://github.com/FasterXML/jackson-databind). Sobre ele, os [provedores de JPA](#jpa)
deixam uma aplicação de Jakarta Persistence ou Spring Data JPA usar o gateway no lugar do Hibernate e do JDBC.

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-client</artifactId>
  <version>0.8.0</version>
</dependency>
```

Com Gradle: `implementation("io.github.lambda-orm:data-gateway-client:0.8.0")`.

## Passo a passo {#step-by-step}

Estes passos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
e os dados importados). Suas chaves são `reader-demo-key` (lê) e `backend-demo-key` (também escreve).

**1. O projeto.** Um `pom.xml` com a dependência acima, `<maven.compiler.release>17</maven.compiler.release>` e
`<exec.mainClass>shop.Main</exec.mainClass>` nas suas propriedades.

**2. Onde está o gateway**, no ambiente:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, tratar os erros.** `src/main/java/shop/Main.java`:

```java
package shop;

import com.fasterxml.jackson.core.type.TypeReference;
import io.github.lambdaorm.gateway.ErrorCode;
import io.github.lambdaorm.gateway.GatewayClient;
import io.github.lambdaorm.gateway.GatewayException;
import java.util.List;
import java.util.Map;

public class Main {
	record Product(String name, double price) {}

	public static void main(String[] args) {
		// null takes DATA_GATEWAY_URL; the key, DATA_GATEWAY_API_KEY
		try (GatewayClient gw = GatewayClient.connect(null)) {
			List<Product> products = gw.execute(
				"Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
				Map.of("minPrice", 50), null, new TypeReference<List<Product>>() {});
			products.forEach(p -> System.out.println(p.name() + " " + p.price()));
			try {
				gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
			} catch (GatewayException e) {
				System.out.println(e.is(ErrorCode.UNIQUE) ? "it already exists" : e.code() + ": " + e.getMessage());
			}
		}
	}
}
```

**4. Executar.**

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.0
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Com `DATA_GATEWAY_API_KEY=backend-demo-key` a escrita chega ao banco de dados, que recusa a categoria repetida: `it
already exists`, o código `UNIQUE` em qualquer banco de dados. Com `DATA_GATEWAY_URL=ws://localhost:8083/` ou
`mcp+http://localhost:8081/` o mesmo código vai por WebSocket ou MCP.

## Conectar {#connect}

`GatewayClient.connect(url, options)` dá um cliente que pode ser usado por várias threads; feche-o (`try (…)`). As
operações bloqueiam até o gateway responder: com threads virtuais, quantas você precisar.

| `GatewayOptions.builder()` | Ambiente | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | a string de conexão quando `connect` recebe `null` |
| `.apiKey(key)` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `.token(token)`, `.tokenSupplier(() -> …)` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer`; o supplier é consultado a cada requisição |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | um usuário do gateway e sua senha, como `Authorization: Basic` |
| `.header(name, value)`, `.timeout(duration)`, `.stage(stage)` | | outro cabeçalho, o tempo de cada operação (30 s), o stage de cada consulta |
| `.traceparent(supplier)` | | o contexto W3C do trace de cada requisição |
| `.truncatedRows()` | | MCP: uma lista cortada em `mcp.maxRows` dá suas linhas em vez do erro `TRUNCATED` |

## Consultas {#queries}

`data` é um `Map`, um record, um POJO ou um `JsonNode`; um resultado é um `JsonNode`, ou um tipo seu com uma `Class` ou
um `TypeReference`.

| | |
| --- | --- |
| `execute(query, data, options)`, `execute(…, Product.class)`, `execute(…, typeReference)` | executa uma consulta: suas linhas, ou o que uma escrita responde |
| `executeScript(script, data, options)` | um script de λORM em uma transação (`scripts.enabled`) |
| `queries()`, `query(name, data, options)` | as consultas nomeadas, e uma pelo seu nome |
| `callProcedure(name, parameters, options)` | um procedimento ou função de um banco de dados que o schema declara: `{ out, rows, value }` |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | o que uma consulta executaria, leria, retornaria, precisaria e verificaria |
| `schema().entities()`, `.entity(name)`, `.search(text)`, `.describe(List.of(…))`, … | o schema como o gateway o carregou |
| `stage().exists(s)`, `.export(s)`, `.importData(s, data)` | os dados de um stage |
| `general().version()`, `.health()`, `.ping()`, `.schemas()`, `schema().typings()`, `whoami()` | [o gateway](../index.md#gateway-files) |

## Repositórios {#repositories}

O [`dgw build -l java`](../cli/index.md#build) escreve o modelo de um schema (uma classe por entidade) e um repositório por
entidade, sobre o `Repository<T>` do cliente: `insert`, `bulkInsert`, `update`, `merge`, `upsert`, `delete`,
`bulkDelete`, `bulkMerge`, `list`, e `query()`, uma consulta pelas suas cláusulas (`filter`, `include`, `having`,
`map`, `sort`, `page`) que roda com `execute`, `list`, `first`, `deleteAll`, `updateAll`.

```sh
dgw build -l java --out src/main/java/countries/domain    # Country.java, CountryRepository.java, State.java…
```

```java
CountryRepository countries = new CountryRepository(client);
countries.insert(country, "p => p.states");
Country arg = countries.query().filter("p => p.iso3 == iso3").include("p => p.states").first(Map.of("iso3", "ARG"));
arg.setName("Argentine Republic");
countries.update(arg);
```

## Consultas tipadas {#typed}

`repository.query(QCountry::new)` monta uma consulta com o metamodelo da entidade, que o `dgw build -l java` escreve
junto da sua classe (`QCountry.java`): verificada pelo compilador, só com as expressões de λORM (comparações, `and`,
`or`, `not`, `in`, `between`, `isNull`, `like`, `startsWith`, as funções de textos, números e datas, agregados). Cada
valor vai para os dados da consulta como variável (`_v1`, `_v2`…), nunca para o seu texto.

```java
record Row(String country, String code) {}

var query = countries.query(QCountry::new)
	.filter(p -> p.name.startsWith("A"))
	.map(p -> Projection.of("country", p.name).and("code", p.iso3))
	.sort(p -> p.name);
System.out.println(query.text());     // Countries.filter(p => startsWith(p.name, _v1)).map(…)
List<Row> rows = query.list(Row.class);

var argentina = countries.query(QCountry::new)
	.filter(p -> p.iso3.eq("ARG"))
	.include(c -> c.states().filter(s -> s.name.startsWith("B")).sort(s -> s.name))
	.first();
```

## Transações {#transactions}

`executeScript` executa um script de λORM em uma transação. Uma transação interativa (gateway ≥ 9.6,
`transactions.enabled` e a ação `transaction`) é `begin(options)`: uma `Transaction` cujas consultas veem o que ela
escreveu, por REST, WebSocket e MCP. `close()` desfaz uma que não foi confirmada.

```java
try (Transaction tx = client.begin(null)) {
	JsonNode category = tx.execute("Categories.insert()", Map.of("name", "Drinks"));
	tx.execute("Products.insert()", Map.of("name", "Mate", "categoryId", category.get("id").asLong(), "price", 10));
	tx.commit();
}
```

## Streams {#stream}

`stream(query, data, options)` dá um `RowStream` (REST e WebSocket): `nextBatch(type)` dá suas linhas um lote por vez
conforme o gateway as lê, `QueryOptions.batchSize(n)` linhas cada, até `null`; fechá-lo antes do fim para a leitura no
gateway ([streaming](../index.md#stream)).

```java
try (RowStream s = gw.stream("Orders.include(p => p.details)", null, new QueryOptions().batchSize(500))) {
	for (List<Order> batch; (batch = s.nextBatch(Order.class)) != null; ) process(batch);
}
```

## Cliente de administração {#admin}

`AdminClient` é o cliente da porta `management`: sessões, workspaces, o `lambdaORM.yaml`, os comandos de λORM como
jobs, `build`, `structure`. Por REST por padrão, ou pelo MCP de management com `AdminTransport.MCP`
([o cliente de administração](../index.md#admin)); `tools()` e `callTool(name, arguments)` nos dois. As ferramentas que
escrevem precisam de `mcp.adminWrites: true` no gateway: sem ele, `FORBIDDEN`.

```java
AdminClient admin = new AdminClient("http://localhost:9292", AdminTransport.MCP);
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));     // the session: always REST
JsonNode workspaces = admin.workspaces();                           // admin_workspaces
AdminClient.Job job = admin.command("lab", "push", Map.of("stage", "default"));
```

## Erros {#errors}

Toda operação que falha lança uma `GatewayException` (não verificada), com um `code()` que é o mesmo em todos os
transportes ([os códigos](../index.md#errors)); `name()`, `status()`, `dbCode()`, `category()`, `entity()`, `action()` e
`suggestions()` dizem mais.

```java
try {
	gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
} catch (GatewayException e) {
	if (e.is(ErrorCode.UNIQUE)) { /* already exists */ }
}
```

## Kotlin {#kotlin}

Kotlin usa o mesmo cliente. O [`dgw build -l kotlin`](../cli/index.md#build) escreve o modelo como data classes (`Model.kt`),
seus repositórios e metamodelos:

```kotlin
GatewayClient.connect("http://localhost:9291/lab", options).use { client ->
    val countries = CountryRepository(client)
    countries.insert(country, "p => p.states")
    val argentina = countries.query(::QCountry)
        .filter { it.iso3.eq("ARG") }
        .include { c -> c.states().filter { it.name.startsWith("B") }.sort { it.name } }
        .first()
}
```

## JPA {#jpa}

Os provedores de JPA (0.2.1, em [`packages/client-java/jpa`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java/jpa))
são provedores de Jakarta Persistence sobre o cliente Java: o `EntityManager` de uma aplicação executa consultas e
scripts de λORM pelo gateway, sem Hibernate, JDBC nem um `DataSource`. O gateway não sabe nada de JPA: o schema, suas
sources, views e permissões são os do seu `lambdaORM.yaml`.

| Artefato | Jakarta Persistence | Para |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 3.1 | Jakarta EE 10, Spring Boot 3, as aplicações de Hibernate 6 |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 3.2 | Jakarta EE 11, Spring Boot 4, as aplicações de Hibernate 7 |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 3.1 | Spring Boot 3 e Spring Data JPA |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 3.2 | Spring Boot 4 e Spring Data JPA |

Rodam em Java 17, 21 e 25, e precisam de um gateway com `scripts: { enabled: true }`.

**A unidade de persistência**, `META-INF/persistence.xml`:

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

Suas outras propriedades: `lambdaorm.gateway.token`, `view`, `stage`, `validation` (`strict` ou `lenient`) e
`transactions`: `auto` (o padrão: um script até que um `flush()`, uma consulta com mudanças pendentes ou o `persist` de
um id `IDENTITY` precisem de uma transação interativa), `script` (as escritas em um script no commit) ou `interactive`
(`auto` e `interactive` precisam de um gateway ≥ 9.6 com `transactions.enabled`).

**As entidades** têm os nomes do domínio de λORM (`@Entity(name = "Countries")`); `@Table` e `@Column` não são
necessários, o λORM mapeia o domínio para suas sources. O [`dgw build -l java --jpa`](../cli/index.md#build) (ou
`-l kotlin --jpa`) as escreve a partir do schema. A factory as verifica contra o domínio ao iniciar.

```java
EntityManagerFactory emf = Persistence.createEntityManagerFactory("lab");
EntityManager em = emf.createEntityManager();
em.getTransaction().begin();
em.persist(argentina);              // with its states, by the cascade
em.getTransaction().commit();       // one script of λORM: all of it is written, or none
List<Country> countries = em.createQuery("SELECT c FROM Countries c WHERE c.region = :region", Country.class)
	.setParameter("region", "Americas").getResultList();
```

`find`, `persist`, `merge`, `remove`, `refresh`, cascatas, JPQL e Criteria (traduzidos para consultas de λORM), entity
graphs, coleções `LAZY` lidas em lotes, e consultas nativas, que são consultas de λORM (o gateway não executa SQL de um
cliente). O que ainda não existe (subconsultas, `CASE`, locks) falha com um erro que o diz.

**Spring Boot.** O starter de cada versão traz o provedor e o Spring Data JPA, no lugar do
`spring-boot-starter-data-jpa`:

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-jpa-spring-boot-4-starter</artifactId>
  <version>0.2.1</version>
</dependency>
```

```yaml
spring:
  lambdaorm:
    gateway:
      url: http://localhost:9291/shop   # the gateway, with its schema
      api-key: ${SHOP_API_KEY}          # or token
```

Com `@EnableJpaRepositories` na aplicação, o Spring Data JPA funciona como sobre o Hibernate: `JpaRepository`,
consultas derivadas, `@Query` de JPQL (ou `nativeQuery = true` de λORM), `Pageable` e `Sort`, specifications,
projeções, `@EntityGraph`, auditoria. Um `@Transactional` é uma transação no gateway.

## Labs {#labs}

Os [labs de Java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic) | `dgw build`, inserir e consultar no modelo |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries) | include, sort, page, map, agregados, variáveis |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) | os repositórios que o `dgw build` escreve |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query) | as consultas de um repositório pelas suas cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction) | várias escritas em um script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) | o metamodelo `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) | os bancos de dados frente ao schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) | o schema a partir dos bancos de dados |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) | o schema a partir de um arquivo de dados |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) | o schema, as tabelas e os dados a partir de um arquivo de dados |
| [JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa) | Jakarta Persistence 3.2 com o provedor do gateway |
| [Spring Data JPA](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa) | Spring Boot e Spring Data JPA sobre o gateway |

Os [labs de Kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin), com o cliente Java:
[Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/01-basic),
[Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/02-queries),
[Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/03-repository),
[Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/04-repository-query),
[Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/05-transaction),
[Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/06-typed-query),
[Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch),
[Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/11-pull),
[Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/12-introspect),
[Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/13-incorporate).
