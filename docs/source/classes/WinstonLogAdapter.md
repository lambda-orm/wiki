[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / WinstonLogAdapter

# Class: WinstonLogAdapter

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/winstonLogAdapter.d.ts:3

The winston logger of before: console, error.log and combined.log.

## Implements

- [`LogAdapter`](../interfaces/LogAdapter.md)

## Constructors

### Constructor

> **new WinstonLogAdapter**(`level?`): `WinstonLogAdapter`

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/winstonLogAdapter.d.ts:6

#### Parameters

##### level?

[`LogLevel`](../enumerations/LogLevel.md)

#### Returns

`WinstonLogAdapter`

## Properties

### level?

> `readonly` `optional` **level**: [`LogLevel`](../enumerations/LogLevel.md)

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/winstonLogAdapter.d.ts:4

the adapter's own minimum level, above the logger's

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`level`](../interfaces/LogAdapter.md#level)

## Methods

### close()

> **close**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/winstonLogAdapter.d.ts:8

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`close`](../interfaces/LogAdapter.md#close)

***

### write()

> **write**(`record`): `void`

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/winstonLogAdapter.d.ts:7

#### Parameters

##### record

[`LogRecord`](../interfaces/LogRecord.md)

#### Returns

`void`

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`write`](../interfaces/LogAdapter.md#write)
