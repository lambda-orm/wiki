# Conexão {#connection}

`gateway.Connect(ctx, connection, options...)` conecta a **um schema** de um Data Gateway e dá um `*Client`. O `ctx`
limita só a abertura; cada operação recebe seu próprio `context.Context`. Um `*Client` pode ser usado por várias
goroutines ao mesmo tempo: abra um e compartilhe-o.

```go
gw, err := gateway.Connect(ctx, "http://localhost:8080/northwind", gateway.WithAPIKey(os.Getenv("GATEWAY_KEY")))
if err != nil {
	return err
}
defer gw.Close()
```

## A string de conexão {#connection-string}

O esquema da URL escolhe o transporte:

| String de conexão | Transporte | `gw.Transport()` |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`transports.http`) | `gateway.TransportHTTP` (`http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket (`transports.webSocket`), com notificações | `gateway.TransportWebSocket` (`ws`) |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) | `gateway.TransportMCPHTTP` (`mcp+http`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, o antigo | `gateway.TransportMCPSSE` (`mcp+sse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP sobre WebSocket, não padrão | `gateway.TransportMCPWebSocket` (`mcp+ws`) |

- O **path** é a rota do schema (`iot/v1`, depois do `basePath` do gateway se ele tiver um). Uma URL sem schema
  (`http://localhost:8080`) é uma conexão à raiz do gateway: `General.Schemas` lista seus schemas.
- A URL pode levar `?timeout=<ms>` e `?stage=<stage>`; qualquer outro parâmetro é um erro.
- **Uma credencial na URL é um erro**: `user:pass@`, `?apiKey=`, `?token=`, `?password=`… A credencial vai nas opções,
  ou no ambiente.
- `Connect(ctx, "")` pega a URL de `DATA_GATEWAY_URL`.

Como escolher: **REST** é o padrão, sem estado e fácil de pôr atrás de um balanceador; **WebSocket** mantém uma conexão
para muitas requisições pequenas (e é o previsto para as notificações); **MCP** é o protocolo dos agentes de IA: o
cliente também o fala, então um programa pode chamar as mesmas ferramentas que um agente vê. Cada operação desta seção
funciona igual nos três, exceto onde uma página disser outra coisa ([Transportes](../../data-gateway/Transports.md)).

## Autenticação {#authentication}

| Opção | Ambiente | Enviado como |
| --- | --- | --- |
| `WithAPIKey(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>` |
| `WithAPIKeyHeader(header)` | | o cabeçalho da API key, quando o gateway usa outro |
| `WithToken(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `WithTokenFunc(f)` | | `Authorization: Bearer <f(ctx)>`, pedido em cada requisição (e ao abrir um WebSocket) |
| `WithBasic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic` (um gateway com autenticação local do tipo `basic`) |

- Uma opção dada vence sua variável de ambiente.
- Um token (fixo ou de `WithTokenFunc`) vai antes do usuário e da senha: com ambos, `Basic` não é enviado.
- Um usuário com dois-pontos (`:`) é um erro.
- Que credencial o gateway aceita, e o que cada papel pode fazer: [Segurança](../../data-gateway/Security.md).

```go
// uma API key em outro cabeçalho
gw, err := gateway.Connect(ctx, "http://localhost:8080/northwind",
	gateway.WithAPIKey(os.Getenv("GATEWAY_KEY")), gateway.WithAPIKeyHeader("X-Northwind-Key"))

// um usuário do gateway e sua senha
gw, err := gateway.Connect(ctx, "https://gw.example.com/northwind", gateway.WithBasic("ana", os.Getenv("ANA_PASSWORD")))
```

### Tokens de um provedor de identidade (JWT / OIDC) {#oidc}

Com um gateway que valida os tokens de um provedor de identidade ([JWT / OIDC](../../data-gateway/Security.md#jwt)),
`WithTokenFunc` pede o token quando é preciso, então sempre vai o token que a biblioteca do seu provedor renovou. O
cliente não tem um fluxo OIDC próprio: a função dá o token.

```go
gw, err := gateway.Connect(ctx, "https://gw.example.com/northwind",
	gateway.WithTokenFunc(func(ctx context.Context) (string, error) {
		token, err := tokenSource.Token() // p. ex. um oauth2.TokenSource do seu provedor
		if err != nil {
			return "", err
		}
		return token.AccessToken, nil
	}))
```

Por WebSocket o token é pedido uma vez, ao abrir o socket.

## Opções {#options}

| Opção | Padrão | |
| --- | --- | --- |
| `WithTimeout(d)` | 30 s (`gateway.DefaultTimeout`), ou `?timeout=<ms>` | quanto cada operação pode durar antes de falhar com o código `timeout`; o `ctx` da chamada pode terminá-la antes |
| `WithStage(stage)` | `?stage=` da URL | o stage de cada consulta, a menos que suas opções digam outro |
| `WithHeader(name, value)` | | qualquer outro cabeçalho, em cada requisição (e no handshake de um WebSocket) |
| `WithTraceparent(f)` | o span do OpenTelemetry no `ctx` | o contexto W3C do trace de cada requisição ([abaixo](#traceparent)) |
| `WithTruncatedRows()` | | MCP: uma lista cortada em `mcp.maxRows` dá suas linhas cortadas (`{ rows, truncated, … }`) em vez do erro `truncated` |
| `WithHTTPClient(client)` | um compartilhado por todas as conexões | (0.14.0) um `http.Client` do programa: seu proxy, seus certificados ou seu pool. Seu `Timeout` é da resposta inteira, também de um stream: use `WithTimeout` |

### Stage, view e contexto {#stage-view-context}

O stage, a view (a `view.role` com que o usuário trabalha) e o contexto de uma requisição vão nas opções de cada
consulta, `*gateway.QueryOptions`; a conexão dá só um stage padrão.

```go
rows, err := gw.Execute(ctx, "Orders.filter(p => p.customerId == id)", map[string]any{"id": "ALFKI"},
	&gateway.QueryOptions{Stage: "default", View: "shop.reader", Context: map[string]any{"tenant": "north"}})
```

- `Stage`: vazio, o de `WithStage` (ou `?stage=`), senão o padrão do papel.
- `View`: uma das views do schema que a credencial pode usar (`gw.Schema.Views(ctx)`); vazio, a primeira.
- `Context`: só as chaves que o schema deixa o cliente escolher ([o contexto](../../data-gateway/Security.md#context)).

Os repositórios (`RepositoryOptions{Stage, View}`) e as transações (`TransactionOptions{Stage, View}`) também os
recebem. Todas as opções de uma consulta: [Consultas](Queries.md#options).

### O trace de cada requisição {#traceparent}

`WithTraceparent(func(ctx context.Context) string)` dá o `traceparent` W3C de cada requisição, lido do `ctx` da
operação; o gateway (≥ 9.6) continua o trace, e seu log e seu `traceresponse` levam seu id. Por HTTP (REST, MCP) vai no
cabeçalho `traceparent`; por um WebSocket, no `params._meta.traceparent` de cada mensagem. `""` é nenhum, e um trace
nunca faz uma requisição falhar. **Com OpenTelemetry nada é escrito**: sem `WithTraceparent`, o cliente envia o span do
OpenTelemetry no `ctx` de cada operação (`gateway.ActiveTraceparent(ctx)`), assim os spans do gateway ficam sob os da
aplicação: passe o `ctx` do span.

## O endereço de management {#management}

A conexão desta página é a uma porta de dados (`http`, `webSocket`, `mcpHttp`). A administração do gateway
(workspaces, `lambdaORM.yaml`, `push`, `pull`, `build`…) está em outra porta, `management`, com suas próprias sessões:
o pacote `admin` se conecta a ela com `admin.New("http://localhost:9090")` ([Administração](Admin.md)).

## Ciclo de vida {#lifecycle}

- `Connect` abre o transporte: para REST só verifica a URL; para WebSocket abre o socket; para MCP abre a sessão de MCP
  (`initialize`). Uma falha aí é o código `transport` (ou `unauthorized`).
- `gw.Close()` fecha o socket ou a sessão de MCP. Chame-o uma vez, quando o programa termina (`defer gw.Close()`).
- Um `*Client` serve a todas as goroutines. Um WebSocket leva as requisições de todas por um socket; os listeners de
  `On` e `Subscribe` rodam na goroutine que o lê, e não devem bloquear.
- Por `http(s)://` mantém até 256 conexões livres por gateway (desde a 0.14.0), assim muitas chamadas ao mesmo tempo as reutilizam.
- Se um WebSocket cair, suas operações pendentes falham com o código `transport`: conecte de novo.
