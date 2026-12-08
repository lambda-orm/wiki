[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Metadata

# Interface: Metadata

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:23

## Properties

### alias?

> `optional` **alias**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:50

***

### children?

> `optional` **children**: `Metadata`[]

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:27

***

### classtype

> **classtype**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:24

***

### clause?

> `optional` **clause**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:49

***

### columns?

> `optional` **columns**: [`Property`](Property.md)[]

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:31

***

### constraints?

> `optional` **constraints**: [`Constraint`](Constraint.md)[]

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:34

***

### contextRequired?

> `optional` **contextRequired**: `Record`\<`string`, `string`\>

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:38

the values of the context its filters need (docs/info/CONTEXT.md)

***

### defaults?

> `optional` **defaults**: [`Behavior`](Behavior.md)[]

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:36

***

### entity?

> `optional` **entity**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:30

***

### isRoot?

> `optional` **isRoot**: `boolean`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:51

***

### keyParams?

> `optional` **keyParams**: `Record`\<`string`, `string`\>

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:46

***

### keyValues?

> `optional` **keyValues**: `Record`\<`string`, `any`\>

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:47

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:26

***

### number?

> `optional` **number**: `number`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:52

***

### parameters?

> `optional` **parameters**: `Parameter`[]

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:33

***

### pos

> **pos**: `Position`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:25

***

### property?

> `optional` **property**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:32

***

### relation?

> `optional` **relation**: [`Relation`](Relation.md)

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:48

***

### returnType?

> `optional` **returnType**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:29

***

### type

> **type**: `string`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:28

***

### values?

> `optional` **values**: [`Behavior`](Behavior.md)[]

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:35

***

### viewCheck?

> `optional` **viewCheck**: `object`

Defined in: packages/base/build/lib/sentence/domain/metadata.d.ts:40

a write in a view with a filter: the condition its values must meet

#### condition

> **condition**: `string`

#### entity

> **entity**: `string`

#### role?

> `optional` **role**: `string`

#### view

> **view**: `string`
