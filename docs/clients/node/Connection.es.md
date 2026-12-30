# Conexión {#connection}

`connect(connection?, options?)` abre una conexión a un esquema de un gateway y da un `DataGatewayClient`. El esquema
de la cadena de conexión elige el transporte; la credencial y lo demás van en las opciones, o en el entorno, nunca en
la URL.

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('http://localhost:8080/', { apiKey: process.env.GATEWAY_KEY })
console.log(gateway.transportName)   // http
// … las consultas
await gateway.close()
```

## La cadena de conexión {#connection-string}

`<scheme>://host[:port][/basePath]/<schema>[?timeout=<ms>&stage=<stage>]`

| Esquema | Transporte | Puerto del gateway |
| --- | --- | --- |
| `http://`, `https://` | REST | `transports.http` |
| `ws://`, `wss://` | JSON-RPC 2.0 sobre WebSocket | `transports.webSocket` |
| `mcp+http://`, `mcp+https://` | MCP Streamable HTTP | `transports.mcpHttp` |
| `mcp+sse://`, `mcp+sses://` | MCP HTTP+SSE, el antiguo | `transports.mcpHttp` (con `legacySse`) |
| `mcp+ws://`, `mcp+wss://` | MCP sobre WebSocket (no estándar) | `transports.mcpWebSocket` |

- **La ruta** es la ruta del esquema (`northwind`, `iot/v1`), después del `basePath` del gateway si tiene uno. Un
  gateway que sirve un esquema en su raíz toma `http://localhost:8080/`. Una conexión a la raíz de un gateway con
  varios esquemas puede igualmente llamar a `general.schemas()`, `general.version()` y `general.health()`.
- **`?timeout=<ms>`** y **`?stage=<stage>`** son los únicos parámetros: cualquier otro es un error (`unknown option of
  the connection string`). Las opciones de `connect` tienen prioridad sobre ellos.
- **Una credencial en la URL es un error**: `user:password@`, `?apiKey=`, `?token=`, `?password=`… La cadena de
  conexión puede registrarse o mostrarse; la credencial no.
- Sin cadena de conexión, `connect()` toma `DATA_GATEWAY_URL`; sin ninguna de las dos, lanza un error.

`parseConnection(connection, options?, env?)` da lo que `connect` usaría (el transporte, la URL, las cabeceras, el
timeout, el stage) sin conectar: útil para comprobar una configuración en un test.

## Elegir un transporte {#transports}

La API es la misma en todos los transportes; lo que cambia es lo que cada uno puede hacer:

| | REST `http://` | WebSocket `ws://` | MCP `mcp+http://`, `mcp+sse://`, `mcp+ws://` |
| --- | --- | --- | --- |
| `execute`, scripts, consultas con nombre, plan, metadatos, esquema, stages | sí | sí | sí |
| `stream()` | sí (NDJSON) | sí (`query.stream`) | no: `unsupported` |
| Transacciones interactivas | sí | sí | sí |
| `whoami()`, `typings()`, `queries()` | sí | gateway ≥ 9.6 | gateway ≥ 9.6 |
| `general.schemas()`, `files` | sí | sí | no: `unsupported` |
| Notificaciones, `on()`, `subscribe()` | no | sí | no |
| Una lista de más de `mcp.maxRows` filas | entera | entera | cortada: el error `truncated` |
| Conexión | una petición por operación | un socket, abierto por `connect` | `initialize` de MCP, enviado por `connect` |

- **REST** es la elección por defecto: sin estado, todo proxy y balanceador lo entiende, y `connect` no envía nada (la
  primera petición es la primera operación).
- **WebSocket** mantiene una conexión: menos sobrecarga para muchas consultas pequeñas, y su transacción pertenece a la
  conexión. `connect` abre el socket y falla si el gateway lo rechaza.
- **MCP** es el transporte de los agentes de IA: las mismas herramientas que ve un agente
  ([MCP](../../data-gateway/Mcp.md)). Un programa lo usa cuando el gateway solo publica MCP. Una lista cortada en
  `mcp.maxRows` es un error por defecto (ver `onTruncated`), así un programa nunca recibe datos incompletos sin saberlo.

## La credencial {#authentication}

