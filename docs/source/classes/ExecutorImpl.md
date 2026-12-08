[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ExecutorImpl

# Class: ExecutorImpl

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:17](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L17)

## Implements

- [`Executor`](../interfaces/Executor.md)
- [`ObservableExecutor`](../interfaces/ObservableExecutor.md)

## Constructors

### Constructor

> **new ExecutorImpl**(`connectionFacade`, `languages`, `schemaState`, `expressions`, `helper`): `ExecutorImpl`

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:63](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L63)

#### Parameters

##### connectionFacade

[`ConnectionFacade`](ConnectionFacade.md)

##### languages

[`LanguagesService`](LanguagesService.md)

##### schemaState

[`SchemaState`](SchemaState.md)

##### expressions

`Expressions`

##### helper

[`OrmH3lp`](OrmH3lp.md)

#### Returns

`ExecutorImpl`

## Methods

### currentTransaction()

> **currentTransaction**(): [`Transaction`](Transaction.md) \| `undefined`

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:85](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L85)

The transaction this code runs in, or undefined outside a transaction.

#### Returns

[`Transaction`](Transaction.md) \| `undefined`

#### Implementation of

[`Executor`](../interfaces/Executor.md).[`currentTransaction`](../interfaces/Executor.md#currenttransaction)

***

### execute()

> **execute**(`query`, `data`, `options`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:89](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L89)

#### Parameters

##### query

[`Query`](Query.md)

##### data

`any`

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

`Promise`\<`any`\>

#### Implementation of

[`Executor`](../interfaces/Executor.md).[`execute`](../interfaces/Executor.md#execute)

***

### executeList()

> **executeList**(`queries`, `options`): `Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:151](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L151)

#### Parameters

##### queries

[`Query`](Query.md)[]

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

`Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

#### Implementation of

[`Executor`](../interfaces/Executor.md).[`executeList`](../interfaces/Executor.md#executelist)

***

### onDataChange()

> **onDataChange**(`listener`): () => `void`

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:135](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L135)

listens to the changes of the data, after their commit; answers the function that stops it (docs/info/DATA_EVENTS.md)

#### Parameters

##### listener

[`DataChangeListener`](../type-aliases/DataChangeListener.md)

#### Returns

> (): `void`

##### Returns

`void`

#### Implementation of

[`ObservableExecutor`](../interfaces/ObservableExecutor.md).[`onDataChange`](../interfaces/ObservableExecutor.md#ondatachange)

***

### stream()

> **stream**(`query`, `data`, `options`, `batchSize`): `AsyncGenerator`\<`any`[]\>

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:119](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L119)

A read in batches (PF9 of docs/roadmap/PERFORMANCE.md), with the listeners of reads at its start and its end. Inside
a transaction it reads on its connection, whole, and gives it in batches: a cursor would keep the connection of the
transaction busy

#### Parameters

##### query

[`Query`](Query.md)

##### data

`any`

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

##### batchSize

`number`

#### Returns

`AsyncGenerator`\<`any`[]\>

#### Implementation of

[`Executor`](../interfaces/Executor.md).[`stream`](../interfaces/Executor.md#stream)

***

### subscribe()

> **subscribe**(`observer`): `void`

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:72](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L72)

#### Parameters

##### observer

[`ActionObserver`](ActionObserver.md)

#### Returns

`void`

#### Implementation of

[`ObservableExecutor`](../interfaces/ObservableExecutor.md).[`subscribe`](../interfaces/ObservableExecutor.md#subscribe)

***

### transaction()

> **transaction**(`options`, `callback`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:193](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L193)

Create a transaction: commit when the callback ends, rollback (and rethrow its error) when it fails.
Inside a transaction in course, the callback joins it: the outer transaction commits or rolls back.
A transaction can run on several stages (an execution with another stage joins it too); all of them share the
connections, one per source, and commit or roll back together.

#### Parameters

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

##### callback

(`tr`) => `Promise`\<`void`\>

Code to be executed in transaction

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`Executor`](../interfaces/Executor.md).[`transaction`](../interfaces/Executor.md#transaction)

***

### unsubscribe()

> **unsubscribe**(`observer`): `void`

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:76](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L76)

#### Parameters

##### observer

[`ActionObserver`](ActionObserver.md)

#### Returns

`void`

#### Implementation of

[`ObservableExecutor`](../interfaces/ObservableExecutor.md).[`unsubscribe`](../interfaces/ObservableExecutor.md#unsubscribe)

***

### useQueryBuilder()

> **useQueryBuilder**(`builder`): `void`

Defined in: [packages/lib/src/lib/execution/application/services/executor.ts:30](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/executor.ts#L30)

how the executor builds a query of an expression (the outbox writes its events with it, docs/info/OUTBOX.md)

#### Parameters

##### builder

(`expression`, `options`) => [`Query`](Query.md)

#### Returns

`void`

#### Implementation of

[`ObservableExecutor`](../interfaces/ObservableExecutor.md).[`useQueryBuilder`](../interfaces/ObservableExecutor.md#usequerybuilder)
