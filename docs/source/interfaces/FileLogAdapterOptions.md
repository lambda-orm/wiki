[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / FileLogAdapterOptions

# Interface: FileLogAdapterOptions

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:2

## Properties

### events?

> `optional` **events**: `string`[]

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:6

only the records of these events (all if empty)

***

### level?

> `optional` **level**: [`LogLevel`](../enumerations/LogLevel.md)

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:9

***

### maxBytes?

> `optional` **maxBytes**: `number`

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:8

the size at which the file is renamed with the date and a new one starts (default 10 MiB; 0: never)

***

### path

> **path**: `string`

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/fileLogAdapter.d.ts:4

the file, a JSON record per line
