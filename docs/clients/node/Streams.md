# Streams and files {#streams}

## Reading in streaming {#stream}

`stream<T = any>(query, data?, options?): AsyncIterable<T>` reads a query in streaming: its rows come as the gateway
reads them from the database, a batch at a time, and the whole result is never in memory, neither in the gateway nor in
the application. It is for reads larger than a page: an export, a report, a copy to another system.

```ts
interface Product { name: string, price: number }

for await (const p of gateway.stream<Product>('Products.map(p => ({ name: p.name, price: p.price }))', {}, { batchSize: 500 })) {
	console.log(p.name, p.price)
}
```

`streamBatches<T = any>(query, data?, options?): AsyncIterable<T[]>` gives the same rows a batch at a time, for code
that writes them in blocks:

```ts
import { createWriteStream } from 'fs'

const out = createWriteStream('orders.ndjson')
for await (const batch of gateway.streamBatches('Orders.include(p => p.details)', {}, { batchSize: 1000 })) {
	out.write(batch.map(row => JSON.stringify(row)).join('\n') + '\n')
}
out.end()
```

- **`batchSize`** (1 to 10 000) is the rows of each batch the gateway reads. The other options of the query
  (`stage`, `view`, `context`, `includeNull`…) work as in `execute`.
- **Transports**: REST (`POST /execute` with `Accept: application/x-ndjson`, a row per line:
  [REST](../../data-gateway/Rest.md#streaming)) and WebSocket (`query.stream`:
  [WebSocket](../../data-gateway/WebSocket.md#streaming)). On MCP it fails at once with the code `unsupported`.
- **Stopping**: leaving the loop (`break`, `return`, an exception) stops the read in the gateway; over REST the
  client closes the request.
- **Only reads**: a write, or a query across sources, fails with the code `invalid`.
- **Errors**: an error before the first rows is thrown by the first iteration; one after some rows comes in the loop,
  where it happened. A stream that ends without its last line was cut: the code `transport`.
- **Timeout**: the `timeout` of the connection is the wait for the first rows, not for the whole read.
- The `maxRows` of the role doesn't limit a stream: that is what a stream is for.

From the command line, `dgw stream <query> --batch-size 500 > rows.ndjson` does the same
([dgw](../cli/index.md#stream)).

## The files of the gateway {#files}

Some properties of the schema keep the key of a file in a storage (`files.properties` of the
[configuration](../../data-gateway/Configuration.md#files)). The gateway signs short-lived URLs, and the bytes go
between the application and the storage, never through the gateway. `gateway.files` has three methods:

| Method | What it answers |
| --- | --- |
| `files.list()` | the properties with files the credential sees: `[{ entity, property, storage, maxBytes, types? }]` |
| `files.upload(entity, property, { name?, type?, size })` | a signed URL to upload a file: `{ key, url, method, headers?, expiresAt }` |
| `files.url(entity, property, key)` | a signed URL to read the file of a key: `{ url, expiresAt }` |

```ts
import { readFile } from 'fs/promises'

const bytes = await readFile('mate.png')
const upload = await gateway.files.upload('Products', 'photo', { name: 'mate.png', type: 'image/png', size: bytes.length })
await fetch(upload.url, { method: upload.method, headers: upload.headers, body: bytes })
await gateway.execute('Products.update(p => ({ photo: key })).filter(p => p.id == id)', { id: 1, key: upload.key })

const { url } = await gateway.files.url('Products', 'photo', upload.key)
```

Upload needs `write` on the entity; the type and size must be within what the storage takes (a wrong type is the code
`invalid`, a file too large `too_large`). The files are on REST and WebSocket; on MCP they fail with the code
`unsupported`.

!!! note
    The files are not available yet in the gateway (9.7.0): these methods answer the status 501
    (`NotImplementedError`).

## Notifications and subscriptions {#subscriptions}

Over a WebSocket connection (`ws://`) the client has two ways to learn of a change without asking every so often
([Data changes](../../data-gateway/Changes.md)):

**`subscribe(target, listener)`** subscribes to the writes of an entity, or to a query, whose new result comes when
what it reads changes. It answers the subscription, the first result of a query, and `unsubscribe()`:

```ts
const gateway = await connect('ws://localhost:8083/', { apiKey: process.env.GATEWAY_KEY })

const orders = await gateway.subscribe({ entity: 'Orders' }, event => console.log(event.type, event.action, event.keys))
const mine = await gateway.subscribe(
	{ query: 'Orders.filter(p => p.customerId == c).map(p => p.id)', data: { c: 'ALFKI' } },
	event => console.log(event.result))
const named = await gateway.subscribe({ name: 'Northwind.customersOf', data: { country: 'Germany' } }, event => console.log(event))
console.log(mine.result)          // the first result
await orders.unsubscribe()
```

The listener gets the events of its subscription only: `data.changed` (an entity: `action`, the `keys` its role sees,
`count`), `query.changed` (a query: its new `result`) and `subscription.failed`. On any other transport `subscribe`
throws.

**`on(event, listener)`** listens to the notifications of the gateway: `queue.completed` and `queue.failed` (when a
queued query of this connection ends) and `schema.statusChanged`. It answers the function that stops listening. On
another transport it fails with the code `unsupported`.

```ts
const off = gateway.on('schema.statusChanged', params => console.log(params))
off()
```

**`executeQueued(query, topic, data?, chunk?, options?)`** queues a query to a topic, for the gateway to run it in the
background; over WebSocket, `on('queue.completed')` tells when it ended.

!!! note
    The subscriptions, the notifications and the queued queries are not available yet in the gateway (9.7.0):
    `subscribe`, `executeQueued` and their routes answer the status 501 (`NotImplementedError`). The
    [listeners](../../schema/SchemaExample-Listener.md) of the schema work: an application that must react to a change
    can do it in a listener, or in the same use case that writes ([Transactions](Transactions.md)).
