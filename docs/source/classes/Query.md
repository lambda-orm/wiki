[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Query

# Class: Query

Defined in: [packages/lib/src/lib/query/domain/query.ts:30](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L30)

## Constructors

### Constructor

> **new Query**(`args`): `Query`

Defined in: [packages/lib/src/lib/query/domain/query.ts:55](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L55)

#### Parameters

##### args

[`QueryArgs`](../interfaces/QueryArgs.md)

#### Returns

`Query`

## Properties

### action

> **action**: [`SentenceAction`](../enumerations/SentenceAction.md)

Defined in: [packages/lib/src/lib/query/domain/query.ts:33](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L33)

***

### category

> **category**: [`SentenceCategory`](../enumerations/SentenceCategory.md)

Defined in: [packages/lib/src/lib/query/domain/query.ts:35](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L35)

***

### columns

> **columns**: [`Property`](../interfaces/Property.md)[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:42](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L42)

***

### constraints

> **constraints**: [`Constraint`](../interfaces/Constraint.md)[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:44](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L44)

***

### contextRequired

> **contextRequired**: `Record`\<`string`, `string`\>

Defined in: [packages/lib/src/lib/query/domain/query.ts:47](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L47)

***

### defaults

> **defaults**: [`Behavior`](../interfaces/Behavior.md)[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:46](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L46)

***

### description

> **description**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:54](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L54)

***

### destructive?

> `optional` **destructive**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:32](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L32)

a DDL that can lose data (docs/info/MIGRATIONS.md): why; push applies it only with allowDestructive

***

### dialect

> **dialect**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L39)

***

### entity

> **entity**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:41](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L41)

***

### includes

> **includes**: [`Include`](Include.md)[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:37](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L37)

***

### keyParams?

> `optional` **keyParams**: `Record`\<`string`, `string`\>

Defined in: [packages/lib/src/lib/query/domain/query.ts:49](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L49)

***

### keyValues?

> `optional` **keyValues**: `Record`\<`string`, `any`\>

Defined in: [packages/lib/src/lib/query/domain/query.ts:50](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L50)

***

### parameters

> **parameters**: `Parameter`[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:43](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L43)

***

### query

> **query**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:51](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L51)

***

### sanitized?

> `optional` **sanitized**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:53](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L53)

the sentence with its constants as "?" (only when a span uses it: traces with queryText sanitized)

***

### sentence

> **sentence**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:38](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L38)

***

### source

> **source**: `string`

Defined in: [packages/lib/src/lib/query/domain/query.ts:40](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L40)

***

### type

> **type**: [`SentenceType`](../enumerations/SentenceType.md)

Defined in: [packages/lib/src/lib/query/domain/query.ts:34](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L34)

***

### values

> **values**: [`Behavior`](../interfaces/Behavior.md)[]

Defined in: [packages/lib/src/lib/query/domain/query.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L45)

***

### viewCheck?

> `optional` **viewCheck**: [`ViewCheck`](../interfaces/ViewCheck.md)

Defined in: [packages/lib/src/lib/query/domain/query.ts:48](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/query/domain/query.ts#L48)
