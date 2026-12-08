[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / QueryOptions

# Interface: QueryOptions

Defined in: packages/base/build/lib/query/domain/query.d.ts:11

## Extended by

- [`StreamOptions`](StreamOptions.md)
- [`StagePullOptions`](StagePullOptions.md)
- [`IntrospectOptions`](IntrospectOptions.md)
- [`ScriptOptions`](ScriptOptions.md)

## Properties

### actor?

> `optional` **actor**: [`Actor`](Actor.md)

Defined in: packages/base/build/lib/query/domain/query.d.ts:18

who runs it: enduser.id of its span and the variable user of the trace rules; the actor of a schema change

***

### allowDestructive?

> `optional` **allowDestructive**: `boolean`

Defined in: packages/base/build/lib/query/domain/query.d.ts:25

push: apply also the changes that can lose data (a type that narrows, a shorter length) — docs/info/MIGRATIONS.md

***

### chunkSize?

> `optional` **chunkSize**: `number`

Defined in: packages/base/build/lib/query/domain/query.d.ts:14

***

### context?

> `optional` **context**: `Record`\<`string`, `any`\>

Defined in: packages/base/build/lib/query/domain/query.d.ts:23

who runs it, for the rules of the schema (docs/info/CONTEXT.md): the expressions of the schema read it as context
(context.region) and the data of a query can't replace it. Given by the application or the data gateway.

***

### entities?

> `optional` **entities**: `string`[]

Defined in: packages/base/build/lib/query/domain/query.d.ts:45

a stage command only on these entities (by the name of the model; for a table the model doesn't have, by its
name): the others are not read nor changed, and keep their orm_state (docs/info/FEATURES.md §24, S1)

***

### headers?

> `optional` **headers**: \[`string`, `any`\][]

Defined in: packages/base/build/lib/query/domain/query.d.ts:16

***

### includeEmpty?

> `optional` **includeEmpty**: `boolean`

Defined in: packages/base/build/lib/query/domain/query.d.ts:35

a read answers also the properties whose value is empty, a string "" or an array [] (by default they are left out)

***

### includeNull?

> `optional` **includeNull**: `boolean`

Defined in: packages/base/build/lib/query/domain/query.d.ts:33

a read answers also the properties whose value is null (by default they are left out)

***

### maxRows?

> `optional` **maxRows**: `number`

Defined in: packages/base/build/lib/query/domain/query.d.ts:31

the most rows of a read: one more is a TooManyRowsError, and a read without a page brings at most maxRows + 1 from
the database (docs/info/FEATURES.md §42). A query across sources also brings at most these to sort or group in
memory (docs/info/CROSS_SOURCE.md)

***

### sources?

> `optional` **sources**: `string`[]

Defined in: packages/base/build/lib/query/domain/query.d.ts:40

a stage command (read, fetch, push, drop, truncate, pull) only on these sources of the stage: the others are not read
nor changed, and keep their orm_state (docs/info/FEATURES.md §24, S1)

***

### stage?

> `optional` **stage**: `string`

Defined in: packages/base/build/lib/query/domain/query.d.ts:12

***

### tryAllCan?

> `optional` **tryAllCan**: `boolean`

Defined in: packages/base/build/lib/query/domain/query.d.ts:15

***

### view?

> `optional` **view**: `string`

Defined in: packages/base/build/lib/query/domain/query.d.ts:13
