# Conexão {#connection}

`connect(connection, …)` conecta a um schema de um gateway e dá um `Client`: um context manager que fecha a conexão,
que pode ser usado por várias threads.

```python
import os
from lambdaorm_gateway import connect

with connect("http://localhost:8080/northwind", api_key=os.environ["GATEWAY_KEY"]) as gw:
    print(gw.general.ping())
```

Sem string de conexão, `connect()` pega `DATA_GATEWAY_URL`. Uma string de conexão errada lança `ValueError`; uma
conexão que falha (um WebSocket que não abre, o `initialize` do MCP), `GatewayError`.

## A string de conexão {#string}

O esquema escolhe o transporte:

| String de conexão | Transporte (`Transport`) | Porta do gateway |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`Transport.HTTP`) | `transports.http` |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket (`Transport.WEBSOCKET`) | `transports.webSocket` |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`Transport.MCP_HTTP`) | `transports.mcpHttp` |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, o antigo (`Transport.MCP_SSE`) | `transports.mcpHttp` (com `legacySse`) |
| `mcp+ws://…`, `mcp+wss://…` | MCP sobre WebSocket, não padrão (`Transport.MCP_WEBSOCKET`) | `transports.mcpWebSocket` |

O gateway serve os cinco ([Transportes](../../data-gateway/Transports.md)); `mcp+sse` e `mcp+ws` desde a 9.8.

- O path é a **rota do schema** (`northwind`, `iot/v1`, depois de um `basePath` se o gateway tiver um). Um gateway
  que serve um schema na sua raiz recebe `http://localhost:8080/`.
- A URL pode levar `?timeout=<ms>` e `?stage=<stage>`. Qualquer outra opção é um erro.
- Uma credencial na URL (`user:pass@`, `?apiKey=`, `?token=`) é um erro: ela vai nos argumentos de `connect` ou no
  ambiente.

`gw.transport` diz o transporte de uma conexão: um `Transport`, um enum `str` cujo valor é seu nome como os outros
clientes o escrevem (`http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`).

## Qual transporte {#choose}

| | REST | WebSocket | MCP |
| --- | --- | --- | --- |
| Consultas, scripts, consultas nomeadas, procedimentos, o schema, os stages | sim | sim | sim |
| [Transações interativas](Transactions.md) | sim | sim | sim |
| [Leituras em streaming](Streams.md) | sim (NDJSON) | sim (`query.stream`) | não: `UNSUPPORTED` |
| `general.schemas()` | sim | sim | não |
| Uma lista grande | inteira | inteira | cortada em `mcp.maxRows`: `TRUNCATED` |
| Conexão | uma requisição por operação | um socket para todas as operações | um POST de JSON-RPC por operação |

REST é a escolha padrão. WebSocket mantém uma conexão aberta, útil para muitas operações pequenas. MCP é o transporte
dos agentes de IA: o cliente pode usá-lo, mas uma lista é cortada no `mcp.maxRows` do gateway (veja `truncated_rows`
abaixo).

## A credencial {#auth}

| `connect(…)` | Ambiente | Enviada como |
| --- | --- | --- |
| `api_key=` | `DATA_GATEWAY_API_KEY` | `X-Api-Key`, ou o cabeçalho de `api_key_header=` quando o gateway usa outro |
| `token=` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `token_fn=` | | `Authorization: Bearer <token>`: uma função sem argumentos consultada a cada requisição e ao abrir um WebSocket |
| `basic=(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic`; um token vai antes deles |

