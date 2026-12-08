[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Data

# Class: Data

Defined in: packages/base/build/lib/query/domain/data.d.ts:3

## Constructors

### Constructor

> **new Data**(`data`, `parent?`, `context?`): `Data`

Defined in: packages/base/build/lib/query/domain/data.d.ts:8

context: the one of who runs it (QueryOptions.context), apart from the data: not returned, not replaced by it

#### Parameters

##### data

`any`

##### parent?

`Data`

##### context?

`Record`\<`string`, `any`\>

#### Returns

`Data`

## Properties

### data

> **data**: `any`

Defined in: packages/base/build/lib/query/domain/data.d.ts:4

***

### parent

> **parent**: `any`

Defined in: packages/base/build/lib/query/domain/data.d.ts:5

## Accessors

### context

#### Get Signature

> **get** **context**(): `Record`\<`string`, `any`\> \| `undefined`

Defined in: packages/base/build/lib/query/domain/data.d.ts:10

the context of who runs it: its own or the one of its parent

##### Returns

`Record`\<`string`, `any`\> \| `undefined`

## Methods

### clone()

> **clone**(): `Data`

Defined in: packages/base/build/lib/query/domain/data.d.ts:12

#### Returns

`Data`

***

### contains()

> **contains**(`name`): `boolean`

Defined in: packages/base/build/lib/query/domain/data.d.ts:20

#### Parameters

##### name

`string`

#### Returns

`boolean`

***

### get()

> **get**(`name`): `any`

Defined in: packages/base/build/lib/query/domain/data.d.ts:21

#### Parameters

##### name

`string`

#### Returns

`any`

***

### getData()

> **getData**(`variable`, `path?`): `any`

Defined in: packages/base/build/lib/query/domain/data.d.ts:19

the object that has the variable: context.<name> is the context of who runs it, never a value of the data; context
alone is a value of the data (a property named context of the entity written)

#### Parameters

##### variable

`string`

##### path?

`boolean`

#### Returns

`any`

***

### init()

> **init**(`name`, `value`): `void`

Defined in: packages/base/build/lib/query/domain/data.d.ts:23

#### Parameters

##### name

`string`

##### value

`any`

#### Returns

`void`

***

### newData()

> **newData**(): `Data`

Defined in: packages/base/build/lib/query/domain/data.d.ts:11

#### Returns

`Data`

***

### scope()

> **scope**(`row?`): `any`

Defined in: packages/base/build/lib/query/domain/data.d.ts:14

the data with the context, for an expression evaluated on a row (a constraint, a default, a writeValue)

#### Parameters

##### row?

`any`

#### Returns

`any`

***

### set()

> **set**(`name`, `value`): `void`

Defined in: packages/base/build/lib/query/domain/data.d.ts:22

#### Parameters

##### name

`string`

##### value

`any`

#### Returns

`void`
