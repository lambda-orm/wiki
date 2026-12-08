[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / StageDifference

# Interface: StageDifference

Defined in: [packages/lib/src/lib/stage/domain/index.ts:49](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L49)

A difference between the model and the database, as stage.fetch answers it in `diff` (next to `differences`, its
text): what differs, by kind, with both values when it has them (C4 of the source view)

## Properties

### database?

> `optional` **database**: `string`

Defined in: [packages/lib/src/lib/stage/domain/index.ts:57](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L57)

the database's value: string(80), (code), required, unique…

***

### kind

> **kind**: `"index"` \| `"field"` \| `"entity"` \| `"primaryKey"` \| `"uniqueKey"` \| `"column"` \| `"foreignKey"`

Defined in: [packages/lib/src/lib/stage/domain/index.ts:50](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L50)

***

### model?

> `optional` **model**: `string`

Defined in: [packages/lib/src/lib/stage/domain/index.ts:59](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L59)

the model's value

***

### name

> **name**: `string`

Defined in: [packages/lib/src/lib/stage/domain/index.ts:52](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L52)

the table, the column, the index, the FK `(columns) → table`… as the database has it (or the model, when missing there)

***

### property?

> `optional` **property**: `string`

Defined in: [packages/lib/src/lib/stage/domain/index.ts:54](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L54)

the property of the model, when there is one

***

### state

> **state**: `"missing in the model"` \| `"missing in the database"` \| `"differs"`

Defined in: [packages/lib/src/lib/stage/domain/index.ts:55](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L55)

***

### text

> **text**: `string`

Defined in: [packages/lib/src/lib/stage/domain/index.ts:61](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/domain/index.ts#L61)

the text of `differences`
