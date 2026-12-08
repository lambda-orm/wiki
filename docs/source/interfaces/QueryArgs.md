[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / QueryArgs

# Interface: QueryArgs

Defined in: [packages/lib/src/lib/query/domain/query.ts:4](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L4)

## Properties

### action

> **action**: [`SentenceAction`](../enumerations/SentenceAction.md)

Defined in: [packages/lib/src/lib/query/domain/query.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L5)

***

### category

> **category**: [`SentenceCategory`](../enumerations/SentenceCategory.md)

Defined in: [packages/lib/src/lib/query/domain/query.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L7)

***

### columns?

> `optional` **columns**: [`Property`](Property.md)[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L12)

***

### constraints?

> `optional` **constraints**: [`Constraint`](Constraint.md)[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L14)

***

### contextRequired?

> `optional` **contextRequired**: `Record`\<`string`, `string`\>

Defined in: [packages/lib/src/lib/query/domain/query.ts:18](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L18)

the values of the context its filters need (docs/info/CONTEXT.md): variable → the filter

***

### defaults?

> `optional` **defaults**: [`Behavior`](Behavior.md)[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L16)

***

### description

> **description**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:28](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L28)

***

### dialect

> **dialect**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L8)

***

### entity

> **entity**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:11](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L11)

***

### includes?

> `optional` **includes**: [`Include`](../classes/Include.md)[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:26](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L26)

***

### keyParams?

> `optional` **keyParams**: `Record`\<`string`, `string`\>

Defined in: [packages/lib/src/lib/query/domain/query.ts:22](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L22)

an update or a delete by key: each property of the primary key and the variable with its value

***

### keyValues?

> `optional` **keyValues**: `Record`\<`string`, `any`\>

Defined in: [packages/lib/src/lib/query/domain/query.ts:24](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L24)

an update or a delete by key with literals (`p.id == 2`): each of those properties of the primary key and its value

***

### parameters?

> `optional` **parameters**: `Parameter`[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L13)

***

### query?

> `optional` **query**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:27](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L27)

***

### sentence

> **sentence**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L10)

***

### source

> **source**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L9)

***

### type

> **type**: [`SentenceType`](../enumerations/SentenceType.md)

Defined in: [packages/lib/src/lib/query/domain/query.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L6)

***

### values?

> `optional` **values**: [`Behavior`](Behavior.md)[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:15](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L15)

***

### viewCheck?

> `optional` **viewCheck**: [`ViewCheck`](ViewCheck.md)

Defined in: [packages/lib/src/lib/query/domain/query.ts:20](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L20)

a write in a view with a filter: the condition its values must meet (docs/info/CONTEXT.md §3)
