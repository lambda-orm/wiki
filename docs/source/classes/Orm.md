[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Orm

# Class: Orm

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:36](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L36)

Facade through which you can access all the functionalities of the library.

## Implements

- [`IOrm`](../interfaces/IOrm.md)

## Constructors

### Constructor

> **new Orm**(`_logger?`): `Orm`

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:63](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L63)

#### Parameters

##### \_logger?

[`Logger`](Logger.md)

#### Returns

`Orm`

## Properties

### connection

> **connection**: [`ConnectionFacade`](ConnectionFacade.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:37](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L37)

***

### exp

> **exp**: `Expressions`

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L39)

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`exp`](../interfaces/IOrm.md#exp)

***

### helper

> **helper**: [`OrmH3lp`](OrmH3lp.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:43](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L43)

***

### language

> **language**: [`LanguagesService`](LanguagesService.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:38](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L38)

***

### outbox

> `readonly` **outbox**: [`OutboxService`](OutboxService.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:49](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L49)

the outbox of the changes of the data (infrastructure.outbox, docs/info/OUTBOX.md)

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`outbox`](../interfaces/IOrm.md#outbox)

***

### schema

> **schema**: [`SchemaFacade`](SchemaFacade.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:40](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L40)

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`schema`](../interfaces/IOrm.md#schema)

***

### stage

> **stage**: [`StageFacade`](StageFacade.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:42](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L42)

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`stage`](../interfaces/IOrm.md#stage)

***

### state

> **state**: [`SchemaState`](SchemaState.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:41](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L41)

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`state`](../interfaces/IOrm.md#state)

## Accessors

### defaultStage

#### Get Signature

> **get** **defaultStage**(): [`Stage`](../interfaces/Stage.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:94](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L94)

##### Returns

[`Stage`](../interfaces/Stage.md)

***

### logger

#### Get Signature

> **get** **logger**(): [`Logger`](Logger.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:86](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L86)

##### Returns

[`Logger`](Logger.md)

#### Set Signature

> **set** **logger**(`value`): `void`

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:90](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L90)

##### Parameters

###### value

[`Logger`](Logger.md)

##### Returns

`void`

## Methods

### checkConnections()

> **checkConnections**(`options?`): `Promise`\<[`ConnectionCheck`](../interfaces/ConnectionCheck.md)[]\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:481](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L481)

Opens and releases a connection of each source: a database down, wrong credentials or a variable that is not set,
said at start and not in the first query. It doesn't throw: each source says whether it opened and why not.

#### Parameters

##### options?

[`CheckConnectionsOptions`](../interfaces/CheckConnectionsOptions.md) = `{}`

#### Returns

`Promise`\<[`ConnectionCheck`](../interfaces/ConnectionCheck.md)[]\>

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`checkConnections`](../interfaces/IOrm.md#checkconnections)

***

### constraints()

#### Call Signature

> **constraints**(`query`, `options?`): [`MetadataConstraint`](../interfaces/MetadataConstraint.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:291](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L291)

Get constraints of query

##### Parameters

###### query

`Function`

query expression

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### Returns

[`MetadataConstraint`](../interfaces/MetadataConstraint.md)

Constraints of query

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`constraints`](../interfaces/IOrm.md#constraints)

#### Call Signature

> **constraints**(`query`, `options?`): [`MetadataConstraint`](../interfaces/MetadataConstraint.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:292](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L292)

Get constraints of query

##### Parameters

###### query

`string`

query expression

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### Returns

[`MetadataConstraint`](../interfaces/MetadataConstraint.md)

Constraints of query

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`constraints`](../interfaces/IOrm.md#constraints)

***

### dialect()

> **dialect**(`source`): [`Dialect`](../enumerations/Dialect.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:242](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L242)

Get dialect of source

#### Parameters

##### source

`string`

Name of source

#### Returns

[`Dialect`](../enumerations/Dialect.md)

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`dialect`](../interfaces/IOrm.md#dialect)

***

### end()

> **end**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:184](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L184)

