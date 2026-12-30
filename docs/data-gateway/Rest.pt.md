# API REST {#rest-api}

O transporte `http` ([Transportes](Transports.md#http)) expõe todas as operações do λORM sobre um esquema como REST, com JSON
na entrada e na saída: a forma de entrada para uma aplicação em qualquer linguagem, ou para uma ferramenta que fala
HTTP. O gateway serve seu documento OpenAPI 3 em `/openapi.json` e o Swagger UI, para ler e testar cada método, em
`/doc` (e `/api-docs`).

## Rotas {#routes}

Os exemplos usam um gateway em `http://localhost:8080` com uma API key. Os métodos de cada esquema ficam sob sua rota:

| Gateway | Esquema `iot/v1` | Esquema único na raiz |
| --- | --- | --- |
| `http://localhost:8080` | `http://localhost:8080/iot/v1/execute` | `http://localhost:8080/execute` |

Com `transports.http.basePath: /data-gateway`, todas as rotas ficam sob ele: `/data-gateway/iot/v1/execute`.

- Toda requisição precisa da credencial, exceto `/ping`, `/health`, `/metrics` e `/version` (na raiz e sob cada
  esquema), `/schemas`, `/transports` e a documentação (`/openapi.json`, `/doc`, `/api-docs`). A forma de enviá-la
  depende da [autenticação](Security.md):
  `X-Api-Key: <key>`, `Authorization: Bearer <token>` ou `Authorization: Basic <base64>`.
- `?format=beautiful` indenta o JSON da resposta.
- `data` (os parâmetros de uma consulta) e `options` (por exemplo `{ "stage": "default" }`) são objetos JSON; texto JSON
  (`"data": "{\"id\": 10}"`) também é aceito.
- Um erro responde com um status e `{ "error", "code"?, "message" }` ([Erros](Security.md#errors)).
- Uma resposta a partir de `server.compression.threshold` (8 KB) vai comprimida quando a requisição
  envia `Accept-Encoding` (`br`, senão `gzip`); `curl --compressed` a pede.
- Uma consulta com um nome que o esquema não tem responde `400` com os nomes mais próximos, na mensagem (`nam is
  neither a property nor a relation of Areas; did you mean name?`) e como dados: `"suggestions": [{ "name": "nam", "didYouMean": ["name"] }]`.
- Uma rota que não existe responde `404` em JSON, com as rotas mais próximas na mensagem.

## Métodos do gateway {#gateway-methods}

| Método | Rota | Responde | Credencial |
| --- | --- | --- | --- |
| `GET` | `/ping` | `{ "message": "pong", "time" }` | não |
| `GET` | `/health` | `{ "message", "time", "uptime", "schemas" }`: `OK` quando todos os esquemas estão `ready`, `DEGRADED` caso contrário; sempre `200` enquanto o gateway responde | não |
| `GET` | `/metrics` | as métricas de todos os workers, em texto do Prometheus | não |
| `GET` | `/version` | `{ "version" }`, a versão do gateway | não |
| `GET` | `/schemas` | cada esquema com seu estado | não |
| `GET` | `/transports` | os transportes do gateway: porta, base path, como se alcança um esquema, seu documento ([Transportes](Transports.md#http)) | não |
| `GET` | `/openapi.json` | o documento OpenAPI 3 | não |

Com um único esquema na raiz, as rotas dele (abaixo) tomam o lugar de `/ping`, `/health` e `/version`, e `/whoami`
também fica na raiz.

```sh
curl http://localhost:8080/schemas
```

```json
[
  { "path": "iot/v1", "status": "ready", "since": "2026-11-18T13:35:56.407Z", "restarts": 0 },
  { "path": "iot/v2", "status": "error", "reason": "connect ECONNREFUSED 10.0.0.5:5432", "since": "…", "restarts": 3 }
]
```

Os estados são `starting`, `ready`, `error` e `restarting`; `reason` diz por que um esquema não está `ready`, e
`pending` por que uma nova versão do seu workspace não iniciou enquanto a última continua servindo
([Administração](Admin.md#workspaces-in-the-volume)).

## Estado de um esquema {#state-of-a-schema}

Sob a rota de cada esquema (`/iot/v1/…`), estes respondem apenas sobre aquele esquema:

| Método | Rota | Responde |
| --- | --- | --- |
| `GET` | `/{schema}/ping` | `200` se o esquema está `ready`, `503` caso contrário |
| `GET` | `/{schema}/health` | `{ "message": "OK", "time", "uptime" }`; `503` se o esquema não está `ready` |
| `GET` | `/{schema}/metrics` | as métricas desse esquema |
| `GET` | `/{schema}/version` | `{ "version" }`, a versão do gateway (a versão do esquema é `GET /{schema}/schema/version`) |
| `GET` | `/{schema}/whoami` | o usuário com a autenticação desse esquema e se o esquema tem scripts habilitados; seu papel do λORM aqui e seu stage (`view`, `stage`), todos os papéis e stages que pode escolher (`views`, `stages`), suas ações (`permissions`), o que lê e escreve por entidade (`access`) e seu `maxRows` (precisa da credencial) |

```sh
curl http://localhost:8080/iot/v1/whoami -H "X-Api-Key: $KEY"
```

```json
{ "name": "ana", "permissions": ["read"], "view": "shop.reporter", "views": ["shop.reporter", "shop.tenant"],
  "stage": "reporting", "stages": ["reporting"], "roles": ["iot/v1.shop.reporter"],
  "access": { "Customers": { "read": true, "write": false } }, "maxRows": 5, "schema": "iot/v1", "scripts": true }
```

`options.view` e `options.stage` de um pedido escolhem entre eles ([o papel e o stage de uma
requisição](Security.md#choice)): um stage que seu papel não tem é `403`; uma `view` que não é um dos seus papéis não
muda nada. Sem um papel no esquema, `refused` diz por quê.

O segredo da credencial nunca é retornado.

## Métodos de consulta {#query-methods}

### execute {#execute}

`POST /{schema}/execute` executa uma consulta. O corpo é `{ query, data?, options? }`.

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => p.details)", "data": {"customerId": "CENTC"}}'
```

```json
[
  {
    "id": 12,
    "customerId": "CENTC",
    "orderDate": "1996-07-18T00:00:00.000Z",
    "details": [
      { "orderId": 12, "productId": 21, "unitPrice": 8, "quantity": 10 },
      { "orderId": 12, "productId": 37, "unitPrice": 20.8, "quantity": 1 }
    ]
  }
]
```

- Um select responde as linhas; `update` e `delete` respondem o número de linhas afetadas (`0` quando nada corresponde);
  `insert` responde os dados inseridos.
- A resposta de uma leitura tem um `ETag` (e `Cache-Control: private, no-cache`); uma requisição
  com o mesmo `If-None-Match` é respondida `304` sem corpo. Também `POST /queries/{name}`. Com o
  [cache](Configuration.md#cache), uma leitura repetida não chega ao banco.
- Ainda não disponível (`501`): uma escrita que [aguarda uma pessoa](Security.md#approvals) responde `202` com sua aprovação;
  `GET /{schema}/approvals/{id}` diz o estado.
- O que o [papel do λORM](Security.md#views) do usuário não escreve (ou não lê) é recusado com `403` antes de chegar
  ao banco de dados, com tudo o que falta (`"reader" may not write Orders (shop.reader, stage default)`); uma linha fora
  do seu `writeExp` é um `403 AuthorizationError` do λORM.
- **Uma leitura não responde as propriedades cujo valor é `null`, `""` ou `[]`** (nem nas linhas
  dos seus includes). As opções as mantêm, em todos os transportes e nos [clientes](../clients/index.md):

| Opção | Mantém |
| --- | --- |
| `includeNull: true` | as propriedades que são `null` |
| `includeEmpty: true` | as propriedades que são `""` ou `[]` (um include sem linhas) |

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Customers.map(p => ({ id: p.id, region: p.region }))", "options": {"includeNull": true}}'
```

Outras dizem como ela é executada:

| `options` | O que faz |
| --- | --- |
| `maxRows` | uma leitura dá no máximo estas linhas; uma a mais é um erro |
| `maxTotalRows` | uma leitura traz no máximo estas linhas, com as dos seus includes; uma a mais é um erro |
| `includeCacheSize` | quantos filhos dos includes de um uma leitura guarda, para não lê-los de novo (200 000; `0`, nenhum) |
| `maxConnections`, `maxConnectionsPerSource` | quantas conexões a consulta toma ao mesmo tempo, ao todo e de cada source; com mais, seus includes são lidos em paralelo. Sem elas, as que os pools têm livres |
| `transactional` | `true` em uma transação, `false` sem ela (cada sentença faz commit sozinha). Sem ela, o λORM decide: uma escrita de um agregado e um script, sim; uma leitura, não |
| `chunkSize`, `tryAllCan` | as linhas de cada lote de uma operação em massa; continuar quando uma sentença falha |
| `timeout`, `maxIterations`, `rollback` | de um [script](#script): quando ele para (ms), seus laços ao todo, e se o que fez é desfeito quando ele dá seu valor |

Chegam ao λORM como o cliente as envia, e o [cache](Configuration.md#cache) as distingue. As outras opções também, mas
as que o gateway decide: `view` e `stage` entre as do papel, `context` (só as
[chaves que o esquema declara](Security.md#context)), `maxRows` até o do papel, `actor`.

**O `maxRows` do papel vale para toda leitura** (antes, só entre fontes): o banco de dados traz no máximo
`maxRows + 1` linhas, e uma a mais é `422 TooManyRowsError`, nunca um corte em silêncio. Peça uma página
(`.page(1, n)`), ou leia-a [em streaming](#streaming).

```json
{ "error": "TooManyRowsError", "message": "…", "details": { "entity": "Orders", "maxRows": 5000 } }
```

Um resultado maior que o `maxBytes` do [papel](Security.md#roles) é `413 ResponseTooLargeError`. Um limite para todo o gateway
(`server.maxResponseBytes`) ainda não está disponível.

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.update(p => ({ freight: freight })).filter(p => p.id == id)", "data": {"id": 10248, "freight": 40}}'
```

```json
1
```

### Streaming {#streaming}

`POST /{schema}/execute` responde uma leitura em streaming quando a requisição leva `Accept: application/x-ndjson`: uma
linha do resultado por linha, conforme o λORM as lê (um cursor do banco de dados em PostgreSQL, MySQL e MongoDB), e uma
última linha que diz como terminou. O gateway nunca guarda o resultado inteiro, e o cliente pode usar cada linha
conforme chega.

```sh
curl -N -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -H "Accept: application/x-ndjson" \
  -d '{"query": "Products.map(p => ({ id: p.id, name: p.name })).sort(p => p.id)", "options": {"batchSize": 500}}'
```

```
{"id":1,"name":"Chai"}
{"id":2,"name":"Chang"}
…
{"@end":{"rows":77}}
```

- O corpo e as opções são os de `execute`, com o mesmo papel, stage e contexto. `options.batchSize` (1–10 000; o padrão
  do λORM é 1 000) é o tamanho dos lotes; o próximo é lido quando o cliente pegou o anterior, assim um cliente lento não
  enche a memória do gateway.
- **A última linha** é `{"@end":{"rows":n}}` quando terminou bem. Um erro antes da primeira linha é a resposta de
  sempre (seu status e seu JSON); depois, o status já foi `200`, então o erro é a última linha,
  `{"@error":{"error":"TooManyRowsError","message":"…","details":{…},"status":422}}`. Um stream sem `@end` não está
  completo.
- **Só uma leitura de uma fonte:** uma escrita, ou uma consulta que o λORM resolve em memória (entre fontes, uma
  transformação), é `422 StreamNotSupportedError`: execute-a sem o cabeçalho.
- O `maxRows` do papel vale (seu erro é a última linha). Nunca passa pelo [cache](Configuration.md#cache) e não tem
  `ETag` (`Cache-Control: no-store`).
- Comprimido lote a lote com `Accept-Encoding` (`br`, `gzip`). Um cliente que fecha a conexão o interrompe: o λORM fecha
  seu cursor.
- Por [WebSocket](WebSocket.md#streaming), `query.stream` e `query.cancel`. O MCP não faz streaming.

### Para arquivos de um storage {#exports}

(9.48.0) `POST /{schema}/exports` roda uma consulta que só seleciona e deixa as suas linhas em arquivos de um
[storage](Configuration.md#storages): é o gateway que os grava, e eles não passam por quem pede. Precisa de `read`, como a
consulta, e da ação `export`.

```json
{ "query": "Orders.include(p => p.details)", "data": {}, "options": { "stage": "default" },
  "to": { "storage": "archive", "path": "daily", "folder": "monthly" },
  "name": "Orders_20261228-101500", "split": { "rows": 100000 },
  "compression": "zstd", "encrypt": true }
```

- `to`: um storage e, opcionais, um dos seus paths e uma pasta dentro. Os arquivos vão para
  `<path>/<folder>/<rota>/exports`.
- `split`, opcional: um arquivo novo a cada tantas `rows` ou `bytes` (antes de comprimi-los). Um arquivo nunca tem mais de
  128 MB antes de ser comprimido: o que passa disso continua em outro.
- `compression` e `encrypt`, opcionais: sem eles, como dizem o storage e o seu path. Um que exige criptografia recusa
  `encrypt: false` (`409`).
- Os arquivos são [JSON Lines](https://jsonlines.org/): `Orders_20261228-101500-1a2b3c4d_1.jsonl.zst.age`. O gateway
  acrescenta oito caracteres ao nome, para que um nunca sobrescreva outro; `.gz` ou `.zst` quando comprimido e `.age`
  quando criptografado. Um criptografado é aberto com `age` ou `rage` e a chave privada. Não são assinados.

Responde o andamento em NDJSON, um evento por linha: `{"@start":{"id":…}}`, `{"@progress":{"rows":…,"files":…}}` e, no
fim, `{"@end":{…}}` com `place`, `files`, `rows`, `bytes`, `stopped`, `compression`, `encrypted` e `elapsedMs`; ou
`{"@error":{…}}`, cujo `saved` diz o que ficou gravado. `POST /{schema}/exports/{id}/stop` o termina mantendo as linhas
gravadas, e fechar a conexão também.

`GET /{schema}/exports`: os storages para onde pode ir, com os seus paths, a sua criptografia e a sua compressão, nunca
onde estão.

### O trace de uma execução {#trace}

Com `options.trace: true`, o `execute` também dá o que o λORM fez para a consulta: uma árvore de
spans com os seus tempos. É para quem roda a consulta (a IDE, um desenvolvedor olhando uma consulta lenta ou errada),
não para um coletor: não precisa de `observability`. Sem `options.trace` nada muda, e não custa nada.

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.include(p => p.details)", "options": {"trace": true}}'
```

```json
{
  "result": [ { "id": 10248, "customerId": "VINET", "details": [ "…" ] } ],
  "trace": [
    { "id": 1, "name": "execute", "startMs": 0, "durationMs": 12.4, "attributes": { "expression": "Orders.include(p => p.details)", "stage": "default", "rows": 830 } },
    { "id": 2, "parent": 1, "name": "compile", "startMs": 0.1, "durationMs": 0.3, "attributes": { "cacheHit": true, "entity": "Orders", "action": "select" } },
    { "id": 3, "parent": 1, "name": "sentence", "startMs": 0.6, "durationMs": 11.7, "attributes": { "entity": "Orders", "action": "select", "source": "default", "dialect": "PostgreSQL", "sentence": "SELECT o.OrderID AS \"id\", … FROM Orders o ", "rows": 830 } },
    { "id": 4, "parent": 3, "name": "connection", "startMs": 0.6, "durationMs": 0.3, "attributes": { "source": "default" } },
    { "id": 5, "parent": 3, "name": "includes", "startMs": 6.1, "durationMs": 6.2, "attributes": { "includes": ["details"], "parents": 830, "mode": "sequential" } },
    { "id": 6, "parent": 5, "name": "sentence", "startMs": 6.2, "durationMs": 5.9, "attributes": { "entity": "Orders.details", "action": "select", "source": "default", "dialect": "PostgreSQL", "sentence": "SELECT o1.OrderID AS \"orderId\", … FROM \"Order Details\" o1  WHERE  o1.OrderID IN ($1) ", "parameters": { "LambdaOrmParentId": [10248, 10249, "…", "… 810 more"] }, "rows": 2155 } }
  ]
}
```

| Span | O quê | Atributos |
| --- | --- | --- |
| `execute` | a expressão (a raiz; uma dentro de outra quando o λORM roda uma consulta antes, entre sources) | `expression`, `stage`, `view`, `rows` (no seu fim), `stream` |
| `compile` | a sua compilação, ou a consulta compilada do cache | `cacheHit`, `entity`, `action` |
| `connection` | uma conexão tomada de um pool (o seu tempo é a espera) | `source`, `parallel` (uma a mais, para includes) |
| `sentence` | uma sentença enviada a uma source; o seu tempo inclui os seus includes | `entity`, `action`, `source`, `dialect`, `sentence`, `parameters`, `rows` |
| `includes` | os includes das linhas de um nível | `includes`, `parents`, `mode` (`spread`, `parallel`, `sequential`) |
| `transaction` | uma transação (uma escrita de um agregado, listeners) | `result` (`commit`) |
| `cursor`, `fetch` | o cursor de uma leitura em streaming e cada lote que ele busca | `cursor`, `size`, `rows` |

- Um span é `{ id, parent?, name, startMs, durationMs?, attributes, error? }`; `startMs` conta desde o início do
  trace. De uma lista longa de `parameters` (os ids de um include) vão só os 20 primeiros valores, e quantos mais há.
- **A árvore:** um span é filho daquele em que rodou. A `connection` que uma sentença toma e os seus `includes` são
  filhos dessa `sentence`; a sentença de cada include é filha dos seus `includes`; um `execute` pode estar dentro de
  outro (o λORM roda uma consulta antes, entre sources). Os spans vêm na ordem em que começaram.
- Um atributo sem valor não vai (`view` quando a consulta não tem); de um texto de `parameters` vão os seus 200
  primeiros caracteres.
- **Uma falha** é o erro de sempre, com o trace em `details.trace`.
- **Em streaming** (NDJSON), uma linha por evento entre as linhas, conforme acontece: `{"@trace":{"event":"start", …span}}`
  e `{"@trace":{"event":"end","id":…,"durationMs":…,"attributes":{…}}}`, depois `{"@end":…}`. A raiz é um `execute`
  com `stream: true`.
- Por [WebSocket](WebSocket.md#notifications), `query.execute` responde `{ result, trace }`, e `query.stream` envia os
  eventos como notificações `query.trace` entre os `query.rows`.
- A IDE tem uma caixa **trace** ao lado de executar, e uma aba **trace** com os spans como árvore, ao vivo enquanto
  uma leitura em streaming roda ([Trace](../ide/Trace.md)).

### plan {#plan}

`POST /{schema}/plan` responde como a consulta é executada: o dialeto, a fonte e a sentença de cada parte, sem
executá-la. Corpo `{ query, options? }`.

```sh
curl -X POST http://localhost:8080/plan -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => p.details)"}'
```

```json
{
  "entity": "Orders",
  "dialect": "PostgreSQL",
  "source": "default",
  "sentence": "SELECT o.OrderID AS \"id\", o.CustomerID AS \"customerId\", o.OrderDate AS \"orderDate\", o.OrderID AS \"__id\" FROM Orders o  WHERE o.CustomerID = $1 ",
  "children": [
    {
      "entity": "Orders.details",
      "dialect": "PostgreSQL",
      "source": "default",
      "sentence": "SELECT o1.OrderID AS \"orderId\", o1.ProductID AS \"productId\", o1.UnitPrice AS \"unitPrice\", o1.Quantity AS \"quantity\", o1.OrderID AS \"LambdaOrmParentId\" FROM \"Order Details\" o1  WHERE  o1.OrderID IN ($1) "
    }
  ]
}
```

| Campo | O quê |
| --- | --- |
| `entity` | a entidade da sentença: a raiz, ou a entidade de um include (`Orders.details`, `Customers`) |
| `dialect` | o dialeto da sua fonte (`PostgreSQL`, `MySQL`, `MongoDB`…) |
| `source` | a fonte em que roda, no stage das opções |
| `sentence` | o SQL (ou o pipeline do MongoDB) que envia, com os seus parâmetros como `$1`, `?`…; a de um include lê os ids dos seus pais (`IN ($1)`) |
| `children` | um plano por include, na ordem da consulta; não vem quando não há includes |
| `inMemory` | na raiz: os passos que o λORM roda em memória depois das sentenças, os de uma consulta entre fontes ou de uma transformação (`["map", "sort"]`); não vem quando tudo roda nas fontes |

Precisa de `read`. Tudo o que o λORM faz com cada campo, mapping e filtro está em [metadata](#metadata); a
[IDE](../ide/Plan.md) desenha os dois.

### model {#model}

`POST /{schema}/model` responde o formato do resultado: suas propriedades e seus tipos.

```json
[
  { "name": "id", "type": "integer" },
  { "name": "customerId", "type": "string" },
  { "name": "orderDate", "type": "dateTime" },
  { "name": "details", "type": "Orders.details[]", "children": [
    { "name": "orderId", "type": "integer" },
    { "name": "productId", "type": "integer" },
    { "name": "unitPrice", "type": "decimal" },
    { "name": "quantity", "type": "decimal" }
  ] }
]
```

### parameters {#parameters}

`POST /{schema}/parameters` responde as variáveis que a consulta usa, que vão em `data`. Se falta uma em `data`, a consulta é um `400` ([As variáveis e os dados](../queries/Query-Language.md#variables)).

```json
[ { "name": "customerId", "type": "string" } ]
```

### constraints {#constraints}

`POST /{schema}/constraints` responde as restrições que se aplicam às entidades da consulta.

```json
{ "entity": "Orders", "constraints": [], "children": [ { "entity": "Orders.details", "constraints": [] } ] }
```

### metadata {#metadata}

`POST /{schema}/metadata` responde tudo o que o λORM faz com uma consulta, uma leitura ou uma escrita, sem executá-la.
Corpo `{ query, options? }`: é resolvida com o `stage` e a `view` da requisição. Cada sentença (a raiz, e cada include
em `children`) tem a sua ação (`select`, `insert`, …), entidade, colunas, parâmetros e restrições, e:

| Campo | O quê |
| --- | --- |
| `stage`, `view` | o stage e a view com que foi resolvida |
| `source` | `{ name, dialect, mapping }`: a source à qual a sentença vai nesse stage |
| `mapping` | `{ name, entity, table, dbSchema }`: a tabela ou coleção da entidade |
| `sentence` | o SQL ou o pipeline, o texto que o `plan` dá |
| `relation` | num include: a relação pela qual é lido |
| `clauses` | cada cláusula em ordem, `{ name, pos, expression, resolved }`: como escrita, e depois das expressões do mapping e da view e dos filtros acrescentados |
| `filters` | os filtros que o λORM acrescentou, cada um com a sua `origin` (`entity.readFilter`, `entity.writeFilter`, `view.filter`, `view.readFilter`, `view.writeFilter`, `role.writeFilter`, `context`) |
| `fields` | como cada campo é lido ou escrito: a sua `property`, `column`, `dbType`, `pii`, `readMappingExp`, `readExp`, `viewReadExp` (a máscara da view), `writeExp`, `default`, `resolved` |
| `context` | as chaves do contexto de que a consulta precisa |
| `inMemory` | na raiz: o que roda em memória (uma transformação, uma consulta entre sources) |

```yaml
entity: Orders
clause: select
stage: default
view: customer
source: { name: Postgres, dialect: PostgreSQL, mapping: default }
mapping: { name: default, entity: Orders, table: orders, dbSchema: public }
sentence: SELECT o.OrderID AS "id", … FROM orders o … WHERE (o.CustomerID = $1) AND …
clauses:
  - name: filter
    expression: o => o.customerId == customerId
    resolved: o => o.customerId == customerId && o.customerId == context.customerId
filters:
  - { origin: view.filter, expression: o => o.customerId == context.customerId }
fields:
  - { name: phone, property: Customers.phone, column: Phone, pii: phone, viewReadExp: mask(phone), resolved: mask(o.customer.phone) }
```

Precisa da ação **`metadata.read`** do papel ([Ações](Security.md#permissions)), não de `read`: diz como cada dado é
guardado e protegido. `plan`, `model`, `parameters` e `constraints` continuam com `read`. Um campo que não se pode
saber (um esquema sem sources) não vem; não é um erro.

### script {#script}

`POST /{schema}/script` executa um [script](../usage/Script.md): várias consultas e lógica em uma só transação. Corpo
`{ script, data?, options? }`. Ele precisa de `scripts.enabled` (caso contrário, `403`) e da permissão `script`; os limites de
`scripts` se aplicam (`maxLength`, `timeoutMs`, `maxIterations`).

```sh
curl -X POST http://localhost:8080/script -H "X-Api-Key: $KEY" -H "Content-Type: application/json" -d '{
  "script": "order = orm.execute(\"Orders.filter(p => p.id == id)\", { id: id }); if (order.length() == 0) { throw { status: 404, message: \"order not found\" }; } order[0]",
  "data": { "id": 10248 }
}'
```

Um script pode escolher o status da resposta com `throw { status, message }`.

### call {#call}

`POST /{schema}/call/{name}` chama um procedimento ou uma função do banco que o esquema declara ([`domain.procedures`](../schema/SchemaDefinition-Domain.md#procedure)), pelo
seu nome no domínio. Corpo `{ parameters?, options? }`: os parâmetros por nome, ou uma lista na ordem em que o esquema os
declara. Precisa da ação `call`.

```sh
curl -X POST http://localhost:8080/call/countCustomers -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{ "parameters": { "country": "Germany" } }'
# {"out":{"total":2},"outList":[null,2],"rows":[]}
```

Responde os parâmetros de saída por nome (`out`) e por posição (`outList`), as linhas (`rows`) e o valor (`value`) de uma
função.

### Transações interativas {#transactions}

Várias requisições em uma só [transação](../usage/Transaction.md): cada `execute` ou `script` dela leva o seu `id` no
cabeçalho `X-Data-Gateway-Transaction`. Precisam de `transactions.enabled` (caso contrário, `403`) e da ação `transaction`.

| Método | Rota | O que faz |
| --- | --- | --- |
| `POST` | `/{schema}/transactions` | inicia uma: `{ stage?, view? }` → `{ id, stage, view, expiresAt }` |
| `POST` | `/{schema}/transactions/{id}/commit` | confirma o que foi feito nela |
| `POST` | `/{schema}/transactions/{id}/rollback` | desfaz |

Uma sentença de cada vez: outra enquanto isso é `409 TransactionBusyError`. Abertas demais é
`429 TooManyTransactionsError`, e uma que terminou, expirou ou é de outro usuário, `404`. Os limites estão na
[configuração](Configuration.md#reference).

### execute-queued {#execute-queued}

!!! note "Nota"
    Ainda não disponível: o gateway responde `501`. O que segue descreve como deve funcionar ([Ainda não disponível](Comparison.md#not-yet)).

`POST /{schema}/execute-queued` executa uma consulta em segundo plano e envia seu resultado a um tópico do Kafka, em lotes. Ele
responde imediatamente o id da execução, como uma string JSON (`"…"`); as mensagens levam as chaves `<queueId>-<chunk>`. Corpo
`{ topic, query, data?, chunk?, options? }`. Ele precisa da permissão `queue` (e de `write` se a consulta grava) e de uma
`infrastructure.queue` no `lambdaORM.yaml` do esquema.

```sh
curl -X POST http://localhost:8080/execute-queued -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Countries.map(p => [p.iso3, p.name])", "topic": "countries", "chunk": 1000}'
```

A fila de um esquema é configurada em seu `lambdaORM.yaml` (`config` é a configuração do [kafkajs](https://kafka.js.org/docs/configuration)),
onde também podem ser declarados consumidores:

```yaml
infrastructure:
  queue:
    config: $QUEUE_CONFIG
    consumers:
      - name: syncInsights
        config: { groupId: group1 }
        subscribe: { topic: insights-sync, fromBeginning: true }
        execute: orm.execute(message.query, message.data, { stage: "insights" })
```

Pela [API WebSocket](WebSocket.md), `query.executeQueued` com `notify: true` também avisa a conexão quando a
execução termina.

### Consultas nomeadas {#named-queries}

As consultas dos [projetos da aplicação](../schema/SchemaDefinition-Application.md#queries)
(`type: query`) são servidas pelo seu nome: um cliente (ou um agente) usa uma consulta curada em vez de escrever a sua,
e nunca vê seu texto.

```yaml
# projects/northwind.yaml (application.projects of the lambdaORM.yaml)
name: Northwind
content:
  - name: customersOf
    type: query
    signature: Northwind.customersOf(country:string)
    description: the customers of a country, by their id
    body: Customers.filter(p => p.country == country).map(p => [p.id, p.city]).sort(p => p.id)
```

```sh
curl http://localhost:8080/queries -H "X-Api-Key: $KEY"
# [{ "name": "Northwind.customersOf", "description": "…", "parameters": [{ "name": "country", "type": "string" }],
#    "model": [{ "name": "id", "type": "string" }, { "name": "city", "type": "string" }],
#    "signature": "Northwind.customersOf(country:string)", "entity": "Customers", "writes": false, "reads": ["Customers"] }]
curl -X POST http://localhost:8080/queries/Northwind.customersOf -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{ "data": { "country": "Germany" } }'
```

- **Seu nome** é o que diz sua `signature`, `[namespace.]name` (λORM 7): `Northwind.customersOf`. Uma consulta
  sem assinatura, ou com uma sem namespace, é global: `customersOf`. O namespace é livre (não precisa ser o projeto), e
  um nome está uma só vez na aplicação. Na 7.x era sempre `<project>.<query>`; antes da 7.0.0, as consultas eram
  `application.queries`.
- `GET /queries` dá, para cada uma, seus `parameters`, o `model` de suas linhas, se ela grava (`writes`) e o que
  lê (`reads`); também sua `signature` e a `entity` de suas linhas (aquela da qual seu corpo parte).
- No [papel de quem chama](Security.md#views): uma consulta que usa o que seu papel não tem não lhe é listada, e
  suas linhas são as do seu papel.
- Executa como `execute`: uma consulta que grava precisa de `write`, e a [auditoria](Security.md#audit) informa seu `name`.
- Seus limites são os do seu [papel](Security.md#roles) e os do gateway. Limites próprios (`orm.schemas[].queries`) ainda não estão
  disponíveis: o gateway avisa sobre eles ao iniciar e os ignora.
- Por [WebSocket](WebSocket.md#methods), `queries.list` e `queries.execute`; por [MCP](Mcp.md#named-queries), uma
  ferramenta `query_[<namespace>__]<query>` cada (`query_Northwind__customersOf`: o nome de uma ferramenta não tem
  ponto).
- Os scripts dos projetos (`type: script`) são salvos e testados pela [administração](Admin.md#projects), mas
  REST, WebSocket e MCP ainda não os servem.

### Arquivos {#files}

As propriedades que guardam [arquivos](Configuration.md#files): URLs assinadas para o armazenamento
(S3 com SigV4, Azure Blob com uma SAS), nunca os bytes.

```sh
curl http://localhost:8080/files -H "X-Api-Key: $KEY"
curl -X POST http://localhost:8080/files/Products/photo/upload -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{ "name": "chai.png", "type": "image/png", "size": 48213 }'
# { "key": "products/Products/photo/0b1e….png", "url": "https://…", "method": "PUT", "headers": { … }, "expiresAt": "…" }
curl -X PUT "<url>" -H "Content-Type: image/png" --data-binary @chai.png
curl "http://localhost:8080/files/Products/photo/url?key=products/Products/photo/0b1e….png" -H "X-Api-Key: $KEY"
```

- Enviar precisa de `write` e fica dentro dos `types` e do `maxBytes` do armazenamento; a chave é feita pelo gateway
  (ninguém sobrescreve o arquivo de outro). Depois, a chave vai na linha com um `update`.
- Uma URL de leitura só é assinada para uma chave que uma linha da [papel](Security.md#views) de quem pede guarda; uma
  propriedade que o seu papel não tem é `403`.
- Um tipo fora dos `types` do armazenamento é `415 FileTypeError`; um tamanho acima do seu `maxBytes`,
  `413 FileTooLargeError`.

## Métodos do esquema {#schema-methods}

O modelo do esquema. Eles precisam de `read`. As conexões das fontes nunca são retornadas.

| Método | Rota | Responde |
| --- | --- | --- |
| `GET` | `/{schema}/schema` | a versão e o domínio do esquema |
| `GET` | `/{schema}/schema/version` | a versão do esquema |
| `GET` | `/{schema}/domain` | o domínio: entidades (propriedades, relações, chaves, índices, restrições) e enums |
| `GET` | `/{schema}/entities` | as entidades |
| `GET` | `/{schema}/entities/{entity}` | uma entidade |
| `GET` | `/{schema}/enums` | os enums |
| `GET` | `/{schema}/enums/{enum}` | um enum |
| `GET` | `/{schema}/sources` | as fontes, com seu nome e dialeto |
| `GET` | `/{schema}/sources/{source}` | uma fonte |
| `GET` | `/{schema}/mappings` | os mapeamentos (entidades para tabelas e colunas) |
| `GET` | `/{schema}/mappings/{mapping}` | um mapeamento |
| `GET` | `/{schema}/mappings/{mapping}/{entity}` | o mapeamento de uma entidade |
| `GET` | `/{schema}/views` | as views |
| `GET` | `/{schema}/stages` | os stages, com suas fontes |
| `GET` | `/{schema}/stages/{stage}` | um stage |
| `GET` | `/{schema}/typings` | o domínio como declarações TypeScript (`text/plain`), para o autocompletar de um editor |
| `GET` | `/{schema}/search?q={texto}` | as entidades, propriedades e relações cujo nome contém o texto, compacto ([esquemas grandes](#large-schemas)) |
| `GET` | `/{schema}/describe?entities={A,B}` | algumas entidades em duas linhas cada uma, e os nomes que não conhece com os mais próximos |

```sh
curl http://localhost:8080/sources -H "X-Api-Key: $KEY"
```

```json
[ { "name": "catalog", "dialect": "PostgreSQL" }, { "name": "accounts", "dialect": "PostgreSQL" } ]
```

```sh
curl http://localhost:8080/entities/Categories -H "X-Api-Key: $KEY"
```

```json
{
  "name": "Categories",
  "primaryKey": ["id"],
  "uniqueKey": ["name"],
  "properties": [
    { "name": "id", "type": "integer", "required": true, "autoIncrement": true },
    { "name": "name", "type": "string", "length": 80, "required": true },
    { "name": "description", "type": "string", "length": 1000 }
  ],
  "relations": []
}
```

### Os backups de um source {#backups}

(9.45.0) Para onde o source diz: um [storage do gateway](Configuration.md#storages), `backup: { storage, path?, folder? }` (9.47.0), ou um destino
próprio, `backup: { type: file | ftp | s3, … }` (9.46.0; antes, só na sua conexão), com as chaves dos storages.

| Método | Rota | O que faz | Ações |
| --- | --- | --- | --- |
| `GET` | `/{schema}/sources/{source}/backups` | os backups, o último primeiro, para onde vão e as restaurações deste gateway | `backup` |
| `POST` | `/{schema}/sources/{source}/backups` | inicia um (`{ objects?, encrypt? }`) | `backup` |
| `GET` | `/{schema}/sources/{source}/backups/{id}` | o seu andamento | `backup` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/stop` | o para; o que terminou é mantido | `backup` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/resume` | continua a partir do último objeto completo (`{ identity? }`) | `backup` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/cancel` | o para e exclui o que gravou | `backup` |
| `DELETE` | `/{schema}/sources/{source}/backups/{id}` | exclui um | `backup`, `destructive` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/restore` | o restaura (`{ target?, replace?, objects?, identity?, unsigned? }`) | `restore`; com `replace` ou `unsigned`, `destructive` |
| `GET` | `/{schema}/sources/{source}/restores/{id}` | o andamento de uma restauração (`source`: o destino) | `backup` |
| `POST` | `/{schema}/sources/{source}/restores/{id}/cancel` | cancela uma restauração | `restore` |

- Iniciar, retomar e restaurar respondem **202** na hora, com o estado: `running`, `stopping`, `stopped`,
  `cancelling`, `cancelled`, `completed`, `failed`.
- **409**: o source já tem um backup ou uma restauração em andamento, o backup não está em um estado que o permita, ou o
  banco de dados já tem objetos do backup e `replace` não foi pedido. **400**: o source não tem backup (o seu dialeto), ou
  não diz para onde vão.
- Um backup retomado já não é de um mesmo instante: `consistent` é `false`.

#### Criptografia e assinatura {#backup-encryption}

(9.48.0) Com `encryption` no [storage ou no seu path](Configuration.md#storages), os backups são criptografados antes de
sair do gateway e assinados. `encrypt` ao iniciar um diz se ele é criptografado; sem ele, como diz o source
(`backup.encrypt`) ou, se ele não diz nada, como fazem o storage e o seu path. Sem criptografia, só é assinado; onde a
criptografia é obrigatória, `false` é recusado (409). Para restaurar um criptografado, `identity` é a sua chave privada: é
usada em memória, e não é guardada nem escrita no log. Use HTTPS.

**Cada backup diz com o que foi feito**, também na lista e sem abri-lo: `compression` (`{ algorithm, level }`),
`encrypted`, e `encryption`: o seu algoritmo e, em `keys`, o SHA256 de cada chave pública para a qual foi criptografado.
`lambdaorm backup-keys` mostra essa mesma referência ao lado de cada chave: a privada de qualquer uma delas o abre.
Nenhuma chave é escrita. Um feito por um gateway anterior à 9.48.0 é de gzip.

Também diz `by`, quem o pediu (o usuário ou a chave com que foi pedido, nunca o que a requisição diz), e `elapsedMs`,
quanto demorou sem as pausas entre pará-lo e retomá-lo. O nome fica à vista onde os backups são guardados.

`compression` ao iniciar um escolhe como é comprimido (`zstd`, ou `{ "algorithm": "zstd", "level": 9 }`); sem ela, como
diz o seu destino. É feita antes de criptografar.

A assinatura é verificada antes de tocar no banco de dados. Em um storage que assina, um backup sem assinatura só volta
com `unsigned: true` (precisa de `destructive`): uma restauração executa as sentenças que o backup traz. `encrypted` e
`signature` (`valid`, `invalid`, `untrusted`) estão no seu estado.

### Os backups de um stage {#stage-backups}

(9.45.0) Todos os seus sources de uma vez, cada um para o seu destino e com o mesmo id.

| Método | Rota | O que faz | Ações |
| --- | --- | --- | --- |
| `GET` | `/{schema}/stages/{stage}/backups` | os backups do stage, o último primeiro | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups` | inicia todos os seus sources em paralelo (`{ encrypt? }`, 202) | `backup` |
| `GET` | `/{schema}/stages/{stage}/backups/{id}` | o seu andamento: os totais, e cada source em `sources` | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups/{id}/stop` | para todos; o que cada um terminou é mantido | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups/{id}/resume` | continua os que não estão concluídos (`{ identity? }`, 202) | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups/{id}/cancel` | cancela todos: nada é mantido, nem o dos que já tinham terminado | `backup` |
| `DELETE` | `/{schema}/stages/{stage}/backups/{id}` | o exclui, de todos os seus sources | `backup`, `destructive` |

- **Todos iniciam ou nenhum inicia**: 400 se um não diz para onde vai, 409 se um está ocupado. Os
  sources sem backup (uma API) ficam em `skipped`.
- Está `completed` quando todos os sources estão. Se um falha, os outros continuam, e o stage pode ser retomado.
- Cada source é do seu próprio instante: não existe um comum a vários bancos de dados.
- Um source é restaurado sozinho, com o mesmo id: `POST /{schema}/sources/{source}/backups/{id}/restore`.

### Esquemas grandes {#large-schemas}

Com centenas de entidades, o domínio inteiro é demais para ler antes de escrever uma consulta. `/search` encontra
nomes por uma parte deles (`Products.cat` busca só em Products; sem correspondências, os nomes mais próximos) e
`/describe` dá algumas entidades em duas linhas cada uma. O MCP tem o mesmo em [`schema_search` e `schema_describe`](Mcp.md#large-schemas).

```sh
curl "http://localhost:8080/search?q=Products.cat" -H "X-Api-Key: $KEY"
```

```json
{ "matches": [ "Products.categoryId: integer", "Products.category → Categories" ] }
```

```sh
curl "http://localhost:8080/describe?entities=Categories,Categorie" -H "X-Api-Key: $KEY"
```

```json
{
  "entities": [ "- Categories: id: integer (pk, auto); name: string (required)\n  relations: products → Products[]" ],
  "notFound": [ { "name": "Categorie", "didYouMean": [ "Categories" ] } ]
}
```

## Métodos de stage {#stage-methods}

| Método | Rota | Responde | Permissão |
| --- | --- | --- | --- |
| `GET` | `/{schema}/stages/{stage}/exists` | `{ "exists": true }` quando o stage foi criado e seu arquivo de estado existe | `read` |
| `GET` | `/{schema}/stages/{stage}/export` | as linhas de todas as entidades do stage | `stage.export` |
| `POST` | `/{schema}/stages/{stage}/import` | importa linhas (o corpo é uma exportação) para as entidades do stage | `stage.import` |

```sh
curl http://localhost:8080/stages/default/export -H "X-Api-Key: $KEY" > data.json
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: $BACKEND_KEY" -H "Content-Type: application/json" -d @data.json
```

## Resumo {#summary}

| Operação | REST | [Ferramenta MCP](Mcp.md#tools) | [Método WebSocket](WebSocket.md#methods) | Permissão |
| --- | --- | --- | --- | --- |
| execute | `POST /execute` | `orm_execute` | `query.execute` | `read` (selects) / `write` |
| [streaming](#streaming) | `POST /execute` com `Accept: application/x-ndjson` | — | `query.stream`, `query.cancel` | `read` |
| script | `POST /script` | `orm_execute_script` | `query.script` | `script` |
| [procedimentos](#call) | `POST /call/{name}` | `orm_call` | `procedure.call` | `call` |
| [transações](#transactions) | `POST /transactions`, `…/{id}/commit`, `…/{id}/rollback` | `transaction_*` | `transaction.*` | `transaction` |
| execução enfileirada (ainda não disponível) | `POST /execute-queued` | `orm_execute_queued` | `query.executeQueued` | `queue` |
| plan | `POST /plan` | `orm_plan` | `query.plan` | `read` |
| metadata | `POST /metadata` | `orm_metadata` | `query.metadata` | `metadata.read` |
| model | `POST /model` | `orm_model` | `query.model` | `read` |
| parameters | `POST /parameters` | `orm_parameters` | `query.parameters` | `read` |
| constraints | `POST /constraints` | `orm_constraints` | `query.constraints` | `read` |
| [consultas nomeadas](#named-queries) | `GET /queries`, `POST /queries/{name}` | `query_[<namespace>__]<query>` | `queries.list`, `queries.execute` | `read` / `write` |
| [assinar](Changes.md#subscriptions) | `GET /subscribe` (SSE) | — | `subscribe.entity`, `subscribe.query`, `unsubscribe` | `read` |
| [uma aprovação](Security.md#approvals) (ainda não disponível) | `GET /approvals/{id}` | `approval_status` | `approvals.status` | `read` / `write` |
| [arquivos](#files) | `GET /files`, `POST /files/{Entity}/{property}/upload`, `GET /files/{Entity}/{property}/url` | — | `files.list`, `files.upload`, `files.url` | `read` / `write` |
| esquema | `GET /schema` | `schema_get` | `schema.schema` | `read` |
| versão do esquema | `GET /schema/version` | `schema_version` | `schema.version` | `read` |
| domínio | `GET /domain` | `schema_domain` | `schema.domain` | `read` |
| entidades | `GET /entities[/{entity}]` | `schema_entities` | `schema.entities`, `schema.entity` | `read` |
| enums | `GET /enums[/{enum}]` | `schema_enums` | `schema.enums`, `schema.enum` | `read` |
| backups | `/sources/{source}/backups…`, `/sources/{source}/restores…` | `backup_*` | `backups.*` | `backup`, `restore`, `destructive` |
| backups de um stage | `/stages/{stage}/backups…` | `stage_backup_*` | `stageBackups.*` | `backup`, `destructive` |
| fontes | `GET /sources[/{source}]` | `schema_sources` | `schema.sources`, `schema.source` | `read` |
| mapeamentos | `GET /mappings[/{mapping}[/{entity}]]` | `schema_mappings` | `schema.mappings`, `schema.mapping`, `schema.entityMapping` | `read` |
| views | `GET /views` | `schema_views` | `schema.views` | `read` |
| stages | `GET /stages[/{stage}]` | `schema_stages` | `schema.stages`, `schema.stage` | `read` |
| typings | `GET /typings` | — | `schema.typings` | `read` |
| search | `GET /search?q=` | `schema_search` | `schema.search` | `read` |
| describe | `GET /describe?entities=` | `schema_describe` | `schema.describe` | `read` |
| existência de stage | `GET /stages/{stage}/exists` | `stage_exists` | `stage.exists` | `read` |
| exportação de stage | `GET /stages/{stage}/export` | `stage_export` | `stage.export` | `stage.export` |
| importação de stage | `POST /stages/{stage}/import` | `stage_import` | `stage.import` | `stage.import` |
| versão | `GET /version` | `gateway_version` | `general.version` | — |
| saúde | `GET /health` | `gateway_health` | `general.health` | — |
| ping | `GET /ping` | — | `general.ping` | — |

## Administração {#administration}

No [transporte `management`](Transports.md#management) ([Administração](Admin.md)), sob `/admin`. Um workspace é nomeado pela sua rota em um segmento (`iot%2Fv1`; `~` a raiz). Cada leitura devolve sua versão (`ETag`); cada escrita diz qual altera (`If-Match`, ou o elemento como foi lido): outra versão é um `412` com o que há agora.

| Método | Rota | | Permissão |
| --- | --- | --- | --- |
| `GET` | `/admin` | `{ enabled, can }`: o que este usuário pode fazer | — |
| `GET` / `POST` | `/admin/workspaces` | os workspaces / um novo (`{ path, template?, copyOf?, name?, description?, text?, variables? }`: `text` seu `lambdaORM.yaml`, `variables` seu `.env`) | um `.read` de uma seção / `schema.admin` |
| `DELETE` | `/admin/workspaces/{route}?confirm={route}` | para `.trash` | `schema.admin` |
| `GET` / `PUT` / `PATCH` | `/admin/workspaces/{route}/schema` | o `lambdaORM.yaml`; substituído; um elemento alterado (`{ op, at, value?, to?, expected? }`), ou vários de uma vez (`{ patches: [ … ] }`: todos, ou nenhum). `?complete=true` dá completas as views que têm um arquivo próprio | um `.read` de uma seção (o arquivo inteiro, `config.read`) / `config.write`; um elemento, o `.write` da sua seção |
| `GET` / `PUT` | `/admin/workspaces/{route}/view-file?file=` | o arquivo de uma [view](../schema/Views.md#file) / substituído | `infrastructure.read` / `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/stages/{stage}/routing` | cada source de um stage, com sua condição e as entidades que leva | `infrastructure.read` |
| `GET` | `/admin/known-schemas[/{name}]` | os [produtos conhecidos](Admin.md#schema-wizard) | qualquer |
| `POST` | `/admin/schema-wizard/structure`, `…/preview`, `…/project` | as tabelas de um source, e o esquema com as escolhidas ([um source a partir de um banco de dados](Admin.md#schema-wizard)); nada é gravado | `infrastructure.write`, `config.write` |
| `POST` | `/admin/workspaces/{route}/references` | quem usa um elemento | o `.read` da sua seção |
| `POST` | `/admin/workspaces/{route}/sources/check` | abre uma conexão de cada source do esquema: qual abriu, em quanto tempo, e por que não (`{ stage?, sources?, timeout? }`) | `infrastructure.read` |
| `POST` | `/admin/workspaces/{route}/sources/test` | o mesmo para uma conexão que ainda não foi salva (`{ dialect, connection, name?, timeout? }`) | `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/structure?stage=`, `…/sources/{source}/structure?stage=` | as tabelas, colunas, chaves e relações que os bancos de um stage, ou de um source, têm agora; nada é gravado | `infrastructure.read` |
| `POST` | `/admin/workspaces/{route}/agents-view` | adiciona ao esquema a [view dos agentes](../ai/Roles.md); `added: false` quando já a tem | `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/sources/{source}/related` | o que é só de um source: as suas regras nos stages, as suas entidades, o seu mapping, e as views, os papéis e os projetos que não trabalham com mais nada; o que outros também usam é dito à parte | `infrastructure.read`, `domain.read`, `application.read` |
| `POST` | `/admin/workspaces/{route}/sources/{source}/remove` | remove um source, as suas regras nos stages, e o que for escolhido do que é só dele (`{ views?, projects?, entities?, mapping?, version? }`), em uma só gravação ou nada. As entidades levam consigo as suas views; os arquivos dos projetos são excluídos; 412 quando o esquema não é a `version` lida. Os bancos de dados não são tocados | `infrastructure.write`; `domain.write` para as entidades; `application.write` para os projetos |
| `POST` | `/admin/validate` | `{ text }` → `{ valid, issues }` | `config.read` |
| `GET` / `PUT` | `/admin/workspaces/{route}/variables` | as variáveis das conexões (nunca seu valor) / definidas ou removidas (`{ set?, remove? }`) | `infrastructure.read` / `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/files?dir=`, `…/files/content?path=` | os arquivos de `data/` e `src/` / o texto de um (nunca `.env`, `orm_state/` ou um oculto) | `state.read` (`data/`), `sourceCode.read` (`src/`) |
| `GET` / `POST` | `/admin/expressions`, `/admin/expressions/check` | a linguagem das expressões (3xpr) / uma expressão verificada (`{ expression, context? }`), para a condição de uma fonte de um stage | um `.read` de uma seção |
| `GET` / `PUT` | `/admin/session` | onde a IDE deste usuário estava (suas abas, o que estava expandido) / salvo | qualquer |
| `GET` / `PUT` / `POST` | `/admin/workbench`, `/admin/workbench/remove` | o que está salvo / salvo / removido | `read` / `workbench.write` |
| `GET` | `/admin/workspaces/{route}/commands` | os stages e o que pode ser executado | `read` |
| `POST` | `/admin/workspaces/{route}/commands/{command}/preview` | o que ele fará | o do comando |
| `POST` | `/admin/workspaces/{route}/commands/{command}` | executa-o (`{ stage?, previewId?, force?, save? }`) → um job | o do comando |
| `GET` | `/admin/workspaces/{route}/jobs[/{id}]` | os últimos jobs / um com seu resultado | `read` |
| `POST` / `GET` | `/admin/workspaces/{route}/build`, `…/build.zip` | o código do domínio em `src/` / como zip | `sourceCode.write` |

O [histórico de um esquema](Admin.md#history): `GET /admin/workspaces/{route}/history` (`since`, `target`, `kind`,
`limit`, `cursor`; `config.read`). Ainda não disponível: `GET …/files.zip?dir=` (uma pasta de `data/` ou `src/` como
zip) e `DELETE …/files?dir=src/…` (remove um código gerado).

Os [usuários e papéis](Admin.md#roles): `/admin/users`, `/admin/roles`, `/admin/schemas/{path}/roles`, `…/keys`,
`…/revert`, `/admin/changes`, `/admin/access`, `/admin/scopes` (`roles`) e `/admin/state` (`roles` ou `persist`); e de
uma sessão, `PUT /sessions/current/schemas/{schema}` ([Sessões](Transports.md#sessions)).

Os [settings](Admin.md#settings) do gateway: `/admin/settings…`, e os seus [storages](Admin.md#storages):
`/admin/storages…` (`settings`).

Os [projetos da aplicação](Admin.md#projects): `GET …/projects`, `GET` / `PUT …/projects/{name}` e
`…/project-file?file=` (o arquivo de um projeto; `config.read` / `config.write`), `POST …/projects` (um novo),
`POST` / `PUT …/project-elements` (um elemento adicionado ou substituído; uma função ou um script só se seus testes
passam, senão `422 FunctionTestsError`) e `POST …/function-tests` (`application.write`); o comando `test`. Também
`POST …/project-elements/rename` e `DELETE …/project-elements` (`{ project, folders?, name, to?, expected? }`:
`412` se mudou, `409` se o nome novo já existe).
