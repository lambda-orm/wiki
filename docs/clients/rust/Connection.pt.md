# Conexão {#connection}

`Client::connect(connection, options)` conecta a **um schema** de um Data Gateway e dá um `Client`. Cada operação é
`async`. Um `Client` pode ser clonado e usado a partir de várias tarefas: os clones compartilham a conexão.

```rust
use lambdaorm_gateway::{Client, Options};

let gw = Client::connect("http://localhost:8080/northwind", Options::new().api_key(std::env::var("GATEWAY_KEY")?)).await?;
// …
gw.close().await;
```

## A string de conexão {#connection-string}

O esquema da URL escolhe o transporte:

| String de conexão | Transporte | `gw.transport()` |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`transports.http`) | `Transport::Http` (`http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket (`transports.webSocket`), com notificações | `Transport::WebSocket` (`ws`) |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) | `Transport::McpHttp` (`mcp+http`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, o antigo | `Transport::McpSse` (`mcp+sse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP sobre WebSocket, não padrão | `Transport::McpWebSocket` (`mcp+ws`) |

`transport.as_str()` (e `Display`) dão o nome entre parênteses, como os outros clientes o escrevem.

- O **path** é a rota do schema (`iot/v1`, depois do `basePath` do gateway se ele tiver um). Uma URL sem schema
  (`http://localhost:8080`) é uma conexão à raiz do gateway: `general().schemas()` lista seus schemas.
- A URL pode levar `?timeout=<ms>` e `?stage=<stage>`; qualquer outro parâmetro é um erro.
- **Uma credencial na URL é um erro**: `user:pass@`, `?apiKey=`, `?token=`, `?password=`… A credencial vai nas opções,
  ou no ambiente.
- `Client::connect("", …)` pega a URL de `DATA_GATEWAY_URL`.

Como escolher: **REST** é o padrão, sem estado e fácil de pôr atrás de um balanceador; **WebSocket** mantém uma conexão
para muitas requisições pequenas (e é o previsto para as notificações); **MCP** é o protocolo
dos agentes de IA: o cliente também o fala, então um programa pode chamar as mesmas ferramentas que um agente vê. Cada
operação desta seção funciona igual nos três, exceto onde uma página disser outra coisa
([Transportes](../../data-gateway/Transports.md)).

## Autenticação {#authentication}

`Options` é um builder: `Options::new()` e um método por opção.

| `Options` | Ambiente | Enviado como |
| --- | --- | --- |
| `.api_key(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>` |
| `.api_key_header(header)` | | o cabeçalho da API key, quando o gateway usa outro |
| `.token(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `.token_fn(\|\| async { … })` | | `Authorization: Bearer <token>`, pedido em cada requisição (e ao abrir um WebSocket) |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic` (um gateway com autenticação local do tipo `basic`) |

- Uma opção dada vence sua variável de ambiente.
- Um token (fixo ou de `.token_fn`) vai antes do usuário e da senha: com ambos, `Basic` não é enviado.
- Um usuário com dois-pontos (`:`) é um erro.
- Que credencial o gateway aceita, e o que cada papel pode fazer: [Segurança](../../data-gateway/Security.md).

```rust
// uma API key em outro cabeçalho
let gw = Client::connect("http://localhost:8080/northwind",
    Options::new().api_key(std::env::var("GATEWAY_KEY")?).api_key_header("X-Northwind-Key")).await?;

// um usuário do gateway e sua senha
let gw = Client::connect("https://gw.example.com/northwind",
    Options::new().basic("ana", std::env::var("ANA_PASSWORD")?)).await?;
```

### Tokens de um provedor de identidade (JWT / OIDC) {#oidc}

Com um gateway que valida os tokens de um provedor de identidade ([JWT / OIDC](../../data-gateway/Security.md#jwt)),
`.token_fn` pede o token quando é preciso, então sempre vai o token que a biblioteca do seu provedor renovou. O cliente
não tem um fluxo OIDC próprio: a função dá o token. Ela é `Fn() -> Future<Output = Result<String, String>>`,
`Send + Sync + 'static`:

```rust
let gw = Client::connect("https://gw.example.com/northwind", Options::new().token_fn(|| async {
    // p. ex. o access token que sua biblioteca OIDC mantém válido
    std::env::var("TOKEN").map_err(|e| e.to_string())
})).await?;
```

Por WebSocket o token é pedido uma vez, ao abrir o socket.

## Opções {#options}

| `Options` | Padrão | |
| --- | --- | --- |
| `.timeout(Duration)` | 30 s (`lambdaorm_gateway::DEFAULT_TIMEOUT`), ou `?timeout=<ms>` | quanto cada operação pode durar antes de falhar com `ErrorCode::Timeout` |
| `.stage(stage)` | `?stage=` da URL | o stage de cada consulta, a menos que suas opções digam outro |
| `.header(name, value)` | | qualquer outro cabeçalho, em cada requisição (e no handshake de um WebSocket) |
| `.traceparent(\|\| …)` | o span do OpenTelemetry (feature `opentelemetry`) | o contexto W3C do trace de cada requisição ([abaixo](#traceparent)) |
| `.truncated_rows()` | | MCP: uma lista cortada em `mcp.maxRows` dá suas linhas cortadas (`{ rows, truncated, … }`) em vez do erro `Truncated` |

### Stage, view e contexto {#stage-view-context}

O stage, a view (a `view.role` com que o usuário trabalha) e o contexto de uma requisição vão nas opções de cada
consulta, `QueryOptions`; a conexão dá só um stage padrão. Seus campos são `Option`: preencha os que precisar e
`..Default::default()` o resto.

```rust
use lambdaorm_gateway::QueryOptions;

let options = QueryOptions {
    stage: Some("default".into()),
    view: Some("shop.reader".into()),
    context: Some(serde_json::from_value(json!({ "tenant": "north" }))?),
    ..Default::default()
};
let rows = gw.execute("Orders.filter(p => p.customerId == id)", json!({ "id": "ALFKI" }), Some(&options)).await?;
```

- `stage`: `None`, o de `.stage` (ou `?stage=`), senão o padrão do papel.
- `view`: uma das views do schema que a credencial pode usar (`gw.schema().views()`); `None`, a primeira.
- `context`: só as chaves que o schema deixa o cliente escolher ([o contexto](../../data-gateway/Security.md#context)).

Os repositórios (`RepositoryOptions { stage, view }`) e as transações (`TransactionOptions { stage, view }`) também os
recebem. Todas as opções de uma consulta: [Consultas](Queries.md#options).

### O trace de cada requisição {#traceparent}

`.traceparent(|| -> Option<String>)` dá o `traceparent` W3C de cada requisição: o gateway (≥ 9.6) continua o trace, e
seu log leva seu id. Por HTTP (REST, MCP) vai no cabeçalho `traceparent` (e no handshake de um WebSocket); por um
WebSocket, no `params._meta.traceparent` de cada mensagem. `None`, um valor vazio, um que não é um cabeçalho válido, ou
uma função que entra em pânico não enviam nada: um trace nunca faz uma requisição falhar. A função não recebe
argumentos: leia nela o span atual da sua biblioteca de traces.

```rust
let options = Options::new().traceparent(|| std::env::var("TRACEPARENT").ok());
```

**Com OpenTelemetry nada é escrito** (a feature `opentelemetry` do crate, sobre `opentelemetry` 0.33): sem
`.traceparent`, o cliente envia o span de `opentelemetry::Context::current()` (`active_traceparent()`): o de um future
executado com `.with_context(cx)`, ou o de um span tornado atual.

## O endereço de management {#management}

A conexão desta página é a uma porta de dados (`http`, `webSocket`, `mcpHttp`). A administração do gateway
(workspaces, `lambdaORM.yaml`, `push`, `pull`, `build`…) está em outra porta, `management`, com suas próprias sessões:
o módulo `admin` se conecta a ela com `AdminClient::new("http://localhost:9090")?` ([Administração](Admin.md)).

## Ciclo de vida {#lifecycle}

- `connect` abre o transporte: para WebSocket abre o socket; para MCP abre a sessão de MCP (`initialize`). Uma falha aí
  é `ErrorCode::Transport` (ou `Unauthorized`).
- `gw.close().await` fecha o socket ou a sessão de MCP. Chame-o uma vez, quando o programa termina.
- Um `Client` (e seus clones) serve a todas as tarefas. Um WebSocket leva as requisições de todas por um socket; os
  listeners de `on` e `subscribe` rodam na tarefa que o lê, e não devem bloquear.
- Se um WebSocket cair, suas operações pendentes falham com `ErrorCode::Transport`: conecte de novo.
