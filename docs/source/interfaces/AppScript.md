[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppScript

# Interface: AppScript

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:531

A 3xpr script run by its name (orm.executeQuery, as a query): its orm.execute calls in one transaction, with variables,
if, for, throw and return (orm.executeScript). Blocked until its tests pass (docs/info/APPLICATION.md)

## Extends

- [`AppItem`](AppItem.md)

## Properties

### body

> **body**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:536

statements calling orm.execute(query, data, options); its value is the one of its last statement, or of return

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

### signature

> **signature**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:534

[namespace.]name(param:type, …)[:type]: the name it is called by (global without a namespace), its parameters and, optional, its result

***

### tests

> **tests**: [`AppScriptTest`](AppScriptTest.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:538

at least one: a script is blocked until its tests pass

***

### type

> **type**: `"script"`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:532

#### Overrides

[`AppItem`](AppItem.md).[`type`](AppItem.md#type)
