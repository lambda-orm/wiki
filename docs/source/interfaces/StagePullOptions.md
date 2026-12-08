[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / StagePullOptions

# Interface: StagePullOptions

Defined in: [packages/lib/src/lib/stage/domain/index.ts:4](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L4)

## Extends

- [`QueryOptions`](QueryOptions.md).[`MatchOptions`](MatchOptions.md)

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

### columns?

> `optional` **columns**: `Record`\<`string`, `string`[]\>

Defined in: [packages/lib/src/lib/stage/domain/index.ts:19](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L19)

only these columns of a table (by the table's name, or the entity's): the other columns are neither added nor
removed (C7 of the source view); a listed column the table no longer has removes its property (C9)

***

### context?

> `optional` **context**: `Record`\<`string`, `any`\>

Defined in: packages/base/build/lib/query/domain/query.d.ts:23

who runs it, for the rules of the schema (docs/info/CONTEXT.md): the expressions of the schema read it as context
(context.region) and the data of a query can't replace it. Given by the application or the data gateway.

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`context`](QueryOptions.md#context)

***

### dryRun?

> `optional` **dryRun**: `boolean`

Defined in: [packages/lib/src/lib/stage/domain/index.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L9)

pull answers the schema it would write in the schema's file, and writes nothing: neither the file, nor the model in
memory, nor orm_state (docs/info/FEATURES.md §24, S7)

***

### entities?

> `optional` **entities**: `string`[]

Defined in: packages/base/build/lib/query/domain/query.d.ts:45

a stage command only on these entities (by the name of the model; for a table the model doesn't have, by its
name): the others are not read nor changed, and keep their orm_state (docs/info/FEATURES.md §24, S1)

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`entities`](QueryOptions.md#entities)

***

### entitiesOf?

> `optional` **entitiesOf**: `Record`\<`string`, `string`[]\>

Defined in: packages/base/build/lib/schema/domain/services.d.ts:21

the entities of the model the stage puts in each mapping read (by the mapping's name): one without its own entry in
the mapping (a sparse mapping: its table is named as it) is matched by its name, and removed when its table is gone

#### Inherited from

[`MatchOptions`](MatchOptions.md).[`entitiesOf`](MatchOptions.md#entitiesof)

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

### maxRows?

> `optional` **maxRows**: `number`

Defined in: packages/base/build/lib/query/domain/query.d.ts:31

the most rows of a read: one more is a TooManyRowsError, and a read without a page brings at most maxRows + 1 from
the database (docs/info/FEATURES.md §42). A query across sources also brings at most these to sort or group in
memory (docs/info/CROSS_SOURCE.md)

#### Inherited from

[`QueryOptions`](QueryOptions.md).[`maxRows`](QueryOptions.md#maxrows)

***

### names?

> `optional` **names**: `Record`\<`string`, `string`\>

Defined in: [packages/lib/src/lib/stage/domain/index.ts:21](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L21)

the name of a new entity (`table`) or of a new property (`table.column`)

***

### removeEntities?

> `optional` **removeEntities**: `boolean`

Defined in: packages/base/build/lib/schema/domain/services.d.ts:9

#### Inherited from

[`MatchOptions`](MatchOptions.md).[`removeEntities`](MatchOptions.md#removeentities)

***

### removeProperties?

> `optional` **removeProperties**: `boolean`

Defined in: packages/base/build/lib/schema/domain/services.d.ts:10

#### Inherited from

[`MatchOptions`](MatchOptions.md).[`removeProperties`](MatchOptions.md#removeproperties)

***

### removeRelations?

> `optional` **removeRelations**: `boolean`

Defined in: packages/base/build/lib/schema/domain/services.d.ts:11

#### Inherited from

[`MatchOptions`](MatchOptions.md).[`removeRelations`](MatchOptions.md#removerelations)

***

### scope?

> `optional` **scope**: `string`[]

Defined in: packages/base/build/lib/schema/domain/services.d.ts:16

the entities of the model the mappings read cover (a pull of some sources or entities): only these can be removed
or changed; the others are left as they are

#### Inherited from

[`MatchOptions`](MatchOptions.md).[`scope`](MatchOptions.md#scope)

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

### tablePrefix?

> `optional` **tablePrefix**: `string`

Defined in: [packages/lib/src/lib/stage/domain/index.ts:23](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L23)

left out of the name of a new entity (`cmn_regions` → `Regions`)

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

***

### write?

> `optional` **write**: `boolean`

Defined in: [packages/lib/src/lib/stage/domain/index.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L14)

false: pull updates the model in memory and orm_state, but doesn't write the schema's file; whoever calls writes
the schema pull leaves in `orm.state.originalSchema` (C8 of the source view). True by default
