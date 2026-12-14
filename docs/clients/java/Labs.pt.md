# Labs {#labs}

O repositório [data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) tem uma série de labs para cada
cliente. Cada um é uma pasta com um README que o constrói passo a passo, a partir de uma pasta vazia: os arquivos a
criar, os comandos a executar e o que eles imprimem. Os
[labs de Java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java) usam Maven; os
[labs de Kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) são os mesmos labs em Kotlin,
com Gradle.

## O que todo lab tem {#setup}

- **Pré-requisitos**: Docker, Java 17 ou posterior e Maven 3.9 (Gradle 8 para Kotlin); para os labs que preparam o
  schema com ele, o [`dgw`](../cli/index.md) (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`).
- **O gateway e o banco de dados no Docker Compose**: a imagem `flaviorita/data-gateway:latest`, sua configuração em
  `/config/data-gateway.config.yaml`, o `lambdaORM.yaml` do lab montado como o workspace do schema `lab`. Os bancos de
  dados não publicam nenhuma porta: só o gateway chega a eles.
- **Um `.env`** com as variáveis do banco de dados, a conexão da fonte (`CNN_POSTGRES`, `CNN_MARIADB`) e
  `LAB_API_KEY`, a API key do usuário `lab`.

```yaml
# data-gateway.config.yaml of the labs
orm:
  schemas:
    - path: lab
      workspace: /workspace/lab
authorization:
  users:
    # lab.default.owner: the whole schema lab, every stage and every action (push, drop, export, import…)
    lab: { roles: [lab.default.owner], keys: [{ name: lab, value: $LAB_API_KEY }] }
authentication:
  adapter: local
  type: apikey
transports:
  http: { port: 9291 }
  management: { port: 9292 }
```

Os labs do cliente seguem assim:

```sh
docker compose up -d
set -a; . ./.env; set +a
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login
dgw build -l java --out src/main/java/countries/domain     # the model (and the repositories, the metamodels)
dgw push                                                  # the tables of the schema
mvn -q compile exec:java                                  # the application (Kotlin: gradle run -q --console=plain)
dgw drop --confirm default && dgw logout && docker compose down
```

A aplicação se conecta à porta de dados (`http://localhost:9291/lab`) com a API key; o `dgw` (ou o `AdminClient` da
aplicação, nos labs 10 a 13) usa a porta `management` (`http://localhost:9292`). Os dados dos labs estão em
[`source/`](https://github.com/lambda-orm/data-gateway-labs/tree/main/source) do repositório: `countries/data.json`
(países com seus estados), `countries/countries.json`, `northwind/northwind-mysql.sql`.

## Java {#java}

Precisam do Data Gateway 9.3.0 ou posterior e do cliente 0.6.0 ou posterior; as consultas tipadas, 9.6.0 e 0.7.0;
JPA e Spring Data JPA, 9.6.0 e os provedores 0.2.0.

### 01 Basic {#java-01-basic}

[labs/java/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/01-basic): o modelo de um
schema com `dgw build`; os países de um arquivo inseridos com seus estados e consultados com o cliente; as linhas lidas
no modelo. PostgreSQL, as entidades `Countries` e `States`.

```java
List<Country> data = JSON.readValue(new File("data.json"), new TypeReference<List<Country>>() {});
client.execute("Countries.bulkInsert().include(p => p.states)", data, null);
List<Country> result = client.execute(
	"Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))",
	null, null, new TypeReference<List<Country>>() {});
```

### 02 Queries {#java-02-queries}

[labs/java/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/02-queries): consultas do
λORM como texto (`include`, `sort`, `page`, `map`, agregados, variáveis), suas linhas lidas no modelo ou num record do
programa (a forma de um `map`).

```java
record ByRegion(String region, int count) {}
List<ByRegion> regions = client.execute("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))",
	null, null, new TypeReference<List<ByRegion>>() {});
client.execute("Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
	Map.of("region", "Oceania"), null);
```

### 03 Repository {#java-03-repository}

[labs/java/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository): os
repositórios que o `dgw build` escreve: inserir com relações, `first`, `update`, `delete`
([Repositórios](Repositories.md#repository)).

```java
CountryRepository countries = new CountryRepository(client);
countries.insert(country, "p => p.states");
Country arg = countries.query().filter("p => p.iso3 == 'ARG'").first(null);
arg.setName(arg.getName() + "1");
countries.update(arg);
```

### 04 Repository query {#java-04-repository-query}

[labs/java/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/04-repository-query):
as consultas de um repositório por suas cláusulas (`filter`, `include`, `map`, `sort`); inserir, ler a primeira linha
e apagar com uma consulta do repositório ([Consultas por suas cláusulas](Repositories.md#query)).

```java
countries.query().include("p => p.states").bulkInsert(data);
Country first = countries.query()
	.filter("p => p.name.startsWith(letter)")
	.include("p => p.states.filter(s => s.name.startsWith('B'))")
	.sort("p => p.name")
	.first(Map.of("letter", "B"));
```

### 05 Transaction {#java-05-transaction}

[labs/java/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction): várias
escritas numa transação, um script do λORM que o gateway executa; um script que falha não deixa nada escrito. Seu
gateway tem `scripts: { enabled: true }` ([Transações](Transactions.md#scripts)).

```java
Country[] committed = client.executeScript(INSERT_AND_RENAME, Map.of("country", country), null, Country[].class);
try {
	client.executeScript(INSERT_AND_FAIL, Map.of("country", new Country().setName("Brazil").setIso3("BRA")), null);
} catch (GatewayException e) {
	System.out.println("rolled back: " + e.status() + " " + e.getMessage());
}
```

### 06 Typed query {#java-06-typed-query}

[labs/java/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query): as
consultas de um repositório com o metamodelo da sua entidade (`QCountry`), verificadas pelo compilador; seus valores
como variáveis, nunca no seu texto; includes com suas próprias cláusulas, agregados com `having`, exclusões
([Consultas tipadas](Repositories.md#typed)).

```java
var many = states.query(QState::new)
	.having(s -> Fn.count().gt(30))
	.map(s -> Projection.of("country", s.country().name).and("states", Fn.count()))
	.sort(s -> s.country().name);
System.out.println(many.text());
for (Total total : many.list(Total.class)) System.out.println(total.country() + " " + total.states());
```

### 10 Fetch and read {#java-10-fetch}

[labs/java/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch): a administração do
gateway a partir da aplicação, com o `AdminClient` (uma sessão com a API key, `command`); o que um banco de dados tem
como o λORM o lê (`structure`: tabelas, colunas, tipos, chaves, relações); as diferenças entre o banco de dados e o
schema (`fetch`, como job). MariaDB com as tabelas do Northwind, criadas pelo seu próprio script; sem `dgw`
([Administração](Admin.md)).

```java
AdminClient admin = new AdminClient("http://localhost:9292");
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));
JsonNode structure = admin.structure("lab", null, null);
AdminClient.Job fetch = admin.command("lab", "fetch", null);
```

### 11 Pull {#java-11-pull}

[labs/java/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull): o comando `pull` a
partir da aplicação: sua prévia (o diff do `lambdaORM.yaml`) e seu job; o gateway escreve o `lambdaORM.yaml` mantendo
seus comentários, e depois o `fetch` não encontra diferenças. MariaDB com Northwind.

```java
JsonNode preview = admin.preview("lab", "pull", null);
AdminClient.Job pulled = admin.command("lab", "pull", null);
```

### 12 Introspect {#java-12-introspect}

[labs/java/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect): o comando
`introspect` a partir da aplicação: as entidades de alguns dados (`countries.json`) no schema, e suas tabelas. MariaDB.

```java
Map<String, Object> request = Map.of("data", JSON.readTree(new File("countries.json")), "name", "Countries");
JsonNode preview = admin.preview("lab", "introspect", request);
AdminClient.Job job = admin.command("lab", "introspect", request);
```

### 13 Incorporate {#java-13-incorporate}

[labs/java/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate): o
comando `incorporate` a partir da aplicação: as entidades dos dados no schema, suas tabelas e os dados; depois os dados
consultados com o cliente. MariaDB.

```java
AdminClient.Job job = admin.command("lab", "incorporate", request);
JsonNode argentina = client.execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
	Map.of("name", "Argentina"), null);
```

### 20 JPA {#java-20-jpa}

[labs/java/20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa): o gateway a partir de
Jakarta Persistence 3.2, com o provedor do Data Gateway (`data-gateway-jpa-3.2`); as classes de entidades com as
anotações de JPA escritas pelo `dgw build -l java --jpa`; um `EntityManager` que persiste, busca, consulta com JPQL,
atualiza e remove. Seu gateway tem `scripts` e `transactions` habilitados ([JPA](Jpa.md)).

```sh
dgw build -l java --jpa --out src/main/java/countries/domain     # Country.java, State.java
```

```java
try (EntityManagerFactory emf = Persistence.createEntityManagerFactory("lab")) {
	emf.runInTransaction(em -> {
		em.persist(argentina);                                   // with its states, by the cascade
		states.forEach(s -> System.out.println("persisted " + s.getName() + " with id " + s.getId()));
	});
	emf.runInTransaction(em -> {
		List<Country> countries = em.createQuery(
				"select c from Countries c where c.name like :pattern order by c.name", Country.class)
			.setParameter("pattern", "%a%").getResultList();
		em.find(Country.class, "ARG").setName("Argentina!");     // written at the commit
	});
}
```

### 21 Spring Data JPA {#java-21-spring-data-jpa}

[labs/java/21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa):
uma aplicação Spring Boot 3 com Spring Data JPA sobre o gateway: o starter `data-gateway-jpa-spring-boot-3-starter` no
lugar do `spring-boot-starter-data-jpa`, sem Hibernate, sem JDBC, sem `DataSource`; os repositórios como sempre
(`JpaRepository`, consultas derivadas, páginas e ordenações, `@Query` de JPQL com projeções); `@Transactional` como uma
transação no gateway ([Spring Boot](Spring.md)).

```yaml
spring:
  lambdaorm:
    gateway:
      url: http://localhost:9291/lab
      api-key: ${LAB_API_KEY}
```

```java
countries.create("ARG", "Argentina", "Buenos Aires", "Cordoba", "Mendoza");
repository.findByNameStartingWithOrderByName("B").forEach(c -> System.out.println("starts with B: " + c.getName()));
repository.findAll(PageRequest.of(0, 2, Sort.by("name").descending()));
repository.withMoreStatesThan(1).forEach(t -> System.out.println(t.getCountry() + " has " + t.getStates() + " states"));
```

## Kotlin {#kotlin}

Os mesmos labs, em Kotlin com Gradle (`build.gradle.kts` com `kotlin("jvm")` e o cliente Java), executados com
`gradle run -q --console=plain`. `dgw build -l kotlin` escreve `Model.kt` (data classes), os repositórios e
`Metamodel.kt` ([Kotlin](Kotlin.md)).

| Lab | O que mostra |
| --- | --- |
| [01 Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/01-basic) | `dgw build -l kotlin`, os países de um arquivo inseridos com seus estados e consultados no modelo |
| [02 Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/02-queries) | include, sort, page, map, agregados, variáveis; linhas no modelo ou numa classe do programa |
| [03 Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/03-repository) | os repositórios do `dgw build`: inserir com relações, first, update, delete |
| [04 Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/04-repository-query) | as consultas de um repositório por suas cláusulas |
| [05 Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/05-transaction) | várias escritas num script; um script que falha não deixa nada escrito |
| [06 Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/06-typed-query) | `countries.query(::QCountry)` com lambdas de Kotlin |
| [10 Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch) | o `AdminClient`, `structure` e `fetch` |
| [11 Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/11-pull) | a prévia e o job do `pull` |
| [12 Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/12-introspect) | `introspect` de alguns dados |
| [13 Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/13-incorporate) | `incorporate` de alguns dados, depois consultados |

```kotlin
val argentina = countries.query(::QCountry)
    .filter { it.iso3.eq("ARG") }
    .include { country -> country.states().filter { it.name.startsWith("B") }.sort { it.name } }
    .first() ?: error("no Argentina")
```

## O lab de Spring do repositório {#spring-lab}

O [lab de Spring](https://github.com/lambda-orm/data-gateway/tree/main/lab/spring-jpa) (`lab/spring-jpa` do repositório
do Data Gateway) é uma loja de Spring Boot 3.5 com Spring Data JPA, executada sem mudanças sobre o provedor do gateway
e sobre o Hibernate, contra o mesmo PostgreSQL, com um relatório lado a lado (`lab/spring-jpa/run.sh`). Roda a partir
de um checkout desse repositório e precisa do provedor instalado a partir dele. Seus resultados estão em
[Spring Boot](Spring.md#measured).
