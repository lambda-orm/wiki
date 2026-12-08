[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Stage

# Interface: Stage

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:333

## Properties

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:334

***

### seed?

> `optional` **seed**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:340

the data the stage starts with (docs/info/SEED.md): files as the ones of stage export, relative to the schema, applied in
order by lambdaorm seed (or push --seed); a row whose key is already there is left as it is

***

### sources

> **sources**: [`SourceRule`](SourceRule.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:335
