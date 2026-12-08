[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / IntrospectPreview

# Interface: IntrospectPreview

Defined in: [packages/lib/src/lib/stage/domain/index.ts:35](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L35)

what introspect would do (docs/info/FEATURES.md §24, S8)

## Properties

### data

> **data**: [`SchemaData`](SchemaData.md)

Defined in: [packages/lib/src/lib/stage/domain/index.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L39)

the rows it would import (incorporate)

***

### queries

> **queries**: [`Query`](../classes/Query.md)[]

Defined in: [packages/lib/src/lib/stage/domain/index.ts:41](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L41)

the push of the entities it creates or changes, and its undo

***

### schema

> **schema**: [`Schema`](Schema.md)

Defined in: [packages/lib/src/lib/stage/domain/index.ts:37](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L37)

the schema it would write in the schema's file

***

### undo

> **undo**: [`Query`](../classes/Query.md)[]

Defined in: [packages/lib/src/lib/stage/domain/index.ts:42](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L42)
