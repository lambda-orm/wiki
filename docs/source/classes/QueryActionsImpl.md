[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / QueryActionsImpl

# Class: QueryActionsImpl

Defined in: [packages/lib/src/lib/repository/domain/actions.ts:3](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/domain/actions.ts#L3)

## Implements

- [`QueryActions`](../interfaces/QueryActions.md)

## Constructors

### Constructor

> **new QueryActionsImpl**(`name`, `orm`, `stage?`, `view?`): `QueryActionsImpl`

Defined in: [packages/lib/src/lib/repository/domain/actions.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/domain/actions.ts#L8)

#### Parameters

##### name

`string`

##### orm

[`IOrm`](../interfaces/IOrm.md)

##### stage?

`string`

##### view?

`string`

#### Returns

`QueryActionsImpl`

## Methods

### constraints()

> **constraints**(`query`): `Promise`\<[`MetadataConstraint`](../interfaces/MetadataConstraint.md)\>

Defined in: [packages/lib/src/lib/repository/domain/actions.ts:31](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/domain/actions.ts#L31)

#### Parameters

##### query

`string`

#### Returns

`Promise`\<[`MetadataConstraint`](../interfaces/MetadataConstraint.md)\>

#### Implementation of

[`QueryActions`](../interfaces/QueryActions.md).[`constraints`](../interfaces/QueryActions.md#constraints)

***

### execute()

> **execute**(`query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/repository/domain/actions.ts:15](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/domain/actions.ts#L15)

#### Parameters

##### query

`string`

##### data

`any`

#### Returns

`Promise`\<`any`\>

#### Implementation of

[`QueryActions`](../interfaces/QueryActions.md).[`execute`](../interfaces/QueryActions.md#execute)

***

### metadata()

> **metadata**(`query`): `Promise`\<[`Metadata`](../interfaces/Metadata.md)\>

Defined in: [packages/lib/src/lib/repository/domain/actions.ts:35](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/domain/actions.ts#L35)

#### Parameters

##### query

`string`

#### Returns

`Promise`\<[`Metadata`](../interfaces/Metadata.md)\>

#### Implementation of

[`QueryActions`](../interfaces/QueryActions.md).[`metadata`](../interfaces/QueryActions.md#metadata)

***

### model()

> **model**(`query`): `Promise`\<[`MetadataModel`](../interfaces/MetadataModel.md)[]\>

Defined in: [packages/lib/src/lib/repository/domain/actions.ts:23](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/domain/actions.ts#L23)

#### Parameters

##### query

`string`

#### Returns

`Promise`\<[`MetadataModel`](../interfaces/MetadataModel.md)[]\>

#### Implementation of

[`QueryActions`](../interfaces/QueryActions.md).[`model`](../interfaces/QueryActions.md#model)

***

### normalize()

> **normalize**(`query`): `string`

Defined in: [packages/lib/src/lib/repository/domain/actions.ts:19](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/domain/actions.ts#L19)

#### Parameters

##### query

`string`

#### Returns

`string`

#### Implementation of

[`QueryActions`](../interfaces/QueryActions.md).[`normalize`](../interfaces/QueryActions.md#normalize)

***

### parameters()

> **parameters**(`query`): `Promise`\<[`MetadataParameter`](../interfaces/MetadataParameter.md)[]\>

Defined in: [packages/lib/src/lib/repository/domain/actions.ts:27](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/domain/actions.ts#L27)

#### Parameters

##### query

`string`

#### Returns

`Promise`\<[`MetadataParameter`](../interfaces/MetadataParameter.md)[]\>

#### Implementation of

[`QueryActions`](../interfaces/QueryActions.md).[`parameters`](../interfaces/QueryActions.md#parameters)

***

### plan()

> **plan**(`query`): `Promise`\<[`QueryPlan`](../interfaces/QueryPlan.md)\>

Defined in: [packages/lib/src/lib/repository/domain/actions.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/domain/actions.ts#L39)

#### Parameters

##### query

`string`

#### Returns

`Promise`\<[`QueryPlan`](../interfaces/QueryPlan.md)\>

#### Implementation of

[`QueryActions`](../interfaces/QueryActions.md).[`plan`](../interfaces/QueryActions.md#plan)
