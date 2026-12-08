[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ViewCheck

# Interface: ViewCheck

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:53

the filter of a view on the values a write writes: they can't leave it (docs/info/CONTEXT.md §3)

## Properties

### condition

> **condition**: `string`

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:57

a 3xpr condition on the data of the write and the context

***

### entity

> **entity**: `string`

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:55

***

### role?

> `optional` **role**: `string`

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:59

the role of the view (docs/info/VIEWS_AUTHORIZATION.md): out of the filter, an AuthorizationError; an update by key without rows too

***

### view

> **view**: `string`

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:54
