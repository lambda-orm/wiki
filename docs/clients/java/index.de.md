# Java-Client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(0.12.0, Paket `io.github.lambdaorm.gateway`) ist der Java-Client des Data Gateways: dieselbe API wie die anderen
Clients, über jeden Transport, für Java 17 oder neuer und für Kotlin. HTTP und WebSocket sind die von
`java.net.http`; seine einzige Abhängigkeit ist [Jackson](https://github.com/FasterXML/jackson-databind). Darauf
aufbauend lassen die [JPA-Provider](Jpa.md) eine Anwendung mit Jakarta Persistence oder
[Spring Data JPA](Spring.md) das Gateway anstelle von Hibernate und JDBC nutzen.

## Installation {#install}

Mit Maven:

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-client</artifactId>
  <version>0.12.0</version>
</dependency>
```

Mit Gradle: `implementation("io.github.lambda-orm:data-gateway-client:0.12.0")`.

Das Jar hat einen festen Modulnamen, `io.github.lambdaorm.gateway` (`Automatic-Module-Name`), für den Modulpfad.
`GatewayClient.VERSION` nennt die Version des Clients.

## Die Artefakte {#artifacts}

| Artefakt | Version | Was |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-client` | 0.12.0 | Der Client: Abfragen, Skripte, Transaktionen, Streams, Repositories, typisierte Abfragen, der Admin-Client |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 0.5.0 | Ein Provider für Jakarta Persistence 3.1 auf dem Client ([JPA](Jpa.md)) |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 0.5.0 | Ein Provider für Jakarta Persistence 3.2 auf dem Client ([JPA](Jpa.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 0.5.0 | Spring Boot 3 und Spring Data JPA auf dem Provider 3.1 ([Spring Boot](Spring.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 0.5.0 | Spring Boot 4 und Spring Data JPA auf dem Provider 3.2 ([Spring Boot](Spring.md)) |

Alle liegen auf [Maven Central](https://central.sonatype.com/namespace/io.github.lambda-orm). Der Quellcode ist in
[`packages/client-java`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java) des Repositorys
des Data Gateways, mit seinem [CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-java/CHANGELOG.md).

## Welches Gateway er braucht {#compatibility}

Der Client spricht mit dem Data Gateway, geschrieben in Rust (9.x, das Docker-Image `flaviorita/data-gateway`). Der größte Teil der
API funktioniert mit jedem 9.x; einige Teile brauchen ein neueres Gateway:

| Teil | Gateway |
| --- | --- |
| `execute`, `stream`, `executeScript`, `query`, `plan`, `schema()`, `stage()`, der Admin-Client über REST | jedes 9.x |
| `schema().entities(view)`, das `mapping` einer `Source` | ≥ 9.5 |
| Interaktive Transaktionen (`begin`), `callProcedure` über MCP, `whoami`/`queries`/`typings` über WebSocket und MCP, der Admin-Client über MCP, die `category` eines Datenbankfehlers, die fortgesetzte Trace | ≥ 9.6 |
| Typisierte Abfragen (die Metamodelle von `dgw build -l java`) | ≥ 9.6 |
| `subscribe`, `on`, `files()`, `mcp+sse://`, `mcp+ws://`, die Schlüssel des Kontexts (`QueryOptions.context`) | ≥ 9.8 |
| `executeQueued`, `approval` | noch nicht verfügbar: das Gateway antwortet `501` |

## Ein erstes Programm {#first-program}

Diese Schritte nutzen das Gateway aus [Erste Schritte](../../data-gateway/GettingStarted.md) (Northwind:
`docker compose up -d` und die Daten importiert). Seine Schlüssel sind `reader-demo-key` (liest) und
`backend-demo-key` (schreibt auch).

**1. Das Projekt.** Eine `pom.xml` mit der Abhängigkeit oben, `<maven.compiler.release>17</maven.compiler.release>`
und `<exec.mainClass>shop.Main</exec.mainClass>` in ihren Properties.

**2. Wo das Gateway ist**, in der Umgebung:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Verbinden, abfragen, Fehler behandeln.** `src/main/java/shop/Main.java`:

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

**4. Ausführen.**

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.0
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Mit `DATA_GATEWAY_API_KEY=backend-demo-key` erreicht das Schreiben die Datenbank, die die doppelte Kategorie
ablehnt: `it already exists`, der Code `UNIQUE` auf jeder Datenbank. Mit `DATA_GATEWAY_URL=ws://localhost:8083/` oder
`mcp+http://localhost:8081/` geht derselbe Code über WebSocket oder MCP.

## Die Teile der API {#api}

| Klasse | Was |
| --- | --- |
| `GatewayClient` | Die Verbindung zu einem Schema: `connect`, `execute`, `stream`, `executeScript`, `begin`, `query`, `callProcedure`, `plan`… sowie `schema()`, `stage()`, `general()`, `files()` |
| `GatewayOptions` | Die Optionen einer Verbindung: die Anmeldedaten, das Timeout, der Stage, Header, die Trace |
| `QueryOptions`, `ScriptOptions` | Die Optionen einer Abfrage oder eines Skripts: Stage, View, Kontext… |
| `Transaction` | Eine interaktive Transaktion des Gateways |
| `RowStream` | Ein Lesen im Streaming, Batch für Batch |
| `Repository<T>`, `Query<T>`, `TypedQuery<T, M>`, `RepositoryOptions` | Das Repository einer Entität und seine Abfragen; `io.github.lambdaorm.gateway.query` enthält die Ausdrücke der typisierten Abfragen |
| `AdminClient`, `AdminTransport` | Der Client des `management`-Ports |
| `GatewayException`, `ErrorCode` | Was jeder Fehler wirft, und sein Code |
| `Models` | Die Records, mit denen die API antwortet: `Whoami`, `NamedQuery`, `Source`, `Health`, `SchemaState`… |

Die Operationen blockieren, bis das Gateway antwortet (oder das Timeout abläuft). Ein `GatewayClient` kann sicher aus
mehreren Threads genutzt werden. Mit virtuellen Threads (Java 21) sind so viele gleichzeitige Aufrufe möglich wie
nötig: der Client sperrt mit `ReentrantLock`, sodass ein wartender virtueller Thread seinen Carrier nicht blockiert.

## Dieser Abschnitt {#section}

| Seite | Was |
| --- | --- |
| [Verbindung](Connection.md) | Die Verbindungszeichenfolge und die Transporte, die Anmeldedaten, die Optionen, die Trace, das Schließen |
| [Abfragen](Queries.md) | `execute` und seine Ergebnisse, die Optionen einer Abfrage, Plan und Metadaten, benannte Abfragen, Prozeduren, Skripte, das Schema und die Stages |
| [Streams und Dateien](Streams.md) | Zeilen im Streaming, die Dateien von Eigenschaften, Benachrichtigungen und Abonnements |
| [Repositories und typisierte Abfragen](Repositories.md) | `dgw build -l java`, die Repositories, Abfragen nach ihren Klauseln, die Metamodelle |
| [Transaktionen](Transactions.md) | Skripte und interaktive Transaktionen |
| [Administration](Admin.md) | `AdminClient`: Sitzungen, Workspaces, Befehle als Jobs, Build, Struktur, MCP |
| [Fehler](Errors.md) | `GatewayException`, die Codes, was man wiederholt |
| [JPA](Jpa.md) | Die Provider für Jakarta Persistence 3.1 und 3.2 |
| [Spring Boot](Spring.md) | Die Starter für Spring Boot 3 und 4, Spring Data JPA |
| [Kotlin](Kotlin.md) | Der Client aus Kotlin, `dgw build -l kotlin` |
| [Vergleich](Comparison.md) | Die Zeiten gegen Hibernate, und wie jede Abfrage geschrieben wird |
| [Labs](Labs.md) | Alle Java- und Kotlin-Labs, Schritt für Schritt |

## JPA und Spring {#jpa}

Anwendungen, die für Jakarta Persistence oder Spring Data JPA geschrieben sind, brauchen diese API nicht: die
[JPA-Provider](Jpa.md) führen ihren `EntityManager` auf dem Gateway aus, und die [Spring-Boot-Starter](Spring.md)
konfigurieren ihn. Das Gateway weiß nichts von JPA: das Schema, seine Quellen, Views und Berechtigungen sind die seiner
`lambdaORM.yaml`.

## Labs {#labs}

Die [Java-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java) und die
[Kotlin-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) führen Schritt für Schritt von
einem mit `dgw build` erzeugten Modell bis zu JPA und Spring Data JPA: [Labs](Labs.md).
