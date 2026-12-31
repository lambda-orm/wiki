# Administração {#administration}

Com sua porta `management`, a gateway e sua [UI](../ide/index.md) deixam de ser somente leitura: os esquemas são **criados, editados e
removidos** a partir delas, como YAML ou elemento por elemento, o que é salvo (consultas, scripts, diagramas) é
compartilhado nos workspaces, e os **comandos da [CLI](../clients/cli/index.md)** rodam pela UI. Tudo fica no volume da
gateway, um workspace por esquema; a gateway percebe o que muda e serve sem reiniciar.

Ative-a onde as pessoas modelam os esquemas (desenvolvimento, um ambiente de modelagem compartilhado). Em produção,
quando os esquemas já vêm prontos no volume, deixe o `management` de fora: os transportes de dados funcionam igual, e
nada pode alterar os esquemas nem a estrutura dos bancos pela gateway.

## Ativação {#turning-it-on}

```yaml
transports:
  management:
    port: 9090               # without a port, no administration (and no IDE)
admin:
  maxFileBytes: 2MB          # the largest file that can be written
orm:
  schemas:
    - path: shop
      authorization:
        roles:                 # o que o gateway acrescenta aos papéis do λORM de shop
          shop.analyst: { actions: [ workbench.write ] }
          shop.modeler: { stages: [ '*' ], actions: [ config.*, domain.*, infrastructure.*, application.*, ddl, sourceCode.write, workbench.write ] }
authorization:
  roles:                       # os papéis da administração: o que não é de um esquema
    admin: { actions: [ roles, observability, persist, schema.admin, session.admin, settings ] }
  users:
    modeler: { roles: [ shop.shop.modeler ], keys: [ { name: modeler, value: $MODELER_KEY } ] }
    analyst: { roles: [ shop.shop.analyst ], keys: [ { name: analyst, value: $ANALYST_KEY } ] }
    ops:     { roles: [ admin, shop.default ], keys: [ { name: ops, value: $OPS_KEY } ] }
authentication:
  adapter: local
  type: apikey
```

