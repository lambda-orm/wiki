# Cliente Node.js {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) (0.10.0) é
o cliente Node.js do Data Gateway: uma API sobre todos os transportes, escolhido pelo esquema da string de conexão, com
as consultas, os repositórios e os tipos do modelo de λORM. Precisa do Node 22 ou posterior. Ocupa o lugar de
`@lambdaorm/client` e da biblioteca `@lambdaorm/lib`, que estão obsoletos.

```sh
npm install @lambdaorm/data-gateway-client-node
```

## Passo a passo {#step-by-step}

Estes passos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
e os dados importados). Suas chaves são `reader-demo-key` (lê) e `backend-demo-key` (também escreve).

**1. O projeto.**

```sh
mkdir shop && cd shop
npm init -y && npm pkg set type=module
npm install @lambdaorm/data-gateway-client-node
npm install -D typescript tsx @types/node
```

**2. Onde está o gateway.** A string de conexão e a credencial ficam fora do código, no ambiente:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Uma conexão para a aplicação.** `src/gateway.ts` a abre na primeira vez que é necessária:

```ts
import { connect, DataGatewayClient } from '@lambdaorm/data-gateway-client-node'

let client: Promise<DataGatewayClient> | undefined

/** the connection of the application (DATA_GATEWAY_URL, DATA_GATEWAY_API_KEY): opened once, then shared */
export const gateway = (): Promise<DataGatewayClient> =>
	(client ??= connect().catch(error => { client = undefined; throw error }))

export const closeGateway = async (): Promise<void> => {
	if (client) await (await client).close()
}
```

**4. As consultas.** `src/products.ts`: uma consulta é o texto de uma expressão de λORM, com seus valores à parte, nos
seus dados:

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'
import { gateway } from './gateway.js'

export interface Product { name: string, price: number }

export const expensiveProducts = async (minPrice: number): Promise<Product[]> =>
	(await gateway()).execute<Product[]>(
		'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)',
		{ minPrice })

/** false when the category already exists */
export const addCategory = async (name: string): Promise<boolean> => {
	try {
		await (await gateway()).execute('Categories.insert()', { name })
		return true
	} catch (error) {
		if (error instanceof GatewayError && error.code === 'unique') return false
		throw error
	}
}
```

**5. Executar.** `src/index.ts`:

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'
import { closeGateway } from './gateway.js'
import { addCategory, expensiveProducts } from './products.js'

try {
	console.log(await expensiveProducts(50))
	console.log(await addCategory('Beverages'))
} catch (error) {
	if (!(error instanceof GatewayError)) throw error
	console.error(`${error.code}: ${error.message}`)
} finally {
	await closeGateway()
}
```

```sh
npx tsx src/index.ts
```

```text
[
  { name: 'Côte de Blaye', price: 263.5 },
  { name: 'Thüringer Rostbratwurst', price: 123.79 },
  { name: 'Mishi Kobe Niku', price: 97 }
]
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

A leitura funciona; a escrita é recusada antes de chegar ao banco de dados, com o código `forbidden`. Com a chave que
escreve (`DATA_GATEWAY_API_KEY=backend-demo-key npx tsx src/index.ts`), `addCategory('Beverages')` responde `false`: a
categoria existe, e o cliente dá o código `unique` seja qual for o banco de dados.

**6. Outro transporte.** Só muda a string de conexão:

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ npx tsx src/index.ts          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ npx tsx src/index.ts    # MCP
```

## Conectar {#connect}

