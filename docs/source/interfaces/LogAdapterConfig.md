[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / LogAdapterConfig

# Interface: LogAdapterConfig

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:381

## Properties

### events?

> `optional` **events**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:388

file: only the records of these events (all if empty)

***

### format?

> `optional` **format**: `"text"` \| `"json"`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:384

console: text (default, the format of before) or json, a record per line

***

### level?

> `optional` **level**: [`LogLevelName`](../type-aliases/LogLevelName.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:392

a level of its own, above the one of logs

***

### maxBytes?

> `optional` **maxBytes**: `number`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:390

file: the size at which the file is rotated

***

### path?

> `optional` **path**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:386

file: relative to infrastructure.paths.logs

***

### type

> **type**: [`LogAdapterType`](../type-aliases/LogAdapterType.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:382
