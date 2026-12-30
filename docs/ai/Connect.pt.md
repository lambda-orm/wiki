# Conectar um agente

Um agente se conecta **ao MCP de um esquema** com a chave do seu usuário. Há um servidor MCP por esquema exposto no
transporte, em `{basePath}/{schema}/mcp`; com um só esquema na raiz, em `{basePath}/mcp`.

## O que é preciso

| | De onde vem |
| --- | --- |
| **A URL** | a porta de `transports.mcpHttp` (ou `mcpWebSocket`) do gateway, seu `basePath` e a rota do esquema: `http://localhost:8081/northwind/mcp`. A IDE a mostra em *Administração › Interfaces › Endpoints › MCP HTTP* |
| **Uma chave** | a chave de um usuário, de preferência um dos [agentes](Roles.md) (`agent-analyst`, `agent-developer`, …): de uma variável do gateway ou criada na IDE ([Chaves](Roles.md#keys)) |
| **O header** | `X-Api-Key: <chave>`. Com um gateway que aceita tokens de um provedor de identidade: `Authorization: Bearer <JWT>` ([Segurança](../data-gateway/Security.md#authentication)) |

A chave vai **em cada requisição**: Streamable HTTP não tem estado, então qualquer réplica do gateway responde qualquer
requisição e não há onde fazer login.

## Claude Code

```sh
claude mcp add --transport http northwind http://localhost:8081/northwind/mcp \
  --header "X-Api-Key: $NORTHWIND_AGENT_KEY"
```

Ou no `.mcp.json` de um projeto (o Claude Code expande as variáveis, assim a chave fica fora do arquivo):

```json
{
  "mcpServers": {
    "northwind": {
      "type": "http",
      "url": "http://localhost:8081/northwind/mcp",
      "headers": { "X-Api-Key": "${NORTHWIND_AGENT_KEY}" }
    }
  }
}
```

- `/mcp` mostra o servidor, seu estado e suas tools; **Reconnect** depois que mudou a chave, o papel ou o gateway: a
  lista de tools é lida quando o cliente se conecta.
- As tools aparecem como `mcp__northwind__orm_execute`, `mcp__northwind__schema_describe`, …

## Outros clientes {#other-clients}

- **Qualquer cliente com Streamable HTTP** (Claude Desktop, Cursor, VS Code, um próprio com um SDK de MCP): a mesma URL
  e o mesmo header.
- **Um cliente que só roda servidores locais (stdio)**: uma ponte que fala Streamable HTTP por ele, como
  `npx mcp-remote http://localhost:8081/northwind/mcp --header "X-Api-Key: ${KEY}"`.
- **WebSocket** (`mcpWebSocket`, um upgrade no mesmo `/{schema}/mcp` com o subprotocolo `mcp`): JSON-RPC 2.0 com os
  métodos do MCP, para clientes e gateways que o suportam; não é um transporte padrão do MCP e a maioria dos clientes
  (o Claude Code incluído) não o oferece. Seu AsyncAPI está em `GET {basePath}/asyncapi`
  ([MCP](../data-gateway/Mcp.md#mcpwebsocket)).
- **O HTTP+SSE anterior**, para clientes que ainda precisam dele: `transports.mcpHttp.legacySse: true`,
  `GET {basePath}/{schema}/sse`.

## Verificar a conexão

Pedir ao agente que chame **`gateway_whoami`**: ele responde seu usuário, seus papéis, suas permissões, sua view e seu
stage.

```json
{ "name": "agent-analyst", "roles": ["northwind.agents.analyst"], "view": "agents.analyst", "stage": "default",
  "permissions": ["read", "script"] }
```

A partir daí a conexão aparece na IDE, *Administração › Segurança › Sessões* ([Sessões](Sessions.md)). Para testar as
tools sem um agente: *Administração › Interfaces › IA › MCP › Tools* na IDE: um esquema, uma tool, seu **Request** e
**Executar** ([IDE](../ide/Connections.md#mcp)).

## O que o agente recebe ao se conectar

- **Instruções** (`initialize`): ler `lambdaorm://guide/start` antes de tudo, consultar com as expressões lambda do λORM e
  não com SQL, e procurar os nomes com `schema_search` e `schema_describe` em vez de adivinhá-los.
- **As tools que sua credencial pode usar** ([Tools](Tools.md)), cada uma com seus esquemas de entrada e saída e
  exemplos. A descrição de `orm_execute` leva o domínio da sua view (entidades, propriedades, relações, enums); em um
  esquema grande só os nomes, com `schema_search` e `schema_describe` para ler o resto.
- **Os resources**: os guias e a documentação ([Documentação](Documentation.md)), o domínio
  (`lambdaorm://schema/domain`) e cada entidade (`lambdaorm://entities/{entity}`).

## Quando não funciona

| O que se vê | Por quê | O que fazer |
| --- | --- | --- |
| `401` / o cliente não conecta | sem chave, uma errada ou uma chave desabilitada | verificar o header; na IDE, *Administração › Segurança › Usuários*, o usuário e suas chaves |
| Conecta mas falta uma tool | seu papel não tem a permissão, a configuração a esconde (`mcp.workWrites`, `freeQueries`, `tools.exclude`) ou o cliente guardou uma lista velha | [Tools](Tools.md#who-sees-a-tool); reconectar o cliente |
| `the credential "…" does not have the "…" permission` | a tool é listada mas falta a ação para esse stage ou entidade | dar a ação ao papel, ou usar outro papel |
| `"…" may not read Customers` | sua view não dá essa entidade (a view de um agente: `agents`) | [A view agents](Roles.md#the-view-agents) |
| Toda consulta recusada (`may not read`) com os papéis de agentes | o esquema não tem a view `agents`: seus papéis não dão acesso | adicioná-la ([A view agents](Roles.md#the-view-agents)) |
| Os dados pessoais chegam como `null` | uma propriedade `pii` lida com `readValue` (cifrada): a máscara é aplicada à coluna | limite conhecido; o agente vê que há valor só com `agent-admin` |
