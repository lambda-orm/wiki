[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / MigrationService

# Class: MigrationService

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:37](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L37)

The history of the migrations in the database (infrastructure.migrations, docs/info/MIGRATIONS.md): each push records,
per source, its version, its file and its undo; migrate goes back to a version applying the undo of the later ones,
the newest first.

## Constructors

### Constructor

> **new MigrationService**(`schemaState`, `expression`, `executor`): `MigrationService`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L39)

#### Parameters

##### schemaState

[`SchemaState`](SchemaState.md)

##### expression

[`ExpressionFacade`](ExpressionFacade.md)

##### executor

[`Executor`](../interfaces/Executor.md)

#### Returns

`MigrationService`

## Accessors

### enabled

#### Get Signature

> **get** **enabled**(): `boolean`

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:43](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L43)

##### Returns

`boolean`

## Methods

### list()

> **list**(`options`): `Promise`\<[`Migration`](../interfaces/Migration.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:71](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L71)

the migrations of the stage, the newest first

#### Parameters

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

`Promise`\<[`Migration`](../interfaces/Migration.md)[]\>

***

### record()

> **record**(`version`, `queries`, `undo`, `files`, `options`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:48](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L48)

records what a push did: one migration per source with DDL

#### Parameters

##### version

`string`

##### queries

[`Query`](Query.md)[]

##### undo

[`Query`](Query.md)[]

##### files

`object`[]

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

`Promise`\<`void`\>

***

### to()

> **to**(`version`, `options`): `Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/services/migrationService.ts:81](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/migrationService.ts#L81)

Goes back to a version: the undo of each applied migration after it, the newest first; a change of them that can
lose data only with allowDestructive. Pushing again goes forward.

#### Parameters

##### version

`string`

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

`Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>
