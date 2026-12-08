[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Property

# Interface: Property

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:23

## Extended by

- [`PropertyMapping`](PropertyMapping.md)

## Properties

### autoIncrement?

> `optional` **autoIncrement**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:31

***

### default?

> `optional` **default**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:35

***

### enum?

> `optional` **enum**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:38

***

### inheritedFrom?

> `optional` **inheritedFrom**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:51

Filled when the schema is completed: the entity (abstract or not) it comes from, for an inherited property (L53)

***

### key?

> `optional` **key**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:39

***

### length?

> `optional` **length**: `number`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:28

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:24

***

### pii?

> `optional` **pii**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:27

the kind of data of a person it is (docs/info/MASKING.md §3): email, phone, card, id, name or another one

***

### primaryKey?

> `optional` **primaryKey**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:30

***

### readExp?

> `optional` **readExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:33

***

### readValue?

> `optional` **readValue**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:36

***

### required?

> `optional` **required**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:29

***

### type?

> `optional` **type**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:25

***

### view?

> `optional` **view**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:32

***

### viewReadExp?

> `optional` **viewReadExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:44

Internal: in the domain of a view (docs/info/VIEWS.md), the readExp of the view that masks this property, applied on
the value (after the readExp of the domain, if any). Never written in a lambdaORM.yaml.

***

### viewWriteFilter?

> `optional` **viewWriteFilter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:49

Internal: in the domain of a view.role, the writeExp of the role for this property: a write of it applies also this
filter of the rows (docs/info/VIEWS_AUTHORIZATION.md §6). Never written in a lambdaORM.yaml.

***

### writeExp?

> `optional` **writeExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:34

***

### writeValue?

> `optional` **writeValue**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:37
