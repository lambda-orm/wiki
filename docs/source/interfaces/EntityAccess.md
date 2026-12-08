[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / EntityAccess

# Interface: EntityAccess

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:304

what a role can do with an entity, resolved (docs/info/VIEWS_AUTHORIZATION.md §4, §6)

## Properties

### properties?

> `optional` **properties**: `Record`\<`string`, \{ `read`: `boolean`; `write`: `boolean`; `writeFilter?`: `boolean`; \}\>

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:308

undefined: every property of the entity in the view, with the read and write of the entity

***

### read

> **read**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:305

***

### write

> **write**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:306

***

### writeFilter?

> `optional` **writeFilter**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:314

it has a filter of the rows it writes: the writes that can't apply it in their sentence aren't allowed (§7)
