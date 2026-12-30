# Streams e arquivos {#streams}

## Linhas em streaming {#stream}

`execute` traz o resultado inteiro de uma vez. Para uma leitura grande, `stream(query, data, options)` dá um
`RowStream`: suas linhas um lote de cada vez, à medida que o gateway as lê, nunca o resultado inteiro em memória em
nenhum dos lados ([Leitura em streaming](../index.md#stream)).

| | |
| --- | --- |
| `gw.stream(query, data, options)` → `RowStream` | inicia a leitura; `QueryOptions.batchSize(n)` linhas por lote (de 1 a 10 000; sem indicar, o padrão do gateway) |
| `stream.nextBatch()` → `ArrayNode` | espera o próximo lote; `null` no fim |
| `stream.nextBatch(Order.class)` → `List<Order>` | o próximo lote decodificado numa classe; `null` no fim |
| `stream.close()` | o interrompe: antes do fim, a leitura no gateway também para |

`gw.forEachRow(query, data, options, row -> …)` (0.11.0) executa uma consulta e dá suas linhas uma a uma, sem o resultado
inteiro em memória como JSON. A resposta está completa antes da primeira linha, então um erro chega antes de qualquer
uma delas; uma transação também o tem.

`gw.readRows(query, data, options, row -> …)` (0.12.0) faz o mesmo, mas dá cada linha enquanto as outras chegam: o mais rápido para um
resultado grande. Um erro da consulta continua chegando antes de qualquer linha; um da conexão pode chegar depois de algumas. De uma transação:
`tx.readRows(query, data, row -> …)`.

```java
try (RowStream s = gw.stream("Orders.include(p => p.details)", null, new QueryOptions().batchSize(500))) {
	for (List<Order> batch; (batch = s.nextBatch(Order.class)) != null; ) {
		process(batch);
	}
}
```

Como JSON:

```java
try (RowStream s = gw.stream("Products.filter(p => p.price > min)", Map.of("min", 10), null)) {
	for (ArrayNode batch = s.nextBatch(); batch != null; batch = s.nextBatch()) {
		batch.forEach(row -> System.out.println(row.get("name").asText()));
	}
}
```

- **Transportes**: REST (`POST /execute` com `Accept: application/x-ndjson`, uma linha por lote) e WebSocket
  (`query.stream`, os lotes como `query.rows`). No MCP é `UNSUPPORTED`.
- **Só leituras**: uma escrita é `INVALID` (`StreamNotSupportedError`).
- **Erros**: um antes das primeiras linhas vem de `stream`; um depois delas (com o mesmo código do `execute`) vem de
  `nextBatch`. Um stream cortado antes do fim é `TRANSPORT`.
- **Parar**: sair do laço e fechar o stream (try-with-resources) para a leitura no gateway: por REST o corpo é
  fechado, por WebSocket o cliente envia `query.cancel`.

## Arquivos de propriedades {#files}

Uma propriedade pode guardar um arquivo num armazenamento (`files.properties` do gateway): o gateway assina URLs de
vida curta e os bytes vão entre quem chama e o armazenamento ([Arquivos](../../data-gateway/Rest.md#files)). REST e
WebSocket.

| `gw.files()` | |
| --- | --- |
| `.list()` → `List<FileProperty>` | as propriedades com arquivos que a credencial vê: `entity`, `property`, `storage`, `maxBytes`, `types` |
| `.upload(entity, property, new FileUploadRequest(name, type, size))` → `FileUpload` | uma URL assinada para enviar um arquivo (escrita na entidade; tipo e tamanho dentro do que o armazenamento aceita): `key`, `url`, `method`, `headers`, `expiresAt` |
| `.url(entity, property, key)` → `FileUrl` | uma URL assinada para ler o arquivo de uma linha: `url`, `expiresAt` |

```java
FileUpload up = gw.files().upload("Products", "photo", new FileUploadRequest("mate.png", "image/png", bytes.length));
HttpRequest.Builder put = HttpRequest.newBuilder(URI.create(up.url())).method(up.method(), BodyPublishers.ofByteArray(bytes));
up.headers().forEach(put::header);
http.send(put.build(), BodyHandlers.discarding());
gw.execute("Products.update(p => ({ photo: key })).filter(p => p.id == id)", Map.of("key", up.key(), "id", 1), null);
FileUrl read = gw.files().url("Products", "photo", up.key());
```

Um arquivo de um tipo que seu armazenamento não aceita é `INVALID` (status 415).

## Notificações e assinaturas {#notifications}

!!! note "Ainda não disponível"
    O gateway responde `501` às execuções enfileiradas (`executeQueued`), então `QUEUE_COMPLETED` e `QUEUE_FAILED`
    ainda não chegam. As assinaturas ([Mudanças de dados](../../data-gateway/Changes.md)) e `SCHEMA_STATUS_CHANGED`
    funcionam.

Por um WebSocket (`ws://`, `wss://`) o gateway pode enviar notificações; nos outros transportes `on` e `subscribe` são
`UNSUPPORTED`. Os listeners rodam na thread que lê o socket: não devem bloquear (passe o trabalho a um executor).

| | |
| --- | --- |
| `gw.on(event, listener)` → `AutoCloseable` | escuta uma notificação: `GatewayClient.QUEUE_COMPLETED`, `QUEUE_FAILED` (um `executeQueued` desta conexão terminou), `SCHEMA_STATUS_CHANGED`; `close()` para de escutar |
| `gw.subscribe(SubscribeTarget.entity("Orders"), listener)` → `Subscription` | as escritas de uma entidade: cada escrita, sua ação, as chaves que sua view vê, a contagem |
| `gw.subscribe(SubscribeTarget.query(query, data), listener)` | o resultado de uma consulta, agora e de novo quando muda |
| `gw.subscribe(SubscribeTarget.named(name, data), listener)` | o mesmo com uma consulta nomeada |
| `subscription.id()`, `.result()`, `.unsubscribe()`, `.close()` | seu id, o resultado atual (de uma consulta), o fim |

O listener de `subscribe` recebe só os `GatewayEvent` dessa assinatura (`type`: `data.changed`, `query.changed`,
`subscription.failed`; `subscription`; `params`).

```java
try (Subscription s = gw.subscribe(SubscribeTarget.entity("Orders"),
		e -> executor.submit(() -> refresh(e.params())))) {
	// … while the application runs
}
```
