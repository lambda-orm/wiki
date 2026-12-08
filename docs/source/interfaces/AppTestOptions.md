[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppTestOptions

# Interface: AppTestOptions

Defined in: [packages/lib/src/lib/orm/application/orm.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L10)

what orm.executeTests runs: full names of functions and scripts (geo.distance, distance), namespaces (geo) or projects (Crm); all of them when it isn't given

## Properties

### functions?

> `optional` **functions**: `string`[]

Defined in: [packages/lib/src/lib/orm/application/orm.ts:11](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L11)

***

### stage?

> `optional` **stage**: `string`

Defined in: [packages/lib/src/lib/orm/application/orm.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/orm.ts#L13)

the stage whose sources (one of each dialect) test the dialect functions
