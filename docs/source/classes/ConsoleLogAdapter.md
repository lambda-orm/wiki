[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ConsoleLogAdapter

# Class: ConsoleLogAdapter

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/consoleLogAdapter.d.ts:8

The console: text ("<time> INFO: <message>", the format of before) or json, a record per line (Docker, Loki).

## Implements

- [`LogAdapter`](../interfaces/LogAdapter.md)

## Constructors

### Constructor

> **new ConsoleLogAdapter**(`options?`): `ConsoleLogAdapter`

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/consoleLogAdapter.d.ts:11

#### Parameters

##### options?

[`ConsoleLogAdapterOptions`](../interfaces/ConsoleLogAdapterOptions.md)

#### Returns

`ConsoleLogAdapter`

## Properties

### level?

> `readonly` `optional` **level**: [`LogLevel`](../enumerations/LogLevel.md)

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/consoleLogAdapter.d.ts:9

the adapter's own minimum level, above the logger's

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`level`](../interfaces/LogAdapter.md#level)

## Methods

### write()

> **write**(`record`): `void`

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/consoleLogAdapter.d.ts:12

#### Parameters

##### record

[`LogRecord`](../interfaces/LogRecord.md)

#### Returns

`void`

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`write`](../interfaces/LogAdapter.md#write)
