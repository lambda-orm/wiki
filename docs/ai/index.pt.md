# IA

Pergunte aos seus dados com as suas palavras e deixe um agente de IA encontrar a resposta **sem lhe dar o banco de dados**.
O agente se conecta ao Data Gateway com uma chave, e o gateway decide a quais dados ele chega.

> **Você:** Quais usuários desativados ainda têm o papel billing-admin?
>
> **O agente:** Um: `bruno` (`b****@example.com`).

![O caminho de uma pergunta: uma pessoa pergunta, o agente escreve uma consulta, o gateway verifica a view e o papel e mascara, o banco responde e só voltam as linhas permitidas](images/ai-journey.svg)

É um caso real, com os seus arquivos para testar: [um agente sobre o Keycloak](Keycloak.md).

## Por que não conectar o agente ao banco de dados {#why}

| | O agente com SQL no banco | O agente com o Data Gateway |
| --- | --- | --- |
| **O que ele tem** | um usuário e uma senha do banco | uma chave do gateway, que você pode desativar |
| **O que ele conhece** | tabelas e colunas, com os seus nomes técnicos | o seu domínio: clientes, pedidos, suas relações e descrições |
| **Quem põe os limites** | as permissões de cada banco, um por um | uma view e um papel, os mesmos para todos os bancos |
| **Os dados pessoais** | como estão, a menos que cada banco os mascare | mascarados na resposta, pela view ou pelo papel |
| **Vários bancos** | uma conexão para cada um | uma só consulta, entre bancos de vários motores |

Os limites são os que as suas aplicações já têm: os mesmos papéis, por MCP e por REST.

## O que você pode limitar {#limits}

**Tanto a view quanto o papel** podem tirar entidades, tirar propriedades, filtrar linhas e mascarar valores:

| | A view: o que existe | O papel: o que ele pode fazer com isso |
| --- | --- | --- |
| **Entidades** | as que ela lista | quais ele lê e quais escreve |
| **Propriedades** | as que ela lista, ou todas menos algumas (`exclude`) | as que ele lista, cada uma para ler, para escrever ou ambas |
| **Linhas** | um filtro para todos os seus papéis | um filtro para ler e outro para escrever |
| **Máscaras** | por propriedade, ou todos os dados pessoais de uma vez | por propriedade, só para esse papel |

Como se escreve cada um, com um exemplo: [Papéis e usuários](Roles.md#view-or-role).

## Duas formas de usar {#two-ways}

| | Consultar os dados | Trabalhar no modelo |
| --- | --- | --- |
| **Para** | quem precisa de respostas: suporte, operações, direção | quem desenvolve |
| **O que faz** | lê, agrega, explica | revisa o modelo, salva consultas e diagramas, prepara mudanças nos bancos |
| **Papel** | `agent-analyst`, ou um próprio | `agent-developer`, `agent-modeler`, … |
| **Escreve** | nada | com `mcp.workWrites: true`, e uma prévia antes de tocar em um banco |
| **Comece por** | [Exemplo: Keycloak](Keycloak.md) | [Trabalhar com um agente](Workflows.md) |

Se você só quer consultar, não precisa do resto: basta um papel que lê.

E se você programa: [o seu próprio agente](OwnAgent.md) em Python ou Node.js, e a
[busca em documentos](Rag.md) (RAG) com permissões por linha.

## Em cinco passos {#in-five-steps}

1. **Escolha um papel** para o agente conforme o que ele tem de fazer ([Papéis e usuários](Roles.md#which-role)):
   `agent-analyst` para consultar, `agent-developer` para escrever consultas e scripts, `agent-modeler` para mudar o
   modelo, …
2. **Dê uma chave ao seu usuário**: a variável `DATA_GATEWAY_AGENT_<ROLE>_KEY` do gateway, ou *Administração › Segurança ›
   Usuários* na IDE ([Chaves](Roles.md#keys)).
3. **Verifique a view `agents`** do esquema: um workspace novo já a traz; um anterior a recebe com um botão ou uma tool
   ([A view agents](Roles.md#the-view-agents)). **Marque os dados pessoais com `pii`**: o que não está marcado não é
   mascarado.
4. **Conecte o agente** ao MCP do esquema com essa chave ([Conectar um agente](Connect.md)) e peça-lhe `gateway_whoami`:
   ele responde o seu usuário, os seus papéis e as suas permissões.
5. **Acompanhe-o** em *Administração › Segurança › Sessões* ([Sessões](Sessions.md)).

```sh
claude mcp add --transport http northwind http://localhost:8081/northwind/mcp --header "X-Api-Key: $AGENT_KEY"
```

## O que o torna seguro {#what-keeps-it-safe}

- **Quem decide são os papéis, não o cliente nem o modelo de IA.** Uma consulta sobre uma entidade que a sua view ou o seu
  papel não dá falha, por MCP como por REST.
- **O que escreve no modelo e no workbench vem desligado** (`mcp.workWrites`), e nada roda nos bancos sem prévia. O que
  perde dados precisa da ação `destructive`, que nenhum papel de agente tem, exceto `agent-admin`.
- **Os dados pessoais são mascarados** na view `agents`, se o domínio os marca com `pii`.
- **O que ele escreve nos dados fica auditado**, e a sua conexão aparece em *Sessões*.

O que vai para o provedor do modelo, as instruções escondidas nos dados e uma configuração recomendada:
[Segurança com IA](Security.md).

## Como as peças se encaixam {#how-the-pieces-fit}

O gateway é um servidor [Model Context Protocol](https://modelcontextprotocol.io) (MCP): serve qualquer cliente MCP (Claude
Code, Claude Desktop, Cursor ou um próprio).

| Peça | O que é | Página |
| --- | --- | --- |
| **O MCP de um esquema** | um servidor MCP por esquema, `{basePath}/{schema}/mcp`, por Streamable HTTP (`mcpHttp`) ou WebSocket (`mcpWebSocket`); a chave vai em um header | [Conectar um agente](Connect.md) |
| **Os papéis dos agentes** | todo gateway traz seis usuários para agentes (analyst, developer, modeler, performance, security, admin) e os seus papéis; um workspace novo traz a view `agents` | [Papéis e usuários](Roles.md) |
| **Sessões** | cada agente conectado, com o seu usuário, os seus papéis, o seu cliente e a última coisa que chamou | [Sessões](Sessions.md) |
| **A documentação** | os guias e as páginas desta wiki, servidos pelo próprio gateway, com `docs_search` | [Documentação para o agente](Documentation.md) |
| **As tools** | 73: consultar, ler o modelo, o workbench, os projetos, os comandos; cada uma só aparece para uma credencial que pode usá-la | [Tools](Tools.md) |

!!! tip "Um servidor por esquema"
    Cada esquema (e cada versão) é um servidor MCP distinto no cliente: `northwind`, `iot-v1`, `iot-v2`. As tools descrevem
    só o domínio desse esquema.
