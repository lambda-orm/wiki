[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppElementInfo

# Interface: AppElementInfo\<T\>

Defined in: packages/base/build/lib/schema/application/services/appProjects.d.ts:7

An element of a project with its full name (docs/info/APPLICATION.md). A query and a function are called by the name
their signature says: <namespace>.<name>, or <name> (global; a query without a signature too). A listener and a task,
that nobody calls, are <project>.<name>. The folders aren't in it.

## Type Parameters

### T

`T` *extends* [`AppItem`](AppItem.md) = [`AppElement`](../type-aliases/AppElement.md)

## Properties

### element

> **element**: `T`

Defined in: packages/base/build/lib/schema/application/services/appProjects.d.ts:13

***

### folders

> **folders**: `string`[]

Defined in: packages/base/build/lib/schema/application/services/appProjects.d.ts:12

the folders it is in, from the project down

***

### fullName

> **fullName**: `string`

Defined in: packages/base/build/lib/schema/application/services/appProjects.d.ts:9

of a query or a function <namespace>.<name> or <name>; of a listener or a task <project>.<name>

***

### project

> **project**: `string`

Defined in: packages/base/build/lib/schema/application/services/appProjects.d.ts:10
