# Conexión {#connection}

`GatewayClient.ConnectAsync(connection, options, cancel)` se conecta a un schema de un gateway y da un
`GatewayClient`: se puede usar desde varios hilos y se cierra con `await using` (`DisposeAsync`).

```csharp
using LambdaOrm.DataGateway;

await using var gw = await GatewayClient.ConnectAsync("http://localhost:8080/northwind",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("GATEWAY_KEY") });
```

Con `null` como cadena de conexión, el cliente toma `DATA_GATEWAY_URL`; sin ninguna de las dos, `ConnectAsync` falla
con `ErrorCode.Invalid`.

## La cadena de conexión {#string}

El esquema elige el transporte:

| Cadena de conexión | Transporte (`Transport`) | Puerto del gateway |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`Transport.Http`) | `transports.http` |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket (`Transport.WebSocket`) | `transports.webSocket` |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`Transport.McpHttp`) | `transports.mcpHttp` |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, el antiguo (`Transport.McpSse`) | del gateway de Node |
| `mcp+ws://…`, `mcp+wss://…` | MCP sobre WebSocket, no estándar (`Transport.McpWebSocket`) | del gateway de Node |

El gateway en Rust sirve REST, WebSocket y MCP Streamable HTTP ([Transportes](../../data-gateway/Transports.md));
`mcp+sse` y `mcp+ws` son para un gateway de Node.

- El path es la **ruta del schema** (`northwind`, `iot/v1`, después de un `basePath` si el gateway tiene uno). Un
  gateway que sirve un schema en su raíz toma `http://localhost:8080/`.
- La URL puede llevar `?timeout=<ms>` y `?stage=<stage>`. Cualquier otra opción es un error.
- Una credencial en la URL (`user:pass@`, `?apiKey=`, `?token=`) es un error: va en las opciones o en el entorno.

`gw.Transport` dice el transporte de una conexión; `gw.Transport.Text()` da su nombre como lo escriben los otros
clientes (`http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`).

## Qué transporte {#choose}

| | REST | WebSocket | MCP |
| --- | --- | --- | --- |
| Consultas, scripts, consultas con nombre, el schema, los stages | sí | sí | sí |
| [Transacciones interactivas](Transactions.md) | sí | sí | sí |
| [Lecturas en streaming](Streams.md) | sí (NDJSON) | sí (`query.stream`) | no: `Unsupported` |
| `General.SchemasAsync()` | sí | sí | no |
| Una lista grande | entera | entera | cortada en `mcp.maxRows`: `Truncated` |
| Conexión | una petición por operación | un socket para todas las operaciones | un POST de JSON-RPC por operación |

REST es la elección por defecto. WebSocket mantiene una conexión abierta, útil para muchas operaciones pequeñas. MCP es
el transporte de los agentes de IA: el cliente puede usarlo, pero una lista se corta en el `mcp.maxRows` del gateway
(ver `TruncatedRows` más abajo).

## La credencial {#auth}

| `GatewayOptions` | Entorno | Se envía como |
| --- | --- | --- |
| `ApiKey` | `DATA_GATEWAY_API_KEY` | `X-Api-Key`, o el header de `ApiKeyHeader` cuando el gateway usa otro |
| `Token` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `TokenProvider` | | `Authorization: Bearer <token>`, pedido en cada petición y al abrir un WebSocket |
| `User`, `Password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic`; un token va antes que ellos |

