[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / SeedResult

# Interface: SeedResult

Defined in: [packages/lib/src/lib/stage/application/useCases/seed.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/seed.ts#L8)

What the seed of a file did with each entity: the rows it inserted and the ones that were already there

## Properties

### entities

> **entities**: `object`[]

Defined in: [packages/lib/src/lib/stage/application/useCases/seed.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/seed.ts#L10)

#### entity

> **entity**: `string`

#### inserted

> **inserted**: `number`

#### skipped

> **skipped**: `number`

***

### file

> **file**: `string`

Defined in: [packages/lib/src/lib/stage/application/useCases/seed.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/seed.ts#L9)
