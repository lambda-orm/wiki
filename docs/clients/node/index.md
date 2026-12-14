# Node.js client {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) (0.10.0) is
the Node.js client of the Data Gateway: one API over every transport, chosen by the scheme of the connection string,
with the queries, repositories and model types of λORM. The same query gives the same result, and the same error the
same code, whichever transport it goes by. It takes the place of `@lambdaorm/client` and of the library
`@lambdaorm/lib`, which are deprecated: the application no longer opens the databases, the gateway does.

## Install {#install}

```sh
npm install @lambdaorm/data-gateway-client-node
```

It needs Node 22 or later, and works from an ES module (`import`) and from CommonJS (`require`). Its only
dependencies are `@lambdaorm/base` (the types of λORM: `Queryable`, `QueryOptions`, `Metadata`…) and `3xpr`; a model
of the domain needs nothing else. The source is in
[packages/client-node](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-node) of the repository of
the gateway, under the MIT license.

## Versions and compatibility {#versions}

The client works with the gateway in Rust (`flaviorita/data-gateway`, 9.0 or later: 9.0 is its first version in
Rust). Some operations need a later version; what the gateway doesn't have answers an error, never a silent
difference.

| Feature | Client | Gateway |
| --- | --- | --- |
| `execute`, `executeScript`, `plan`, the metadata, `schema.*`, `stage.*`, named queries | 0.1.0 | 9.0 |
| Repositories (`Repository`, `ReadRepository`, `WriteRepository`) | 0.3.0 | 9.0 |
| `general.ping()`, `general.schemas()`, `schema.typings()` | 0.5.0 | 9.0 |
| `stream()`, `streamBatches()` | 0.6.0 | 9.0 |
| The admin client (`createAdmin`) | 0.7.0 | 9.0 |
| `user` and `password` (Basic) | 0.8.0 | 9.0 |
| Interactive transactions, `traceparent`, `GatewayError.category`, `entity` and `action` | 0.8.0 | 9.6 |
| `whoami()`, `queries()`, `schema.typings()` over WebSocket and MCP | 0.8.0 | 9.6 |
| The functions of λORM typed for the lambdas (`count`, `desc`…), `normalize()` | 0.9.0 | 9.6 |
| The admin client over the MCP of management (`{ transport: 'mcp' }`) | 0.10.0 | 9.6 |

The gateway in Rust serves REST (`http://`), WebSocket (`ws://`) and MCP Streamable HTTP (`mcp+http://`). The client
also speaks `mcp+sse://` and `mcp+ws://`, the transports of the gateway on Node, which is archived. What the gateway in
Rust (9.7.0) doesn't do yet answers the status 501 (`NotImplementedError`): the subscriptions (`subscribe`), the
queued queries (`executeQueued`), the approvals (`approval`) and the files (`files`). See
[Node and Rust](../../data-gateway/Rust.md#not-yet).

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

## What it exports {#exports}

| Export | What it is |
| --- | --- |
| `connect(url?, options?)`, `DataGatewayClient` | the connection to a schema ([Connection](Connection.md)) |
| `ConnectOptions`, `parseConnection`, `ConnectionTarget` | the options of a connection, and how a connection string is read |
| `schema`, `stage`, `general`, `files` of the client (`SchemaOperations`, `StageOperations`, `GeneralOperations`, `FileOperations`) | the schema, the stages, the gateway and the files ([Queries](Queries.md), [Streams and files](Streams.md)) |
| `Transaction` | an interactive transaction ([Transactions](Transactions.md)) |
| `Repository`, `ReadRepository`, `WriteRepository`, `RepositoryOptions` | the repositories ([Repositories](Repositories.md)) |
| `count`, `sum`, `avg`, `desc`, `upper`, `year`… | the functions of λORM, typed, for the lambdas of a query |
| `queryText`, `lambdaText`, `cleanLambda`, `Query` | the text of a query written as a function |
| `createAdmin`, `AdminClient`, `apiKey`, `basic`, `bearer` and their types | the admin client ([Administration](Admin.md)) |
| `GatewayError`, `GatewayErrorCode`, `errorCode` | the errors ([Errors](Errors.md)) |
| `isApprovalPending`, `ApprovalPending` | a write that waits for a person ([Queries](Queries.md#approvals)) |
| `Queryable`, `OneToMany`, `ManyToOne`, `OneToOne`, `QueryOptions`, `ScriptOptions`, `QueryPlan`, `Metadata`, `MetadataModel`, `MetadataParameter`, `MetadataConstraint` | from `@lambdaorm/base`: the types of a model and of the options and metadata of a query |

## This section {#map}

| Page | |
| --- | --- |
| [Connection](Connection.md) | the connection string, the transports and how to choose one, the credential (API key, token, Basic), the options, the trace, closing |
| [Queries](Queries.md) | `execute` and its data, the results, the options of a query, a query as a function, plan and metadata, named queries, scripts, the schema and the stages |
| [Streams and files](Streams.md) | reads in streaming, the files of the gateway, the notifications and subscriptions |
| [Repositories and typed queries](Repositories.md) | `dgw build`, the generated model and repositories, `query()`, the functions of λORM |
| [Transactions](Transactions.md) | interactive transactions, their options and errors, scripts as the alternative |
| [Administration](Admin.md) | the admin client: sessions, workspaces, the `lambdaORM.yaml`, the commands as jobs, the code, over REST or MCP |
| [Errors](Errors.md) | `GatewayError`, its codes and what to do with each one |
| [Labs](Labs.md) | the Node labs, one by one |

The general page of the [clients](../index.md) compares the clients side by side; [dgw](../cli/index.md) is the
command line.
