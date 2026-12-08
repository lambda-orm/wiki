[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ViewConfigService

# Class: ViewConfigService

Defined in: packages/base/build/lib/schema/application/services/config/viewConfigService.d.ts:3

a resolved view (view.role): its entities and, when the role restricts something, what it can do

## Constructors

### Constructor

> **new ViewConfigService**(`view`, `access?`): `ViewConfigService`

Defined in: packages/base/build/lib/schema/application/services/config/viewConfigService.d.ts:7

#### Parameters

##### view

[`View`](../interfaces/View.md)

##### access?

[`ViewAccess`](../interfaces/ViewAccess.md)

#### Returns

`ViewConfigService`

## Properties

### access?

> `readonly` `optional` **access**: [`ViewAccess`](../interfaces/ViewAccess.md)

Defined in: packages/base/build/lib/schema/application/services/config/viewConfigService.d.ts:6

undefined: the role can do everything with its domain (docs/info/VIEWS_AUTHORIZATION.md §8)

## Accessors

### entities

#### Get Signature

> **get** **entities**(): [`EntityView`](../interfaces/EntityView.md)[]

Defined in: packages/base/build/lib/schema/application/services/config/viewConfigService.d.ts:11

##### Returns

[`EntityView`](../interfaces/EntityView.md)[]

***

### name

#### Get Signature

> **get** **name**(): `string`

Defined in: packages/base/build/lib/schema/application/services/config/viewConfigService.d.ts:8

##### Returns

`string`

## Methods

### excludeEntity()

> **excludeEntity**(`name`): `boolean`

Defined in: packages/base/build/lib/schema/application/services/config/viewConfigService.d.ts:14

#### Parameters

##### name

`string`

#### Returns

`boolean`

***

### get()

> **get**(): [`View`](../interfaces/View.md)

Defined in: packages/base/build/lib/schema/application/services/config/viewConfigService.d.ts:9

#### Returns

[`View`](../interfaces/View.md)

***

### getEntity()

> **getEntity**(`name`): [`EntityView`](../interfaces/EntityView.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/viewConfigService.d.ts:12

#### Parameters

##### name

`string`

#### Returns

[`EntityView`](../interfaces/EntityView.md) \| `undefined`

***

### getProperty()

> **getProperty**(`entityName`, `name`): [`PropertyView`](../interfaces/PropertyView.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/viewConfigService.d.ts:13

#### Parameters

##### entityName

`string`

##### name

`string`

#### Returns

[`PropertyView`](../interfaces/PropertyView.md) \| `undefined`

***

### set()

> **set**(`value`): `void`

Defined in: packages/base/build/lib/schema/application/services/config/viewConfigService.d.ts:10

#### Parameters

##### value

[`View`](../interfaces/View.md)

#### Returns

`void`
