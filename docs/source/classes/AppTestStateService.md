[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppTestStateService

# Class: AppTestStateService

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:52](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L52)

The results of the tests of the functions of the projects (docs/info/APPLICATION.md), in paths.state: a function is
blocked on a dialect until its tests pass there

## Extends

- `StageStateService`\<[`AppTestState`](../type-aliases/AppTestState.md)\>

## Constructors

### Constructor

> **new AppTestStateService**(`schemaState`, `helper`): `AppTestStateService`

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L9)

#### Parameters

##### schemaState

[`SchemaState`](SchemaState.md)

##### helper

[`OrmH3lp`](OrmH3lp.md)

#### Returns

`AppTestStateService`

#### Inherited from

`StageStateService<AppTestState>.constructor`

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

### get()

> **get**(`name`): `Promise`\<[`AppTestState`](../type-aliases/AppTestState.md)\>

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:21](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L21)

#### Parameters

##### name

`string`

#### Returns

`Promise`\<[`AppTestState`](../type-aliases/AppTestState.md)\>

#### Inherited from

`StageStateService.get`

***

### getFile()

> **getFile**(`name`): `string`

Defined in: [packages/lib/src/lib/stage/application/services/stateService.ts:57](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/services/stateService.ts#L57)

#### Parameters

##### name

`string`

#### Returns

`string`

#### Overrides

`StageStateService.getFile`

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

`T`

#### Returns

`Promise`\<`void`\>

#### Inherited from

`StageStateService.update`
