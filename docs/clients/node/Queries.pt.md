# Consultas {#queries}

Uma consulta é o texto de uma [expressão de λORM](../../queries/Query-Language.md); seus valores vão à parte, nos seus
dados, como variáveis. O gateway a verifica contra o papel da credencial, a traduz para o dialeto de cada fonte e a
executa. Os exemplos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind).

## execute {#execute}

`execute<T = any>(query, data?, options?): Promise<T>` executa uma consulta e responde seu resultado:

```ts
interface Product { name: string, price: number }

const products = await gateway.execute<Product[]>(
	'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)',
	{ minPrice: 50 })
```

| A consulta | O que responde |
| --- | --- |
| uma leitura (`filter`, `map`, `include`, `first`…) | suas linhas, um array |
| `insert()`, `bulkInsert()` | os dados inseridos |
| `update()`, `updateAll()`, `delete()`, `deleteAll()` | o número de linhas alteradas (`0` quando nada coincidiu) |
| `bulkDelete()` | o número de linhas apagadas (`number`; gateway ≥ 9.38.7) |
| `merge()`, `upsert()`, `bulkMerge()` | o que λORM responde para elas |

`T` é só o que o código diz que recebe: o cliente não verifica as linhas. [`dgw build`](Repositories.md) escreve os
tipos das entidades, e [`model()`](#metadata) diz a forma de um resultado.

**Os dados.** Cada nome da consulta que não é de uma entidade é uma variável, e seu valor está nos dados. Para uma
escrita, os dados são a própria entidade:

```ts
await gateway.execute('Categories.insert()', { name: 'Drinks', description: 'Soft drinks' })
await gateway.execute('Products.update(p => ({ price: price })).filter(p => p.id == id)', { id: 1, price: 19 })
await gateway.execute('Orders.insert().include(p => p.details)', {
	customerId: 'ALFKI', orderDate: '2026-12-14', details: [{ productId: 1, unitPrice: 18, quantity: 2 }]
})
```

Um valor nunca vai no texto: o texto de uma consulta pode ser registrado, cacheado e autorizado como está, e nada do
que o usuário escreve passa a fazer parte dele. Os operadores e funções são os da
[linguagem de consultas](../../queries/Query-Language.md); as cláusulas, as de [Select](../../queries/Select.md),
[Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md), [Insert](../../queries/Insert.md),
[Update](../../queries/Update.md) e [Delete](../../queries/Delete.md).

**O que uma leitura deixa de fora.** Uma leitura não responde as propriedades cujo valor é `null`, `""` ou `[]`; as
opções `includeNull` e `includeEmpty` as mantêm.

## As opções de uma consulta {#options}

O último argumento de `execute`, `stream`, `query`, `plan` e `executeScript` é um `QueryOptions` (de
`@lambdaorm/base`):

| Opção | |
| --- | --- |
| `stage` | o stage em que a consulta roda; por padrão o de `connect`, ou o primeiro stage do esquema |
| `view` | a [view e o papel](../../data-gateway/Security.md#choice) do usuário, `<view>.<role>`, entre os da credencial |
| `context` | valores do [contexto](../../data-gateway/Security.md#context) da consulta: só as chaves que o esquema deixa o cliente escolher |
| `includeNull`, `includeEmpty` | uma leitura mantém as propriedades que são `null`, ou `""` e `[]` |
| `maxRows` | o máximo de linhas de uma leitura, até o `maxRows` do papel: uma a mais é o erro `invalid` (`TooManyRowsError`) |
| `batchSize` | as linhas de cada lote de um [stream](Streams.md) (1 a 10 000) |

```ts
const rows = await gateway.execute('Customers.map(p => ({ id: p.id, region: p.region }))', {},
	{ stage: 'default', view: 'shop.reader', includeNull: true })
```

O que a credencial não pode escolher (um stage, uma view ou uma chave de contexto que não são seus) é recusado pelo
gateway; o cliente envia as opções como estão.

## Uma consulta como função {#lambda}

Uma consulta pode ser escrita como uma função cujo corpo é a consulta; o cliente envia o texto do seu corpo:

```ts
import { Countries, States } from './countries/domain/model'

await client.execute(() => Countries.bulkInsert().include(p => p.states), data)
const result = await client.execute(() => Countries.filter(p => p.iso3 === 'ARG')
	.include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C'))))
```

`Countries` e `States` são os `Queryable` do modelo que [`dgw build`](Repositories.md#build) escreve: o compilador
verifica as propriedades, e a função nunca é executada no Node. O que vai é seu texto, então uma variável do programa
na lambda vai como seu nome, não como seu valor: declare-a para o compilador e dê seu valor nos dados.

```ts
declare const minimum: number   // só para o compilador: seu valor está nos dados
const rows = await client.execute(() => States.filter(p => p.id > minimum), { minimum: 30 })
```

O que um compilador escreve para um import (`model_1.Countries` do tsc em CommonJS, `(0, lib_1.count)(p.id)`,
`import_x.count` do esbuild) é removido antes de a consulta ir. `queryText(query)` dá o texto que seria enviado;
`lambdaText(source)` e `cleanLambda(text)` são os passos que usa.

## Como chegam as linhas {#rows}

Desde a 0.17.0, com um gateway ≥ 9.50.0 e por `http(s)://`, as linhas chegam em binário (`application/vnd.lambdaorm.rows`) em `execute`, nas
consultas nomeadas, nos repositórios e nas transações interativas. As leituras grandes e os includes levam de 20 a 40 % menos tempo, com menos memória;
uma linha em cada chamada, o mesmo. Não há nada a mudar: os valores são os do JSON (as datas continuam sendo textos).

Um gateway anterior responde JSON, e também as leituras em streaming, os scripts, WebSocket e MCP.

## Plano e metadados {#metadata}

O que uma consulta faria, sem executá-la:

| Método | O que responde |
| --- | --- |
| `plan(query, options?)` | as sentenças que executaria: `{ entity, dialect, source, sentence, children?, inMemory? }` (`QueryPlan`) |
| `model(query)` | a forma do seu resultado: `[{ name, type, required?, enum?, children? }]` (`MetadataModel[]`) |
| `parameters(query)` | as variáveis de que precisa nos seus dados: `[{ name, type, children? }]` (`MetadataParameter[]`) |
| `constraints(query)` | as restrições das suas entidades: `{ entity, constraints, children? }` (`MetadataConstraint`) |
| `metadata(query)` | sua árvore analisada: cada sentença com sua ação, entidade, colunas, parâmetros e restrições (`Metadata`) |

```ts
const query = 'Orders.filter(p => p.customerId == customerId).include(p => p.details)'
const plan = await gateway.plan(query)
console.log(plan.dialect, plan.sentence)            // PostgreSQL SELECT o.OrderID AS "id", …
for (const child of plan.children ?? []) console.log(child.entity, child.sentence)
console.log(await gateway.parameters(query))        // [ { name: 'customerId', type: 'string' } ]
console.log(await gateway.model(query))             // [ { name: 'id', type: 'integer' }, …, { name: 'details', type: 'Orders.details[]', children: […] } ]
```

Uma consulta entre fontes tem `inMemory`: o que roda em memória depois das suas sentenças
([Entre fontes](../../queries/CrossSource.md)). Mais em [Metadados](../../queries/Metadata.md).

## Consultas nomeadas {#named-queries}

As consultas dos projetos do esquema (`application.projects`) podem ser chamadas pelo nome, `[<namespace>.]<query>`,
com seus parâmetros; o cliente nunca vê seu texto ([consultas nomeadas](../../data-gateway/Rest.md#named-queries)).

```ts
const list = await gateway.queries()   // as que esta credencial pode usar
for (const q of list) console.log(q.name, q.parameters.map(p => p.name), q.writes)
// Northwind.customersOf [ 'country' ] false

const customers = await gateway.query('Northwind.customersOf', { country: 'Germany' })
```

`queries()` responde `{ name, description?, parameters, model, writes }` de cada uma. `query(name, data?, options?)`
executa uma; sobre MCP chama a ferramenta `query_[<namespace>__]<query>` (um nome de ferramenta não tem ponto). Através
do gateway, `query()` executa só os elementos de `type: query`. Um script de um projeto é chamado a partir de
outro script com `orm.executeQuery(name, data, options)`, e fica bloqueado até que seus testes passem
([um script em um projeto](../../usage/Script.md#a-script-with-a-name-in-a-project)).

[`dgw build`](Repositories.md#build) escreve `queries.ts` quando o esquema tem consultas nomeadas: uma classe por
namespace com um método por consulta, tipado pelos seus parâmetros e seu resultado:

```ts
import { NorthwindQueries } from './domain/queries'

const northwind = new NorthwindQueries(gateway)          // opcional: QueryOptions de cada consulta
const customers = await northwind.customersOf({ country: 'Germany' })
```

## Scripts {#scripts}

`executeScript<T = any>(script, data?, options?): Promise<T>` executa um [script de λORM](../../usage/Script.md):
várias consultas e a lógica entre elas, em uma transação do gateway. Responde o valor da sua última instrução; quando
falha, nada dele fica.

```ts
const script = `
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
`
const inserted = await client.executeScript(script, { country })
```

- O gateway precisa de `scripts: { enabled: true }` na sua configuração, e o papel da ação `script`; sem eles o erro é
  `forbidden`.
- `throw { status: 422, message: '…' }` no script o desfaz e é o erro da chamada, com esse status (`422` é o código
  `invalid`, `404` é `not_found`).
- No gateway um script tem `orm.execute(query, data)` e `orm.executeQuery(name, data, options)`. Seus limites
  vêm só da configuração (`scripts: { maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`): o `timeout` e o
  `maxIterations` de `ScriptOptions` são ignorados.
- O `stage` e a `view` das suas opções são os da sua transação.

Um script é uma chamada; uma [transação interativa](Transactions.md) mantém a lógica na aplicação.

## Escritas que esperam por uma pessoa {#approvals}

Uma escrita pode [esperar que uma pessoa a aprove](../../data-gateway/Security.md#approvals): `execute`, `query`
ou `executeScript` respondem `{ approval, status: 'pending', expiresAt, message }` na hora, e `approval(id)` diz seu
estado (`pending`, `approved`, `done` com seu `result`, `failed`, `rejected` com seu `reason`, `expired`):

```ts
import { isApprovalPending } from '@lambdaorm/data-gateway-client-node'

const result = await gateway.execute('Products.deleteAll()')
if (isApprovalPending(result)) console.log((await gateway.approval(result.approval)).status)
```

As aprovações ainda não estão disponíveis no gateway: `approval()` responde o status 501.

## O esquema {#schema}

`gateway.schema` lê o esquema como o gateway o carregou, filtrado pelo papel da credencial. Um nome que não existe
falha com o código `not_found`.

| Método | O que responde |
| --- | --- |
| `schema.schema()` | o esquema inteiro |
| `schema.version()` | `{ version }` do esquema |
| `schema.domain()` | o domínio: entidades e enums |
| `schema.entities()`, `schema.entity(name)` | as entidades, ou uma |
| `schema.enums()`, `schema.enum(name)` | os enums, ou um |
| `schema.sources()`, `schema.source(name)` | as fontes: `{ name, dialect }` |
| `schema.mappings()`, `schema.mapping(name)`, `schema.entityMapping(mapping, entity)` | os mappings, um, ou uma entidade em um |
| `schema.stages()`, `schema.stage(name)` | os stages, ou um |
| `schema.views()` | os nomes das views |
| `schema.search(text)` | entidades, propriedades e relações cujo nome tem o texto, uma linha cada: `{ matches, more?, hint?, didYouMean? }` |
| `schema.describe(entities)` | algumas entidades, duas linhas cada: `{ entities, notFound? }`, os nomes que não existem com os mais próximos |
| `schema.typings()` | as declarações TypeScript do domínio, como texto |

`search` e `describe` são para esquemas grandes: `Areas.type` busca só em `Areas`, mais de 40 resultados são contados
em `more`, e se nada for encontrado vêm os nomes mais próximos em `didYouMean`.

```ts
import fs from 'fs'

const found = await gateway.schema.search('customer')
console.log(found.matches, found.didYouMean)
const { entities } = await gateway.schema.describe(['Orders', 'Customers'])
fs.writeFileSync('model.d.ts', await gateway.schema.typings())
```

## Os stages {#stages}

`gateway.stage` move os dados de um stage, com as ações `stage.export` e `stage.import` do papel:

```ts
if (await gateway.stage.exists('default')) {
	const data = await gateway.stage.export('default')    // as linhas de cada entidade (SchemaData)
	await gateway.stage.import('test', data)          // outro stage do esquema
}
```

Criar as tabelas de um stage, sincronizá-lo e os demais comandos de λORM são do
[cliente de administração](Admin.md#commands).

## O gateway {#gateway}

| Método | O que responde |
| --- | --- |
| `general.version()` | `{ version }` do gateway |
| `general.health()` | `{ message, time, uptime }` |
| `general.ping()` | `{ message: 'pong', time? }`: o gateway responde, sem verificar o esquema (no MCP, o `ping` próprio do MCP) |
| `general.schemas()` | os esquemas do gateway e seu estado (`{ path, status, since?, restarts?, error? }`), em uma conexão à sua raiz; REST e WebSocket |
| `whoami()` | a credencial: `{ name, permissions, schema, scripts }` |

```ts
const root = await connect('http://localhost:8080')
for (const s of await root.general.schemas()) console.log(s.path, s.status)
```
