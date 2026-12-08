[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / DialectServiceImpl

# Class: DialectServiceImpl

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L5)

## Implements

- [`DialectService`](../interfaces/DialectService.md)

## Constructors

### Constructor

> **new DialectServiceImpl**(`name`, `data`): `DialectServiceImpl`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:17](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L17)

#### Parameters

##### name

`string`

##### data

`any`

#### Returns

`DialectServiceImpl`

## Properties

### format

> **format**: [`DialectFormat`](../interfaces/DialectFormat.md)

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L7)

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`format`](../interfaces/DialectService.md#format)

***

### name

> **name**: `string`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L6)

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`name`](../interfaces/DialectService.md#name)

## Accessors

### solveComposite

#### Get Signature

> **get** **solveComposite**(): `boolean`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:97](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L97)

##### Returns

`boolean`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`solveComposite`](../interfaces/DialectService.md#solvecomposite)

## Methods

### appFunction()

> **appFunction**(`name`): [`AppFlatFunction`](../interfaces/AppFlatFunction.md) \| `undefined`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:85](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L85)

a dialect function of the projects by its flat call (<name>__flat), as the expander leaves it in a query

#### Parameters

##### name

`string`

#### Returns

[`AppFlatFunction`](../interfaces/AppFlatFunction.md) \| `undefined`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`appFunction`](../interfaces/DialectService.md#appfunction)

***

### appFunctionBase()

> **appFunctionBase**(`name`): `Operand` \| `undefined`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:93](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L93)

the base of a dialect function of the projects, compiled: a new operand each time

#### Parameters

##### name

`string`

#### Returns

`Operand` \| `undefined`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`appFunctionBase`](../interfaces/DialectService.md#appfunctionbase)

***

### appFunctionBlocked()

> **appFunctionBlocked**(`name`): `string` \| `undefined`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:89](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L89)

why a function of the projects can't be used on this dialect (its tests): undefined when it can

#### Parameters

##### name

`string`

#### Returns

`string` \| `undefined`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`appFunctionBlocked`](../interfaces/DialectService.md#appfunctionblocked)

***

### dbType()

> **dbType**(`name`): `string`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:135](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L135)

#### Parameters

##### name

`string`

#### Returns

`string`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`dbType`](../interfaces/DialectService.md#dbtype)

***

### ddl()

> **ddl**(`name`): `string`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:131](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L131)

#### Parameters

##### name

`string`

#### Returns

`string`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`ddl`](../interfaces/DialectService.md#ddl)

***

### delimiter()

> **delimiter**(`name`, `force?`, `excludeUnderscore?`): `string`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:147](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L147)

#### Parameters

##### name

`string`

##### force?

`boolean` = `false`

##### excludeUnderscore?

`boolean` = `false`

#### Returns

`string`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`delimiter`](../interfaces/DialectService.md#delimiter)

***

### dml()

> **dml**(`name`): `string`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:123](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L123)

#### Parameters

##### name

`string`

#### Returns

`string`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`dml`](../interfaces/DialectService.md#dml)

***

### function()

> **function**(`name`): `any`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:114](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L114)

the template of a function; a function the YAML of the dialect cancels (null) is one it doesn't have

#### Parameters

##### name

`string`

#### Returns

`any`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`function`](../interfaces/DialectService.md#function)

***

### getFunctionMetadata()

> **getFunctionMetadata**(`name`): `string` \| `null`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:176](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L176)

#### Parameters

##### name

`string`

#### Returns

`string` \| `null`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`getFunctionMetadata`](../interfaces/DialectService.md#getfunctionmetadata)

***

### getOperatorMetadata()

> **getOperatorMetadata**(`name`, `operands`): `string` \| `null`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:164](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L164)

#### Parameters

##### name

`string`

##### operands

`number`

#### Returns

`string` \| `null`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`getOperatorMetadata`](../interfaces/DialectService.md#getoperatormetadata)

***

### isReservedWord()

> **isReservedWord**(`name`): `boolean`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:101](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L101)

#### Parameters

##### name

`string`

#### Returns

`boolean`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`isReservedWord`](../interfaces/DialectService.md#isreservedword)

***

### operator()

> **operator**(`name`, `operands`): `string`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:105](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L105)

#### Parameters

##### name

`string`

##### operands

`number`

#### Returns

`string`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`operator`](../interfaces/DialectService.md#operator)

***

### other()

> **other**(`name`): `string`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:127](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L127)

#### Parameters

##### name

`string`

#### Returns

`string`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`other`](../interfaces/DialectService.md#other)

***

### string()

> **string**(`name`): `string`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:159](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L159)

#### Parameters

##### name

`string`

#### Returns

`string`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`string`](../interfaces/DialectService.md#string)

***

### support()

> **support**(`name`): `string`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:119](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L119)

#### Parameters

##### name

`string`

#### Returns

`string`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`support`](../interfaces/DialectService.md#support)

***

### type()

> **type**(`name`): `string`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:139](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L139)

#### Parameters

##### name

`string`

#### Returns

`string`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`type`](../interfaces/DialectService.md#type)

***

### useAppFunctions()

> **useAppFunctions**(`functions?`): `void`

Defined in: [packages/lib/src/lib/language/application/services/dialectService.ts:81](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/dialectService.ts#L81)

the functions of the projects of the schema of its Orm (docs/info/APPLICATION.md)

#### Parameters

##### functions?

[`AppFunctionRegistry`](AppFunctionRegistry.md)

#### Returns

`void`

#### Implementation of

[`DialectService`](../interfaces/DialectService.md).[`useAppFunctions`](../interfaces/DialectService.md#useappfunctions)
