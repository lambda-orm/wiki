[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Index

# Interface: Index

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:85

## Properties

### distance?

> `optional` **distance**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:96

the distance of a vector index (cosine, l2, ip): the template ddl.createIndex/<type>/<distance>

***

### fields

> **fields**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:87

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:86

***

### type?

> `optional` **type**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:94

an index of a kind of the engine (hnsw, ivfflat for vectors): the template ddl.createIndex/<type> of its YAML

***

### unique?

> `optional` **unique**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:92

a unique index: no two rows with the same values in its fields. The entity's uniqueKey is its natural key (import,
seed); every other unique key is an index with unique: true (docs/info/FEATURES.md §24, S4)
