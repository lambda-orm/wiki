[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / StageModelService

# Class: StageModelService

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:72](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L72)

## Extends

- `StageStateService`\<[`ModelConfig`](../interfaces/ModelConfig.md)\>

## Constructors

### Constructor

> **new StageModelService**(`schemaState`, `helper`): `StageModelService`

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L9)

#### Parameters

##### schemaState

[`SchemaState`](SchemaState.md)

##### helper

[`OrmH3lp`](OrmH3lp.md)

#### Returns

`StageModelService`

#### Inherited from

`StageStateService<ModelConfig>.constructor`

## Accessors

### schemaDirPath

#### Get Signature

> **get** **schemaDirPath**(): `string`

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:11](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L11)

##### Returns

`string`

#### Inherited from

`StageStateService.schemaDirPath`

***

### stateDirPath

#### Get Signature

> **get** **stateDirPath**(): `string`

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L16)

the folder of the state (paths.state): relative to the schema, or as it is when it is absolute

##### Returns

`string`

#### Inherited from

`StageStateService.stateDirPath`

## Methods

### collect()

> **collect**\<`T`\>(`run`): `Promise`\<\{ `ddl`: [`SchemaChangeDdl`](../interfaces/SchemaChangeDdl.md)[]; `result`: `T`; \}\>

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:85](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L85)

runs a stage command and gives back what it wrote in orm_state

#### Type Parameters

##### T

`T`

#### Parameters

##### run

() => `Promise`\<`T`\>

#### Returns

`Promise`\<\{ `ddl`: [`SchemaChangeDdl`](../interfaces/SchemaChangeDdl.md)[]; `result`: `T`; \}\>

***

### ddl()

> **ddl**(`action`, `queries`, `undo?`, `version?`): `Promise`\<[`SchemaChangeDdl`](../interfaces/SchemaChangeDdl.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:95](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L95)

writes the DDL of a stage command per source (V<version>__<action>), and its undo (U<version>__<action>) when it
has one (docs/info/MIGRATIONS.md); version: the one of the migration, the time by default

#### Parameters

##### action

`string`

##### queries

[`Query`](Query.md)[]

##### undo?

[`Query`](Query.md)[] = `[]`

##### version?

`string` = `...`

#### Returns

`Promise`\<[`SchemaChangeDdl`](../interfaces/SchemaChangeDdl.md)[]\>

***

### get()

> **get**(`name`): `Promise`\<[`ModelConfig`](../interfaces/ModelConfig.md)\>

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:21](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L21)

#### Parameters

##### name

`string`

#### Returns

`Promise`\<[`ModelConfig`](../interfaces/ModelConfig.md)\>

#### Inherited from

`StageStateService.get`

***

### getFile()

> **getFile**(`name`): `string`

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:77](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L77)

#### Parameters

##### name

`string`

#### Returns

`string`

#### Overrides

`StageStateService.getFile`

***

### getSequential()

> **getSequential**(): `string`

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:130](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L130)

the version of a migration: the time, yyMMddHHmmss

#### Returns

`string`

***

### remove()

> **remove**(`name`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:38](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L38)

#### Parameters

##### name

`string`

#### Returns

`Promise`\<`any`\>

#### Inherited from

`StageStateService.remove`

***

### update()

> **update**(`name`, `data`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:33](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L33)

#### Parameters

##### name

`string`

##### data

[`ModelConfig`](../interfaces/ModelConfig.md)

#### Returns

`Promise`\<`void`\>

#### Inherited from

`StageStateService.update`
