# Streams y archivos {#streams}

## Lectura en streaming {#stream}

`stream<T = any>(query, data?, options?): AsyncIterable<T>` lee una consulta en streaming: sus filas llegan a medida que
el gateway las lee de la base de datos, un lote a la vez, y el resultado entero nunca está en memoria, ni en el gateway
ni en la aplicación. Es para lecturas más grandes que una página: una exportación, un informe, una copia a otro
sistema.

```ts
interface Product { name: string, price: number }

for await (const p of gateway.stream<Product>('Products.map(p => ({ name: p.name, price: p.price }))', {}, { batchSize: 500 })) {
	console.log(p.name, p.price)
}
```

`streamBatches<T = any>(query, data?, options?): AsyncIterable<T[]>` da las mismas filas un lote a la vez, para código
que las escribe en bloques:

```ts
import { createWriteStream } from 'fs'

const out = createWriteStream('orders.ndjson')
for await (const batch of gateway.streamBatches('Orders.include(p => p.details)', {}, { batchSize: 1000 })) {
	out.write(batch.map(row => JSON.stringify(row)).join('\n') + '\n')
}
out.end()
```

- **`batchSize`** (1 a 10 000) son las filas de cada lote que lee el gateway. Las demás opciones de la consulta
  (`stage`, `view`, `context`, `includeNull`…) funcionan como en `execute`.
- **Transportes**: REST (`POST /execute` con `Accept: application/x-ndjson`, una fila por línea:
  [REST](../../data-gateway/Rest.md#streaming)) y WebSocket (`query.stream`:
  [WebSocket](../../data-gateway/WebSocket.md#streaming)). En MCP falla enseguida con el código `unsupported`.
- **Detenerlo**: salir del bucle (`break`, `return`, una excepción) detiene la lectura en el gateway; sobre REST el
  cliente cierra la petición.
- **Solo lecturas**: una escritura, o una consulta entre fuentes, falla con el código `invalid`.
- **Errores**: un error antes de las primeras filas lo lanza la primera iteración; uno después de algunas filas llega
  en el bucle, donde ocurrió. Un stream que termina sin su última línea fue cortado: el código `transport`.
- **Timeout**: el `timeout` de la conexión es la espera de las primeras filas, no de toda la lectura.
- El `maxRows` del rol no limita un stream: para eso es un stream.

Desde la línea de comandos, `dgw stream <query> --batch-size 500 > rows.ndjson` hace lo mismo
([dgw](../cli/index.md#stream)).

## Los archivos del gateway {#files}

Algunas propiedades del esquema guardan la clave de un archivo en un almacenamiento (`files.properties` de la
[configuración](../../data-gateway/Configuration.md#files)). El gateway firma URLs de corta duración, y los bytes van
entre la aplicación y el almacenamiento, nunca a través del gateway. `gateway.files` tiene tres métodos:

| Método | Qué responde |
| --- | --- |
| `files.list()` | las propiedades con archivos que ve la credencial: `[{ entity, property, storage, maxBytes, types? }]` |
| `files.upload(entity, property, { name?, type?, size })` | una URL firmada para subir un archivo: `{ key, url, method, headers?, expiresAt }` |
| `files.url(entity, property, key)` | una URL firmada para leer el archivo de una clave: `{ url, expiresAt }` |

```ts
import { readFile } from 'fs/promises'

const bytes = await readFile('mate.png')
const upload = await gateway.files.upload('Products', 'photo', { name: 'mate.png', type: 'image/png', size: bytes.length })
await fetch(upload.url, { method: upload.method, headers: upload.headers, body: bytes })
await gateway.execute('Products.update(p => ({ photo: key })).filter(p => p.id == id)', { id: 1, key: upload.key })

const { url } = await gateway.files.url('Products', 'photo', upload.key)
```

Subir necesita `write` sobre la entidad; el tipo y el tamaño deben estar dentro de lo que acepta el almacenamiento (un
tipo incorrecto es el código `invalid`, un archivo demasiado grande `too_large`). Los archivos están en REST y
WebSocket; en MCP fallan con el código `unsupported`.

!!! note
    Los archivos aún no están disponibles en el gateway (9.7.0): estos métodos responden el estado 501
    (`NotImplementedError`).

## Notificaciones y suscripciones {#subscriptions}

Sobre una conexión WebSocket (`ws://`) el cliente tiene dos formas de enterarse de un cambio sin preguntar cada tanto
([Cambios de datos](../../data-gateway/Changes.md)):

**`subscribe(target, listener)`** se suscribe a las escrituras de una entidad, o a una consulta, cuyo nuevo resultado
llega cuando cambia lo que lee. Responde la suscripción, el primer resultado de una consulta, y `unsubscribe()`:

```ts
const gateway = await connect('ws://localhost:8083/', { apiKey: process.env.GATEWAY_KEY })

const orders = await gateway.subscribe({ entity: 'Orders' }, event => console.log(event.type, event.action, event.keys))
const mine = await gateway.subscribe(
	{ query: 'Orders.filter(p => p.customerId == c).map(p => p.id)', data: { c: 'ALFKI' } },
	event => console.log(event.result))
const named = await gateway.subscribe({ name: 'Northwind.customersOf', data: { country: 'Germany' } }, event => console.log(event))
console.log(mine.result)          // el primer resultado
await orders.unsubscribe()
```

El listener recibe solo los eventos de su suscripción: `data.changed` (una entidad: `action`, las `keys` que ve su
rol, `count`), `query.changed` (una consulta: su nuevo `result`) y `subscription.failed`. En cualquier otro
transporte `subscribe` lanza un error.

**`on(event, listener)`** escucha las notificaciones del gateway: `queue.completed` y `queue.failed` (cuando termina
una consulta encolada de esta conexión) y `schema.statusChanged`. Responde la función que deja de escuchar. En otro
transporte falla con el código `unsupported`.

```ts
const off = gateway.on('schema.statusChanged', params => console.log(params))
off()
```

**`executeQueued(query, topic, data?, chunk?, options?)`** encola una consulta en un topic, para que el gateway la
ejecute en segundo plano; sobre WebSocket, `on('queue.completed')` dice cuándo terminó.

!!! note
    Las suscripciones, las notificaciones y las consultas encoladas aún no están disponibles en el gateway (9.7.0):
    `subscribe`, `executeQueued` y sus rutas responden el estado 501 (`NotImplementedError`). Los
    [listeners](../../schema/SchemaExample-Listener.md) del esquema funcionan: una aplicación que debe reaccionar a un
    cambio puede hacerlo en un listener, o en el mismo caso de uso que escribe ([Transacciones](Transactions.md)).
