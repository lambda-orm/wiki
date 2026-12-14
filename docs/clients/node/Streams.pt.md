# Streams e arquivos {#streams}

## Leitura em streaming {#stream}

`stream<T = any>(query, data?, options?): AsyncIterable<T>` lê uma consulta em streaming: suas linhas chegam à medida
que o gateway as lê do banco de dados, um lote por vez, e o resultado inteiro nunca fica em memória, nem no gateway nem
na aplicação. É para leituras maiores que uma página: uma exportação, um relatório, uma cópia para outro sistema.

```ts
interface Product { name: string, price: number }

for await (const p of gateway.stream<Product>('Products.map(p => ({ name: p.name, price: p.price }))', {}, { batchSize: 500 })) {
	console.log(p.name, p.price)
}
```

`streamBatches<T = any>(query, data?, options?): AsyncIterable<T[]>` dá as mesmas linhas um lote por vez, para código
que as escreve em blocos:

```ts
import { createWriteStream } from 'fs'

const out = createWriteStream('orders.ndjson')
for await (const batch of gateway.streamBatches('Orders.include(p => p.details)', {}, { batchSize: 1000 })) {
	out.write(batch.map(row => JSON.stringify(row)).join('\n') + '\n')
}
out.end()
```

- **`batchSize`** (1 a 10 000) são as linhas de cada lote que o gateway lê. As demais opções da consulta (`stage`,
  `view`, `context`, `includeNull`…) funcionam como em `execute`.
- **Transportes**: REST (`POST /execute` com `Accept: application/x-ndjson`, uma linha por registro:
  [REST](../../data-gateway/Rest.md#streaming)) e WebSocket (`query.stream`:
  [WebSocket](../../data-gateway/WebSocket.md#streaming)). No MCP falha na hora com o código `unsupported`.
- **Parar**: sair do laço (`break`, `return`, uma exceção) para a leitura no gateway; sobre REST o cliente fecha a
  requisição.
- **Só leituras**: uma escrita, ou uma consulta entre fontes, falha com o código `invalid`.
- **Erros**: um erro antes das primeiras linhas é lançado pela primeira iteração; um depois de algumas linhas chega no
  laço, onde aconteceu. Um stream que termina sem sua última linha foi cortado: o código `transport`.
- **Timeout**: o `timeout` da conexão é a espera pelas primeiras linhas, não pela leitura inteira.
- O `maxRows` do papel não limita um stream: é para isso que serve um stream.

Pela linha de comando, `dgw stream <query> --batch-size 500 > rows.ndjson` faz o mesmo
([dgw](../cli/index.md#stream)).

## Os arquivos do gateway {#files}

Algumas propriedades do esquema guardam a chave de um arquivo em um armazenamento (`files.properties` da
[configuração](../../data-gateway/Configuration.md#files)). O gateway assina URLs de curta duração, e os bytes vão
entre a aplicação e o armazenamento, nunca através do gateway. `gateway.files` tem três métodos:

| Método | O que responde |
| --- | --- |
| `files.list()` | as propriedades com arquivos que a credencial vê: `[{ entity, property, storage, maxBytes, types? }]` |
| `files.upload(entity, property, { name?, type?, size })` | uma URL assinada para enviar um arquivo: `{ key, url, method, headers?, expiresAt }` |
| `files.url(entity, property, key)` | uma URL assinada para ler o arquivo de uma chave: `{ url, expiresAt }` |

```ts
import { readFile } from 'fs/promises'

const bytes = await readFile('mate.png')
const upload = await gateway.files.upload('Products', 'photo', { name: 'mate.png', type: 'image/png', size: bytes.length })
await fetch(upload.url, { method: upload.method, headers: upload.headers, body: bytes })
await gateway.execute('Products.update(p => ({ photo: key })).filter(p => p.id == id)', { id: 1, key: upload.key })

const { url } = await gateway.files.url('Products', 'photo', upload.key)
```

Enviar precisa de `write` na entidade; o tipo e o tamanho devem estar dentro do que o armazenamento aceita (um tipo
errado é o código `invalid`, um arquivo grande demais `too_large`). Os arquivos estão em REST e WebSocket; no MCP
falham com o código `unsupported`.

!!! note
    Os arquivos ainda não estão disponíveis no gateway (9.7.0): estes métodos respondem o status 501
    (`NotImplementedError`).

## Notificações e assinaturas {#subscriptions}

Sobre uma conexão WebSocket (`ws://`) o cliente tem duas formas de saber de uma mudança sem perguntar de tempos em
tempos ([Mudanças de dados](../../data-gateway/Changes.md)):

**`subscribe(target, listener)`** assina as escritas de uma entidade, ou uma consulta, cujo novo resultado chega quando
muda o que ela lê. Responde a assinatura, o primeiro resultado de uma consulta, e `unsubscribe()`:

```ts
const gateway = await connect('ws://localhost:8083/', { apiKey: process.env.GATEWAY_KEY })

const orders = await gateway.subscribe({ entity: 'Orders' }, event => console.log(event.type, event.action, event.keys))
const mine = await gateway.subscribe(
	{ query: 'Orders.filter(p => p.customerId == c).map(p => p.id)', data: { c: 'ALFKI' } },
	event => console.log(event.result))
const named = await gateway.subscribe({ name: 'Northwind.customersOf', data: { country: 'Germany' } }, event => console.log(event))
console.log(mine.result)          // o primeiro resultado
await orders.unsubscribe()
```

O listener recebe só os eventos da sua assinatura: `data.changed` (uma entidade: `action`, as `keys` que seu papel vê,
`count`), `query.changed` (uma consulta: seu novo `result`) e `subscription.failed`. Em qualquer outro transporte
`subscribe` lança um erro.

**`on(event, listener)`** escuta as notificações do gateway: `queue.completed` e `queue.failed` (quando termina uma
consulta enfileirada desta conexão) e `schema.statusChanged`. Responde a função que para de escutar. Em outro
transporte falha com o código `unsupported`.

```ts
const off = gateway.on('schema.statusChanged', params => console.log(params))
off()
```

**`executeQueued(query, topic, data?, chunk?, options?)`** enfileira uma consulta em um tópico, para o gateway
executá-la em segundo plano; sobre WebSocket, `on('queue.completed')` diz quando terminou.

!!! note
    As assinaturas, as notificações e as consultas enfileiradas ainda não estão disponíveis no gateway (9.7.0):
    `subscribe`, `executeQueued` e suas rotas respondem o status 501 (`NotImplementedError`). Os
    [listeners](../../schema/SchemaExample-Listener.md) do esquema funcionam: uma aplicação que precisa reagir a uma
    mudança pode fazê-lo em um listener, ou no mesmo caso de uso que escreve ([Transações](Transactions.md)).
