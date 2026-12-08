[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Migration

# Interface: Migration

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L8)

A migration of the history (docs/info/MIGRATIONS.md): what a push did on a source, and its undo

## Properties

### action

> **action**: `string`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L13)

***

### actor?

> `optional` **actor**: `any`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:17](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L17)

***

### file?

> `optional` **file**: `string`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L14)

***

### id

> **id**: `string`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L9)

***

### source

> **source**: `string`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L12)

***

### stage

> **stage**: `string`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:11](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L11)

***

### status

> **status**: `"applied"` \| `"undone"`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:15](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L15)

***

### time

> **time**: `string` \| `Date`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L16)

***

### undo?

> `optional` **undo**: [`UndoSentence`](UndoSentence.md)[]

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:18](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L18)

***

### version

> **version**: `string`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L10)
