[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ViewAccess

# Interface: ViewAccess

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:317

a view resolved for a role (or a view without roles): what Authorization checks

## Properties

### entities?

> `optional` **entities**: `Record`\<`string`, [`EntityAccess`](EntityAccess.md)\>

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:321

every entity of the domain of the view, with what the role can do

***

### role?

> `optional` **role**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:319

***

### view

> **view**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:318
