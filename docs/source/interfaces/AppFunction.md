[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppFunction

# Interface: AppFunction

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:559

What every function of a project has (docs/info/APPLICATION.md)

## Extends

- [`AppItem`](AppItem.md)

## Extended by

- [`AppExpressionFunction`](AppExpressionFunction.md)
- [`AppDialectFunction`](AppDialectFunction.md)
- [`AppTransformationFunction`](AppTransformationFunction.md)

## Properties

### description?

> `optional` **description**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:504

#### Inherited from

[`AppItem`](AppItem.md).[`description`](AppItem.md#description)

***

### deterministic?

> `optional` **deterministic**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:563

the same arguments give the same result (metadata: λORM never folds a call into a constant while compiling)

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:502

#### Inherited from

[`AppItem`](AppItem.md).[`name`](AppItem.md#name)

***

### signature

> **signature**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:561

[namespace.]name(param:type, …):type: the name it is called by (geo.distance; distance, global, without a namespace)

***

### tests

> **tests**: [`AppFunctionTest`](AppFunctionTest.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:565

at least one: a function is blocked until its tests pass

***

### type

> **type**: [`AppElementType`](../type-aliases/AppElementType.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:503

#### Inherited from

[`AppItem`](AppItem.md).[`type`](AppItem.md#type)
