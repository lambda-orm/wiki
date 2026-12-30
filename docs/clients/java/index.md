# Java client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(0.12.0, package `io.github.lambdaorm.gateway`) is the Java client of the Data Gateway: the same API as the other
clients, over every transport, for Java 17 or later and for Kotlin. HTTP and WebSocket are those of `java.net.http`;
its only dependency is [Jackson](https://github.com/FasterXML/jackson-databind). On it, the [JPA providers](Jpa.md) let
an application of Jakarta Persistence or [Spring Data JPA](Spring.md) use the gateway in the place of Hibernate and
JDBC.

## Install {#install}

With Maven:

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-client</artifactId>
  <version>0.12.0</version>
</dependency>
```

With Gradle: `implementation("io.github.lambda-orm:data-gateway-client:0.12.0")`.

The jar has a stable module name, `io.github.lambdaorm.gateway` (`Automatic-Module-Name`), for the module path.
`GatewayClient.VERSION` says the version of the client.

## The artifacts {#artifacts}

| Artifact | Version | What |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-client` | 0.12.0 | The client: queries, scripts, transactions, streams, repositories, typed queries, the admin client |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 0.5.0 | A provider of Jakarta Persistence 3.1 on the client ([JPA](Jpa.md)) |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 0.5.0 | A provider of Jakarta Persistence 3.2 on the client ([JPA](Jpa.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 0.5.0 | Spring Boot 3 and Spring Data JPA on the provider 3.1 ([Spring Boot](Spring.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 0.5.0 | Spring Boot 4 and Spring Data JPA on the provider 3.2 ([Spring Boot](Spring.md)) |

All of them are on [Maven Central](https://central.sonatype.com/namespace/io.github.lambda-orm). The source is in
[`packages/client-java`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java) of the repository
of the Data Gateway, with its [CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-java/CHANGELOG.md).

## The gateway it needs {#compatibility}

The client talks to the Data Gateway, written in Rust (9.x, the Docker image `flaviorita/data-gateway`). Most of the API works
with any 9.x; some parts need a newer gateway:

| Part | Gateway |
| --- | --- |
| `execute`, `stream`, `executeScript`, `query`, `plan`, `schema()`, `stage()`, the admin client over REST | any 9.x |
| `schema().entities(view)`, the `mapping` of a `Source` | ≥ 9.5 |
| Interactive transactions (`begin`), `callProcedure` over MCP, `whoami`/`queries`/`typings` over WebSocket and MCP, the admin client over MCP, the `category` of a failure of the database, the trace continued | ≥ 9.6 |
| Typed queries (the metamodels of `dgw build -l java`) | ≥ 9.6 |
| `subscribe`, `on`, `files()`, `mcp+sse://`, `mcp+ws://`, the keys of the context (`QueryOptions.context`) | ≥ 9.8 |
| `executeQueued`, `approval` | not available yet: the gateway answers `501` |

## A first program {#first-program}

These steps use the gateway of [Getting started](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
and the data imported). Its keys are `reader-demo-key` (reads) and `backend-demo-key` (writes too).

**1. The project.** A `pom.xml` with the dependency above, `<maven.compiler.release>17</maven.compiler.release>` and
`<exec.mainClass>shop.Main</exec.mainClass>` in its properties.

**2. Where the gateway is**, in the environment:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Connect, query, handle the errors.** `src/main/java/shop/Main.java`:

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

**4. Run it.**

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.0
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

With `DATA_GATEWAY_API_KEY=backend-demo-key` the write reaches the database, which refuses the repeated category: `it
already exists`, the code `UNIQUE` on every database. With `DATA_GATEWAY_URL=ws://localhost:8083/` or
`mcp+http://localhost:8081/` the same code goes by WebSocket or MCP.

## The pieces of the API {#api}

| Class | What |
| --- | --- |
| `GatewayClient` | The connection to a schema: `connect`, `execute`, `stream`, `executeScript`, `begin`, `query`, `callProcedure`, `plan`…, and `schema()`, `stage()`, `general()`, `files()` |
| `GatewayOptions` | The options of a connection: the credential, the timeout, the stage, headers, the trace |
| `QueryOptions`, `ScriptOptions` | The options of a query or a script: stage, view, context… |
| `Transaction` | An interactive transaction of the gateway |
| `RowStream` | A read in streaming, a batch at a time |
| `Repository<T>`, `Query<T>`, `TypedQuery<T, M>`, `RepositoryOptions` | The repository of an entity and its queries; `io.github.lambdaorm.gateway.query` has the expressions of the typed queries |
| `AdminClient`, `AdminTransport` | The client of the `management` port |
| `GatewayException`, `ErrorCode` | What every failure throws, and its code |
| `Models` | The records the API answers: `Whoami`, `NamedQuery`, `Source`, `Health`, `SchemaState`… |

The operations block until the gateway answers (or the timeout runs out). A `GatewayClient` is safe to use from
several threads. With virtual threads (Java 21) you can have as many calls at once as you need: the client locks with
`ReentrantLock`, so a virtual thread waiting on it doesn't pin its carrier.

## This section {#section}

| Page | What |
| --- | --- |
| [Connection](Connection.md) | The connection string and the transports, the credentials, the options, the trace, closing |
| [Queries](Queries.md) | `execute` and its results, the options of a query, plan and metadata, named queries, procedures, scripts, the schema and the stages |
| [Streams and files](Streams.md) | Rows in streaming, the files of properties, notifications and subscriptions |
| [Repositories and typed queries](Repositories.md) | `dgw build -l java`, the repositories, queries by their clauses, the metamodels |
| [Transactions](Transactions.md) | Scripts and interactive transactions |
| [Administration](Admin.md) | `AdminClient`: sessions, workspaces, commands as jobs, build, structure, MCP |
| [Errors](Errors.md) | `GatewayException`, the codes, what to retry |
| [JPA](Jpa.md) | The providers of Jakarta Persistence 3.1 and 3.2 |
| [Spring Boot](Spring.md) | The starters for Spring Boot 3 and 4, Spring Data JPA |
| [Kotlin](Kotlin.md) | The client from Kotlin, `dgw build -l kotlin` |
| [Comparison](Comparison.md) | The times against Hibernate, and how each query is written |
| [Labs](Labs.md) | Every Java and Kotlin lab, step by step |

## JPA and Spring {#jpa}

Applications written for Jakarta Persistence or Spring Data JPA don't need this API: the
[JPA providers](Jpa.md) run their `EntityManager` on the gateway, and the [Spring Boot starters](Spring.md) configure
it. The gateway knows nothing of JPA: the schema, its sources, views and permissions are those of its `lambdaORM.yaml`.

## Labs {#labs}

The [Java labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java) and the
[Kotlin labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) go step by step from a model
generated by `dgw build` to JPA and Spring Data JPA: [Labs](Labs.md).
