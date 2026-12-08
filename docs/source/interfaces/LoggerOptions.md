[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / LoggerOptions

# Interface: LoggerOptions

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:34

## Properties

### level?

> `optional` **level**: [`LogLevel`](../enumerations/LogLevel.md)

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:36

the minimum level (default info)

***

### secrets?

> `optional` **secrets**: `string`[]

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:38

attribute names whose value is replaced by "***" (they are added to the default ones)
