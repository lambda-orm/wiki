# Conexión {#connection}

`connect(connection, …)` se conecta a un schema de un gateway y da un `Client`: un context manager que cierra la
conexión, que se puede usar desde varios hilos.

```python
import os
from lambdaorm_gateway import connect

with connect("http://localhost:8080/northwind", api_key=os.environ["GATEWAY_KEY"]) as gw:
    print(gw.general.ping())
```

Sin cadena de conexión, `connect()` toma `DATA_GATEWAY_URL`. Una cadena de conexión mal escrita lanza `ValueError`; una
conexión que falla (un WebSocket que no abre, el `initialize` de MCP), `GatewayError`.

## La cadena de conexión {#string}

El esquema elige el transporte:

| Cadena de conexión | Transporte (`Transport`) | Puerto del gateway |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`Transport.HTTP`) | `transports.http` |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket (`Transport.WEBSOCKET`) | `transports.webSocket` |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`Transport.MCP_HTTP`) | `transports.mcpHttp` |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, el antiguo (`Transport.MCP_SSE`) | `transports.mcpHttp` (con `legacySse`) |
| `mcp+ws://…`, `mcp+wss://…` | MCP sobre WebSocket, no estándar (`Transport.MCP_WEBSOCKET`) | `transports.mcpWebSocket` |

El gateway sirve los cinco ([Transportes](../../data-gateway/Transports.md)); `mcp+sse` y `mcp+ws` desde la 9.8.

- El path es la **ruta del schema** (`northwind`, `iot/v1`, después de un `basePath` si el gateway tiene uno). Un
  gateway que sirve un schema en su raíz toma `http://localhost:8080/`.
- La URL puede llevar `?timeout=<ms>` y `?stage=<stage>`. Cualquier otra opción es un error.
- Una credencial en la URL (`user:pass@`, `?apiKey=`, `?token=`) es un error: va en los argumentos de `connect` o en
  el entorno.

`gw.transport` dice el transporte de una conexión: un `Transport`, un enum `str` cuyo valor es su nombre como lo
escriben los otros clientes (`http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`).

## Qué transporte {#choose}

| | REST | WebSocket | MCP |
| --- | --- | --- | --- |
| Consultas, scripts, consultas con nombre, procedimientos, el schema, los stages | sí | sí | sí |
| [Transacciones interactivas](Transactions.md) | sí | sí | sí |
| [Lecturas en streaming](Streams.md) | sí (NDJSON) | sí (`query.stream`) | no: `UNSUPPORTED` |
| `general.schemas()` | sí | sí | no |
| Una lista grande | entera | entera | cortada en `mcp.maxRows`: `TRUNCATED` |
| Conexión | una petición por operación | un socket para todas las operaciones | un POST de JSON-RPC por operación |

REST es la elección por defecto. WebSocket mantiene una conexión abierta, útil para muchas operaciones pequeñas. MCP es
el transporte de los agentes de IA: el cliente puede usarlo, pero una lista se corta en el `mcp.maxRows` del gateway
(ver `truncated_rows` más abajo).

## La credencial {#auth}

| `connect(…)` | Entorno | Se envía como |
| --- | --- | --- |
| `api_key=` | `DATA_GATEWAY_API_KEY` | `X-Api-Key`, o el header de `api_key_header=` cuando el gateway usa otro |
| `token=` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `token_fn=` | | `Authorization: Bearer <token>`: una función sin argumentos a la que se le pide el token en cada petición y al abrir un WebSocket |
| `basic=(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic`; un token va antes que ellos |