A administração responde em `/admin` do [transporte `management`](Transports.md#management), com sua autenticação; o
`http` não a tem. Suas ações **nunca são dadas por padrão**: um usuário as tem só quando um dos seus
[papéis](Security.md#roles) as dá (`<schema>.default` tem todas as do seu esquema). Cada seção do esquema
tem as suas:

| Ação | Permite |
| --- | --- |
| `config.read` / `config.write` | o `lambdaORM.yaml` inteiro do workspace, sua validação e seu histórico / substituí-lo, `pull`, `introspect`, `incorporate`, o nome e a descrição do esquema |
| `domain.read` / `domain.write` | suas entidades, abstratos e enums / alterá-los |
| `infrastructure.read` / `infrastructure.write` | seus mappings, sources, stages, views e seus papéis, as variáveis das suas conexões, o outbox / alterá-los |
| `application.read` / `application.write` | sua seção `application` / alterá-la: seus [projetos](#projects), seus elementos, os testes das suas funções |
| `state.read` | os arquivos de `data/` |
| `sourceCode.read` / `sourceCode.write` | os arquivos de `src/` / gerar ali o código do domínio e removê-lo |
| `workbench.write` | salvar consultas, scripts, diagramas, painéis e testes de desempenho nos workspaces, sem tocar no esquema |
| `ddl` | alterar a estrutura dos bancos de um stage (`push`, `drop`, `migrate`) |
| `schema.admin` | criar e remover workspaces (um papel da administração) |
| `session.admin` | ver todas as [sessões](Transports.md#sessions) de `management` (quem está conectado) e revogá-las (um papel da administração) |
| `roles` | os [usuários e papéis](#roles), e quem pode entrar (`/admin/access`, `/admin/scopes`) (um papel da administração) |
| `observability` | a [observabilidade](#observability) do gateway (um papel da administração) |
| `persist` | [onde o estado é guardado](#persist) (um papel da administração) |
| `settings` | (9.47.0) os [settings](#settings) do gateway, os seus [storages](#storages) e onde as suas [variáveis](Configuration.md#secrets) têm o seu valor; com `roles` também, a sua configuração inteira (um papel da administração) |

Um `.write` dá o seu `.read`; com algum `.read` o esquema é visto, e o `lambdaORM.yaml` inteiro só com `config.read`
(sem ela, as seções que pode ler). Os nomes da 5.0 (`schemaRead`, `schemaWrite`, `schemaAdmin`, `workbenchWrite`,
`build`, `sessionAdmin`) impedem o gateway de iniciar, dizendo o novo ([Desde a 5.0](Security.md#from-5-0)).

Com `authentication: none` ninguém administra, salvo com `admin.allowAnonymous: true` (só desenvolvimento local).

## Workspaces no volume {#workspaces-in-the-volume}

Cada pasta sob `orm.workspacePath` com um `lambdaORM.yaml` é um esquema, e sua rota é seu caminho (`iot/v1`):

```text
/workspaces/iot/v1/
  lambdaORM.yaml     o esquema
  .env               as variáveis das suas conexões
  workbench/         o que é salvo: workbench.yaml, e projects/<nome>.yaml para cada projeto
  data/              exports
  src/domain/        o código do build (depois da 4.0.0: src/<language>/domain/)
  orm_state/         o estado do λORM e o registro de cada comando
```

!!! note "Nota"
    Ainda não disponível: vigiar os workspaces. Uma mudança feita pela administração recarrega o seu esquema na hora;
    um arquivo editado fora do gateway é lido quando o gateway inicia. O que segue descreve como deve funcionar.

Enquanto a gateway roda (`orm.watch`, ativo por padrão), ela os vigia:

- uma pasta com um `lambdaORM.yaml` que aparece é um **esquema novo**, servido em todos os transportes;
- um `lambdaORM.yaml` ou `.env` cujo conteúdo mudou **recarrega seu esquema blue-green**: a versão nova inicia ao lado
  da atual, que continua atendendo até a nova estar pronta. Se a nova não inicia (um YAML inválido), **continua a
  última que iniciou**, e o estado do esquema diz por quê (`pending`);
- uma pasta que sai leva seu esquema;
- os outros arquivos (`workbench/`, `data/`) só são notificados ([`workspace.changed`](WebSocket.md#notifications)).

Os eventos do sistema de arquivos são o caminho rápido; uma varredura a cada `orm.watch.intervalMs` (5 s) vê o que
não chega em alguns volumes montados. O que mudou é decidido pelo conteúdo, não pelo evento. Um arquivo também pode ser
editado fora da gateway (um editor, `git pull`): acontece o mesmo.

## Concorrência {#concurrency}

Duas pessoas, ou uma pessoa e um agente, não se sobrescrevem:

- cada leitura devolve a **versão** do que leu e cada escrita diz qual altera; outra versão é um `412` com o que há
  agora, e a UI mostra as duas para escolher;
- um formulário altera **um elemento** (uma entidade, uma propriedade, uma source…): a alteração de outra pessoa em
  outro elemento não colide; no mesmo elemento, o formulário mostra o que ele tem agora;
- as escritas em um workspace vão uma de cada vez (um arquivo de trava, também entre réplicas no mesmo volume) e cada
  arquivo é gravado de forma atômica;
- os comandos rodam um de cada vez por esquema.

## O esquema {#the-schema}

- **Como YAML:** o `lambdaORM.yaml` inteiro em um editor, validado enquanto é digitado (cada erro na sua linha), com o
  autocompletar das chaves de cada lugar e dos valores conhecidos (tipos, dialetos, entidades, enums, mappings), salvo
  com Ctrl+S.
- **Como formulários:** cada seção (entidades, enums, sources, mappings, stages) e cada elemento em um formulário; as
  propriedades, relações, índices e valores em tabelas. **Renomear** renomeia também o que nomeia o elemento (relações,
  chaves, índices, mappings, stages, views e seus papéis); **Remover** mostra antes quem o usa.
- **Uma view com um arquivo próprio** ([`file`](../schema/Views.md#file)) é alterada como as outras: o gateway a grava
  onde ela está. Seu texto é lido e gravado com `GET` / `PUT …/view-file?file=`.
- O que a gateway grava mantém **os comentários, a ordem e o estilo** do arquivo: só é novo o que mudou.
- Um esquema inválido não é gravado: a validação verifica o YAML, a forma, um nome repetido em uma lista, os tipos (um
  que o λORM não conhece é um aviso) e o λORM completando o esquema, sem conectar e sem executar nada dele.

## As conexões {#the-connections}

As variáveis que um esquema nomeia (`connection: ${SHOP_CNX}`) são definidas no `.env` do seu workspace pela UI (ou
pela API), que mostra quais o esquema nomeia, quais o `.env` define e as sources que as usam. **Um valor nunca é
mostrado** depois de definido. Alterá-las recarrega o esquema. Uma variável também pode vir da configuração da gateway
(`orm.schemas[].env`) ou do seu ambiente, que prevalece sobre o `.env`.

## Um source a partir de um banco de dados {#schema-wizard}

O [assistente de um source novo](../ide/SourceWizard.md) da IDE trabalha com estas rotas. Cada uma responde o que faria, e
não grava nada, exceto `known-mock`, que cria o arquivo dos dados de exemplo: o esquema é gravado depois, como qualquer
outra alteração.

| Método | Rota | | Permissão |
| --- | --- | --- | --- |
| `GET` | `/admin/known-schemas` | os [produtos conhecidos](../schema/KnownSchemas.md), cada versão de um à parte (`name`, `version`, `category`, `description`, `license`…; `dialects`, com `Mock` quando tem dados de exemplo; `public: true`, de uma fonte pública) | uma sessão de `management` |
| `GET` | `/admin/known-schemas/{name}?version=` | um: seus bancos de dados, cada um com suas entidades e, de uma fonte pública, sua `connection`; e `mock`, quando tem dados de exemplo; sem `version`, a mais nova | uma sessão de `management` |
| `POST` | `/admin/schema-wizard/structure` | as tabelas de um source, com suas colunas: da sua conexão, ou de `known: { name, version?, dialect? }`, ou de `openapi: { url }` ou `{ text }` | `infrastructure.write` (um esquema novo, `schema.admin`) |
| `POST` | `/admin/schema-wizard/preview` | o `lambdaORM.yaml` com as tabelas e colunas escolhidas, seu diff e seus avisos | `config.write`, e `infrastructure.write` com uma conexão nova (um esquema novo, `schema.admin`) |
| `POST` | `/admin/schema-wizard/project` | as consultas de um produto conhecido, cada uma planejada sobre o que foi escolhido, com o motivo quando uma não pode ser | como `preview` |
| `POST` | `/admin/workspaces/{schema}/known-mock` | cria os dados de exemplo de `known: { name, version? }`: um SQLite em `data/mock` do workspace. Responde sua `connection`, e `created: false` quando já existia | `infrastructure.write` |

`structure` e `preview` recebem o `schema` para onde vão e o `source` (`{ name, dialect?, connection? }`, com as
`variables` que ele usa), ou `known` ou `openapi`; `preview` também `stage`, `entities`, `columns`, `names`, `tablePrefix`
(retirado dos nomes das entidades) e `entityPrefix` (colocado antes deles). `known.dialect: "Mock"` são os dados de
exemplo do produto: o source é gravado com o SQLite de `known-mock`, criado antes de gravar o esquema. Com
`onlySource: true` (9.42.0) `preview` adiciona o source de uma conexão nova sem entidades, e não se conecta a ela: para um
motor sem tabelas que possam ser lidas.

## Os comandos {#the-commands}

Os comandos da [CLI](../clients/cli/index.md) rodam no worker do esquema, com suas conexões, como **jobs** (um de cada vez por
esquema), pelas **Ações** de um [esquema, um stage](../ide/Administration.md#the-schema-tab) ou um
[source](../ide/Sources.md#actions) na IDE:

| Comando | Antes de executá-lo, a UI mostra | Permissão |
| --- | --- | --- |
| `version` | — (as versões da gateway e do esquema) | `read` |
| `fetch` | — (compara os bancos com o modelo) | `read` |
| `export` | — (baixado, ou salvo em `data/`, o que precisa de `workbench.write`) | `stage.export` |
| `push` | as sentenças por source, e as que podem perder dados (só rodam com `allowDestructive`) | `ddl` |
| `drop` | as sentenças; o stage é digitado de novo | `ddl` |
| `import` | as linhas de cada entidade | `stage.import` |
| `pull` | o diff do `lambdaORM.yaml` | `config.write` |
| `introspect` | o diff e as linhas dos dados | `config.write` |
| `incorporate` | o diff e as linhas; depois o esquema recarrega, `push` cria suas tabelas e as linhas são importadas | `config.write`, `ddl`, `stage.import` |
| `build` | — (gravado em `src/`, ou baixado como `.zip`) | `sourceCode.write` |
| `migrations` | — (o [histórico das migrations](../schema/SchemaSynchronization-Migrations.md) do stage) | `read` |
| `migrate` | o desfazer de cada migration posterior à `version`, e o que dele pode perder dados | `ddl` |
| `seed` | os arquivos do [seed](../schema/SchemaSynchronization-Seed.md) do stage | `stage.import` |
| `test` | — (os testes das funções e dos scripts dos [projetos](#projects); `{ functions? }`; com `queries: true`, também que cada consulta dos projetos possa ser planejada no stage, e responde `{ functions, queries }`) | `config.write` |

Um comando que altera os bancos ou o esquema executa **exatamente a prévia que foi mostrada**, uma vez, dentro de 10
minutos, e só enquanto o `lambdaORM.yaml` for o mesmo com que ela foi feita (caso contrário, `409
PreviewRequiredError`); outro comando do mesmo esquema enquanto um está rodando responde `409 BusyError`. Cada job deixa
seu registro em `orm_state/jobs/`; `push`, `drop`, `import`, `migrate` e `seed` são [auditados](Security.md#audit). Um
`push` ou um `migrate` cuja prévia lista alterações que podem perder dados (um tipo mais estreito, um comprimento menor)
só as executa com `"allowDestructive": true`; sem isso o job falha com `DestructiveChangeError`.
Um pode demorar até 30 minutos.

Pela API, um comando é uma prévia e depois um job:

```sh
S="X-Data-Gateway-Session: $TOKEN"
curl -X POST http://data-gateway:9090/admin/workspaces/~/commands/push/preview -H "$S" -H "Content-Type: application/json" -d '{"stage": "default"}'
# {"previewId":"…","stage":"default","sentences":[…],"expiresAt":"…"}
curl -X POST http://data-gateway:9090/admin/workspaces/~/commands/push -H "$S" -H "Content-Type: application/json" -d '{"stage": "default", "previewId": "…"}'
# 202 {"id":"…","command":"push","status":"running",…}
curl http://data-gateway:9090/admin/workspaces/~/jobs/<id> -H "$S"
```

## Os projetos da aplicação {#projects}

A [aplicação](../schema/SchemaDefinition-Application.md) de um esquema é feita de projetos, cada um em seu próprio
arquivo junto ao `lambdaORM.yaml` (`projects/northwind.yaml`). Uma mudança no arquivo de um projeto pela administração
recarrega seu esquema.

- **Seu arquivo:** `GET` / `PUT /admin/workspaces/{route}/projects/{name}`, pelo nome do projeto, e
  `…/project-file?file=projects/northwind.yaml`, pelo seu caminho como diz `application.projects[].file` (só um arquivo
  que o `lambdaORM.yaml` declara): seu texto e sua versão (`If-Match`; `412` com o texto atual, `428` sem ele),
  verificado como o λORM verifica um projeto (`422` com seus problemas). `GET …/projects` os lista. Com `config.read` /
  `config.write`.
- **Um projeto novo:** `POST …/projects` `{ name, file?, description? }` escreve seu arquivo (`projects/<name>.yaml`
  por padrão) e sua referência em `application.projects`; `409` se o projeto ou o arquivo já existem.
- **Um elemento:** `POST …/project-elements` `{ project, folders?, element }` adiciona uma pasta, uma consulta, um
  script, um listener, uma tarefa ou uma função a um projeto ou a uma pasta dele (`409` se seu nome está no projeto);
  `PUT` `{ project, folders?, element, expected? }` substitui um se ainda é o lido (`412` com o atual se não), com seu
  nome e seu tipo. Os comentários do arquivo são mantidos.
- **Renomeado**: `POST …/project-elements/rename` `{ project, folders?, name, to, expected? }`. Uma consulta,
  um script ou uma função muda também o nome da sua assinatura (seu namespace fica) e as chamadas dos seus próprios
  testes; o que outros elementos chamam pelo nome anterior não muda. `412` se mudou desde que foi lido, `409` se `to`
  já está no projeto. Responde `{ project, file, version, element, called?, tests? }`.
- **Removido**: `DELETE …/project-elements` `{ project, folders?, name, expected? }` (uma pasta com o que tem;
  `412` como acima).
- Adicionar, alterar, renomear e remover precisam de `application.write`.

**Uma função ou um script só é salvo se seus testes passam.** O arquivo é escrito, o esquema recarrega com ele e seus
testes rodam pelo nome que diz sua assinatura, `[namespace.]name` (uma função em 3xpr e em uma source de cada dialeto
do primeiro stage; um script em uma transação que é desfeita); a resposta traz seus resultados em `tests`. Se o
esquema não inicia ou um teste falha, o arquivo volta a como estava e a resposta é `422`: `FunctionTestsError` com
`details.tests`, ou `SchemaStartError`. Uma renomeação é verificada da mesma forma (os testes pelo nome novo), uma
remoção só por se o esquema inicia.

**Os testes:** `POST …/function-tests` `{ functions?, stage? }` roda os testes das funções e dos scripts dos projetos
(por nome, `Crm.fullName`, por namespace ou por projeto; todos quando nenhum é dito) com o `executeTests` do λORM no
worker do esquema, e responde seus resultados por dialeto. O λORM os guarda: uma função ou um script fica bloqueado
até seus testes passarem (`application.write`). O comando `test` os roda como um job.

```sh
S="X-Data-Gateway-Session: $TOKEN"
curl -X POST http://data-gateway:9090/admin/workspaces/~/project-elements/rename -H "$S" -H "Content-Type: application/json" \
  -d '{"project": "Northwind", "name": "customersOf", "to": "customersByCountry"}'
# {"project":"Northwind","file":"projects/northwind.yaml","version":"…","element":"customersByCountry","called":"Northwind.customersByCountry"}
curl -X POST http://data-gateway:9090/admin/workspaces/~/function-tests -H "$S" -H "Content-Type: application/json" \
  -d '{"functions": ["Crm.fullName"]}'
```

Os scripts dos projetos são salvos e testados, mas REST, WebSocket e MCP ainda não os servem; as consultas são as
[consultas nomeadas](Rest.md#named-queries).

## O que é salvo {#workbench}

Com `workbench.write`, os projetos, pastas, consultas, scripts, diagramas, painéis e testes de desempenho do explorador
são salvos em `workbench/` de cada workspace, e todos com acesso ao esquema os veem (podem ser versionados com git junto
ao esquema). Sem ela, ficam no navegador. Um workspace novo tem o seu `workbench/`.

A raiz nomeia os projetos e tem o que não está em nenhum deles; cada projeto é um arquivo, com tudo o que contém:

```yaml
# workbench/workbench.yaml
projects:
  - { name: Sales, file: projects/Sales.yaml }
content:
  - { type: query, name: Countries, id: 1f…, query: Countries }
```

```yaml
# workbench/projects/Sales.yaml
name: Sales
id: 8c…
description: Customers and their orders
content:
  - type: folder
    name: By year
    id: 2a…
    content:
      - { type: query, name: Orders, id: 77…, mode: query, query: "Orders.page(1, 10)", data: "{}", options: "{}" }
  - { type: diagram, name: Model, id: 5b…, entities: [Orders, Customers] }
  - { type: performanceTest, name: Load, id: 9e…, definition: "steps: …" }
```

- Podem ser escritos à mão: um elemento sem `id` tem como id o seu lugar até ser salvo, e `data` e `options` podem ser
  YAML. O arquivo de um projeto é qualquer um de `workbench/` que a raiz nomeie; um que a raiz não nomeia não é lido.
- Uma alteração grava só os arquivos cujo conteúdo muda. Um arquivo com algo que não se entende (não é YAML, um elemento
  de outro tipo, um id que é de outro) é mostrado como um problema e nunca é gravado: a alteração que o gravaria é um
  `409`.
- **Até a 9.40** havia um arquivo por item (`Sales/By year/Orders.query.yaml`): eles continuam sendo lidos, e a primeira
  alteração os converte neste formato, com os mesmos ids. Um gateway anterior à 9.41 não lê os arquivos novos.
- Os relatórios dos testes de desempenho estão em `workbench/.reports/`, um arquivo cada um, os últimos 50 de cada teste.
  São resultados: deixe-os fora do git.

| Método | Rota | |
| --- | --- | --- |
| `GET` | `/admin/workbench` | o que está salvo em cada workspace que a credencial vê, cada item com a sua versão |
| `PUT` | `/admin/workbench` | itens salvos, movidos ou renomeados, cada um com a versão com que foi lido (`412` quando mudou desde então) |
| `POST` | `/admin/workbench/remove` | itens removidos, com as suas versões |
| `GET` | `/admin/workbench/reports?schema=&test=` | (9.41.0) os relatórios de um teste de desempenho, o último primeiro |
| `PUT` | `/admin/workbench/reports?schema=` | guarda um: `{ id, test, report, … }` |
| `POST` | `/admin/workbench/reports/remove?schema=` | `{ test, ids? }`: esses, ou todos os do teste |

As escritas tomam o lock do workspace (`.lambdaorm.lock`), de modo que duas escritas num workspace vão uma de cada vez.

## Stages e suas sources {#stages-and-their-sources}

Em um stage, cada source tem uma `condition`, uma expressão que decide quais sentenças vão para ela (a primeira source
cuja condição é verdadeira; uma última sem condição fica com o resto). A IDE a escreve com sugestões e a gateway a
verifica enquanto é digitada (`/admin/expressions/check`): uma condição que não faz parse é um erro do esquema, uma
variável que não é de uma sentença (`entity`, `action`, `category`, `type`, `read`, `write`, `dml`, `ddl`) é um aviso.

## Arquivos e onde cada um estava {#files-and-where-each-one-was}

- Os arquivos de `data/` e `src/` podem ser listados e lidos (`/admin/workspaces/{route}/files`), nunca o `.env`,
  `orm_state/` ou um arquivo oculto.
- Onde a IDE de cada credencial estava (suas abas e seus rascunhos, o que estava expandido) é guardado pela gateway no
  seu [estado](Configuration.md#state) (`GET` / `PUT /admin/session`; `{ "state": null }` o esquece): o SQLite do
  volume, ou o `state.source` compartilhado por todas as réplicas. Sobrevive a um reinício, e um recarregamento ou outro
  navegador começa ali. Sem um estado, é guardado em memória.
- Escrever arquivos de `data/` e `src/` pela administração, e baixá-los como zip (`files.zip`), ainda não estão
  disponíveis.

## O histórico de um esquema {#history}

Cada mudança feita pela administração (o `lambdaORM.yaml` inteiro, um elemento dele, o `.env`, o arquivo de um
projeto, um projeto novo, um elemento de um projeto) é um evento `schema.change` em `<paths.logs>/changes.jsonl` do
workspace: quem a fez, o alvo, o elemento antes e depois, o seu JSON Patch e as versões. Um valor do `.env` nunca é
escrito.

```sh
curl "http://data-gateway:9090/admin/workspaces/~/history?target=domain/entities&limit=20" -H "X-Data-Gateway-Session: $TOKEN"
```

`GET /admin/workspaces/{route}/history` o lê, o mais novo primeiro: `since` (uma hora ISO), `target` (com o que começa,
`domain/entities/Orders`), `kind`, `limit` (50 por padrão, 500 no máximo) e `cursor` (a página seguinte). Precisa de
`config.read`.

## Migrações, seed e roteamento {#since-4-1-0}

Também pela administração: os comandos `migrations`, `migrate` e `seed`, e as alterações que podem perder dados em `push`
(acima); o [histórico de um esquema](#history); o **roteamento de um stage** (`…/stages/{stage}/routing`: cada source
com sua condição e as entidades que leva, e as que nenhum source leva), e o `build` por linguagem
(`src/<language>/domain/`), com apenas o modelo ou apenas os repositórios, e um código gerado baixado como zip ou
removido.

## Eventos do outbox {#since-4-2-0}

!!! note "Nota"
    Ainda não disponível: estas rotas respondem `501`.

Os eventos do [outbox](Changes.md#retries-and-dead-events) de um schema: `GET /admin/workspaces/{route}/outbox?status=dead`
lista os que falharam vezes demais, com o seu erro (`infrastructure.read`), e
`POST …/outbox/{id}/retry` devolve um para pendente (`infrastructure.read` e `ddl`).

## Escritas que aguardam uma pessoa {#since-4-3-0}

!!! note "Nota"
    Ainda não disponível: estas rotas respondem `501`.

As [escritas que aguardam uma pessoa](Security.md#approvals): `GET /admin/workspaces/{route}/approvals?status=pending`
as lista, cada uma com quem pediu, sua consulta ou script, seus dados e as sentenças que rodaria; `POST
…/approvals/{id}/approve` a roda como quem pediu, `…/reject { reason }` a descarta. As duas precisam de `approve`, e
nunca por quem pediu.

## Usuários e papéis {#roles}

<span id="since-4-4-0"></span>Com a ação `roles`, tudo da [autorização](Security.md#users) é alterado a partir da administração: os usuários, os
papéis da administração e o que o gateway acrescenta aos papéis do λORM de cada esquema, também os do YAML. Os próprios
papéis do λORM são alterados no `lambdaORM.yaml` (`infrastructure.write`).

| Método | Rota | |
| --- | --- | --- |
| `GET` / `PUT` / `DELETE` | `/admin/users[/{name}]` | os usuários / um adicionado ou alterado (`{ config: { roles, context, password, keys }, reason? }`) / removido |
| `POST` | `/admin/users/{name}/keys` | `{ name }`: uma chave nova do usuário, mostrada uma vez |
| `GET` / `PUT` / `DELETE` | `/admin/roles[/{name}]` | os papéis da administração (`{ config: { actions } }`) |
| `GET` / `PUT` / `DELETE` | `/admin/schemas/{path}/roles[/{name}]` | o que o gateway acrescenta a um papel do λORM de um esquema (`{ config: { stages, actions, maxRows, maxTotalRows, maxBytes, maxQueriesPerMinute, timeout, approval } }`); o nome é o `view.role` ou a view (`crm.company`), o caminho num só segmento (`iot%2Fv1`, `~` a raiz) |
| `POST` | `…/{name}/revert` | um usuário ou um papel de volta ao que o YAML diz |
| `GET` | `/admin/changes` | quem mudou o quê, quando, antes e depois |
| `GET` | `/admin/scopes` | os papéis do λORM (`view.role`), os stages e as entidades de cada esquema servido |
| `GET` | `/admin/state` | onde o gateway guarda o seu [estado](#persist) (`roles` ou `persist`) |

- Um `PUT` de um usuário: uma `password` nova (é guardado seu hash; sem ela, a que tinha), `keys` os nomes das que
  mantém. As senhas e as chaves são guardadas como hashes; uma chave é mostrada só uma vez, quando é criada
  (`dgk_…`).
- O que vem do YAML e é alterado a partir da administração é guardado no
  [estado do gateway](Configuration.md#state) (a tabela `dg_access_items`) e prevalece sobre o YAML, também ao
  reiniciar; o que é removido continua removido, embora o YAML o tenha. `revert` volta ao YAML.
- Ninguém dá a si mesmo um papel ou uma ação que não tem (`403`), e algum papel da administração sempre mantém a ação
  `roles`.
- Toda mudança vai para `/admin/changes` com quem, quando, antes, depois e o seu motivo (nunca uma senha ou uma chave),
  e chega às réplicas: cada uma os relê quando mudam (dentro de `state.refresh`, 30 s por padrão). Uma sessão de
  `management` toma os papéis do seu usuário a cada requisição: uma mudança vale na hora, e um usuário removido perde
  suas sessões.
- O criador de um workspace mantém o `<schema>.default` dele.

## Quem entra {#access}

- **`GET /admin/me`** (qualquer credencial, sobre si mesma): seu usuário, como entrou, seus papéis da administração e,
  por esquema, seu papel do λORM com seus stages, o que lê e escreve por entidade e suas ações. A página de uma
  conexão do [IDE](../ide/Connections.md) o mostra.
- **`GET /admin/access`** (ação `roles`): como se pode entrar, como a configuração o diz: os métodos de autenticação de
  cada nível (global, transporte, esquema), o emissor e as claims de um método `jwt`, e as ações de cada tipo de papel.
  **Nunca um segredo.**

## A observabilidade {#observability}

!!! note "Nota"
    Ainda não disponível: estas rotas respondem `501`.

Com a permissão `observability`: `GET /admin/observability` dá a
[observabilidade](Configuration.md#observability) vigente e de onde vem; `PUT /admin/observability` `{ config, reason }`
substitui seções inteiras (`exporter`, `traces`, `metrics`, `logs`, `explore`), verificadas como o YAML (o exporter
nunca leva headers: vão em `OTEL_EXPORTER_OTLP_HEADERS`); `DELETE` volta ao YAML.

- É guardada no estado do gateway, sobre o YAML, com quem a mudou e por quê.
- **Aplicada na hora:** o edge reinicia e os workers dos esquemas cujo SDK muda são recarregados blue-green (as
  requisições em curso terminam no antigo), em todas as réplicas.

## Onde o estado é guardado {#persist}

!!! note "Nota"
    `GET /admin/state` funciona. Mudar onde o estado é guardado (`/admin/persist`) ainda não está disponível: estas
    rotas respondem `501`.

`GET /admin/state` (permissão `roles` ou `persist`) diz onde o gateway guarda seu
[estado](Configuration.md#state) (o SQLite do volume, um banco pelo λORM, memória), como é lido, a cada quanto as réplicas
o releem, se pode ser lido agora, e o `lambdaORM.yaml` do seu esquema de sistema; a conexão sem seus segredos. Com a
permissão `persist` é mudado:

- `PUT /admin/persist/connection` `{ dialect, connection, reason }`: outro banco (`SQLite`, `PostgreSQL`, `MySQL`,
  `MariaDB`, `SqlServer`, `Oracle`; a conexão pode nomear variáveis, `$STATE_DB`).
- `PUT /admin/persist/schema` `{ text, reason }`: o `lambdaORM.yaml` do estado editado, do qual só muda o mapping (a
  tabela de cada entidade e suas colunas).
- `DELETE /admin/persist`: voltar a `state` do YAML.
- É guardado em `.data-gateway/persist.yaml` do volume (precisa de `orm.workspacePath`), que substitui `state.source` e
  `state.mapping` do YAML ao iniciar.
- **O estado é copiado com o λORM:** `push` das tabelas no lugar novo, `export` do atual e `import` no novo. Um banco novo
  que já tem estado é recusado (`409`); um SQLite que tinha um é guardado à parte (`.bak-<hora>`); se a cópia falha, nada
  muda. Depois o gateway reinicia seu edge e recarrega os esquemas com a fonte nova; as sessões continuam (foram
  copiadas) e as tabelas antigas não são apagadas.

## Os settings {#settings}

Desde a 9.47.0. Com a ação `settings`, em `/admin/settings`. A configuração inteira diz quem são os usuários: para lê-la
ou substituí-la também é preciso `roles` (**＋**).

| Método | Rota | |
| --- | --- | --- |
| `GET` | `/admin/settings` | a versão, onde está o arquivo de configuração e se pode ser gravado, os esquemas, as seções que esperam o próximo início (`restart`) e onde uma credencial está escrita em vez de uma variável (`plainSecrets`) |
| `GET` / `PUT` | `/admin/settings/config` | ＋ o `data-gateway.config.yaml` / substituído (`{ text, version }`; `412` quando mudou). Um com o qual o gateway não iniciaria é recusado (`422`) |
| `GET` / `PUT` / `DELETE` | `/admin/settings/repository` | o [repositório](Configuration.md#repository); `POST …/test` diz se ele responde |
| `GET` / `PUT` / `DELETE` | `/admin/settings/vault` | o [vault](Configuration.md#vault); `POST …/test` diz os nomes das suas variáveis, nunca os seus valores (**ainda não disponível**: um gateway posterior ao 9.52.2) |
| `GET` | `/admin/settings/variables` | as variáveis da configuração e de cada esquema: onde cada uma tem o seu valor (`from`: `file` da [implantação](Configuration.md#secrets), `environment`, `.env` ou `null`), quando mudou e se espera um reinício; nunca o valor |
| `GET` | `/admin/settings/download` | ＋ um `.zip` com todos os arquivos da configuração |
| `POST` | `/admin/settings/upload` | ＋ o corpo é um `.zip` como esse, ou um `data-gateway.config.yaml`: responde o que mudaria |
| `POST` | `/admin/settings/pull` | ＋ o que o repositório mudaria |
| `POST` | `/admin/settings/apply/{id}` | ＋ grava o que `upload` ou `pull` mostrou: tudo ou nada |
| `POST` | `/admin/settings/push/preview`, `/admin/settings/push` | ＋ o que mudaria no repositório / um commit com isso (`{ message?, replace? }`) |

Esses arquivos são o `data-gateway.config.yaml` e, em `schemas/<rota>/` (`schemas/_/` o da raiz), o workspace de cada
esquema: o seu `lambdaORM.yaml`, os seus projetos e views, `data/`, `src/` e `workbench/`. Nunca o `.env`, o que o
gateway grava para si mesmo (`.data-gateway/`, o estado, os logs, os relatórios), bancos de dados, arquivos de mais de 5
MB, nem os usuários e papéis criados na administração, que estão no seu [estado](#persist).

- **O que chega é visto antes.** `upload` e `pull` não gravam nada: respondem os arquivos que mudam, as variáveis sem
  valor aqui e o que está errado. `apply` grava exatamente isso, se nada mudou enquanto isso (`409`). O que ele
  substitui é guardado em `.data-gateway/settings/<data>.zip` dos workspaces.
- Um esquema que não vem fica como está; um que é novo é servido na hora (precisa de `orm.workspacePath`).
- **`push` não perde o trabalho dos outros:** quando o repositório tem mudanças que este gateway não trouxe com pull,
  responde `409`, salvo com `replace: true`. Também não envia credenciais: uma escrita num arquivo em vez de uma
  variável o interrompe (`422`, dizendo onde).
- Os storages, o repositório e os esquemas são usados na hora. As outras seções, quando o gateway iniciar de novo.
- **O arquivo precisa permitir a escrita.** Montado com `:ro`, como nos exemplos, pode ser lido, baixado e enviado ao
  repositório, não alterado (`409`).

## Os storages {#storages}

`GET /admin/storages` responde os [storages](Configuration.md#storages), com os sources que usam cada um. `PUT
/admin/storages/{name}` cria ou altera um, `DELETE` o tira da configuração (o que ele guarda continua lá), e `POST
/admin/storages/test` grava um arquivo pequeno, o lê e o exclui. Um que um source usa não é removido nem renomeado, e
não perde esse path (`409`). Precisam de `settings`; quem tem `infrastructure.read` ou `backup` vê só os nomes, para
escolher um.

## Por MCP {#over-mcp}

Um agente trabalha um esquema com as tools do seu MCP: lê e avalia o modelo, altera-o (`model_patch`), salva no
workbench e roda os comandos com prévia (`command_preview`, `command_run`), com as permissões do seu papel; as tools
que escrevem só com `mcp.workWrites: true`. Management tem seu próprio MCP, `POST /admin/mcp`, com as tools `admin_*`
(as que escrevem com `mcp.adminWrites: true`). Veja [Agentes de IA](../ai/Tools.md).

## A API {#the-api}

As rotas REST estão na [API REST](Rest.md#administration); um workspace é nomeado pela sua rota em um segmento da URL
(`iot%2Fv1`).
