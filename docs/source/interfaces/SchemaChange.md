[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / SchemaChange

# Interface: SchemaChange

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:30

The event schema.change (docs/info/OBSERVABILITY.md §5.2): what changed in a schema, who, when and from where

## Properties

### actor

> **actor**: [`Actor`](Actor.md)

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:50

***

### after?

> `optional` **after**: `unknown`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:42

***

### before?

> `optional` **before**: `unknown`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:41

of the file WITHOUT solving (${VAR} and $VAR as they are)

***

### ddl?

> `optional` **ddl**: [`SchemaChangeDdl`](SchemaChangeDdl.md)[]

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:44

***

### diff?

> `optional` **diff**: [`JsonPatchOperation`](JsonPatchOperation.md)[]

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:43

***

### durationMs?

> `optional` **durationMs**: `number`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:54

***

### error?

> `optional` **error**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:53

the type of the error (its message can carry data)

***

### id

> **id**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:32

ULID: sortable by time

***

### kind

> **kind**: [`SchemaChangeKind`](../type-aliases/SchemaChangeKind.md)

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:36

***

### op?

> `optional` **op**: `"set"` \| `"add"` \| `"remove"` \| `"rename"`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:39

***

### result

> **result**: `"error"` \| `"ok"`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:51

***

### schema

> **schema**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:34

***

### stage?

> `optional` **stage**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:35

***

### target?

> `optional` **target**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:38

"domain/entities/Customers"

***

### time

> **time**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:33

***

### version

> **version**: `object`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:46

the hash of the lambdaORM.yaml before and after

#### after?

> `optional` **after**: `string`

#### before?

> `optional` **before**: `string`
