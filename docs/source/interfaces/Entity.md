[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Entity

# Interface: Entity

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:108

## Extended by

- [`EntityMapping`](EntityMapping.md)
- [`FormatMapping`](FormatMapping.md)

## Properties

### abstract?

> `optional` **abstract**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:114

***

### composite?

> `optional` **composite**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:139

***

### constraints?

> `optional` **constraints**: [`Constraint`](Constraint.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:123

***

### dependents?

> `optional` **dependents**: [`Dependent`](Dependent.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:122

***

### extends?

> `optional` **extends**: `string` \| `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:113

the entity (or entities, in order: L48) it extends, abstract or not; kept in the completed schema (L53)

***

### hadDefaults?

> `optional` **hadDefaults**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:128

***

### hadReadExps?

> `optional` **hadReadExps**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:124

***

### hadReadValues?

> `optional` **hadReadValues**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:126

***

### hadViewReadExp?

> `optional` **hadViewReadExp**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:129

***

### hadWriteExps?

> `optional` **hadWriteExps**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:125

***

### hadWriteValues?

> `optional` **hadWriteValues**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:127

***

### indexes?

> `optional` **indexes**: [`Index`](Index.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:121

***

### intermediate?

> `optional` **intermediate**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:140

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:109

***

### observability?

> `optional` **observability**: [`EntityObservability`](EntityObservability.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:110

***

### primaryKey?

> `optional` **primaryKey**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:117

***

### properties?

> `optional` **properties**: [`Property`](Property.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:111

***

### readFilter?

> `optional` **readFilter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:136

a view (and its role): the filter of the rows it reads, the filter of the view && the readExp of the role
(docs/info/VIEWS_AUTHORIZATION.md §8.1)

***

### relations?

> `optional` **relations**: [`Relation`](Relation.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:119

***

### required?

> `optional` **required**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:120

***

### singular?

> `optional` **singular**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:115

***

### uniqueKey?

> `optional` **uniqueKey**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:118

***

### view?

> `optional` **view**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:116

***

### viewDefaults?

> `optional` **viewDefaults**: [`Property`](Property.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:131

a view: the properties it hides that an insert writes with their default (the one of the view or of the domain)

***

### writeFilter?

> `optional` **writeFilter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:138

a view (and its role): the filter of the rows it writes, the filter of the view && (writeExp ?? readExp) of the role
