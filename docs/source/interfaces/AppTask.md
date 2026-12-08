[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppTask

# Interface: AppTask

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:545

An expression run when the schema loads (start) or the Orm ends (end)

## Extends

- [`AppItem`](AppItem.md).[`TaskConfig`](TaskConfig.md)

## Properties

### condition?

> `optional` **condition**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:358

#### Inherited from

[`TaskConfig`](TaskConfig.md).[`condition`](TaskConfig.md#condition)

***

### description?

> `optional` **description**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:504

#### Inherited from

[`AppItem`](AppItem.md).[`description`](AppItem.md#description)

***

### expression

> **expression**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:359

#### Inherited from

[`TaskConfig`](TaskConfig.md).[`expression`](TaskConfig.md#expression)

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:502

#### Inherited from

[`AppItem`](AppItem.md).[`name`](AppItem.md#name)

***

### on

> **on**: `"end"` \| `"start"`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:547

***

### type

> **type**: `"task"`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:546

#### Overrides

[`AppItem`](AppItem.md).[`type`](AppItem.md#type)
