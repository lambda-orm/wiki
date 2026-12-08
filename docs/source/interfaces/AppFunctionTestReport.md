[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppFunctionTestReport

# Interface: AppFunctionTestReport

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:26

the result of the tests of a function on a dialect, as executeTests returns it

## Extends

- [`AppTestResult`](AppTestResult.md)

## Properties

### date

> **date**: `string`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:10

ISO date

#### Inherited from

[`AppTestResult`](AppTestResult.md).[`date`](AppTestResult.md#date)

***

### dialect

> **dialect**: `string`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:28

***

### error?

> `optional` **error**: `string`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:11

#### Inherited from

[`AppTestResult`](AppTestResult.md).[`error`](AppTestResult.md#error)

***

### function

> **function**: `string`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:27

***

### passed

> **passed**: `boolean`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:8

#### Inherited from

[`AppTestResult`](AppTestResult.md).[`passed`](AppTestResult.md#passed)

***

### tests

> **tests**: [`AppTestOutcome`](AppTestOutcome.md)[]

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:29
