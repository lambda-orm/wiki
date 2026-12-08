[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ObservableExecutor

# Interface: ObservableExecutor

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:61](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L61)

## Extended by

- [`ObservableExecutorDecorator`](ObservableExecutorDecorator.md)

## Methods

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

***

### subscribe()

> **subscribe**(`observer`): `void`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:62](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L62)

#### Parameters

##### observer

[`ActionObserver`](../classes/ActionObserver.md)

#### Returns

`void`

***

### unsubscribe()

> **unsubscribe**(`observer`): `void`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:63](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L63)

#### Parameters

##### observer

[`ActionObserver`](../classes/ActionObserver.md)

#### Returns

`void`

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
