# Streams und Dateien {#streams}

## Lesen im Streaming {#stream}

```python
gw.stream(query: str, data=None, options=None) -> Stream
```

Ein Lesen im Streaming liefert seine Zeilen, während das Gateway sie liest, einen Batch nach dem anderen, ohne das
ganze Ergebnis auf einer der beiden Seiten im Speicher. Das Iterieren eines `Stream` liefert seine Batches (jeder eine
`list` von Zeilen); `rows()` liefert die Zeilen einzeln, über die Batches hinweg. `QueryOptions(batch_size=…)` ist die
Zahl der Zeilen pro Batch (1 bis 10 000; der Standard des Gateways bei 0).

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
| Transporte | REST (`POST /execute` mit `Accept: application/x-ndjson`, [Streaming](../../data-gateway/Rest.md#streaming)) und WebSocket (`query.stream`); bei MCP der Code `UNSUPPORTED` |
| Nur Lesen | ein Schreibvorgang wirft den Code `INVALID` |
| Anhalten | `close()` oder das Verlassen seines `with` vor dem Ende stoppt das Lesen im Gateway: Die Anfrage wird geschlossen oder `query.cancel` über den Socket gesendet |
| Fehler | ein Fehler vor der ersten Zeile kann von `stream()` oder von der Iteration geworfen werden; einer nach den ersten Zeilen kommt in der Iteration, mit demselben Code wie bei `execute`; ein vor seinem Ende abgerissener Stream ist der Code `TRANSPORT` |

Ein Stream braucht keine Transaktion und hält das ganze Ergebnis nicht im Gateway: Nutzen Sie ihn für Exporte,
Berichte und Kopien. Ein Lesen weniger Zeilen ist mit `execute` einfacher.

```python
import json

# a whole table to a file of JSON lines, without the table in memory
with open("orders.ndjson", "w") as out, gw.stream("Orders", options=QueryOptions(batch_size=1000)) as stream:
    for order in stream.rows():
        out.write(json.dumps(order) + "\n")
```

## Noch nicht verfügbar {#not-yet}

Der Client hat diese Operationen, aber das Gateway bietet sie noch nicht an: Es antwortet 501, und der Client wirft
einen `GatewayError` (den Code `INTERNAL` mit `status` 501, oder `UNSUPPORTED` auf einem Transport, der sie nicht hat).

| Operation | Wofür |
| --- | --- |
| `files` | die Dateien einiger Eigenschaften, mit signierten URLs |
| `subscribe` | die Änderungen einer Entität oder des Ergebnisses einer Abfrage |
| `on` | die Benachrichtigungen des Gateways |
| `execute_queued` | eine Abfrage, die in einer Warteschlange im Hintergrund läuft |

Ihre API, damit ein heute geschriebenes Programm weiter funktioniert, wenn das Gateway sie anbietet:

### Dateien {#files}

`gw.files` (REST und WebSocket) liefert kurzlebige signierte URLs: Die Bytes gehen zwischen Programm und Speicher, nie
durch das Gateway ([Dateien](../../data-gateway/Configuration.md#files)).

| `gw.files` | Antwortet |
| --- | --- |
| `list()` | die Eigenschaften, die Dateien halten und die die Anmeldedaten sehen: `{ entity, property, storage, maxBytes, types }` |
| `upload(entity, property, FileUploadRequest(size, name, type))` | eine URL zum Hochladen der Datei: `{ key, url, method, headers, expiresAt }`; der `key` kommt in die Eigenschaft (ein `int` ist nur die Größe) |
| `url(entity, property, key)` | eine URL zum Lesen der Datei einer Zeile: `{ url, expiresAt }` |

```python
import urllib.request
from lambdaorm_gateway import FileUploadRequest

data = open("photo.jpg", "rb").read()
upload = gw.files.upload("Employees", "photo", FileUploadRequest(size=len(data), name="photo.jpg", type="image/jpeg"))
request = urllib.request.Request(upload["url"], data=data, method=upload["method"], headers=upload.get("headers") or {})
urllib.request.urlopen(request)
gw.execute("Employees.updateAll(p => ({ photo: key })).filter(p => p.id == id)", {"key": upload["key"], "id": 1})
```

Eine Datei eines Typs, den ihr Speicher nicht annimmt, ist der Code `INVALID` (Status 415).

### Abonnements und Benachrichtigungen {#notifications}

Nur über WebSocket (auf einem anderen Transport der Code `UNSUPPORTED`):

```python
gw.subscribe(target=None, listener=None, *, entity="", query="", name="", data=None) -> Subscription
gw.on(event: str, listener) -> Callable[[], None]
```

`subscribe` verfolgt eine `entity` (jeder Schreibvorgang: seine Aktion, die Schlüssel, die seine View sieht, die
Anzahl), eine `query` mit ihren `data` (ihr Ergebnis jetzt, in `subscription.result`, und erneut, wenn es sich ändert)
oder eine benannte Abfrage über ihren `name` und `data`; ein `SubscribeTarget(entity=, query=, name=, data=)` sagt
dasselbe. Der Listener bekommt ein `Event(type, subscription, params)`, wobei `type` `EVENT_DATA_CHANGED`,
`EVENT_QUERY_CHANGED` oder `EVENT_SUBSCRIPTION_FAILED` ist. `subscription.unsubscribe()` beendet es.

```python
from lambdaorm_gateway import EVENT_SCHEMA_STATUS_CHANGED, connect

with connect("ws://localhost:8083/northwind", api_key=key) as gw:
    subscription = gw.subscribe(entity="Orders", listener=lambda e: print(e.type, e.params.get("action"), e.params.get("count")))
    off = gw.on(EVENT_SCHEMA_STATUS_CHANGED, lambda params: print("schema:", params.get("status")))
    ...
    subscription.unsubscribe()
    off()
```

`on` hört auf `EVENT_QUEUE_COMPLETED` und `EVENT_QUEUE_FAILED` (ein `execute_queued` dieser Verbindung ist fertig) und
`EVENT_SCHEMA_STATUS_CHANGED` und gibt die Funktion zurück, die das Zuhören beendet. Die Listener von `on` und
`subscribe` laufen auf dem Thread, der den Socket liest: Sie dürfen nicht blockieren (geben Sie die Arbeit an eine
`queue.Queue` oder einen Thread weiter).

### Abfragen in der Warteschlange {#queued}

```python
gw.execute_queued(query: str, topic: str, data=None, chunk: int = 0, options=None) -> Any
```

Stellt eine Abfrage in ein Topic, damit das Gateway sie im Hintergrund ausführt; auf einem WebSocket melden
`queue.completed` und `queue.failed`, wann sie fertig ist. `chunk` 0 ist der Standard des Gateways.

Um die Schreibvorgänge der Daten heute zu verfolgen, nutzen Sie die Listener des Schemas
([Datenereignisse](../../usage/DataEvents.md)).
