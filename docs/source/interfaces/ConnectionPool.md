[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ConnectionPool

# Interface: ConnectionPool

Defined in: [packages/lib/src/lib/connection/domain/ports/connectionPool.ts:4](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connectionPool.ts#L4)

## Properties

### config

> **config**: [`ConnectionConfig`](ConnectionConfig.md)

Defined in: [packages/lib/src/lib/connection/domain/ports/connectionPool.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connectionPool.ts#L5)

## Methods

### acquire()

> **acquire**(): `Promise`\<[`Connection`](Connection.md)\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connectionPool.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connectionPool.ts#L7)

#### Returns

`Promise`\<[`Connection`](Connection.md)\>

***

### end()

> **end**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connectionPool.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connectionPool.ts#L14)

#### Returns

`Promise`\<`void`\>

***

### init()

> **init**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connectionPool.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connectionPool.ts#L6)

#### Returns

`Promise`\<`void`\>

***

### release()

> **release**(`connection`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connectionPool.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connectionPool.ts#L13)

#### Parameters

##### connection

[`Connection`](Connection.md)

#### Returns

`Promise`\<`void`\>

***

### tryAcquire()?

> `optional` **tryAcquire**(): `Promise`\<[`Connection`](Connection.md) \| `undefined`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connectionPool.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connectionPool.ts#L12)

A connection only if the pool has one free right now (it never waits for one): to read apart, in parallel, without
holding a connection while waiting for another (PF6). Undefined when there is none, or the pool can't say

#### Returns

`Promise`\<[`Connection`](Connection.md) \| `undefined`\>
