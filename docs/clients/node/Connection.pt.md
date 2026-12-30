# Conexão {#connection}

`connect(connection?, options?)` abre uma conexão a um esquema de um gateway e dá um `DataGatewayClient`. O esquema da
string de conexão escolhe o transporte; a credencial e o resto vão nas opções, ou no ambiente, nunca na URL.

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('http://localhost:8080/', { apiKey: process.env.GATEWAY_KEY })
console.log(gateway.transportName)   // http
// … as consultas
await gateway.close()
```

## A string de conexão {#connection-string}

`<scheme>://host[:port][/basePath]/<schema>[?timeout=<ms>&stage=<stage>]`

| Esquema | Transporte | Porta do gateway |
| --- | --- | --- |
| `http://`, `https://` | REST | `transports.http` |
| `ws://`, `wss://` | JSON-RPC 2.0 sobre WebSocket | `transports.webSocket` |
| `mcp+http://`, `mcp+https://` | MCP Streamable HTTP | `transports.mcpHttp` |
| `mcp+sse://`, `mcp+sses://` | MCP HTTP+SSE, o antigo | `transports.mcpHttp` (com `legacySse`) |
| `mcp+ws://`, `mcp+wss://` | MCP sobre WebSocket (não padrão) | `transports.mcpWebSocket` |

- **O caminho** é a rota do esquema (`northwind`, `iot/v1`), depois do `basePath` do gateway se ele tiver um. Um
  gateway que serve um esquema na sua raiz recebe `http://localhost:8080/`. Uma conexão à raiz de um gateway com vários
  esquemas ainda pode chamar `general.schemas()`, `general.version()` e `general.health()`.
- **`?timeout=<ms>`** e **`?stage=<stage>`** são os únicos parâmetros: qualquer outro é um erro (`unknown option of the
  connection string`). As opções de `connect` têm prioridade sobre eles.
- **Uma credencial na URL é um erro**: `user:password@`, `?apiKey=`, `?token=`, `?password=`… A string de conexão pode
  ser registrada ou exibida; a credencial não.
- Sem string de conexão, `connect()` usa `DATA_GATEWAY_URL`; sem nenhuma das duas, lança um erro.

`parseConnection(connection, options?, env?)` dá o que `connect` usaria (o transporte, a URL, os cabeçalhos, o
timeout, o stage) sem conectar: útil para verificar uma configuração em um teste.

## Escolher um transporte {#transports}

A API é a mesma em todos os transportes; o que muda é o que cada um pode fazer:

| | REST `http://` | WebSocket `ws://` | MCP `mcp+http://`, `mcp+sse://`, `mcp+ws://` |
| --- | --- | --- | --- |
| `execute`, scripts, consultas nomeadas, plano, metadados, esquema, stages | sim | sim | sim |
| `stream()` | sim (NDJSON) | sim (`query.stream`) | não: `unsupported` |
| Transações interativas | sim | sim | sim |
| `whoami()`, `typings()`, `queries()` | sim | gateway ≥ 9.6 | gateway ≥ 9.6 |
| `general.schemas()`, `files` | sim | sim | não: `unsupported` |
| Notificações, `on()`, `subscribe()` | não | sim | não |
| Uma lista de mais de `mcp.maxRows` linhas | inteira | inteira | cortada: o erro `truncated` |
| Conexão | uma requisição por operação | um socket, aberto por `connect` | `initialize` do MCP, enviado por `connect` |

- **REST** é a escolha padrão: sem estado, todo proxy e balanceador o entende, e `connect` não envia nada (a primeira
  requisição é a primeira operação).
- **WebSocket** mantém uma conexão: menos overhead para muitas consultas pequenas, e sua transação pertence à conexão.
  `connect` abre o socket e falha se o gateway o recusar.
- **MCP** é o transporte dos agentes de IA: as mesmas ferramentas que um agente vê ([MCP](../../data-gateway/Mcp.md)).
  Um programa o usa quando o gateway só publica MCP. Uma lista cortada em `mcp.maxRows` é um erro por padrão (veja
  `onTruncated`), assim um programa nunca recebe dados incompletos sem saber.

## A credencial {#authentication}