Frees the resources used, for example the connection pools

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`end`](../interfaces/IOrm.md#end)

***

### execute()

#### Call Signature

> **execute**(`query`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:330](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L330)

Execute query

##### Parameters

###### query

`Function`

query expression

###### data?

`any`

Data with variables

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

options of execution

##### Returns

`Promise`\<`any`\>

Result of execution

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`execute`](../interfaces/IOrm.md#execute)

#### Call Signature

> **execute**(`query`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:331](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L331)

Execute query

##### Parameters

###### query

`string`

query expression

###### data?

`any`

Data with variables

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

options of execution

##### Returns

`Promise`\<`any`\>

Result of execution

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`execute`](../interfaces/IOrm.md#execute)

***

### executeQuery()

> **executeQuery**(`name`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:428](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L428)

Runs a query or a script of a project by its name (docs/info/APPLICATION.md); a script once its tests pass

#### Parameters

##### name

`string`

the name its signature says ([namespace.]name, as crm.companiesByLikeName), or its name

##### data?

`any` = `{}`

its parameters

##### options?

of the query, or of the script (timeout, maxIterations)

[`QueryOptions`](../interfaces/QueryOptions.md) | [`ScriptOptions`](../interfaces/ScriptOptions.md)

#### Returns

`Promise`\<`any`\>

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`executeQuery`](../interfaces/IOrm.md#executequery)

***

### executeScript()

> **executeScript**(`script`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:448](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L448)

Evaluates a 3xpr script whose orm.execute calls all run in one transaction (also across sources):
commit when it ends, rollback and rethrow when anything fails.

#### Parameters

##### script

`string`

statements calling orm.execute(query, data, options), with variables, if, for, throw, return

##### data?

`any` = `{}`

variables of the script (the script works on a copy)

##### options?

[`ScriptOptions`](../interfaces/ScriptOptions.md)

stage (…) of the script's transaction, shared by every orm.execute without its own; `timeout` (ms:
when it passes the loops stop, the transaction rolls back and the script rejects) and `maxIterations` (loop
iterations of the script, all loops together)

#### Returns

`Promise`\<`any`\>

the value of the last statement (or of `return`)

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`executeScript`](../interfaces/IOrm.md#executescript)

***

### executeStream()

#### Call Signature

> **executeStream**(`query`, `data?`, `options?`): `AsyncIterable`\<`any`[]\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:352](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L352)

A read in batches of at most options.batchSize rows (1 000 by default), with a cursor of the database (PF9 of
docs/roadmap/PERFORMANCE.md). Stopping the iteration closes the cursor.

##### Parameters

###### query

`Function`

query expression: a read

###### data?

`any`

Data with variables

###### options?

[`StreamOptions`](../interfaces/StreamOptions.md)

options of execution and batchSize

##### Returns

`AsyncIterable`\<`any`[]\>

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`executeStream`](../interfaces/IOrm.md#executestream)

#### Call Signature

> **executeStream**(`query`, `data?`, `options?`): `AsyncIterable`\<`any`[]\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:353](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L353)

A read in batches of at most options.batchSize rows (1 000 by default), with a cursor of the database (PF9 of
docs/roadmap/PERFORMANCE.md). Stopping the iteration closes the cursor.

##### Parameters

###### query

`string`

query expression: a read

###### data?

`any`

Data with variables

###### options?

[`StreamOptions`](../interfaces/StreamOptions.md)

options of execution and batchSize

##### Returns

`AsyncIterable`\<`any`[]\>

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`executeStream`](../interfaces/IOrm.md#executestream)

***

### executeTests()

> **executeTests**(`options?`): `Promise`\<[`AppFunctionTestReport`](../interfaces/AppFunctionTestReport.md)[]\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:385](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L385)

Runs the tests of the functions and of the scripts of the projects (docs/info/APPLICATION.md) and keeps their
results in paths.state: each one is blocked until its tests pass. Each function runs after the ones it calls: in
3xpr (an expression function, the base of a dialect function) and on a source of each dialect of the stage (a
dialect function). A script runs with the data of each test on the stage, in a transaction that rolls back.

#### Parameters

##### options?

[`AppTestOptions`](../interfaces/AppTestOptions.md) = `{}`

#### Returns

`Promise`\<[`AppFunctionTestReport`](../interfaces/AppFunctionTestReport.md)[]\>

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`executeTests`](../interfaces/IOrm.md#executetests)

***

### init()

> **init**(`source?`, `connect?`): `Promise`\<[`Schema`](../interfaces/Schema.md)\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:103](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L103)

initialize the orm library

#### Parameters

##### source?

optional parameter to specify the location of the configuration file. In the case that it is not passed, it is assumed that it is "lambdaORM.yaml" in the root of the project

`string` | [`Schema`](../interfaces/Schema.md)

##### connect?

`boolean` = `true`

#### Returns

`Promise`\<[`Schema`](../interfaces/Schema.md)\>

promise void

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`init`](../interfaces/IOrm.md#init)

***

### metadata()

#### Call Signature

> **metadata**(`query`, `options?`): [`Metadata`](../interfaces/Metadata.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:303](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L303)

Get metadata of query

##### Parameters

###### query

`Function`

query expression

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### Returns

[`Metadata`](../interfaces/Metadata.md)

metadata of query

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`metadata`](../interfaces/IOrm.md#metadata)

#### Call Signature

> **metadata**(`query`, `options?`): [`Metadata`](../interfaces/Metadata.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:304](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L304)

Get metadata of query

##### Parameters

###### query

`string`

query expression

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### Returns

[`Metadata`](../interfaces/Metadata.md)

metadata of query

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`metadata`](../interfaces/IOrm.md#metadata)

***

### model()

#### Call Signature

> **model**(`query`, `options?`): [`MetadataModel`](../interfaces/MetadataModel.md)[]

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:263](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L263)

