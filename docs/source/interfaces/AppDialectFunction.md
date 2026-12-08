[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppDialectFunction

# Interface: AppDialectFunction

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:577

A function of a query, solved by the database: base is a 3xpr expression of existing functions over its parameters;
a dialect (PostgreSQL, MongoDB…) can have its own template, with its parameters as {name} or {name.path}

## Extends

- [`AppFunction`](AppFunction.md)

## Properties

### description?

> `optional` **description**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:504

#### Inherited from

[`AppFunction`](AppFunction.md).[`description`](AppFunction.md#description)

***

### deterministic?

> `optional` **deterministic**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:563

the same arguments give the same result (metadata: λORM never folds a call into a constant while compiling)

#### Inherited from

[`AppFunction`](AppFunction.md).[`deterministic`](AppFunction.md#deterministic)

***

### dialects

> **dialects**: `Record`\<`string`, `string`\>

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:579

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:502

#### Inherited from

[`AppFunction`](AppFunction.md).[`name`](AppFunction.md#name)

***

### signature

> **signature**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:561

[namespace.]name(param:type, …):type: the name it is called by (geo.distance; distance, global, without a namespace)

#### Inherited from

[`AppFunction`](AppFunction.md).[`signature`](AppFunction.md#signature)

***

### tests

> **tests**: [`AppFunctionTest`](AppFunctionTest.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:565

at least one: a function is blocked until its tests pass

#### Inherited from

[`AppFunction`](AppFunction.md).[`tests`](AppFunction.md#tests)

***

### type

> **type**: `"dialectFunction"`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:578

#### Overrides

[`AppFunction`](AppFunction.md).[`type`](AppFunction.md#type)
