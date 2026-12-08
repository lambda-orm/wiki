[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / DataChange

# Interface: DataChange

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:6

A write that went through λORM (docs/info/DATA_EVENTS.md): emitted after its commit (a rollback emits nothing), one per
sentence that writes. It says what changed, not the values: whoever needs them reads them with their view.

## Properties

### action

> **action**: `string`

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:9

***

### actor?

> `optional` **actor**: [`Actor`](Actor.md)

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:17

***

### count?

> `optional` **count**: `number`

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:13

the rows affected, when the engine says it

***

### entity

> **entity**: `string`

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:8

***

### id

> **id**: `string`

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:7

***

### keys?

> `optional` **keys**: `Record`\<`string`, `any`\>[]

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:11

the primary keys of the rows, when they are known (an insert, a write by key)

***

### source

> **source**: `string`

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:14

***

### stage?

> `optional` **stage**: `string`

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:15

***

### time

> **time**: `string`

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:21

ISO 8601

***

### transaction?

> `optional` **transaction**: `string`

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:19

the id of the transaction: the changes of a commit share it

***

### view?

> `optional` **view**: `string`

Defined in: packages/base/build/lib/query/domain/dataChange.d.ts:16
