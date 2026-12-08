[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ActionObserver

# Abstract Class: ActionObserver

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:24](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L24)

## Extended by

- [`ExecutionActionObserver`](ExecutionActionObserver.md)

## Constructors

### Constructor

> **new ActionObserver**(`on`, `condition?`, `transactional?`): `ActionObserver`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:28](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L28)

#### Parameters

##### on

[`SentenceCategory`](../enumerations/SentenceCategory.md)[]

##### condition?

`string`

##### transactional?

`boolean`

#### Returns

`ActionObserver`

## Properties

### condition?

> `optional` **condition**: `string`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:26](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L26)

***

### on

> **on**: [`SentenceCategory`](../enumerations/SentenceCategory.md)[]

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:25](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L25)

***

### transactional?

> `optional` **transactional**: `boolean`

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:27](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L27)

## Methods

### after()

> **after**(`args`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:35](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L35)

#### Parameters

##### args

[`ActionObserverArgs`](../interfaces/ActionObserverArgs.md)

#### Returns

`Promise`\<`void`\>

***

### before()

> **before**(`args`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:34](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L34)

#### Parameters

##### args

[`ActionObserverArgs`](../interfaces/ActionObserverArgs.md)

#### Returns

`Promise`\<`void`\>

***

### error()

> **error**(`args`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:36](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L36)

#### Parameters

##### args

[`ActionObserverArgs`](../interfaces/ActionObserverArgs.md)

#### Returns

`Promise`\<`void`\>
