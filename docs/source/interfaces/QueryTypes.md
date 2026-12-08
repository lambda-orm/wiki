[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / QueryTypes

# Interface: QueryTypes

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:9

A query of a project and what λORM knows of it: the model of its result and its parameters (orm.model,
orm.parameters), and the types its signature gives them

## Properties

### description?

> `optional` **description**: `string`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:18

***

### fullName?

> `optional` **fullName**: `string`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:13

the name it is called by: <namespace>.<name> or <name> (global); <project>.<name> when it isn't given

***

### model

> **model**: [`MetadataModel`](MetadataModel.md)[]

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:19

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:11

***

### parameters

> **parameters**: `object`[]

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:20

#### children?

> `optional` **children**: `any`[]

#### name

> **name**: `string`

#### type?

> `optional` **type**: `string`

***

### project

> **project**: `string`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:10

***

### returns?

> `optional` **returns**: `string`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:17

of a script: the type of its result, as its signature says it

***

### script?

> `optional` **script**: `boolean`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:15

a script (docs/info/APPLICATION.md §8): no rows, it gives the type of its signature (returns), or any

***

### signature?

> `optional` **signature**: [`AppSignatureParam`](AppSignatureParam.md)[]

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:25
