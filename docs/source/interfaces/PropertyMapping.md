[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / PropertyMapping

# Interface: PropertyMapping

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:148

## Extends

- [`Property`](Property.md)

## Properties

### autoIncrement?

> `optional` **autoIncrement**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:31

#### Inherited from

[`Property`](Property.md).[`autoIncrement`](Property.md#autoincrement)

***

### dbType?

> `optional` **dbType**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:151

***

### default?

> `optional` **default**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:35

#### Inherited from

[`Property`](Property.md).[`default`](Property.md#default)

***

### enum?

> `optional` **enum**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:38

#### Inherited from

[`Property`](Property.md).[`enum`](Property.md#enum)

***

### inheritedFrom?

> `optional` **inheritedFrom**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:51

Filled when the schema is completed: the entity (abstract or not) it comes from, for an inherited property (L53)

#### Inherited from

[`Property`](Property.md).[`inheritedFrom`](Property.md#inheritedfrom)

***

### key?

> `optional` **key**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:39

#### Inherited from

[`Property`](Property.md).[`key`](Property.md#key)

***

### length?

> `optional` **length**: `number`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:28

#### Inherited from

[`Property`](Property.md).[`length`](Property.md#length)

***

### mapping

> **mapping**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:149

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:24

#### Inherited from

[`Property`](Property.md).[`name`](Property.md#name)

***

### pii?

> `optional` **pii**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:27

the kind of data of a person it is (docs/info/MASKING.md §3): email, phone, card, id, name or another one

#### Inherited from

[`Property`](Property.md).[`pii`](Property.md#pii)

***

### precision?

> `optional` **precision**: `number`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:157

read(): the column's precision as the database has it, when its type has one: the digits of a numeric/decimal
(numeric(10,2) → 10) and the digits of the fraction of a second of a time (timestamptz(3) → 3). A model writes it
in its dbType

***

### previousMapping?

> `optional` **previousMapping**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:161

The column's previous name: push renames it (ALTER … RENAME COLUMN) instead of adding a new one — L20

***

### primaryKey?

> `optional` **primaryKey**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:30

#### Inherited from

[`Property`](Property.md).[`primaryKey`](Property.md#primarykey)

***

### readExp?

> `optional` **readExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:33

#### Inherited from

[`Property`](Property.md).[`readExp`](Property.md#readexp)

***

### readMappingExp?

> `optional` **readMappingExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:150

***

### readValue?

> `optional` **readValue**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:36

#### Inherited from

[`Property`](Property.md).[`readValue`](Property.md#readvalue)

***

### required?

> `optional` **required**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:29

#### Inherited from

[`Property`](Property.md).[`required`](Property.md#required)

***

### scale?

> `optional` **scale**: `number`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:159

read(): the digits after the point of a numeric/decimal (numeric(10,2) → 2)

***

### type?

> `optional` **type**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:25

#### Inherited from

[`Property`](Property.md).[`type`](Property.md#type)

***

### view?

> `optional` **view**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:32

#### Inherited from

[`Property`](Property.md).[`view`](Property.md#view)

***

### viewReadExp?

> `optional` **viewReadExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:44

Internal: in the domain of a view (docs/info/VIEWS.md), the readExp of the view that masks this property, applied on
the value (after the readExp of the domain, if any). Never written in a lambdaORM.yaml.

#### Inherited from

[`Property`](Property.md).[`viewReadExp`](Property.md#viewreadexp)

***

### viewWriteFilter?

> `optional` **viewWriteFilter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:49

Internal: in the domain of a view.role, the writeExp of the role for this property: a write of it applies also this
filter of the rows (docs/info/VIEWS_AUTHORIZATION.md §6). Never written in a lambdaORM.yaml.

#### Inherited from

[`Property`](Property.md).[`viewWriteFilter`](Property.md#viewwritefilter)

***

### writeExp?

> `optional` **writeExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:34

#### Inherited from

[`Property`](Property.md).[`writeExp`](Property.md#writeexp)

***

### writeValue?

> `optional` **writeValue**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:37

#### Inherited from

[`Property`](Property.md).[`writeValue`](Property.md#writevalue)
