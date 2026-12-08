[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ViewRole

# Interface: ViewRole

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:297

a role of a view (docs/info/VIEWS_AUTHORIZATION.md): what it reads and writes, of which rows and properties

## Properties

### entities

> **entities**: [`EntityView`](EntityView.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:301

***

### extends?

> `optional` **extends**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:300

another role of the same view: its entities, plus the ones of this one (§9)

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:298
