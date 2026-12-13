# Cliente Java {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(pacote `io.github.lambdaorm.gateway`) é o mesmo cliente em Java: as mesmas strings de conexão, os mesmos cinco
transportes, as mesmas operações e os mesmos códigos de erro, e passa na mesma suíte de conformidade. Precisa de Java
17 ou posterior; o HTTP e o WebSocket são os de `java.net.http`, e sua única dependência é
[Jackson](https://github.com/FasterXML/jackson-databind) para o JSON.

## Antes de começar {#before-you-start}

Estes passos usam o gateway de [Primeiros passos](../data-gateway/GettingStarted.md)
(Northwind, seus passos 1 a 3: `docker compose up -d` e os dados importados):

| Transporte | String de conexão | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | a escolha padrão |
| WebSocket | `ws://localhost:8083/` | uma conexão para todas as operações; assinaturas e notificações |
| MCP | `mcp+http://localhost:8081/` | quando só a porta do MCP está aberta |

O caminho depois da porta é a **rota do esquema**: `/` ali, porque esse exemplo serve um só esquema na raiz; num gateway
com vários, `http://gateway:8080/iot/v1`. As credenciais são suas chaves `reader-demo-key` (lê) e `backend-demo-key`
(também grava).

## 1. Criar o projeto {#java-in-a-project}

Um projeto Maven, `pom.xml`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <groupId>example</groupId>
  <artifactId>shop</artifactId>
  <version>1.0.0</version>

  <properties>
    <maven.compiler.release>17</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    <exec.mainClass>shop.Main</exec.mainClass>
  </properties>
</project>
```

## 2. Adicionar o cliente

No `pom.xml`, antes de `</project>`:

```xml
  <dependencies>
    <dependency>
      <groupId>io.github.lambda-orm</groupId>
      <artifactId>data-gateway-client</artifactId>
      <version>0.2.0</version>
    </dependency>
  </dependencies>
```

(com Gradle, `implementation("io.github.lambda-orm:data-gateway-client:0.2.0")`).

## 3. Dizer onde está o gateway

As mesmas variáveis que em Node e Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

## 4. Conectar, consultar, tratar os erros

`src/main/java/shop/Main.java`:

```java
package shop;

import com.fasterxml.jackson.core.type.TypeReference;
import io.github.lambdaorm.gateway.ErrorCode;
import io.github.lambdaorm.gateway.GatewayClient;
import io.github.lambdaorm.gateway.GatewayException;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public class Main {
	record Product(String name, double price) {
	}

	public static void main(String[] args) {
		// null usa DATA_GATEWAY_URL; a chave, DATA_GATEWAY_API_KEY (ou GatewayOptions.builder().apiKey(…))
		try (GatewayClient gw = GatewayClient.connect(null)) {
			List<Product> products = gw.execute(
				"Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
				Map.of("minPrice", 50), null, new TypeReference<List<Product>>() {});
			for (Product p : products) {
				System.out.printf(Locale.ROOT, "%s %.2f%n", p.name(), p.price());
			}

			try {
				gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
				System.out.println("added");
			} catch (GatewayException e) {
				if (e.is(ErrorCode.UNIQUE)) {
					System.out.println("it already exists");
				} else {
					System.out.println(e.code() + ": " + e.getMessage());
				}
			}
		}
	}
}
```

## 5. Executar

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

e com a chave que grava, o banco recusa a categoria repetida, com o mesmo código em todos os bancos:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key mvn -q exec:java
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

Um resultado é um `JsonNode` do Jackson, ou um tipo seu: uma `Class` (`Product.class`) ou um `TypeReference` para um
genérico (`new TypeReference<List<Product>>() {}`); records funcionam. `data` é um `Map`, um record, um POJO ou um
`JsonNode`. As operações esperam até o gateway responder ou o timeout da conexão terminar; os erros são
`GatewayException`, não verificadas.

## 6. Outro transporte

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ mvn -q exec:java          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ mvn -q exec:java    # MCP
```

## 7. Num servidor

Um `GatewayClient` atende toda a aplicação (pode ser usado por várias threads ao mesmo tempo). Com o `HttpServer` do
JDK, `src/main/java/shop/Server.java` (`mvn -q exec:java -Dexec.mainClass=shop.Server`):

```java
package shop;

import com.sun.net.httpserver.HttpServer;
import io.github.lambdaorm.gateway.ErrorCode;
import io.github.lambdaorm.gateway.GatewayClient;
import io.github.lambdaorm.gateway.GatewayException;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;

public class Server {
	public static void main(String[] args) throws IOException {
		GatewayClient gw = GatewayClient.connect(null);
		HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 3000), 0);
		server.setExecutor(Executors.newCachedThreadPool());
		server.createContext("/products", exchange -> {
			int status = 200;
			String body;
			try {
				body = gw.execute("Products.map(p => ({ name: p.name, price: p.price })).page(1, 20)").toString();
			} catch (GatewayException e) {
				status = e.is(ErrorCode.FORBIDDEN) ? 403 : 502;
				body = e.getMessage();
			}
			byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
			exchange.getResponseHeaders().add("Content-Type", "application/json");
			exchange.sendResponseHeaders(status, bytes.length);
			exchange.getResponseBody().write(bytes);
			exchange.close();
		});
		server.start();
	}
}
```

No Spring, o mesmo `GatewayClient` como um `@Bean` (com `destroyMethod = "close"`).

## O que mais faz {#java-more}

As opções de uma consulta, `QueryOptions`, têm desde a 0.2.0 `includeNull(…)` e `includeEmpty(…)`: desde o gateway
6.0.0 uma leitura omite as propriedades cujo valor é `null`, `""` ou `[]`, e elas as mantêm
(`new QueryOptions().includeNull(true)`; [as opções](index.md#options)).

As opções de `connect`, como um builder: `GatewayOptions.builder().apiKey(…)`, `.apiKeyHeader(…)`, `.token(…)`,
`.tokenSupplier(() -> …)` (o token de um provedor de identidade, pedido a cada requisição), `.header(…)`,
`.timeout(…)` (30 s por padrão), `.stage(…)`, `.truncatedRows()` (MCP: as linhas cortadas em `mcp.maxRows` em vez do
erro `TRUNCATED`) e `.httpClient(…)`. O resto da API é o do Node com os nomes de Java: `executeScript`,
`executeQueued`, `plan`, `metadata`, `queries`, `query`, `approval`, `whoami`, `gw.schema().search(…)`,
`gw.stage().export(…)`, `gw.general().health()`, … Um erro é uma `GatewayException` com seu `code()`, `name()`,
`status()`, `dbCode()` e `suggestions()`. Com uma conexão `ws://`, `subscribe` fica sabendo das
[mudanças dos dados](../data-gateway/Changes.md) e `on` recebe as [notificações](../data-gateway/WebSocket.md#notifications):

```java
try (Subscription subscription = gw.subscribe(SubscribeTarget.entity("Orders"),
		e -> System.out.println(e.type() + " " + e.params().get("action")))) { // na thread que lê o socket: não bloqueá-la
	// …
}
```

### O gateway, seus tipos e seus arquivos {#gateway-files}

Desde a 0.4.0, o que o gateway 8 serve além das consultas: `gw.general().ping()`, `gw.general().schemas()` (numa conexão à raiz do gateway, `http://localhost:8080`), `gw.schema().typings()` e `gw.files()` (`list()`, `upload(entity, property, new FileUploadRequest(name, type, size))`, `url(entity, property, key)`). Os tipos, os esquemas e os arquivos estão em REST e
WebSocket; em MCP falham com o código `unsupported` ([as operações](index.md#gateway-files)).

```java
var pong = gw.general().ping();            // pong.message() == "pong"
var typings = gw.schema().typings();       // as declarações TypeScript do domínio
var files = gw.files().list();             // as propriedades que guardam arquivos
```

### Ler em streaming {#stream}

Desde a 0.5.0, `gw.stream(query, data, options)` dá um `RowStream`: as linhas de uma consulta um lote de cada vez,
à medida que o gateway as lê (`nextBatch()`, um `ArrayNode`, ou `nextBatch(type)` decodificadas numa classe; `null`
no fim), nunca o resultado inteiro em memória, `QueryOptions.batchSize(n)` linhas cada um (de 1 a 10 000). `close()`
antes do fim (try-with-resources) interrompe a leitura no gateway.

```java
try (RowStream stream = gw.stream("Products.map(p => ({ name: p.name, price: p.price }))", null,
		new QueryOptions().batchSize(500))) {
	for (List<Product> products = stream.nextBatch(Product.class); products != null; products = stream.nextBatch(Product.class)) {
		for (Product p : products) {
			System.out.printf(Locale.ROOT, "%s %.2f%n", p.name(), p.price());
		}
	}
}
```

Precisa de um gateway 8.2 ou posterior, em REST (`POST /execute` com `Accept: application/x-ndjson`) e WebSocket
(`query.stream`); em MCP falha com o código `unsupported`. Só leituras: uma escrita, ou uma consulta entre várias
fontes, falha com o código `invalid` (`StreamNotSupportedError`). Um erro depois das primeiras linhas chega no laço,
com o mesmo código que o de uma consulta; um stream cortado antes do fim é o código `transport`
([todos os clientes](index.md#stream)).

Desde a 0.5.0, o REST pede as respostas comprimidas (`Accept-Encoding: gzip`; o JDK não tem brotli) e as descomprime: um resultado grande de um gateway com
`server.compression` (8.2) viaja várias vezes menor.
