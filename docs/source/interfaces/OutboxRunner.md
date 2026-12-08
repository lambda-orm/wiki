[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / OutboxRunner

# Interface: OutboxRunner

Defined in: [packages/lib/src/lib/orm/infrastructure/outbox.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/outbox.ts#L5)

what runs the queries of the outbox: the orm

## Properties

### state

> **state**: `object`

Defined in: [packages/lib/src/lib/orm/infrastructure/outbox.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/outbox.ts#L7)

#### schema

> **schema**: `any`

## Methods

### execute()

> **execute**(`query`, `data?`, `options?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/orm/infrastructure/outbox.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/outbox.ts#L6)

#### Parameters

##### query

`string`

##### data?

`any`

##### options?

[`QueryOptions`](QueryOptions.md)

#### Returns

`Promise`\<`any`\>