`connect(url?, options?)` dá um `DataGatewayClient`; `close()` o fecha. A [string de conexão](../index.md#connection)
escolhe o transporte.

| Opção | Ambiente | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | a string de conexão quando `connect()` não recebe nenhuma |
| `apiKey` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` (ou o cabeçalho de `apiKeyHeader`) |
| `token` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer <token>`; uma função (`() => idp.accessToken()`) é consultada a cada requisição |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | um usuário do gateway e sua senha, como `Authorization: Basic` |
| `headers`, `timeout`, `stage` | | outros cabeçalhos, os milissegundos de cada operação (30000), o stage de cada consulta |
| `traceparent` | | uma função que dá o contexto W3C do trace de cada requisição |
| `onTruncated` | | MCP: uma lista cortada em `mcp.maxRows` é o erro `truncated` (padrão), ou `'return'` suas linhas |

## Consultas {#queries}

| | |
| --- | --- |
| `execute(query, data?, options?)` | executa uma consulta: suas linhas, ou o que uma escrita responde |
| `executeScript(script, data?, options?)` | um script de λORM em uma transação (`scripts.enabled`) |
| `queries()`, `query(name, data?, options?)` | as consultas nomeadas que a credencial pode usar, e uma pelo seu nome |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | o que uma consulta executaria, leria, retornaria, precisaria e verificaria |
| `schema.entities()`, `schema.entity(name)`, `schema.search(text)`, `schema.describe(entities)`, … | o schema como o gateway o carregou |
| `stage.exists(s)`, `stage.export(s)`, `stage.import(s, data)` | os dados de um stage |
| `general.version()`, `general.health()`, `general.ping()`, `general.schemas()`, `schema.typings()`, `whoami()` | [o gateway](../index.md#gateway-files) |

Uma consulta também pode ser uma função cujo texto é uma: `gateway.execute(() => Products.filter(p => p.price > 10))`.
As opções são as `QueryOptions` ([as opções](../index.md#options)): `stage`, `view`, `context`, `includeNull`,
`includeEmpty`, `batchSize`.

## Repositórios {#repositories}

`Repository<TEntity, TQuery>` tem os métodos de λORM (`insert`, `bulkInsert`, `update`, `updateAll`, `merge`,
`upsert`, `delete`, `bulkDelete`, `bulkMerge`, `deleteAll`, `list`, `distinct`, `first`, `last`, `query()`), cada um
uma consulta que o gateway executa com as permissões da credencial. `ReadRepository` e `WriteRepository` têm só os que
leem ou escrevem. O [`dgw build`](../cli/index.md#build) escreve o modelo e um repositório por entidade:

```sh
dgw build --out src/countries/domain    # model.ts, repositoryCountry.ts, repositoryState.ts
```

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'
import { CountryRepository } from './countries/domain/repositoryCountry'

declare const iso3: string   // a variable of the data, declared for the compiler
const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const countries = new CountryRepository(client)
await countries.insert(argentina, p => p.states)
const arg = await countries.first({ iso3: 'ARG' }, p => p.iso3 == iso3, p => p.states)
```

## Consultas tipadas {#typed}

As consultas de um repositório são lambdas de TypeScript, tipadas pelo modelo (`QryCountry`): o compilador verifica
cada propriedade, e os valores vão para os dados como variáveis, declaradas para o compilador, nunca para o texto. As
funções de λORM são exportadas tipadas (`count`, `sum`, `avg`, `max`, `min`, `asc`, `desc`, `nvl`, `upper`, `round`,
`year`…): o cliente escreve seu texto e o gateway as executa. `normalize()` dá o texto de λORM que o gateway recebe.

```ts
import { count, desc } from '@lambdaorm/data-gateway-client-node'

declare const letter: string, minimum: number

const byLetter = countries.query()
	.filter(p => p.name.startsWith(letter))
	.map(p => ({ country: p.name, code: p.iso3 }))
	.sort(p => p.country)
console.log(byLetter.normalize())
const rows = await byLetter.execute({ letter: 'A' })

const totals = await states.query()
	.having(p => count(p.id) > minimum)
	.map(p => ({ country: p.country.name, states: count(p.id) }))
	.sort(p => desc(p.states))
	.execute({ minimum: 30 })
```

## Transações {#transactions}

`executeScript` executa um script de λORM em uma transação. Uma transação interativa (gateway ≥ 9.6,
`transactions.enabled` e a ação `transaction`) fica aberta entre chamadas, como o `orm.transaction` da biblioteca:

```ts
await gateway.transaction(async tx => {
	const category = await tx.execute('Categories.insert()', { name: 'Drinks' })
	await tx.execute('Products.insert()', { name: 'Mate', categoryId: category.id, price: 10 })
})   // committed when the work ends, rolled back when it throws

const tx = await gateway.begin()   // or by hand: tx.execute(), tx.commit(), tx.rollback()
```

## Streams {#stream}

`stream(query, data, options)` lê uma consulta em streaming (REST e WebSocket): suas linhas conforme o gateway as lê,
nunca o resultado inteiro na memória, `options.batchSize` linhas por lote. Sair do laço para a leitura no gateway;
`streamBatches()` as dá um lote por vez ([streaming](../index.md#stream)).

```ts
for await (const p of gateway.stream<Product>('Products.map(p => ({ name: p.name, price: p.price }))', {}, { batchSize: 500 })) {
	console.log(p.name, p.price)
}
```

## Cliente de administração {#admin}

`createAdmin(url, options?)` é o cliente da porta `management`: sessões, workspaces e seu `lambdaORM.yaml`, os comandos
de λORM como jobs, `build` e `structure`. Por REST por padrão; com `{ transport: 'mcp' }` pelo MCP de management
([o cliente de administração](../index.md#admin)). As ferramentas que escrevem precisam de `mcp.adminWrites: true` no
gateway; sem ele falham com `forbidden`.

```ts
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

const admin = createAdmin('http://localhost:9292', { transport: 'mcp' })
await admin.login(apiKey(process.env.LAB_API_KEY!))    // the session: always REST
const { text, version } = await admin.readSchema('lab')  // the tool admin_schema_get
const job = await admin.command('lab', 'push', { stage: 'default' })
console.log(await admin.tools())
```

## Erros {#errors}

Toda operação que falha lança um `GatewayError`, com um `code` que é o mesmo em todos os transportes
([os códigos](../index.md#errors)): `errorName`, `status`, `dbCode`, `category`, `entity`, `action` e `suggestions` dizem
mais.

```ts
try {
	await gateway.execute('Categories.insert()', { name: 'Beverages' })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'unique') { /* already exists */ }
}
```

## Labs {#labs}

Os [labs de Node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node), cada um um gateway no docker
compose e uma aplicação que o usa:

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic) | servir um schema, `dgw build`, uma primeira consulta |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) | include, sort, page, map, group |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository) | os repositórios que o `dgw build` escreve |
| [Repository Query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query) | as consultas de um repositório pelas suas cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction) | várias escritas em um script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query) | lambdas tipadas pelo modelo |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch) | os bancos de dados frente ao schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull) | o schema a partir dos bancos de dados |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect) | o schema a partir de um arquivo de dados |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate) | o schema, as tabelas e os dados a partir de um arquivo de dados |
