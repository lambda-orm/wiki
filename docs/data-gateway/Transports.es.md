# Transportes {#transports}

Un transporte es una vía de entrada al gateway: un protocolo en un puerto propio. El gateway tiene cinco, cuatro para
los datos y uno para el IDE; cada uno escucha solo cuando su puerto está configurado
([Configuración](Configuration.md#transports-and-ports)), y cada uno llega a todos los esquemas por su ruta. Abre los
que necesiten tus clientes: `http` para las aplicaciones, `mcpHttp` para los agentes de IA, `webSocket` para un proceso
que quiere una sola conexión y notificaciones, `management` solo donde se usa el [IDE](../ide/index.md).

| Transporte | Qué es | Rutas del esquema `iot/v1` | Rutas del gateway |
| --- | --- | --- | --- |
| [`http`](Rest.md) | API REST, OpenAPI 3 | `POST /iot/v1/execute`, `GET /iot/v1/entities`, … | `/ping`, `/health`, `/metrics`, `/version`, `/schemas`, `/transports`, `/openapi.json`, `/doc`, `/api-docs` |
| [`mcpHttp`](Mcp.md) | MCP para agentes de IA | `POST/GET/DELETE /iot/v1/mcp` (Streamable HTTP); `GET /iot/v1/sse` + `POST /iot/v1/messages?sessionId=` (HTTP+SSE) | `GET /status` |
| [`mcpWebSocket`](Mcp.md#mcpwebsocket) | MCP sobre WebSocket | upgrade en `/iot/v1/mcp` | `GET /status`, `/asyncapi`, `/asyncapi.json` |
| [`webSocket`](WebSocket.md) | API JSON-RPC con notificaciones | conexión a `ws://host:port/iot/v1` | conexión a la raíz: `general.*` y `gateway.schemas`; `/asyncapi`, `/asyncapi.json` |
| [`management`](#management) | la API del [IDE](../ide/index.md) | las mismas que `http`, para todos los esquemas | las de `http` (sin Swagger) y `/admin/…` |

- `{basePath}` (`transports.<t>.basePath`) va antes de cada ruta: con `basePath: /data-gateway`,
  `/data-gateway/iot/v1/execute` y `/data-gateway/schemas`.
- Con un único esquema en la raíz, sus rutas no tienen prefijo (`/execute`, `/mcp`, `ws://host:port/`).
- Un esquema que no está expuesto en un transporte (`schemas[].transports`) responde `404` en él. Un esquema que no está
  `ready` responde `503` con el motivo.
- Cada transporte autentica cada petición (o el upgrade de WebSocket) con la autenticación efectiva del
  esquema ([Seguridad](Security.md)).
- Todavía no disponibles: `server.keepAliveTimeout`, `trustedProxies`, el límite de tasa (`rateLimit`) y la compresión.
- **Ningún transporte responde CORS**: una aplicación web llama al gateway desde su propio backend, como
  hace el [IDE](../ide/index.md).

## Una página para probar cada uno {#pages}

Desde la 9.52.0. En un navegador, la raíz de un transporte (`{basePath}/`) es una página para probarlo, con la credencial escrita en ella, que queda
en su memoria:

| Transporte | Su página |
| --- | --- |
| `http` | Swagger UI, también los Server-Sent Events |
| `webSocket` | cada método con sus parámetros, un ejemplo y su respuesta; y las notificaciones |
| `mcpHttp`, `mcpWebSocket` | las tools, los resources y los prompts de cada esquema, ejecutados como lo hace un agente; con `?transport=sse`, por el HTTP+SSE de `mcpHttp` (`legacySse`) |

![La página del WebSocket](images/page-websocket.png)

![La página de MCP](images/page-mcp.png)

Solo para quien acepta `text/html`: un cliente o un health check recibe lo de siempre. **Abrir en el navegador** del
[IDE](../ide/Connections.md#tools) la abre con la credencial de su conexión (nunca en la URL). Donde el navegador no llega al gateway por el host de la conexión del
IDE y el puerto (Docker, Kubernetes, un ingress), indica dónde se ve cada transporte:

```yaml
transports:
  mcpHttp:
    port: 8081
    publicUrl: https://mcp.example.com   # con su base path, si tiene
```

## http {#http}

La API REST: todas las operaciones de λORM sobre un esquema (consultas, scripts, el esquema, stages), más las rutas del
gateway. JSON de entrada y de salida. Métodos y ejemplos en [API REST](Rest.md).

```yaml
transports:
  http:
    port: 8080
    basePath: /data-gateway   # optional
    trustedProxies: [ 10.0.0.0/8 ]   # not available yet: the balancer: its X-Forwarded-For gives the client's address
```

- `GET /doc` (y `/api-docs`, y `/` en un navegador) sirve Swagger UI con el documento OpenAPI, cuyos servidores son las
  rutas de los esquemas. Su botón **Authorize** pide la credencial según cómo estén configurados los esquemas: una API
  key en su header, un bearer token o un usuario y una contraseña. `GET /openapi.json` es el documento en sí.
- `/ping`, `/health`, `/metrics`, `/version`, `/schemas`, `/transports` y la documentación no necesitan credencial
  (probes de Kubernetes, Prometheus, un cliente que se orienta).
- Todavía no disponible: el límite de tasa (`rateLimit`, 600 peticiones por 30 s por defecto) se aplica a este transporte y a
  `mcpHttp`, por la dirección del cliente. Detrás de un balanceador todos los clientes compartirían su dirección:
  `trustedProxies` lista las direcciones o redes (CIDR) cuyo `X-Forwarded-For` se cree.
- Todavía no disponible: una respuesta desde `server.compression.threshold` (8 KB) va comprimida cuando la petición envía
  `Accept-Encoding` (`br`, si no `gzip`); `server.compression.enabled: false` lo desactiva. Lo mismo en `management`.
- `POST /execute` con `Accept: application/x-ndjson` lee [en streaming](Rest.md#streaming).
- `GET /transports` dice los transportes del gateway, para que un cliente (o el IDE) pueda encontrarlos:

```json
[
  { "name": "http", "port": 8080, "basePath": "", "page": "/", "docs": "/openapi.json" },
  { "name": "webSocket", "port": 8083, "basePath": "", "page": "/", "schemaPath": "/{schema}", "docs": "/asyncapi.json" },
  { "name": "mcpHttp", "port": 8081, "basePath": "", "page": "/", "schemaPath": "/{schema}/mcp" }
]
```

## mcpHttp {#mcphttp}

[Model Context Protocol](https://modelcontextprotocol.io) para agentes de IA: un servidor por esquema, con una herramienta por
operación. Véase [MCP](Mcp.md).

```yaml
transports:
  mcpHttp:
    port: 8081
    legacySse: true    # also the older HTTP+SSE transport, for older clients
    stateful: false    # sin estado: cualquier réplica responde cualquier petición (MCP con estado todavía no está disponible)
    trustedProxies: [ 10.0.0.0/8 ]   # not available yet: the balancer, for the rate limit by the client's address
```

| Ruta | Protocolo | Clientes |
| --- | --- | --- |
| `POST/GET/DELETE {basePath}/{schema}/mcp` | Streamable HTTP | Claude Code (`--transport http`), clientes actuales |
| `GET {basePath}/{schema}/sse` + `POST {basePath}/{schema}/messages?sessionId=<id>` | HTTP+SSE (obsoleto), con `legacySse: true` | clientes antiguos |
| `GET {basePath}/status` | el estado, los esquemas y las sesiones SSE abiertas | operaciones |

La credencial va en cada petición (Streamable HTTP) o en el `GET` y en cada `POST` (SSE). HTTP+SSE mantiene una
sesión en memoria: con varias réplicas necesita afinidad de sesión.

## mcpWebSocket {#mcpwebsocket}

Los mismos servidores MCP sobre WebSocket. **No es un transporte MCP estándar**: se ofrece para clientes y gateways
que lo soportan por su cuenta; la mayoría de los clientes usan `mcpHttp`.

```yaml
transports:
  mcpWebSocket:
    port: 8082
    maxConnections: 100
```

La conexión es un upgrade en `{basePath}/{schema}/mcp` con el subprotocolo `mcp`, autenticado en el handshake (sin
credencial responde `401` y cierra). Los mensajes son JSON-RPC 2.0 con los métodos de MCP (`initialize`, `ping`,
`tools/list`, `tools/call`, `resources/*`, …). `GET {basePath}/status` y `GET {basePath}/asyncapi` (el documento
AsyncAPI, en YAML; `/asyncapi.json`, en JSON) son HTTP simple.

## webSocket {#websocket}

Una API JSON-RPC 2.0 sobre una única conexión persistente, con las mismas operaciones que REST, más **notificaciones** que REST
no puede dar: el fin de una ejecución encolada y los cambios de estado del esquema. Véase [API WebSocket](WebSocket.md).

```yaml
transports:
  webSocket:
    port: 8083
    maxConnections: 100
```

- El upgrade se autentica con los mismos headers que REST. **Un navegador** no puede enviar headers en un WebSocket:
  ofrece los subprotocolos `lambdaorm` y `lambdaorm.headers.<base64url del JSON de los headers>` (por ejemplo de
  `{"X-Api-Key":"…"}`), y el gateway autentica con esos headers. La credencial viaja en la petición: fuera de una
  máquina local, usa `wss://`. El MCP sobre WebSocket los acepta de la misma forma.
- Cuando se elimina el esquema de una conexión (se va su carpeta), la conexión se cierra con el código `4404`.

## management {#management}

La API del [IDE](../ide/index.md), en su propio puerto para que un despliegue pueda dejarla fuera: un gateway de
producción cuyos esquemas vienen en sus volúmenes se despliega sin ella, sin administración y sin IDE.

```yaml
transports:
  management:
    port: 9090
    basePath: ''          # opcional
    # authentication: …   # como cualquier transporte; si no, la global (la que comprueba un login)
    trustedProxies: [ 172.30.0.0/16 ]   # todavía no disponible: el IDE: su X-Forwarded-For indica la dirección del navegador
    sessions:
      idleTimeout: 30m    # sin peticiones, una sesión termina
      maxLifetime: 12h    # tras el login, termina
      maxPerCredential: 0 # 0 = sin límite; por encima, un login cierra la más antigua de esa credencial
```

- **Las rutas de `http` para todos los esquemas**, diga lo que diga `orm.schemas[].transports` (consultas, scripts, el
  esquema, stages, `/whoami`, `/typings`, `/schemas`, `/transports`), con los mismos cuerpos y permisos, y la
  [administración](Admin.md) en `/admin/…`.
- **Las mismas credenciales y permisos** que los otros transportes, pero a través de una **sesión**: la credencial va
  solo en el login, y cada una de las demás peticiones lleva el token de la sesión ([abajo](#sessions)). Una
  credencial enviada directamente responde `401 SessionRequiredError`; `/health`, `/ping`, `/metrics`, `/schemas` y
  `/transports` no necesitan ninguna. Sin Swagger y sin límite de tasa.
- **Solo en una red interna:** escribe los esquemas y las variables de las conexiones y corre DDL. En un compose, sin
  `ports:`; en Kubernetes, un `Service` interno sin ingress. El IDE llega a él, y lo que se publica es el IDE.

### Sesiones {#sessions}

`management` funciona con sesiones, para que se sepa quién lo usa y se le pueda cortar el acceso:

| Método | Ruta | Hace | Permiso |
| --- | --- | --- | --- |
| `POST` | `/sessions` | el **login**: la credencial en sus headers habituales → `201 { id, token, credential, permissions, createdAt, idleTimeoutMs, expiresAt }` | cualquier credencial válida |
| `GET` / `DELETE` | `/sessions/current` | la sesión del token / el **logout** | la sesión |
| `POST` | `/sessions/current/renew` | sigue con la sesión con una credencial nueva del mismo usuario, en sus cabeceras habituales (un JWT renovado en su proveedor) | la sesión |
| `PUT` | `/sessions/current/schemas/{schema}` | el rol y el stage con que trabaja en un esquema, `{ view, stage }` (`{}` los olvida), para todo lo que la sesión le pide ([Seguridad](Security.md#choice)) | uno de sus roles (otro, `403`) |
| `GET` | `/sessions` | las sesiones del mismo usuario; con `?all=true`, todas | `all` necesita `session.admin` |
| `DELETE` | `/sessions/{id}` | revoca una sesión | la propia, o `session.admin` |
| `DELETE` | `/sessions?credential={name}` | revoca todas las sesiones de un usuario (`&except=current`: cerrar las otras) | la propia, o `session.admin` |

```sh
# the login, with the credential as any transport takes it
curl -X POST http://data-gateway:9090/sessions -H "X-Api-Key: $MODELER_KEY"
# {"id":"…","token":"…","credential":"modeler","permissions":["schema.admin",…],"createdAt":"…","idleTimeoutMs":1800000,"expiresAt":"…"}

# every other request, with the token
curl http://data-gateway:9090/admin/workspaces -H "X-Data-Gateway-Session: $TOKEN"
curl -X PUT http://data-gateway:9090/sessions/current/schemas/shop -H "X-Data-Gateway-Session: $TOKEN" \
  -H "Content-Type: application/json" -d '{"view": "shop.modeler", "stage": "default"}'
curl -X DELETE http://data-gateway:9090/sessions/current -H "X-Data-Gateway-Session: $TOKEN"   # the logout
```

- El token va en `X-Data-Gateway-Session`. Solo se guarda el hash del token, en
  `<orm.workspacePath>/.data-gateway/state.sqlite`, compartido por las réplicas sobre ese volumen (sin ruta de
  workspace, o con `sessions.store: memory`, en la memoria de la réplica).
- El cuerpo del login puede decir quién es el cliente (`{ "client": { "app", "version", "kind" } }`), que se muestra en
  las listas.
- Una sesión termina tras `idleTimeout` sin peticiones o `maxLifetime` después del login: `401 SessionExpiredError`.
  Una revocada responde `401 SessionRevokedError`, con quién la revocó y cuándo.
- Una sesión listada tiene su credencial, la dirección y el cliente (el IDE, su versión, web o escritorio), cuándo se
  usó por última vez y cuándo termina, si está **conectada** ahora y qué está mirando. Nunca su token.
- **El WebSocket de eventos**, `ws://…/events`, con la sesión en el upgrade (`X-Data-Gateway-Session`, o el
  subprotocolo `lambdaorm.session.<token>` desde un navegador): envía `session.revoked` (y cierra con `4401`),
  `session.expiring` (2 minutos antes del fin de su vida), `schema.statusChanged` y `workspace.changed`. Una sesión con
  su socket abierto está *conectada*; revocarla, en cualquier réplica, cierra su socket.
- Cada login, logout, expiración y revocación deja una línea de [auditoría](Security.md#audit).
- Los transportes de datos no cambian: reciben la credencial en cada petición.
