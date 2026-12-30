# API WebSocket {#websocket-api}

El transporte `webSocket` ofrece las operaciones de la API REST sobre **una única conexión persistente JSON-RPC 2.0**, más
**notificaciones** que REST no puede dar: el fin de una ejecución encolada, los cambios de estado del esquema y de su
workspace, y los [cambios de los datos](Changes.md#subscriptions) a los que se suscribió. Úsalo para un proceso que envía muchas consultas, o que quiere saber cuándo cambia algo.

```yaml
transports:
  webSocket:
    port: 8083
```

La conexión se abre contra la ruta del esquema, `ws://localhost:8083/iot/v1` (`ws://localhost:8083/` para un único
esquema en la raíz), y se autentica en el upgrade con los mismos headers que REST (un navegador, que no puede enviar
headers, los envía en los subprotocolos: [Transportes](Transports.md#websocket)). Una conexión a la raíz de un gateway
con varios esquemas solo tiene `general.*` y `gateway.schemas`. Cuando se elimina su esquema, una conexión se cierra con
el código `4404`.

```ts
import WebSocket from 'ws'

const ws = new WebSocket('ws://localhost:8083/', { headers: { 'X-Api-Key': process.env.KEY } })
ws.on('open', () => ws.send(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'query.execute', params: { query: 'Categories.map(p => p.name)' } })))
ws.on('message', message => console.log(JSON.parse(message.toString())))
```

```json
→ { "jsonrpc": "2.0", "id": 1, "method": "query.execute", "params": { "query": "Products.filter(p => p.price > minPrice)", "data": { "minPrice": 50 } } }
← { "jsonrpc": "2.0", "id": 1, "result": [ { "id": 29, "name": "Thüringer Rostbratwurst", "price": 123.79 } ] }

→ { "jsonrpc": "2.0", "id": 2, "method": "query.script", "params": { "script": "1 + 1" } }
← { "jsonrpc": "2.0", "id": 2, "error": { "code": -32000, "message": "the credential \"reader\" does not have the \"script\" permission", "data": { "name": "ForbiddenError", "status": 403 } } }
```

Los `params` son el cuerpo (o los parámetros de ruta) del método REST equivalente. Un error lleva en `data` el
`name` y el `status` HTTP que habría respondido REST. Para un nombre de la consulta que no existe, `data.suggestions` tiene los más cercanos.

## Métodos {#methods}

| Método | Params | Equivalente REST |
| --- | --- | --- |
| `general.version` | — | `GET /version` |
| `general.health` | — | `GET /health` |
| `general.ping` | — | `GET /ping` |
| `general.whoami` | — | `GET /whoami` |
| `gateway.schemas` | — (solo en la raíz) | `GET /schemas` |
| `query.execute` | `query`, `data?`, `options?` | `POST /execute` |
| `query.stream` | `query`, `data?`, `options?` (`batchSize`) | `POST /execute` con `Accept: application/x-ndjson` ([streaming](#streaming)) |
| `query.cancel` | `id` (del `query.stream`) | — |
| `query.script` | `script`, `data?`, `options?` | `POST /script` |
| `procedure.call` | `name`, `parameters?`, `options?` | `POST /call/{name}` |
| `transaction.begin` | `stage?`, `view?` | `POST /transactions` |
| `transaction.commit` / `transaction.rollback` | `id` | `POST /transactions/{id}/commit`, `…/rollback` |
| `queries.list` | — | `GET /queries` |
| `queries.execute` | `name` (`[namespace.]name`), `data?`, `options?` | `POST /queries/{name}` |
| `approvals.status` (todavía no disponible) | `id` | `GET /approvals/{id}` ([escrituras que esperan](Security.md#approvals)) |
| `files.list` / `files.upload` / `files.url` | — / `entity`, `property`, `name`, `type`, `size` / `entity`, `property`, `key` | `GET /files…` ([archivos](Rest.md#files)) |
| `query.executeQueued` (todavía no disponible) | `topic`, `query`, `data?`, `chunk?`, `options?`, `notify?` | `POST /execute-queued` |
| `query.plan` | `query`, `options?` | `POST /plan` |
| `query.metadata` | `query`, `options?` | `POST /metadata` (la acción `metadata.read`) |
| `query.model` | `query`, `options?` | `POST /model` |
| `query.parameters` | `query`, `options?` | `POST /parameters` |
| `query.constraints` | `query`, `options?` | `POST /constraints` |
| `schema.schema` | — | `GET /schema` |
| `schema.version` | — | `GET /schema/version` |
| `schema.domain` | — | `GET /domain` |
| `schema.entities` / `schema.entity` | — / `entity` | `GET /entities[/{entity}]` |
| `schema.enums` / `schema.enum` | — / `enum` | `GET /enums[/{enum}]` |
| `schema.sources` / `schema.source` | — / `source` | `GET /sources[/{source}]` |
| `schema.mappings` / `schema.mapping` / `schema.entityMapping` | — / `mapping` / `mapping`, `entity` | `GET /mappings…` |
| `schema.views` | — | `GET /views` |
| `schema.stages` / `schema.stage` | — / `stage` | `GET /stages[/{stage}]` |
| `schema.typings` | — | `GET /typings` |
| `schema.search` / `schema.describe` | `text` / `entities` | `GET /search`, `GET /describe` |
| `stage.exists` | `stage` | `GET /stages/{stage}/exists` |
| `stage.export` | `stage` | `GET /stages/{stage}/export` |
| `stage.import` | `stage`, `data` | `POST /stages/{stage}/import` |
| `backups.list` / `backups.get` | `source` / `source`, `id`, `kind?` | `GET /sources/{source}/backups[/{id}]` (la acción `backup`) |
| `backups.start` | `source`, `objects?`, `encrypt?`, `compression?` | `POST /sources/{source}/backups` |
| `backups.stop` / `backups.resume` / `backups.cancel` | `source`, `id` | `POST /sources/{source}/backups/{id}/stop`, `…/resume`, `…/cancel` |
| `backups.restore` | `source`, `id`, `target?`, `replace?`, `objects?`, `identity?`, `unsigned?` | `POST /sources/{source}/backups/{id}/restore` |
| `backups.delete` | `source`, `id` | `DELETE /sources/{source}/backups/{id}` |
| `stageBackups.list` / `stageBackups.get` | `stage` / `stage`, `id` | `GET /stages/{stage}/backups[/{id}]` |
| `stageBackups.start` | `stage`, `encrypt?`, `compression?` | `POST /stages/{stage}/backups` |
| `stageBackups.stop` / `stageBackups.resume` / `stageBackups.cancel` | `stage`, `id` | `POST /stages/{stage}/backups/{id}/stop`, `…/resume`, `…/cancel` |
| `stageBackups.delete` | `stage`, `id` | `DELETE /stages/{stage}/backups/{id}` |
| `subscribe.entity` | `entity` | `GET /subscribe?entity=` ([Cambios de los datos](Changes.md#subscriptions)) |
| `subscribe.query` | `query` o `name`, `data?` | `GET /subscribe?query=` / `?name=` |
| `unsubscribe` | `subscription` | — |

Los [permisos](Security.md#permissions) y las `options` son los mismos que en REST: `includeNull` e
`includeEmpty` conservan las propiedades que son `null`, `""` o `[]` ([REST](Rest.md#execute)), y `trace`
 da la [traza de la ejecución](Rest.md#trace): `query.execute` responde `{ result, trace }`.

## Notificaciones {#notifications}

Mensajes del servidor sin `id`:

| Notificación | Cuándo | Params |
| --- | --- | --- |
| `queue.completed` | (todavía no disponible) terminó una ejecución encolada con `query.executeQueued` y `notify: true` en esta conexión | `queueId`, `ok: true`, `rows` (enviadas al topic) |
| `queue.failed` | (todavía no disponible) esa ejecución falló | `queueId`, `ok: false`, `error` |
| `schema.statusChanged` | el esquema de la conexión pasó a `error` / `restarting`, o volvió a `ready` | `path`, `status`, `reason`, `pending` |
| `data.changed` | una escritura de una entidad de un `subscribe.entity` | `subscription`, `entity`, `action`, `keys?`, `count?` |
| `query.changed` | cambió el resultado de un `subscribe.query` | `subscription`, `result` |
| `subscription.failed` | la consulta de una suscripción ya no puede correr | `subscription`, `error`, `message` |
| `query.rows` | un lote de un `query.stream` de esta conexión | `id` (de su petición), `rows` |
| `query.trace` | un evento de la [traza](Rest.md#trace) de un `query.stream` con `options.trace`, a medida que pasa | `id` (de su petición), `event` (`start` con el span, o `end` con su `id`, `durationMs` y `attributes`) |
| `backup.started`, `backup.finished` | (9.45.0) empezó o terminó (completo, detenido, cancelado o con error) un backup o una restauración de un source; para quien tiene la acción `backup` | `schema`, `kind`, `moment`, `source`, `id`, `rows`, `error` |
| `stageBackup.started`, `stageBackup.finished` | (9.45.0) empezó el backup de un stage, o terminaron todos sus sources | `schema`, `moment`, `stage`, `id`, `state`, `rows`, `sources`, `error` |
| `workspace.changed` | cambió algo en el workspace del esquema (una conexión a la raíz: en cualquiera): `added`, `removed`, `schema`, `env` o `files` | `path`, `kind`, `files`, `at` |

```json
→ { "jsonrpc": "2.0", "id": 7, "method": "query.executeQueued", "params": { "topic": "countries", "query": "Countries.map(p => [p.iso3, p.name])", "chunk": 1000, "notify": true } }
← { "jsonrpc": "2.0", "id": 7, "result": { "queueId": "q-123" } }
← { "jsonrpc": "2.0", "method": "queue.completed", "params": { "queueId": "q-123", "ok": true, "rows": 250 } }
```

Si el esquema deja de estar `ready`, las peticiones responden un error con `status: 503`; la conexión sigue abierta y vuelve a
funcionar cuando el esquema se recupera.

El documento AsyncAPI del transporte está en `GET /asyncapi` (y `/asyncapi.json`). Desde Node, el
[cliente](../clients/index.md) usa este transporte con una URL `ws://`.

## Streaming {#streaming}

`query.stream` lee en streaming, como [REST](Rest.md#streaming) con NDJSON: las filas llegan en
notificaciones `query.rows` con el `id` de la petición, un lote cada una, y la respuesta de la petición dice cuántas
fueron.

```json
→ { "jsonrpc": "2.0", "id": 9, "method": "query.stream", "params": { "query": "Products.map(p => p.id)", "options": { "batchSize": 50 } } }
← { "jsonrpc": "2.0", "method": "query.rows", "params": { "id": 9, "rows": [ { "id": 1 }, { "id": 2 }, "…" ] } }
← { "jsonrpc": "2.0", "method": "query.rows", "params": { "id": 9, "rows": [ "…" ] } }
← { "jsonrpc": "2.0", "id": 9, "result": { "rows": 77 } }
```

- Necesita un `id`, y un stream a la vez por `id`; una conexión a la raíz no tiene. El siguiente lote se lee cuando
  salió el anterior.
- Un error, antes o después del primer lote, es la respuesta de error de la petición, como la daría `query.execute`
  (`TooManyRowsError`, `StreamNotSupportedError` para una escritura o una consulta que λORM resuelve en memoria).
- Con `options.trace: true`, los eventos de su [traza](Rest.md#trace) llegan como notificaciones `query.trace` entre
  los `query.rows`.
- `query.cancel { id }` lo detiene: responde `{ "cancelled": true }` (`false` cuando ningún stream tiene ese `id`), y
  el stream responde `{ "rows": n, "cancelled": true }`. Cerrar la conexión detiene sus streams.

```json
→ { "jsonrpc": "2.0", "id": 10, "method": "query.cancel", "params": { "id": 9 } }
← { "jsonrpc": "2.0", "id": 10, "result": { "cancelled": true } }
← { "jsonrpc": "2.0", "id": 9, "result": { "rows": 150, "cancelled": true } }
```
