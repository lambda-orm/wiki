[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / StagePush

# Class: StagePush

Defined in: [packages/lib/src/lib/stage/application/useCases/push.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/push.ts#L7)

## Extends

- [`StageActionDDL`](StageActionDDL.md)

## Constructors

### Constructor

> **new StagePush**(`executor`, `stageModelService`, `schemaState`, `languages`, `options`, `helper`): `StagePush`

Defined in: [packages/lib/src/lib/stage/application/useCases/base/actionDDL.ts:11](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/base/actionDDL.ts#L11)

#### Parameters

##### executor

[`Executor`](../interfaces/Executor.md)

##### stageModelService

[`StageModelService`](StageModelService.md)

##### schemaState

[`SchemaState`](SchemaState.md)

##### languages

[`LanguagesService`](LanguagesService.md)

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

##### helper

[`OrmH3lp`](OrmH3lp.md)

#### Returns

`StagePush`

#### Inherited from

[`StageActionDDL`](StageActionDDL.md).[`constructor`](StageActionDDL.md#constructor)

## Properties

### recorder()?

> `optional` **recorder**: (`version`, `queries`, `undo`, `files`) => `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/stage/application/useCases/push.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/push.ts#L10)

records a push in the history of the migrations (docs/info/MIGRATIONS.md)

#### Parameters

##### version

`string`

##### queries

[`Query`](Query.md)[]

##### undo

[`Query`](Query.md)[]

##### files

`object`[]

#### Returns

`Promise`\<`void`\>

## Methods

### execute()

> **execute**(): `Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/useCases/push.ts:24](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/push.ts#L24)

#### Returns

`Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

#### Overrides

[`StageActionDDL`](StageActionDDL.md).[`execute`](StageActionDDL.md#execute)

***

### plan()

> **plan**(): `Promise`\<\{ `queries`: [`Query`](Query.md)[]; `undo`: [`Query`](Query.md)[]; \}\>

Defined in: [packages/lib/src/lib/stage/application/useCases/push.ts:17](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/push.ts#L17)

the DDL and its undo (docs/info/MIGRATIONS.md)

#### Returns

`Promise`\<\{ `queries`: [`Query`](Query.md)[]; `undo`: [`Query`](Query.md)[]; \}\>

***

### queries()

> **queries**(): `Promise`\<[`Query`](Query.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/useCases/push.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/push.ts#L12)

#### Returns

`Promise`\<[`Query`](Query.md)[]\>

#### Overrides

[`StageActionDDL`](StageActionDDL.md).[`queries`](StageActionDDL.md#queries)

***

### sentence()

> **sentence**(): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/stage/application/useCases/base/actionDDL.ts:75](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/base/actionDDL.ts#L75)

#### Returns

`Promise`\<`any`[]\>

#### Inherited from

[`StageActionDDL`](StageActionDDL.md).[`sentence`](StageActionDDL.md#sentence)

***

### sentencesBySource()

> **sentencesBySource**(): `Promise`\<`object`[]\>

Defined in: [packages/lib/src/lib/stage/application/useCases/base/actionDDL.ts:85](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/base/actionDDL.ts#L85)

The sentences grouped by source, in the stage's order of sources (one script per database) — L19

#### Returns

`Promise`\<`object`[]\>

#### Inherited from

[`StageActionDDL`](StageActionDDL.md).[`sentencesBySource`](StageActionDDL.md#sentencesbysource)
