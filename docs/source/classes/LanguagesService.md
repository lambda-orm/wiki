[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / LanguagesService

# Class: LanguagesService

Defined in: [packages/lib/src/lib/language/application/services/languagesService.ts:4](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/languagesService.ts#L4)

## Constructors

### Constructor

> **new LanguagesService**(): `LanguagesService`

Defined in: [packages/lib/src/lib/language/application/services/languagesService.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/languagesService.ts#L8)

#### Returns

`LanguagesService`

## Properties

### dialects

> **dialects**: `any`

Defined in: [packages/lib/src/lib/language/application/services/languagesService.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/languagesService.ts#L5)

## Methods

### add()

> **add**(`language`): `LanguagesService`

Defined in: [packages/lib/src/lib/language/application/services/languagesService.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/languagesService.ts#L13)

#### Parameters

##### language

[`Language`](../interfaces/Language.md)

#### Returns

`LanguagesService`

***

### get()

> **get**(`name`): [`Language`](../interfaces/Language.md)

Defined in: [packages/lib/src/lib/language/application/services/languagesService.ts:30](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/languagesService.ts#L30)

#### Parameters

##### name

`string`

#### Returns

[`Language`](../interfaces/Language.md)

***

### getByDialect()

> **getByDialect**(`dialect`): [`Language`](../interfaces/Language.md)

Defined in: [packages/lib/src/lib/language/application/services/languagesService.ts:38](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/languagesService.ts#L38)

#### Parameters

##### dialect

`string`

#### Returns

[`Language`](../interfaces/Language.md)

***

### getDialect()

> **getDialect**(`name`): [`DialectService`](../interfaces/DialectService.md)

Defined in: [packages/lib/src/lib/language/application/services/languagesService.ts:49](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/languagesService.ts#L49)

#### Parameters

##### name

`string`

#### Returns

[`DialectService`](../interfaces/DialectService.md)

***

### useAppFunctions()

> **useAppFunctions**(`functions?`): `void`

Defined in: [packages/lib/src/lib/language/application/services/languagesService.ts:24](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/languagesService.ts#L24)

the functions of the projects of the schema, for the templates of every dialect (docs/info/APPLICATION.md)

#### Parameters

##### functions?

[`AppFunctionRegistry`](AppFunctionRegistry.md)

#### Returns

`void`
