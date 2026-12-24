# Segurança {#security}

Quem pode usar o gateway e o que cada um pode fazer é decidido na sua configuração, uma única vez, para todos os
transportes. Um **usuário** entra com uma chave, uma senha ou o token de um provedor de identidade, e tem **papéis**: em
cada esquema um **papel de uma view do λORM** (`crm.company`), que decide o que ele lê e escreve, e no gateway os papéis
da administração. O gateway acrescenta a cada papel do λORM o que o λORM não conhece (seus stages, suas ações, seus
limites), os verifica antes que qualquer coisa chegue a um banco de dados, **audita** cada escrita com o nome do usuário
e impõe **limites** ao que uma requisição pode consumir. Esta página explica cada parte.

!!! warning "data-gateway 6.0.0: usuários e os papéis das views do λORM"
    Desde a 6.0.0 o que um usuário lê e escreve é dito pelo **seu papel do λORM** em cada esquema
    (`<schema>.<view>.<role>`, um [papel de uma view](../schema/Roles.md) do seu `lambdaORM.yaml`); o gateway acrescenta
    só `stages`, `actions`, `maxRows` e `approval` (`orm.schemas[].authorization.roles`). As chaves e as senhas são dos
    **usuários** (`authorization.users`). Uma configuração da 5.0 (papéis com `permissions`, `views` ou `schemas`, chaves
    nos métodos, os nomes antigos das ações) impede o gateway de iniciar, e o erro diz para onde vai cada coisa. Para
    migrá-la: [abaixo](#from-5-0).

## Autenticação {#authentication}

O bloco `authentication` tem três níveis: global, por transporte (`transports.<t>.authentication`) e por esquema
(`orm.schemas[].authentication`). O mais específico substitui os demais (esquema → transporte → global). Ele é aplicado
pelo edge worker antes que qualquer coisa chegue ao esquema. Diz **como** um usuário entra; **quem** pode entrar são os
[usuários](#users) e os tokens de um [provedor de identidade](#jwt).

| `adapter` | Recebe | O cliente envia |
| --- | --- | --- |
| `none` (padrão) | nada: um chamador anônimo com todas as permissões dos dados, no papel `orm.schemas[].view` (por padrão `default`, tudo) | nada |
| `local`, `type: apikey` | uma chave de um usuário (`header`, padrão `X-Api-Key`) | `<header>: <key>` |
| `local`, `type: bearer` | uma chave de um usuário | `Authorization: Bearer <key>` (e no subprotocolo do WebSocket) |
| `local`, `type: basic` | o nome e a `password` de um usuário | `Authorization: Basic <base64(user:password)>` |
| `jwt` (4.1.0) | o token de um provedor de identidade: o usuário e seus papéis vêm nas suas claims ([abaixo](#jwt)) | `Authorization: Bearer <JWT>` |
| `methods` (4.1.0) | vários dos anteriores, em ordem: tokens para as pessoas, chaves para os serviços ([abaixo](#jwt)) | o que cada um recebe |

```yaml
authorization:
  users:
    reports: { roles: [ northwind.shop.reader ], keys: [ { name: reports, value: $REPORTS_KEY } ] }
    backend: { roles: [ northwind.shop.backend ], keys: [ { name: backend, value: $BACKEND_KEY } ] }
authentication:
  adapter: local
  type: apikey
  header: X-Api-Key
```

- Uma chave ou uma senha de um usuário sem seu valor (ou cuja `$VAR` não está definida) impede a inicialização, assim
  como uma chave de dois usuários. O acesso aberto é apenas `adapter: none`, escrito de propósito.
- Uma chave ou uma senha que não é de um usuário é `401`. Um usuário removido leva consigo suas chaves e suas sessões.
- Os segredos são comparados em tempo constante. O segredo nunca viaja até os workers dos esquemas: apenas o usuário e
  seus papéis.
- Um método `local` tem só `adapter`, `type` e `header`: com `keys`, `tokens`, `users`, `value`, `password`, `roles` ou
  `context` (como na 5.0) o gateway não inicia; são dos [usuários](#users).
- Sem credencial (ou com uma incorreta) a resposta é `401` (`{ "error": "Unauthorized", "message": … }`); os
  upgrades de WebSocket são recusados.
- `/ping`, `/health`, `/metrics`, `/version` (também sob cada esquema), `/schemas`, `/transports` e a documentação
  (`/openapi.json`, `/doc`, `/api-docs`) não precisam de credencial.
- Em `management` (a IDE) a credencial vai apenas no login, e toda requisição leva o token de uma
  [sessão](Transports.md#sessions): as sessões são listadas, terminam por inatividade e podem ser revogadas na hora.
- Nenhum transporte responde CORS: um navegador de outra origem não pode chamar o gateway; um backend próprio pode.

## Usuários {#users}

**Desde o data-gateway 6.0.0.** Os usuários do gateway estão em `authorization.users`, por nome:

```yaml
authorization:
  roles:                                   # os papéis da administração: o que não é de um esquema
    admin: { actions: [ roles, observability, persist, schema.admin, session.admin ] }
  users:
    ana:
      roles: [ ilusor.crm.company, northwind.default, admin ]
      context: { companyId: 12 }           # o contexto do λORM das suas requisições (opcional)
      password: ${ANA_PASSWORD_HASH}       # para entrar com seu nome e senha (opcional)
      keys:                                # suas chaves de API (opcional, uma ou várias)
        - { name: ana-ci, value: ${ANA_KEY} }
    flavio:
      roles: [ admin, ilusor.* ]           # todas as views e papéis de ilusor
      password: ${FLAVIO_PASSWORD}
```

| Chave | O quê |
| --- | --- |
| `roles` | seus papéis: de cada esquema, um ou vários, como `<schema>.<view>.<role>`; e da administração (sem ponto) |
| `context` | o [contexto](#context) do λORM das suas requisições; cada variável um texto, um número ou um booleano |
| `password` | para entrar com seu nome e senha (`basic`, e o login de `management`) |
| `keys` | suas chaves de API, `{ name, value }`: o nome é o que as listas mostram, nunca o valor |

Os nomes dos seus papéis:

| O quê | Como | Exemplos |
| --- | --- | --- |
| Um papel de um esquema | `<schema>.<view>.<role>`, ou `<schema>.<view>` para uma view sem papéis | `ilusor.crm.company`, `iot/v1.iot.customer`, `northwind.shop` |
| Tudo num esquema | `<schema>.default`: `default.owner` do λORM, o domínio inteiro, todos os stages e ações | `northwind.default` |
| Todos os papéis de uma view | `<schema>.<view>.*` | `ilusor.catalog.*` |
| Todas as views e papéis de um esquema | `<schema>.*` (`default.owner` também) | `ilusor.*` |
| Um papel do esquema na raiz | `/.<view>.<role>` | `/.crm.company` |
| Um papel da administração | sem ponto | `admin` |

- **O esquema é o prefixo conhecido mais longo:** com os esquemas `v1` e `v1.2`, `v1.2.default` é de `v1.2`. O resto é
  o `view.role` do λORM, que não permite pontos no nome de uma view ou de um papel.
- **Sem um papel num esquema, o usuário não entra nele** (`403`). Um papel que o λORM não tem nesse esquema é `403`
  ali, nunca o domínio inteiro. Um papel de um esquema que o gateway não tem não dá nada (é avisado quando a
  configuração é lida).
- **Um curinga** é convertido pelo esquema nos seus papéis do λORM (os do seu `lambdaORM.yaml`), cada um com o que o
  gateway [lhe acrescenta](#roles); um papel nomeado à parte mantém o seu.
- **Com vários papéis num esquema** o usuário trabalha com um de cada vez ([abaixo](#choice)).
- Os usuários também são criados, alterados e removidos a partir da [administração](Admin.md#roles) (a ação `roles`);
  as senhas e as chaves são guardadas como hashes, e uma chave nova é mostrada uma vez.
- `views` num usuário impede o gateway de iniciar: a view faz parte do papel (`roles: [<schema>.<view>.<role>]`).

## Tokens de um provedor de identidade (JWT / OIDC) {#jwt}

Desde o data-gateway 4.1.0 (testado contra o Keycloak desde a 4.3.0: seus papéis, o contexto por uma claim e a rotação
da sua chave, nos cinco transportes). Os usuários trazem o token que seu provedor de identidade lhes dá (Keycloak,
Auth0, Entra ID, Cognito, Google…) e o gateway o verifica sem chamar o provedor a cada requisição:

```yaml
authentication:
  methods:
    - adapter: jwt
      issuer: https://auth.example.com/realms/shop          # iss; suas chaves são descobertas a partir dele (OIDC)
      audience: data-gateway                                # aud
      # jwksUri: https://…/certs                            # se a descoberta não está disponível
      # algorithms: [ RS256, ES256 ]                        # padrão RS256, ES256, PS256
      # clockTolerance: 30s
      principal:
        name: preferred_username                            # a claim do nome (padrão sub)
        roles:
          claim: realm_access.roles                         # uma lista, ou um texto separado por espaços (como scope)
      context:                                              # claim → variável do contexto do λORM
        tenant: tenant_id
        region: address.region
    - adapter: local                                        # os serviços mantêm suas chaves (as de authorization.users)
      type: apikey
```

- **A assinatura** é verificada com as chaves públicas do emissor (seu JWKS, em cache; um token assinado com uma chave
  nova faz relê-las), depois o emissor, a audiência e os tempos. `secret: $JWT_SECRET` (HS256) em vez das chaves é para
  desenvolvimento e testes.
- **Quem é:** seu nome (`principal.name`), seus papéis (`principal.roles.claim`, por padrão `roles`: os mesmos nomes
  que os de um usuário, `[shop.shop.support, admin]`; um que o gateway não tem é ignorado) e seu **contexto**: o que
  leem os [filtros de linhas dos papéis](#views), os valores padrão e as condições do esquema (`context.tenant`). Uma
  claim pode ser um caminho (`address.region`) ou um nome com pontos ou uma URL, como o Auth0 os nomeia
  (`https://example.com/roles`).
- **O token é a única fonte:** os usuários de `authorization.users` não são consultados, nem um com o mesmo nome. Um
  token sem um papel para o esquema da requisição é `403` ali.
- `principal.permissions` e `principal.views` (5.0) impedem o gateway de iniciar: a claim dos papéis é
  `principal.roles.claim`, e a view faz parte de cada papel.
- **`methods`:** o primeiro que reconhece a credencial decide. Um JWT que falha é recusado como token, uma chave
  incorreta como chave; nenhum é tentado pelo outro.
- **Um token recusado diz por quê:** `401` com `the token is not valid: expired` (ou `issuer`, `audience`, `signature`,
  `algorithm`, `unknown key`, `not yet valid`) e `WWW-Authenticate: Bearer error="invalid_token"`. Um emissor que não
  pode ser alcançado é `503`, não `401`. O token nunca é escrito nos logs, na auditoria ou nos traces.
- **Nada sobrevive ao token:** uma sessão de `management` termina no seu `exp`; uma conexão WebSocket ou MCP WebSocket
  é fechada com o código `4401`.
- O [cliente Node](../clients/index.md) recebe o token como uma função, para renová-lo; a [IDE](../ide/Connections.md) o recebe
  como um Bearer token.

## Os papéis de um esquema {#roles}

O que três papéis veem do mesmo domínio, em uma imagem: [Papéis](../schema/Roles.md).

**Desde o data-gateway 6.0.0.** Um papel de um esquema é um papel de uma [view](../schema/Views.md) do λORM, definido
no seu `lambdaORM.yaml` (`infrastructure.views[].roles`, [Roles](../schema/Roles.md)): **o λORM decide** quais
entidades, propriedades e linhas ele lê e escreve ([abaixo](#views)). O que o λORM não conhece, o gateway lhe acrescenta
em `orm.schemas[].authorization.roles`, pelo seu nome no λORM:

```yaml
orm:
  schemas:
    - path: ilusor
      authorization:
        roles:
          crm.company:                     # um papel do λORM: view.role
            stages: [ default ]            # o primeiro, o de quem não escolhe; '*' todos os do esquema
            actions: [ approve ]
            maxRows: 5000
          crm:                             # uma view: cada um dos seus papéis sem uma entrada própria
            stages: [ default, reporting ]
          iot.customer:
            stages: [ default ]
            approval: writes
```

| Chave | O quê | Sem ela |
| --- | --- | --- |
| `stages` | os stages que pode usar; o primeiro, o de quem não escolhe; `'*'` todos os do esquema | o stage do esquema (`orm.schemas[].stage`, ou o primeiro) |
| `actions` | as [ações](#permissions) do esquema que pode fazer (`script`, `stage.import`, `domain.write`…) | nenhuma |
| `maxRows` | o máximo de linhas que uma leitura pode trazer (`options.maxRows`: menos, nunca mais); desde a 8.2.0 em toda leitura, uma a mais é `422 TooManyRowsError` | sem limite |
| `approval: writes` | suas escritas [aguardam uma pessoa](#approvals) | não aguardam |

- **`maxRows` vale para toda leitura** (8.2.0; antes, só entre fontes): o banco de dados traz no máximo `maxRows + 1`
  linhas e uma a mais é `422 TooManyRowsError` (`details: { entity, maxRows }`), nunca um corte em silêncio. Uma
  leitura de um papel assim que antes da 8.2.0 respondia todas as linhas agora responde `422`: peça uma página
  (`.page(1, n)`).
- **Por `view.role` ou por view:** a entrada de uma view vale para cada um dos seus papéis sem uma própria. Não se
  misturam: a mais específica substitui a outra.
- **`default` (`default.owner`) tem tudo:** todos os stages, todas as ações do esquema, sem limites. Não é configurado
  (`authorization.roles.default` é um erro), de modo que um esquema descoberto no workspace já tem quem pode fazer tudo.
  Quem cria um esquema a partir da administração (`schema.admin`) recebe `<schema>.default`.
- Uma entrada que não é um papel do λORM do esquema é avisada quando ele carrega (o `lambdaORM.yaml` pode mudar
  depois); não dá nada.
- `read` e `write` não são ações: vêm do papel do λORM. Um papel de um esquema não dá nada em outro esquema; um papel da
  administração não dá dados de nenhum esquema.
- `orm.schemas[].authorization.permissions`, e `permissions`, `views`, `schemas`, `scope` ou `locked` num papel (5.0),
  impedem o gateway de iniciar, dizendo para onde vai cada coisa.

| | Papel de um esquema | Papel da administração (`authorization.roles`) |
| --- | --- | --- |
| Dado como | `ilusor.crm.company` | `admin` |
| O que faz com os dados | o papel do λORM (`lambdaORM.yaml`) | nada |
| `stages`, `maxRows`, `approval` | `orm.schemas[].authorization.roles` | — |
| `actions` | as do esquema | as do gateway: `roles`, `observability`, `persist`, `schema.admin`, `session.admin` |

## O que o λORM decide {#views}

Em cada requisição o gateway passa ao λORM o papel com que ela trabalha (`options.view`: `crm.company`), e o λORM o
verifica ao construir cada sentença: o que existe para o papel (seu domínio), a ação sobre cada entidade (também as
incluídas), cada propriedade, os filtros de linhas (`readExp`, `writeExp`, que `plan` mostra na sentença) e as escritas
fora do `writeExp`. Antes de executar uma consulta o gateway verifica, com o que o papel lê e escreve por entidade, a
ação de cada sentença e `include`: assim um `403` vem antes de enfileirar, pedir uma aprovação ou abrir uma transação,
com tudo o que falta (`"ana" may not write Customers (crm.company, stage default)`).

| Erro do λORM | Status | O que o cliente vê |
| --- | --- | --- |
| `AuthorizationError` | `403` | `details`: `view`, `role`, `entity`, `action`, `property`, e a mensagem (`the role company of the view crm can't write Customers`); nunca o filtro |
| `ViewError` | `403` | a entidade que não existe para o papel |
| `ContextError` | `400` | a variável do contexto que falta |

- **Tudo o que descreve o esquema mostra o domínio do papel:** `/schema`, `/domain`, `/entities`, `/typings`, a busca,
  o que o MCP diz a um agente, a IDE. O que o papel não tem não está ali.
- Um update por chave com um literal (`.filter(p => p.id == 2)`) de uma linha fora do `writeExp` é um `403`, como com
  um parâmetro (λORM 5).
- Um script não é classificado: precisa da ação `script`, e cada consulta que ele executa vai no papel da requisição.
- Os comandos de um stage (`push`, `drop`, `export`, `import`, `migrate`, `seed`) não são de um papel do λORM: trabalham
  com o esquema inteiro e precisam da sua ação (`ddl`, `destructive`, `stage.export`, `stage.import`) nesse stage.
  `export` não é uma leitura: copiaria as linhas que o papel não vê.

## O papel e o stage de uma requisição {#choice}

Em cada esquema um usuário trabalha com **um** dos seus papéis do λORM e um stage desse papel:

1. **O papel:** o que a requisição pede (`options.view`, um dos seus); senão o que sua sessão de `management`
   escolheu; senão o primeiro dos seus papéis **por nome** (`crm.auditor` antes de `crm.company`; `default.owner` como
   `default`). Um `options.view` que não é um dos seus papéis não muda nada.
2. **O stage:** o que a requisição pede (`options.stage`) se seu papel o tem, senão `403`
   (`"ana" may not use the stage "staging" (default)`); sem pedir, o que sua sessão escolheu se seu papel o tem, senão o
   primeiro do seu papel.
3. **O contexto:** o da sua identidade, e as chaves que o cliente escolheu, verificadas ([abaixo](#context)).
4. **As ações:** as do seu papel nesse stage, e as dos seus papéis da administração.

- **Uma sessão de `management`** (a IDE) escolhe por esquema: `PUT /sessions/current/schemas/{schema}` com
  `{ view, stage }` (a rota num só segmento: `iot%2Fv1`, `~` a raiz). Um papel que não é seu é `403`; `{}` esquece a
  escolha. Vale para tudo o que a sessão pede a esse esquema (consultas, domínio, typings, comandos) até que ela a mude
  ou termine ([Sessões](Transports.md#sessions)).
- **`GET /whoami`** diz o papel e o stage com que trabalha (`view`, `stage`), os que pode escolher (`views`,
  `stages`), o que seu papel lê e escreve por entidade (`access`) e seu `maxRows` ([REST](Rest.md#state-of-a-schema));
  **`GET /admin/me`** (do `management`, qualquer credencial sobre si mesma) o mesmo para todos os esquemas
  ([Administração](Admin.md#access)).

| ana (`ilusor.crm.company`, `northwind.default`) | Pede | Papel | O quê |
| --- | --- | --- | --- |
| em `ilusor` | nenhum stage | `crm.company` | o stage `default`; as entidades de `crm.company` com seu `readExp` (`companyId == 12`); a ação `approve` |
| em `northwind` | nenhum stage | `default` | tudo |
| em `iot` | qualquer coisa | — | `403`: nenhum papel em `iot` |
| em `ilusor` | o stage `staging` | `crm.company` | `403`: seu papel não o tem |

## O contexto {#context}

O contexto do λORM de uma requisição (o que leem os `readExp` e `writeExp` dos papéis, os filtros das views, os valores
padrão e `writeValue`) é o de **quem chama**: o `context` do seu [usuário](#users), ou as claims do seu
[token](#jwt). Um `default: context.username` do esquema (um abstrato `Audited` com `createdBy`, por exemplo) é
preenchido com ele, e um cliente não pode substituí-lo: seu `options.context` é descartado, salvo as chaves que o
esquema o deixa escolher.

**As chaves que o cliente escolhe** (desde a 9.8.0): algumas chaves são de cada requisição, não da identidade. Em `iot`
do Ilusor um usuário trabalha em **uma** localização de cada vez, que ele escolhe. O gateway a toma de
`options.context` **só se o esquema a declara** e **só se ela é verificada**:

```yaml
orm:
  schemas:
    - path: ilusor
      authorization:
        context:
          locationId:
            query: >-
              Locations.filter(p => p.id == value
                && (p.customerId == context.customerId || p.installatorId == context.installatorId)).map(p => p.id)
            ttl: 60          # segundos que sua resposta é guardada (por padrão 60; 0, não é guardada)
```

- O cliente a envia em `options.context.locationId`, igual em todos os transportes e nos [clientes](../clients/index.md).
- Todo o resto de `options.context` é descartado, e uma chave declarada que a identidade já traz mantém a da identidade.
- `query` é uma expressão do λORM com `value` (o que o cliente enviou) e `context` (o da identidade), executada como
  `default.owner` no stage da requisição: com alguma linha o valor é do usuário; sem linhas, `403`
  (`"ana" may not use the context locationId = 7`). Um valor que não é um texto ou um número é `400`.
- Sua resposta é guardada `ttl` segundos, por esquema, stage, usuário, chave, valor e contexto da identidade.
- Sem o valor a chave falta no contexto: se o papel a lê, o λORM responde `ContextError` (`400`).

## Desde a 5.0 {#from-5-0}

| 5.0 | 6.0.0 |
| --- | --- |
| `keys`, `tokens` ou `users` num método `local`, cada um com seus `roles` e `context` | um usuário de `authorization.users` com seus `roles`, `context`, `password` e `keys`; o método mantém `adapter`, `type` e `header` |
| um papel de `authorization.roles` com `permissions` e `views` | um papel de uma view no `lambdaORM.yaml` (`infrastructure.views[].roles`), e o usuário com `roles: [<schema>.<view>.<role>]` |
| `schemas`, `stages`, `maxRows`, `approval` de um papel | `orm.schemas[].authorization.roles.<view.role>` (ou `.<view>`): `stages`, `actions`, `maxRows`, `approval` |
| as permissões da administração num papel | as ações de um papel de `authorization.roles` (`roles`, `observability`, `persist`, `schema.admin`, `session.admin`), ou de um papel de um esquema |
| `principal.permissions.claim` de um método `jwt` | `principal.roles.claim`: a claim nomeia `<schema>.<view>.<role>` e os papéis da administração |
| `schemaRead` | `config.read`, `domain.read`, `infrastructure.read`, `application.read`, `state.read` ou `sourceCode.read` |
| `schemaWrite` | `config.write`, `domain.write`, `infrastructure.write` ou `application.write` |
| `build` | `sourceCode.write` |
| `stageImport`, `stageExport`, `schemaAdmin`, `workbenchWrite`, `sessionAdmin` | `stage.import`, `stage.export`, `schema.admin`, `workbench.write`, `session.admin` |
| `locked`, `scope: any` num papel; `authorization.stages: open` | removidos: tudo pode ser alterado a partir da administração (`roles`); os stages são os de cada papel |
| views com `exclude: true` numa entidade | views que listam o que incluem ([Views](../schema/Views.md)); seus papéis dizem o que cada um lê e escreve |
| um cliente que lê uma propriedade esperando `null`, `""` ou `[]` | ele as pede com `includeNull` / `includeEmpty` ([REST](Rest.md#execute)) |

O gateway para diante de uma chave ou um nome antigo, dizendo o novo.

### Desde a 4.x {#from-4x}

Uma configuração da 4.x passa primeiro ao modelo da 5.0.0 (seu [registro de alterações](CHANGELOG.md#500): cada
conjunto de permissões de uma chave virou um papel, e a chave o nomeava), e depois como acima.

## Ações {#permissions}

`read` e `write` vêm do papel do λORM: uma requisição tem `read` (ou `write`) quando seu papel lê (ou escreve) alguma
entidade, e cada consulta é verificada entidade por entidade ([acima](#views)). O resto são **ações**, nomeadas como
`resource.action`: de um papel de um esquema (suas `actions`) ou de um papel da administração.

| Ação | De um papel de | Permite |
| --- | --- | --- |
| `script` | um esquema | scripts (`POST /script`, `orm_execute_script`, `query.script`): um script pode fazer qualquer coisa internamente, por isso é uma ação própria |
| `queue` | um esquema | `execute-queued` (e `write` sobre o que a consulta grava) |
| `transaction` | um esquema | as [transações interativas](../usage/Transaction.md) (`POST /transactions`, `transaction.begin`, `transaction_begin`) |
| `call` | um esquema | os procedimentos e funções dos bancos de dados que o esquema declara (`POST /call/{name}`, `procedure.call`, `orm_call`) |
| `metadata.read` | um esquema | (9.11.0) os [metadados](Rest.md#metadata) completos de uma consulta: as suas sources, o mapping, as expressões que leem e escrevem cada campo e os filtros da sua view (`POST /metadata`, `query.metadata`, `orm_metadata`) |
| `stage.export` | um esquema | exportar um stage (todas as linhas, não as de um papel do λORM) |
| `stage.import` | um esquema | importar um stage; os comandos `import` e `seed` |
| `ddl` | um esquema | alterar a estrutura dos bancos de dados de um stage (`push`, `drop`, `migrate`) |
| `destructive` | um esquema | (4.4.0) com `ddl`, um push ou uma migração que perde dados (`allowDestructive`) |
| `approve` | um esquema | (4.3.0) aprovar ou recusar as [escritas que aguardam](#approvals), nunca as próprias |
| `workbench.write` | um esquema | salvar consultas, scripts e diagramas nos workspaces, sem tocar no esquema |
| `config.read` / `config.write` | um esquema | o `lambdaORM.yaml` inteiro, sua validação, seu histórico e as ferramentas `admin_*` do MCP / substituí-lo, `pull`, `introspect`, `incorporate`, e o nome e a descrição do esquema |
| `domain.read` / `domain.write` | um esquema | sua seção `domain` (entidades, abstratos, enums) / alterá-la |
| `infrastructure.read` / `infrastructure.write` | um esquema | sua seção `infrastructure` (mappings, sources, stages, views e seus papéis, as variáveis das suas conexões, o outbox) / alterá-la |
| `application.read` / `application.write` | um esquema | sua seção `application` / alterá-la |
| `state.read` | um esquema | os arquivos de `data/` |
| `sourceCode.read` / `sourceCode.write` | um esquema | os arquivos de `src/` / gerar ali o código do domínio (`build`) e removê-lo |
| `roles` | a administração | os [usuários e os papéis](Admin.md#roles), e quem pode entrar (`/admin/access`, `/admin/scopes`) |
| `observability` | a administração | (5.0.0) a [observabilidade](Admin.md#observability) |
| `persist` | a administração | (5.0.0) [onde o estado é guardado](Admin.md#persist) |
| `schema.admin` | a administração | criar e remover workspaces |
| `session.admin` | a administração | listar todas as [sessões](Transports.md#sessions) de `management` e revogar as de outros usuários (sem ela, um usuário vê e fecha apenas as suas) |

- Um `.write` dá o seu `.read`. Com algum `.read` o esquema é visto no explorador da IDE; o `lambdaORM.yaml` inteiro só
  com `config.read` (sem ela, as seções que pode ler).
- `'*'` (entre aspas no YAML: `*` sozinho é um alias) são todas as ações do seu tipo de papel, e `<prefix>.*` as que
  começam assim (`config.*`, `stage.*`). Uma que não nomeia nenhuma é um erro.
- Os nomes de antes da 6.0.0 (`schemaRead`, `schemaWrite`, `build`, `stageImport`, `stageExport`, `schemaAdmin`,
  `workbenchWrite`, `sessionAdmin`) impedem o gateway de iniciar, dizendo o novo; uma ação do outro tipo de papel
  também, dizendo para onde vai.
- A autorização acontece no worker do esquema, antes de executar qualquer coisa, igual para REST, MCP e WebSocket.
- Sem a ação: `403` no REST, `status: 403` no WebSocket, `isError: true` no MCP, com a mensagem
  `the credential "reader" does not have the "script" permission`; sem o acesso a uma entidade,
  `"reader" may not write Products (shop.reader, stage default)`.
- `GET /whoami` responde o nome do usuário, seu papel aqui, suas ações (`permissions`) e o que pode escolher, nunca seu
  segredo.
- Nenhum usuário tem uma ação por si mesmo: são as dos seus papéis (`default`, todas as do esquema; o anônimo de
  `adapter: none`, as dos dados: `read`, `write`, `script`, `queue`, `stage.export`, `stage.import`, `transaction`,
  `call`, `metadata.read`).

## Escritas que aguardam uma pessoa {#approvals}

!!! warning "Ainda não disponível"
    O gateway ainda não tem aprovações: `approvals` responde `501`. O que segue descreve como devem funcionar.

Um agente pode propor mudanças sem fazê-las sozinho: sua escrita aguarda até uma pessoa
aprová-la.

```yaml
mcp:
  approval: writes           # every write by MCP waits (also per schema)
  approvalExpires: 1h        # one nobody decides expires
orm:
  schemas:
    - path: shop
      authorization:
        roles:
          shop.agent: { approval: writes }        # suas escritas aguardam, em todos os transportes
          shop.ops:   { actions: [ approve ] }
authorization:
  users:
    agent: { roles: [ shop.shop.agent ], keys: [ { name: agent, value: $AGENT_KEY } ] }
    ops:   { roles: [ shop.shop.ops ],   keys: [ { name: ops,   value: $OPS_KEY } ] }
authentication:
  adapter: local
  type: apikey
```

- A escrita responde na hora `{ "approval": "…", "status": "pending", "expiresAt" }` (REST: `202`); nada mudou ainda.
  Um script sempre aguarda (pode escrever); uma escrita enfileirada não pode aguardar (`403`).
- Quem pediu vê o estado com a ferramenta MCP `approval_status`, `GET /{schema}/approvals/{id}` ou
  `approvals.status`: `pending`, `done` (com o resultado), `failed`, `rejected` (com o motivo) ou `expired`.
- Quem tem `approve` as lista com as sentenças que cada uma rodaria e as aprova ou recusa, na
  [administração](Admin.md#since-4-3-0) ou na [IDE](../ide/Connections.md#approvals); **nunca a própria**. Aprovada,
  roda uma vez como quem pediu (seu papel, seu contexto) e fica auditada com `approvedBy`.
- Vivem no [estado do gateway](Admin.md#persist) (o SQLite do volume, ou um banco de dados), compartilhado pelas suas
  réplicas.

## Auditoria {#audit}

Toda operação que altera dados, ou pode alterar, deixa um registro de auditoria: uma linha JSON com `"type": "audit"` na saída
padrão, para que o coletor de logs (Loki, ELK, CloudWatch, …) possa separá-la, e, com um
[endpoint OTLP](Operations.md#opentelemetry), um log record `audit` ligado ao trace da sua requisição.

| Operação | Auditada |
| --- | --- |
| `execute` | quando alguma sentença não é `select`: em todo transporte, uma [consulta nomeada](Rest.md#named-queries) (com o seu `name`) e numa transação interativa (com a sua `transaction`) |
| `executeScript` | sempre (numa transação também) |
| `stageImport` | sempre (`POST /{schema}/stages/{stage}/import`, `stage_import`), com o seu `stage` e as suas `entities` |

Os comandos `push`, `drop` e `import` da [administração](Admin.md#the-commands) ficam nos seus jobs; as sessões de
`management` (login, logout) e a fila (`executeQueued`) ainda não são auditadas.

```json
{ "type": "audit", "time": "2026-11-17T14:03:22.114Z", "schema": "iot/v1", "transport": "mcpHttp",
  "credential": "agent", "operation": "execute", "actions": ["insert"], "entities": ["Devices"],
  "query": "Devices.insert()", "rows": 1, "durationMs": 42, "result": "ok",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736", "spanId": "53995c3f42cd8ad8" }
```

- É gravada após a execução, inclusive quando ela falha (`"result": "error"` com a mensagem).
- `traceId` e `spanId` são os da sua requisição: a auditoria, o log e o trace de uma escrita são encontrados juntos.
- Uma [consulta nomeada](Rest.md#named-queries) é auditada com seu `name` (4.1.0): desde a 8.0.0, o que diz sua assinatura, `[namespace.]name`.
- Contém o nome do usuário (`credential`), nunca seu segredo. Os parâmetros (`data`) são adicionados apenas com
  `audit.includeData: true`, porque podem conter dados pessoais. `audit.enabled: false` a desativa.

## Limites {#limits}

| Limite | Chave | Quando é atingido |
| --- | --- | --- |
| Requisições por janela e endereço do cliente (`http`, `mcpHttp`) | `rateLimit.windowMs`, `rateLimit.max` (ainda não disponível; 600 por 30 s; `0` = desativado); atrás de um balanceador, `transports.<t>.trustedProxies` | `429` |
| Operações simultâneas por esquema | `server.maxConcurrent` (ainda não disponível) | `429` com `Retry-After` (MCP: `isError`; WebSocket: `status: 429`) |
| Tempo de uma operação | `server.timeout` | `504 TimeoutError`, a operação é abandonada |
| Tamanho de um corpo | `server.requestBodySize` | `413` |
| Tamanho de uma resposta | `server.maxResponseBytes` | `413`: use `.page(1, n)` ou agregue na consulta (desde a 8.2.0 verificado enquanto é serializada) |
| Linhas de uma leitura (8.2.0) | o `maxRows` do [papel](#roles), `options.maxRows` | `422 TooManyRowsError` (`details: { entity, maxRows }`) |
| Scripts | `scripts.maxLength`, `timeoutMs`, `maxIterations` | `413 ScriptTooLongError` (tamanho) ou um erro do script |
| Linhas de um resultado para o MCP | `mcp.maxRows` | cortado, com uma dica ([MCP](Mcp.md#results-and-errors)); desde a 8.2.0 `orm_execute` não lê o resto |
| Linhas e tempo de uma [consulta nomeada](Rest.md#named-queries) (4.1.0) | `orm.schemas[].queries.<name>.maxRows` / `timeout` | `422 TooManyRowsError` (`details: { query, maxRows }`) / `504` |

## Erros {#errors}

Uma requisição que falha responde com um status que um cliente pode mapear e um corpo JSON:

```json
{
  "error": "ExecutionError",
  "code": "23505",
  "message": "ERROR: duplicate key value violates unique constraint \"device_types_pkey\" …"
}
```

| Campo | Significado |
| --- | --- |
| `error` | o nome do erro: `ExecutionError`, `ValidationError`, `ForbiddenError`, `AuthorizationError`, `ScriptDisabledError`, … |
| `code` | o código de erro do banco de dados, quando existe (SQLSTATE do Postgres como `23505`, `ER_DUP_ENTRY` do MySQL) |
| `message` | a mensagem |
| `suggestions` | para um nome da consulta que não existe, os mais próximos: `[{ "name": "nme", "didYouMean": ["name"] }]` |
| `details` | o necessário para continuar: o que o papel do λORM não pode fazer (`AuthorizationError`); o limite de linhas que foi passado (`TooManyRowsError`: `entity` ou `query`, `maxRows`); na administração, os problemas de um esquema inválido, o que há agora após um conflito. Desde a 8.2.0 também quando a requisição rodou em um worker do esquema |

| Status | Causa |
| --- | --- |
| `400` | uma consulta ou um modelo inválido (`ValidationError`, `SchemaError`, `SintaxisError`, `LanguageError`), uma violação de not null ou de check, dados inválidos (Postgres `22xxx`); um valor do contexto de que um filtro precisa e que a identidade não traz (`ContextError`, `details.variable`) |
| `401` | nenhuma credencial, ou uma incorreta (um token diz por quê: `expired`, `audience`…); em `management`, nenhuma sessão ou uma expirada ou revogada |
| `403` | o usuário não tem papel no esquema, ou seu papel não tem a ação ou o stage; scripts desabilitados; o que seu papel do λORM não pode fazer (`AuthorizationError`, `details.view`, `role`, `entity`, `action`, `property`) ou não tem (`ViewError`, `details.view`, `details.entity`); uma chave do contexto que o cliente escolheu e que não é sua |
| `404` | um nome que o esquema não tem (uma entidade, enum, source, mapping, stage), um esquema não exposto nesse transporte, uma rota desconhecida |
| `409` | uma violação de chave única ou estrangeira (Postgres `23505`, `23503`; MySQL `ER_DUP_ENTRY`, `ER_NO_REFERENCED_ROW_2`, `ER_ROW_IS_REFERENCED_2`); na administração, um workspace ocupado, um comando em execução ou sem sua pré-visualização, um `push` que pode perder dados sem `allowDestructive` (`DestructiveChangeError`, `details.changes`) |
| `412`, `428` | administração: alguém o alterou desde que foi lido; uma escrita sem a versão que altera |
| `413` | um corpo, uma resposta ou um script grande demais |
| `422` | administração: o esquema não seria válido (`details.issues`, cada um em sua linha), uma função ou um script de um [projeto](Admin.md#projects) não passou nos seus testes (`FunctionTestsError`, `details.tests`) ou o esquema não inicia com uma mudança (`SchemaStartError`); uma consulta entre sources com mais linhas do que pode trazer para a memória (`CrossSourceError`); uma leitura acima do `maxRows` do seu papel ou de uma consulta nomeada (`TooManyRowsError`); uma [leitura em streaming](Rest.md#streaming) de uma escrita ou de uma consulta que o λORM resolve em memória (`StreamNotSupportedError`) |
| `429` | limite de taxa, ou operações simultâneas demais no esquema |
| `503` | o esquema não está `ready` (`SchemaUnavailableError`: iniciando, em erro, reiniciando); uma source que o gateway não alcança, ou cuja variável de conexão não está definida (`ConnectionError`); o emissor dos tokens não pode ser alcançado |
| `504` | a operação demorou mais que `server.timeout` (`TimeoutError`) |
| *n* | um script executou `throw { status: n, message }` (400–599) |
| `500` | qualquer outra coisa |
