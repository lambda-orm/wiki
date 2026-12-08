[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / OperandFacade

# Class: OperandFacade

Defined in: [packages/lib/src/lib/operand/application/facade.ts:11](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/operand/application/facade.ts#L11)

## Constructors

### Constructor

> **new OperandFacade**(`expressions`, `schemaState`, `cache`, `operandSerializer`, `operandHelper`, `helper`): `OperandFacade`

Defined in: [packages/lib/src/lib/operand/application/facade.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/operand/application/facade.ts#L14)

#### Parameters

##### expressions

`Expressions`

##### schemaState

[`SchemaState`](SchemaState.md)

##### cache

`ICache`\<`string`, `string`\>

##### operandSerializer

`OperandSerializer`

##### operandHelper

[`OrmOperandHelper`](OrmOperandHelper.md)

##### helper

[`OrmH3lp`](OrmH3lp.md)

#### Returns

`OperandFacade`

## Methods

### build()

> **build**(`expression`): `Operand`

Defined in: [packages/lib/src/lib/operand/application/facade.ts:28](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/operand/application/facade.ts#L28)

#### Parameters

##### expression

`string`

#### Returns

`Operand`

***

### getClauses()

> **getClauses**(`operand`): `any`

Defined in: [packages/lib/src/lib/operand/application/facade.ts:36](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/operand/application/facade.ts#L36)

#### Parameters

##### operand

`Operand`

#### Returns

`any`

***

### normalize()

> **normalize**(`expression`): `string`

Defined in: [packages/lib/src/lib/operand/application/facade.ts:32](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/operand/application/facade.ts#L32)

#### Parameters

##### expression

`string`

#### Returns

`string`