Las opciones ganan al entorno. Un token (`Token` o `TokenProvider`) deja fuera `User` y `Password`; un
`TokenProvider` reemplaza a `Token`. Un usuario con dos puntos es un error. Cómo comprueba el gateway cada uno:
[Seguridad](../../data-gateway/Security.md#authentication).

**Una API key** (una clave de un usuario del gateway):

```csharp
await using var gw = await GatewayClient.ConnectAsync("http://localhost:8080/northwind",
    new GatewayOptions { ApiKey = "backend-demo-key" });
```

**Un usuario y su contraseña** (un gateway con la autenticación local de tipo `basic`):

```csharp
var options = new GatewayOptions { User = "ana", Password = Environment.GetEnvironmentVariable("ANA_PASSWORD") };
```

**Un token (JWT)** de un proveedor de identidad ([JWT](../../data-gateway/Security.md#jwt)). Uno fijo con `Token`; uno
que vence con `TokenProvider`, un `Func<CancellationToken, Task<string>>` que el cliente pide antes de cada petición,
así puede dar el token renovado. El cliente no tiene un flujo OIDC propio: el proveedor es tuyo (MSAL,
IdentityModel…).

```csharp
var options = new GatewayOptions
{
    TokenProvider = async cancel => await tokens.GetAccessTokenAsync(cancel),   // your code
};
```

## Las otras opciones {#options}

| `GatewayOptions` | Por defecto | |
| --- | --- | --- |
| `Timeout` | 30 s, o `?timeout=<ms>` | cuánto puede tardar cada operación: pasado, `ErrorCode.Timeout` |
| `Stage` | `?stage=` de la URL | el stage de toda consulta, salvo que sus opciones digan otro |
| `Headers` | | cualquier otro header de cada petición (y del handshake de un WebSocket) |
| `Traceparent` | | un `Func<string?>`: el contexto W3C de la traza de cada petición |
| `TruncatedRows` | `false` | MCP: una lista cortada en `mcp.maxRows` da sus filas cortadas en vez del error `Truncated` |
| `HttpClient` | uno de la conexión | el `HttpClient` de REST y de MCP sobre HTTP |

`GatewayOptions.DefaultTimeout` son los 30 s. Cada operación además recibe un `CancellationToken`: una cancelación
tuya la termina antes del timeout y sigue siendo una `OperationCanceledException`.

La **view** (el rol que ven las consultas) y el **contexto** van con cada consulta, en sus `QueryOptions` (`View`,
`Context`), o con un repositorio o una transacción: [Consultas](Queries.md#options) y
[el rol y el stage](../../data-gateway/Security.md#choice).

### La traza {#trace}

El gateway (≥ 9.6) continúa la traza de quien llama: su log y su `traceresponse` llevan el mismo id de traza. El
cliente pide `Traceparent` en cada petición y lo envía en el header `traceparent` sobre HTTP (REST y MCP, y el
handshake de un WebSocket), y en `params._meta.traceparent` de cada mensaje sobre un WebSocket. Null, vacío o una
excepción no envían nada: una traza nunca hace fallar una petición. Con `System.Diagnostics.Activity` (OpenTelemetry
.NET también está sobre él) no hace falta ninguna dependencia:

```csharp
using System.Diagnostics;

var options = new GatewayOptions
{
    Traceparent = () => Activity.Current is { IdFormat: ActivityIdFormat.W3C } a ? a.Id : null,
};
```

### Tu propio HttpClient {#httpclient}

Por defecto el cliente crea un `HttpClient` que pide sus respuestas comprimidas (`gzip`, `br`) y las descomprime: un
gateway que comprime (el de Node con `server.compression`; el gateway en Rust todavía no) envía un resultado grande
varias veces más chico. Uno dado en `HttpClient` se usa tal cual (pon su `AutomaticDecompression` si quieres lo
mismo), por ejemplo uno de `IHttpClientFactory`:

```csharp
var options = new GatewayOptions { ApiKey = key, HttpClient = factory.CreateClient("gateway") };
```

## La raíz del gateway {#root}

Una conexión sin la ruta de un schema (`http://localhost:8080`) llega al gateway mismo: `General.SchemasAsync()` lista
sus schemas y su estado (REST y WebSocket).

```csharp
await using var root = await GatewayClient.ConnectAsync("http://localhost:8080", new GatewayOptions { ApiKey = key });
foreach (var s in await root.General.SchemasAsync()) Console.WriteLine($"{s.Path} {s.Status}");
```

## El puerto de management {#management}

`GatewayClient` va a los puertos de datos. El puerto `management` (la API de `dgw` y del IDE) es otro cliente,
`AdminClient`, con su propia dirección: `new AdminClient("http://localhost:9292")` ([Administración](Admin.md)).

## Ciclo de vida {#lifecycle}

- Un `GatewayClient` por gateway y schema, compartido por toda la aplicación (regístralo como singleton): se puede usar
  desde varios hilos.
- `await using` (o `DisposeAsync()`) cierra el socket de un WebSocket, o la sesión de MCP.
- Sobre un WebSocket, los listeners de `On` y `SubscribeAsync` corren en el hilo que lee el socket: no deben bloquear
  ([Streams y archivos](Streams.md#notifications)).
- El cliente no reintenta: una operación que falla lanza una `GatewayException` ([Errores](Errors.md#retries)).
