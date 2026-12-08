[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / CheckConnectionsOptions

# Interface: CheckConnectionsOptions

Defined in: [packages/lib/src/lib/orm/application/orm.ts:22](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L22)

## Properties

### sources?

> `optional` **sources**: `string`[]

Defined in: [packages/lib/src/lib/orm/application/orm.ts:25](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L25)

***

### stage?

> `optional` **stage**: `string`

Defined in: [packages/lib/src/lib/orm/application/orm.ts:24](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L24)

the sources of this stage; all the sources with a connection when neither it nor sources is given

***

### timeout?

> `optional` **timeout**: `number`

Defined in: [packages/lib/src/lib/orm/application/orm.ts:27](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L27)

ms to open a connection (default 10000)
