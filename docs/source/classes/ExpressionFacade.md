[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ExpressionFacade

# Class: ExpressionFacade

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:26](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L26)

## Constructors

### Constructor

> **new ExpressionFacade**(`sentenceFacade`, `schemaState`, `languages`, `executor`, `expressions`, `cache`, `helper`): `ExpressionFacade`

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:32](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L32)

#### Parameters

##### sentenceFacade

[`SentenceFacade`](SentenceFacade.md)

##### schemaState

[`SchemaState`](SchemaState.md)

##### languages

[`LanguagesService`](LanguagesService.md)

##### executor

[`Executor`](../interfaces/Executor.md)

##### expressions

`Expressions`

##### cache

`ICache`\<`string`, [`Query`](Query.md)\>

##### helper

[`OrmH3lp`](OrmH3lp.md)

#### Returns

`ExpressionFacade`

## Properties

### transformations

> `readonly` **transformations**: `TransformationQuery`

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:50](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L50)

the transformations of the projects in a query (docs/info/APPLICATION.md §7)

## Methods

### build()

> **build**(`query`, `options?`): [`Query`](Query.md)

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:63](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L63)

#### Parameters

##### query

`string`

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

[`Query`](Query.md)

***

### crossSourcePlan()

> **crossSourcePlan**(`query`, `options?`): `CrossSourcePlan` \| `undefined`

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:59](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L59)

the plan of a query across sources (docs/info/CROSS_SOURCE.md), or undefined when it doesn't need it

#### Parameters

##### query

`string`

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

`CrossSourcePlan` \| `undefined`

***

### execute()

> **execute**(`query`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:101](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L101)

#### Parameters

##### query

`string`

##### data?

`any` = `{}`

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

`Promise`\<`any`\>

***

### executeList()

> **executeList**(`queries`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:110](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L110)

#### Parameters

##### queries

`string`[]

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

`Promise`\<`any`\>

***

### executeScript()

> **executeScript**(`script`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:118](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L118)

#### Parameters

##### script

`string`

##### data?

`any` = `{}`

##### options?

[`ScriptOptions`](../interfaces/ScriptOptions.md)

#### Returns

`Promise`\<`any`\>

***

### plan()

> **plan**(`query`, `options?`): [`QueryPlan`](../interfaces/QueryPlan.md)

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:67](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L67)

#### Parameters

##### query

`string`

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

[`QueryPlan`](../interfaces/QueryPlan.md)

***

### solveQueryOptions()

> **solveQueryOptions**(`options?`): [`QueryOptions`](../interfaces/QueryOptions.md)

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:81](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L81)

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

[`QueryOptions`](../interfaces/QueryOptions.md)

***

### stream()

> **stream**(`query`, `data?`, `options?`, `batchSize?`): `AsyncIterable`\<`any`[]\>

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:106](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L106)

a read in batches of at most batchSize rows (PF9 of docs/roadmap/PERFORMANCE.md)

#### Parameters

##### query

`string`

##### data?

`any` = `{}`

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### batchSize?

`number` = `DEFAULT_BATCH_SIZE`

#### Returns

`AsyncIterable`\<`any`[]\>

***

### transaction()

> **transaction**(`options?`, `callback`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:114](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L114)

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md) | `undefined`

##### callback

(`tr`) => `Promise`\<`void`\>

#### Returns

`Promise`\<`void`\>

***

### transformationPlan()

> **transformationPlan**(`query`): `TransformationPlan` \| `undefined`

Defined in: [packages/lib/src/lib/expressions/application/facade.ts:52](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/facade.ts#L52)

#### Parameters

##### query

`string`

#### Returns

`TransformationPlan` \| `undefined`
