# Conexão {#connection}

Um `GatewayClient` é uma conexão a **um schema** de um Data Gateway. `GatewayClient.connect(url, options)` a abre;
`close()` a encerra. Todo o resto (consultas, scripts, transações, o schema) passa por ela.

```java
import io.github.lambdaorm.gateway.GatewayClient;
import io.github.lambdaorm.gateway.GatewayOptions;
import java.time.Duration;

GatewayOptions options = GatewayOptions.builder()
	.apiKey(System.getenv("SHOP_API_KEY"))
	.timeout(Duration.ofSeconds(10))
	.build();
try (GatewayClient gw = GatewayClient.connect("http://localhost:8080/northwind", options)) {
	System.out.println(gw.transport());          // http
	System.out.println(gw.general().version());  // VersionInfo[version=9.51.0]
}
```

| | |
| --- | --- |
| `GatewayClient.connect(url, options)` | abre uma conexão; `options` null é `GatewayOptions.defaults()` (a credencial do ambiente) |
| `GatewayClient.connect(url)` | o mesmo, com a credencial do ambiente |
| `GatewayClient.connect(null)` | a URL de `DATA_GATEWAY_URL` |
| `gw.transport()` | o `Transport` da conexão: `HTTP`, `WEBSOCKET`, `MCP_HTTP`, `MCP_SSE`, `MCP_WEBSOCKET` (`text()`: `http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`) |
| `gw.close()` | fecha o socket ou a sessão MCP; com `try (…)` |

## A string de conexão {#connection-string}

O esquema (scheme) da URL escolhe o transporte; o caminho é a rota do schema.

