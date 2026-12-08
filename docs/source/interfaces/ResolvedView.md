[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ResolvedView

# Interface: ResolvedView

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:8

a view resolved for a role (or a view without roles): its domain as a view in the form ViewDomainService takes

## Properties

### access

> **access**: [`ViewAccess`](ViewAccess.md)

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:15

***

### isDomain

> **isDomain**: `boolean`

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:17

whether its domain is the one of the schema (no entity out, no property changed, no filter, no pii)

***

### isFull

> **isFull**: `boolean`

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:19

whether the role can do everything with every entity of its domain, without a filter of the rows it writes

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:10

view, or view.role

***

### resolved

> **resolved**: [`View`](View.md)

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:14

the entities that aren't in it, exclude: true; the ones that change, their properties and filters

***

### role?

> `optional` **role**: `string`

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:12

***

### view

> **view**: `string`

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:11
