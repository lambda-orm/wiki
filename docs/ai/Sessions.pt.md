# Sessões {#sessions}

<span id="sessoes"></span>

Tudo o que se conecta ao gateway com sua credencial aparece na IDE, em **Administração › Atividade ›
Sessões** (data-gateway ≥ 9.23.0, IDE ≥ 1.27.0): as pessoas na IDE e cada agente, com seu usuário e seus papéis.

## O que mostra uma sessão de um agente {#what-a-session-of-an-agent-shows}

<span id="o-que-mostra-uma-sessao-de-um-agente"></span>

| Coluna | Exemplo |
| --- | --- |
| **Conexões de clientes** (seu cliente) | `claude-code 2.1.0 · MCP (HTTP) · key agent-analyst`, um ● verde enquanto um WebSocket está aberto |
| **Papéis** (uma vez, sobre suas conexões) | `northwind.agents.analyst` |
| **IP** | de onde vem |
| *chamou* | seu esquema e o último que chamou: `northwind · tools/call model_review`, `GET /whoami`, `mcp socket` |
| **Última atividade** / **Expira** | quando foi visto pela última vez, e quando termina se não disser mais nada |

- **Minhas sessões** tem as da mesma credencial; **Por usuário** (com `session.admin`), todas as sessões do
  gateway. Nas duas, as sessões da IDE ficam à parte das **Conexões de clientes**, onde estão os agentes.
- O cliente é o `clientInfo` que o agente envia ao se conectar (`initialize`); um cliente REST é reconhecido pelo seu
  `User-Agent`. O transporte: `REST`, `WebSocket`, `MCP (HTTP)`, `MCP (WebSocket)`.

## Como uma conexão vira uma sessão {#how-a-connection-becomes-a-session}

<span id="como-uma-conexao-vira-uma-sessao"></span>

Um agente não faz login: traz sua chave em cada requisição. O gateway agrupa suas requisições em uma sessão:

- **Uma sessão** = o mesmo usuário, chave, transporte, cliente e endereço. Dois agentes com a mesma chave em duas
  máquinas são duas sessões; o mesmo agente chamando muitas tools é uma.
- É escrita no máximo uma vez por minuto (ou quando muda o que chama), assim não carrega o estado do gateway.
- Após a inatividade de `transports.management.sessions.idleTimeout` (30 minutos por padrão) ela termina; sua próxima
  requisição abre outra. Um WebSocket fica *conectado* enquanto está aberto, mesmo sem dizer nada.
- Não conta para mais nada: não é uma das sessões `maxPerCredential` de um usuário, e seu token (aleatório, nunca
  entregue) não abre a IDE.
- O HTTP+SSE anterior do MCP (`legacySse`) não é listado.

## Cortar um agente {#cutting-an-agent}

<span id="cortar-um-agente"></span>

Uma sessão de um agente não tem **Fechar**: fechá-la não pararia a próxima requisição, que traz sua chave de novo. Para
cortar um agente:

- **desabilitar sua chave** (*Administração › Usuários*, o usuário, suas chaves de API) ou **seu usuário**: a próxima
  requisição responde `401`;
- **tirar uma permissão do seu papel**: o próximo `tools/list` não mostra a tool, e uma chamada responde `403`.

## O que fica do que um agente fez {#what-stays-of-what-an-agent-did}

<span id="o-que-fica-do-que-um-agente-fez"></span>

- **As alterações do modelo** (`model_patch`, `model_agents_view`) estão no histórico do esquema:
  [Histórico](../ide/Administration.md#history) na IDE, ou `model_history`: quem, quando e o diff.
- **O workbench**: o que um agente salva aparece na hora na IDE de todos que têm esse esquema aberto, como quando outra
  pessoa salva.
- **Traces**: suas requisições são rastreadas como qualquer outra ([Observabilidade](../data-gateway/Admin.md#observability)).
- **Os comandos** que rodou nos bancos são jobs: `job_list`, `job_get`, com seu resultado.
- **A auditoria:** cada escrita de um agente deixa uma linha com seu usuário e `"transport": "mcpHttp"`
  ([a auditoria](../data-gateway/Security.md#audit)).

## Escritas que esperam uma pessoa {#writes-that-wait-for-a-person}

<span id="escritas-que-esperam-uma-pessoa"></span>

!!! warning "Ainda não disponível"
    `mcp.approval: writes` foi pensado para que toda escrita de um agente espere até que uma pessoa com `approve` a
    aceite ([Segurança](../data-gateway/Security.md#approvals)); o gateway ainda não tem aprovações. Hoje as proteções
    são os papéis, `mcp.workWrites` e a prévia dos comandos.
