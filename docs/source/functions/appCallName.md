[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / appCallName

# Function: appCallName()

> **appCallName**(`element`): `string` \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/appProjects.d.ts:45

The name a query or a function is called by, as its signature says it: <namespace>.<name>, or <name> (global; a
query without a signature too). Undefined for a listener, a task or a folder.

## Parameters

### element

[`AppElement`](../type-aliases/AppElement.md)

## Returns

`string` \| `undefined`
