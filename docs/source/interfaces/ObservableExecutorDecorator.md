[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ObservableExecutorDecorator

# Interface: ObservableExecutorDecorator

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:70](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L70)

## Extends

- [`Executor`](Executor.md).[`ObservableExecutor`](ObservableExecutor.md)

## Methods

### currentTransaction()?

> `optional` **currentTransaction**(): [`Transaction`](../classes/Transaction.md) \| `undefined`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:58](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L58)

The transaction this code runs in (orm.transaction, orm.executeScript), or undefined outside one.

#### Returns

[`Transaction`](../classes/Transaction.md) \| `undefined`

#### Inherited from

[`Executor`](Executor.md).[`currentTransaction`](Executor.md#currenttransaction)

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

#### Inherited from

[`Executor`](Executor.md).[`execute`](Executor.md#execute)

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

#### Inherited from

[`Executor`](Executor.md).[`executeList`](Executor.md#executelist)

***

### onDataChange()

> **onDataChange**(`listener`): () => `void`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:65](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L65)

listens to the changes of the data, after their commit; answers the function that stops it (docs/info/DATA_EVENTS.md)

#### Parameters

##### listener

[`DataChangeListener`](../type-aliases/DataChangeListener.md)

#### Returns

> (): `void`

##### Returns

`void`

#### Inherited from

[`ObservableExecutor`](ObservableExecutor.md).[`onDataChange`](ObservableExecutor.md#ondatachange)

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

#### Inherited from

[`Executor`](Executor.md).[`stream`](Executor.md#stream)

***

### subscribe()

> **subscribe**(`observer`): `void`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:62](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L62)

#### Parameters

##### observer

[`ActionObserver`](../classes/ActionObserver.md)

#### Returns

`void`

#### Inherited from

[`ObservableExecutor`](ObservableExecutor.md).[`subscribe`](ObservableExecutor.md#subscribe)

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

#### Inherited from

[`Executor`](Executor.md).[`transaction`](Executor.md#transaction)

***

### unsubscribe()

> **unsubscribe**(`observer`): `void`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:63](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L63)

#### Parameters

##### observer

[`ActionObserver`](../classes/ActionObserver.md)

#### Returns

`void`

#### Inherited from

[`ObservableExecutor`](ObservableExecutor.md).[`unsubscribe`](ObservableExecutor.md#unsubscribe)

***

### useQueryBuilder()?

> `optional` **useQueryBuilder**(`builder`): `void`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:67](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L67)

how the executor builds a query of an expression (the outbox writes its events with it, docs/info/OUTBOX.md)

#### Parameters

##### builder

(`expression`, `options`) => [`Query`](../classes/Query.md)

#### Returns

`void`

#### Inherited from

[`ObservableExecutor`](ObservableExecutor.md).[`useQueryBuilder`](ObservableExecutor.md#usequerybuilder)