Qual o gateway aceita é dito pela sua [autenticação](../../data-gateway/Security.md#authentication). O cliente envia
uma destas:

**Uma API key**, como o cabeçalho `X-Api-Key`, ou o que `apiKeyHeader` indicar:

```ts
const gateway = await connect('http://localhost:8080/', { apiKey: process.env.GATEWAY_KEY })
const other = await connect('http://localhost:8080/', { apiKey: key, apiKeyHeader: 'X-Shop-Key' })
```

**Um token** (um JWT de um provedor de identidade: [JWT / OIDC](../../data-gateway/Security.md#jwt)), como
`Authorization: Bearer <token>`. Uma função o dá quando é necessário: em cada requisição de REST e de MCP sobre HTTP, e
ao abrir um WebSocket, assim um token que expira pode ser renovado. O cliente não tem um fluxo OIDC próprio: a função
pede o token à biblioteca do provedor de identidade.

```ts
const gateway = await connect('https://gateway.example.com/shop', {
	token: async () => (await idp.getAccessToken()).value   // pedido em cada requisição
})
```

**Um usuário e sua senha**, como `Authorization: Basic` (um gateway com a autenticação `local` de `type: basic`). O
usuário não pode ter dois-pontos; um usuário sem sua senha é um erro. Quando também há um token, vai o token e não o
usuário.

```ts
const gateway = await connect('http://localhost:8080/', { user: 'basic-reader', password: process.env.GATEWAY_PASSWORD })
```

O mesmo a partir do ambiente, que é a forma de deixá-los fora do código:

| Opção | Ambiente |
| --- | --- |
| — | `DATA_GATEWAY_URL`: a string de conexão quando `connect()` não recebe nenhuma |
| `apiKey` | `DATA_GATEWAY_API_KEY` |
| `token` | `DATA_GATEWAY_TOKEN` |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` |

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

```ts
const gateway = await connect()   // DATA_GATEWAY_URL e DATA_GATEWAY_API_KEY
```

`whoami()` diz quem é a credencial para o gateway: `{ name, permissions, schema, scripts }`.

## As opções {#options}

`ConnectOptions`, todas opcionais:

| Opção | Padrão | |
| --- | --- | --- |
| `apiKey` | `DATA_GATEWAY_API_KEY` | a API key |
| `apiKeyHeader` | `X-Api-Key` | o cabeçalho da API key, quando o gateway usa outro |
| `token` | `DATA_GATEWAY_TOKEN` | um token, ou uma função que o dá (`() => string \| Promise<string>`) |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | um usuário do gateway e sua senha (Basic) |
| `headers` | | qualquer outro cabeçalho de cada requisição (e do handshake de um WebSocket) |
| `timeout` | `?timeout=`, ou 30000 | os milissegundos que uma operação pode levar antes de falhar com o código `timeout` |
| `stage` | `?stage=` | o stage de cada consulta, a menos que as opções da consulta digam outro |
| `onTruncated` | `'error'` | MCP: uma lista cortada em `mcp.maxRows` é o erro `truncated`; `'return'` dá o resultado cortado, `{ rows, truncated, … }` |
| `traceparent` | o span ativo do OpenTelemetry | uma função que dá o contexto W3C do trace de cada requisição ([o trace](#trace)) |

O **stage** e a **view** (o papel do usuário) de cada consulta também vão nas suas opções
([Consultas](Queries.md#options)); um stage em `connect` é o padrão de cada consulta, de um script, de uma transação e
de um repositório.

O **timeout** é por operação: uma requisição de REST ou MCP, uma mensagem de um WebSocket, a abertura de um WebSocket.
Para um stream é a espera pelas suas primeiras linhas, não pela leitura inteira.

## O trace {#trace}

`traceparent` é uma função que o cliente chama em cada requisição, no contexto de quem chama. Seu valor (W3C Trace
Context) vai no cabeçalho `traceparent` sobre HTTP (REST, MCP, o handshake de um WebSocket) e em
`params._meta.traceparent` de cada mensagem sobre um WebSocket. O gateway (≥ 9.6) continua o trace, e seu log leva o
trace id. Quando a função não dá nada, ou lança um erro, nada é enviado: um trace nunca faz uma requisição falhar.

**Com OpenTelemetry nada é escrito**: sem `traceparent`, o cliente envia o do span ativo quando `@opentelemetry/api`
está instalado (uma peer dependency opcional, a do SDK da aplicação), assim os spans do gateway ficam sob os da
aplicação. `activeTraceparent()` o dá; uma função que não dá nada (`() => undefined`) não envia nenhum.

## O endereço de management {#management}

Um `DataGatewayClient` chega às portas de dados do gateway (`http`, `webSocket`, `mcpHttp`). A porta `management` (os
workspaces, o `lambdaORM.yaml`, os comandos de λORM) tem um cliente próprio, com sua própria sessão:
`createAdmin('http://localhost:9090')` ([Administração](Admin.md)).

## Ciclo de vida {#lifecycle}

- **Uma conexão para a aplicação**, aberta uma vez e compartilhada: um `DataGatewayClient` pode executar muitas
  operações ao mesmo tempo, em qualquer transporte. O [primeiro programa](index.md#step-by-step) a abre na primeira vez
  que é necessária.
- **Por `http(s)://` as chamadas mantêm abertas suas conexões** (`node:http`, desde a 0.14.0). Continuam indo por `fetch` para um stream,
  para seguir um redirecionamento, com `NODE_USE_ENV_PROXY`, e quando o programa mudou `fetch` ou seu dispatcher (um proxy, seus
  certificados, um mock dos testes). Uma instrumentação do OpenTelemetry as vê como chamadas de `http`.
- **`close()`** a encerra: fecha o socket de um WebSocket, e encerra a sessão do MCP quando o servidor manteve uma
  (REST não mantém nada). Feche-a quando a aplicação terminar.
- **Um WebSocket que se fecha não é reaberto**: as operações falham com o código `transport` (`the connection was
  closed`), e também as que estavam esperando. A aplicação conecta de novo:

```ts
import { connect, DataGatewayClient, GatewayError } from '@lambdaorm/data-gateway-client-node'

let client: Promise<DataGatewayClient> | undefined

export const gateway = (): Promise<DataGatewayClient> =>
	(client ??= connect('ws://localhost:8083/', { apiKey: process.env.GATEWAY_KEY }).catch(error => { client = undefined; throw error }))

export const execute = async <T>(query: string, data?: unknown): Promise<T> => {
	try {
		return await (await gateway()).execute<T>(query, data)
	} catch (error) {
		if (error instanceof GatewayError && error.code === 'transport') client = undefined   // a próxima chamada conecta de novo
		throw error
	}
}
```

- `transportName` diz o transporte da conexão: `http`, `ws`, `mcp+http`, `mcp+sse` ou `mcp+ws`.
