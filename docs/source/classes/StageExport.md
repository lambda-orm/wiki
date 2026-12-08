[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / StageExport

# Class: StageExport

Defined in: [packages/lib/src/lib/stage/application/useCases/export.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/export.ts#L5)

## Extends

- [`StageActionDML`](StageActionDML.md)

## Constructors

### Constructor

> **new StageExport**(`stageMappingService`, `domain`, `expressionFacade`, `executor`, `options`): `StageExport`

Defined in: [packages/lib/src/lib/stage/application/useCases/base/actionDML.ts:15](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/base/actionDML.ts#L15)

#### Parameters

##### stageMappingService

[`StageMappingService`](StageMappingService.md)

##### domain

[`DomainConfigService`](DomainConfigService.md)

##### expressionFacade

[`ExpressionFacade`](ExpressionFacade.md)

##### executor

[`Executor`](../interfaces/Executor.md)

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

#### Returns

`StageExport`

#### Inherited from

[`StageActionDML`](StageActionDML.md).[`constructor`](StageActionDML.md#constructor)

## Methods

### execute()

> **execute**(): `Promise`\<[`SchemaData`](../interfaces/SchemaData.md)\>

Defined in: [packages/lib/src/lib/stage/application/useCases/export.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/export.ts#L6)

#### Returns

`Promise`\<[`SchemaData`](../interfaces/SchemaData.md)\>

***

### queries()

> **queries**(): [`Query`](Query.md)[]

Defined in: [packages/lib/src/lib/stage/application/useCases/base/actionDML.ts:33](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/base/actionDML.ts#L33)

#### Returns

[`Query`](Query.md)[]

#### Inherited from

[`StageActionDML`](StageActionDML.md).[`queries`](StageActionDML.md#queries)

***

### sentence()

> **sentence**(): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/stage/application/useCases/base/actionDML.ts:24](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/base/actionDML.ts#L24)

#### Returns

`Promise`\<`any`\>

#### Inherited from

[`StageActionDML`](StageActionDML.md).[`sentence`](StageActionDML.md#sentence)