| String de conexão | Transporte do gateway |
| --- | --- |
| `http://host:8080/northwind`, `https://…` | API REST (`transports.http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket (`transports.webSocket`), com notificações |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, o antigo (`transports.mcpHttp` com `legacySse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP sobre WebSocket (`transports.mcpWebSocket`, não padrão) |

- **O caminho** é a rota do schema (`northwind`, `iot/v1`), depois do `basePath` do gateway se ele tiver um
  (`https://api.example.com/data/iot/v1`). Uma URL sem schema (`http://host:8080`) é a raiz do gateway: o que
  `general().schemas()` lê ([Consultas](Queries.md#gateway)).
- **Suas opções**: `?timeout=<ms>` (o tempo de cada operação) e `?stage=<stage>` (o stage de cada consulta). Qualquer
  outra opção é um erro.
- **Nenhuma credencial na URL**: `user:password@`, `?apiKey=`, `?token=` (e `key`, `password`, `secret`…) são um erro
  `INVALID` que diz onde colocá-la. A credencial vai nas opções ou no ambiente.

O gateway serve `http`, `webSocket`, `mcpHttp` (Streamable HTTP, e com `legacySse` o SSE antigo do MCP) e
`mcpWebSocket`; o SSE antigo e o `mcpWebSocket` desde a 9.8. As portas são as da sua configuração ([Transportes](../../data-gateway/Transports.md)).

### Qual transporte {#which-transport}

A API é a mesma em todos os transportes; a mesma consulta dá o mesmo resultado e o mesmo erro o mesmo código. O que
muda:

| | REST (`http`) | WebSocket (`ws`) | MCP (`mcp+http`) |
| --- | --- | --- | --- |
| Quando | o padrão: uma requisição por operação, qualquer proxy, qualquer réplica | uma conexão para tudo; notificações | as ferramentas do schema, como um agente as vê |
| `connect` | não abre nada: a primeira operação é a primeira requisição | abre o socket (um handshake com os cabeçalhos) | abre a sessão MCP (`initialize`) |
| `stream` | sim (NDJSON) | sim (`query.stream`) | `UNSUPPORTED` |
| `on`, `subscribe` | `UNSUPPORTED` | sim | `UNSUPPORTED` |
| `general().schemas()`, `files()` | sim | sim | `UNSUPPORTED` |
| `whoami`, `queries`, `schema().typings()` | sim | gateway ≥ 9.6 | gateway ≥ 9.6 (`queries` lista as ferramentas `query_<name>`) |
| Uma lista cortada em `mcp.maxRows` | — | — | o erro `TRUNCATED`, ou suas linhas com `truncatedRows()` |
| Compressão | `Accept-Encoding: gzip` (um gateway com `server.compression`) | — | — |

O REST pede suas respostas comprimidas com gzip (o JDK não tem brotli) e as descomprime.

## Credenciais {#credentials}

O gateway sabe quem chama por um cabeçalho ([Autenticação](../../data-gateway/Security.md#authentication)). O cliente o
pega das opções ou, quando elas não dizem, do ambiente:

| `GatewayOptions.builder()` | Ambiente | Enviado como |
| --- | --- | --- |
| `.apiKey(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>`, ou o cabeçalho de `.apiKeyHeader(name)` quando o gateway usa outro |
| `.token(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `.tokenSupplier(() -> …)` | | `Authorization: Bearer <token>`, pedido a cada requisição (e ao abrir um WebSocket) |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic …`: um usuário do gateway e sua senha (autenticação local do tipo `basic`) |

Um token (fixo ou de um supplier) vem antes de usuário e senha: com ambos, a requisição leva o token. Um usuário com
dois-pontos é um erro.

**Uma API key** é a credencial usual de um backend:

```java
GatewayOptions.builder().apiKey(System.getenv("SHOP_API_KEY")).build()
```

**Um token de um provedor de identidade** (JWT, OIDC: [Tokens](../../data-gateway/Security.md#jwt)) expira: passe um
supplier que responda o token do momento, renovado pela sua biblioteca de OAuth. Ele é chamado na thread que chama,
antes de cada requisição; se lançar exceção, a operação falha com `TRANSPORT`.

```java
GatewayOptions.builder().tokenSupplier(() -> tokens.current().accessToken()).build()
```

**Um usuário e sua senha**:

```java
GatewayOptions.builder().basic("ana", System.getenv("ANA_PASSWORD")).build()
```

## As opções de uma conexão {#options}

| `GatewayOptions.builder()` | Padrão | |
| --- | --- | --- |
| `.apiKey(key)`, `.apiKeyHeader(header)`, `.token(token)`, `.tokenSupplier(supplier)`, `.basic(user, password)` | o ambiente | a credencial (acima) |
| `.header(name, value)` | | outro cabeçalho de cada requisição (e do handshake de um WebSocket); vai depois da credencial, então pode substituí-la |
| `.timeout(duration)` | `?timeout=` da URL, senão 30 s (`GatewayOptions.DEFAULT_TIMEOUT`) | quanto cada operação pode demorar antes de falhar com `TIMEOUT` |
| `.stage(stage)` | `?stage=` da URL, senão o que o gateway escolhe | o stage de cada consulta, a menos que suas opções digam outro |
| `.truncatedRows()` | desligado | MCP: uma lista cortada no `mcp.maxRows` do gateway dá suas linhas (`{ rows, truncated, … }`) em vez do erro `TRUNCATED`. Desligado por padrão: um programa nunca recebe dados incompletos sem saber |
| `.traceparent(supplier)` | o span atual do OpenTelemetry | o contexto do trace de cada requisição ([abaixo](#trace)) |
| `.httpClient(client)` | um da conexão, HTTP/1.1 | o `java.net.http.HttpClient` do REST, do MCP e dos WebSockets: um proxy, um `SSLContext`, um executor próprio |
| `.objectMapper(mapper)` | o do cliente, que conhece `java.time` | (0.12.0) um mapper do Jackson próprio, para ler e escrever suas classes |
| `.sharedObjects()` | só os records | (0.12.0) um objeto que está em várias linhas é um em todas ([Como as linhas chegam](Queries.md#rows)) |
| `.build()` | | as opções |

`GatewayOptions.defaults()` é `builder().build()`: a credencial do ambiente e nada mais.

## Stage, view e contexto {#stage-view}

Um usuário do gateway trabalha com **um** dos seus papéis (sua *view* do schema) e um stage desse papel
([O papel e o stage de uma requisição](../../data-gateway/Security.md#choice)). Sem pedir, o gateway os escolhe: o
primeiro papel por nome e o primeiro stage desse papel. Para pedir outros:

- **O stage**: `GatewayOptions.builder().stage("prod")` para toda a conexão, `?stage=prod` na URL, ou
  `new QueryOptions().stage("prod")` para uma consulta.
- **A view** (um `view.role` do schema): `new QueryOptions().view("shop.seller")` para uma consulta, ou
  `RepositoryOptions.view("shop.seller")` para um repositório. Uma view que não é um dos papéis do usuário não muda
  nada.
- **O contexto**: `new QueryOptions().context(Map.of("locationId", 7))`, as chaves que o schema deixa um cliente
  escolher ([O contexto](../../data-gateway/Security.md#context)) (gateway ≥ 9.8).

`gw.whoami()` diz o papel e o stage que o gateway escolheu, e os que a credencial pode escolher; `gw.schema().views()`
lista as views que ela pode usar ([Consultas](Queries.md#gateway)).

## O trace {#trace}

`traceparent(supplier)` envia o contexto W3C do trace com cada requisição: por HTTP no cabeçalho `traceparent` (e no
handshake de um WebSocket), por um WebSocket no `params._meta.traceparent` de cada mensagem. O gateway (≥ 9.6) o
continua: seu log e seu `traceresponse` levam o id do trace. O supplier é chamado na thread que chama; null ou vazio
não envia nada, e um supplier que falha nunca faz a requisição falhar. **Com OpenTelemetry nada é escrito**: sem
`traceparent(…)`, o cliente envia o de `Span.current()` quando `opentelemetry-api` está no class path (uma dependência
opcional, a da aplicação), assim os spans do gateway ficam sob os da aplicação. `GatewayOptions.activeTraceparent()` o
dá.

## Threads e ciclo de vida {#lifecycle}

- Um `GatewayClient` pode ser usado a partir de várias threads. Abra um por schema e mantenha-o: por REST ele não tem
  conexão própria (o `HttpClient` as reutiliza); por WebSocket e MCP é um socket ou uma sessão para tudo.
- As operações bloqueiam até o gateway responder ou o timeout acabar. Com threads virtuais (Java 21), quantas chamadas
  simultâneas precisar: o transporte WebSocket bloqueia com `ReentrantLock`, então uma thread virtual esperando não
  prende sua thread portadora.
- Os listeners de `on` e `subscribe` rodam na thread que lê o socket: não devem bloquear
  ([Streams](Streams.md#notifications)).
- Por `http://`, sem um proxy nem um `HttpClient` próprio, as requisições de até 16 KB vão por sockets que o cliente mantém abertos (desde a
  0.12.0): uma leitura por chave leva cerca da metade. As outras vão por `java.net.http`.
- `close()` fecha o socket ou a sessão MCP (try-with-resources). Uma `Transaction` ou um `RowStream` abertos devem ser
  fechados antes.

## O endereço do management {#management}

A porta `management` do gateway (sessões, workspaces, comandos, `build`) não é um schema: tem seu próprio cliente,
`AdminClient`, com sua própria URL (`http://host:9292`) e uma sessão ([Administração](Admin.md)).
