# Streams e arquivos {#streams}

## Leitura em streaming {#stream}

```go
func (c *Client) Stream(ctx context.Context, query string, data any, options *QueryOptions) (*Stream, error)
```

`Stream` lê uma consulta um lote por vez, à medida que o gateway a lê: o resultado inteiro nunca fica em memória, nem
no gateway nem no programa. Funciona como `sql.Rows`:

| Método | |
| --- | --- |
| `Next() bool` | avança para o próximo lote; `false` no fim, ou diante de um erro |
| `Decode(v any) error` | decodifica as linhas do lote atual em `v`, um ponteiro para um slice (`*[]Order`, `*[]map[string]any`…) |
| `Batch() []json.RawMessage` | as linhas do lote atual, cada uma como seu JSON |
| `Err() error` | o erro que terminou o stream; `nil` se terminou bem, ou foi fechado |
| `Close() error` | para o stream; antes do fim, a leitura no gateway também para |

```go
s, err := gw.Stream(ctx, "Orders.include(p => p.details)", nil, &gateway.QueryOptions{BatchSize: 500})
if err != nil {
	return err
}
defer s.Close()
for s.Next() {
	var orders []Order
	if err := s.Decode(&orders); err != nil {
		return err
	}
	process(orders)
}
return s.Err()
```

- `QueryOptions.BatchSize` são as linhas de cada lote, de 1 a 10 000 (0: o padrão do gateway).
- Por REST é `POST /execute` com `Accept: application/x-ndjson` ([REST](../../data-gateway/Rest.md#streaming)); por
  WebSocket, `query.stream` ([WebSocket](../../data-gateway/WebSocket.md#streaming)). No MCP falha com o código
  `unsupported`.
- Só leituras: uma escrita falha com o código `invalid` (`StreamNotSupportedError`).
- Um erro antes das primeiras linhas pode vir de `Stream` ou de `Err`; um posterior (o do gateway, com o mesmo código
  que o de `Execute`) vem de `Err`. Um stream cortado antes do fim é o código `transport`.
- Sair do laço antes está tudo bem: `defer s.Close()` para a leitura no gateway.

## Arquivos das propriedades {#files}

`gw.Files` é para as propriedades cujo valor é a chave de um arquivo num armazenamento (`files.properties` do gateway,
[Arquivos de propriedades](../../data-gateway/Configuration.md#files)). O gateway assina URLs de vida curta e os bytes
vão entre o programa e o armazenamento, nunca pelo gateway. REST e WebSocket (no MCP, `unsupported`).

!!! note
    Os arquivos ainda não estão disponíveis no gateway: estes métodos respondem 501 (o código `internal`, status 501).

| Método | Responde |
| --- | --- |
| `Files.List(ctx)` | `[]FileProperty{Entity, Property, Storage, MaxBytes, Types}`: as propriedades que guardam arquivos que a credencial vê |
| `Files.Upload(ctx, entity, property, FileUploadRequest{Name, Type, Size})` | `FileUpload{Key, URL, Method, Headers, ExpiresAt}`: uma URL assinada para enviar um arquivo (escrita na entidade; seu tipo e tamanho dentro do que seu armazenamento aceita) |
| `Files.URL(ctx, entity, property, key)` | `FileURL{URL, ExpiresAt}`: uma URL assinada para ler o arquivo que uma linha guarda |

```go
up, err := gw.Files.Upload(ctx, "Products", "photo", gateway.FileUploadRequest{Name: "mate.jpg", Type: "image/jpeg", Size: size})
// uma requisição com up.Method e up.Headers para up.URL, com os bytes como corpo; depois guardar up.Key com um update
_, err = gw.Execute(ctx, "Products.update(p => ({ photo: key })).filter(p => p.id == id)", map[string]any{"key": up.Key, "id": 77}, nil)
link, err := gw.Files.URL(ctx, "Products", "photo", up.Key)
```

## Notificações e assinaturas {#on}

!!! note
    As assinaturas das mudanças dos dados e as notificações ainda não estão disponíveis no gateway: ele responde 501
    ([Mudanças](../../data-gateway/Changes.md)). A API do cliente já está aí, por WebSocket.

Precisam de uma conexão `ws://` ou `wss://`; em qualquer outro transporte falham com o código `unsupported`.

```go
func (c *Client) Subscribe(ctx context.Context, to SubscribeTarget, listener func(Event)) (*Subscription, error)
func (c *Client) On(event string, listener func(params json.RawMessage)) (off func(), err error)
```

- `SubscribeTarget{Entity: "Orders"}` segue as escritas de uma entidade (cada escrita: sua ação, as chaves que sua
  view vê, a contagem); `SubscribeTarget{Query: …, Data: …}` o resultado de uma consulta, e
  `SubscribeTarget{Name: …, Data: …}` o de uma consulta nomeada (seu resultado agora em `Subscription.Result`, e de novo
  quando muda).
- O listener recebe `Event{Type, Subscription, Params}`; `Type` é `gateway.EventDataChanged` (`data.changed`),
  `EventQueryChanged` (`query.changed`) ou `EventSubscriptionFailed` (`subscription.failed`).
- `sub.Unsubscribe(ctx)` termina uma assinatura.
- `On` escuta uma notificação do gateway: `EventQueueCompleted` e `EventQueueFailed` (quando termina um
  `ExecuteQueued` desta conexão), `EventSchemaStatusChanged`. Responde a função que para de escutar.
- Os listeners rodam na goroutine que lê o socket: não devem bloquear (passe o trabalho para um canal).

```go
gw, err := gateway.Connect(ctx, "ws://localhost:8083/northwind", gateway.WithAPIKey(key))
sub, err := gw.Subscribe(ctx, gateway.SubscribeTarget{Entity: "Orders"}, func(e gateway.Event) {
	events <- e
})
defer sub.Unsubscribe(ctx)
```
