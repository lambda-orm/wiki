# Java client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(package `io.github.lambdaorm.gateway`) is the same client in Java: the same connection strings, the same five
transports, the same operations and the same error codes, and it passes the same conformance suite. It needs Java 17
or later; HTTP and WebSocket are those of `java.net.http`, and its only dependency is
[Jackson](https://github.com/FasterXML/jackson-databind) for the JSON.

## Before you start {#before-you-start}

These steps use the gateway of [Getting started](../data-gateway/GettingStarted.md)
(Northwind, its steps 1 to 3: `docker compose up -d` and the data imported):

| Transport | Connection string | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | the default choice |
| WebSocket | `ws://localhost:8083/` | one connection for every operation; subscriptions and notifications |
| MCP | `mcp+http://localhost:8081/` | when only the port of MCP is open |

The path after the port is the **route of the schema**: `/` there, because that example serves a single schema at the
root; in a gateway with several, `http://gateway:8080/iot/v1`. The credentials are its keys `reader-demo-key` (reads)
and `backend-demo-key` (writes too).

## 1. Create the project {#java-in-a-project}

A Maven project, `pom.xml`:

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

## 2. Add the client

In the `pom.xml`, before `</project>`:

```xml
  <dependencies>
    <dependency>
      <groupId>io.github.lambda-orm</groupId>
      <artifactId>data-gateway-client</artifactId>
      <version>0.2.0</version>
    </dependency>
  </dependencies>
```

(with Gradle, `implementation("io.github.lambda-orm:data-gateway-client:0.2.0")`).

## 3. Say where the gateway is

The same variables as in Node and Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

## 4. Connect, query, handle the errors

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
		// null takes DATA_GATEWAY_URL; the key, DATA_GATEWAY_API_KEY (or GatewayOptions.builder().apiKey(…))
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

## 5. Run it

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

and with the key that writes, the database refuses the repeated category, with the same code on every database:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key mvn -q exec:java
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

A result is a `JsonNode` of Jackson, or a type of yours: a `Class` (`Product.class`) or a `TypeReference` for a
generic one (`new TypeReference<List<Product>>() {}`); records work. `data` is a `Map`, a record, a POJO or a
`JsonNode`. The operations block until the gateway answers or the timeout of the connection ends; the errors are
`GatewayException`, unchecked.

## 6. Another transport

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ mvn -q exec:java          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ mvn -q exec:java    # MCP
```

## 7. In a server

One `GatewayClient` serves the whole application (it is safe to use from several threads at once). With the
`HttpServer` of the JDK, `src/main/java/shop/Server.java` (`mvn -q exec:java -Dexec.mainClass=shop.Server`):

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

In Spring, the same `GatewayClient` as a `@Bean` (with `destroyMethod = "close"`).

## What else it does {#java-more}

The options of a query, `QueryOptions`, have since 0.2.0 `includeNull(…)` and `includeEmpty(…)`: since the gateway
6.0.0 a read leaves out the properties whose value is `null`, `""` or `[]`, and they keep them
(`new QueryOptions().includeNull(true)`; [the options](index.md#options)).

The options of `connect`, as a builder: `GatewayOptions.builder().apiKey(…)`, `.apiKeyHeader(…)`, `.token(…)`,
`.tokenSupplier(() -> …)` (the token of an identity provider, asked for on every request), `.header(…)`,
`.timeout(…)` (30 s by default), `.stage(…)`, `.truncatedRows()` (MCP: the rows cut at `mcp.maxRows` instead of the
error `TRUNCATED`) and `.httpClient(…)`. The rest of the API is the one of Node with the names of Java:
`executeScript`, `executeQueued`, `plan`, `metadata`, `queries`, `query`, `approval`, `whoami`,
`gw.schema().search(…)`, `gw.stage().export(…)`, `gw.general().health()`, … An error is a `GatewayException` with its
`code()`, `name()`, `status()`, `dbCode()` and `suggestions()`. Over a `ws://` connection, `subscribe` is told of the
[changes of the data](../data-gateway/Changes.md) and `on` receives the [notifications](../data-gateway/WebSocket.md#notifications):

```java
try (Subscription subscription = gw.subscribe(SubscribeTarget.entity("Orders"),
		e -> System.out.println(e.type() + " " + e.params().get("action")))) { // on the thread that reads the socket: don't block it
	// …
}
```

### The gateway, its types and its files {#gateway-files}

Since 0.4.0, what the gateway 8 serves besides the queries: `gw.general().ping()`, `gw.general().schemas()` (on a connection to the root of the gateway, `http://localhost:8080`), `gw.schema().typings()` and `gw.files()` (`list()`, `upload(entity, property, new FileUploadRequest(name, type, size))`, `url(entity, property, key)`). Typings, schemas and the files are on REST and
WebSocket; on MCP they fail with the code `unsupported` ([the operations](index.md#gateway-files)).

```java
var pong = gw.general().ping();            // pong.message() == "pong"
var typings = gw.schema().typings();       // the TypeScript declarations of the domain
var files = gw.files().list();             // the properties that keep files
```

### Reading in streaming {#stream}

Since 0.5.0, `gw.stream(query, data, options)` gives a `RowStream`: the rows of a query a batch at a time as the
gateway reads them (`nextBatch()`, an `ArrayNode`, or `nextBatch(type)` decoded into a class; `null` at the end),
never the whole result in memory, `QueryOptions.batchSize(n)` rows each (1 to 10 000). `close()` before its end
(try-with-resources) stops the read in the gateway.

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

It needs a gateway 8.2 or later, on REST (`POST /execute` with `Accept: application/x-ndjson`) and WebSocket
(`query.stream`); on MCP it fails with the code `unsupported`. Only reads: a write, or a query across sources, fails
with the code `invalid` (`StreamNotSupportedError`). An error after the first rows comes in the loop, with the same
code as a query's; a stream cut before its end is the code `transport` ([all the clients](index.md#stream)).

Since 0.5.0, REST asks for its answers compressed (`Accept-Encoding: gzip`; the JDK has no brotli) and uncompresses them: a large result of a gateway with
`server.compression` (8.2) travels several times smaller.
