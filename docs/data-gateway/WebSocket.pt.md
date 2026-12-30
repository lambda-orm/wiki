# API WebSocket {#websocket-api}

O transporte `webSocket` oferece as operações da API REST sobre **uma única conexão JSON-RPC 2.0 persistente**, além de
**notificações** que o REST não pode oferecer: o fim de uma execução enfileirada, as mudanças de estado do esquema e
do seu workspace, e as [mudanças dos dados](Changes.md#subscriptions) que assinou. Use-o para um processo que envia muitas consultas, ou que quer saber quando algo muda.

```yaml
transports:
  webSocket:
    port: 8083
```

A conexão é aberta na rota do esquema, `ws://localhost:8083/iot/v1` (`ws://localhost:8083/` para um único
esquema na raiz), e é autenticada no upgrade com os mesmos headers do REST (um navegador, que não pode enviar headers,
os envia nos subprotocolos: [Transportes](Transports.md#websocket)). Uma conexão à raiz de um gateway com vários
esquemas tem apenas `general.*` e `gateway.schemas`. Quando seu esquema é removido, uma conexão é fechada com o código
`4404`.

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

Os `params` são o corpo (ou os parâmetros de rota) do método REST equivalente. Um erro traz em `data` o
`name` e o `status` HTTP que o REST teria respondido. Para um nome da consulta que não existe, `data.suggestions` tem os mais próximos.

## Métodos {#methods}

| Método | Params | Equivalente REST |
| --- | --- | --- |
| `general.version` | — | `GET /version` |
| `general.health` | — | `GET /health` |
| `general.ping` | — | `GET /ping` |
| `general.whoami` | — | `GET /whoami` |
| `gateway.schemas` | — (apenas na raiz) | `GET /schemas` |
| `query.execute` | `query`, `data?`, `options?` | `POST /execute` |
| `query.stream` | `query`, `data?`, `options?` (`batchSize`) | `POST /execute` com `Accept: application/x-ndjson` ([streaming](#streaming)) |
| `query.cancel` | `id` (do `query.stream`) | — |
| `query.script` | `script`, `data?`, `options?` | `POST /script` |
| `procedure.call` | `name`, `parameters?`, `options?` | `POST /call/{name}` |
| `transaction.begin` | `stage?`, `view?` | `POST /transactions` |
| `transaction.commit` / `transaction.rollback` | `id` | `POST /transactions/{id}/commit`, `…/rollback` |
| `queries.list` | — | `GET /queries` |
| `queries.execute` | `name` (`[namespace.]name`), `data?`, `options?` | `POST /queries/{name}` |
| `approvals.status` (ainda não disponível) | `id` | `GET /approvals/{id}` ([escritas que aguardam](Security.md#approvals)) |
| `files.list` / `files.upload` / `files.url` | — / `entity`, `property`, `name`, `type`, `size` / `entity`, `property`, `key` | `GET /files…` ([arquivos](Rest.md#files)) |
| `query.executeQueued` (ainda não disponível) | `topic`, `query`, `data?`, `chunk?`, `options?`, `notify?` | `POST /execute-queued` |
| `query.plan` | `query`, `options?` | `POST /plan` |
| `query.metadata` | `query`, `options?` | `POST /metadata` (a ação `metadata.read`) |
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
| `backups.list` / `backups.get` | `source` / `source`, `id`, `kind?` | `GET /sources/{source}/backups[/{id}]` (a ação `backup`) |
| `backups.start` | `source`, `objects?`, `encrypt?`, `compression?` | `POST /sources/{source}/backups` |
| `backups.stop` / `backups.resume` / `backups.cancel` | `source`, `id` | `POST /sources/{source}/backups/{id}/stop`, `…/resume`, `…/cancel` |
| `backups.restore` | `source`, `id`, `target?`, `replace?`, `objects?`, `identity?`, `unsigned?` | `POST /sources/{source}/backups/{id}/restore` |
| `backups.delete` | `source`, `id` | `DELETE /sources/{source}/backups/{id}` |
| `stageBackups.list` / `stageBackups.get` | `stage` / `stage`, `id` | `GET /stages/{stage}/backups[/{id}]` |
| `stageBackups.start` | `stage`, `encrypt?`, `compression?` | `POST /stages/{stage}/backups` |
| `stageBackups.stop` / `stageBackups.resume` / `stageBackups.cancel` | `stage`, `id` | `POST /stages/{stage}/backups/{id}/stop`, `…/resume`, `…/cancel` |
| `stageBackups.delete` | `stage`, `id` | `DELETE /stages/{stage}/backups/{id}` |
| `subscribe.entity` | `entity` | `GET /subscribe?entity=` ([Mudanças dos dados](Changes.md#subscriptions)) |
| `subscribe.query` | `query` ou `name`, `data?` | `GET /subscribe?query=` / `?name=` |
| `unsubscribe` | `subscription` | — |

As [permissões](Security.md#permissions) e as `options` são as mesmas do REST: `includeNull` e
`includeEmpty` mantêm as propriedades que são `null`, `""` ou `[]` ([REST](Rest.md#execute)), e `trace`
 dá o [trace da execução](Rest.md#trace): `query.execute` responde `{ result, trace }`.

## Notificações {#notifications}

Mensagens do servidor sem `id`:

| Notificação | Quando | Params |
| --- | --- | --- |
| `queue.completed` | (ainda não disponível) uma execução enfileirada com `query.executeQueued` e `notify: true` nesta conexão terminou | `queueId`, `ok: true`, `rows` (enviadas ao tópico) |
| `queue.failed` | (ainda não disponível) essa execução falhou | `queueId`, `ok: false`, `error` |
| `schema.statusChanged` | o esquema da conexão passou para `error` / `restarting`, ou voltou para `ready` | `path`, `status`, `reason`, `pending` |
| `data.changed` | uma escrita de uma entidade de um `subscribe.entity` | `subscription`, `entity`, `action`, `keys?`, `count?` |
| `query.changed` | o resultado de um `subscribe.query` mudou | `subscription`, `result` |
| `subscription.failed` | a consulta de uma assinatura não pode mais rodar | `subscription`, `error`, `message` |
| `query.rows` | um lote de um `query.stream` desta conexão | `id` (de sua requisição), `rows` |
| `query.trace` | um evento do [trace](Rest.md#trace) de um `query.stream` com `options.trace`, conforme acontece | `id` (de sua requisição), `event` (`start` com o span, ou `end` com o seu `id`, `durationMs` e `attributes`) |
| `backup.started`, `backup.finished` | (9.45.0) um backup ou uma restauração de um source iniciou, ou terminou (concluído, parado, cancelado, com falha); para quem tem a ação `backup` | `schema`, `kind`, `moment`, `source`, `id`, `rows`, `error` |
| `stageBackup.started`, `stageBackup.finished` | (9.45.0) o backup de um stage iniciou, ou todos os seus sources terminaram | `schema`, `moment`, `stage`, `id`, `state`, `rows`, `sources`, `error` |
| `workspace.changed` | algo mudou no workspace do esquema (uma conexão à raiz: em qualquer um): `added`, `removed`, `schema`, `env` ou `files` | `path`, `kind`, `files`, `at` |

```json
→ { "jsonrpc": "2.0", "id": 7, "method": "query.executeQueued", "params": { "topic": "countries", "query": "Countries.map(p => [p.iso3, p.name])", "chunk": 1000, "notify": true } }
← { "jsonrpc": "2.0", "id": 7, "result": { "queueId": "q-123" } }
← { "jsonrpc": "2.0", "method": "queue.completed", "params": { "queueId": "q-123", "ok": true, "rows": 250 } }
```

Se o esquema deixar de estar `ready`, as requisições respondem com um erro com `status: 503`; a conexão permanece aberta e volta a
funcionar quando o esquema se recupera.

O documento AsyncAPI do transporte está em `GET /asyncapi` (e `/asyncapi.json`). A partir do Node, o
[cliente](../clients/index.md) usa este transporte com uma URL `ws://`.

## Streaming {#streaming}

`query.stream` lê em streaming, como o [REST](Rest.md#streaming) com NDJSON: as linhas chegam em
notificações `query.rows` com o `id` da requisição, um lote cada uma, e a resposta da requisição diz quantas foram.

```json
→ { "jsonrpc": "2.0", "id": 9, "method": "query.stream", "params": { "query": "Products.map(p => p.id)", "options": { "batchSize": 50 } } }
← { "jsonrpc": "2.0", "method": "query.rows", "params": { "id": 9, "rows": [ { "id": 1 }, { "id": 2 }, "…" ] } }
← { "jsonrpc": "2.0", "method": "query.rows", "params": { "id": 9, "rows": [ "…" ] } }
← { "jsonrpc": "2.0", "id": 9, "result": { "rows": 77 } }
```

- Precisa de um `id`, e um stream por vez por `id`; uma conexão à raiz não tem. O próximo lote é lido quando o anterior
  saiu.
- Um erro, antes ou depois do primeiro lote, é a resposta de erro da requisição, como `query.execute` a daria
  (`TooManyRowsError`, `StreamNotSupportedError` para uma escrita ou uma consulta que o λORM resolve em memória).
- Com `options.trace: true`, os eventos do seu [trace](Rest.md#trace) chegam como notificações `query.trace` entre os
  `query.rows`.
- `query.cancel { id }` o interrompe: responde `{ "cancelled": true }` (`false` quando nenhum stream tem esse `id`), e o
  stream responde `{ "rows": n, "cancelled": true }`. Fechar a conexão interrompe seus streams.

```json
→ { "jsonrpc": "2.0", "id": 10, "method": "query.cancel", "params": { "id": 9 } }
← { "jsonrpc": "2.0", "id": 10, "result": { "cancelled": true } }
← { "jsonrpc": "2.0", "id": 9, "result": { "rows": 150, "cancelled": true } }
```
