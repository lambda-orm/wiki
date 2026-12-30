# Cliente Java {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
(0.11.0, paquete `io.github.lambdaorm.gateway`) es el cliente Java del Data Gateway: la misma API que los demás
clientes, sobre cualquier transporte, para Java 17 o posterior y para Kotlin. HTTP y WebSocket son los de
`java.net.http`; su única dependencia es [Jackson](https://github.com/FasterXML/jackson-databind). Sobre él, los
[proveedores JPA](Jpa.md) permiten que una aplicación de Jakarta Persistence o de [Spring Data JPA](Spring.md) use el
gateway en lugar de Hibernate y JDBC.

## Instalación {#install}

Con Maven:

```xml
<dependency>
  <groupId>io.github.lambda-orm</groupId>
  <artifactId>data-gateway-client</artifactId>
  <version>0.11.0</version>
</dependency>
```

Con Gradle: `implementation("io.github.lambda-orm:data-gateway-client:0.11.0")`.

El jar tiene un nombre de módulo estable, `io.github.lambdaorm.gateway` (`Automatic-Module-Name`), para el module path.
`GatewayClient.VERSION` dice la versión del cliente.

## Los artefactos {#artifacts}

| Artefacto | Versión | Qué |
| --- | --- | --- |
| `io.github.lambda-orm:data-gateway-client` | 0.11.0 | El cliente: consultas, scripts, transacciones, streams, repositorios, consultas tipadas, el cliente de administración |
| `io.github.lambda-orm:data-gateway-jpa-3.1` | 0.4.0 | Un proveedor de Jakarta Persistence 3.1 sobre el cliente ([JPA](Jpa.md)) |
| `io.github.lambda-orm:data-gateway-jpa-3.2` | 0.4.0 | Un proveedor de Jakarta Persistence 3.2 sobre el cliente ([JPA](Jpa.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-3-starter` | 0.4.0 | Spring Boot 3 y Spring Data JPA sobre el proveedor 3.1 ([Spring Boot](Spring.md)) |
| `io.github.lambda-orm:data-gateway-jpa-spring-boot-4-starter` | 0.4.0 | Spring Boot 4 y Spring Data JPA sobre el proveedor 3.2 ([Spring Boot](Spring.md)) |

Todos están en [Maven Central](https://central.sonatype.com/namespace/io.github.lambda-orm). El código fuente está en
[`packages/client-java`](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-java) del repositorio
del Data Gateway, con su [CHANGELOG](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-java/CHANGELOG.md).

## El gateway que necesita {#compatibility}

El cliente habla con el Data Gateway, escrito en Rust (9.x, la imagen Docker `flaviorita/data-gateway`). Casi toda la API
funciona con cualquier 9.x; algunas partes necesitan un gateway más nuevo:

| Parte | Gateway |
| --- | --- |
| `execute`, `stream`, `executeScript`, `query`, `plan`, `schema()`, `stage()`, el cliente de administración por REST | cualquier 9.x |
| `schema().entities(view)`, el `mapping` de un `Source` | ≥ 9.5 |
| Transacciones interactivas (`begin`), `callProcedure` por MCP, `whoami`/`queries`/`typings` por WebSocket y MCP, el cliente de administración por MCP, la `category` de un fallo de la base de datos, la traza continuada | ≥ 9.6 |
| Consultas tipadas (los metamodelos de `dgw build -l java`) | ≥ 9.6 |
| `subscribe`, `on`, `files()`, `mcp+sse://`, `mcp+ws://`, las claves del contexto (`QueryOptions.context`) | ≥ 9.8 |
| `executeQueued`, `approval` | todavía no disponible: el gateway responde `501` |

## Un primer programa {#first-program}

Estos pasos usan el gateway de [Primeros pasos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
y los datos importados). Sus claves son `reader-demo-key` (lee) y `backend-demo-key` (también escribe).

**1. El proyecto.** Un `pom.xml` con la dependencia de arriba, `<maven.compiler.release>17</maven.compiler.release>` y
`<exec.mainClass>shop.Main</exec.mainClass>` en sus propiedades.

**2. Dónde está el gateway**, en el entorno:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, manejar los errores.** `src/main/java/shop/Main.java`:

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

**4. Ejecutarlo.**

```sh
mvn -q compile exec:java
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.0
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Con `DATA_GATEWAY_API_KEY=backend-demo-key` la escritura llega a la base de datos, que rechaza la categoría repetida:
`it already exists`, el código `UNIQUE` en cualquier base de datos. Con `DATA_GATEWAY_URL=ws://localhost:8083/` o
`mcp+http://localhost:8081/` el mismo código va por WebSocket o MCP.

## Las piezas de la API {#api}

| Clase | Qué |
| --- | --- |
| `GatewayClient` | La conexión a un esquema: `connect`, `execute`, `stream`, `executeScript`, `begin`, `query`, `callProcedure`, `plan`…, y `schema()`, `stage()`, `general()`, `files()` |
| `GatewayOptions` | Las opciones de una conexión: la credencial, el timeout, el stage, cabeceras, la traza |
| `QueryOptions`, `ScriptOptions` | Las opciones de una consulta o un script: stage, vista, contexto… |
| `Transaction` | Una transacción interactiva del gateway |
| `RowStream` | Una lectura en streaming, un lote a la vez |
| `Repository<T>`, `Query<T>`, `TypedQuery<T, M>`, `RepositoryOptions` | El repositorio de una entidad y sus consultas; `io.github.lambdaorm.gateway.query` tiene las expresiones de las consultas tipadas |
| `AdminClient`, `AdminTransport` | El cliente del puerto `management` |
| `GatewayException`, `ErrorCode` | Lo que lanza todo fallo, y su código |
| `Models` | Los records con los que responde la API: `Whoami`, `NamedQuery`, `Source`, `Health`, `SchemaState`… |

Las operaciones bloquean hasta que el gateway responde (o vence el timeout). Un `GatewayClient` se puede usar desde
varios hilos. Con hilos virtuales (Java 21) puedes tener tantas llamadas a la vez como necesites: el cliente bloquea
con `ReentrantLock`, así un hilo virtual que espera no fija su hilo portador.

## Esta sección {#section}

| Página | Qué |
| --- | --- |
| [Conexión](Connection.md) | La cadena de conexión y los transportes, las credenciales, las opciones, la traza, el cierre |
| [Consultas](Queries.md) | `execute` y sus resultados, las opciones de una consulta, plan y metadatos, consultas con nombre, procedimientos, scripts, el esquema y los stages |
| [Streams y archivos](Streams.md) | Filas en streaming, los archivos de propiedades, notificaciones y suscripciones |
| [Repositorios y consultas tipadas](Repositories.md) | `dgw build -l java`, los repositorios, consultas por sus cláusulas, los metamodelos |
| [Transacciones](Transactions.md) | Scripts y transacciones interactivas |
| [Administración](Admin.md) | `AdminClient`: sesiones, workspaces, comandos como jobs, build, estructura, MCP |
| [Errores](Errors.md) | `GatewayException`, los códigos, qué reintentar |
| [JPA](Jpa.md) | Los proveedores de Jakarta Persistence 3.1 y 3.2 |
| [Spring Boot](Spring.md) | Los starters para Spring Boot 3 y 4, Spring Data JPA |
| [Kotlin](Kotlin.md) | El cliente desde Kotlin, `dgw build -l kotlin` |
| [Comparación](Comparison.md) | Los tiempos contra Hibernate, y cómo se escribe cada consulta |
| [Labs](Labs.md) | Todos los labs de Java y Kotlin, paso a paso |

## JPA y Spring {#jpa}

Las aplicaciones escritas para Jakarta Persistence o Spring Data JPA no necesitan esta API: los
[proveedores JPA](Jpa.md) ejecutan su `EntityManager` sobre el gateway, y los [starters de Spring Boot](Spring.md) lo
configuran. El gateway no sabe nada de JPA: el esquema, sus fuentes, vistas y permisos son los de su `lambdaORM.yaml`.

## Labs {#labs}

Los [labs de Java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java) y los
[labs de Kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) van paso a paso desde un
modelo generado por `dgw build` hasta JPA y Spring Data JPA: [Labs](Labs.md).
