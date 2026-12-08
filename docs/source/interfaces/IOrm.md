[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / IOrm

# Interface: IOrm

Defined in: [packages/lib/src/lib/orm/application/orm.ts:36](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L36)

## Properties

### exp

> **exp**: `Expressions`

Defined in: [packages/lib/src/lib/orm/application/orm.ts:41](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L41)

***

### outbox

> `readonly` **outbox**: [`Outbox`](Outbox.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:43](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L43)

the outbox of the changes of the data (infrastructure.outbox, docs/info/OUTBOX.md)

***

### schema

> **schema**: [`SchemaFacade`](../classes/SchemaFacade.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L39)

***

### stage

> **stage**: [`StageFacade`](../classes/StageFacade.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:38](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L38)

***

### state

> **state**: [`SchemaState`](../classes/SchemaState.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:40](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L40)

## Methods

### checkConnections()

> **checkConnections**(`options?`): `Promise`\<[`ConnectionCheck`](ConnectionCheck.md)[]\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:64](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L64)

Opens and releases a connection of each source: a database down, wrong credentials or a variable that is not set,
said at start and not in the first query. It doesn't throw: each source says whether it opened and why not.

#### Parameters

##### options?

[`CheckConnectionsOptions`](CheckConnectionsOptions.md)

#### Returns

`Promise`\<[`ConnectionCheck`](ConnectionCheck.md)[]\>

***

### constraints()

#### Call Signature

> **constraints**(`query`, `options?`): [`MetadataConstraint`](MetadataConstraint.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:90](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L90)

Get constraints of query

##### Parameters

###### query

`Function`

###### options?

[`QueryOptions`](QueryOptions.md)

##### Returns

[`MetadataConstraint`](MetadataConstraint.md)

Constraints of query

#### Call Signature

> **constraints**(`query`, `options?`): [`MetadataConstraint`](MetadataConstraint.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:91](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L91)

##### Parameters

###### query

`string`

###### options?

[`QueryOptions`](QueryOptions.md)

##### Returns

[`MetadataConstraint`](MetadataConstraint.md)

***

### dialect()

> **dialect**(`source`): [`Dialect`](../enumerations/Dialect.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L45)

#### Parameters

##### source

`string`

#### Returns

[`Dialect`](../enumerations/Dialect.md)

***

### end()

> **end**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:49](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L49)

#### Returns

`Promise`\<`void`\>

***

### execute()

#### Call Signature

> **execute**(`query`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:115](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L115)

Execute query

##### Parameters

###### query

`Function`

Query to execute

###### data?

`any`

Data with variables

###### options?

[`QueryOptions`](QueryOptions.md)

query options

##### Returns

`Promise`\<`any`\>

Result of execution

#### Call Signature

> **execute**(`query`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:116](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L116)

##### Parameters

###### query

`string`

###### data?

`any`

###### options?

[`QueryOptions`](QueryOptions.md)

##### Returns

`Promise`\<`any`\>

***

### executeQuery()

> **executeQuery**(`name`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:128](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L128)

runs a query or a script of a project by its name: the one its signature says ([namespace.]name), or its name (docs/info/APPLICATION.md)

#### Parameters

##### name

`string`

##### data?

`any`

##### options?

[`QueryOptions`](QueryOptions.md) | [`ScriptOptions`](ScriptOptions.md)

#### Returns

`Promise`\<`any`\>

***

### executeScript()

> **executeScript**(`script`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:144](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L144)

Evaluates a 3xpr script whose orm.execute calls all run in one transaction (also across sources)

#### Parameters

##### script

`string`

statements calling orm.execute(query, data, options), with variables, if, for, throw, return

##### data?

`any`

variables of the script (the script works on a copy)

##### options?

[`ScriptOptions`](ScriptOptions.md)

stage (…) of the script's transaction, shared by every orm.execute without its own; `timeout` (ms:
when it passes the loops stop, the transaction rolls back and the script rejects) and `maxIterations` (loop
iterations of the script, all loops together)

#### Returns

`Promise`\<`any`\>

the value of the last statement (or of `return`)

***

### executeStream()

#### Call Signature

> **executeStream**(`query`, `data?`, `options?`): `AsyncIterable`\<`any`[]\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:123](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L123)

A read in batches of at most options.batchSize rows (1 000 by default), with a cursor of the database (PF9 of
docs/roadmap/PERFORMANCE.md): the memory is of one batch, not of the whole result. Each batch as execute answers
its rows, with its includes. Stopping the iteration (break, return) closes the cursor.
`for await (const rows of orm.executeStream('Orders.include(p => p.lines)')) { … }`

##### Parameters

###### query

`Function`

###### data?

`any`

###### options?

[`StreamOptions`](StreamOptions.md)

##### Returns

`AsyncIterable`\<`any`[]\>

#### Call Signature

> **executeStream**(`query`, `data?`, `options?`): `AsyncIterable`\<`any`[]\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:124](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L124)

##### Parameters

###### query

`string`

###### data?

`any`

###### options?

[`StreamOptions`](StreamOptions.md)

##### Returns

`AsyncIterable`\<`any`[]\>

***

### executeTests()

