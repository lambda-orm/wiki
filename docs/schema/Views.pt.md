# Visões {#views}

Uma **visão** (view) é uma forma de ver o domínio: o mesmo esquema, as mesmas fontes e stages, com apenas as entidades
que lista, apenas algumas de suas propriedades, propriedades novas calculadas por uma expressão e propriedades lidas
através de uma máscara. Uma visão pode ter [papéis](Roles.md): o que cada um lê e escreve, e quais linhas. Uma
expressão com `options.view` é compilada contra **o domínio da sua visão** (ou do seu papel), como se fosse o único. O
banco de dados não muda.

Use uma visão para dar a cada tipo de usuário (suporte, análise, um parceiro, uma API pública) apenas os dados que ele
deve ver, sem um segundo modelo e sem views do banco de dados. As chaves de `infrastructure.views` estão na
[Definição](SchemaDefinition.md#view).

```yaml
infrastructure:
  views:
    - name: support
      entities:
        - { name: Companies, childs: true }        # Companies e suas filhas (CompanyBranches...)
        - { name: Order* }                         # Orders, OrderDetails...
        - name: Customers
          properties:
            - { name: "*" }                                                 # todas as suas propriedades...
            - { name: email, readExp: 'maskEmail(email)' }                  # ...com email mascarado
            - { name: taxId, exclude: true }                                # ...menos taxId
            - { name: segment, exclude: true, default: '"retail"' }        # oculta, um insert a escreve
            - { name: label, type: string, readExp: 'name + " <" + email + ">"' }   # nova, somente leitura
```

```ts
await gateway.execute('Customers.map(p => [p.label, p.email])', {}, { view: 'support' })
await gateway.execute('Invoices', {}, { view: 'support' })   // ViewError: the entity Invoices is not in the view support
```

## A visão `default` e seu papel `owner` {#the-view-default-and-its-role-owner}

Todo esquema tem a visão `default` com todas as entidades e, dentro dela, o papel `owner`, que lê e escreve tudo:

```yaml
infrastructure:
  views:
    - name: default
      entities:
        - { name: "*" }
      roles:
        - name: owner
          entities:
            - { name: "*", read: true, write: true }
```

- Um `pull` que escreve um esquema novo a escreve assim.
- Se o esquema não a tem (ou escreve `- name: default` sem papéis), o λORM a **assume**, ou a completa, ao carregar o
  esquema.
- Uma consulta sem `options.view`, ou com `view: 'default'`, usa `default.owner`: o domínio inteiro, sem restrições.
- Pode ser escrita de outra forma (restrita, ou com mais papéis); escrita com papéis, um deles tem que ser `owner`.

## Um arquivo próprio {#file}

Uma view com seus papéis pode ser longa. Com `file`, ela é guardada em um arquivo do workspace, como um projeto da
aplicação (data-gateway ≥ 9.38.0):

```yaml
infrastructure:
  views:
    - { name: crm, file: views/crm.yaml }
```

```yaml
# views/crm.yaml
name: crm
description: What the applications of the CRM see
entities:
  - { name: Customers }
  - { name: Order* }
roles:
  - name: company
    entities:
      - { name: "*", read: true }
```

Um esquema cuja view nomeia um arquivo que não existe, ou um errado, não carrega. Um arquivo é de uma só view. Na
[IDE](../ide/Administration.md#views-and-roles), **Arquivo próprio** no formulário da view a leva para lá, ou de volta.

## Entidades {#entities}

`entities` lista **as entidades que a visão inclui**. Uma entidade que não está listada (por nome, por padrão nem por
`childs`) **não existe** na visão: toda sentença sobre ela, um `include` dela ou uma relação para ela é um
`ViewError`.

```yaml
entities:
  - { name: Countries }                 # uma entidade
  - { name: AreaType* }                 # um padrão: AreaTypes, AreaTypeCases, AreaTypeScenes...
  - { name: "*Files" }                  # um padrão: AreaFiles, DeviceFiles...
  - { name: Properties, childs: true }  # Properties e suas entidades filhas
```

| Chave | Descrição |
| --- | --- |
| `name` | Uma entidade do domínio, ou um padrão com `*` em qualquer parte (`*`, `Area*`, `*Files`). Um `*` sozinho é o domínio inteiro. |
| `childs` | `true`: também as **entidades filhas** das que nomeia. |
| `properties` | As propriedades que inclui, mascara, oculta ou adiciona. Sem `properties`, todas as do domínio. |
| `filter` | As linhas da entidade para todos os papéis da visão: uma condição sobre suas propriedades e o [contexto](Context.md). |

Uma entidade filha é o destino de uma relação `manyToOne` da entidade (a coleção: `Companies.branches` →
`CompanyBranches`). Por uma relação **`composite`** ela é seguida **recursivamente** (as filhas composite de uma filha
composite também entram); por uma relação que não é composite, **apenas essa entidade** (um nível). Para incluir as
filhas de uma filha que não é composite, nomeie-a também com `childs: true`.

Sobre um **padrão**, `childs` inclui as filhas de **cada** entidade que o padrão encontra:
`{ name: "Case*", childs: true }` traz `Cases`, `CaseScenes`... e as filhas de cada uma (com as mesmas regras).

- Várias entradas para a mesma entidade (por nome e por padrão) se somam; suas `properties` e seu `filter` são dados
  pela mais específica (o nome exato ganha de um padrão).
- Um padrão que não encontra nenhuma entidade, ou um nome que não existe, é um `SchemaError`. Um `*` sozinho sobre
  um domínio sem entidades não é: um schema sem entidades carrega.
- As entidades abstratas não são consultadas e não precisam ser listadas: a entidade que estende uma tem suas
  propriedades herdadas.
- Uma visão sem `entities` (uma que só tem `pii` ou papéis) tem todas as entidades do domínio.

## Propriedades {#properties}

Sem `properties`, a entidade tem na visão todas as propriedades do domínio. Com `properties`, **apenas as que lista**
(por nome ou padrão), cada uma em um destes casos:

| Na visão | Efeito |
| --- | --- |
| Incluída: uma propriedade do domínio, ou um padrão (`{ name: "*" }` para todas) | A propriedade como é |
| Não listada | Não existe: fora de "todos os campos"; nomeá-la é o erro de uma propriedade que não existe |
| `exclude: true` | Não existe, mesmo que um padrão a inclua (`"*"` menos `taxId`) |
| `exclude: true` e `default` | Oculta, e todo insert na visão a escreve com esse valor (ou o default do domínio), tragam o que trouxerem os dados |
| Uma propriedade do domínio com `readExp` | **Mascarada**: lida através da expressão, também em filtros e ordenações ("o que se vê é o que se filtra"); escrita com seu valor real |
| Uma propriedade nova com `readExp` (e `type`) | Calculada na fonte; somente leitura |

A chave primária e as chaves das relações que a visão mantém estão sempre presentes, mesmo que não sejam listadas, e
não podem ser excluídas (para ocultar uma relação, não inclua a entidade para a qual ela vai). Uma propriedade oculta
que é `required` e não tem `default` faz falhar no banco todo insert na visão: dê a ela um `default`. Uma visão que
nomeia o que não existe, um `readExp` que não compila ou um `type` inválido é um `SchemaError` ao carregar o esquema.

## Descrições {#descriptions}

Os enums e os seus valores, as entidades, as propriedades e as relações têm `description` no domínio (veja
[Definição](SchemaDefinition.md#domain)). Uma view pode dar a sua a uma entidade, a uma propriedade (pelo seu nome)
ou a uma relação (`relations: [{ name, description }]` da entidade); o que ela não diz fica com a do domínio.

```yaml
domain:
  entities:
    - name: Customers
      description: A company that buys from us
      properties:
        - { name: segment, description: retail, wholesale or partner }
      relations:
        - { name: orders, from: id, entity: Orders, to: customerId, type: manyToOne, description: Its orders, newest first }
infrastructure:
  views:
    - name: support
      description: What the support team sees
      entities:
        - name: Customers
          description: A customer that may call the support team
          properties:
            - { name: "*" }
            - { name: segment, description: Decides the queue of its calls }
          relations:
            - { name: orders, description: The orders it may ask about }
```

O domínio de uma view as tem, e também os typings do gateway (como JSDoc) e o código do `dgw build`. Uma descrição
não muda nada de uma consulta: uma view que só descreve lê e escreve como o domínio, e uma propriedade com `pii`
continua mascarada. A própria view e um papel também têm `description`, mas um papel não descreve as suas entidades
nem as suas propriedades: isso é um `SchemaError`, como a descrição de um padrão ou de uma relação que não existe.

## Dados pessoais (PII) {#personal-data-pii}

Uma propriedade do domínio diz que tipo de dado pessoal ela é, e uma visão mascara, faz hash ou exclui **todas** sem
nomeá-las:

```yaml
domain:
  entities:
    - name: Customers
      properties:
        - { name: email, pii: email }      # maskEmail
        - { name: cardNumber, pii: card }  # maskLeft(x, 4)
        - { name: lastname, pii: name }    # maskRight(x, 1)
infrastructure:
  views:
    - { name: support, pii: mask }
    - { name: analytics, pii: hash }       # com LAMBDAORM_HASH_KEY quando está definida
    - { name: public, pii: exclude }
```

| `pii` da propriedade | Máscara de `pii: mask` |
| --- | --- |
| `email` | `maskEmail` |
| `phone`, `card`, `id` | `maskLeft(x, 4)` |
| `name` | `maskRight(x, 1)` |
| outro | `mask` |

O que a visão diz de uma propriedade ganha de seu `pii`; as chaves são mantidas. A visão `default` vê os dados
pessoais como são.

## Funções de máscara {#mask-functions}

São funções da linguagem de consultas, traduzidas para cada motor com o resultado que dão em memória:

| Função | Resultado |
| --- | --- |
| `mask(x)` | Um quarto de cada lado visível (3 no máximo), o resto `*`; menos de 4 caracteres, tudo `*` |
| `maskLeft(x, n)` / `maskRight(x, n)` | Tudo menos os últimos / os primeiros `n` |
| `maskEmail(x)` | O primeiro caractere do usuário e do domínio: `f*****@x.com` |
| `hash(x, key?)` | SHA-256 em hexadecimal; com chave, HMAC-SHA256. Sem chave é traduzido em PostgreSQL, MySQL, MariaDB, SQL Server e Oracle; com chave, apenas em PostgreSQL (`pgcrypto`). Em MongoDB e SQLite é um erro ao compilar a consulta |

## Papéis {#roles}

Uma visão pode ter [papéis](Roles.md). Então uma consulta nomeia a visão **e** o papel, `options.view: 'visão.papel'`,
e é compilada contra o domínio do papel: apenas as entidades e propriedades que ele acessa, com os filtros de suas
linhas.

```yaml
views:
  - name: crm
    entities:
      - { name: Companies, childs: true }
      - { name: Customers }
    roles:
      - name: admin
        entities:
          - { name: "*", read: true, write: true }
      - name: company
        entities:
          - { name: Customers, readExp: 'companyId == context.companyId' }
```

```ts
await gateway.execute('Customers', {}, { view: 'crm.company', context: { companyId: 12 } })
await gateway.execute('Customers', {}, { view: 'crm' })   // ViewError: the view crm requires a role (admin, company)
```

## Toda a API {#the-whole-api}

`options.view` é o nome de uma visão (`support`) ou de uma visão e um papel (`crm.company`):

| Onde | Visão |
| --- | --- |
| Uma consulta (`execute`, `stream`, `plan`…), por REST, um cliente ou o dgw | `options.view` (`--view` no dgw), entre as que a credencial pode usar; sem ela, a primeira que tem |
| Uma transação | a de suas `options`; o que é executado dentro **a herda** (como o stage e o contexto) |
| Um script | a do script, herdada por suas consultas |
| Um listener | **`default.owner`**, com o stage, o contexto e a transação da sentença que o dispara: o que ele escreve é do esquema, não do papel (um listener de auditoria escreve `AuditLogs` mesmo que o papel não possa) |
| Um repositório | a das suas opções ao criá-lo (`new CustomersRepository(gateway, { view: 'crm.company' })`) |

`metadata`, `model`, `parameters`, `constraints` e `plan` recebem `options.view`; `dgw build --view` gera o modelo e
os repositórios de uma visão ou de um papel (`--view crm.company`, ou `--view crm --all-roles` para todos; veja
[Papéis](Roles.md#generated-code)). Todas as visões e papéis são calculados ao carregar o esquema, não na primeira vez
que são usados.

As visões que uma credencial pode usar, e a que usa por padrão, são dadas pelo gateway:

```sh
dgw schema views     # GET /views: the views the credential can use
dgw whoami           # GET /whoami: its view, its views, stage and roles
```

## O que uma visão não restringe {#what-a-view-does-not-restrict}

- **Quem escolhe a visão e o papel:** o [Data Gateway](../index.md), a partir da credencial ou dos claims: um cliente
  só pode pedir, em `options.view`, uma das que a sua credencial tem.
- **As ações de uma visão sem papéis:** `insert`, `update` e `delete` sobre suas entidades são permitidos. Para
  limitá-las, dê [papéis](Roles.md) à visão.
- **Os comandos de stage** (`push`, `pull`, `import`, `export`, `drop`) trabalham com o esquema inteiro:
  são de administração, não para quem usa uma visão.
- **As linhas:** uma visão vê todas, a menos que seu [filtro](Context.md) ou o `readExp` de seu papel as limite.

## Das visões de exclusão {#from-the-views-of-exclusion}

Até λORM 3, uma visão listava o que **mudava**: uma entidade não listada estava presente, e
`exclude: true` a tirava. A partir de 4.0.0:

| Antes | Agora |
| --- | --- |
| Uma entidade não listada: está presente | Uma entidade não listada: **não está**. Para todas: `{ name: "*" }` |
| `{ name: Invoices, exclude: true }` | Não é listada (ou `"*"` e listam-se as que estão). `exclude` em uma entidade é um `SchemaError` que explica isso |
| `properties` com apenas as mudanças (máscaras, `exclude`, novas): as demais propriedades estavam presentes | `properties` é a lista das incluídas: adicione `{ name: "*" }` para manter as demais |
| `options.view: 'support'` | Igual, se a visão não tem papéis; com papéis, `'support.papel'` |
| `- name: default` sozinha, ou sem a visão `default` | Igual: o λORM a assume (ou a completa) com `"*"` e o papel `owner` |
| `options.view: 'default'` | Igual: é `default.owner` |
