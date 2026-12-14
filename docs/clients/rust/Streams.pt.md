# Streams e arquivos {#streams}

## Leitura em streaming {#stream}

```rust
pub async fn stream(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<RowStream>
```

`stream` lê uma consulta um lote por vez, à medida que o gateway a lê: o resultado inteiro nunca fica em memória, nem
no gateway nem no programa.

| `RowStream` | |
| --- | --- |
| `next_batch().await -> Result<Option<Vec<Value>>>` | o próximo lote; `None` no fim |
| `next_batch_as::<T>().await -> Result<Option<Vec<T>>>` | o mesmo, suas linhas decodificadas em `T` |
| `close().await` | para o stream; antes do fim, a leitura no gateway também para |

```rust
use lambdaorm_gateway::QueryOptions;

let options = QueryOptions { batch_size: Some(500), ..Default::default() };
let mut s = gw.stream("Orders.include(p => p.details)", (), Some(&options)).await?;
while let Some(orders) = s.next_batch_as::<Order>().await? {
    process(orders);
}
```

- `QueryOptions::batch_size` são as linhas de cada lote, de 1 a 10 000 (`None`: o padrão do gateway).
- Por REST é `POST /execute` com `Accept: application/x-ndjson` ([REST](../../data-gateway/Rest.md#streaming)); por
  WebSocket, `query.stream` ([WebSocket](../../data-gateway/WebSocket.md#streaming)). No MCP falha com
  `ErrorCode::Unsupported`.
- Só leituras: uma escrita falha com `ErrorCode::Invalid`.
- Um erro depois das primeiras linhas (o do gateway, com o mesmo código que o de `execute`) vem de `next_batch`; um
  stream cortado antes do fim é `ErrorCode::Transport`. Um lote que não se decodifica em `T` é `ErrorCode::Internal`.
- Descartar o `RowStream` antes do fim (sair do laço com `break` ou `?`) também para a leitura no gateway.

## Arquivos das propriedades {#files}

`gw.files()` é para as propriedades cujo valor é a chave de um arquivo num armazenamento (`files.properties` do gateway,
[Arquivos de propriedades](../../data-gateway/Configuration.md#files)). O gateway assina URLs de vida curta e os bytes
vão entre o programa e o armazenamento, nunca pelo gateway. REST e WebSocket (no MCP, `Unsupported`).

!!! note
    Os arquivos ainda não estão disponíveis no gateway: estes métodos respondem 501 (`ErrorCode::Internal`, status
    501).

| Método | Responde |
| --- | --- |
| `files().list()` | `Vec<FileProperty { entity, property, storage, max_bytes, types }>`: as propriedades que guardam arquivos que a credencial vê |
| `files().upload(entity, property, &FileUploadRequest { name, kind, size })` | `FileUpload { key, url, method, headers, expires_at }`: uma URL assinada para enviar um arquivo (escrita na entidade; seu tipo e tamanho dentro do que seu armazenamento aceita) |
| `files().url(entity, property, key)` | `FileUrl { url, expires_at }`: uma URL assinada para ler o arquivo que uma linha guarda |

`FileUploadRequest`: `name` (`Option`, para a extensão da sua chave), `kind` (`Option`, seu tipo MIME) e `size` em
bytes.

```rust
use lambdaorm_gateway::FileUploadRequest;

let up = gw.files().upload("Products", "photo", &FileUploadRequest {
    name: Some("mate.jpg".into()),
    kind: Some("image/jpeg".into()),
    size: bytes.len() as u64,
}).await?;
// uma requisição com up.method e up.headers para up.url, os bytes como corpo; depois guardar up.key com um update
gw.execute("Products.update(p => ({ photo: key })).filter(p => p.id == id)", json!({ "key": up.key, "id": 77 }), None).await?;
let link = gw.files().url("Products", "photo", &up.key).await?;
```

## Notificações e assinaturas {#on}

!!! note
    As assinaturas das mudanças dos dados e as notificações ainda não estão disponíveis no gateway: ele responde 501
    ([Mudanças](../../data-gateway/Changes.md)). A API do cliente já está aí, por WebSocket.

Precisam de uma conexão `ws://` ou `wss://`; em qualquer outro transporte falham com `ErrorCode::Unsupported`.

```rust
pub async fn subscribe(&self, to: SubscribeTarget, listener: impl Fn(Event) + Send + Sync + 'static) -> Result<Subscription>
pub fn on(&self, event: &str, listener: impl Fn(Value) + Send + Sync + 'static) -> Result<Off>
```

- `SubscribeTarget::Entity("Orders".into())` segue as escritas de uma entidade (cada escrita: sua ação, as chaves que
  sua view vê, a contagem); `SubscribeTarget::Query { query, data }` o resultado de uma consulta, e
  `SubscribeTarget::Name { name, data }` o de uma consulta nomeada (seu resultado agora em `Subscription::result`, e de
  novo quando muda).
- O listener recebe `Event { kind, subscription, params }`; `kind` é `events::DATA_CHANGED` (`data.changed`),
  `events::QUERY_CHANGED` (`query.changed`) ou `events::SUBSCRIPTION_FAILED` (`subscription.failed`).
- `subscription.unsubscribe().await` termina uma assinatura.
- `on` escuta uma notificação do gateway: `events::QUEUE_COMPLETED` e `events::QUEUE_FAILED` (quando termina um
  `execute_queued` desta conexão), `events::SCHEMA_STATUS_CHANGED`. Responde um `Off`: `off.off()` para de escutar.
- Os listeners rodam na tarefa que lê o socket: não devem bloquear (passe o trabalho para um canal).

```rust
use lambdaorm_gateway::{events, SubscribeTarget};

let gw = Client::connect("ws://localhost:8083/northwind", Options::new().api_key(key)).await?;
let (tx, mut rx) = tokio::sync::mpsc::unbounded_channel();
let subscription = gw.subscribe(SubscribeTarget::Entity("Orders".into()), move |e| {
    let _ = tx.send(e);
}).await?;
let off = gw.on(events::SCHEMA_STATUS_CHANGED, |params| println!("{params}"))?;
// …
subscription.unsubscribe().await?;
off.off();
```
