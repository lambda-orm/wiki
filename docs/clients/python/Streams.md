# Streams and files {#streams}

## Reads in streaming {#stream}

```python
gw.stream(query: str, data=None, options=None) -> Stream
```

A read in streaming gives its rows as the gateway reads them, a batch at a time, without the whole result in memory on
either side. Iterating a `Stream` gives its batches (each a `list` of rows); `rows()` gives the rows one by one, across
the batches. `QueryOptions(batch_size=…)` is the rows of each batch (1 to 10 000; the default of the gateway when 0).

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
| Transports | REST (`POST /execute` with `Accept: application/x-ndjson`, [streaming](../../data-gateway/Rest.md#streaming)) and WebSocket (`query.stream`); on MCP, the code `UNSUPPORTED` |
| Only reads | a write raises the code `INVALID` |
| Stopping | `close()`, or leaving its `with`, before its end stops the read in the gateway: the request is closed, or `query.cancel` is sent on the socket |
| Errors | an error before the first row may be raised by `stream()` or by the iteration; one after the first rows comes in the iteration with the same code as `execute`'s; a stream cut before its end is the code `TRANSPORT` |

A stream needs no transaction and doesn't keep the whole result in the gateway: use it for exports, reports and
copies. A read of a few rows is simpler with `execute`.

```python
import json

# a whole table to a file of JSON lines, without the table in memory
with open("orders.ndjson", "w") as out, gw.stream("Orders", options=QueryOptions(batch_size=1000)) as stream:
    for order in stream.rows():
        out.write(json.dumps(order) + "\n")
```

## Not available yet {#not-yet}

The client has these operations, but the gateway doesn't serve them yet: it answers 501, and the client raises a
`GatewayError` (the code `INTERNAL` with `status` 501, or `UNSUPPORTED` on a transport that hasn't them).

| Operation | What it is for |
| --- | --- |
| `files` | the files of some properties, with signed URLs |
| `subscribe` | the changes of an entity, or of the result of a query |
| `on` | the notifications of the gateway |
| `execute_queued` | a query queued to run in the background |

Their API, so that a program written today keeps working when the gateway serves them:

### Files {#files}

`gw.files` (REST and WebSocket) gives short-lived signed URLs: the bytes go between the program and the storage, never
through the gateway ([files](../../data-gateway/Configuration.md#files)).

| `gw.files` | Answers |
| --- | --- |
| `list()` | the properties that keep files and the credential sees: `{ entity, property, storage, maxBytes, types }` |
| `upload(entity, property, FileUploadRequest(size, name, type))` | a URL to upload the file: `{ key, url, method, headers, expiresAt }`; the `key` goes in the property (an `int` is the size alone) |
| `url(entity, property, key)` | a URL to read the file of a row: `{ url, expiresAt }` |

```python
import urllib.request
from lambdaorm_gateway import FileUploadRequest

data = open("photo.jpg", "rb").read()
upload = gw.files.upload("Employees", "photo", FileUploadRequest(size=len(data), name="photo.jpg", type="image/jpeg"))
request = urllib.request.Request(upload["url"], data=data, method=upload["method"], headers=upload.get("headers") or {})
urllib.request.urlopen(request)
gw.execute("Employees.updateAll(p => ({ photo: key })).filter(p => p.id == id)", {"key": upload["key"], "id": 1})
```

A file of a type its storage doesn't take is the code `INVALID` (status 415).

### Subscriptions and notifications {#notifications}

Over WebSocket only (on another transport, the code `UNSUPPORTED`):

```python
gw.subscribe(target=None, listener=None, *, entity="", query="", name="", data=None) -> Subscription
gw.on(event: str, listener) -> Callable[[], None]
```

`subscribe` follows an `entity` (each write: its action, the keys its view sees, the count), a `query` with its `data`
(its result now, in `subscription.result`, and again when it changes), or a named query by its `name` and `data`; a
`SubscribeTarget(entity=, query=, name=, data=)` says the same. The listener gets an `Event(type, subscription,
params)`, where `type` is `EVENT_DATA_CHANGED`, `EVENT_QUERY_CHANGED` or `EVENT_SUBSCRIPTION_FAILED`.
`subscription.unsubscribe()` ends it.

```python
from lambdaorm_gateway import EVENT_SCHEMA_STATUS_CHANGED, connect

with connect("ws://localhost:8083/northwind", api_key=key) as gw:
    subscription = gw.subscribe(entity="Orders", listener=lambda e: print(e.type, e.params.get("action"), e.params.get("count")))
    off = gw.on(EVENT_SCHEMA_STATUS_CHANGED, lambda params: print("schema:", params.get("status")))
    ...
    subscription.unsubscribe()
    off()
```

`on` listens to `EVENT_QUEUE_COMPLETED` and `EVENT_QUEUE_FAILED` (an `execute_queued` of this connection ended) and
`EVENT_SCHEMA_STATUS_CHANGED`, and answers the function that stops listening. The listeners of `on` and `subscribe`
run on the thread that reads the socket: they must not block (hand the work to a `queue.Queue` or a thread).

### Queued queries {#queued}

```python
gw.execute_queued(query: str, topic: str, data=None, chunk: int = 0, options=None) -> Any
```

Queues a query to a topic for the gateway to run in the background; on a WebSocket, `queue.completed` and
`queue.failed` tell when it ends. `chunk` 0 is the default of the gateway.

To follow the writes of the data today, use the listeners of the schema ([data events](../../usage/DataEvents.md)).
