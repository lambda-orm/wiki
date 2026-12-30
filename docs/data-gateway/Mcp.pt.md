# MCP {#mcp}

!!! tip "Agentes de IA"
    Como conectar um agente, todas as tools, os papéis e usuários dos agentes e as sessões: [IA](../ai/index.md).

O gateway é um servidor [Model Context Protocol](https://modelcontextprotocol.io), de modo que agentes de IA (Claude Code e qualquer
cliente MCP) podem explorar o domínio e consultar os dados com a linguagem do λORM. Há **um servidor MCP por esquema**
(`/iot/v1/mcp`): suas ferramentas descrevem o domínio desse esquema, e cada versão é registrada como um servidor separado no
cliente (`iot-v1`, `iot-v2`).

```sh
claude mcp add --transport http iot-v1 http://localhost:8081/iot/v1/mcp --header "X-Api-Key: $KEY"
```

Com um único esquema na raiz: `http://localhost:8081/mcp`.

## Ferramentas {#tools}

Uma ferramenta por operação do esquema, **escritas incluídas**: um agente pode fazer o que uma aplicação faz, **se sua
credencial permitir**. As descrições e os esquemas de entrada são gerados quando o esquema inicia e trazem seu domínio
(entidades, propriedades, relações, enums), de modo que o modelo sabe o que consultar sem uma chamada prévia.

