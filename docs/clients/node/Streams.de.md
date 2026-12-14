# Streams und Dateien {#streams}

## Lesen im Streaming {#stream}

`stream<T = any>(query, data?, options?): AsyncIterable<T>` liest eine Abfrage im Streaming: Ihre Zeilen kommen, wie das
Gateway sie aus der Datenbank liest, ein Batch nach dem anderen, und das ganze Ergebnis liegt nie im Speicher, weder im
Gateway noch in der Anwendung. Es ist für Lesevorgänge, die größer als eine Seite sind: ein Export, ein Bericht, eine
Kopie in ein anderes System.

```ts
interface Product { name: string, price: number }

for await (const p of gateway.stream<Product>('Products.map(p => ({ name: p.name, price: p.price }))', {}, { batchSize: 500 })) {
	console.log(p.name, p.price)
}
```

`streamBatches<T = any>(query, data?, options?): AsyncIterable<T[]>` gibt dieselben Zeilen batchweise, für Code, der
sie in Blöcken schreibt:

```ts
import { createWriteStream } from 'fs'

const out = createWriteStream('orders.ndjson')
for await (const batch of gateway.streamBatches('Orders.include(p => p.details)', {}, { batchSize: 1000 })) {
	out.write(batch.map(row => JSON.stringify(row)).join('\n') + '\n')
}
out.end()
```

- **`batchSize`** (1 bis 10 000) sind die Zeilen jedes Batches, den das Gateway liest. Die übrigen Optionen der
  Abfrage (`stage`, `view`, `context`, `includeNull`…) wirken wie bei `execute`.
- **Transporte**: REST (`POST /execute` mit `Accept: application/x-ndjson`, eine Zeile pro Zeile:
  [REST](../../data-gateway/Rest.md#streaming)) und WebSocket (`query.stream`:
  [WebSocket](../../data-gateway/WebSocket.md#streaming)). Auf MCP schlägt es sofort mit dem Code `unsupported` fehl.
- **Anhalten**: Das Verlassen der Schleife (`break`, `return`, eine Ausnahme) hält das Lesen im Gateway an; über REST
  schließt der Client die Anfrage.
- **Nur Lesen**: Ein Schreiben oder eine Abfrage über Quellen hinweg schlägt mit dem Code `invalid` fehl.
- **Fehler**: Ein Fehler vor den ersten Zeilen wird von der ersten Iteration geworfen; einer nach einigen Zeilen kommt
  in der Schleife, dort, wo er geschah. Ein Stream, der ohne seine letzte Zeile endet, wurde abgeschnitten: der Code
  `transport`.
- **Timeout**: Das `timeout` der Verbindung ist das Warten auf die ersten Zeilen, nicht auf das ganze Lesen.
- Das `maxRows` der Rolle begrenzt einen Stream nicht: Dafür ist ein Stream da.

Von der Kommandozeile tut `dgw stream <query> --batch-size 500 > rows.ndjson` dasselbe
([dgw](../cli/index.md#stream)).

## Die Dateien des Gateways {#files}

Einige Eigenschaften des Schemas halten den Schlüssel einer Datei in einem Speicher (`files.properties` der
[Konfiguration](../../data-gateway/Configuration.md#files)). Das Gateway signiert kurzlebige URLs, und die Bytes gehen
zwischen der Anwendung und dem Speicher, nie durch das Gateway. `gateway.files` hat drei Methoden:

| Methode | Was sie antwortet |
| --- | --- |
| `files.list()` | die Eigenschaften mit Dateien, die die Anmeldedaten sehen: `[{ entity, property, storage, maxBytes, types? }]` |
| `files.upload(entity, property, { name?, type?, size })` | eine signierte URL zum Hochladen einer Datei: `{ key, url, method, headers?, expiresAt }` |
| `files.url(entity, property, key)` | eine signierte URL zum Lesen der Datei eines Schlüssels: `{ url, expiresAt }` |

```ts
import { readFile } from 'fs/promises'

const bytes = await readFile('mate.png')
const upload = await gateway.files.upload('Products', 'photo', { name: 'mate.png', type: 'image/png', size: bytes.length })
await fetch(upload.url, { method: upload.method, headers: upload.headers, body: bytes })
await gateway.execute('Products.update(p => ({ photo: key })).filter(p => p.id == id)', { id: 1, key: upload.key })

const { url } = await gateway.files.url('Products', 'photo', upload.key)
```

Hochladen braucht `write` auf der Entität; Typ und Größe müssen in dem liegen, was der Speicher annimmt (ein falscher
Typ ist der Code `invalid`, eine zu große Datei `too_large`). Die Dateien gibt es über REST und WebSocket; auf MCP
schlagen sie mit dem Code `unsupported` fehl.

!!! note
    Die Dateien sind im Gateway (9.7.0) noch nicht verfügbar: Diese Methoden antworten mit dem Status 501
    (`NotImplementedError`).

## Benachrichtigungen und Abonnements {#subscriptions}

Über eine WebSocket-Verbindung (`ws://`) hat der Client zwei Wege, von einer Änderung zu erfahren, ohne immer wieder zu
fragen ([Datenänderungen](../../data-gateway/Changes.md)):

**`subscribe(target, listener)`** abonniert die Schreibvorgänge einer Entität oder eine Abfrage, deren neues Ergebnis
kommt, wenn sich ändert, was sie liest. Es antwortet mit dem Abonnement, dem ersten Ergebnis einer Abfrage und
`unsubscribe()`:

```ts
const gateway = await connect('ws://localhost:8083/', { apiKey: process.env.GATEWAY_KEY })

const orders = await gateway.subscribe({ entity: 'Orders' }, event => console.log(event.type, event.action, event.keys))
const mine = await gateway.subscribe(
	{ query: 'Orders.filter(p => p.customerId == c).map(p => p.id)', data: { c: 'ALFKI' } },
	event => console.log(event.result))
const named = await gateway.subscribe({ name: 'Northwind.customersOf', data: { country: 'Germany' } }, event => console.log(event))
console.log(mine.result)          // das erste Ergebnis
await orders.unsubscribe()
```

Der Listener bekommt nur die Ereignisse seines Abonnements: `data.changed` (eine Entität: `action`, die `keys`, die
seine Rolle sieht, `count`), `query.changed` (eine Abfrage: ihr neues `result`) und `subscription.failed`. Auf jedem
anderen Transport wirft `subscribe` einen Fehler.

**`on(event, listener)`** hört auf die Benachrichtigungen des Gateways: `queue.completed` und `queue.failed` (wenn eine
eingereihte Abfrage dieser Verbindung endet) und `schema.statusChanged`. Es antwortet mit der Funktion, die das Zuhören
beendet. Auf einem anderen Transport schlägt es mit dem Code `unsupported` fehl.

```ts
const off = gateway.on('schema.statusChanged', params => console.log(params))
off()
```

**`executeQueued(query, topic, data?, chunk?, options?)`** reiht eine Abfrage in ein Topic ein, damit das Gateway sie im
Hintergrund ausführt; über WebSocket sagt `on('queue.completed')`, wann sie endete.

!!! note
    Die Abonnements, die Benachrichtigungen und die eingereihten Abfragen sind im Gateway (9.7.0) noch nicht verfügbar:
    `subscribe`, `executeQueued` und ihre Routen antworten mit dem Status 501 (`NotImplementedError`). Die
    [Listener](../../schema/SchemaExample-Listener.md) des Schemas funktionieren: Eine Anwendung, die auf eine Änderung
    reagieren muss, kann es in einem Listener tun oder im selben Anwendungsfall, der schreibt
    ([Transaktionen](Transactions.md)).
