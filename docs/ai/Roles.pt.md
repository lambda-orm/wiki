# Papéis e usuários dos agentes

O que um agente pode fazer é decidido pelos **papéis do seu usuário**, como para uma pessoa. Para facilitar, **todo
gateway traz os papéis e os usuários dos agentes de IA**, prontos para usar: um papel por tipo de trabalho, em cada
esquema, e um usuário por papel. Só é preciso dar uma chave a cada usuário.

## Os papéis e seus usuários

| Usuário | Papel (em cada esquema) | Para | Ações | Stages | maxRows |
| --- | --- | --- | --- | --- | --- |
| `agent-analyst` | `agents.analyst` | consultar os dados, os pessoais mascarados | `script` | `default` | 5000 |
| `agent-developer` | `agents.developer` | o workbench e os projetos: consultas, scripts, diagramas, consultas nomeadas, funções | `config.read`, `application.write`, `sourceCode.read`, `metadata.read`, `workbench.write`, `script`, `transaction` | `default` | 1000 |
| `agent-modeler` | `agents.modeler` | o domínio, os mappings, os sources e os stages; `push` / `pull` com prévia | `config.write`, `domain.write`, `infrastructure.write`, `application.read`, `sourceCode.write`, `metadata.read`, `ddl`, `workbench.write`, `script`, `transaction` | todos | 1000 |
| `agent-performance` | `agents.performance` | medir consultas (`orm_plan`, traces) e ajustar índices, mappings e sources | `config.read`, `domain.write`, `infrastructure.write`, `metadata.read`, `ddl`, `workbench.write`, `script`, `transaction`, `state.read` | todos | 10000 |
| `agent-security` | `agents.security` | as views, seus papéis e os dados pessoais (`pii`); não toca nos bancos | `config.read`, `domain.write`, `infrastructure.write`, `metadata.read`, `workbench.write` | `default` | 1000 |
| `agent-admin` | `default` + `agent_admin` (administração) | tudo: os dados sem máscara e a administração do gateway | todas | todos | — |

- O nome completo de um papel é `<esquema>.agents.<papel>`: `northwind.agents.analyst`. Cada usuário tem seu papel **em
  cada esquema** que o gateway serve, assim uma chave alcança todos os esquemas (um servidor MCP cada).
