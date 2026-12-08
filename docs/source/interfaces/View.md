[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / View

# Interface: View

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:280

## Properties

### entities

> **entities**: [`EntityView`](EntityView.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:284

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:281

***

### pii?

> `optional` **pii**: `"mask"` \| `"hash"` \| `"exclude"`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:283

what the view does with every property of the domain with pii (docs/info/MASKING.md §3)

***

### roles?

> `optional` **roles**: [`ViewRole`](ViewRole.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:286

what each role of the view can do (docs/info/VIEWS_AUTHORIZATION.md); a query names it: view.role
