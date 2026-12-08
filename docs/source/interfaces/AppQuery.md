[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppQuery

# Interface: AppQuery

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:512

A query with a name (docs/info/RESULT_TYPES.md): run by orm.executeQuery with the name its signature says ([namespace.]name; its name without one); lambdaorm build types it

## Extends

- [`AppItem`](AppItem.md)

## Properties

### body

> **body**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:514

***

### description?

> `optional` **description**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:504

#### Inherited from

[`AppItem`](AppItem.md).[`description`](AppItem.md#description)

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:502

#### Inherited from

[`AppItem`](AppItem.md).[`name`](AppItem.md#name)

***

### signature?

> `optional` **signature**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:516

[namespace.]name(param:type, …): the name it is called by (global without a namespace) and the parameters of the body, with their types; without it they are inferred and it is global

***

### type

> **type**: `"query"`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:513

#### Overrides

[`AppItem`](AppItem.md).[`type`](AppItem.md#type)
