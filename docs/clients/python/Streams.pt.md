# Streams e arquivos {#streams}

## Leituras em streaming {#stream}

```python
gw.stream(query: str, data=None, options=None) -> Stream
```

Uma leitura em streaming dá suas linhas à medida que o gateway as lê, um lote por vez, sem o resultado inteiro em
memória de nenhum dos lados. Iterar um `Stream` dá seus lotes (cada um uma `list` de linhas); `rows()` dá as linhas
uma a uma, através dos lotes. `QueryOptions(batch_size=…)` são as linhas de cada lote (1 a 10 000; o padrão do gateway
quando 0).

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
| Transportes | REST (`POST /execute` com `Accept: application/x-ndjson`, [streaming](../../data-gateway/Rest.md#streaming)) e WebSocket (`query.stream`); no MCP, o código `UNSUPPORTED` |
| Só leituras | uma escrita lança o código `INVALID` |
| Parar | `close()`, ou sair do seu `with`, antes do fim para a leitura no gateway: a requisição é fechada, ou `query.cancel` é enviado pelo socket |
| Erros | um erro antes da primeira linha pode ser lançado por `stream()` ou pela iteração; um depois das primeiras linhas chega na iteração com o mesmo código que o de `execute`; um stream cortado antes do fim é o código `TRANSPORT` |

Um stream não precisa de transação e não guarda o resultado inteiro no gateway: use-o para exportações, relatórios e
cópias. Uma leitura de poucas linhas é mais simples com `execute`.

```python
import json

# a whole table to a file of JSON lines, without the table in memory
with open("orders.ndjson", "w") as out, gw.stream("Orders", options=QueryOptions(batch_size=1000)) as stream:
    for order in stream.rows():
        out.write(json.dumps(order) + "\n")
```

## Ainda não disponível {#not-yet}

O cliente tem estas operações, mas o gateway ainda não as serve: responde 501, e o cliente lança um `GatewayError` (o
código `INTERNAL` com `status` 501, ou `UNSUPPORTED` num transporte que não as tem).

| Operação | Para que serve |
| --- | --- |
| `files` | os arquivos de algumas propriedades, com URLs assinadas |
| `subscribe` | as mudanças de uma entidade, ou do resultado de uma consulta |
| `on` | as notificações do gateway |
| `execute_queued` | uma consulta enfileirada para rodar em segundo plano |

Sua API, para que um programa escrito hoje continue funcionando quando o gateway as servir:

### Arquivos {#files}

`gw.files` (REST e WebSocket) dá URLs assinadas de vida curta: os bytes vão entre o programa e o armazenamento, nunca
pelo gateway ([arquivos](../../data-gateway/Configuration.md#files)).

| `gw.files` | Responde |
| --- | --- |
| `list()` | as propriedades que guardam arquivos e que a credencial vê: `{ entity, property, storage, maxBytes, types }` |
| `upload(entity, property, FileUploadRequest(size, name, type))` | uma URL para enviar o arquivo: `{ key, url, method, headers, expiresAt }`; a `key` vai na propriedade (um `int` é só o tamanho) |
| `url(entity, property, key)` | uma URL para ler o arquivo de uma linha: `{ url, expiresAt }` |

```python
import urllib.request
from lambdaorm_gateway import FileUploadRequest

data = open("photo.jpg", "rb").read()
upload = gw.files.upload("Employees", "photo", FileUploadRequest(size=len(data), name="photo.jpg", type="image/jpeg"))
request = urllib.request.Request(upload["url"], data=data, method=upload["method"], headers=upload.get("headers") or {})
urllib.request.urlopen(request)
gw.execute("Employees.updateAll(p => ({ photo: key })).filter(p => p.id == id)", {"key": upload["key"], "id": 1})
```

Um arquivo de um tipo que seu armazenamento não aceita é o código `INVALID` (status 415).

### Assinaturas e notificações {#notifications}

Só sobre WebSocket (em outro transporte, o código `UNSUPPORTED`):

```python
gw.subscribe(target=None, listener=None, *, entity="", query="", name="", data=None) -> Subscription
gw.on(event: str, listener) -> Callable[[], None]
```

`subscribe` segue uma `entity` (cada escrita: sua ação, as chaves que sua view vê, a quantidade), uma `query` com seus
`data` (seu resultado agora, em `subscription.result`, e de novo quando muda), ou uma consulta nomeada pelo seu `name`
e `data`; um `SubscribeTarget(entity=, query=, name=, data=)` diz o mesmo. O listener recebe um
`Event(type, subscription, params)`, onde `type` é `EVENT_DATA_CHANGED`, `EVENT_QUERY_CHANGED` ou
`EVENT_SUBSCRIPTION_FAILED`. `subscription.unsubscribe()` a encerra.

```python
from lambdaorm_gateway import EVENT_SCHEMA_STATUS_CHANGED, connect

with connect("ws://localhost:8083/northwind", api_key=key) as gw:
    subscription = gw.subscribe(entity="Orders", listener=lambda e: print(e.type, e.params.get("action"), e.params.get("count")))
    off = gw.on(EVENT_SCHEMA_STATUS_CHANGED, lambda params: print("schema:", params.get("status")))
    ...
    subscription.unsubscribe()
    off()
```

`on` escuta `EVENT_QUEUE_COMPLETED` e `EVENT_QUEUE_FAILED` (terminou um `execute_queued` desta conexão) e
`EVENT_SCHEMA_STATUS_CHANGED`, e responde a função que para de escutar. Os listeners de `on` e `subscribe` rodam na
thread que lê o socket: não devem bloquear (passe o trabalho para uma `queue.Queue` ou uma thread).

### Consultas enfileiradas {#queued}

```python
gw.execute_queued(query: str, topic: str, data=None, chunk: int = 0, options=None) -> Any
```

Enfileira uma consulta num topic para que o gateway a rode em segundo plano; num WebSocket, `queue.completed` e
`queue.failed` dizem quando termina. `chunk` 0 é o padrão do gateway.

Para seguir hoje as escritas dos dados, use os listeners do schema ([eventos de dados](../../usage/DataEvents.md)).
