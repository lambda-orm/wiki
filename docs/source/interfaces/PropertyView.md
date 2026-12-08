[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / PropertyView

# Interface: PropertyView

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:236

A property in a view (docs/info/VIEWS.md §4): excluded (exclude), masked (readExp on a property of the domain) or new
(readExp on a name that is not in the domain: read only, computed in the source)

## Properties

### default?

> `optional` **default**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:254

a property the view hides (exclude): the value an insert in the view writes, a 3xpr expression

***

### description?

> `optional` **description**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:245

***

### exclude?

> `optional` **exclude**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:252

***

### length?

> `optional` **length**: `number`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:244

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:238

a property of the domain, a pattern with * (docs/info/VIEWS.md §4) or a new one

***

### read?

> `optional` **read**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:240

in a role: whether it is read / written (by default, the ones of its entity; docs/info/VIEWS_AUTHORIZATION.md §6)

***

### readExp?

> `optional` **readExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:247

in a view: the mask (the value it reads); in a role: the mask of that role, over the one of the view (§6)

***

### type?

> `optional` **type**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:243

a new property: its type (string by default) and length

***

### write?

> `optional` **write**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:241

***

### writeExp?

> `optional` **writeExp**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:249

in a role: the rows in which it writes the property, a condition (implies write; docs/info/VIEWS_AUTHORIZATION.md §6)

***

### writeFilter?

> `optional` **writeFilter**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:251

the resolved view of a role: the writeExp of the role for the property
