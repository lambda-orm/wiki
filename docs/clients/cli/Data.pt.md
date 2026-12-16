# dgw: comandos de dados {#data}

Os comandos que executam consultas e leem o schema vão para a porta de dados do gateway (`--url`, veja
[a conexão](index.md#connection)), com a API key, o token ou o usuário do perfil ou do ambiente. Não precisam de uma
sessão de management.

| Comando | |
| --- | --- |
| [`execute <query>`](#execute) (`exec`, `x`) | executa uma consulta do λORM: suas linhas, ou o que uma escrita responde |
| [`stream <query>`](#stream) (`st`) | lê uma consulta em streaming, suas linhas à medida que o gateway as lê |
| [`query <name>`](#named) (`q`), [`queries`](#named) | executa uma consulta dos projetos do schema pelo nome; as que a credencial pode usar |
| [`script <script>`](#script) | executa um script do λORM em uma transação |
| [`plan`, `metadata`, `model`, `parameters`, `constraints`](#describe) | o que uma consulta executaria, leria, retornaria, precisaria e verificaria, sem executá-la |
| [`schema get\|version\|domain\|entities\|enums\|sources\|mappings\|stages\|views\|search\|describe\|typings`](#schema) | o schema como o gateway o carregou |
| [`stage exists\|export\|import <stage>`](#stage) | os dados de um stage |
| [`version`, `health`, `ping`, `schemas`, `whoami`](#gateway) | o gateway |

`dgw <command> --help` tem as flags e exemplos de cada um.

## A consulta e seus dados {#input}

A consulta, ou o script, é o argumento: seu texto, o conteúdo de um arquivo (`@query.txt`) ou stdin (`-`). Stdin só
pode ser lido uma vez por comando.

Seus dados são `--data` (`-d`): um JSON como texto, `@data.json` ou `-`. `--var name=value` (`-v`), repetido quantas
vezes for preciso, adiciona uma variável por cima: o valor é lido como JSON quando é JSON válido (`50`, `true`,
`null`, `[1,2]`, `{"a":1}`, `"50"`), e como texto caso contrário (`Germany`, `1997-01-01`). Com `--var`, `--data` deve
ser um objeto; sem nenhum dos dois, os dados são `{}`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw x 'Orders.filter(p => between(p.orderDate, from, to))' --var from=1997-01-01 --var to=1997-12-31
dgw x 'Products.filter(p => p.id in ids)' --var 'ids=[1,2,3]'
```

As opções de uma consulta, para `execute`, `stream`, `query`, `script` e `plan`:

| Flag | |
| --- | --- |
| `--view` | a view do λORM em que executá-la ([Views](../../schema/Views.md)) |
| `--context name=value` | um valor do contexto da requisição (repetível; o valor lido como em `--var`): [o contexto](../../data-gateway/Security.md#context) |
| `--include-null` | manter as propriedades cujo valor é null |
| `--include-empty` | manter as propriedades cujo valor é `""` ou `[]` |
| `--stage` | o stage (uma flag global; por padrão, o do perfil ou o do gateway) |

```sh
dgw x 'Orders.page(1,10)' --stage insights --view shop.seller --context tenant=acme --include-null
```

## execute {#execute}

`dgw execute <query>` (`exec`, `x`) executa uma consulta do λORM ([a linguagem de consultas](../../queries/Query-Language.md)):
uma leitura dá suas linhas, uma escrita o que responde (os ids de um insert, a contagem de um update ou de um delete…).

```sh
dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
dgw x 'Countries.bulkInsert().include(p => p.states)' -d @data.json > /dev/null
dgw x 'Orders.filter(p => p.id == id).include(p => [p.customer.map(p => p.name), p.details])' --var id=1 -o yaml
dgw x 'Categories.update(p => ({ description: d })).filter(p => p.name == n)' --var n=Snacks --var d='Chips'
dgw x 'Products.map(p => count(p.id))' -o raw
```

Um erro vai para stderr com seu código primeiro, e o dgw sai com 1 ([Scripting](Scripting.md#errors)):

```text
dgw: not_found (NotFoundError, 404): …
  Prodcts doesn't exist; did you mean Products?
```

## stream {#stream}

`dgw stream <query>` (`st`) lê uma consulta em streaming (REST e WebSocket): o gateway lê as linhas em lotes e o dgw
as escreve à medida que chegam, sem o resultado inteiro em memória. Com `-o ndjson` (seu padrão) ou `raw`, uma linha
por linha de saída; `json`, `yaml` e `table` esperam todas. Só leituras: uma escrita é um erro. Um erro depois das
primeiras linhas chega depois delas, com seu código de saída.

| Flag | |
| --- | --- |
| `--batch-size` | as linhas de cada lote, de 1 a 10 000 (o padrão do gateway quando não é dado) |
| `--max-rows` | o máximo de linhas que a consulta pode dar: mais é um erro (o `maxRows` do papel, quando menor) |
| `--limit` | parar depois de tantas linhas: o gateway deixa de ler |
| `-d`, `--var`, `--view`, `--context`, `--include-null`, `--include-empty` | como em `execute` |

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
dgw stream 'Products.map(p => [p.name, p.price])' -o raw | while IFS=$'\t' read -r name price; do echo "$name: $price"; done
dgw st 'Customers.map(p => p.id)' --limit 10
```

## Consultas nomeadas {#named}

Os projetos de um schema nomeiam suas consultas; `dgw query <name>` (`q`) executa uma pelo nome,
`[<namespace>.]<query>`, com seus dados como em `execute`. Só os elementos de `type: query` rodam assim.
`dgw queries` lista as que a credencial pode usar, com seus parâmetros (REST e WebSocket).

```sh
dgw queries -o table
dgw query Northwind.customersOf --var country=Germany
dgw q Northwind.customersOf -d '{"country":"Germany"}' -o ndjson | jq -r .name
```

Os projetos da aplicação: [Administração](../../data-gateway/Admin.md#projects).

## script {#script}

`dgw script <script>` executa um script do λORM em uma transação: várias consultas, com variáveis, condições e laços;
quando uma falha, todas são desfeitas. O gateway precisa de `scripts.enabled`, e a credencial da ação de um script.
Seus dados são como em `execute`.

```sh
dgw script @load.3xpr -d @rows.json
```

```js
// load.3xpr
for (row in rows) {
  orm.execute("Categories.insert()", row);
}
```

Dentro de um script, `orm.execute(query, data)` executa uma consulta e `orm.executeQuery(name, data, options)` uma
consulta nomeada dos projetos. Um script de um projeto fica bloqueado até seus testes passarem (`dgw test`,
[Schema e stages](Schema.md#test)). Os limites são os da configuração do gateway, `scripts: { enabled,
maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`: as flags `--script-timeout` e `--max-iterations` do dgw
são enviadas, mas o gateway mantém seus próprios limites. Mais: [Scripts](../../usage/Script.md).

O dgw não tem transações interativas (um `begin`, vários comandos, um `commit`): um script é a forma de executar
várias escritas em uma transação pela linha de comando. Os clientes as têm: [Transações](../../usage/Transaction.md).

## O que uma consulta faria {#describe}

Sem executar a consulta:

| Comando | |
| --- | --- |
| `plan <query>` | as sentenças que executaria, em qual source e dialeto (aceita `--view`, `--context`, `--stage`) |
| `metadata <query>` | o que lê e retorna |
| `model <query>` | as propriedades que retorna, com seus tipos |
| `parameters <query>` | as variáveis de que precisa, com seus tipos |
| `constraints <query>` | as restrições que uma escrita verifica |

```sh
dgw plan 'Orders.filter(p => p.customerId == id).include(p => p.customer.map(p => p.name))' -o yaml
dgw plan 'Orders.bulkInsert().include(p => p.details)' --stage cqrs
dgw parameters 'Orders.filter(p => p.id == id)'
dgw model 'Orders.map(p => [p.id, p.orderDate])' -o table
dgw constraints 'Orders.bulkInsert().include(p => p.details)'
```

Com vários sources, `plan` mostra qual banco de dados executa cada parte de uma consulta:
[Metadata](../../queries/Metadata.md), [Consultas entre sources](../../queries/CrossSource.md).

## O schema {#schema}

O schema como o gateway o carregou, lido pela porta de dados com a credencial (o que a view da credencial vê):

| Comando | |
| --- | --- |
| `schema get` | todo o schema |
| `schema version` | a versão do schema |
| `schema domain` | o domínio: suas entidades e enums |
| `schema entities [entity]` | as entidades, ou uma |
| `schema enums [enum]` | os enums, ou um |
| `schema sources [source]` | os sources e seus dialetos, ou um |
| `schema mappings [mapping [entity]]` | os mappings, um, ou uma entidade de um |
| `schema stages [stage]` | os stages e seus sources, ou um |
| `schema views` | as views que a credencial pode usar |
| `schema search <text>` | entidades, propriedades e relações cujo nome contém o texto |
| `schema describe <entity>…` | algumas entidades, duas linhas cada |
| `schema typings` | as declarações TypeScript do domínio, como texto (REST e WebSocket) |

```sh
dgw schema entities -o table
dgw schema entities Products -o yaml
dgw schema mappings default Products
dgw schema search price
dgw schema describe Orders Customers
dgw schema typings > model.d.ts
```

Os outros comandos de `schema` (`list`, `create`, `delete`, `file`, `set`, `add`, `remove`, `rename`, `references`,
`variables`) mudam o workspace, em management: [Schema e stages](Schema.md#workspaces).

## Os dados de um stage {#stage}

Pela porta de dados, com a credencial (as ações `stage.export`, `stage.import`):

| Comando | |
| --- | --- |
| `stage exists <stage>` | se o stage tem seu estado: imprime `true` ou `false`, e sai com 1 quando é false |
| `stage export <stage>` | os dados do stage, como `import` os recebe |
| `stage import <stage> -d <data>` | carrega dados (como `export` os dá) no stage |

```sh
dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
dgw stage export default --compact > northwind.json
dgw stage import insights -d @northwind.json
```

`dgw export` e `dgw import` fazem o mesmo como jobs de management, com prévia e `--save`:
[Schema e stages](Schema.md#import-export).

## O gateway {#gateway}

| Comando | |
| --- | --- |
| `version [--client]` | as versões do dgw, do seu cliente Go e do gateway; `--client`, sem conectar |
| `health` | se o gateway e seu schema estão bem (sai com 1 quando não) |
| `ping` | se o gateway responde, sem verificar o schema |
| `schemas` | os schemas do gateway e seu estado, na URL da sua raiz (REST e WebSocket) |
| `whoami` | quem é a credencial e o que pode fazer ([Sessões](index.md#sessions)) |

```sh
until dgw ping > /dev/null 2>&1; do sleep 1; done   # wait for the gateway
dgw health
dgw schemas --url http://localhost:8080 -o table
dgw whoami -o yaml
```

## subscribe e listen {#subscribe}

Só por WebSocket (`ws://`, `wss://`): um JSON por linha, até Ctrl-C ou `--count`
([Mudanças de dados](../../data-gateway/Changes.md)).

| Comando | |
| --- | --- |
| `subscribe --entity <e> \| --query <q> \| --name <n> [--count n]` | as escritas de uma entidade (cada uma: sua ação, as chaves que sua view vê, a contagem), ou o resultado de uma consulta, também de uma nomeada (seu resultado agora, e de novo quando muda); a consulta aceita `-d` e `--var` |
| `listen <event>... [--count n]` | as notificações do gateway: `schema.statusChanged`, cada mudança do estado do schema |

```sh
dgw subscribe --url ws://localhost:8083/northwind --entity Orders
dgw subscribe --url ws://localhost:8083/northwind --query 'Products.filter(p => p.stock < 5).map(p => p.name)' --count 2
dgw listen schema.statusChanged --url ws://localhost:8083/northwind --count 1
```

## files {#files}

As propriedades que guardam a chave de um arquivo em um storage (S3, Azure Blob): o gateway assina URLs de vida curta,
e os bytes vão entre o dgw e o storage, nunca através do gateway ([Arquivos](../../data-gateway/Rest.md#files)). REST e
WebSocket.

| Comando | |
| --- | --- |
| `files list` | as propriedades que guardam arquivos que a credencial vê |
| `files upload <entity> <property> <file> [--type <mime>] [--sign-only]` | envia o arquivo ao storage da propriedade e imprime sua chave, para guardá-la na propriedade com um update; `--sign-only`, só a URL assinada (`key`, `url`, `method`, `headers`) |
| `files url <entity> <property> <key>` | uma URL assinada para ler o arquivo da chave que uma linha guarda |

```sh
key=$(dgw files upload Products photo ./chai.png -o raw | head -1)   # raw: primeiro a chave
dgw x 'Products.update(p => ({ photo: key })).filter(p => p.id == 1)' --var key="$key"
curl -sf "$(dgw files url Products photo "$key" -o raw | head -1)" -o chai.png
```

## Ainda não disponível {#not-yet}

O dgw tem estes comandos, mas o Data Gateway ainda não os oferece: responde-os com 501, e o dgw sai com 1.

| Comando | |
| --- | --- |
| `queued <query> --topic <topic> [--chunk <rows>]` | enfileira uma consulta em um tópico, para o gateway executá-la em segundo plano |
| `approval <id> [--wait] [--interval 2s]`, e `--wait` de `execute`, `query`, `script` | o estado de uma escrita que espera uma pessoa aprová-la; `--wait` pergunta até ser decidida |
| `listen queue.completed\|queue.failed` | as notificações da fila |
