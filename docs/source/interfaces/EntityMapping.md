[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / EntityMapping

# Interface: EntityMapping

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:202

## Extends

- [`Entity`](Entity.md)

## Properties

### abstract?

> `optional` **abstract**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:114

#### Inherited from

[`Entity`](Entity.md).[`abstract`](Entity.md#abstract)

***

### composite?

> `optional` **composite**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:139

#### Inherited from

[`Entity`](Entity.md).[`composite`](Entity.md#composite)

***

### constraints?

> `optional` **constraints**: [`Constraint`](Constraint.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:123

#### Inherited from

[`Entity`](Entity.md).[`constraints`](Entity.md#constraints)

***

### dependents?

> `optional` **dependents**: [`Dependent`](Dependent.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:122

#### Inherited from

[`Entity`](Entity.md).[`dependents`](Entity.md#dependents)

***

### extends?

> `optional` **extends**: `string` \| `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:113

the entity (or entities, in order: L48) it extends, abstract or not; kept in the completed schema (L53)

#### Inherited from

[`Entity`](Entity.md).[`extends`](Entity.md#extends)

***

### filter?

> `optional` **filter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:210

***

### grpc?

> `optional` **grpc**: [`GrpcEntityConfig`](GrpcEntityConfig.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:206

a source Grpc: its methods on the API, with the convention of GrpcEntityConfig

***

### hadDefaults?

> `optional` **hadDefaults**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:128

#### Inherited from

[`Entity`](Entity.md).[`hadDefaults`](Entity.md#haddefaults)

***

### hadKeys?

> `optional` **hadKeys**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:211

***

### hadReadExps?

> `optional` **hadReadExps**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:124

#### Inherited from

[`Entity`](Entity.md).[`hadReadExps`](Entity.md#hadreadexps)

***

### hadReadMappingExp?

> `optional` **hadReadMappingExp**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:212

***

### hadReadValues?

> `optional` **hadReadValues**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:126

#### Inherited from

[`Entity`](Entity.md).[`hadReadValues`](Entity.md#hadreadvalues)

***

### hadViewReadExp?

> `optional` **hadViewReadExp**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:129

#### Inherited from

[`Entity`](Entity.md).[`hadViewReadExp`](Entity.md#hadviewreadexp)

***

### hadWriteExps?

> `optional` **hadWriteExps**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:125

#### Inherited from

[`Entity`](Entity.md).[`hadWriteExps`](Entity.md#hadwriteexps)

***

### hadWriteValues?

> `optional` **hadWriteValues**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:127

#### Inherited from

[`Entity`](Entity.md).[`hadWriteValues`](Entity.md#hadwritevalues)

***

### http?

> `optional` **http**: [`HttpEntityConfig`](HttpEntityConfig.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:204

a source Http: the route of the entity on its API, with the convention of HttpEntityConfig

***

### indexes?

> `optional` **indexes**: [`Index`](Index.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:121

#### Inherited from

[`Entity`](Entity.md).[`indexes`](Entity.md#indexes)

***

### intermediate?

> `optional` **intermediate**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:140

#### Inherited from

[`Entity`](Entity.md).[`intermediate`](Entity.md#intermediate)

***

### mapping?

> `optional` **mapping**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:207

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:109

#### Inherited from

[`Entity`](Entity.md).[`name`](Entity.md#name)

***

### observability?

> `optional` **observability**: [`EntityObservability`](EntityObservability.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:110

#### Inherited from

[`Entity`](Entity.md).[`observability`](Entity.md#observability)

***

### primaryKey?

> `optional` **primaryKey**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:117

#### Inherited from

[`Entity`](Entity.md).[`primaryKey`](Entity.md#primarykey)

***

### properties?

> `optional` **properties**: [`PropertyMapping`](PropertyMapping.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:209

#### Overrides

[`Entity`](Entity.md).[`properties`](Entity.md#properties)

***

### readFilter?

> `optional` **readFilter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:136

a view (and its role): the filter of the rows it reads, the filter of the view && the readExp of the role
(docs/info/VIEWS_AUTHORIZATION.md §8.1)

#### Inherited from

[`Entity`](Entity.md).[`readFilter`](Entity.md#readfilter)

***

### relations?

> `optional` **relations**: [`Relation`](Relation.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:119

#### Inherited from

[`Entity`](Entity.md).[`relations`](Entity.md#relations)

***

### required?

> `optional` **required**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:120

#### Inherited from

[`Entity`](Entity.md).[`required`](Entity.md#required)

***

### sequence?

> `optional` **sequence**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:208

***

### singular?

> `optional` **singular**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:115

#### Inherited from

[`Entity`](Entity.md).[`singular`](Entity.md#singular)

***

### uniqueKey?

> `optional` **uniqueKey**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:118

#### Inherited from

[`Entity`](Entity.md).[`uniqueKey`](Entity.md#uniquekey)

***

### view?

> `optional` **view**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:116

#### Inherited from

[`Entity`](Entity.md).[`view`](Entity.md#view)

***

### viewDefaults?

> `optional` **viewDefaults**: [`Property`](Property.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:131

a view: the properties it hides that an insert writes with their default (the one of the view or of the domain)

#### Inherited from

[`Entity`](Entity.md).[`viewDefaults`](Entity.md#viewdefaults)

***

### writeFilter?

> `optional` **writeFilter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:138

a view (and its role): the filter of the rows it writes, the filter of the view && (writeExp ?? readExp) of the role

#### Inherited from

[`Entity`](Entity.md).[`writeFilter`](Entity.md#writefilter)
