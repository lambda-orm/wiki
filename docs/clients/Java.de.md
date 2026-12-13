# Java-Client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(Paket `io.github.lambdaorm.gateway`) ist derselbe Client in Java: dieselben Verbindungszeichenfolgen, dieselben fünf
Transporte, dieselben Operationen und dieselben Fehlercodes, und er besteht dieselbe Konformitätssuite. Er braucht
Java 17 oder neuer; HTTP und WebSocket sind die von `java.net.http`, und seine einzige Abhängigkeit ist
[Jackson](https://github.com/FasterXML/jackson-databind) für das JSON.

## Vorbereitung {#before-you-start}

Diese Schritte nutzen das Gateway aus
[Erste Schritte](../data-gateway/GettingStarted.md) (Northwind, seine Schritte 1 bis 3: `docker compose up -d` und die Daten
importiert):

| Transport | Verbindungszeichenfolge | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | die Standardwahl |
| WebSocket | `ws://localhost:8083/` | eine Verbindung für alle Operationen; Abonnements und Benachrichtigungen |
| MCP | `mcp+http://localhost:8081/` | wenn nur der Port des MCP offen ist |

Der Pfad nach dem Port ist die **Route des Schemas**: dort `/`, weil das Beispiel ein einziges Schema an der Wurzel
bereitstellt; in einem Gateway mit mehreren `http://gateway:8080/iot/v1`. Die Zugangsdaten sind seine Schlüssel
`reader-demo-key` (liest) und `backend-demo-key` (schreibt auch).

## 1. Das Projekt anlegen {#java-in-a-project}

Ein Maven-Projekt, `pom.xml`:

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

## 2. Den Client hinzufügen

In der `pom.xml`, vor `</project>`:

```xml
  <dependencies>
    <dependency>
      <groupId>io.github.lambda-orm</groupId>
      <artifactId>data-gateway-client</artifactId>
      <version>0.2.0</version>
    </dependency>
  </dependencies>
```

(mit Gradle `implementation("io.github.lambda-orm:data-gateway-client:0.2.0")`).

## 3. Sagen, wo das Gateway ist

Dieselben Variablen wie in Node und Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

## 4. Verbinden, abfragen, die Fehler behandeln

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
		// null nimmt DATA_GATEWAY_URL; den Schlüssel DATA_GATEWAY_API_KEY (oder GatewayOptions.builder().apiKey(…))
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

## 5. Ausführen

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

und mit dem Schlüssel, der schreibt, lehnt die Datenbank die wiederholte Kategorie ab, mit demselben Code auf jeder
Datenbank:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key mvn -q exec:java
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

Ein Ergebnis ist ein `JsonNode` von Jackson oder ein eigener Typ: eine `Class` (`Product.class`) oder eine
`TypeReference` für einen generischen (`new TypeReference<List<Product>>() {}`); Records funktionieren. `data` ist eine
`Map`, ein Record, ein POJO oder ein `JsonNode`. Die Operationen warten, bis das Gateway antwortet oder der Timeout der
Verbindung abläuft; die Fehler sind `GatewayException`, ungeprüft.

## 6. Ein anderer Transport

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ mvn -q exec:java          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ mvn -q exec:java    # MCP
```

## 7. In einem Server

Ein `GatewayClient` bedient die ganze Anwendung (er ist von mehreren Threads gleichzeitig nutzbar). Mit dem
`HttpServer` des JDK, `src/main/java/shop/Server.java` (`mvn -q exec:java -Dexec.mainClass=shop.Server`):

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

In Spring derselbe `GatewayClient` als `@Bean` (mit `destroyMethod = "close"`).

## Was er noch kann {#java-more}

Die Optionen einer Abfrage, `QueryOptions`, haben seit 0.2.0 `includeNull(…)` und `includeEmpty(…)`: seit dem Gateway
6.0.0 lässt ein Lesen die Eigenschaften weg, deren Wert `null`, `""` oder `[]` ist, und mit diesen bleiben sie erhalten
(`new QueryOptions().includeNull(true)`; [die Optionen](index.md#options)).

Die Optionen von `connect`, als Builder: `GatewayOptions.builder().apiKey(…)`, `.apiKeyHeader(…)`, `.token(…)`,
`.tokenSupplier(() -> …)` (das Token eines Identitätsanbieters, bei jeder Anfrage abgefragt), `.header(…)`,
`.timeout(…)` (standardmäßig 30 s), `.stage(…)`, `.truncatedRows()` (MCP: die bei `mcp.maxRows` abgeschnittenen Zeilen
statt des Fehlers `TRUNCATED`) und `.httpClient(…)`. Der Rest der API ist die von Node mit den Namen von Java:
`executeScript`, `executeQueued`, `plan`, `metadata`, `queries`, `query`, `approval`, `whoami`,
`gw.schema().search(…)`, `gw.stage().export(…)`, `gw.general().health()`, … Ein Fehler ist eine `GatewayException` mit
ihrem `code()`, `name()`, `status()`, `dbCode()` und `suggestions()`. Über eine `ws://`-Verbindung erfährt `subscribe`
von den [Änderungen der Daten](../data-gateway/Changes.md), und `on` empfängt die [Benachrichtigungen](../data-gateway/WebSocket.md#notifications):

```java
try (Subscription subscription = gw.subscribe(SubscribeTarget.entity("Orders"),
		e -> System.out.println(e.type() + " " + e.params().get("action")))) { // im Thread, der den Socket liest: nicht blockieren
	// …
}
```

### Das Gateway, seine Typen und seine Dateien {#gateway-files}

Seit 0.4.0 das, was das Gateway 8 neben den Abfragen bereitstellt: `gw.general().ping()`, `gw.general().schemas()` (über eine Verbindung zur Wurzel des Gateways, `http://localhost:8080`), `gw.schema().typings()` und `gw.files()` (`list()`, `upload(entity, property, new FileUploadRequest(name, type, size))`, `url(entity, property, key)`). Typings, Schemas und die Dateien gibt es über REST und
WebSocket; über MCP schlagen sie mit dem Code `unsupported` fehl ([die Operationen](index.md#gateway-files)).

```java
var pong = gw.general().ping();            // pong.message() == "pong"
var typings = gw.schema().typings();       // die TypeScript-Deklarationen der Domäne
var files = gw.files().list();             // die Eigenschaften, die Dateien speichern
```

### Lesen im Streaming {#stream}

Seit 0.5.0 gibt `gw.stream(query, data, options)` einen `RowStream`: die Zeilen einer Abfrage Batch für Batch, so
wie das Gateway sie liest (`nextBatch()`, ein `ArrayNode`, oder `nextBatch(type)` in eine Klasse dekodiert; `null` am
Ende), nie das ganze Ergebnis im Speicher, je `QueryOptions.batchSize(n)` Zeilen (1 bis 10 000). `close()` vor dem
Ende (try-with-resources) beendet das Lesen im Gateway.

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

Es braucht ein Gateway 8.2 oder neuer, über REST (`POST /execute` mit `Accept: application/x-ndjson`) und WebSocket
(`query.stream`); über MCP schlägt es mit dem Code `unsupported` fehl. Nur Lesezugriffe: ein Schreibzugriff oder eine
Abfrage über mehrere Quellen schlägt mit dem Code `invalid` fehl (`StreamNotSupportedError`). Ein Fehler nach den
ersten Zeilen kommt in der Schleife, mit demselben Code wie bei einer Abfrage; ein vor seinem Ende abgebrochener
Stream hat den Code `transport` ([alle Clients](index.md#stream)).

Seit 0.5.0 fordert REST seine Antworten komprimiert an (`Accept-Encoding: gzip`; das JDK hat kein Brotli) und entpackt sie: ein großes Ergebnis eines Gateways
mit `server.compression` (8.2) wird um ein Mehrfaches kleiner übertragen.
