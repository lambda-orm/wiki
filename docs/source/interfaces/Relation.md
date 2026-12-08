[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Relation

# Interface: Relation

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:58

## Properties

### composite?

> `optional` **composite**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:61

***

### entity

> **entity**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:64

***

### from

> **from**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:63

The entity's field; in the model, a list for a relation of more than one field (`from: [locationId, areaId]`)

***

### inheritedFrom?

> `optional` **inheritedFrom**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:75

Filled when the schema is completed: the entity (abstract or not) it comes from, for an inherited relation (L53)

***

### keys?

> `optional` **keys**: [`RelationKey`](RelationKey.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:73

Every pair of fields of the relation, when it has more than one (L34): `from` and `to` keep the last pair (the
relation's own field — the others, e.g. locationId, narrow it). Filled when the schema is completed.

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:59

***

### target?

> `optional` **target**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:68

***

### to

> **to**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:66

The related entity's field; a list when `from` is one (`to: [locationId, code]`)

***

### type

> **type**: [`RelationType`](../enumerations/RelationType.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:60

***

### weak?

> `optional` **weak**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:67