> **executeTests**(`options?`): `Promise`\<[`AppFunctionTestReport`](AppFunctionTestReport.md)[]\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:126](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L126)

runs the tests of the functions and of the scripts of the projects and keeps their results: each one is blocked until they pass

#### Parameters

##### options?

[`AppTestOptions`](AppTestOptions.md)

#### Returns

`Promise`\<[`AppFunctionTestReport`](AppFunctionTestReport.md)[]\>

***

### init()

> **init**(`configPath?`, `connect?`): `Promise`\<[`Schema`](Schema.md)\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:48](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L48)

#### Parameters

##### configPath?

`string`

##### connect?

`boolean`

#### Returns

`Promise`\<[`Schema`](Schema.md)\>

***

### metadata()

#### Call Signature

> **metadata**(`query`, `options?`): [`Metadata`](Metadata.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:97](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L97)

Get metadata of query

##### Parameters

###### query

`Function`

###### options?

[`QueryOptions`](QueryOptions.md)

##### Returns

[`Metadata`](Metadata.md)

metadata of query

#### Call Signature

> **metadata**(`query`, `options?`): [`Metadata`](Metadata.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:98](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L98)

##### Parameters

###### query

`string`

###### options?

[`QueryOptions`](QueryOptions.md)

##### Returns

[`Metadata`](Metadata.md)

***

### model()

#### Call Signature

> **model**(`query`, `options?`): [`MetadataModel`](MetadataModel.md)[]

Defined in: [packages/lib/src/lib/orm/application/orm.ts:76](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L76)

Get model of query

##### Parameters

###### query

`Function`

###### options?

[`QueryOptions`](QueryOptions.md)

##### Returns

[`MetadataModel`](MetadataModel.md)[]

Model of query

#### Call Signature

> **model**(`query`, `options?`): [`MetadataModel`](MetadataModel.md)[]

Defined in: [packages/lib/src/lib/orm/application/orm.ts:77](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L77)

##### Parameters

###### query

`string`

###### options?

[`QueryOptions`](QueryOptions.md)

##### Returns

[`MetadataModel`](MetadataModel.md)[]

***

### normalize()

#### Call Signature

> **normalize**(`query`): `string`

Defined in: [packages/lib/src/lib/orm/application/orm.ts:69](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L69)

Normalize query

##### Parameters

###### query

`Function`

##### Returns

`string`

Expression normalized

#### Call Signature

> **normalize**(`query`): `string`

Defined in: [packages/lib/src/lib/orm/application/orm.ts:70](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L70)

##### Parameters

###### query

`string`

##### Returns

`string`

***

### observeWith()

> **observeWith**(`config`): `void`

Defined in: [packages/lib/src/lib/orm/application/orm.ts:54](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L54)

Spans and metrics of this Orm with a configuration that is not the one of its schema: the one of an application or
a gateway for a schema without infrastructure.observability (it doesn't start an SDK: whoever gives it has one)

#### Parameters

##### config

[`ResolvedObservability`](ResolvedObservability.md)

#### Returns

`void`

***

### onDataChange()

> **onDataChange**(`listener`): () => `void`

Defined in: [packages/lib/src/lib/orm/application/orm.ts:59](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L59)

Listens to the changes of the data that go through this Orm (docs/info/DATA_EVENTS.md): the changes of a commit,
together and in order, after it. Answers the function that stops it.

#### Parameters

##### listener

[`DataChangeListener`](../type-aliases/DataChangeListener.md)

#### Returns

> (): `void`

##### Returns

`void`

***

### parameters()

#### Call Signature

> **parameters**(`query`): [`MetadataParameter`](MetadataParameter.md)[]

Defined in: [packages/lib/src/lib/orm/application/orm.ts:83](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L83)

Get parameters of query

##### Parameters

###### query

`Function`

##### Returns

[`MetadataParameter`](MetadataParameter.md)[]

Parameters of query

#### Call Signature

> **parameters**(`query`, `options?`): [`MetadataParameter`](MetadataParameter.md)[]

Defined in: [packages/lib/src/lib/orm/application/orm.ts:84](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L84)

##### Parameters

###### query

`string`

###### options?

[`QueryOptions`](QueryOptions.md)

##### Returns

[`MetadataParameter`](MetadataParameter.md)[]

***

### plan()

#### Call Signature

> **plan**(`query`, `options?`): [`QueryPlan`](QueryPlan.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:105](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L105)

##### Parameters

###### query

`Function`

###### options?

[`QueryOptions`](QueryOptions.md)

##### Returns

[`QueryPlan`](QueryPlan.md)

#### Call Signature

> **plan**(`query`, `options?`): [`QueryPlan`](QueryPlan.md)

Defined in: [packages/lib/src/lib/orm/application/orm.ts:106](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L106)

##### Parameters

###### query

`string`

###### options?

[`QueryOptions`](QueryOptions.md)

##### Returns

[`QueryPlan`](QueryPlan.md)

***

### transaction()

> **transaction**(`options`, `callback`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/orm/application/orm.ts:134](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L134)

transaction

#### Parameters

##### options

query options

[`QueryOptions`](QueryOptions.md) | `undefined`

##### callback

(`tr`) => `Promise`\<`void`\>

#### Returns

`Promise`\<`void`\>
