[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ScriptOptions

# Interface: ScriptOptions

Defined in: packages/base/build/lib/query/domain/query.d.ts:48

Options of orm.executeScript: the stage (…) of the script's transaction and the limits of the script

## Extends

- [`QueryOptions`](QueryOptions.md)

## Properties

### actor?

> `optional` **actor**: [`Actor`](Actor.md)

Defined in: packages/base/build/lib/query/domain/query.d.ts:18

who runs it: enduser.id of its span and the variable user of the trace rules; the actor of a schema change

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`actor`](QueryOptions.md#actor)

***

### allowDestructive?

> `optional` **allowDestructive**: `boolean`

Defined in: packages/base/build/lib/query/domain/query.d.ts:25

push: apply also the changes that can lose data (a type that narrows, a shorter length) — docs/info/MIGRATIONS.md

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`allowDestructive`](QueryOptions.md#allowdestructive)

***

### chunkSize?

> `optional` **chunkSize**: `number`

Defined in: packages/base/build/lib/query/domain/query.d.ts:14

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`chunkSize`](QueryOptions.md#chunksize)

***

### context?

> `optional` **context**: `Record`\<`string`, `any`\>

Defined in: packages/base/build/lib/query/domain/query.d.ts:23

who runs it, for the rules of the schema (docs/info/CONTEXT.md): the expressions of the schema read it as context
(context.region) and the data of a query can't replace it. Given by the application or the data gateway.

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`context`](QueryOptions.md#context)

***

### entities?

> `optional` **entities**: `string`[]

Defined in: packages/base/build/lib/query/domain/query.d.ts:45

a stage command only on these entities (by the name of the model; for a table the model doesn't have, by its
name): the others are not read nor changed, and keep their orm_state (docs/info/FEATURES.md §24, S1)

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`entities`](QueryOptions.md#entities)

***

### headers?

> `optional` **headers**: \[`string`, `any`\][]

Defined in: packages/base/build/lib/query/domain/query.d.ts:16

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`headers`](QueryOptions.md#headers)

***

### includeEmpty?

> `optional` **includeEmpty**: `boolean`

Defined in: packages/base/build/lib/query/domain/query.d.ts:35

a read answers also the properties whose value is empty, a string "" or an array [] (by default they are left out)

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`includeEmpty`](QueryOptions.md#includeempty)

***

### includeNull?

> `optional` **includeNull**: `boolean`

Defined in: packages/base/build/lib/query/domain/query.d.ts:33

a read answers also the properties whose value is null (by default they are left out)

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`includeNull`](QueryOptions.md#includenull)

***

### maxIterations?

> `optional` **maxIterations**: `number`

Defined in: packages/base/build/lib/query/domain/query.d.ts:52

Max loop iterations of the script, all loops together; past it the script fails and rolls back

***

### maxRows?

> `optional` **maxRows**: `number`

Defined in: packages/base/build/lib/query/domain/query.d.ts:31

the most rows of a read: one more is a TooManyRowsError, and a read without a page brings at most maxRows + 1 from
the database (docs/info/FEATURES.md §42). A query across sources also brings at most these to sort or group in
memory (docs/info/CROSS_SOURCE.md)

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`maxRows`](QueryOptions.md#maxrows)

***

### rollback?

> `optional` **rollback**: `boolean`

Defined in: packages/base/build/lib/query/domain/query.d.ts:54

runs it and rolls its transaction back, whatever it does: what a test of a script of a project does

***

### sources?

> `optional` **sources**: `string`[]

Defined in: packages/base/build/lib/query/domain/query.d.ts:40

a stage command (read, fetch, push, drop, truncate, pull) only on these sources of the stage: the others are not read
nor changed, and keep their orm_state (docs/info/FEATURES.md §24, S1)

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`sources`](QueryOptions.md#sources)

***

### stage?

> `optional` **stage**: `string`

Defined in: packages/base/build/lib/query/domain/query.d.ts:12

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`stage`](QueryOptions.md#stage)

***

### timeout?

> `optional` **timeout**: `number`

Defined in: packages/base/build/lib/query/domain/query.d.ts:50

Max time in ms; when it passes, the script's loops stop, its transaction rolls back and the script rejects

***

### tryAllCan?

> `optional` **tryAllCan**: `boolean`

Defined in: packages/base/build/lib/query/domain/query.d.ts:15

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`tryAllCan`](QueryOptions.md#tryallcan)

***

### view?

> `optional` **view**: `string`

Defined in: packages/base/build/lib/query/domain/query.d.ts:13

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`view`](QueryOptions.md#view)
