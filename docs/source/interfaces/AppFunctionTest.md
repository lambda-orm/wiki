[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppFunctionTest

# Interface: AppFunctionTest

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:550

A test of a function: what it runs and what it must give (a number within tolerance)

## Properties

### execute

> **execute**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:553

an expression that calls the function: geo.distance({ lat: 0, long: 0 }, { lat: 0, long: 1 })

***

### expected

> **expected**: `any`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:554

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:551

***

### tolerance?

> `optional` **tolerance**: `number`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:556

the most a number may differ from the expected one
