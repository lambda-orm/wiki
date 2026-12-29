# Views e papéis {#views-and-roles}

Nem todos devem ver os mesmos dados. Uma vendedora precisa dos clientes do seu país, um agente de IA precisa saber quem é
um cliente mas não o seu número fiscal, e um relatório só precisa de totais. No Data Gateway isso é definido com **views** e
**papéis**: uma só vez, em um só lugar, e vale para quem quer que pergunte e de onde pergunte.

- **A view diz o que existe**: quais entidades e propriedades, e quais são mascaradas.
- **O papel diz o que se pode fazer com isso**: o que se lê, o que se escreve e em quais linhas.
- **O contexto diz quem pergunta**: seu país, sua empresa. Os papéis o usam para escolher as linhas.

![O domínio é limitado pela view, depois pelo papel, e o contexto diz de quem são as linhas](images/views-roles-layers.svg)

Cada passo só pode tirar. Um papel nunca dá algo que a sua view não tem.

## Um exemplo {#example}

Uma loja tem três entidades: `Customers` (clientes), `Orders` (pedidos) e `Salaries` (salários). Três usuários precisam dos
seus dados:

- **Ana**, vendedora da Argentina: trabalha com os clientes e os pedidos do seu país.
- **support-bot**, um agente de IA: responde perguntas sobre qualquer cliente, sem ver os seus dados pessoais.
- **monthly-report**, um serviço: soma as vendas, e não precisa saber quem comprou.

![Ao que cada um dos três usuários chega de Customers, Orders e Salaries](images/views-roles-callers.svg)

Ninguém chega a `Salaries`: nenhuma view a lista, então para os três **não existe**.

## O que acontece com os dados {#data}

Ana e o agente leem a mesma tabela, e cada um recebe algo diferente:

![A mesma tabela de clientes: o agente recebe o email mascarado e sem taxId; Ana recebe só as linhas do seu país](images/views-roles-table.svg)

Os dados do banco não mudam, e não há cópias para manter.

## Como se escreve {#yaml}

As views e os seus papéis estão no esquema:

```yaml
# lambdaORM.yaml
infrastructure:
  views:
    - name: sales
      entities:                                      # o que existe nesta view: sem Salaries
        - { name: Customers }
        - { name: Orders }
      roles:
        - name: seller
          entities:                                  # o que este papel pode fazer, e em quais linhas
            - { name: Customers, readExp: 'country == context.country' }
            - { name: Orders, write: true, readExp: 'country == context.country' }

    - name: support
      pii: mask                                      # mascara o que o domínio marca com pii
      entities:
        - name: Customers
          properties:
            - { name: "*" }
            - { name: taxId, exclude: true }         # não existe nesta view
        - { name: Orders }
      roles:
        - name: agent
          entities:
            - { name: "*", read: true }              # só lê

    - name: reports
      entities:
        - name: Orders
          properties:                                # só estas: não quem comprou
            - { name: id, exclude: true }            # uma chave é vista, salvo se excluída
            - { name: country }
            - { name: total }
            - { name: status }
      roles:
        - name: reader
          entities:
            - { name: Orders, read: true }
```

`pii: mask` mascara as propriedades que o domínio marca como dados pessoais. **O que não está marcado não é mascarado**:

```yaml
domain:
  entities:
    - name: Customers
      properties:
        - { name: email, pii: email }                # é um dado pessoal
        - { name: phone, pii: phone }
```

E o gateway diz qual papel cada usuário tem:

```yaml
# data-gateway.config.yaml
authorization:
  users:
    ana:
      roles: [ shop.sales.seller ]                   # esquema.view.papel
      context: { country: AR }                       # o país das suas linhas
      keys: [ { name: ana, value: $ANA_KEY } ]
    support-bot:
      roles: [ shop.support.agent ]
      keys: [ { name: bot, value: $SUPPORT_BOT_KEY } ]
    monthly-report:
      roles: [ shop.reports.reader ]
      keys: [ { name: report, value: $REPORT_KEY } ]
```

## O que cada um recebe {#answers}

Os três enviam **a mesma consulta**, cada um com a sua chave:

```typescript
Customers.map(p => [p.name, p.email])
```

**Ana** recebe dois clientes, os da Argentina:

