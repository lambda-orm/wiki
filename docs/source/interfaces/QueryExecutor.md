[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / QueryExecutor

# Interface: QueryExecutor

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L39)

## Properties

### changes?

> `readonly` `optional` **changes**: [`DataChange`](DataChange.md)[]

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:42](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L42)

the writes it made that went well (docs/info/DATA_EVENTS.md): its executor emits them after the commit

## Accessors

### options

#### Get Signature

> **get** **options**(): [`QueryOptions`](QueryOptions.md)

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:40](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L40)

##### Returns

[`QueryOptions`](QueryOptions.md)

## Methods

### commit()

> **commit**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:43](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L43)

#### Returns

`Promise`\<`void`\>

***

### execute()

> **execute**(`query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:46](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L46)

#### Parameters

##### query

[`Query`](../classes/Query.md)

##### data

`any`

#### Returns

`Promise`\<`any`\>

***

### release()

> **release**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L45)

#### Returns

`Promise`\<`void`\>

***

### rollback()

> **rollback**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:44](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L44)

#### Returns

`Promise`\<`void`\>

***

### stream()?

> `optional` **stream**(`query`, `data`, `batchSize`): `AsyncIterable`\<`any`[]\>

Defined in: [packages/lib/src/lib/execution/domain/executor.ts:48](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/domain/executor.ts#L48)

a read in batches of at most batchSize rows (PF9)

#### Parameters

##### query

[`Query`](../classes/Query.md)

##### data

`any`

##### batchSize

`number`

#### Returns

`AsyncIterable`\<`any`[]\>