| Ferramenta | O que faz | Argumentos | Equivalente REST | Permissão | Dica |
| --- | --- | --- | --- | --- | --- |
| `orm_execute` | roda uma consulta (um select, ou um insert/update/delete se seu papel escreve) | `query`, `data?`, `options?` | `POST /execute` | `read` (selects) ou `write`, por entidade | somente leitura com `read`; destrutiva com `write` |
| `orm_execute_script` | roda um script 3xpr (várias consultas, lógica) | `script`, `data?`, `options?` | `POST /script` | `script` | destrutiva |
| `orm_call` | chama um procedimento ou função que o esquema declara | `name`, `parameters?`, `options?` | `POST /call/{name}` | `call` | destrutiva |
| `transaction_begin` | abre uma transação interativa (seu id vai no argumento `transaction`) | `stage?`, `view?` | `POST /transactions` | `transaction` | escreve (`transactions.enabled`) |
| `transaction_commit` | confirma uma transação interativa | `id` | `POST /transactions/{id}/commit` | `transaction` | destrutiva (`transactions.enabled`) |
| `transaction_rollback` | desfaz uma transação interativa | `id` | `POST /transactions/{id}/rollback` | `transaction` | escreve (`transactions.enabled`) |
| `orm_execute_queued` | executa uma consulta em segundo plano e envia seu resultado a um topic (ainda não disponível) | `topic`, `query`, `data?`, `chunk?`, `options?` | `POST /execute-queued` | `queue` | destrutiva |
| `orm_plan` | as sentenças que uma consulta rodaria, por source | `query`, `options?` | `POST /plan` | `read` | somente leitura |
| `orm_metadata` | onde cada campo de uma consulta é lido e gravado | `query` | `POST /metadata` | `metadata.read` | somente leitura |
| `orm_model` | a forma do resultado de uma consulta: seus campos e seus tipos | `query` | `POST /model` | `read` | somente leitura |
| `orm_parameters` | os parâmetros que uma consulta recebe, com seus tipos | `query` | `POST /parameters` | `read` | somente leitura |
| `orm_constraints` | as restrições que uma consulta verifica antes de gravar | `query` | `POST /constraints` | `read` | somente leitura |
| `queries_list` | as consultas nomeadas dos projetos | — | `GET /queries` | `read` | somente leitura |
| `query_[<namespace>__]<query>` | uma tool por consulta nomeada, seus parâmetros como argumentos | os parâmetros da consulta | `POST /queries/{name}` | `read` (ou `write` se ela grava) | somente leitura, ou destrutiva |
| `schema_get` | o esquema inteiro | — | `GET /schema` | `read` | somente leitura |
| `schema_version` | a versão do esquema | — | `GET /schema/version` | `read` | somente leitura |
| `schema_domain` | o domínio inteiro (grande) | — | `GET /domain` | `read` | somente leitura |
| `schema_entities` | as entidades do domínio, ou uma delas | `entity?` | `GET /entities[/{entity}]` | `read` | somente leitura |
| `schema_enums` | os enums do domínio, ou um deles | `enum?` | `GET /enums[/{enum}]` | `read` | somente leitura |
| `schema_sources` | os sources do esquema, com seu nome e dialeto | `source?` | `GET /sources[/{source}]` | `read` | somente leitura |
| `schema_mappings` | os mappings: de entidades para tabelas e colunas | `mapping?`, `entity?` | `GET /mappings…` | `read` | somente leitura |
| `schema_views` | as views do esquema | — | `GET /views` | `read` | somente leitura |
| `schema_stages` | os stages do esquema, com seus sources | `stage?` | `GET /stages[/{stage}]` | `read` | somente leitura |
| `schema_typings` | os tipos TypeScript do domínio | — | `GET /typings` | `read` | somente leitura |
| `schema_search` | entidades, propriedades e relações por parte do nome | `text` | `GET /search?q=` | `read` | somente leitura |
| `schema_describe` | até 30 entidades em forma compacta: suas propriedades e suas relações | `entities` | `GET /describe?entities=` | `read` | somente leitura |
| `export_storages` | os storages onde se podem deixar as linhas de uma consulta | — | `GET /exports` | `export` | somente leitura |
| `export_query` | roda uma consulta e deixa suas linhas em arquivos de um storage; responde quando termina | `query`, `to`, `data?`, `options?`, `name?`, `split?`, `encrypt?`, `compression?` | `POST /exports` (responde quando termina) | `export`, `read` | grava (`mcp.workWrites`) |
| `backup_list` | os backups de um source e para onde vão | `source` | `GET /sources/{source}/backups` | `backup` | somente leitura |
| `backup_get` | o andamento de um backup ou de uma restauração | `source`, `id`, `kind?` | `GET /sources/{source}/backups/{id}` | `backup` | somente leitura |
| `backup_start` | inicia o backup de um source, e responde na hora com seu id | `source`, `objects?`, `encrypt?`, `compression?` | `POST /sources/{source}/backups` | `backup` | grava (`mcp.workWrites`) |
| `backup_stop` | para um backup, mantendo o que terminou | `source`, `id` | `POST /sources/{source}/backups/{id}/stop` | `backup` | grava (`mcp.workWrites`) |
| `backup_resume` | continua um backup que foi parado | `source`, `id` | `POST /sources/{source}/backups/{id}/resume` | `backup` | grava (`mcp.workWrites`) |
| `backup_cancel` | para um backup e exclui o que gravou, ou cancela uma restauração | `source`, `id`, `kind?` | `POST /sources/{source}/backups/{id}/cancel` | `backup` | grava (`mcp.workWrites`) |
| `backup_restore` | restaura um backup no seu source, ou em outro do mesmo dialeto | `source`, `id`, `target?`, `replace?`, `objects?` | `POST /sources/{source}/backups/{id}/restore` | `restore` | destrutiva (`mcp.workWrites`) |
| `backup_delete` | exclui um backup de um source | `source`, `id` | `DELETE /sources/{source}/backups/{id}` | `backup`, `destructive` | destrutiva (`mcp.workWrites`) |
| `stage_backup_list` | os backups de um stage inteiro | `stage` | `GET /stages/{stage}/backups` | `backup` | somente leitura |
| `stage_backup_get` | o andamento do backup de um stage, com o de cada um dos seus sources | `stage`, `id` | `GET /stages/{stage}/backups/{id}` | `backup` | somente leitura |
| `stage_backup_start` | inicia o backup de todos os sources de um stage em paralelo, com o mesmo id | `stage`, `encrypt?`, `compression?` | `POST /stages/{stage}/backups` | `backup` | grava (`mcp.workWrites`) |
| `stage_backup_stop` | para o backup de um stage, mantendo o que cada source terminou | `stage`, `id` | `POST /stages/{stage}/backups/{id}/stop` | `backup` | grava (`mcp.workWrites`) |
| `stage_backup_resume` | continua os sources do backup de um stage que não estão concluídos | `stage`, `id` | `POST /stages/{stage}/backups/{id}/resume` | `backup` | grava (`mcp.workWrites`) |
| `stage_backup_cancel` | cancela o backup de um stage; nada é mantido | `stage`, `id` | `POST /stages/{stage}/backups/{id}/cancel` | `backup` | grava (`mcp.workWrites`) |
| `stage_backup_delete` | exclui o backup de um stage, de todos os seus sources | `stage`, `id` | `DELETE /stages/{stage}/backups/{id}` | `backup`, `destructive` | destrutiva (`mcp.workWrites`) |
| `stage_exists` | se os bancos de um stage existem | `stage` | `GET /stages/{stage}/exists` | `read` | somente leitura |
| `stage_export` | todas as linhas de um stage | `stage` | `GET /stages/{stage}/export` | `stage.export` | somente leitura |
| `stage_import` | carrega linhas em um stage | `stage`, `data` | `POST /stages/{stage}/import` | `stage.import` | destrutiva |
| `gateway_version` | a versão do gateway | — | `GET /version` | `read` | somente leitura |
| `gateway_health` | o estado de saúde do gateway | — | `GET /health` | `read` | somente leitura |
| `gateway_ping` | verifica se o gateway responde | — | `GET /ping` | `read` | somente leitura |
| `gateway_whoami` | quem é a credencial: seu usuário, papéis, permissões, view e stage | — | `GET /whoami` | `read` | somente leitura |
| `admin_schema_get` | o `lambdaORM.yaml` de um esquema, e sua versão | — | `GET /admin/workspaces/{rota}/schema` | `config.read` | somente leitura |
| `admin_validate` | valida o texto de um `lambdaORM.yaml` sem escrevê-lo: seus erros e avisos | `text` | `POST /admin/validate` | `config.read` | somente leitura |

