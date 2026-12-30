# Conexión {#connection}

`gateway.Connect(ctx, connection, options...)` se conecta a **un esquema** de un Data Gateway y da un `*Client`. El
`ctx` limita solo la apertura; cada operación recibe su propio `context.Context`. Un `*Client` se puede usar desde
varias goroutines a la vez: abra uno y compártalo.

```go
gw, err := gateway.Connect(ctx, "http://localhost:8080/northwind", gateway.WithAPIKey(os.Getenv("GATEWAY_KEY")))
if err != nil {
	return err
}
defer gw.Close()
```

## La cadena de conexión {#connection-string}

El esquema de la URL elige el transporte:

| Cadena de conexión | Transporte | `gw.Transport()` |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`transports.http`) | `gateway.TransportHTTP` (`http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket (`transports.webSocket`), con notificaciones | `gateway.TransportWebSocket` (`ws`) |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) | `gateway.TransportMCPHTTP` (`mcp+http`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, el antiguo | `gateway.TransportMCPSSE` (`mcp+sse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP sobre WebSocket, no estándar | `gateway.TransportMCPWebSocket` (`mcp+ws`) |

- El **path** es la ruta del esquema (`iot/v1`, después del `basePath` del gateway si tiene uno). Una URL sin esquema
  (`http://localhost:8080`) es una conexión a la raíz del gateway: `General.Schemas` lista sus esquemas.
- La URL puede llevar `?timeout=<ms>` y `?stage=<stage>`; cualquier otro parámetro es un error.
- **Una credencial en la URL es un error**: `user:pass@`, `?apiKey=`, `?token=`, `?password=`… La credencial va en las
  opciones, o en el entorno.
- `Connect(ctx, "")` toma la URL de `DATA_GATEWAY_URL`.

Cómo elegir: **REST** es el predeterminado, sin estado y fácil de poner detrás de un balanceador; **WebSocket** mantiene
una conexión para muchas peticiones pequeñas (y es el previsto para las notificaciones); **MCP** es el
protocolo de los agentes de IA: el cliente también lo habla, así que un programa puede llamar a las mismas herramientas
que ve un agente. Cada operación de esta sección funciona igual en los tres, salvo donde una página diga otra cosa
([Transportes](../../data-gateway/Transports.md)).

## Autenticación {#authentication}

| Opción | Entorno | Se envía como |
| --- | --- | --- |
| `WithAPIKey(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>` |
| `WithAPIKeyHeader(header)` | | la cabecera de la API key, cuando el gateway usa otra |
| `WithToken(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `WithTokenFunc(f)` | | `Authorization: Bearer <f(ctx)>`, pedido en cada petición (y al abrir un WebSocket) |
| `WithBasic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic` (un gateway con autenticación local de tipo `basic`) |

- Una opción dada gana a su variable de entorno.
- Un token (fijo o de `WithTokenFunc`) va antes que el usuario y la contraseña: con ambos, no se envía `Basic`.
- Un usuario con dos puntos (`:`) es un error.
- Qué credencial acepta el gateway, y qué puede hacer cada rol: [Seguridad](../../data-gateway/Security.md).

```go
// una API key en otra cabecera
gw, err := gateway.Connect(ctx, "http://localhost:8080/northwind",
	gateway.WithAPIKey(os.Getenv("GATEWAY_KEY")), gateway.WithAPIKeyHeader("X-Northwind-Key"))

// un usuario del gateway y su contraseña
gw, err := gateway.Connect(ctx, "https://gw.example.com/northwind", gateway.WithBasic("ana", os.Getenv("ANA_PASSWORD")))
```

### Tokens de un proveedor de identidad (JWT / OIDC) {#oidc}

Con un gateway que valida los tokens de un proveedor de identidad ([JWT / OIDC](../../data-gateway/Security.md#jwt)),
`WithTokenFunc` pide el token cuando hace falta, así que siempre se envía el token que la biblioteca de su proveedor
haya renovado. El cliente no tiene un flujo OIDC propio: la función da el token.

```go
gw, err := gateway.Connect(ctx, "https://gw.example.com/northwind",
	gateway.WithTokenFunc(func(ctx context.Context) (string, error) {
		token, err := tokenSource.Token() // p. ej. un oauth2.TokenSource de su proveedor
		if err != nil {
			return "", err
		}
		return token.AccessToken, nil
	}))
```

Por WebSocket el token se pide una vez, al abrir el socket.

## Opciones {#options}

| Opción | Predeterminado | |
| --- | --- | --- |
| `WithTimeout(d)` | 30 s (`gateway.DefaultTimeout`), o `?timeout=<ms>` | cuánto puede durar cada operación antes de fallar con el código `timeout`; el `ctx` de la llamada puede terminarla antes |
| `WithStage(stage)` | `?stage=` de la URL | el stage de cada consulta, salvo que sus opciones digan otro |
| `WithHeader(name, value)` | | cualquier otra cabecera, en cada petición (y en el handshake de un WebSocket) |
| `WithTraceparent(f)` | el span de OpenTelemetry en el `ctx` | el contexto W3C de la traza de cada petición ([abajo](#traceparent)) |
| `WithTruncatedRows()` | | MCP: una lista cortada en `mcp.maxRows` da sus filas cortadas (`{ rows, truncated, … }`) en lugar del error `truncated` |
| `WithHTTPClient(client)` | uno compartido por todas las conexiones | (0.14.0) un `http.Client` del programa: su proxy, sus certificados o su pool. Su `Timeout` es de la respuesta entera, también de un stream: use `WithTimeout` |

### Stage, vista y contexto {#stage-view-context}

El stage, la vista (la `view.role` con la que trabaja el usuario) y el contexto de una petición van en las opciones de
cada consulta, `*gateway.QueryOptions`; la conexión da solo un stage predeterminado.

```go
rows, err := gw.Execute(ctx, "Orders.filter(p => p.customerId == id)", map[string]any{"id": "ALFKI"},
	&gateway.QueryOptions{Stage: "default", View: "shop.reader", Context: map[string]any{"tenant": "north"}})
```

- `Stage`: vacío, el de `WithStage` (o `?stage=`), si no el predeterminado del rol.
- `View`: una de las vistas del esquema que la credencial puede usar (`gw.Schema.Views(ctx)`); vacío, la primera.
- `Context`: solo las claves que el esquema deja elegir al cliente ([el contexto](../../data-gateway/Security.md#context)).

Los repositorios (`RepositoryOptions{Stage, View}`) y las transacciones (`TransactionOptions{Stage, View}`) también los
reciben. Todas las opciones de una consulta: [Consultas](Queries.md#options).

### La traza de cada petición {#traceparent}

`WithTraceparent(func(ctx context.Context) string)` da el `traceparent` W3C de cada petición, leído del `ctx` de la
operación; el gateway (≥ 9.6) continúa la traza, y su log y su `traceresponse` llevan su id. Por HTTP (REST, MCP) va en
la cabecera `traceparent`; por un WebSocket, en el `params._meta.traceparent` de cada mensaje. `""` es ninguna, y una
traza nunca hace fallar una petición. **Con OpenTelemetry no se escribe nada**: sin `WithTraceparent`, el cliente envía
el span de OpenTelemetry del `ctx` de cada operación (`gateway.ActiveTraceparent(ctx)`), así los spans del gateway
quedan bajo los de la aplicación: pase el `ctx` del span.

## La dirección de management {#management}

La conexión de esta página es a un puerto de datos (`http`, `webSocket`, `mcpHttp`). La administración del gateway
(workspaces, `lambdaORM.yaml`, `push`, `pull`, `build`…) está en otro puerto, `management`, con sus propias sesiones:
el paquete `admin` se conecta a él con `admin.New("http://localhost:9090")` ([Administración](Admin.md)).

## Ciclo de vida {#lifecycle}

- `Connect` abre el transporte: para REST solo comprueba la URL; para WebSocket abre el socket; para MCP abre la sesión
  de MCP (`initialize`). Un fallo ahí es el código `transport` (o `unauthorized`).
- `gw.Close()` cierra el socket o la sesión de MCP. Llámelo una vez, cuando el programa termina (`defer gw.Close()`).
- Un `*Client` sirve a todas las goroutines. Un WebSocket lleva las peticiones de todas por un socket; los listeners de
  `On` y `Subscribe` se ejecutan en la goroutine que lo lee, y no deben bloquear.
- Por `http(s)://` mantiene hasta 256 conexiones libres por gateway (desde la 0.14.0), así muchas llamadas a la vez las reutilizan.
- Si un WebSocket se cae, sus operaciones pendientes fallan con el código `transport`: vuelva a conectar.
