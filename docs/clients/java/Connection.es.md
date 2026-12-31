# Conexión {#connection}

Un `GatewayClient` es una conexión a **un esquema** de un Data Gateway. `GatewayClient.connect(url, options)` la abre;
`close()` la termina. Todo lo demás (consultas, scripts, transacciones, el esquema) pasa por ella.

```java
import io.github.lambdaorm.gateway.GatewayClient;
import io.github.lambdaorm.gateway.GatewayOptions;
import java.time.Duration;

GatewayOptions options = GatewayOptions.builder()
	.apiKey(System.getenv("SHOP_API_KEY"))
	.timeout(Duration.ofSeconds(10))
	.build();
try (GatewayClient gw = GatewayClient.connect("http://localhost:8080/northwind", options)) {
	System.out.println(gw.transport());          // http
	System.out.println(gw.general().version());  // VersionInfo[version=9.52.2]
}
```

| | |
| --- | --- |
| `GatewayClient.connect(url, options)` | abre una conexión; `options` null es `GatewayOptions.defaults()` (la credencial del entorno) |
| `GatewayClient.connect(url)` | lo mismo, con la credencial del entorno |
| `GatewayClient.connect(null)` | la URL de `DATA_GATEWAY_URL` |
| `gw.transport()` | el `Transport` de la conexión: `HTTP`, `WEBSOCKET`, `MCP_HTTP`, `MCP_SSE`, `MCP_WEBSOCKET` (`text()`: `http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`) |
| `gw.close()` | cierra el socket o la sesión MCP; con `try (…)` |

## La cadena de conexión {#connection-string}

El esquema (scheme) de la URL elige el transporte; la ruta es la del esquema del gateway.

