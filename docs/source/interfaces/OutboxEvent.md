[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / OutboxEvent

# Interface: OutboxEvent

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:2](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L2)

An event of the outbox (docs/info/OUTBOX.md): the change of the data of docs/info/DATA_EVENTS.md and its delivery

## Properties

### action

> **action**: `string`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L5)

***

### actor?

> `optional` **actor**: `any`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L10)

***

### attempts

> **attempts**: `number`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L14)

***

### entity

> **entity**: `string`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:4](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L4)

***

### error?

> `optional` **error**: `string` \| `null`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L16)

***

### id

> **id**: `string`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:3](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L3)

***

### keys?

> `optional` **keys**: `Record`\<`string`, `any`\>[] \| `null`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L6)

***

### nextAttempt?

> `optional` **nextAttempt**: `string` \| `Date` \| `null`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:15](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L15)

***

### source?

> `optional` **source**: `string`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L7)

***

### stage?

> `optional` **stage**: `string` \| `null`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L8)

***

### status

> **status**: `"done"` \| `"pending"` \| `"dead"`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L13)

***

### time

> **time**: `string` \| `Date`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L12)

***

### tx?

> `optional` **tx**: `string`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:11](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L11)

***

### view?

> `optional` **view**: `string` \| `null`

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L9)
