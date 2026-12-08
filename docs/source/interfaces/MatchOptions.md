[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / MatchOptions

# Interface: MatchOptions

Defined in: packages/base/build/lib/schema/domain/services.d.ts:8

## Extended by

- [`StagePullOptions`](StagePullOptions.md)

## Properties

### entitiesOf?

> `optional` **entitiesOf**: `Record`\<`string`, `string`[]\>

Defined in: packages/base/build/lib/schema/domain/services.d.ts:21

the entities of the model the stage puts in each mapping read (by the mapping's name): one without its own entry in
the mapping (a sparse mapping: its table is named as it) is matched by its name, and removed when its table is gone

***

### removeEntities?

> `optional` **removeEntities**: `boolean`

Defined in: packages/base/build/lib/schema/domain/services.d.ts:9

***

### removeProperties?

> `optional` **removeProperties**: `boolean`

Defined in: packages/base/build/lib/schema/domain/services.d.ts:10

***

### removeRelations?

> `optional` **removeRelations**: `boolean`

Defined in: packages/base/build/lib/schema/domain/services.d.ts:11

***

### scope?

> `optional` **scope**: `string`[]

Defined in: packages/base/build/lib/schema/domain/services.d.ts:16

the entities of the model the mappings read cover (a pull of some sources or entities): only these can be removed
or changed; the others are left as they are
