[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / MappingConfigService

# Class: MappingConfigService

Defined in: packages/base/build/lib/schema/application/services/config/mappingConfigService.d.ts:3

## Extends

- `DomainConfigServiceBase`\<[`EntityMapping`](../interfaces/EntityMapping.md), [`PropertyMapping`](../interfaces/PropertyMapping.md)\>

## Constructors

### Constructor

> **new MappingConfigService**(`mapping`, `enums?`): `MappingConfigService`

Defined in: packages/base/build/lib/schema/application/services/config/mappingConfigService.d.ts:6

#### Parameters

##### mapping

[`Mapping`](../interfaces/Mapping.md)

##### enums?

[`Enum`](../interfaces/Enum.md)[]

#### Returns

`MappingConfigService`

#### Overrides

`DomainConfigServiceBase<EntityMapping, PropertyMapping>.constructor`

## Properties

### enums

> **enums**: [`Enum`](../interfaces/Enum.md)[]

Defined in: packages/base/build/lib/schema/application/services/config/mappingConfigService.d.ts:5

#### Overrides

`DomainConfigServiceBase.enums`

## Accessors

### entities

#### Get Signature

> **get** **entities**(): [`EntityMapping`](../interfaces/EntityMapping.md)[]

Defined in: packages/base/build/lib/schema/application/services/config/mappingConfigService.d.ts:11

##### Returns

[`EntityMapping`](../interfaces/EntityMapping.md)[]

#### Overrides

`DomainConfigServiceBase.entities`

***

### format

#### Get Signature

> **get** **format**(): [`FormatMapping`](../interfaces/FormatMapping.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/mappingConfigService.d.ts:8

##### Returns

[`FormatMapping`](../interfaces/FormatMapping.md) \| `undefined`

***

### name

#### Get Signature

> **get** **name**(): `string`

Defined in: packages/base/build/lib/schema/application/services/config/mappingConfigService.d.ts:7

##### Returns

`string`

## Methods

### entityMapping()

> **entityMapping**(`entityName`): `string` \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/mappingConfigService.d.ts:12

#### Parameters

##### entityName

`string`

#### Returns

`string` \| `undefined`

***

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

### get()

> **get**(): [`Mapping`](../interfaces/Mapping.md)

Defined in: packages/base/build/lib/schema/application/services/config/mappingConfigService.d.ts:9

#### Returns

[`Mapping`](../interfaces/Mapping.md)

***

### getAutoIncrement()

> **getAutoIncrement**(`entityName`): [`PropertyMapping`](../interfaces/PropertyMapping.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:13

#### Parameters

##### entityName

`string`

#### Returns

[`PropertyMapping`](../interfaces/PropertyMapping.md) \| `undefined`

#### Inherited from

`DomainConfigServiceBase.getAutoIncrement`

***

### getEntity()

> **getEntity**(`name`): [`EntityMapping`](../interfaces/EntityMapping.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:5

#### Parameters

##### name

`string`

#### Returns

[`EntityMapping`](../interfaces/EntityMapping.md) \| `undefined`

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

> **getFieldIds**(`entityName`): [`PropertyMapping`](../interfaces/PropertyMapping.md)[] \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:14

#### Parameters

##### entityName

`string`

#### Returns

[`PropertyMapping`](../interfaces/PropertyMapping.md)[] \| `undefined`

#### Inherited from

`DomainConfigServiceBase.getFieldIds`

***

### getForcedEntity()

> **getForcedEntity**(`name`): [`EntityMapping`](../interfaces/EntityMapping.md)

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:6

#### Parameters

##### name

`string`

#### Returns

[`EntityMapping`](../interfaces/EntityMapping.md)

#### Inherited from

`DomainConfigServiceBase.getForcedEntity`

***

### getProperty()

> **getProperty**(`entityName`, `name`): [`PropertyMapping`](../interfaces/PropertyMapping.md)

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:10

#### Parameters

##### entityName

`string`

##### name

`string`

#### Returns

[`PropertyMapping`](../interfaces/PropertyMapping.md)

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

> **getWriteProperty**(`entityName`, `name`): [`PropertyMapping`](../interfaces/PropertyMapping.md)

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:12

a property a write names: one of the entity, or one its view hides and an insert writes with its default

#### Parameters

##### entityName

`string`

##### name

`string`

#### Returns

[`PropertyMapping`](../interfaces/PropertyMapping.md)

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

### set()

> **set**(`value`): `void`

Defined in: packages/base/build/lib/schema/application/services/config/mappingConfigService.d.ts:10

#### Parameters

##### value

[`Mapping`](../interfaces/Mapping.md)

#### Returns

`void`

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
