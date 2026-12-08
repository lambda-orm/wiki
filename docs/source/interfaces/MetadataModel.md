[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / MetadataModel

# Interface: MetadataModel

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:8

## Properties

### children?

> `optional` **children**: `MetadataModel`[]

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:16

***

### enum?

> `optional` **enum**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:15

the enum of the domain of the field

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:9

***

### required?

> `optional` **required**: `boolean`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:13

the field always has a value: a property of the domain that is required or of the primary key

***

### type

> **type**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:11

the type of a field; of a relation, its entity, with [] when it is a list (docs/info/RESULT_TYPES.md)
