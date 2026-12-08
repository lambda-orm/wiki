[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / QueryInternalExecutor

# Interface: QueryInternalExecutor

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryInternalExecutor.ts:4](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryInternalExecutor.ts#L4)

## Methods

### \_execute()

> **\_execute**(`query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryInternalExecutor.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryInternalExecutor.ts#L5)

#### Parameters

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### apart()?

> `optional` **apart**(`source`): `Promise`\<\{ `executor`: `QueryInternalExecutor`; `release`: () => `Promise`\<`void`\>; \} \| `undefined`\>

Defined in: [packages/lib/src/lib/execution/application/services/queryExecutor/queryInternalExecutor.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/execution/application/services/queryExecutor/queryInternalExecutor.ts#L10)

An executor of reads with a connection of its own to the source, out of a transaction and only if the pool has one
free now (PF6): the includes run in parallel on it. Release it when done. Undefined: run on this one

#### Parameters

##### source

`string`

#### Returns

`Promise`\<\{ `executor`: `QueryInternalExecutor`; `release`: () => `Promise`\<`void`\>; \} \| `undefined`\>