Un argumento dado gana al entorno; `api_key=None`, `token=None` o `basic=None` dejan fuera también esa variable del
entorno. Un token (`token` o `token_fn`) deja fuera el usuario y la contraseña; un `token_fn` reemplaza a `token`. Un
usuario con dos puntos es un error. Cómo comprueba el gateway cada uno:
[Seguridad](../../data-gateway/Security.md#authentication).

**Una API key** (una clave de un usuario del gateway):

```python
gw = connect("http://localhost:8080/northwind", api_key="backend-demo-key")
```

**Un usuario y su contraseña** (un gateway con la autenticación local de tipo `basic`):

```python
gw = connect("http://localhost:8080/northwind", basic=("ana", os.environ["ANA_PASSWORD"]))
```

**Un token (JWT)** de un proveedor de identidad ([JWT](../../data-gateway/Security.md#jwt)). Uno fijo con `token=`; uno
que vence con `token_fn=`, pedido antes de cada petición, así puede dar el token renovado. El cliente no tiene un
flujo OIDC propio: el proveedor es tuyo (Authlib, MSAL, google-auth…).

```python
gw = connect("https://gateway.example.com/northwind", token_fn=lambda: tokens.access_token())   # your code
```

## Los otros argumentos {#options}

| `connect(…)` | Por defecto | |
| --- | --- | --- |
| `timeout=` | 30 s (`DEFAULT_TIMEOUT`), o `?timeout=<ms>` | los segundos que puede tardar cada operación: pasados, el código `TIMEOUT` |
| `stage=` | `?stage=` de la URL | el stage de toda consulta, salvo que sus opciones digan otro |
| `headers=` | | cualquier otro header de cada petición (y del handshake de un WebSocket) |
| `traceparent=` | el span activo de OpenTelemetry | una función que da el contexto W3C de la traza de cada petición; `""` para ninguno |
| `truncated_rows=True` | `False` | MCP: una lista cortada en `mcp.maxRows` da sus filas cortadas (`{ rows, truncated, … }`) en vez del error `TRUNCATED` |

La **view** (el rol que ven las consultas) y el **contexto** van con cada consulta, en sus opciones
(`QueryOptions(view=…, context=…)`), o con un repositorio o una transacción: [Consultas](Queries.md#options) y
[el rol y el stage](../../data-gateway/Security.md#choice).

### La traza {#trace}

El gateway (≥ 9.6) continúa la traza de quien llama: su log y su `traceresponse` llevan el mismo id de traza. El
cliente pide `traceparent()` en cada petición y lo envía en el header `traceparent` sobre HTTP (REST y MCP, y el
handshake de un WebSocket), y en `params._meta.traceparent` de cada mensaje sobre un WebSocket. Una traza nunca hace
fallar una petición. **Con OpenTelemetry no se escribe nada**: sin `traceparent`, el cliente envía el del span activo
cuando `opentelemetry-api` está instalado (`pip install "lambdaorm-data-gateway-client[opentelemetry]"`, o ya en la
aplicación), así los spans del gateway quedan bajo los de la aplicación. `active_traceparent()` lo da; una función que
da `""` no envía ninguno.

## La raíz del gateway {#root}

Una conexión sin la ruta de un schema (`http://localhost:8080`) llega al gateway mismo: `general.schemas()` lista sus
schemas y su estado (REST y WebSocket).

```python
with connect("http://localhost:8080", api_key=key) as root:
    for schema in root.general.schemas():
        print(schema["path"], schema["status"])
```

## El puerto de management {#management}

`Client` va a los puertos de datos. El puerto `management` (la API de `dgw` y del IDE) es otro cliente,
`lambdaorm_gateway.admin.AdminClient`, con su propia dirección: `AdminClient("http://localhost:9292")`
([Administración](Admin.md)).

## Ciclo de vida {#lifecycle}

- Un `Client` por gateway y schema, compartido por todo el programa: se puede usar desde varios hilos. Sus operaciones
  bloquean el hilo que las llama; desde `asyncio`, córrelas con `asyncio.to_thread`.
- Por `http(s)://` las conexiones quedan abiertas y se reutilizan (desde la 0.6.0; REST, MCP y la administración). Son del proceso: hasta 64
  libres por host, durante 30 segundos. Un proxy del entorno se usa como antes.
- `with connect(…) as gw:` (o `gw.close()`) cierra el socket de un WebSocket, o la sesión de MCP.
- Sobre un WebSocket, los listeners de `on` y `subscribe` corren en el hilo que lee el socket: no deben bloquear
  ([Streams y archivos](Streams.md#notifications)).
- El cliente no reintenta: una operación que falla lanza un `GatewayError` ([Errores](Errors.md#retries)).
