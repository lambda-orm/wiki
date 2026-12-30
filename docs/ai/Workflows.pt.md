# Trabalhar com um agente

O que uma pessoa faz na IDE, um agente faz com as tools: as mesmas permissões, as mesmas versões (um `412` quando outro
alterou o que ele altera) e o que salva aparece na hora na IDE. Estes são os trabalhos habituais, com o papel que cada
um precisa e as tools que usa. Peça em palavras; o agente encontra as tools.

## Antes de tudo

1. `gateway_whoami`: quem ele é, seus papéis e suas permissões no esquema.
2. `docs_read lambdaorm://guide/start`, que leva às outras: `guide/expressions` para as consultas, `guide/work` para o
   resto dos trabalhos.
3. `schema_search` / `schema_describe` para as entidades do trabalho; `model_get` para o `lambdaORM.yaml` inteiro.

## Responder uma pergunta com os dados

*"Quantos pedidos cada país teve no mês passado?"* — `agent-analyst`

- `schema_search "order"` → `schema_describe ["Orders", "Customers"]` → `orm_execute`
  `Orders.filter(p => p.orderDate >= from).map(p => ({ country: p.customer.country, orders: count(1) }))`, com
  `data: { from: "2026-11-01" }` (um agregado em `map` agrupa pelo resto: [Agrupamento](../queries/Grouping.md)).
- `orm_plan` mostra o SQL quando o resultado surpreende. Um resultado longo chega cortado em `mcp.maxRows`: paginar ou
  agregar.
- Os dados pessoais chegam mascarados; é para isso o papel.

## Avaliar um modelo

*"Revise o modelo de CRM e me diga o que está errado"* — `agent-developer` (lê), `agent-modeler` (para corrigir)

1. `model_review`: achados com seu lugar e sua gravidade — relações para entidades ou propriedades que não existem,
   entidades sem chave primária, enums vazios, propriedades sem descrição, textos sem `length`, dados pessoais não
   marcados (`piiUnmarked`).
2. `model_get` e `schema_describe` para olhar mais; `orm_execute` para ver os dados por trás de uma dúvida.
3. Um relatório: o que alterar e por quê. Com seu aval, `model_patch` de cada alteração (um elemento por vez, recusado
   se deixar o esquema inválido), `model_references` antes de renomear ou remover, `model_history` depois.

## Pôr os bancos em dia

*"Faça o push da alteração para o stage default"* — `agent-modeler`

1. `command_list`: os comandos e stages que pode rodar.
2. `command_preview { command: "push", stage: "default" }`: as sentenças, o que é destrutivo, um `previewId`.
3. Lê-las (ou pedir ao agente que as mostre); depois `command_run { command: "push", previewId }`, e `job_get` até
   terminar.
4. Uma prévia que perde dados (uma coluna removida, um `drop`) não pode rodar com um papel de agente: ele não tem
   `destructive`. Quem roda é uma pessoa, pela IDE ([Administração](../ide/Administration.md)).

Os outros comandos do mesmo jeito: `pull` / `introspect` para trazer ao modelo a estrutura dos bancos, `migrate`,
`seed`, `import`.

## Desenhar um diagrama

*"Faça um diagrama de Installations com suas relações na pasta ERP/Work orders"* — `agent-developer`

- `schema_describe` das entidades → `workbench_save`:

```json
{ "items": [ { "kind": "diagram", "name": "Installations", "folder": "ERP/Work orders",
               "entities": ["Installations", "Customers", "Locations", "WorkOrders"],
               "detail": "keys", "relationNames": true } ] }
```

- Sem posições a IDE o organiza ao abri-lo. `detail`: `all`, `keys`, `pk` ou `name`.

## Salvar uma consulta ou um script

*"Salve um script que feche as oportunidades vencidas"* — `agent-developer`

1. Testá-lo dentro de uma transação: `transaction_begin` → `orm_execute_script` com seu argumento `transaction` → olhar o
   resultado → `transaction_rollback`.
2. `workbench_save` `{ kind: "query", mode: "script", name, folder, script }` (uma consulta: `mode: "query"`, `query`,
   `data`).
3. Uma pessoa o abre na IDE e o roda.

## Adicionar uma consulta nomeada

*"Adicione uma consulta nomeada customersByCountry"* — `agent-developer`

- `orm_model` / `orm_parameters` / `orm_plan` para testá-la → `project_element_save` em um projeto → ela vira a tool
  `query_customersByCountry` (`query_<namespace>__customersByCountry` se a sua assinatura tem namespace), para este agente e qualquer outro com acesso, e uma rota REST para as
  aplicações. As funções são salvas com seus testes; `project_function_test` os roda.

## Ajustar uma consulta lenta

*"Por que a lista de dispositivos é lenta?"* — `agent-performance`

- `orm_plan` (as sentenças por source) e `orm_metadata`; o trace da requisição; `schema_mappings` e os índices da
  entidade → uma proposta (um índice, um mapping, um source) → `model_patch` → `command_preview` do `push` que cria o
  índice → `command_run`.

## Decidir o que os agentes veem

*"Marque os dados pessoais do domínio e faça o analista não ver os vetores"* — `agent-security`

- `model_agents_view` se o esquema não tem a view `agents` → `model_review` (`piiUnmarked`) → `model_patch` de cada
  propriedade (`pii: email`, `name`, `phone`, `id`…) → as propriedades a esconder, `exclude: true` na view `agents`
  ([Papéis](Roles.md#the-view-agents)).

## Boas práticas

- **Um agente, um papel, uma chave**; o menor papel que faz o trabalho. `agent-admin` só enquanto se monta tudo.
- **Peça primeiro um relatório**, depois uma alteração: "diga o que você mudaria" antes de "mude".
- **Leia a prévia** de cada comando antes que rode, e deixe `destructive` para as pessoas.
- **Acompanhe-o** em *Sessões* ([Sessões](Sessions.md)); corte-o desabilitando sua chave.
- **As chaves fora dos arquivos**: uma variável de ambiente no cliente (`${KEY}` no `.mcp.json`), um segredo na
  implantação do gateway.
- **Reconecte o cliente** (`/mcp` no Claude Code) depois de uma mudança do seu papel ou do gateway: a lista de tools é
  lida ao se conectar.
