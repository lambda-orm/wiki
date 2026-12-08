[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / QueryExecutorImpl

# Class: QueryExecutorImpl

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:29](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L29)

## Implements

- [`QueryExecutor`](../interfaces/QueryExecutor.md)
- [`QueryInternalExecutor`](../interfaces/QueryInternalExecutor.md)

## Constructors

### Constructor

> **new QueryExecutorImpl**(`connectionFacade`, `languages`, `schemaState`, `expressions`, `_options`, `helper`, `transactional?`, `connections?`, `_changes?`): `QueryExecutorImpl`

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:41](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L41)

#### Parameters

##### connectionFacade

[`ConnectionFacade`](ConnectionFacade.md)

##### languages

[`LanguagesService`](LanguagesService.md)

##### schemaState

[`SchemaState`](SchemaState.md)

##### expressions

`Expressions`

##### \_options

[`QueryOptions`](../interfaces/QueryOptions.md)

##### helper

[`OrmH3lp`](OrmH3lp.md)

##### transactional?

`boolean` = `false`

##### connections?

`SourceConnections`

##### \_changes?

[`DataChange`](../interfaces/DataChange.md)[] = `[]`

the writes that went well, shared by the executors of a transaction (docs/info/DATA_EVENTS.md)

#### Returns

`QueryExecutorImpl`

## Accessors

### changes

#### Get Signature

> **get** **changes**(): [`DataChange`](../interfaces/DataChange.md)[]

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:70](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L70)

the writes it made that went well (docs/info/DATA_EVENTS.md): its executor emits them after the commit

##### Returns

[`DataChange`](../interfaces/DataChange.md)[]

the writes it made that went well (docs/info/DATA_EVENTS.md): its executor emits them after the commit

#### Implementation of

[`QueryExecutor`](../interfaces/QueryExecutor.md).[`changes`](../interfaces/QueryExecutor.md#changes)

***

### options

#### Get Signature

> **get** **options**(): [`QueryOptions`](../interfaces/QueryOptions.md)

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:66](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L66)

##### Returns

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Implementation of

[`QueryExecutor`](../interfaces/QueryExecutor.md).[`options`](../interfaces/QueryExecutor.md#options)

## Methods

### \_execute()

> **\_execute**(`query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:241](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L241)

#### Parameters

##### query

[`Query`](Query.md)

##### data

[`Data`](Data.md)

#### Returns

`Promise`\<`any`\>

#### Implementation of

[`QueryInternalExecutor`](../interfaces/QueryInternalExecutor.md).[`_execute`](../interfaces/QueryInternalExecutor.md#_execute)

***

### apart()

> **apart**(`source`): `Promise`\<\{ `executor`: [`QueryInternalExecutor`](../interfaces/QueryInternalExecutor.md); `release`: () => `Promise`\<`void`\>; \} \| `undefined`\>

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:125](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L125)

An executor of reads with a connection of its own to the source, out of a transaction and only if the pool has one
free now (PF6): the includes run in parallel on it. Release it when done. Undefined: run on this one

#### Parameters

##### source

`string`

#### Returns

`Promise`\<\{ `executor`: [`QueryInternalExecutor`](../interfaces/QueryInternalExecutor.md); `release`: () => `Promise`\<`void`\>; \} \| `undefined`\>

#### Implementation of

[`QueryInternalExecutor`](../interfaces/QueryInternalExecutor.md).[`apart`](../interfaces/QueryInternalExecutor.md#apart)

***

### commit()

> **commit**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:113](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L113)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`QueryExecutor`](../interfaces/QueryExecutor.md).[`commit`](../interfaces/QueryExecutor.md#commit)

***

### execute()

> **execute**(`query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:135](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L135)

#### Parameters

##### query

[`Query`](Query.md)

##### data

`any`

#### Returns

`Promise`\<`any`\>

#### Implementation of

[`QueryExecutor`](../interfaces/QueryExecutor.md).[`execute`](../interfaces/QueryExecutor.md#execute)

***

### release()

> **release**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:121](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L121)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`QueryExecutor`](../interfaces/QueryExecutor.md).[`release`](../interfaces/QueryExecutor.md#release)

***

### rollback()

> **rollback**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:117](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L117)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`QueryExecutor`](../interfaces/QueryExecutor.md).[`rollback`](../interfaces/QueryExecutor.md#rollback)

***

### stream()

> **stream**(`query`, `data`, `batchSize`): `AsyncGenerator`\<`any`[]\>

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts:196](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryExecutor.ts#L196)

A read in batches of at most batchSize rows (PF9 of docs/roadmap/PERFORMANCE.md): the main query with a cursor on
a connection of its own, and the includes of each batch on the connections of this executor (a cursor of MySQL or
SQL Server keeps its connection busy until its end). Each batch comes as execute answers it

#### Parameters

##### query

[`Query`](Query.md)

##### data

`any`

##### batchSize

`number`

#### Returns

`AsyncGenerator`\<`any`[]\>

#### Implementation of

[`QueryExecutor`](../interfaces/QueryExecutor.md).[`stream`](../interfaces/QueryExecutor.md#stream)
