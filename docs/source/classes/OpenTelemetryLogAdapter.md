[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / OpenTelemetryLogAdapter

# Class: OpenTelemetryLogAdapter

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/openTelemetryLogAdapter.d.ts:12

Each record as a LogRecord of OpenTelemetry, through the global LoggerProvider: without an SDK it does nothing.
The active context goes with it, which links the log with its trace.

## Implements

- [`LogAdapter`](../interfaces/LogAdapter.md)

## Constructors

### Constructor

> **new OpenTelemetryLogAdapter**(`options?`): `OpenTelemetryLogAdapter`

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/openTelemetryLogAdapter.d.ts:17

#### Parameters

##### options?

[`OpenTelemetryLogAdapterOptions`](../interfaces/OpenTelemetryLogAdapterOptions.md)

#### Returns

`OpenTelemetryLogAdapter`

## Properties

### level?

> `readonly` `optional` **level**: [`LogLevel`](../enumerations/LogLevel.md)

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/openTelemetryLogAdapter.d.ts:13

the adapter's own minimum level, above the logger's

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`level`](../interfaces/LogAdapter.md#level)

## Methods

### write()

> **write**(`record`): `void`

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/openTelemetryLogAdapter.d.ts:18

#### Parameters

##### record

[`LogRecord`](../interfaces/LogRecord.md)

#### Returns

`void`

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`write`](../interfaces/LogAdapter.md#write)
