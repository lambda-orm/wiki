# Node.js client {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) (0.10.0) is
the Node.js client of the Data Gateway: one API over every transport, chosen by the scheme of the connection string,
with the queries, repositories and model types of λORM. It needs Node 22 or later. It takes the place of
`@lambdaorm/client` and of the library `@lambdaorm/lib`, which are deprecated.

```sh
npm install @lambdaorm/data-gateway-client-node
```

## Step by step {#step-by-step}

These steps use the gateway of [Getting started](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
and the data imported). Its keys are `reader-demo-key` (reads) and `backend-demo-key` (writes too).

**1. The project.**

```sh
mkdir shop && cd shop
npm init -y && npm pkg set type=module
npm install @lambdaorm/data-gateway-client-node
npm install -D typescript tsx @types/node
```

**2. Where the gateway is.** The connection string and the credential stay out of the code, in the environment:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. One connection for the application.** `src/gateway.ts` opens it the first time it is needed:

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

**4. The queries.** `src/products.ts`: a query is the text of a λORM expression, its values apart, in its data:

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

**5. Run it.** `src/index.ts`:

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

The read works; the write is refused before reaching the database, with the code `forbidden`. With the key that
writes (`DATA_GATEWAY_API_KEY=backend-demo-key npx tsx src/index.ts`), `addCategory('Beverages')` answers `false`: the
category exists, and the client gives the code `unique` whatever the database.

**6. Another transport.** Only the connection string changes:

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ npx tsx src/index.ts          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ npx tsx src/index.ts    # MCP
```

## Connect {#connect}

`connect(url?, options?)` gives a `DataGatewayClient`; `close()` closes it. The [connection string](../index.md#connection)
chooses the transport.

| Option | Environment | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | the connection string when `connect()` gets none |
| `apiKey` | `DATA_GATEWAY_API_KEY` | sent as `X-Api-Key` (or the header of `apiKeyHeader`) |
| `token` | `DATA_GATEWAY_TOKEN` | sent as `Authorization: Bearer <token>`; a function (`() => idp.accessToken()`) is asked on every request |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | a user of the gateway and its password, as `Authorization: Basic` |
| `headers`, `timeout`, `stage` | | other headers, the milliseconds of each operation (30000), the stage of every query |
| `traceparent` | | a function that gives the W3C context of the trace of each request |
| `onTruncated` | | MCP: a list cut at `mcp.maxRows` is the error `truncated` (default), or `'return'` its rows |

## Queries {#queries}

| | |
| --- | --- |
| `execute(query, data?, options?)` | runs a query: its rows, or what a write answers |
| `executeScript(script, data?, options?)` | a script of λORM in one transaction (`scripts.enabled`) |
| `queries()`, `query(name, data?, options?)` | the named queries the credential can use, and one by its name |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | what a query would run, read, return, need and check |
| `schema.entities()`, `schema.entity(name)`, `schema.search(text)`, `schema.describe(entities)`, … | the schema as the gateway loaded it |
| `stage.exists(s)`, `stage.export(s)`, `stage.import(s, data)` | the data of a stage |
| `general.version()`, `general.health()`, `general.ping()`, `general.schemas()`, `schema.typings()`, `whoami()` | [the gateway](../index.md#gateway-files) |

A query can also be a function whose text is one: `gateway.execute(() => Products.filter(p => p.price > 10))`. The
options are the `QueryOptions` ([the options](../index.md#options)): `stage`, `view`, `context`, `includeNull`,
`includeEmpty`, `batchSize`.

## Repositories {#repositories}

`Repository<TEntity, TQuery>` has the methods of λORM (`insert`, `bulkInsert`, `update`, `updateAll`, `merge`,
`upsert`, `delete`, `bulkDelete`, `bulkMerge`, `deleteAll`, `list`, `distinct`, `first`, `last`, `query()`), each one
a query the gateway runs with the permissions of the credential. `ReadRepository` and `WriteRepository` have only the
ones that read or write. [`dgw build`](../cli/index.md#build) writes the model and a repository per entity:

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

## Typed queries {#typed}

The queries of a repository are lambdas of TypeScript, typed by the model (`QryCountry`): the compiler checks every
property, and the values go to the data as variables, declared for the compiler, never into the text. The functions
of λORM are exported, typed (`count`, `sum`, `avg`, `max`, `min`, `asc`, `desc`, `nvl`, `upper`, `round`, `year`…):
the client writes their text and the gateway runs them. `normalize()` gives the text of λORM the gateway receives.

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

## Transactions {#transactions}

`executeScript` runs a script of λORM in one transaction. An interactive transaction (gateway ≥ 9.6,
`transactions.enabled` and the action `transaction`) stays open across calls, as `orm.transaction` of the library:

```ts
await gateway.transaction(async tx => {
	const category = await tx.execute('Categories.insert()', { name: 'Drinks' })
	await tx.execute('Products.insert()', { name: 'Mate', categoryId: category.id, price: 10 })
})   // committed when the work ends, rolled back when it throws

const tx = await gateway.begin()   // or by hand: tx.execute(), tx.commit(), tx.rollback()
```

## Streams {#stream}

`stream(query, data, options)` reads a query in streaming (REST and WebSocket): its rows as the gateway reads them,
never the whole result in memory, `options.batchSize` rows each batch. Leaving the loop stops the read in the gateway;
`streamBatches()` gives them a batch at a time ([streaming](../index.md#stream)).

```ts
for await (const p of gateway.stream<Product>('Products.map(p => ({ name: p.name, price: p.price }))', {}, { batchSize: 500 })) {
	console.log(p.name, p.price)
}
```

## Admin client {#admin}

`createAdmin(url, options?)` is the client of the `management` port: sessions, workspaces and their
`lambdaORM.yaml`, the commands of λORM as jobs, `build` and `structure`. Over REST by default; with
`{ transport: 'mcp' }` over the MCP of management ([the admin client](../index.md#admin)). The tools that write need
`mcp.adminWrites: true` in the gateway; without it they fail with `forbidden`.

```ts
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

const admin = createAdmin('http://localhost:9292', { transport: 'mcp' })
await admin.login(apiKey(process.env.LAB_API_KEY!))    // the session: always REST
const { text, version } = await admin.readSchema('lab')  // the tool admin_schema_get
const job = await admin.command('lab', 'push', { stage: 'default' })
console.log(await admin.tools())
```

## Errors {#errors}

Every operation that fails throws a `GatewayError`, with a `code` that is the same on every transport
([the codes](../index.md#errors)): `errorName`, `status`, `dbCode`, `category`, `entity`, `action` and `suggestions` say
more.

```ts
try {
	await gateway.execute('Categories.insert()', { name: 'Beverages' })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'unique') { /* already exists */ }
}
```

## Labs {#labs}

The [Node labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node), each one a gateway in docker
compose and an application that uses it:

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic) | serve a schema, `dgw build`, a first query |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) | include, sort, page, map, group |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository) | the repositories `dgw build` writes |
| [Repository Query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query) | the queries of a repository by their clauses |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction) | several writes in one script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query) | lambdas typed by the model |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch) | the databases against the schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull) | the schema from the databases |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect) | the schema from a data file |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate) | the schema, the tables and the data from a data file |
