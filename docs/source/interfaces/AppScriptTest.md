[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppScriptTest

# Interface: AppScriptTest

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:519

A test of a script: run with data in a transaction that always rolls back; what it must give (a number within tolerance)

## Properties

### data?

> `optional` **data**: `Record`\<`string`, `any`\>

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:522

the parameters of the script

***

### expected

> **expected**: `any`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:523

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:520

***

### tolerance?

> `optional` **tolerance**: `number`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:525

the most a number may differ from the expected one