Get model of query

##### Parameters

###### query

`Function`

query expression

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### Returns

[`MetadataModel`](../interfaces/MetadataModel.md)[]

Model of query

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`model`](../interfaces/IOrm.md#model)

#### Call Signature

> **model**(`query`, `options?`): [`MetadataModel`](../interfaces/MetadataModel.md)[]

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:264](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L264)

Get model of query

##### Parameters

###### query

`string`

query expression

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### Returns

[`MetadataModel`](../interfaces/MetadataModel.md)[]

Model of query

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`model`](../interfaces/IOrm.md#model)

***

### normalize()

#### Call Signature

> **normalize**(`query`): `string`

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:251](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L251)

Normalize query

##### Parameters

###### query

`Function`

query expression

##### Returns

`string`

Expression normalized

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`normalize`](../interfaces/IOrm.md#normalize)

#### Call Signature

> **normalize**(`query`): `string`

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:252](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L252)

Normalize query

##### Parameters

###### query

`string`

query expression

##### Returns

`string`

Expression normalized

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`normalize`](../interfaces/IOrm.md#normalize)

***

### observeWith()

> **observeWith**(`config`): `void`

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:209](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L209)

Spans and metrics of this Orm with a configuration that is not the one of its schema: the one of an application or
a gateway for a schema without infrastructure.observability (it doesn't start an SDK: whoever gives it has one).
The trace conditions of the entities of the schema (observability.trace) still decide for them.

#### Parameters

##### config

[`ResolvedObservability`](../interfaces/ResolvedObservability.md)

#### Returns

`void`

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`observeWith`](../interfaces/IOrm.md#observewith)

***

### onDataChange()

> **onDataChange**(`listener`): () => `void`

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:477](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L477)

Listens to the changes of the data that go through this Orm (docs/info/DATA_EVENTS.md): the changes of a commit,
together and in order, after it; a rollback emits nothing. The listener isn't awaited: it doesn't slow nor fail a
write, and its error goes to the log. Answers the function that stops it.

#### Parameters

##### listener

[`DataChangeListener`](../type-aliases/DataChangeListener.md)

#### Returns

> (): `void`

##### Returns

`void`

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`onDataChange`](../interfaces/IOrm.md#ondatachange)

***

### parameters()

#### Call Signature

> **parameters**(`query`, `options?`): [`MetadataParameter`](../interfaces/MetadataParameter.md)[]

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:278](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L278)

Get parameters of query

##### Parameters

###### query

`Function`

query expression

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### Returns

[`MetadataParameter`](../interfaces/MetadataParameter.md)[]

Parameters of query

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`parameters`](../interfaces/IOrm.md#parameters)

#### Call Signature

> **parameters**(`query`, `options?`): [`MetadataParameter`](../interfaces/MetadataParameter.md)[]

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:279](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L279)

Get parameters of query

##### Parameters

###### query

`string`

query expression

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### Returns

[`MetadataParameter`](../interfaces/MetadataParameter.md)[]

Parameters of query

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`parameters`](../interfaces/IOrm.md#parameters)

***

### plan()

#### Call Signature

> **plan**(`query`, `options?`): [`QueryPlan`](../interfaces/QueryPlan.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:315](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L315)

Get getInfo of query

##### Parameters

###### query

`Function`

query expression

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

options of execution

##### Returns

[`QueryPlan`](../interfaces/QueryPlan.md)

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`plan`](../interfaces/IOrm.md#plan)

#### Call Signature

> **plan**(`query`, `options?`): [`QueryPlan`](../interfaces/QueryPlan.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:316](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L316)

Get getInfo of query

##### Parameters

###### query

`string`

query expression

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

options of execution

##### Returns

[`QueryPlan`](../interfaces/QueryPlan.md)

##### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`plan`](../interfaces/IOrm.md#plan)

***

### subscribe()

> **subscribe**(`observer`): `void`

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:464](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L464)

#### Parameters

##### observer

[`ActionObserver`](ActionObserver.md)

#### Returns

`void`

***

### transaction()

> **transaction**(`options`, `callback`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:372](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L372)

Create a transaction

#### Parameters

##### options

options of execution

[`QueryOptions`](../interfaces/QueryOptions.md) | `undefined`

##### callback

(`tr`) => `Promise`\<`void`\>

Code to be executed in transaction

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`IOrm`](../interfaces/IOrm.md).[`transaction`](../interfaces/IOrm.md#transaction)

***

### unsubscribe()

> **unsubscribe**(`observer`): `void`

Defined in: [packages/lib/src/lib/orm/infrastructure/orm.ts:468](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/orm.ts#L468)

#### Parameters

##### observer

[`ActionObserver`](ActionObserver.md)

#### Returns

`void`
