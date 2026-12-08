[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / FileLogAdapter

# Class: FileLogAdapter

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:16

JSON per line in a file. The writes are queued so they keep their order. With logs/changes.jsonl and the event
schema.change it is the history of the schema.

## Implements

- [`LogAdapter`](../interfaces/LogAdapter.md)

## Constructors

### Constructor

> **new FileLogAdapter**(`options`): `FileLogAdapter`

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:24

#### Parameters

##### options

[`FileLogAdapterOptions`](../interfaces/FileLogAdapterOptions.md)

#### Returns

`FileLogAdapter`

## Properties

### level?

> `readonly` `optional` **level**: [`LogLevel`](../enumerations/LogLevel.md)

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:17

the adapter's own minimum level, above the logger's

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`level`](../interfaces/LogAdapter.md#level)

## Methods

### close()

> **close**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:27

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`close`](../interfaces/LogAdapter.md#close)

***

### flush()

> **flush**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:26

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`flush`](../interfaces/LogAdapter.md#flush)

***

### write()

> **write**(`record`): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:25

#### Parameters

##### record

[`LogRecord`](../interfaces/LogRecord.md)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`write`](../interfaces/LogAdapter.md#write)
