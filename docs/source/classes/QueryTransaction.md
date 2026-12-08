[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / QueryTransaction

# Class: QueryTransaction

Defined in: [packages/lib/src/lib/expressions/application/useCases/transaction.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/useCases/transaction.ts#L12)

## Constructors

### Constructor

> **new QueryTransaction**(`transaction`, `builder`, `expressions`, `telemetry?`): `QueryTransaction`

Defined in: [packages/lib/src/lib/expressions/application/useCases/transaction.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/useCases/transaction.ts#L14)

#### Parameters

##### transaction

[`Transaction`](Transaction.md)

##### builder

[`IQueryBuilder`](../interfaces/IQueryBuilder.md)

##### expressions

`Expressions`

##### telemetry?

[`Telemetry`](Telemetry.md)

#### Returns

`QueryTransaction`

## Methods

### execute()

On the transaction's stage, or on another one with `options.stage` (same transaction).

#### Call Signature

> **execute**(`query`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/expressions/application/useCases/transaction.ts:19](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/useCases/transaction.ts#L19)

##### Parameters

###### query

`Function`

###### data?

`any`

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### Returns

`Promise`\<`any`\>

#### Call Signature

> **execute**(`query`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/expressions/application/useCases/transaction.ts:20](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/useCases/transaction.ts#L20)

##### Parameters

###### query

`string`

###### data?

`any`

###### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

##### Returns

`Promise`\<`any`\>

***

### executeQuery()

> **executeQuery**(`query`, `data?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/expressions/application/useCases/transaction.ts:40](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/expressions/application/useCases/transaction.ts#L40)

#### Parameters

##### query

[`Query`](Query.md)

##### data?

`any` = `{}`

#### Returns

`Promise`\<`any`\>
