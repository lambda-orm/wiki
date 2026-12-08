[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / EntityView

# Interface: EntityView

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:256

## Properties

### childs?

> `optional` **childs**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:262

in a view: also its children (manyToOne: all the levels of the composite ones, one of the others)

***

### exclude?

> `optional` **exclude**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:260

the resolved view: an entity that isn't in it (written views list the ones they include)

***

### filter?

> `optional` **filter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:277

the rows of the entity in the view (docs/info/CONTEXT.md §3): a 3xpr condition on its properties and the context
(regionId == context.region), added to every sentence on it; a write can't leave it

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:258

an entity of the domain, or a pattern with * (docs/info/VIEWS.md §3)

***

### properties?

> `optional` **properties**: [`PropertyView`](PropertyView.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:278

***

### read?

> `optional` **read**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:264

in a role (docs/info/VIEWS_AUTHORIZATION.md §4): it reads / writes the entity

***

### readExp?

> `optional` **readExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:267

in a role: the filter of the rows it reads (implies read)

***

### readFilter?

> `optional` **readFilter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:271

the resolved view: the filters of the rows it reads and writes (docs/info/VIEWS_AUTHORIZATION.md §8.1)

***

### write?

> `optional` **write**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:265

***

### writeExp?

> `optional` **writeExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:269

in a role: the filter of the rows it writes (implies write; by default, the readExp)

***

### writeFilter?

> `optional` **writeFilter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:272
