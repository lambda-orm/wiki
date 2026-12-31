# Queries {#queries}

A query is the text of a [λORM expression](../../queries/Query-Language.md); its values go apart, in its data, as
variables. The gateway checks it against the role of the credential, translates it to the dialect of each source and
runs it. The examples use the gateway of [Getting started](../../data-gateway/GettingStarted.md) (Northwind).

## execute {#execute}

`execute<T = any>(query, data?, options?): Promise<T>` runs a query and answers its result:

```ts
interface Product { name: string, price: number }

const products = await gateway.execute<Product[]>(
	'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)',
	{ minPrice: 50 })
```

| The query | What it answers |
| --- | --- |
| a read (`filter`, `map`, `include`, `first`…) | its rows, an array |
| `insert()`, `bulkInsert()` | the data inserted |
| `update()`, `updateAll()`, `delete()`, `deleteAll()` | the number of rows changed (`0` when nothing matched) |
| `bulkDelete()` | the number of rows deleted (`number`; gateway ≥ 9.38.7) |
| `merge()`, `upsert()`, `bulkMerge()` | what λORM answers for them |

`T` is only what the code says it gets: the client doesn't check the rows. [`dgw build`](Repositories.md) writes the
types of the entities, and [`model()`](#metadata) tells the shape of a result.

**The data.** Each name of the query that isn't of an entity is a variable, and its value is in the data. For a write,
the data is the entity itself:

```ts
await gateway.execute('Categories.insert()', { name: 'Drinks', description: 'Soft drinks' })
await gateway.execute('Products.update(p => ({ price: price })).filter(p => p.id == id)', { id: 1, price: 19 })
await gateway.execute('Orders.insert().include(p => p.details)', {
	customerId: 'ALFKI', orderDate: '2026-12-14', details: [{ productId: 1, unitPrice: 18, quantity: 2 }]
})
```

A value never goes into the text: the text of a query can be logged, cached and authorized as it is, and nothing the
user writes becomes part of it. The operators and functions are those of [the query language](../../queries/Query-Language.md);
the clauses, those of [Select](../../queries/Select.md), [Include](../../queries/Include.md),
[Grouping](../../queries/Grouping.md), [Insert](../../queries/Insert.md), [Update](../../queries/Update.md) and
[Delete](../../queries/Delete.md).

**What a read leaves out.** A read doesn't answer the properties whose value is `null`, `""` or `[]`; the options
`includeNull` and `includeEmpty` keep them.

## The options of a query {#options}

The last argument of `execute`, `stream`, `query`, `plan` and `executeScript` is a `QueryOptions` (of
`@lambdaorm/base`):

| Option | |
| --- | --- |
| `stage` | the stage the query runs on; by default the one of `connect`, or the first stage of the schema |
| `view` | the [view and role](../../data-gateway/Security.md#choice) of the user, `<view>.<role>`, among those of the credential |
| `context` | values of the [context](../../data-gateway/Security.md#context) of the query: only the keys the schema lets the client choose |
| `includeNull`, `includeEmpty` | a read keeps the properties that are `null`, or `""` and `[]` |
| `maxRows` | the most rows of a read, up to the `maxRows` of the role: one more is the error `invalid` (`TooManyRowsError`) |
| `batchSize` | the rows of each batch of a [stream](Streams.md) (1 to 10 000) |

```ts
const rows = await gateway.execute('Customers.map(p => ({ id: p.id, region: p.region }))', {},
	{ stage: 'default', view: 'shop.reader', includeNull: true })
```

What the credential can't choose (a stage, a view or a context key that isn't its) is refused by the gateway; the
client sends the options as they are.

## A query as a function {#lambda}

A query can be written as a function whose body is the query; the client sends the text of its body:

```ts
import { Countries, States } from './countries/domain/model'

await client.execute(() => Countries.bulkInsert().include(p => p.states), data)
const result = await client.execute(() => Countries.filter(p => p.iso3 === 'ARG')
	.include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C'))))
```

`Countries` and `States` are the `Queryable` of the model that [`dgw build`](Repositories.md#build) writes: the compiler
checks the properties, and the function is never run in Node. What goes is its text, so a variable of the program in
the lambda goes as its name, not as its value: declare it for the compiler and give its value in the data.

```ts
declare const minimum: number   // only for the compiler: its value is in the data
const rows = await client.execute(() => States.filter(p => p.id > minimum), { minimum: 30 })
```

What a compiler writes for an import (`model_1.Countries` of tsc in CommonJS, `(0, lib_1.count)(p.id)`,
`import_x.count` of esbuild) is taken away before the query goes. `queryText(query)` gives the text that would be sent;
`lambdaText(source)` and `cleanLambda(text)` are the steps it uses.

## How the rows arrive {#rows}

Since 0.17.0, with a gateway ≥ 9.50.0 and over `http(s)://`, the rows come in binary (`application/vnd.lambdaorm.rows`) in `execute`, the
named queries, the repositories and the interactive transactions. The large reads and the includes take from 20 to 40 % less time, with less memory;
one row in each call, the same. There is nothing to change: the values are the ones of the JSON (the dates are still texts).

An older gateway answers JSON, and so do the reads in streaming, the scripts, WebSocket and MCP.

## Plan and metadata {#metadata}

What a query would do, without running it:

| Method | What it answers |
| --- | --- |
| `plan(query, options?)` | the sentences it would run: `{ entity, dialect, source, sentence, children?, inMemory? }` (`QueryPlan`) |
| `model(query)` | the shape of its result: `[{ name, type, required?, enum?, children? }]` (`MetadataModel[]`) |
| `parameters(query)` | the variables it needs in its data: `[{ name, type, children? }]` (`MetadataParameter[]`) |
| `constraints(query)` | the constraints of its entities: `{ entity, constraints, children? }` (`MetadataConstraint`) |
| `metadata(query)` | its analysed tree: each sentence with its action, entity, columns, parameters and constraints (`Metadata`) |

```ts
const query = 'Orders.filter(p => p.customerId == customerId).include(p => p.details)'
const plan = await gateway.plan(query)
console.log(plan.dialect, plan.sentence)            // PostgreSQL SELECT o.OrderID AS "id", …
for (const child of plan.children ?? []) console.log(child.entity, child.sentence)
console.log(await gateway.parameters(query))        // [ { name: 'customerId', type: 'string' } ]
console.log(await gateway.model(query))             // [ { name: 'id', type: 'integer' }, …, { name: 'details', type: 'Orders.details[]', children: […] } ]
```

A query across sources has `inMemory`: what runs in memory after its sentences ([Cross source](../../queries/CrossSource.md)).
More in [Metadata](../../queries/Metadata.md).

## Named queries {#named-queries}

The queries of the projects of the schema (`application.projects`) can be called by their name,
`[<namespace>.]<query>`, with their parameters; the client never sees their text
([named queries](../../data-gateway/Rest.md#named-queries)).

```ts
const list = await gateway.queries()   // the ones this credential can use
for (const q of list) console.log(q.name, q.parameters.map(p => p.name), q.writes)
// Northwind.customersOf [ 'country' ] false

const customers = await gateway.query('Northwind.customersOf', { country: 'Germany' })
```

`queries()` answers `{ name, description?, parameters, model, writes }` for each one. `query(name, data?, options?)`
runs one; over MCP it calls the tool `query_[<namespace>__]<query>` (a tool name has no dot). Through the gateway, `query()`
 runs only the elements of `type: query`. A script of a project is called from another script with
`orm.executeQuery(name, data, options)`, and it is blocked until its tests pass
([a script in a project](../../usage/Script.md#a-script-with-a-name-in-a-project)).

[`dgw build`](Repositories.md#build) writes `queries.ts` when the schema has named queries: a class per namespace with
a method per query, typed by its parameters and its result:

```ts
import { NorthwindQueries } from './domain/queries'

const northwind = new NorthwindQueries(gateway)          // optional: QueryOptions of every query
const customers = await northwind.customersOf({ country: 'Germany' })
```

## Scripts {#scripts}

`executeScript<T = any>(script, data?, options?): Promise<T>` runs a [script of λORM](../../usage/Script.md): several
queries and the logic between them, in one transaction of the gateway. It answers the value of its last statement;
when it fails, nothing of it stays.

```ts
const script = `
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
`
const inserted = await client.executeScript(script, { country })
```

- The gateway needs `scripts: { enabled: true }` in its configuration, and the role the action `script`; without them
  the error is `forbidden`.
- `throw { status: 422, message: '…' }` in the script rolls it back and is the error of the call, with that status
  (`422` is the code `invalid`, `404` is `not_found`).
- In the gateway a script has `orm.execute(query, data)` and `orm.executeQuery(name, data, options)`. Its limits
  come only from the configuration (`scripts: { maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`): the
  `timeout` and `maxIterations` of `ScriptOptions` are ignored.
- The `stage` and `view` of its options are those of its transaction.

A script is one call; an [interactive transaction](Transactions.md) keeps the logic in the application.

## Writes that wait for a person {#approvals}

A write can [wait for a person to approve it](../../data-gateway/Security.md#approvals): `execute`, `query` or
`executeScript` answer `{ approval, status: 'pending', expiresAt, message }` at once, and `approval(id)` tells its
state (`pending`, `approved`, `done` with its `result`, `failed`, `rejected` with its `reason`, `expired`):

```ts
import { isApprovalPending } from '@lambdaorm/data-gateway-client-node'

const result = await gateway.execute('Products.deleteAll()')
if (isApprovalPending(result)) console.log((await gateway.approval(result.approval)).status)
```

The approvals are not available yet in the gateway: `approval()` answers the status 501.

## The schema {#schema}

`gateway.schema` reads the schema as the gateway loaded it, filtered by the role of the credential. A name that
doesn't exist fails with the code `not_found`.

| Method | What it answers |
| --- | --- |
| `schema.schema()` | the whole schema |
| `schema.version()` | `{ version }` of the schema |
| `schema.domain()` | the domain: entities and enums |
| `schema.entities()`, `schema.entity(name)` | the entities, or one |
| `schema.enums()`, `schema.enum(name)` | the enums, or one |
| `schema.sources()`, `schema.source(name)` | the sources: `{ name, dialect }` |
| `schema.mappings()`, `schema.mapping(name)`, `schema.entityMapping(mapping, entity)` | the mappings, one, or an entity in one |
| `schema.stages()`, `schema.stage(name)` | the stages, or one |
| `schema.views()` | the names of the views |
| `schema.search(text)` | entities, properties and relations whose name has the text, a line each: `{ matches, more?, hint?, didYouMean? }` |
| `schema.describe(entities)` | some entities, two lines each: `{ entities, notFound? }`, the names that don't exist with the closest ones |
| `schema.typings()` | the TypeScript declarations of the domain, as text |

`search` and `describe` are for large schemas: `Areas.type` searches only in `Areas`, more than 40 matches are counted
in `more`, and nothing found gives the closest names in `didYouMean`.

```ts
import fs from 'fs'

const found = await gateway.schema.search('customer')
console.log(found.matches, found.didYouMean)
const { entities } = await gateway.schema.describe(['Orders', 'Customers'])
fs.writeFileSync('model.d.ts', await gateway.schema.typings())
```

## The stages {#stages}

`gateway.stage` moves the data of a stage, with the actions `stage.export` and `stage.import` of the role:

```ts
if (await gateway.stage.exists('default')) {
	const data = await gateway.stage.export('default')    // the rows of every entity (SchemaData)
	await gateway.stage.import('test', data)          // another stage of the schema
}
```

Creating the tables of a stage, synchronizing it and the other commands of λORM are of the
[admin client](Admin.md#commands).

## The gateway {#gateway}

| Method | What it answers |
| --- | --- |
| `general.version()` | `{ version }` of the gateway |
| `general.health()` | `{ message, time, uptime }` |
| `general.ping()` | `{ message: 'pong', time? }`: the gateway answers, without checking the schema (on MCP, MCP's own `ping`) |
| `general.schemas()` | the schemas of the gateway and their state (`{ path, status, since?, restarts?, error? }`), on a connection to its root; REST and WebSocket |
| `whoami()` | the credential: `{ name, permissions, schema, scripts }` |

```ts
const root = await connect('http://localhost:8080')
for (const s of await root.general.schemas()) console.log(s.path, s.status)
```
