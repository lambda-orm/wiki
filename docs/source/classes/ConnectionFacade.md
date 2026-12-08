[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ConnectionFacade

# Class: ConnectionFacade

Defined in: [packages/lib/src/lib/connection/application/facade.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/application/facade.ts#L7)

## Constructors

### Constructor

> **new ConnectionFacade**(`dialectService`, `poolService`, `acquireConnection`, `releaseConnection`): `ConnectionFacade`

Defined in: [packages/lib/src/lib/connection/application/facade.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/application/facade.ts#L9)

#### Parameters

##### dialectService

[`DialectPoolService`](DialectPoolService.md)

##### poolService

[`ConnectionPoolService`](ConnectionPoolService.md)

##### acquireConnection

[`AcquireConnection`](AcquireConnection.md)

##### releaseConnection

[`ReleaseConnection`](ReleaseConnection.md)

#### Returns

`ConnectionFacade`

## Methods

### acquire()

> **acquire**(`name`): `Promise`\<[`Connection`](../interfaces/Connection.md)\>

Defined in: [packages/lib/src/lib/connection/application/facade.ts:32](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/application/facade.ts#L32)

#### Parameters

##### name

`string`

#### Returns

`Promise`\<[`Connection`](../interfaces/Connection.md)\>

***

### addDialect()

> **addDialect**(`dialect`, `classConnectionPool`): `ConnectionFacade`

Defined in: [packages/lib/src/lib/connection/application/facade.ts:15](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/application/facade.ts#L15)

#### Parameters

##### dialect

`string`

##### classConnectionPool

`any`

#### Returns

`ConnectionFacade`

***

### end()

> **end**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/connection/application/facade.ts:28](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/application/facade.ts#L28)

#### Returns

`Promise`\<`void`\>

***

### getConfig()

> **getConfig**(`name`): [`ConnectionConfig`](../interfaces/ConnectionConfig.md)

Defined in: [packages/lib/src/lib/connection/application/facade.ts:24](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/application/facade.ts#L24)

#### Parameters

##### name

`string`

#### Returns

[`ConnectionConfig`](../interfaces/ConnectionConfig.md)

***

### load()

> **load**(`config`): `void`

Defined in: [packages/lib/src/lib/connection/application/facade.ts:20](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/application/facade.ts#L20)

#### Parameters

##### config

[`ConnectionConfig`](../interfaces/ConnectionConfig.md)

#### Returns

`void`

***

### release()

> **release**(`connection`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/connection/application/facade.ts:49](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/application/facade.ts#L49)

#### Parameters

##### connection

[`Connection`](../interfaces/Connection.md)

#### Returns

`Promise`\<`void`\>

***

### tryAcquire()

> **tryAcquire**(`name`): `Promise`\<[`Connection`](../interfaces/Connection.md) \| `undefined`\>

Defined in: [packages/lib/src/lib/connection/application/facade.ts:44](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/application/facade.ts#L44)

a connection of the source only if its pool has one free now (PF6); undefined otherwise

#### Parameters

##### name

`string`

#### Returns

`Promise`\<[`Connection`](../interfaces/Connection.md) \| `undefined`\>
