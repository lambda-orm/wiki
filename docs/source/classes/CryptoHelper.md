[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / CryptoHelper

# Class: CryptoHelper

Defined in: [packages/lib/src/lib/shared/infrastructure/helper.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/helper.ts#L7)

## Constructors

### Constructor

> **new CryptoHelper**(): `CryptoHelper`

#### Returns

`CryptoHelper`

## Methods

### decrypt()

> **decrypt**(`value`, `key`): `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/helper.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/helper.ts#L12)

#### Parameters

##### value

`string`

##### key

`string`

#### Returns

`string`

***

### encrypt()

> **encrypt**(`value`, `key`): `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/helper.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/helper.ts#L8)

#### Parameters

##### value

`string`

##### key

`string`

#### Returns

`string`

***

### getBase64()

> **getBase64**(`value`): `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/helper.ts:22](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/helper.ts#L22)

"YWJj" → "abc"

#### Parameters

##### value

`string`

#### Returns

`string`

***

### toBase64()

> **toBase64**(`value`): `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/helper.ts:17](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/helper.ts#L17)

"abc" → "YWJj"

#### Parameters

##### value

`string`

#### Returns

`string`
