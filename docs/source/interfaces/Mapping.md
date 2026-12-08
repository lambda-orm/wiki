[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Mapping

# Interface: Mapping

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:219

## Properties

### dbSchema?

> `optional` **dbSchema**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:230

the schema of the database it was read from (stage.read): PostgreSQL its current_schema(), MySQL and MariaDB the
database, SQL Server SCHEMA_NAME(), Oracle the current schema, MongoDB the database; SQLite none

***

### entities?

> `optional` **entities**: [`EntityMapping`](EntityMapping.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:224

***

### extends?

> `optional` **extends**: `string` \| `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:221

the mapping (or mappings, in order: IM4) whose entities it takes; its own entities win, then the first base's

***

### format?

> `optional` **format**: [`FormatMapping`](FormatMapping.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:225

***

### mapping?

> `optional` **mapping**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:222

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:223