```json
[
  { "name": "Elena Paz",  "email": "elena.paz@mail.com" },
  { "name": "Bruno Sosa", "email": "bruno@mail.com" }
]
```

**support-bot** recebe os três, com o email mascarado:

```json
[
  { "name": "Elena Paz",  "email": "e********@mail.com" },
  { "name": "Bruno Sosa", "email": "b****@mail.com" },
  { "name": "Carla Lima", "email": "c****@mail.com" }
]
```

**monthly-report** recebe um erro, porque na sua view não há clientes:

```text
ViewError: the entity Customers is not in the view reports.reader
```

## Por que não dá para contornar {#why-it-holds}

Os limites não são verificados no fim, sobre a resposta. São parte da consulta que o banco recebe:

![A chave de Ana dá o seu usuário, o seu papel e o seu país, e a consulta do banco já leva o filtro do seu papel](images/views-roles-request.svg)

Estas são tentativas de ir além, com a resposta do gateway:

| Tentativa | Resposta |
| --- | --- |
| O agente pede `taxId` | Um erro: para ele, essa propriedade não existe |
| Qualquer um pede `Salaries` | `ViewError`: a entidade não está na view |
| O agente escreve um pedido | `ForbiddenError`: não tem a permissão `write` |
| Ana muda, ou cria, um pedido do Brasil | `AuthorizationError`: essa linha está fora do seu papel |
| Ana envia outro país no contexto da sua consulta | É ignorado: o contexto é o do seu usuário |
| O agente pede a view `default.owner` | Não a obtém: continua vendo a sua |
| O agente procura um cliente pelo email real | Nada: só pode filtrar pelo que vê, o email mascarado |

É igual por REST, WebSocket e MCP.

## Na view ou no papel? {#view-or-role}

Os dois podem tirar entidades e propriedades, filtrar linhas e mascarar. Uma regra simples:

| Se o limite… | Vai em | Exemplo |
| --- | --- | --- |
| vale para todos os que usam a view | a **view** | ninguém do suporte vê `taxId` |
| muda de um para outro | um **papel** | o agente só lê; um supervisor também escreve |
| depende de quem pergunta | um **papel**, com o contexto | cada vendedor, as linhas do seu país |

Se dois grupos veem coisas diferentes, faça duas views. Se veem o mesmo e podem fazer coisas diferentes, faça uma view com
dois papéis.

## Para um agente de IA {#ai-agents}

Tudo o que um agente lê chega também ao provedor do seu modelo. Antes de lhe dar uma chave:

1. **Faça uma view para ele**, só com as entidades e propriedades da sua tarefa.
2. **Tire os dados pessoais e sensíveis de que não precisa** (`exclude: true`).
3. **Mascare o que só precisa reconhecer**: marque-o com `pii` no domínio, e escreva `pii: mask` na view.
4. **Dê-lhe um papel que só lê**, a menos que a sua tarefa seja escrever.
5. **Teste-o com a sua chave**: peça algo que não deve ver, e comprove que não pode.

!!! warning "Três coisas fáceis de esquecer"
    - **O papel `default.owner` não tem limites**: lê e escreve todo o domínio. Não é para um agente.
    - **O texto livre não é mascarado sozinho**: uma nota ou um comentário pode ter nomes e telefones. Se o agente não
      precisa dele, tire-o.
    - **Uma chave é vista mesmo que você não a liste, e `pii` não a mascara.** Se for um dado pessoal, como um número de
      documento, exclua-a pelo nome (`exclude: true`), e também as chaves que apontam para ela (`customerId`). O λORM
      continua a usá-las por dentro para trazer as relações, mas não as devolve. Desde o gateway 9.50.0.

## Para continuar {#more}

- [Views](../schema/Views.md) e [Papéis](../schema/Roles.md): todas as suas opções.
- [Contexto e filtros de linhas](../schema/Context.md): quem dá o contexto e onde é usado.
- [Papéis e usuários dos agentes](../ai/Roles.md): os que o gateway já traz.
- [Segurança com IA](../ai/Security.md): o que chega ao modelo, e as instruções escondidas nos dados.
- [Administração](../ide/Administration.md#views-and-roles): como editá-los na IDE, sem escrever YAML.