Um argumento dado ganha do ambiente; `api_key=None`, `token=None` ou `basic=None` deixam de fora também essa variável
do ambiente. Um token (`token` ou `token_fn`) deixa de fora o usuário e a senha; um `token_fn` substitui `token`. Um
usuário com dois-pontos é um erro. Como o gateway verifica cada um:
[Segurança](../../data-gateway/Security.md#authentication).

**Uma API key** (uma chave de um usuário do gateway):

```python
gw = connect("http://localhost:8080/northwind", api_key="backend-demo-key")
```

**Um usuário e sua senha** (um gateway com a autenticação local do tipo `basic`):

```python
gw = connect("http://localhost:8080/northwind", basic=("ana", os.environ["ANA_PASSWORD"]))
```

**Um token (JWT)** de um provedor de identidade ([JWT](../../data-gateway/Security.md#jwt)). Um fixo com `token=`; um
que expira com `token_fn=`, consultado antes de cada requisição, para que ele possa dar o token renovado. O cliente não
tem um fluxo OIDC próprio: o provedor é seu (Authlib, MSAL, google-auth…).

```python
gw = connect("https://gateway.example.com/northwind", token_fn=lambda: tokens.access_token())   # your code
```

## Os outros argumentos {#options}

| `connect(…)` | Padrão | |
| --- | --- | --- |
| `timeout=` | 30 s (`DEFAULT_TIMEOUT`), ou `?timeout=<ms>` | os segundos que cada operação pode demorar: passados, o código `TIMEOUT` |
| `stage=` | `?stage=` da URL | o stage de toda consulta, a não ser que suas opções digam outro |
| `headers=` | | qualquer outro cabeçalho de cada requisição (e do handshake de um WebSocket) |
| `traceparent=` | o span ativo do OpenTelemetry | uma função que dá o contexto W3C do trace de cada requisição; `""` para nenhum |
| `truncated_rows=True` | `False` | MCP: uma lista cortada em `mcp.maxRows` dá suas linhas cortadas (`{ rows, truncated, … }`) em vez do erro `TRUNCATED` |

A **view** (o papel que as consultas veem) e o **contexto** vão com cada consulta, nas suas opções
(`QueryOptions(view=…, context=…)`), ou com um repositório ou uma transação: [Consultas](Queries.md#options) e
[o papel e o stage](../../data-gateway/Security.md#choice).

### O trace {#trace}

O gateway (≥ 9.6) continua o trace de quem chama: seu log e seu `traceresponse` levam o mesmo id de trace. O cliente
consulta `traceparent()` a cada requisição e o envia no cabeçalho `traceparent` sobre HTTP (REST e MCP, e o handshake
de um WebSocket), e em `params._meta.traceparent` de cada mensagem sobre um WebSocket. Um trace nunca faz uma
requisição falhar. **Com OpenTelemetry nada é escrito**: sem `traceparent`, o cliente envia o do span ativo quando
`opentelemetry-api` está instalado (`pip install "lambdaorm-data-gateway-client[opentelemetry]"`, ou já na aplicação),
assim os spans do gateway ficam sob os da aplicação. `active_traceparent()` o dá; uma função que dá `""` não envia
nenhum.

## A raiz do gateway {#root}

Uma conexão sem a rota de um schema (`http://localhost:8080`) chega ao próprio gateway: `general.schemas()` lista seus
schemas e seu estado (REST e WebSocket).

```python
with connect("http://localhost:8080", api_key=key) as root:
    for schema in root.general.schemas():
        print(schema["path"], schema["status"])
```

## A porta de management {#management}

`Client` vai às portas de dados. A porta `management` (a API do `dgw` e da IDE) é outro cliente,
`lambdaorm_gateway.admin.AdminClient`, com seu próprio endereço: `AdminClient("http://localhost:9292")`
([Administração](Admin.md)).

## Ciclo de vida {#lifecycle}

- Um `Client` por gateway e schema, compartilhado por todo o programa: pode ser usado por várias threads. Suas
  operações bloqueiam a thread que as chama; a partir de `asyncio`, rode-as com `asyncio.to_thread`.
- Por `http(s)://` as conexões ficam abertas e são reutilizadas (desde a 0.6.0; REST, MCP e a administração). São do processo: até 64 livres
  por host, durante 30 segundos. Um proxy do ambiente é usado como antes.
- `with connect(…) as gw:` (ou `gw.close()`) fecha o socket de um WebSocket, ou a sessão de MCP.
- Sobre um WebSocket, os listeners de `on` e `subscribe` rodam na thread que lê o socket: não devem bloquear
  ([Streams e arquivos](Streams.md#notifications)).
- O cliente não repete: uma operação que falha lança um `GatewayError` ([Erros](Errors.md#retries)).
