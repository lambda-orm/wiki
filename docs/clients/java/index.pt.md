# Cliente Java {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(0.11.0, pacote `io.github.lambdaorm.gateway`) é o cliente Java do Data Gateway: a mesma API dos outros clientes, sobre
qualquer transporte, para Java 17 ou posterior e para Kotlin. HTTP e WebSocket são os do `java.net.http`; sua única
dependência é o [Jackson](https://github.com/FasterXML/jackson-databind). Sobre ele, os [provedores JPA](Jpa.md)
permitem que uma aplicação de Jakarta Persistence ou de [Spring Data JPA](Spring.md) use o gateway no lugar do
Hibernate e do JDBC.

## Instalação {#install}

Com Maven:

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-client</artifactId>
  <version>0.11.0</version>
</dependency>
```

Com Gradle: `implementation("io.github.lambda-orm:data-gateway-client:0.11.0")`.

O jar tem um nome de módulo estável, `io.github.lambdaorm.gateway` (`Automatic-Module-Name`), para o module path.
`GatewayClient.VERSION` diz a versão do cliente.

## Os artefatos {#artifacts}

| Artefato | Versão | O quê |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-client` | 0.11.0 | O cliente: consultas, scripts, transações, streams, repositórios, consultas tipadas, o cliente de administração |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 0.4.0 | Um provedor de Jakarta Persistence 3.1 sobre o cliente ([JPA](Jpa.md)) |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 0.4.0 | Um provedor de Jakarta Persistence 3.2 sobre o cliente ([JPA](Jpa.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 0.4.0 | Spring Boot 3 e Spring Data JPA sobre o provedor 3.1 ([Spring Boot](Spring.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 0.4.0 | Spring Boot 4 e Spring Data JPA sobre o provedor 3.2 ([Spring Boot](Spring.md)) |

Todos estão no [Maven Central](https://central.sonatype.com/namespace/io.github.lambda-orm). O código-fonte está em
[`packages/client-java`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java) do repositório do
Data Gateway, com seu [CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-java/CHANGELOG.md).

## O gateway de que precisa {#compatibility}

O cliente fala com o Data Gateway, escrito em Rust (9.x, a imagem Docker `flaviorita/data-gateway`). Quase toda a API funciona
com qualquer 9.x; algumas partes precisam de um gateway mais novo:

| Parte | Gateway |
| --- | --- |
| `execute`, `stream`, `executeScript`, `query`, `plan`, `schema()`, `stage()`, o cliente de administração por REST | qualquer 9.x |
| `schema().entities(view)`, o `mapping` de um `Source` | ≥ 9.5 |
| Transações interativas (`begin`), `callProcedure` por MCP, `whoami`/`queries`/`typings` por WebSocket e MCP, o cliente de administração por MCP, a `category` de uma falha do banco de dados, o trace continuado | ≥ 9.6 |
| Consultas tipadas (os metamodelos de `dgw build -l java`) | ≥ 9.6 |
| `subscribe`, `on`, `files()`, `mcp+sse://`, `mcp+ws://`, as chaves do contexto (`QueryOptions.context`) | ≥ 9.8 |
| `executeQueued`, `approval` | ainda não disponível: o gateway responde `501` |

## Um primeiro programa {#first-program}

Estes passos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind:
`docker compose up -d` e os dados importados). Suas chaves são `reader-demo-key` (lê) e `backend-demo-key` (também
escreve).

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

Com `DATA_GATEWAY_API_KEY=backend-demo-key` a escrita chega ao banco de dados, que recusa a categoria repetida:
`it already exists`, o código `UNIQUE` em qualquer banco de dados. Com `DATA_GATEWAY_URL=ws://localhost:8083/` ou
`mcp+http://localhost:8081/` o mesmo código vai por WebSocket ou MCP.

## As peças da API {#api}

| Classe | O quê |
| --- | --- |
| `GatewayClient` | A conexão a um schema: `connect`, `execute`, `stream`, `executeScript`, `begin`, `query`, `callProcedure`, `plan`…, e `schema()`, `stage()`, `general()`, `files()` |
| `GatewayOptions` | As opções de uma conexão: a credencial, o timeout, o stage, cabeçalhos, o trace |
| `QueryOptions`, `ScriptOptions` | As opções de uma consulta ou de um script: stage, view, contexto… |
| `Transaction` | Uma transação interativa do gateway |
| `RowStream` | Uma leitura em streaming, um lote de cada vez |
| `Repository<T>`, `Query<T>`, `TypedQuery<T, M>`, `RepositoryOptions` | O repositório de uma entidade e suas consultas; `io.github.lambdaorm.gateway.query` tem as expressões das consultas tipadas |
| `AdminClient`, `AdminTransport` | O cliente da porta `management` |
| `GatewayException`, `ErrorCode` | O que toda falha lança, e seu código |
| `Models` | Os records com que a API responde: `Whoami`, `NamedQuery`, `Source`, `Health`, `SchemaState`… |

As operações bloqueiam até o gateway responder (ou o timeout acabar). Um `GatewayClient` pode ser usado a partir de
várias threads. Com threads virtuais (Java 21) você pode ter quantas chamadas simultâneas precisar: o cliente bloqueia
com `ReentrantLock`, então uma thread virtual esperando não prende sua thread portadora.

## Esta seção {#section}

| Página | O quê |
| --- | --- |
| [Conexão](Connection.md) | A string de conexão e os transportes, as credenciais, as opções, o trace, o fechamento |
| [Consultas](Queries.md) | `execute` e seus resultados, as opções de uma consulta, plano e metadados, consultas nomeadas, procedures, scripts, o schema e os stages |
| [Streams e arquivos](Streams.md) | Linhas em streaming, os arquivos de propriedades, notificações e assinaturas |
| [Repositórios e consultas tipadas](Repositories.md) | `dgw build -l java`, os repositórios, consultas por suas cláusulas, os metamodelos |
| [Transações](Transactions.md) | Scripts e transações interativas |
| [Administração](Admin.md) | `AdminClient`: sessões, workspaces, comandos como jobs, build, estrutura, MCP |
| [Erros](Errors.md) | `GatewayException`, os códigos, o que repetir |
| [JPA](Jpa.md) | Os provedores de Jakarta Persistence 3.1 e 3.2 |
| [Spring Boot](Spring.md) | Os starters para Spring Boot 3 e 4, Spring Data JPA |
| [Kotlin](Kotlin.md) | O cliente a partir de Kotlin, `dgw build -l kotlin` |
| [Comparação](Comparison.md) | Os tempos contra Hibernate, e como cada consulta é escrita |
| [Labs](Labs.md) | Todos os labs de Java e Kotlin, passo a passo |

## JPA e Spring {#jpa}

Aplicações escritas para Jakarta Persistence ou Spring Data JPA não precisam desta API: os
[provedores JPA](Jpa.md) executam seu `EntityManager` sobre o gateway, e os [starters do Spring Boot](Spring.md) o
configuram. O gateway não sabe nada de JPA: o schema, suas fontes, views e permissões são os do seu `lambdaORM.yaml`.

## Labs {#labs}

Os [labs de Java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java) e os
[labs de Kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) vão passo a passo de um
modelo gerado por `dgw build` até JPA e Spring Data JPA: [Labs](Labs.md).
