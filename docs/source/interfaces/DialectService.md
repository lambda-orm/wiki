[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / DialectService

# Interface: DialectService

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L5)

## Properties

### format

> **format**: [`DialectFormat`](DialectFormat.md)

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L7)

***

### name

> **name**: `string`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L6)

## Accessors

### solveComposite

#### Get Signature

> **get** **solveComposite**(): `boolean`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L8)

##### Returns

`boolean`

## Methods

### appFunction()

> **appFunction**(`name`): [`AppFlatFunction`](AppFlatFunction.md) \| `undefined`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:25](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L25)

a dialect function of the projects by its flat call (<name>__flat), as the expander leaves it in a query

#### Parameters

##### name

`string`

#### Returns

[`AppFlatFunction`](AppFlatFunction.md) \| `undefined`

***

### appFunctionBase()

> **appFunctionBase**(`name`): `Operand` \| `undefined`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:29](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L29)

the base of a dialect function of the projects, compiled: a new operand each time

#### Parameters

##### name

`string`

#### Returns

`Operand` \| `undefined`

***

### appFunctionBlocked()

> **appFunctionBlocked**(`name`): `string` \| `undefined`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:27](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L27)

why a function of the projects can't be used on this dialect (its tests): undefined when it can

#### Parameters

##### name

`string`

#### Returns

`string` \| `undefined`

***

### dbType()

> **dbType**(`name`): `string`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L16)

#### Parameters

##### name

`string`

#### Returns

`string`

***

### ddl()

> **ddl**(`name`): `string`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:15](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L15)

#### Parameters

##### name

`string`

#### Returns

`string`

***

### delimiter()

> **delimiter**(`name`, `force?`, `excludeUnderscore?`): `string`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:18](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L18)

#### Parameters

##### name

`string`

##### force?

`boolean`

##### excludeUnderscore?

`boolean`

#### Returns

`string`

***

### dml()

> **dml**(`name`): `string`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L13)

#### Parameters

##### name

`string`

#### Returns

`string`

***

### function()

> **function**(`name`): `any`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:11](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L11)

#### Parameters

##### name

`string`

#### Returns

`any`

***

### getFunctionMetadata()

> **getFunctionMetadata**(`name`): `string` \| `null`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:21](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L21)

#### Parameters

##### name

`string`

#### Returns

`string` \| `null`

***

### getOperatorMetadata()

> **getOperatorMetadata**(`name`, `operands`): `string` \| `null`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:20](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L20)

#### Parameters

##### name

`string`

##### operands

`number`

#### Returns

`string` \| `null`

***

### isReservedWord()

> **isReservedWord**(`name`): `boolean`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L9)

#### Parameters

##### name

`string`

#### Returns

`boolean`

***

### operator()

> **operator**(`name`, `operands`): `string`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L10)

#### Parameters

##### name

`string`

##### operands

`number`

#### Returns

`string`

***

### other()

> **other**(`name`): `string`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L14)

#### Parameters

##### name

`string`

#### Returns

`string`

***

### string()

> **string**(`name`): `string`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:19](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L19)

#### Parameters

##### name

`string`

#### Returns

`string`

***

### support()

> **support**(`name`): `string`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L12)

#### Parameters

##### name

`string`

#### Returns

`string`

***

### type()

> **type**(`name`): `string`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:17](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L17)

#### Parameters

##### name

`string`

#### Returns

`string`

***

### useAppFunctions()

> **useAppFunctions**(`functions?`): `void`

Defined in: [packages/lib/src/lib/language/domain/dialectService.ts:23](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/dialectService.ts#L23)

the functions of the projects of the schema of its Orm (docs/info/APPLICATION.md)

#### Parameters

##### functions?

[`AppFunctionRegistry`](../classes/AppFunctionRegistry.md)

#### Returns

`void`
