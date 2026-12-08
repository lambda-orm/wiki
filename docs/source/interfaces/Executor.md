[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Executor

# Interface: Executor

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:51](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L51)

## Extended by

- [`ObservableExecutorDecorator`](ObservableExecutorDecorator.md)

## Methods

### currentTransaction()?

> `optional` **currentTransaction**(): [`Transaction`](../classes/Transaction.md) \| `undefined`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:58](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L58)

The transaction this code runs in (orm.transaction, orm.executeScript), or undefined outside one.

#### Returns

[`Transaction`](../classes/Transaction.md) \| `undefined`

***

### execute()

> **execute**(`query`, `data`, `options`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:52](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L52)

#### Parameters

##### query

[`Query`](../classes/Query.md)

##### data

`any`

##### options

[`QueryOptions`](QueryOptions.md)

#### Returns

`Promise`\<`any`\>

***

### executeList()

> **executeList**(`queries`, `options`): `Promise`\<[`ExecuteResult`](ExecuteResult.md)[]\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:53](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L53)

#### Parameters

##### queries

[`Query`](../classes/Query.md)[]

##### options

[`QueryOptions`](QueryOptions.md)

#### Returns

`Promise`\<[`ExecuteResult`](ExecuteResult.md)[]\>

***

### stream()?

> `optional` **stream**(`query`, `data`, `options`, `batchSize`): `AsyncIterable`\<`any`[]\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:55](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L55)

a read in batches of at most batchSize rows, with a cursor of the database (PF9 of docs/roadmap/PERFORMANCE.md)

#### Parameters

##### query

[`Query`](../classes/Query.md)

##### data

`any`

##### options

[`QueryOptions`](QueryOptions.md)

##### batchSize

`number`

#### Returns

`AsyncIterable`\<`any`[]\>

***

### transaction()

> **transaction**(`options`, `callback`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:56](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L56)

#### Parameters

##### options

[`QueryOptions`](QueryOptions.md)

##### callback

(`tr`) => `Promise`\<`void`\>

#### Returns

`Promise`\<`void`\>
