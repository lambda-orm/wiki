# Cliente de Java {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(paquete `io.github.lambdaorm.gateway`) es el mismo cliente en Java: las mismas cadenas de conexión, los mismos cinco
transportes, las mismas operaciones y los mismos códigos de error, y pasa la misma suite de conformidad. Necesita Java
17 o posterior; el HTTP y el WebSocket son los de `java.net.http`, y su única dependencia es
[Jackson](https://github.com/FasterXML/jackson-databind) para el JSON.

## Antes de empezar {#before-you-start}

Estos pasos usan el gateway de [Primeros pasos](../data-gateway/GettingStarted.md) (Northwind,
sus pasos 1 a 3: `docker compose up -d` y los datos importados):

| Transporte | Cadena de conexión | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | la opción por defecto |
| WebSocket | `ws://localhost:8083/` | una conexión para todas las operaciones; suscripciones y notificaciones |
| MCP | `mcp+http://localhost:8081/` | cuando solo está abierto el puerto del MCP |

El camino después del puerto es la **ruta del esquema**: `/` ahí, porque ese ejemplo sirve un solo esquema en la raíz;
en un gateway con varios, `http://gateway:8080/iot/v1`. Las credenciales son sus claves `reader-demo-key` (lee) y
`backend-demo-key` (también escribe).

## 1. Crear el proyecto {#java-in-a-project}

Un proyecto de Maven, `pom.xml`:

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

## 2. Agregar el cliente

En el `pom.xml`, antes de `</project>`:

```xml
  <dependencies>
    <dependency>
      <groupId>io.github.lambda-orm</groupId>
      <artifactId>data-gateway-client</artifactId>
      <version>0.2.0</version>
    </dependency>
  </dependencies>
```

(con Gradle, `implementation("io.github.lambda-orm:data-gateway-client:0.2.0")`).

## 3. Decir dónde está el gateway

Las mismas variables que en Node y Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

## 4. Conectar, consultar, manejar los errores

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
		// null toma DATA_GATEWAY_URL; la clave, DATA_GATEWAY_API_KEY (o GatewayOptions.builder().apiKey(…))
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

## 5. Ejecutarlo

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

y con la clave que escribe, la base rechaza la categoría repetida, con el mismo código en todas las bases:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key mvn -q exec:java
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

Un resultado es un `JsonNode` de Jackson, o un tipo propio: una `Class` (`Product.class`) o un `TypeReference` para
uno genérico (`new TypeReference<List<Product>>() {}`); los records sirven. `data` es un `Map`, un record, un POJO o un
`JsonNode`. Las operaciones esperan hasta que el gateway responde o se cumple el timeout de la conexión; los errores
son `GatewayException`, no chequeadas.

## 6. Otro transporte

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ mvn -q exec:java          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ mvn -q exec:java    # MCP
```

## 7. En un servidor

Un `GatewayClient` sirve a toda la aplicación (se puede usar desde varios hilos a la vez). Con el `HttpServer` del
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

En Spring, el mismo `GatewayClient` como un `@Bean` (con `destroyMethod = "close"`).

## Qué más hace {#java-more}

Las opciones de una consulta, `QueryOptions`, tienen desde 0.2.0 `includeNull(…)` e `includeEmpty(…)`: desde el gateway
6.0.0 una lectura omite las propiedades cuyo valor es `null`, `""` o `[]`, y ellas las conservan
(`new QueryOptions().includeNull(true)`; [las opciones](index.md#options)).

Las opciones de `connect`, como un builder: `GatewayOptions.builder().apiKey(…)`, `.apiKeyHeader(…)`, `.token(…)`,
`.tokenSupplier(() -> …)` (el token de un proveedor de identidad, pedido en cada petición), `.header(…)`,
`.timeout(…)` (30 s por defecto), `.stage(…)`, `.truncatedRows()` (MCP: las filas cortadas en `mcp.maxRows` en lugar
del error `TRUNCATED`) y `.httpClient(…)`. El resto de la API es la de Node con los nombres de Java: `executeScript`,
`executeQueued`, `plan`, `metadata`, `queries`, `query`, `approval`, `whoami`, `gw.schema().search(…)`,
`gw.stage().export(…)`, `gw.general().health()`, … Un error es una `GatewayException` con su `code()`, `name()`,
`status()`, `dbCode()` y `suggestions()`. Con una conexión `ws://`, `subscribe` se entera de los
[cambios de los datos](../data-gateway/Changes.md) y `on` recibe las [notificaciones](../data-gateway/WebSocket.md#notifications):

```java
try (Subscription subscription = gw.subscribe(SubscribeTarget.entity("Orders"),
		e -> System.out.println(e.type() + " " + e.params().get("action")))) { // en el hilo que lee el socket: no bloquearlo
	// …
}
```

### El gateway, sus tipos y sus archivos {#gateway-files}

Desde 0.4.0, lo que el gateway 8 sirve además de las consultas: `gw.general().ping()`, `gw.general().schemas()` (en una conexión a la raíz del gateway, `http://localhost:8080`), `gw.schema().typings()` y `gw.files()` (`list()`, `upload(entity, property, new FileUploadRequest(name, type, size))`, `url(entity, property, key)`). Typings, schemas y los archivos están en REST y
WebSocket; en MCP fallan con el código `unsupported` ([las operaciones](index.md#gateway-files)).

```java
var pong = gw.general().ping();            // pong.message() == "pong"
var typings = gw.schema().typings();       // las declaraciones TypeScript del dominio
var files = gw.files().list();             // las propiedades que guardan archivos
```

### Leer en streaming {#stream}

Desde 0.5.0, `gw.stream(query, data, options)` da un `RowStream`: las filas de una consulta de a un lote a medida
que el gateway las lee (`nextBatch()`, un `ArrayNode`, o `nextBatch(type)` decodificadas en una clase; `null` al
final), nunca el resultado entero en memoria, `QueryOptions.batchSize(n)` filas cada uno (de 1 a 10 000). `close()`
antes de su fin (try-with-resources) detiene la lectura en el gateway.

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

Necesita un gateway 8.2 o posterior, en REST (`POST /execute` con `Accept: application/x-ndjson`) y WebSocket
(`query.stream`); en MCP falla con el código `unsupported`. Solo lecturas: una escritura, o una consulta entre varias
fuentes, falla con el código `invalid` (`StreamNotSupportedError`). Un error después de las primeras filas llega en el
bucle, con el mismo código que el de una consulta; un stream cortado antes de su fin es el código `transport`
([todos los clientes](index.md#stream)).

Desde 0.5.0, REST pide sus respuestas comprimidas (`Accept-Encoding: gzip`; el JDK no tiene brotli) y las descomprime: un resultado grande de un gateway con
`server.compression` (8.2) viaja varias veces más pequeño.