Cuál acepta el gateway lo dice su [autenticación](../../data-gateway/Security.md#authentication). El cliente envía
una de estas:

**Una API key**, como la cabecera `X-Api-Key`, o la que diga `apiKeyHeader`:

```ts
const gateway = await connect('http://localhost:8080/', { apiKey: process.env.GATEWAY_KEY })
const other = await connect('http://localhost:8080/', { apiKey: key, apiKeyHeader: 'X-Shop-Key' })
```

**Un token** (un JWT de un proveedor de identidad: [JWT / OIDC](../../data-gateway/Security.md#jwt)), como
`Authorization: Bearer <token>`. Una función lo da cuando hace falta: en cada petición de REST y de MCP sobre HTTP, y
al abrir un WebSocket, así un token que vence puede renovarse. El cliente no tiene un flujo OIDC propio: la función se
lo pide a la librería del proveedor de identidad.

```ts
const gateway = await connect('https://gateway.example.com/shop', {
	token: async () => (await idp.getAccessToken()).value   // pedido en cada petición
})
```

**Un usuario y su contraseña**, como `Authorization: Basic` (un gateway con la autenticación `local` de `type: basic`).
El usuario no puede tener dos puntos; un usuario sin su contraseña es un error. Cuando también hay un token, va el
token y no el usuario.

```ts
const gateway = await connect('http://localhost:8080/', { user: 'basic-reader', password: process.env.GATEWAY_PASSWORD })
```

Lo mismo desde el entorno, que es la forma de dejarlos fuera del código:

| Opción | Entorno |
| --- | --- |
| — | `DATA_GATEWAY_URL`: la cadena de conexión cuando `connect()` no recibe ninguna |
| `apiKey` | `DATA_GATEWAY_API_KEY` |
| `token` | `DATA_GATEWAY_TOKEN` |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` |

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

```ts
const gateway = await connect()   // DATA_GATEWAY_URL y DATA_GATEWAY_API_KEY
```

`whoami()` dice quién es la credencial para el gateway: `{ name, permissions, schema, scripts }`.

## Las opciones {#options}

`ConnectOptions`, todas opcionales:

| Opción | Por defecto | |
| --- | --- | --- |
| `apiKey` | `DATA_GATEWAY_API_KEY` | la API key |
| `apiKeyHeader` | `X-Api-Key` | la cabecera de la API key, cuando el gateway usa otra |
| `token` | `DATA_GATEWAY_TOKEN` | un token, o una función que lo da (`() => string \| Promise<string>`) |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | un usuario del gateway y su contraseña (Basic) |
| `headers` | | cualquier otra cabecera de cada petición (y del handshake de un WebSocket) |
| `timeout` | `?timeout=`, o 30000 | los milisegundos que puede tardar una operación antes de fallar con el código `timeout` |
| `stage` | `?stage=` | el stage de cada consulta, salvo que las opciones de la consulta digan otro |
| `onTruncated` | `'error'` | MCP: una lista cortada en `mcp.maxRows` es el error `truncated`; `'return'` da el resultado cortado, `{ rows, truncated, … }` |
| `traceparent` | el span activo de OpenTelemetry | una función que da el contexto W3C de la traza de cada petición ([la traza](#trace)) |

El **stage** y la **view** (el rol del usuario) de cada consulta van también en sus opciones
([Consultas](Queries.md#options)); un stage en `connect` es el valor por defecto de cada consulta, de un script, de una
transacción y de un repositorio.

El **timeout** es por operación: una petición de REST o MCP, un mensaje de un WebSocket, la apertura de un WebSocket.
Para un stream es la espera de sus primeras filas, no de toda la lectura.

## La traza {#trace}

`traceparent` es una función que el cliente pide en cada petición, en el contexto de quien llama. Su valor (W3C Trace
Context) va en la cabecera `traceparent` sobre HTTP (REST, MCP, el handshake de un WebSocket) y en
`params._meta.traceparent` de cada mensaje sobre un WebSocket. El gateway (≥ 9.6) continúa la traza, y su log lleva su
trace id. Cuando la función no da nada, o lanza un error, no se envía nada: una traza nunca hace fallar una petición.

**Con OpenTelemetry no se escribe nada**: sin `traceparent`, el cliente envía el del span activo cuando
`@opentelemetry/api` está instalado (una peer dependency opcional, la del SDK de la aplicación), así los spans del
gateway quedan bajo los de la aplicación. `activeTraceparent()` lo da; una función que no da nada (`() => undefined`) no
envía ninguno.

## La dirección de management {#management}

Un `DataGatewayClient` llega a los puertos de datos del gateway (`http`, `webSocket`, `mcpHttp`). El puerto
`management` (los workspaces, el `lambdaORM.yaml`, los comandos de λORM) tiene un cliente propio, con su propia
sesión: `createAdmin('http://localhost:9090')` ([Administración](Admin.md)).

## Ciclo de vida {#lifecycle}

- **Una conexión para la aplicación**, abierta una vez y compartida: un `DataGatewayClient` puede ejecutar muchas
  operaciones a la vez, en cualquier transporte. El [primer programa](index.md#step-by-step) la abre la primera vez que
  hace falta.
- **Por `http(s)://` las llamadas mantienen abiertas sus conexiones** (`node:http`, desde la 0.14.0). Siguen yendo por `fetch` para un
  stream, para seguir una redirección, con `NODE_USE_ENV_PROXY`, y cuando el programa cambió `fetch` o su dispatcher (un proxy, sus
  certificados, un mock de los tests). Una instrumentación de OpenTelemetry las ve como llamadas de `http`.
- **`close()`** la termina: cierra el socket de un WebSocket, y termina la sesión de MCP cuando el servidor guardó una
  (REST no retiene nada). Ciérrela cuando la aplicación termina.
- **Un WebSocket que se cierra no se vuelve a abrir**: las operaciones fallan con el código `transport` (`the
  connection was closed`), y también las que estaban esperando. La aplicación vuelve a conectar:

```ts
import { connect, DataGatewayClient, GatewayError } from '@lambdaorm/data-gateway-client-node'

let client: Promise<DataGatewayClient> | undefined

export const gateway = (): Promise<DataGatewayClient> =>
	(client ??= connect('ws://localhost:8083/', { apiKey: process.env.GATEWAY_KEY }).catch(error => { client = undefined; throw error }))

export const execute = async <T>(query: string, data?: unknown): Promise<T> => {
	try {
		return await (await gateway()).execute<T>(query, data)
	} catch (error) {
		if (error instanceof GatewayError && error.code === 'transport') client = undefined   // la próxima llamada vuelve a conectar
		throw error
	}
}
```

- `transportName` dice el transporte de la conexión: `http`, `ws`, `mcp+http`, `mcp+sse` o `mcp+ws`.