| Cadena de conexión | Transporte del gateway |
| --- | --- |
| `http://host:8080/northwind`, `https://…` | API REST (`transports.http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket (`transports.webSocket`), con notificaciones |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, el antiguo (`transports.mcpHttp` con `legacySse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP sobre WebSocket (`transports.mcpWebSocket`, no estándar) |

- **La ruta** es la del esquema (`northwind`, `iot/v1`), después del `basePath` del gateway si lo tiene
  (`https://api.example.com/data/iot/v1`). Una URL sin esquema (`http://host:8080`) es la raíz del gateway: lo que lee
  `general().schemas()` ([Consultas](Queries.md#gateway)).
- **Sus opciones**: `?timeout=<ms>` (el tiempo de cada operación) y `?stage=<stage>` (el stage de cada consulta).
  Cualquier otra opción es un error.
- **Ninguna credencial en la URL**: `user:password@`, `?apiKey=`, `?token=` (y `key`, `password`, `secret`…) son un
  error `INVALID` que dice dónde ponerla. La credencial va en las opciones o en el entorno.

El gateway sirve `http`, `webSocket`, `mcpHttp` (Streamable HTTP, y con `legacySse` el SSE antiguo de MCP) y
`mcpWebSocket`; el SSE antiguo y `mcpWebSocket` desde la 9.8. Los puertos son los de su configuración ([Transportes](../../data-gateway/Transports.md)).

### Qué transporte {#which-transport}

La API es la misma en todos los transportes; la misma consulta da el mismo resultado y el mismo error el mismo código.
Lo que cambia:

| | REST (`http`) | WebSocket (`ws`) | MCP (`mcp+http`) |
| --- | --- | --- | --- |
| Cuándo | el de por defecto: una petición por operación, cualquier proxy, cualquier réplica | una conexión para todo; notificaciones | las herramientas del esquema, como las ve un agente |
| `connect` | no abre nada: la primera operación es la primera petición | abre el socket (un handshake con las cabeceras) | abre la sesión MCP (`initialize`) |
| `stream` | sí (NDJSON) | sí (`query.stream`) | `UNSUPPORTED` |
| `on`, `subscribe` | `UNSUPPORTED` | sí | `UNSUPPORTED` |
| `general().schemas()`, `files()` | sí | sí | `UNSUPPORTED` |
| `whoami`, `queries`, `schema().typings()` | sí | gateway ≥ 9.6 | gateway ≥ 9.6 (`queries` lista las herramientas `query_<name>`) |
| Una lista cortada en `mcp.maxRows` | — | — | el error `TRUNCATED`, o sus filas con `truncatedRows()` |
| Compresión | `Accept-Encoding: gzip` (un gateway con `server.compression`) | — | — |

REST pide sus respuestas comprimidas con gzip (el JDK no tiene brotli) y las descomprime.

## Credenciales {#credentials}

El gateway sabe quién llama por una cabecera ([Autenticación](../../data-gateway/Security.md#authentication)). El
cliente la toma de las opciones o, cuando no la dicen, del entorno:

| `GatewayOptions.builder()` | Entorno | Enviada como |
| --- | --- | --- |
| `.apiKey(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>`, o la cabecera de `.apiKeyHeader(name)` cuando el gateway usa otra |
| `.token(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `.tokenSupplier(() -> …)` | | `Authorization: Bearer <token>`, pedido en cada petición (y al abrir un WebSocket) |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic …`: un usuario del gateway y su contraseña (autenticación local de tipo `basic`) |

Un token (fijo o de un supplier) va antes que un usuario y contraseña: con ambos, la petición lleva el token. Un
usuario con dos puntos es un error.

**Una API key** es la credencial habitual de un backend:

```java
GatewayOptions.builder().apiKey(System.getenv("SHOP_API_KEY")).build()
```

**Un token de un proveedor de identidad** (JWT, OIDC: [Tokens](../../data-gateway/Security.md#jwt)) caduca: da un
supplier que responda el token del momento, renovado por tu biblioteca de OAuth. Se pide en el hilo que llama, antes
de cada petición; si lanza una excepción, la operación falla con `TRANSPORT`.

```java
GatewayOptions.builder().tokenSupplier(() -> tokens.current().accessToken()).build()
```

**Un usuario y su contraseña**:

```java
GatewayOptions.builder().basic("ana", System.getenv("ANA_PASSWORD")).build()
```

## Las opciones de una conexión {#options}

| `GatewayOptions.builder()` | Por defecto | |
| --- | --- | --- |
| `.apiKey(key)`, `.apiKeyHeader(header)`, `.token(token)`, `.tokenSupplier(supplier)`, `.basic(user, password)` | el entorno | la credencial (arriba) |
| `.header(name, value)` | | otra cabecera de cada petición (y del handshake de un WebSocket); va después de la credencial, así que puede reemplazarla |
| `.timeout(duration)` | `?timeout=` de la URL, si no 30 s (`GatewayOptions.DEFAULT_TIMEOUT`) | cuánto puede tardar cada operación antes de fallar con `TIMEOUT` |
| `.stage(stage)` | `?stage=` de la URL, si no el que elige el gateway | el stage de cada consulta, salvo que sus opciones digan otro |
| `.truncatedRows()` | desactivado | MCP: una lista cortada en el `mcp.maxRows` del gateway da sus filas (`{ rows, truncated, … }`) en lugar del error `TRUNCATED`. Desactivado por defecto: un programa nunca recibe datos incompletos sin saberlo |
| `.traceparent(supplier)` | el span actual de OpenTelemetry | el contexto de la traza de cada petición ([abajo](#trace)) |
| `.httpClient(client)` | uno de la conexión, HTTP/1.1 | el `java.net.http.HttpClient` de REST, MCP y los WebSockets: un proxy, un `SSLContext`, un executor propio |
| `.objectMapper(mapper)` | el del cliente, que conoce `java.time` | (0.12.0) un mapper de Jackson propio, para leer y escribir sus clases |
| `.sharedObjects()` | solo los records | (0.12.0) un objeto que está en varias filas es uno en todas ([Cómo llegan las filas](Queries.md#rows)) |
| `.build()` | | las opciones |

`GatewayOptions.defaults()` es `builder().build()`: la credencial del entorno y nada más.

## Stage, vista y contexto {#stage-view}

Un usuario del gateway trabaja con **uno** de sus roles (su *vista* del esquema) y un stage de ese rol
([El rol y el stage de una petición](../../data-gateway/Security.md#choice)). Sin pedirlo, el gateway los elige: el
primer rol por nombre y el primer stage de ese rol. Para pedir otros:

- **El stage**: `GatewayOptions.builder().stage("prod")` para toda la conexión, `?stage=prod` en la URL, o
  `new QueryOptions().stage("prod")` para una consulta.
- **La vista** (un `view.role` del esquema): `new QueryOptions().view("shop.seller")` para una consulta, o
  `RepositoryOptions.view("shop.seller")` para un repositorio. Una vista que no es uno de los roles del usuario no
  cambia nada.
- **El contexto**: `new QueryOptions().context(Map.of("locationId", 7))`, las claves que el esquema deja elegir a un
  cliente ([El contexto](../../data-gateway/Security.md#context)) (gateway ≥ 9.8).

`gw.whoami()` dice el rol y el stage que eligió el gateway, y los que la credencial puede elegir;
`gw.schema().views()` lista las vistas que puede usar ([Consultas](Queries.md#gateway)).

## La traza {#trace}

`traceparent(supplier)` envía el contexto W3C de la traza con cada petición: por HTTP en la cabecera `traceparent` (y
en el handshake de un WebSocket), por un WebSocket en el `params._meta.traceparent` de cada mensaje. El gateway
(≥ 9.6) la continúa: su log y su `traceresponse` llevan el id de la traza. El supplier se pide en el hilo que llama;
null o vacío no envía nada, y un supplier que falla nunca hace fallar la petición. **Con OpenTelemetry no se escribe
nada**: sin `traceparent(…)`, el cliente envía el de `Span.current()` cuando `opentelemetry-api` está en el class path
(una dependencia opcional, la de la aplicación), así los spans del gateway quedan bajo los de la aplicación.
`GatewayOptions.activeTraceparent()` lo da.

## Hilos y ciclo de vida {#lifecycle}

- Un `GatewayClient` se puede usar desde varios hilos. Abre uno por esquema y consérvalo: por REST no tiene conexión
  propia (el `HttpClient` las reutiliza); por WebSocket y MCP es un socket o una sesión para todo.
- Las operaciones bloquean hasta que el gateway responde o vence el timeout. Con hilos virtuales (Java 21), tantas
  llamadas a la vez como necesites: el transporte WebSocket bloquea con `ReentrantLock`, así un hilo virtual que espera
  no fija su hilo portador.
- Los listeners de `on` y `subscribe` corren en el hilo que lee el socket: no deben bloquear
  ([Streams](Streams.md#notifications)).
- Por `http://`, sin un proxy ni un `HttpClient` propio, las peticiones de hasta 16 KB van por sockets que el cliente mantiene abiertos (desde
  la 0.12.0): una lectura por clave tarda cerca de la mitad. Las demás van por `java.net.http`.
- `close()` cierra el socket o la sesión MCP (try-with-resources). Una `Transaction` o un `RowStream` abiertos deberían
  cerrarse antes.

## La dirección de management {#management}

El puerto `management` del gateway (sesiones, workspaces, comandos, `build`) no es un esquema: tiene su propio
cliente, `AdminClient`, con su propia URL (`http://host:9292`) y una sesión ([Administración](Admin.md)).
