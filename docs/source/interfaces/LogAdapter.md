[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / LogAdapter

# Interface: LogAdapter

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:27

## Properties

### level?

> `readonly` `optional` **level**: [`LogLevel`](../enumerations/LogLevel.md)

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:29

the adapter's own minimum level, above the logger's

## Methods

### close()?

> `optional` **close**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:32

#### Returns

`Promise`\<`void`\>

***

### flush()?

> `optional` **flush**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:31

#### Returns

`Promise`\<`void`\>

***

### write()

> **write**(`record`): `void` \| `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:30

#### Parameters

##### record

[`LogRecord`](LogRecord.md)

#### Returns

`void` \| `Promise`\<`void`\>
