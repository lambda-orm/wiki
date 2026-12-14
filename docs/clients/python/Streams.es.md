# Streams y archivos {#streams}

## Lecturas en streaming {#stream}

```python
gw.stream(query: str, data=None, options=None) -> Stream
```

Una lectura en streaming da sus filas a medida que el gateway las lee, un lote a la vez, sin el resultado entero en
memoria de ningún lado. Iterar un `Stream` da sus lotes (cada uno una `list` de filas); `rows()` da las filas de a
una, a través de los lotes. `QueryOptions(batch_size=…)` son las filas de cada lote (1 a 10 000; el valor por defecto
del gateway cuando es 0).

```python
from lambdaorm_gateway import QueryOptions

with gw.stream("Orders.include(p => p.details)", options=QueryOptions(batch_size=500)) as stream:
    for batch in stream:
        process(batch)

with gw.stream("Products.sort(p => p.id)") as stream:
    for product in stream.rows():
        print(product["name"])
```

| | |
| --- | --- |
| Transportes | REST (`POST /execute` con `Accept: application/x-ndjson`, [streaming](../../data-gateway/Rest.md#streaming)) y WebSocket (`query.stream`); en MCP, el código `UNSUPPORTED` |
| Solo lecturas | una escritura lanza el código `INVALID` |
| Parar | `close()`, o salir de su `with`, antes de su fin detiene la lectura en el gateway: se cierra la petición, o se envía `query.cancel` por el socket |
| Errores | un error antes de la primera fila puede lanzarlo `stream()` o la iteración; uno después de las primeras filas llega en la iteración con el mismo código que el de `execute`; un stream cortado antes de su fin es el código `TRANSPORT` |

Un stream no necesita transacción y no guarda el resultado entero en el gateway: úsalo para exportaciones, informes y
copias. Una lectura de pocas filas es más simple con `execute`.

```python
import json

# a whole table to a file of JSON lines, without the table in memory
with open("orders.ndjson", "w") as out, gw.stream("Orders", options=QueryOptions(batch_size=1000)) as stream:
    for order in stream.rows():
        out.write(json.dumps(order) + "\n")
```

## Todavía no disponible {#not-yet}

El cliente tiene estas operaciones, pero el gateway todavía no las sirve: responde 501, y el cliente lanza un
`GatewayError` (el código `INTERNAL` con `status` 501, o `UNSUPPORTED` en un transporte que no las tiene).

| Operación | Para qué es |
| --- | --- |
| `files` | los archivos de algunas propiedades, con URLs firmadas |
| `subscribe` | los cambios de una entidad, o del resultado de una consulta |
| `on` | las notificaciones del gateway |
| `execute_queued` | una consulta encolada para correr en segundo plano |

Su API, para que un programa escrito hoy siga funcionando cuando el gateway las sirva:

### Archivos {#files}

`gw.files` (REST y WebSocket) da URLs firmadas de vida corta: los bytes van entre el programa y el almacenamiento,
nunca a través del gateway ([archivos](../../data-gateway/Configuration.md#files)).

| `gw.files` | Responde |
| --- | --- |
| `list()` | las propiedades que guardan archivos y la credencial ve: `{ entity, property, storage, maxBytes, types }` |
| `upload(entity, property, FileUploadRequest(size, name, type))` | una URL para subir el archivo: `{ key, url, method, headers, expiresAt }`; la `key` va en la propiedad (un `int` es solo el tamaño) |
| `url(entity, property, key)` | una URL para leer el archivo de una fila: `{ url, expiresAt }` |

```python
import urllib.request
from lambdaorm_gateway import FileUploadRequest

data = open("photo.jpg", "rb").read()
upload = gw.files.upload("Employees", "photo", FileUploadRequest(size=len(data), name="photo.jpg", type="image/jpeg"))
request = urllib.request.Request(upload["url"], data=data, method=upload["method"], headers=upload.get("headers") or {})
urllib.request.urlopen(request)
gw.execute("Employees.updateAll(p => ({ photo: key })).filter(p => p.id == id)", {"key": upload["key"], "id": 1})
```

Un archivo de un tipo que su almacenamiento no acepta es el código `INVALID` (status 415).

### Suscripciones y notificaciones {#notifications}

Solo sobre WebSocket (en otro transporte, el código `UNSUPPORTED`):

```python
gw.subscribe(target=None, listener=None, *, entity="", query="", name="", data=None) -> Subscription
gw.on(event: str, listener) -> Callable[[], None]
```

`subscribe` sigue una `entity` (cada escritura: su acción, las claves que ve su view, la cantidad), una `query` con su
`data` (su resultado ahora, en `subscription.result`, y de nuevo cuando cambia), o una consulta con nombre por su
`name` y `data`; un `SubscribeTarget(entity=, query=, name=, data=)` dice lo mismo. El listener recibe un
`Event(type, subscription, params)`, donde `type` es `EVENT_DATA_CHANGED`, `EVENT_QUERY_CHANGED` o
`EVENT_SUBSCRIPTION_FAILED`. `subscription.unsubscribe()` la termina.

```python
from lambdaorm_gateway import EVENT_SCHEMA_STATUS_CHANGED, connect

with connect("ws://localhost:8083/northwind", api_key=key) as gw:
    subscription = gw.subscribe(entity="Orders", listener=lambda e: print(e.type, e.params.get("action"), e.params.get("count")))
    off = gw.on(EVENT_SCHEMA_STATUS_CHANGED, lambda params: print("schema:", params.get("status")))
    ...
    subscription.unsubscribe()
    off()
```

`on` escucha `EVENT_QUEUE_COMPLETED` y `EVENT_QUEUE_FAILED` (terminó un `execute_queued` de esta conexión) y
`EVENT_SCHEMA_STATUS_CHANGED`, y responde la función que deja de escuchar. Los listeners de `on` y `subscribe` corren
en el hilo que lee el socket: no deben bloquear (pasa el trabajo a una `queue.Queue` o a un hilo).

### Consultas encoladas {#queued}

```python
gw.execute_queued(query: str, topic: str, data=None, chunk: int = 0, options=None) -> Any
```

Encola una consulta en un topic para que el gateway la corra en segundo plano; en un WebSocket, `queue.completed` y
`queue.failed` dicen cuándo termina. `chunk` 0 es el valor por defecto del gateway.

Para seguir hoy las escrituras de los datos, usa los listeners del schema ([eventos de datos](../../usage/DataEvents.md)).
