[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / DomainConfigService

# Class: DomainConfigService

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigService.d.ts:3

## Extends

- `DomainConfigServiceBase`\<[`Entity`](../interfaces/Entity.md), [`Property`](../interfaces/Property.md)\>

## Extended by

- [`ViewDomainConfigService`](ViewDomainConfigService.md)

## Constructors

### Constructor

> **new DomainConfigService**(`entities?`, `enums?`): `DomainConfigService`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigService.d.ts:6

#### Parameters

##### entities?

[`Entity`](../interfaces/Entity.md)[]

##### enums?

[`Enum`](../interfaces/Enum.md)[]

#### Returns

`DomainConfigService`

#### Overrides

`DomainConfigServiceBase<Entity, Property>.constructor`

## Properties

### entities

> **entities**: [`Entity`](../interfaces/Entity.md)[]

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigService.d.ts:4

#### Overrides

`DomainConfigServiceBase.entities`

***

### enums

> **enums**: [`Enum`](../interfaces/Enum.md)[]

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigService.d.ts:5

#### Overrides

`DomainConfigServiceBase.enums`

## Methods

### existsProperty()

> **existsProperty**(`entityName`, `name`): `boolean`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:9

#### Parameters

##### entityName

`string`

##### name

`string`

#### Returns

`boolean`

#### Inherited from

`DomainConfigServiceBase.existsProperty`

***

### getAutoIncrement()

> **getAutoIncrement**(`entityName`): [`Property`](../interfaces/Property.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:13

#### Parameters

##### entityName

`string`

#### Returns

[`Property`](../interfaces/Property.md) \| `undefined`

#### Inherited from

`DomainConfigServiceBase.getAutoIncrement`

***

### getEntity()

> **getEntity**(`name`): [`Entity`](../interfaces/Entity.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:5

#### Parameters

##### name

`string`

#### Returns

[`Entity`](../interfaces/Entity.md) \| `undefined`

#### Inherited from

`DomainConfigServiceBase.getEntity`

***

### getEnum()

> **getEnum**(`name`): [`Enum`](../interfaces/Enum.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:7

#### Parameters

##### name

`string`

#### Returns

[`Enum`](../interfaces/Enum.md) \| `undefined`

#### Inherited from

`DomainConfigServiceBase.getEnum`

***

### getFieldIds()

> **getFieldIds**(`entityName`): [`Property`](../interfaces/Property.md)[] \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:14

#### Parameters

##### entityName

`string`

#### Returns

[`Property`](../interfaces/Property.md)[] \| `undefined`

#### Inherited from

`DomainConfigServiceBase.getFieldIds`

***

### getForcedEntity()

> **getForcedEntity**(`name`): [`Entity`](../interfaces/Entity.md)

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:6

#### Parameters

##### name

`string`

#### Returns

[`Entity`](../interfaces/Entity.md)

#### Inherited from

`DomainConfigServiceBase.getForcedEntity`

***

### getProperty()

> **getProperty**(`entityName`, `name`): [`Property`](../interfaces/Property.md)

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:10

#### Parameters

##### entityName

`string`

##### name

`string`

#### Returns

[`Property`](../interfaces/Property.md)

#### Inherited from

`DomainConfigServiceBase.getProperty`

***

### getRelation()

> **getRelation**(`entity`, `relation`): [`RelationInfo`](../interfaces/RelationInfo.md)

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:56

#### Parameters

##### entity

`string`

##### relation

`string`

#### Returns

[`RelationInfo`](../interfaces/RelationInfo.md)

#### Inherited from

`DomainConfigServiceBase.getRelation`

***

### getWriteProperty()

> **getWriteProperty**(`entityName`, `name`): [`Property`](../interfaces/Property.md)

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:12

a property a write names: one of the entity, or one its view hides and an insert writes with its default

#### Parameters

##### entityName

`string`

##### name

`string`

#### Returns

[`Property`](../interfaces/Property.md)

#### Inherited from

`DomainConfigServiceBase.getWriteProperty`

***

### isChild()

> **isChild**(`entityName`): `boolean`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:8

#### Parameters

##### entityName

`string`

#### Returns

`boolean`

#### Inherited from

`DomainConfigServiceBase.isChild`

***

### listEntities()

> **listEntities**(): `string`[]

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:15

#### Returns

`string`[]

#### Inherited from

`DomainConfigServiceBase.listEntities`

***

### memberSuggestions()

> **memberSuggestions**(`name`, `entity`): `object`[]

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:51

the closest properties and relations of an entity to a name, as data (L41)

#### Parameters

##### name

`string`

##### entity

[`Entity`](../interfaces/Entity.md)

#### Returns

`object`[]

#### Inherited from

`DomainConfigServiceBase.memberSuggestions`

***

### notMember()

> **notMember**(`name`, `entity`, `via?`): `string`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:55

#### Parameters

##### name

`string`

##### entity

[`Entity`](../interfaces/Entity.md)

##### via?

`string`

#### Returns

`string`

#### Inherited from

`DomainConfigServiceBase.notMember`

***

### sortByDependencies()

> **sortByDependencies**(`entities?`): `string`[]

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:27

Sort a list of entities according to their dependencies

#### Parameters

##### entities?

`string`[]

entities to order

#### Returns

`string`[]

returns the sorted entities

#### Inherited from

`DomainConfigServiceBase.sortByDependencies`

***

### sortByRelations()

> **sortByRelations**(`mainEntities`, `allEntities`): `string`[]

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:21

Sort a list of entities according to their relationships

#### Parameters

##### mainEntities

`string`[]

##### allEntities

`string`[]

entities to order

#### Returns

`string`[]

returns the sorted entities

#### Inherited from

`DomainConfigServiceBase.sortByRelations`
