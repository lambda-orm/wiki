[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / LogRecord

# Interface: LogRecord

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:14

## Properties

### attributes?

> `optional` **attributes**: `Record`\<`string`, `unknown`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:21

lambdaorm.schema, lambdaorm.stage, enduser.id…

***

### error?

> `optional` **error**: [`LogError`](LogError.md)

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:22

***

### event?

> `optional` **event**: `string`

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:19

"schema.change", "stage.push", "query.error"

***

### level

> **level**: [`LogLevel`](../enumerations/LogLevel.md)

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:16

***

### message

> **message**: `string`

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:17

***

### spanId?

> `optional` **spanId**: `string`

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:25

***

### time

> **time**: `string`

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:15

***

### traceId?

> `optional` **traceId**: `string`

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:24

the active trace, if any
