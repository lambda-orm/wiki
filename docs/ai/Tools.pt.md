# Tools

O MCP de um esquema tem **73 tools** (uma a mais por consulta nomeada), em famílias. **Um agente vê só as que sua
credencial pode usar**: a lista que recebe de `tools/list` depende dos seus papéis e da configuração do gateway. Cada
tool tem um esquema de entrada, um de saída e exemplos, assim o modelo sabe o que enviar e o que recebe.

A lista também está na IDE, *Administração › Segurança › Permissões*: cada permissão com as tools que
mostra. Serve para decidir o que dar a um papel.

## Quem vê uma tool {#who-sees-a-tool}

Uma tool é listada quando **tudo** isto vale:

1. **Sua credencial tem uma das suas permissões** (*Permissão*) no esquema: `read` e `write` vêm da view do seu
   papel (lê ou escreve alguma entidade), o resto são as `actions` do seu papel
   ([Ações](../data-gateway/Security.md#permissions)). *Toda credencial*: `docs_search`, `docs_read`.
2. **A configuração a oferece** (*Precisa*):
    - `mcp.workWrites: true` para as tools de trabalho que escrevem (workbench, modelo, projetos, `command_run`);
    - `freeQueries` (padrão `true`): com `false` o agente não tem consultas livres, só as nomeadas e o esquema;
    - `scripts.enabled`, `transactions.enabled` para scripts e transações;
    - `mcp.tools.include` / `exclude` (global ou por esquema) reduzem a lista por nome.
3. Depois, ao chamá-la, **a requisição é autorizada** como qualquer outra: a ação naquele stage, o acesso da sua view a
   cada entidade, seu `maxRows`. Uma tool listada ainda pode responder `403` por uma entidade ou um stage que seu papel
   não tem.

As dicas `readOnlyHint` e `destructiveHint` dizem ao cliente quais tools alteram dados, para que possa perguntar antes;
não bloqueiam nada.

## As tools de um esquema

Se o seu agente só consulta, bastam as três primeiras famílias: consultar, olhar uma consulta e ler o esquema.

### Consultar os dados {#query}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `orm_execute` | roda uma consulta (um select, ou um insert/update/delete se seu papel escreve) | `read`, `write` | sim | `freeQueries` |
| `orm_execute_script` | roda um script 3xpr (várias consultas, lógica) | `script` | sim | `freeQueries`, `scripts.enabled` |
| `orm_call` | chama um procedimento ou função que o esquema declara | `call` | sim |  |
| `transaction_begin` | abre uma transação interativa (seu id vai no argumento `transaction`) | `transaction` | sim | `freeQueries`, `transactions.enabled` |
| `transaction_commit` | confirma uma transação interativa | `transaction` | sim | `freeQueries`, `transactions.enabled` |
| `transaction_rollback` | desfaz uma transação interativa | `transaction` | sim | `freeQueries`, `transactions.enabled` |
| `queries_list` | as consultas nomeadas dos projetos | `read` |  |  |
| `query_[<namespace>__]<name>` | uma tool por consulta nomeada, seus parâmetros como argumentos | `read`, `write` |  | uma consulta nomeada |

### Olhar uma consulta sem rodá-la {#review}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `orm_plan` | as sentenças que uma consulta rodaria, por source | `read` |  | `freeQueries` |
| `orm_metadata` | onde cada campo de uma consulta é lido e gravado | `metadata.read` |  |  |
| `orm_model` | a forma do resultado de uma consulta: seus campos e seus tipos | `read` |  |  |
| `orm_parameters` | os parâmetros que uma consulta recebe, com seus tipos | `read` |  |  |
| `orm_constraints` | as restrições que uma consulta verifica antes de gravar | `read` |  |  |

### Ler o esquema {#schema}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `schema_search` | entidades, propriedades e relações por parte do nome | `read` |  |  |
| `schema_describe` | até 30 entidades em forma compacta: suas propriedades e suas relações | `read` |  |  |
| `schema_entities` | as entidades do domínio, ou uma delas | `read` |  |  |
| `schema_domain` | o domínio inteiro (grande) | `read` |  |  |
| `schema_get` | o esquema inteiro | `read` |  |  |
| `schema_typings` | os tipos TypeScript do domínio | `read` |  |  |
| `schema_enums` | os enums do domínio, ou um deles | `read` |  |  |
| `schema_sources` | os sources do esquema, com seu nome e dialeto | `read` |  |  |
| `schema_mappings` | os mappings: de entidades para tabelas e colunas | `read` |  |  |
| `schema_views` | as views do esquema | `read` |  |  |
| `schema_stages` | os stages do esquema, com seus sources | `read` |  |  |
| `schema_version` | a versão do esquema | `read` |  |  |

### Stages {#stages}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `stage_exists` | se os bancos de um stage existem | `read` |  |  |
| `stage_export` | todas as linhas de um stage | `stage.export` |  |  |
| `stage_import` | carrega linhas em um stage | `stage.import` | sim |  |

### As linhas de uma consulta para arquivos {#exports}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `export_storages` | os storages onde se podem deixar as linhas de uma consulta | `export` |  |  |
| `export_query` | roda uma consulta e deixa suas linhas em arquivos de um storage; responde quando termina | `export` e `read` | sim | `mcp.workWrites` |

### Backups {#backups}

De um source que diz para onde eles vão ([Backups](../data-gateway/Rest.md#backups)). Rodam no gateway: a tool
responde na hora, e `backup_get` dá o andamento. Um backup [criptografado](../data-gateway/Rest.md#backup-encryption) é
restaurado por uma pessoa, na IDE ou por REST: nenhuma tool recebe uma chave privada.

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `backup_list` | os backups de um source e para onde vão | `backup` |  |  |
| `backup_get` | o andamento de um backup ou de uma restauração | `backup` |  |  |
| `backup_start` | inicia o backup de um source, e responde na hora com seu id | `backup` | sim | `mcp.workWrites` |
| `backup_stop` | para um backup, mantendo o que terminou | `backup` | sim | `mcp.workWrites` |
| `backup_resume` | continua um backup que foi parado | `backup` | sim | `mcp.workWrites` |
| `backup_cancel` | para um backup e exclui o que gravou, ou cancela uma restauração | `backup` (de uma restauração, `restore`) | sim | `mcp.workWrites` |
| `backup_restore` | restaura um backup no seu source, ou em outro do mesmo dialeto | `restore`; com `replace`, também `destructive` | sim | `mcp.workWrites` |
| `backup_delete` | exclui um backup de um source | `backup` e `destructive` | sim | `mcp.workWrites` |
| `stage_backup_list` | os backups de um stage inteiro | `backup` |  |  |
| `stage_backup_get` | o andamento do backup de um stage, com o de cada um dos seus sources | `backup` |  |  |
| `stage_backup_start` | inicia o backup de todos os sources de um stage em paralelo, com o mesmo id | `backup` | sim | `mcp.workWrites` |
| `stage_backup_stop` | para o backup de um stage, mantendo o que cada source terminou | `backup` | sim | `mcp.workWrites` |
| `stage_backup_resume` | continua os sources do backup de um stage que não estão concluídos | `backup` | sim | `mcp.workWrites` |
| `stage_backup_cancel` | cancela o backup de um stage; nada é mantido | `backup` | sim | `mcp.workWrites` |
| `stage_backup_delete` | exclui o backup de um stage, de todos os seus sources | `backup` e `destructive` | sim | `mcp.workWrites` |

### O gateway {#gateway}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `gateway_whoami` | quem é a credencial: seu usuário, papéis, permissões, view e stage | `read` |  |  |
| `gateway_ping` | verifica se o gateway responde | `read` |  |  |
| `gateway_version` | a versão do gateway | `read` |  |  |
| `gateway_health` | o estado de saúde do gateway | `read` |  |  |

### A documentação {#docs}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `docs_search` | busca nos guias e na documentação | toda credencial |  |  |
| `docs_read` | lê uma página dos guias ou da documentação | toda credencial |  |  |

### O workbench {#workbench}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `workbench_list` | os itens do workbench: consultas, scripts, diagramas, painéis, pastas | `read`, `workbench.write` |  |  |
| `workbench_get` | um item do workbench, por id ou caminho (`CRM/Presales/Orders`) | `read`, `workbench.write` |  |  |
| `workbench_save` | cria ou altera itens; a IDE os mostra na hora | `workbench.write` | sim | `mcp.workWrites` |
| `workbench_remove` | remove itens (uma pasta com o que tem) | `workbench.write` | sim | `mcp.workWrites` |

### O modelo (lambdaORM.yaml) {#model}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `model_get` | o `lambdaORM.yaml` como está escrito, e sua versão | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |  |
| `model_references` | onde um elemento é nomeado (antes de renomear ou remover) | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |  |
| `model_review` | achados do domínio, cada um com seu lugar e sua gravidade | `read`, `config.read`, `domain.read` |  |  |
| `model_validate` | valida um `lambdaORM.yaml` sem salvá-lo | `config.read` |  |  |
| `model_history` | quem mudou o quê no esquema, e quando | `config.read` |  |  |
| `model_patch` | uma alteração de um elemento (`set`, `add`, `remove`, `rename`); não é salva se não ficar válida | `domain.write`, `infrastructure.write`, `application.write`, `config.write` | sim | `mcp.workWrites` |
| `model_agents_view` | adiciona a view `agents` ([Papéis](Roles.md#the-view-agents)) | `infrastructure.write` | sim | `mcp.workWrites` |

### Projetos {#projects}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `project_list` | os projetos do esquema | `config.read`, `application.read` |  |  |
| `project_get` | um projeto e seus elementos | `config.read`, `application.read` |  |  |
| `project_create` | cria um projeto | `application.write` | sim | `mcp.workWrites` |
| `project_element_save` | cria ou altera uma consulta nomeada, um script ou uma função, com seus testes | `application.write` | sim | `mcp.workWrites` |
| `project_element_rename` | renomeia um elemento de um projeto, e o que o nomeia | `application.write` | sim | `mcp.workWrites` |
| `project_element_remove` | remove um elemento de um projeto | `application.write` | sim | `mcp.workWrites` |
| `project_function_test` | roda os testes das funções | `application.write` | sim | `mcp.workWrites` |

### Comandos sobre os bancos {#commands}

| Tool | O que faz | Permissão (alguma) | Escreve | Precisa |
| --- | --- | --- | --- | --- |
| `command_list` | os comandos e quais a credencial pode rodar | `ddl`, `config.read` |  |  |
| `command_preview` | o que rodariam `push`, `pull`, `migrate`, `seed`, `import`, `drop`…, e um `previewId` | `ddl`, `config.read` |  |  |
| `command_run` | roda exatamente o que uma prévia mostrou | `ddl`, `destructive`, `write` | sim | `mcp.workWrites` |
| `job_list` | os jobs dos comandos | `ddl`, `config.read` |  |  |
| `job_get` | o estado e o resultado de um job | `ddl`, `config.read` |  |  |

- **Consultas livres.** `orm_execute` lê com `read` e escreve com `write`; para um papel que só lê é descrita como
  "consultas somente leitura com esta credencial".
- **As consultas nomeadas** são a forma mais segura de dar dados a um agente: cada uma é uma tool com argumentos
  tipados e limites próprios; com `freeQueries: false` são tudo o que ele pode rodar
  ([MCP](../data-gateway/Mcp.md#named-queries)).
- **Os comandos**: `command_preview` → ler as sentenças e o que é destrutivo → `command_run` com o comando e seu
  `previewId` roda exatamente isso; perder dados precisa de `allowDestructive` e da ação `destructive`. `job_get` o
  acompanha. Nenhum [papel de agente](Roles.md) tem `destructive`: um `drop`, ou um `push` que remove colunas, quem roda
  é uma pessoa.

## Resultados e erros

- Um resultado chega como texto (JSON) e, se pequeno, como `structuredContent`, conforme o esquema de saída da tool.
- **As linhas são limitadas** pelo contexto do modelo: `mcp.maxRows` (500 por padrão). Um resultado maior é cortado com
  `truncated: true`, `returned`, `total` e uma dica (`.page(1, 500)`, agregar, filtrar mais). O `maxRows` do papel
  protege o banco: uma leitura acima dele é `TooManyRowsError`.
- Um erro (sintaxe, uma entidade desconhecida, uma restrição, uma permissão que falta) responde `isError: true` com a
  mensagem, seu status, o código do banco e, para um nome que não existe, os mais parecidos, assim o modelo se corrige.
- Escrever sobre uma versão que outro alterou responde `412` com o que mudou: o agente lê de novo e tenta outra vez.

## Configuração {#configuration}

```yaml
mcp:
  name: data-gateway
  maxRows: 500              # linhas que uma tool devolve ao modelo
  freeQueries: true         # false: só consultas nomeadas e o esquema
  workWrites: false         # true: o workbench, o modelo, os projetos e command_run
  adminWrites: false        # true: as tools admin_* que escrevem (MCP de management)
  tools: { include: [], exclude: [ stage_import ] }
orm:
  schemas:
    - path: northwind
      mcp: { maxRows: 100, freeQueries: false }   # por esquema
transports:
  mcpHttp: { port: $DATA_GATEWAY_MCP_HTTP_PORT }
  mcpWebSocket: { port: $DATA_GATEWAY_MCP_WS_PORT }
```

`workWrites` e `adminWrites` vêm **desligados**: sem eles um agente lê, avalia e propõe, e uma pessoa aplica. Ligar
`workWrites` quando os agentes devem trabalhar como uma pessoa na IDE, e deixar que os papéis decidam quais podem
escrever.

## O MCP de management {#management}

Além do MCP de cada esquema, o transporte `management` (a API da IDE) tem o seu, `POST /admin/mcp`, com as tools
`admin_*` sobre todos os workspaces. Ele precisa de **uma sessão** de management (`POST /sessions` com a chave, depois o
header `X-Data-Gateway-Session`), que um cliente configurado com um header fixo não consegue abrir: para um agente, as
tools de trabalho do esquema fazem o mesmo com a chave. As que escrevem precisam de `mcp.adminWrites: true`.

Chega-se a ele por três transportes, todos na porta de `management` e sempre ativos (os dois últimos desde a 9.52.0):

| Transporte | Rota |
| --- | --- |
| Streamable HTTP | `POST /admin/mcp` |
| HTTP+SSE (MCP 2024-11-05) | `GET /admin/sse`, cujo primeiro evento diz para onde enviar as mensagens por POST (`/admin/messages?sessionId=…`) |
| WebSocket | `ws://…/admin/mcp`; um navegador envia a sua sessão no subprotocolo `lambdaorm.session.<token>` |

Uma conexão que fica aberta vive enquanto a sua sessão: cada mensagem a renova, e quando ela termina (o seu logout, a sua
revogação, a sua inatividade) o stream termina e o WebSocket se fecha com o código 4401. As abertas ao mesmo tempo são limitadas por
`maxConnections` de `management`.

| Tool | O que faz | Permissão (alguma) | Escreve |
| --- | --- | --- | --- |
| `admin_me` | quem é a credencial na administração: seus papéis e o que permitem, por esquema | toda credencial |  |
| `admin_workspaces` | os workspaces que a credencial pode ver, com seu estado | toda credencial |  |
| `admin_workspace_create` | cria um workspace, vazio ou como cópia de outro, e o serve na hora | `schema.admin` | sim (`mcp.adminWrites`) |
| `admin_workspace_remove` | para um esquema e move seu workspace para `.trash` | `schema.admin` | sim (`mcp.adminWrites`) |
| `admin_schema_get` | o `lambdaORM.yaml` de um esquema, e sua versão | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |
| `admin_schema_put` | escreve o `lambdaORM.yaml` inteiro, se ninguém o alterou desde que foi lido e é válido | `config.write` | sim (`mcp.adminWrites`) |
| `admin_schema_patch` | altera um elemento do `lambdaORM.yaml` (`set`, `add`, `remove`, `rename`), mantendo o resto | `domain.write`, `infrastructure.write`, `application.write`, `config.write` | sim (`mcp.adminWrites`) |
| `admin_references` | onde um elemento do esquema é nomeado (antes de renomeá-lo ou removê-lo) | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |
| `admin_variables` | as variáveis de um esquema e se têm valor, nunca seus valores | `infrastructure.read` |  |
| `admin_variables_set` | define e remove variáveis de um esquema, e o recarrega | `infrastructure.write` | sim (`mcp.adminWrites`) |
| `admin_files` | os arquivos do workspace de um esquema, em uma pasta | `state.read`, `sourceCode.read` |  |
| `admin_file_content` | o texto de um arquivo do workspace | `state.read`, `sourceCode.read` |  |
| `admin_commands` | os comandos de um esquema (`fetch`, `push`, `migrate`, `seed`…) e quais a credencial pode rodar | `ddl`, `config.read` |  |
| `admin_command_preview` | o que um comando rodaria nos bancos: suas sentenças, e um `previewId` para rodar exatamente isso | `ddl`, `config.read` |  |
| `admin_command_run` | roda um comando; um que altera os bancos roda só o que sua prévia mostrou | `ddl`, `destructive`, `config.write`, `write` | sim (`mcp.adminWrites`) |
| `admin_jobs` | os jobs dos comandos de um esquema | `ddl`, `config.read` |  |
| `admin_job` | o estado e o resultado de um job | `ddl`, `config.read` |  |
| `admin_build` | gera o código do domínio para uma linguagem: seu modelo e seus repositórios | `sourceCode.read` |  |
| `admin_structure` | as tabelas ou coleções dos sources, como estão nos bancos | `infrastructure.read` |  |
| `admin_sources_check` | abre uma conexão de cada source: quais abriram, em quantos ms, e por que não | `infrastructure.read` |  |
| `admin_connection_test` | testa uma conexão que ainda não foi salva: abre-a uma vez e a fecha | `infrastructure.write` | sim (`mcp.adminWrites`) |
| `admin_validate` | valida o texto de um `lambdaORM.yaml` sem escrevê-lo: seus erros e avisos | `config.read` |  |
| `admin_expressions` | a linguagem das expressões: suas funções, operadores e tipos | toda credencial |  |
| `admin_expression_check` | verifica se uma expressão é válida e usa só as variáveis do seu contexto | toda credencial |  |