- **O que leem é do λORM**: a view `agents` do `lambdaORM.yaml`, todas as entidades, só leitura, os dados pessoais
  mascarados ([abaixo](#the-view-agents)). O que podem fazer além de ler são as ações do gateway da tabela.
- **Nenhum tem `destructive` nem `approve`**, exceto `agent-admin`: um comando que perde dados (`drop`, um `push` que
  remove colunas) quem roda é uma pessoa, e nenhum agente aprova escritas.
- `agent-security` altera o modelo (`domain.write` para marcar `pii`, `infrastructure.write` para as views) mas não os
  bancos: não tem `ddl`.
- As tools que cada papel vê: *Administração › Segurança › Autorização › Permissões* na IDE, ou [Tools](Tools.md).
  Aproximadamente: analyst ≈ 30, security ≈ 45, modeler e performance ≈ 47, developer ≈ 50, admin todas.

## Qual papel {#which-role}

| O agente tem de… | Papel |
| --- | --- |
| responder perguntas com os dados, fazer relatórios | `agent-analyst` |
| escrever e salvar consultas, scripts, diagramas, painéis; adicionar consultas nomeadas e funções com seus testes | `agent-developer` |
| revisar e alterar o modelo (entidades, relações, enums, mappings, sources, stages) e pôr os bancos em dia | `agent-modeler` |
| achar consultas lentas e corrigi-las (índices, mappings, sources) | `agent-performance` |
| decidir o que cada view e papel vê, marcar os dados pessoais | `agent-security` |
| qualquer coisa, enquanto se monta tudo ou com uma pessoa olhando | `agent-admin` |

Comece pelo menor que faz o trabalho. Uma sessão do Claude Code pode ter vários servidores, cada um com sua chave:
`northwind-analyst` e `northwind-modeler`, por exemplo.

## Chaves {#keys}

Os usuários dos agentes **vêm sem chave**: nenhum pode entrar até receber uma.

- **Do ambiente do gateway**: `DATA_GATEWAY_AGENT_ANALYST_KEY`, `…_DEVELOPER_KEY`, `…_MODELER_KEY`,
  `…_PERFORMANCE_KEY`, `…_SECURITY_KEY`, `…_ADMIN_KEY`. Um usuário cuja variável não está definida não tem chave.
  Gere-as como qualquer segredo (`openssl rand -hex 32`) e guarde-as com os outros segredos da implantação.
- **Pela IDE**: *Administração › Usuários*, o usuário, **Editar**, **Criar uma key**: um nome, e seu valor, mostrado uma
  só vez.

O agente a envia em `X-Api-Key` ([Conectar um agente](Connect.md)). Para cortar um agente, desabilite sua chave (ou seu
usuário): a requisição seguinte falha com `401`.

## Na view ou no papel {#view-or-role}

O que um agente vê é limitado em dois lugares, e **os dois podem tirar entidades, tirar propriedades, filtrar linhas e
mascarar valores**:

| | [View](../schema/Views.md) | [Papel da view](../schema/Roles.md) |
| --- | --- | --- |
| **Entidades** | as de `entities`; as outras não existem | as do seu `entities`, com `read` e `write` |
| **Propriedades** | `properties`, ou `exclude: true` para tirar uma | `properties`, cada uma com `read` e `write` |
| **Linhas** | `filter` | `readExp` para ler, `writeExp` para escrever |
| **Máscaras** | `readExp` em uma propriedade, ou `pii: mask`, `hash` ou `exclude` para todos os dados pessoais | `readExp` em uma propriedade: vence a da view |

Ponha na view o que vale para todos os que a usam, e no papel o que muda de um para outro. Um papel nunca obtém uma entidade
ou uma propriedade que a sua view não tem.

```yaml
infrastructure:
  views:
    - name: support
      pii: mask                                              # view: mascara o que o domínio marca com pii
      entities:
        - name: Customers
          properties:
            - { name: "*" }
            - { name: taxId, exclude: true }                 # view: esta propriedade não existe
        - { name: Orders }                                   # view: e nenhuma outra entidade
      roles:
        - name: agent
          entities:
            - name: Customers
              readExp: 'country == context.country'          # papel: só as linhas do seu país
              properties:                                    # papel: só estas propriedades
                - { name: name, read: true }
                - { name: email, read: true }
                - { name: country, read: true }
                - { name: phone, readExp: 'maskLeft(phone, 2)' }   # papel: a sua própria máscara
            - { name: Orders, read: true }
```

A propriedade que filtra as linhas (`country`) tem de estar entre as que o papel vê. O país de cada usuário está no seu
[contexto](../schema/Context.md), que o agente não pode mudar.

## A view `agents` {#the-view-agents}

Os papéis `agents.*` são papéis **de uma view do λORM**, `agents`. Um workspace novo é criado com ela; para um que não a
tem:

- **IDE**: *Administração › Segurança › Autorização › Papéis por schema*, o esquema, **Adicionar a view agents**;
- **MCP**: a tool `model_agents_view` (com `infrastructure.write`; `agent-security` a tem);
- **REST**: `POST /admin/workspaces/{path}/agents-view` de management.

Ela adiciona a `infrastructure.views` do `lambdaORM.yaml`:

```yaml
    - name: agents
      description: 'What the AI agents see: every entity, the personal data masked (the properties with pii)'
      pii: mask
      entities:
        - name: "*"
      roles:
        - name: security
          entities:
            - { name: "*", read: true }
        - name: modeler
          entities:
            - { name: "*", read: true }
        # … developer, performance, analyst
```

Sem a view os papéis não leem nada (toda consulta responde `may not read`), mas mantêm suas ações: o agente de
segurança pode adicioná-la.

### Marcar os dados pessoais

`pii: mask` esconde só as propriedades que o domínio marca com `pii`
([Dados pessoais](../schema/Views.md#personal-data-pii)):

```yaml
domain:
  entities:
    - name: Customers
      properties:
        - { name: email, pii: email }      # maskEmail
        - { name: phone, pii: phone }      # maskLeft(x, 4)
        - { name: name, pii: name }        # maskRight(x, 1)
        - { name: taxId, pii: id }
```

`model_review` avisa de um esquema cujas views mascaram mas cujo domínio não marca nada (`piiUnmarked`). O que não é uma
propriedade com `pii` (um embedding, um JSON com pessoas, uma assinatura) fica fora da view à mão:

```yaml
      entities:
        - name: "*"
        - name: Profiles
          properties:
            - { name: "*" }
            - { name: embedding, exclude: true }
```

!!! note "Propriedades cifradas"
    Uma propriedade `pii` lida com `readValue` (uma coluna cifrada) chega como `null` a uma view que mascara: a máscara
    é aplicada à coluna, não ao que `readValue` dá. Nada vaza, mas o agente não vê que há valor.

## Papéis próprios

Os papéis dos agentes são um ponto de partida, não um limite:

- **A configuração manda**: um papel ou um usuário da configuração com o mesmo nome substitui o do gateway, e o que se
  altera na IDE fica no seu estado, como qualquer outro papel.
- `authorization.agents: false` deixa de fora os usuários e `agent_admin`; `orm.schemas[].authorization.agents: false`
  deixa de fora os papéis desse esquema.
- Um papel próprio para um agente é um papel como qualquer outro ([Segurança](../data-gateway/Security.md#roles)): uma
  view do λORM para o que lê e escreve, e as `actions`, `stages` e `maxRows` do gateway.

```yaml
orm:
  schemas:
    - path: shop
      authorization:
        roles:
          shop.agents.analyst: { maxRows: 500 }                     # menos que o do gateway
          shop.support.agent: { actions: [ script ], stages: [ default ] }
authorization:
  users:
    support-bot: { roles: [ shop.support.agent ], keys: [ { name: bot, value: $SUPPORT_BOT_KEY } ] }
```

Na IDE os papéis e usuários dos agentes levam a marca *Dos agentes de IA (o gateway)*.
