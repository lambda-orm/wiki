# Agentes de IA

O Data Gateway é um servidor [Model Context Protocol](https://modelcontextprotocol.io) (MCP): um agente de IA (Claude
Code, Claude Desktop, Cursor ou qualquer cliente MCP) se conecta a um esquema com uma chave e trabalha nele como uma
pessoa na [IDE](../ide/index.md): lê o domínio, consulta os dados com a linguagem do λORM, salva consultas, scripts e
diagramas no workbench, altera o modelo e prepara os comandos sobre os bancos. O que ele pode fazer é decidido pelos
**papéis do seu usuário**, como para uma pessoa, e tudo o que ele faz se vê.

```sh
claude mcp add --transport http northwind http://localhost:8081/northwind/mcp --header "X-Api-Key: $AGENT_KEY"
```

## Como as peças se encaixam

| Peça | O que é | Página |
| --- | --- | --- |
| **O MCP de um esquema** | um servidor MCP por esquema, `{basePath}/{schema}/mcp`, por Streamable HTTP (`mcpHttp`) ou WebSocket (`mcpWebSocket`); a chave vai em um header | [Conectar um agente](Connect.md) |
| **As tools** | umas 60: consultar, ler o modelo, o workbench, o modelo, os projetos, os comandos, a documentação; cada uma aparece só para uma credencial que pode usá-la | [Tools](Tools.md) |
| **Os papéis dos agentes** | todo gateway traz cinco papéis e seis usuários para agentes (security, modeler, developer, performance, analyst, admin) e uma view `agents` que mascara os dados pessoais | [Papéis e usuários](Roles.md) |
| **Sessões** | cada agente conectado aparece na IDE, *Administração › Atividade › Sessões*, com seu usuário, seus papéis, seu cliente e o último que chamou | [Sessões](Sessions.md) |
| **A documentação** | os guias e as páginas desta wiki, servidos pelo próprio gateway como resources MCP, com `docs_search` | [Documentação para o agente](Documentation.md) |
| **Como se trabalha** | avaliar um modelo, desenhar um diagrama, salvar um script, adicionar uma consulta nomeada, alterar os bancos com prévia | [Trabalhar com um agente](Workflows.md) |

## Em cinco passos

1. **Escolher um papel** para o agente pelo que ele tem de fazer ([Papéis e usuários](Roles.md#which-role)):
   `agent-analyst` para consultar, `agent-developer` para escrever consultas e scripts, `agent-modeler` para alterar o
   modelo, …
2. **Dar uma chave ao seu usuário**: a variável `DATA_GATEWAY_AGENT_<PAPEL>_KEY` do gateway, ou *Administração ›
   Usuários* na IDE ([Chaves](Roles.md#keys)).
3. **Verificar a view `agents`** do esquema: um workspace novo já a tem; um anterior a recebe com um botão ou uma tool
   ([A view agents](Roles.md#the-view-agents)), com seus dados pessoais marcados com `pii`.
4. **Conectar o agente** ao MCP do esquema com essa chave ([Conectar um agente](Connect.md)) e pedir
   `gateway_whoami`: ele responde seu usuário, seus papéis e suas permissões.
5. **Acompanhá-lo** em *Administração › Atividade › Sessões* ([Sessões](Sessions.md)).

## O que o torna seguro

- **Decidem os papéis, não o cliente.** Uma tool que um papel não pode usar não é listada para ele; uma consulta sobre
  uma entidade que sua view não dá falha, por MCP como por REST ([Segurança](../data-gateway/Security.md)).
- **O que escreve vem desligado**: as tools que alteram o workbench, o modelo e os bancos existem só com
  `mcp.workWrites: true` ([Tools](Tools.md#configuration)).
- **Nada roda nos bancos sem prévia**: `command_preview` mostra as sentenças, `command_run` roda exatamente essa prévia,
  e o que perde dados precisa da ação `destructive`, que nenhum papel de agente tem.
- **Os dados pessoais são mascarados** para os agentes por sua view (`pii: mask`), exceto para `agent-admin`.
- **Tudo se vê**: sua conexão em *Sessões*, com seu usuário e seus papéis; suas alterações do modelo no histórico do
  esquema; o que salva no workbench, na hora na IDE.

!!! tip "Um servidor por esquema"
    Cada esquema (e cada versão) é um servidor MCP distinto no cliente: `northwind`, `iot-v1`, `iot-v2`. As tools
    descrevem só o domínio desse esquema.
