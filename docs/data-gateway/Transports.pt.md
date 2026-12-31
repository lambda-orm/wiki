# Transportes {#transports}

Um transporte é uma forma de entrada no gateway: um protocolo em uma porta própria. O gateway tem cinco, quatro para
os dados e um para o IDE; cada um escuta apenas quando sua porta está configurada
([Configuração](Configuration.md#transports-and-ports)), e cada um alcança todos os esquemas pela sua rota. Abra os que
seus clientes precisam: `http` para aplicações, `mcpHttp` para agentes de IA, `webSocket` para um processo que quer uma
única conexão e notificações, `management` apenas onde a [IDE](../ide/index.md) é usada.

| Transporte | O que é | Rotas do esquema `iot/v1` | Rotas do gateway |
| --- | --- | --- | --- |
| [`http`](Rest.md) | API REST, OpenAPI 3 | `POST /iot/v1/execute`, `GET /iot/v1/entities`, … | `/ping`, `/health`, `/metrics`, `/version`, `/schemas`, `/transports`, `/openapi.json`, `/doc`, `/api-docs` |
| [`mcpHttp`](Mcp.md) | MCP para agentes de IA | `POST/GET/DELETE /iot/v1/mcp` (Streamable HTTP); `GET /iot/v1/sse` + `POST /iot/v1/messages?sessionId=` (HTTP+SSE) | `GET /status` |
| [`mcpWebSocket`](Mcp.md#mcpwebsocket) | MCP sobre WebSocket | upgrade em `/iot/v1/mcp` | `GET /status`, `/asyncapi`, `/asyncapi.json` |
| [`webSocket`](WebSocket.md) | API JSON-RPC com notificações | conexão a `ws://host:port/iot/v1` | conexão à raiz: `general.*` e `gateway.schemas`; `/asyncapi`, `/asyncapi.json` |
| [`management`](#management) | a API da [IDE](../ide/index.md) | as mesmas do `http`, para todos os esquemas | as do `http` (sem Swagger) e `/admin/…` |

- `{basePath}` (`transports.<t>.basePath`) vai antes de todas as rotas: com `basePath: /data-gateway`,
  `/data-gateway/iot/v1/execute` e `/data-gateway/schemas`.
- Com um único esquema na raiz, suas rotas não têm prefixo (`/execute`, `/mcp`, `ws://host:port/`).
- Um esquema que não está exposto em um transporte (`schemas[].transports`) responde `404` nele. Um esquema que não está
  `ready` responde `503` com o motivo.
- Cada transporte autentica todas as requisições (ou o upgrade do WebSocket) com a autenticação efetiva do
  esquema ([Segurança](Security.md)).
- Ainda não disponíveis: `server.keepAliveTimeout`, `trustedProxies`, o limite de taxa (`rateLimit`) e a compressão.
- **Nenhum transporte responde CORS**: uma aplicação web chama o gateway pelo seu próprio backend, como
  faz a [IDE](../ide/index.md).

## Uma página para testar cada um {#pages}

Desde a 9.52.0. Em um navegador, a raiz de um transporte (`{basePath}/`) é uma página para testá-lo, com a credencial escrita nela, que fica
na sua memória:

| Transporte | A sua página |
| --- | --- |
| `http` | Swagger UI, também os Server-Sent Events |
| `webSocket` | cada método com os seus parâmetros, um exemplo e a sua resposta; e as notificações |
| `mcpHttp`, `mcpWebSocket` | as tools, os resources e os prompts de cada esquema, executados como faz um agente; com `?transport=sse`, pelo HTTP+SSE de `mcpHttp` (`legacySse`) |

![A página do WebSocket](images/page-websocket.png)

![A página de MCP](images/page-mcp.png)

Só para quem aceita `text/html`: um cliente ou um health check recebe o de sempre. **Abrir no navegador** da
[IDE](../ide/Connections.md#tools) a abre com a credencial da sua conexão (nunca na URL). Onde o navegador não alcança o gateway pelo host da conexão da
IDE e pela porta (Docker, Kubernetes, um ingress), diga onde se vê cada transporte:

```yaml
transports:
  mcpHttp:
    port: 8081
    publicUrl: https://mcp.example.com   # com o seu base path, se tiver
```

## http {#http}

A API REST: todas as operações do λORM sobre um esquema (consultas, scripts, o esquema, stages), além das rotas do
gateway. JSON na entrada e na saída. Métodos e exemplos em [API REST](Rest.md).

```yaml
transports:
  http:
    port: 8080
    basePath: /data-gateway   # optional
    trustedProxies: [ 10.0.0.0/8 ]   # not available yet: the balancer: its X-Forwarded-For gives the client's address
```

- `GET /doc` (e `/api-docs`, e `/` em um navegador) serve o Swagger UI com o documento OpenAPI, cujos servidores
  são as rotas dos esquemas. Seu botão **Authorize** pede a credencial conforme os esquemas estão configurados: uma API
  key em seu header, um bearer token ou um usuário e senha. `GET /openapi.json` é o documento em si.
- `/ping`, `/health`, `/metrics`, `/version`, `/schemas`, `/transports` e a documentação não precisam de credencial
  (probes do Kubernetes, Prometheus, um cliente encontrando seu caminho).
- Ainda não disponível: o limite de taxa (`rateLimit`, 600 requisições por 30 s por padrão) se aplica a este transporte e ao
  `mcpHttp`, pelo endereço do cliente. Atrás de um balanceador todos os clientes compartilhariam seu endereço:
  `trustedProxies` lista os endereços ou redes (CIDR) cujo `X-Forwarded-For` é aceito.
- Ainda não disponível: uma resposta a partir de `server.compression.threshold` (8 KB) vai comprimida quando a requisição envia
  `Accept-Encoding` (`br`, senão `gzip`); `server.compression.enabled: false` a desativa. O mesmo no `management`.
- `POST /execute` com `Accept: application/x-ndjson` lê [em streaming](Rest.md#streaming).
- `GET /transports` informa os transportes do gateway, para que um cliente (ou a IDE) possa encontrá-los:

```json
[
  { "name": "http", "port": 8080, "basePath": "", "page": "/", "docs": "/openapi.json" },
  { "name": "webSocket", "port": 8083, "basePath": "", "page": "/", "schemaPath": "/{schema}", "docs": "/asyncapi.json" },
  { "name": "mcpHttp", "port": 8081, "basePath": "", "page": "/", "schemaPath": "/{schema}/mcp" }
]
```

## mcpHttp {#mcphttp}

[Model Context Protocol](https://modelcontextprotocol.io) para agentes de IA: um servidor por esquema, com uma ferramenta por
operação. Veja [MCP](Mcp.md).

```yaml
transports:
  mcpHttp:
    port: 8081
    legacySse: true    # also the older HTTP+SSE transport, for older clients
    stateful: false    # stateless: any replica answers any request (stateful MCP is not available yet)
    trustedProxies: [ 10.0.0.0/8 ]   # not available yet: the balancer, for the rate limit by the client's address
```

| Rota | Protocolo | Clientes |
| --- | --- | --- |
| `POST/GET/DELETE {basePath}/{schema}/mcp` | Streamable HTTP | Claude Code (`--transport http`), clientes atuais |
| `GET {basePath}/{schema}/sse` + `POST {basePath}/{schema}/messages?sessionId=<id>` | HTTP+SSE (obsoleto), com `legacySse: true` | clientes antigos |
| `GET {basePath}/status` | o estado, os esquemas e as sessões SSE abertas | operações |

A credencial vai em cada requisição (Streamable HTTP) ou no `GET` e em cada `POST` (SSE). O HTTP+SSE mantém uma
sessão em memória: com várias réplicas, ele precisa de afinidade de sessão.

## mcpWebSocket {#mcpwebsocket}

Os mesmos servidores MCP sobre WebSocket. **Não é um transporte MCP padrão**: é oferecido para clientes e gateways
que o suportam por conta própria; a maioria dos clientes usa `mcpHttp`.

```yaml
transports:
  mcpWebSocket:
    port: 8082
    maxConnections: 100
```

A conexão é um upgrade em `{basePath}/{schema}/mcp` com o subprotocolo `mcp`, autenticado no handshake (sem
credencial, ela responde `401` e fecha). As mensagens são JSON-RPC 2.0 com os métodos do MCP (`initialize`, `ping`,
`tools/list`, `tools/call`, `resources/*`, …). `GET {basePath}/status` e `GET {basePath}/asyncapi` (o documento
AsyncAPI, em YAML; `/asyncapi.json`, em JSON) são HTTP simples.

## webSocket {#websocket}

Uma API JSON-RPC 2.0 sobre uma única conexão persistente, com as mesmas operações do REST, além de **notificações** que o REST
não pode oferecer: o fim de uma execução enfileirada e as mudanças de estado do esquema. Veja [API WebSocket](WebSocket.md).

```yaml
transports:
  webSocket:
    port: 8083
    maxConnections: 100
```

- O upgrade é autenticado com os mesmos headers do REST. **Um navegador** não pode enviar headers em um WebSocket: ele
  oferece os subprotocolos `lambdaorm` e `lambdaorm.headers.<base64url do JSON dos headers>` (por exemplo de
  `{"X-Api-Key":"…"}`), e o gateway autentica com esses headers. A credencial viaja na requisição: fora de uma máquina
  local, use `wss://`. O MCP sobre WebSocket os aceita da mesma forma.
- Quando o esquema de uma conexão é removido (sua pasta some), a conexão é fechada com o código `4404`.

## management {#management}

A API da [IDE](../ide/index.md), em sua própria porta para que uma implantação possa deixá-la de fora: um gateway
de produção cujos esquemas vêm em seus volumes é implantado sem ela, sem administração e sem IDE.

```yaml
transports:
  management:
    port: 9090
    basePath: ''          # opcional
    # authentication: …   # como qualquer transporte; senão a global (o que um login verifica)
    trustedProxies: [ 172.30.0.0/16 ]   # ainda não disponível: a IDE: seu X-Forwarded-For diz o endereço do navegador
    sessions:
      idleTimeout: 30m    # sem requisições, uma sessão termina
      maxLifetime: 12h    # depois do login, ela termina
      maxPerCredential: 0 # 0 = sem limite; acima dele, um login fecha a mais antiga dessa credencial
```

- **As rotas do `http` para todos os esquemas**, diga o que disser `orm.schemas[].transports` (consultas, scripts, o
  esquema, stages, `/whoami`, `/typings`, `/schemas`, `/transports`), com os mesmos corpos e permissões, e a
  [administração](Admin.md) em `/admin/…`.
- **As mesmas credenciais e permissões** dos outros transportes, mas por meio de uma **sessão**: a credencial vai
  apenas no login, e toda outra requisição leva o token da sessão ([abaixo](#sessions)). Uma credencial enviada
  diretamente responde `401 SessionRequiredError`; `/health`, `/ping`, `/metrics`, `/schemas` e `/transports` não
  precisam de nenhuma. Sem Swagger e sem limite de taxa.
- **Apenas em uma rede interna:** ele grava os esquemas e as variáveis das conexões e roda DDL. Em um compose, sem
  `ports:`; no Kubernetes, um `Service` interno sem ingress. A IDE o alcança, e o que se publica é a IDE.

### Sessões {#sessions}

`management` funciona com sessões, para que se saiba quem o usa e se possa cortar o seu acesso:

| Método | Rota | Faz | Permissão |
| --- | --- | --- | --- |
| `POST` | `/sessions` | o **login**: a credencial em seus headers habituais → `201 { id, token, credential, permissions, createdAt, idleTimeoutMs, expiresAt }` | qualquer credencial válida |
| `GET` / `DELETE` | `/sessions/current` | a sessão do token / o **logout** | a sessão |
| `POST` | `/sessions/current/renew` | continua a sessão com uma nova credencial do mesmo usuário, nos seus cabeçalhos habituais (um JWT renovado no seu provedor) | a sessão |
| `PUT` | `/sessions/current/schemas/{schema}` | o papel e o stage com que trabalha num esquema, `{ view, stage }` (`{}` os esquece), para tudo o que a sessão lhe pede ([Segurança](Security.md#choice)) | um dos seus papéis (outro, `403`) |
| `GET` | `/sessions` | as sessões do mesmo usuário; com `?all=true`, todas | `all` precisa de `session.admin` |
| `DELETE` | `/sessions/{id}` | revoga uma sessão | a própria, ou `session.admin` |
| `DELETE` | `/sessions?credential={name}` | revoga todas as sessões de um usuário (`&except=current`: fechar as outras) | a própria, ou `session.admin` |

```sh
# o login, com a credencial como qualquer transporte a recebe
curl -X POST http://data-gateway:9090/sessions -H "X-Api-Key: $MODELER_KEY"
# {"id":"…","token":"…","credential":"modeler","permissions":["schema.admin",…],"createdAt":"…","idleTimeoutMs":1800000,"expiresAt":"…"}

# todas as outras requisições, com o token
curl http://data-gateway:9090/admin/workspaces -H "X-Data-Gateway-Session: $TOKEN"
curl -X PUT http://data-gateway:9090/sessions/current/schemas/shop -H "X-Data-Gateway-Session: $TOKEN" \
  -H "Content-Type: application/json" -d '{"view": "shop.modeler", "stage": "default"}'
curl -X DELETE http://data-gateway:9090/sessions/current -H "X-Data-Gateway-Session: $TOKEN"   # o logout
```

- O token vai em `X-Data-Gateway-Session`. Guarda-se apenas o hash do token, em
  `<orm.workspacePath>/.data-gateway/state.sqlite`, compartilhado pelas réplicas nesse volume (sem um caminho de
  workspace, ou com `sessions.store: memory`, na memória da réplica).
- O corpo do login pode dizer quem é o cliente (`{ "client": { "app", "version", "kind" } }`), mostrado nas listas.
- Uma sessão termina depois de `idleTimeout` sem requisições ou `maxLifetime` depois do login: `401 SessionExpiredError`.
  Uma revogada responde `401 SessionRevokedError`, com quem a revogou e quando.
- Uma sessão listada tem sua credencial, o endereço e o cliente (a IDE, sua versão, web ou desktop), quando foi usada
  pela última vez e quando termina, se está **conectada** agora e o que está olhando. Nunca o seu token.
- **O WebSocket de eventos**, `ws://…/events`, com a sessão no upgrade (`X-Data-Gateway-Session`, ou o subprotocolo
  `lambdaorm.session.<token>` a partir de um navegador): ele envia `session.revoked` (e fecha com `4401`),
  `session.expiring` (2 minutos antes do fim da sua vida útil), `schema.statusChanged` e `workspace.changed`. Uma
  sessão com seu socket aberto está *conectada*; revogá-la, em qualquer réplica, fecha o seu socket.
- Todo login, logout, expiração e revogação deixa uma linha de [auditoria](Security.md#audit).
- Os transportes de dados não mudam: recebem a credencial em cada requisição.