As tools `admin_*` são as do MCP de `management` ([Tools](../ai/Tools.md#management)), e as tools de trabalho de um esquema (o workbench, o modelo, os projetos, os comandos) estão em [Tools](../ai/Tools.md).

- **`tools/list` mostra a um usuário apenas as ferramentas que ele pode usar.** Sem `script`, `orm_execute_script` não
  aparece; quando seu papel não grava nada, `orm_execute` é descrita como "consultas somente leitura com esta credencial".
- As dicas (`readOnlyHint`, `destructiveHint`) não bloqueiam nada: elas informam ao cliente quais ferramentas alteram dados,
  para que ele possa pedir confirmação. O que bloqueia é o [papel e suas ações](Security.md#permissions).
- As mesmas regras do REST: `orm_execute_script` falha se os scripts estiverem desabilitados; `orm_execute_queued`, se o esquema não tiver
  fila.
- `mcp.tools.include` / `exclude` (global ou por esquema) restringem ainda mais a lista, por exemplo
  `exclude: [ orm_execute_script, stage_import ]` (ou `query_[<namespace>__]<query>`).
- As descrições e os resources levam o domínio **do [papel](Security.md#views) de quem chama** (seu papel do λORM): um agente não é informado do que não pode ver.
- `options` de `orm_execute` e `orm_plan` são as do REST: `includeNull` e `includeEmpty` mantêm as
  propriedades que são `null`, `""` ou `[]` ([REST](Rest.md#execute)); `view` e `context` como em
  [Segurança](Security.md#choice).

### Consultas nomeadas e ferramentas curadas {#named-queries}

Cada [consulta nomeada](Rest.md#named-queries) do esquema é uma ferramenta
`query_[<namespace>__]<query>`: sua descrição, seus parâmetros como argumentos tipados e o que ela retorna. Um agente
chama uma consulta curada em vez de escrever uma.

- **O nome da ferramenta** é o que diz a assinatura da consulta, seu ponto como `__` (o nome de uma ferramenta não tem
  ponto): `Northwind.customersOf` é `query_Northwind__customersOf`, e uma global `customersOf` é `query_customersOf`
  (λORM 7; na 7.x, `query_<project>__<query>`).
- Os scripts dos projetos (`type: script`) ainda não são ferramentas.

```yaml
mcp:
  freeQueries: false      # sem orm_execute, orm_execute_script, orm_execute_queued nem orm_plan
orm:
  schemas:
    - path: shop
      mcp: { freeQueries: false }                         # ou por esquema
      queries:
        Northwind.customersOf: { maxRows: 100, timeout: 5s }  # os limites de uma consulta
```

Com `freeQueries: false` um agente tem apenas as consultas nomeadas e as ferramentas do esquema (`schema_*`): o que ele
pode executar é o que o esquema declara. As ferramentas são listadas no papel de quem chama, e uma consulta que grava
apenas para um papel que grava.

### Esquemas grandes {#large-schemas}

Quando o domínio não cabe na descrição de `orm_execute` (o Cloud da Ilusor: 192 entidades, 389 KB em JSON), a
descrição dá os nomes das entidades e aponta para duas ferramentas, para que o modelo leia só o que precisa:

- `schema_search { text }`: as entidades, propriedades e relações cujo nome contém o texto, uma linha cada
  (`Products.cat` → `Products.categoryId: integer`, `Products.category → Categories`); sem correspondências, os nomes
  mais próximos (`Prodcts` → `products`, `Products`, `product`).
- `schema_describe { entities }`: até 30 entidades em duas linhas cada uma, suas propriedades e suas relações; um
  nome que não conhece vem em `notFound` com os mais próximos.

## Resultados e erros {#results-and-errors}

- Um resultado é `{ content: [{ type: "text", text: <JSON> }] }`, também com `structuredContent` quando é pequeno.
- **Limite de linhas (`mcp.maxRows`, padrão 500).** Quando `orm_execute` ou `orm_execute_script` respondem com uma lista maior, ela é
  cortada e o modelo é informado sobre como pedir menos:

  ```json
  { "rows": [ "…500 rows…" ], "truncated": true, "returned": 500, "total": 18234,
    "hint": "The result was cut to 500 rows. Use .page(1, 500) (or a smaller page), aggregate with map/count, or filter the query more." }
  ```

  `orm_execute` lê uma leitura em streaming e para em `mcp.maxRows + 1` linhas, sem ler o resto:
  `total` é então o que leu, com `atLeast: true` (o resultado tem pelo menos essas).

  ```json
  { "rows": [ "…500 rows…" ], "truncated": true, "returned": 500, "total": 501, "atLeast": true,
    "hint": "The result has more than 500 rows and was cut to 500. Use .page(1, 500) (or a smaller page), aggregate with map/count, or filter the query more." }
  ```

  Uma escrita, uma consulta entre fontes e `orm_execute_script` são cortadas depois de executadas, com seu `total`
  inteiro. Ele se aplica apenas ao MCP: protege o contexto do modelo. O banco de dados é protegido pelo `maxRows` do
  [papel](Security.md#roles), o seu `maxBytes` e `server.timeout`.
- Uma leitura acima do `maxRows` do papel é `TooManyRowsError` (`isError: true`, com
  `details: { entity, maxRows }` e como pedir menos).
- Um erro do λORM (sintaxe, uma entidade desconhecida, uma restrição, um script desabilitado) ou uma ação ou um acesso ausente responde
  `isError: true` com a mensagem, para que o modelo possa lê-la e corrigir a consulta.
- O erro vem também em `structuredContent`: `{ error, status, code?, message, suggestions?, details? }`, o status e o código do
  banco de dados que o REST responderia, e para um nome que não existe os mais próximos.

## Recursos {#resources}

| URI | Conteúdo |
| --- | --- |
| `lambdaorm://guide/expressions` | um guia curto da linguagem de consulta (Markdown), para dar contexto ao modelo |
| `lambdaorm://schema/domain` | o domínio inteiro do esquema, em JSON |
| `lambdaorm://entities/{entity}` | uma entidade (template) |

## O que um agente pode fazer {#what-an-agent-can-do}

As escritas de um agente podem [aguardar uma pessoa](Security.md#approvals) (`mcp.approval: writes`):
a ferramenta responde na hora que a escrita está pendente, e `approval_status` diz depois se foi aprovada e o
resultado.

Não existe um modo somente leitura do transporte: o que um agente pode fazer é decidido pelos **papéis de seu usuário**. Um
agente que apenas consulta recebe um usuário cujo papel do λORM só lê, sem ações: pode executar selects, mas não gravar,
executar scripts, enfileirar nem importar, por nenhum transporte. Além disso: `schemas[].transports` para deixar um esquema fora do MCP, `mcp.tools.exclude`, as dicas
e as permissões do usuário do banco de dados (a garantia de base). Toda escrita feita por um agente é
[auditada](Security.md#audit) com o nome de seu usuário e `"transport": "mcpHttp"`.

## Transportes {#transports}

### mcpHttp {#mcphttp}

| Rota | Protocolo |
| --- | --- |
| `POST/GET/DELETE {basePath}/{schema}/mcp` | Streamable HTTP: Claude Code `--transport http` e clientes atuais |
| `GET {basePath}/{schema}/sse` + `POST {basePath}/{schema}/messages?sessionId=<id>` | HTTP+SSE (obsoleto), com `legacySse: true` |
| `GET {basePath}/status` | o estado do transporte, dos esquemas e das sessões SSE abertas |

O Streamable HTTP é sem estado por padrão (`stateful: false`): cada `POST` é independente e qualquer réplica o
responde. Com `stateful: true` o servidor deveria manter uma sessão por cliente (`Mcp-Session-Id`, até
`maxConnections`), o que exige afinidade de sessão com várias réplicas, como o HTTP+SSE: ainda não está disponível. A
credencial vai em cada requisição.

### mcpWebSocket {#mcpwebsocket}

Um upgrade em `{basePath}/{schema}/mcp` com o subprotocolo `mcp`, autenticado no handshake (um navegador envia a
credencial nos subprotocolos, como na [API WebSocket](Transports.md#websocket)); mensagens JSON-RPC 2.0 com os métodos
do MCP (`initialize`, `ping`, `tools/list`, `tools/call`, `resources/list`, `resources/read`, …). Não é um transporte
MCP padrão: é oferecido para clientes e gateways que o suportam por conta própria. Seu documento AsyncAPI está em
`GET {basePath}/asyncapi` (e `/asyncapi.json`).

```json
→ { "jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": { "name": "orm_execute", "arguments": { "query": "Products.filter(p => p.price > 50).map(p => p.name)" } } }
← { "jsonrpc": "2.0", "id": 1, "result": { "content": [ { "type": "text", "text": "[\"Côte de Blaye\", \"Thüringer Rostbratwurst\"]" } ] } }
```
