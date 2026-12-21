# Conexión {#connection}

`Client::connect(connection, options)` se conecta a **un esquema** de un Data Gateway y da un `Client`. Cada operación
es `async`. Un `Client` se puede clonar y usar desde varias tareas: los clones comparten la conexión.

```rust
use lambdaorm_gateway::{Client, Options};

let gw = Client::connect("http://localhost:8080/northwind", Options::new().api_key(std::env::var("GATEWAY_KEY")?)).await?;
// …
gw.close().await;
```

## La cadena de conexión {#connection-string}

El esquema de la URL elige el transporte:

| Cadena de conexión | Transporte | `gw.transport()` |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`transports.http`) | `Transport::Http` (`http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket (`transports.webSocket`), con notificaciones | `Transport::WebSocket` (`ws`) |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) | `Transport::McpHttp` (`mcp+http`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, el antiguo | `Transport::McpSse` (`mcp+sse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP sobre WebSocket, no estándar | `Transport::McpWebSocket` (`mcp+ws`) |

`transport.as_str()` (y `Display`) dan el nombre entre paréntesis, como lo escriben los otros clientes.

- El **path** es la ruta del esquema (`iot/v1`, después del `basePath` del gateway si tiene uno). Una URL sin esquema
  (`http://localhost:8080`) es una conexión a la raíz del gateway: `general().schemas()` lista sus esquemas.
- La URL puede llevar `?timeout=<ms>` y `?stage=<stage>`; cualquier otro parámetro es un error.
- **Una credencial en la URL es un error**: `user:pass@`, `?apiKey=`, `?token=`, `?password=`… La credencial va en las
  opciones, o en el entorno.
- `Client::connect("", …)` toma la URL de `DATA_GATEWAY_URL`.

Cómo elegir: **REST** es el predeterminado, sin estado y fácil de poner detrás de un balanceador; **WebSocket** mantiene
una conexión para muchas peticiones pequeñas (y es el previsto para las notificaciones); **MCP**
es el protocolo de los agentes de IA: el cliente también lo habla, así que un programa puede llamar a las mismas
herramientas que ve un agente. Cada operación de esta sección funciona igual en los tres, salvo donde una página diga
otra cosa ([Transportes](../../data-gateway/Transports.md)).

## Autenticación {#authentication}

`Options` es un builder: `Options::new()` y un método por opción.

| `Options` | Entorno | Se envía como |
| --- | --- | --- |
| `.api_key(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>` |
| `.api_key_header(header)` | | la cabecera de la API key, cuando el gateway usa otra |
| `.token(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `.token_fn(\|\| async { … })` | | `Authorization: Bearer <token>`, pedido en cada petición (y al abrir un WebSocket) |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic` (un gateway con autenticación local de tipo `basic`) |

- Una opción dada gana a su variable de entorno.
- Un token (fijo o de `.token_fn`) va antes que el usuario y la contraseña: con ambos, no se envía `Basic`.
- Un usuario con dos puntos (`:`) es un error.
- Qué credencial acepta el gateway, y qué puede hacer cada rol: [Seguridad](../../data-gateway/Security.md).

```rust
// una API key en otra cabecera
let gw = Client::connect("http://localhost:8080/northwind",
    Options::new().api_key(std::env::var("GATEWAY_KEY")?).api_key_header("X-Northwind-Key")).await?;

// un usuario del gateway y su contraseña
let gw = Client::connect("https://gw.example.com/northwind",
    Options::new().basic("ana", std::env::var("ANA_PASSWORD")?)).await?;
```

### Tokens de un proveedor de identidad (JWT / OIDC) {#oidc}

Con un gateway que valida los tokens de un proveedor de identidad ([JWT / OIDC](../../data-gateway/Security.md#jwt)),
`.token_fn` pide el token cuando hace falta, así que siempre se envía el token que renovó la biblioteca de su
proveedor. El cliente no tiene un flujo OIDC propio: la función da el token. Es `Fn() -> Future<Output =
Result<String, String>>`, `Send + Sync + 'static`:

```rust
let gw = Client::connect("https://gw.example.com/northwind", Options::new().token_fn(|| async {
    // p. ej. el access token que su biblioteca OIDC mantiene vigente
    std::env::var("TOKEN").map_err(|e| e.to_string())
})).await?;
```

Por WebSocket el token se pide una vez, al abrir el socket.

## Opciones {#options}

| `Options` | Predeterminado | |
| --- | --- | --- |
| `.timeout(Duration)` | 30 s (`lambdaorm_gateway::DEFAULT_TIMEOUT`), o `?timeout=<ms>` | cuánto puede durar cada operación antes de fallar con `ErrorCode::Timeout` |
| `.stage(stage)` | `?stage=` de la URL | el stage de cada consulta, salvo que sus opciones digan otro |
| `.header(name, value)` | | cualquier otra cabecera, en cada petición (y en el handshake de un WebSocket) |
| `.traceparent(\|\| …)` | el span de OpenTelemetry (feature `opentelemetry`) | el contexto W3C de la traza de cada petición ([abajo](#traceparent)) |
| `.truncated_rows()` | | MCP: una lista cortada en `mcp.maxRows` da sus filas cortadas (`{ rows, truncated, … }`) en lugar del error `Truncated` |

### Stage, vista y contexto {#stage-view-context}

El stage, la vista (la `view.role` con la que trabaja el usuario) y el contexto de una petición van en las opciones de
cada consulta, `QueryOptions`; la conexión da solo un stage predeterminado. Sus campos son `Option`: complete los que
necesite y `..Default::default()` el resto.

```rust
use lambdaorm_gateway::QueryOptions;

let options = QueryOptions {
    stage: Some("default".into()),
    view: Some("shop.reader".into()),
    context: Some(serde_json::from_value(json!({ "tenant": "north" }))?),
    ..Default::default()
};
let rows = gw.execute("Orders.filter(p => p.customerId == id)", json!({ "id": "ALFKI" }), Some(&options)).await?;
```

- `stage`: `None`, el de `.stage` (o `?stage=`), si no el predeterminado del rol.
- `view`: una de las vistas del esquema que la credencial puede usar (`gw.schema().views()`); `None`, la primera.
- `context`: solo las claves que el esquema deja elegir al cliente ([el contexto](../../data-gateway/Security.md#context)).

Los repositorios (`RepositoryOptions { stage, view }`) y las transacciones (`TransactionOptions { stage, view }`) también
los reciben. Todas las opciones de una consulta: [Consultas](Queries.md#options).

### La traza de cada petición {#traceparent}

`.traceparent(|| -> Option<String>)` da el `traceparent` W3C de cada petición: el gateway (≥ 9.6) continúa la traza, y
su log lleva su id. Por HTTP (REST, MCP) va en la cabecera `traceparent` (y en el handshake de un WebSocket); por un
WebSocket, en el `params._meta.traceparent` de cada mensaje. `None`, un valor vacío, uno que no es una cabecera válida,
o una función que entra en pánico no envían nada: una traza nunca hace fallar una petición. La función no recibe
argumentos: lea en ella el span actual de su biblioteca de trazas.

```rust
let options = Options::new().traceparent(|| std::env::var("TRACEPARENT").ok());
```

**Con OpenTelemetry no se escribe nada** (la feature `opentelemetry` del crate, sobre `opentelemetry` 0.33): sin
`.traceparent`, el cliente envía el span de `opentelemetry::Context::current()` (`active_traceparent()`): el de un
future ejecutado con `.with_context(cx)`, o el de un span hecho actual.

## La dirección de management {#management}

La conexión de esta página es a un puerto de datos (`http`, `webSocket`, `mcpHttp`). La administración del gateway
(workspaces, `lambdaORM.yaml`, `push`, `pull`, `build`…) está en otro puerto, `management`, con sus propias sesiones:
el módulo `admin` se conecta a él con `AdminClient::new("http://localhost:9090")?` ([Administración](Admin.md)).

## Ciclo de vida {#lifecycle}

- `connect` abre el transporte: para WebSocket abre el socket; para MCP abre la sesión de MCP (`initialize`). Un fallo
  ahí es `ErrorCode::Transport` (o `Unauthorized`).
- `gw.close().await` cierra el socket o la sesión de MCP. Llámelo una vez, cuando el programa termina.
- Un `Client` (y sus clones) sirve a todas las tareas. Un WebSocket lleva las peticiones de todas por un socket; los
  listeners de `on` y `subscribe` se ejecutan en la tarea que lo lee, y no deben bloquear.
- Si un WebSocket se cae, sus operaciones pendientes fallan con `ErrorCode::Transport`: vuelva a conectar.
