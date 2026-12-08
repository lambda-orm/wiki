[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ViewDomainConfigService

# Class: ViewDomainConfigService

Defined in: packages/base/build/lib/schema/application/services/config/viewDomainConfigService.d.ts:7

The domain of a view (docs/info/VIEWS.md §2): what it excludes doesn't exist, but naming it says so (ViewError) instead of
"not found": an entity the view excludes, or a relation to one.

## Extends

- [`DomainConfigService`](DomainConfigService.md)

## Constructors

### Constructor

> **new ViewDomainConfigService**(`entities`, `enums`, `view`, `excluded`, `all`): `ViewDomainConfigService`

Defined in: packages/base/build/lib/schema/application/services/config/viewDomainConfigService.d.ts:11

#### Parameters

##### entities

[`Entity`](../interfaces/Entity.md)[]

##### enums

[`Enum`](../interfaces/Enum.md)[]

##### view

`string`

##### excluded

`Set`\<`string`\>

##### all

[`Entity`](../interfaces/Entity.md)[]

#### Returns

`ViewDomainConfigService`

#### Overrides

[`DomainConfigService`](DomainConfigService.md).[`constructor`](DomainConfigService.md#constructor)

## Properties

### entities

> **entities**: [`Entity`](../interfaces/Entity.md)[]

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigService.d.ts:4

#### Inherited from

[`DomainConfigService`](DomainConfigService.md).[`entities`](DomainConfigService.md#entities)

***

### enums

> **enums**: [`Enum`](../interfaces/Enum.md)[]

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigService.d.ts:5

#### Inherited from

[`DomainConfigService`](DomainConfigService.md).[`enums`](DomainConfigService.md#enums)

***

### view

> `readonly` **view**: `string`

Defined in: packages/base/build/lib/schema/application/services/config/viewDomainConfigService.d.ts:8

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

[`DomainConfigService`](DomainConfigService.md).[`existsProperty`](DomainConfigService.md#existsproperty)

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

[`DomainConfigService`](DomainConfigService.md).[`getAutoIncrement`](DomainConfigService.md#getautoincrement)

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

[`DomainConfigService`](DomainConfigService.md).[`getEntity`](DomainConfigService.md#getentity)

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

[`DomainConfigService`](DomainConfigService.md).[`getEnum`](DomainConfigService.md#getenum)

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

[`DomainConfigService`](DomainConfigService.md).[`getFieldIds`](DomainConfigService.md#getfieldids)

***

### getForcedEntity()

> **getForcedEntity**(`name`): [`Entity`](../interfaces/Entity.md)

Defined in: packages/base/build/lib/schema/application/services/config/viewDomainConfigService.d.ts:12

#### Parameters

##### name

`string`

#### Returns

[`Entity`](../interfaces/Entity.md)

#### Overrides

[`DomainConfigService`](DomainConfigService.md).[`getForcedEntity`](DomainConfigService.md#getforcedentity)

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

[`DomainConfigService`](DomainConfigService.md).[`getProperty`](DomainConfigService.md#getproperty)

***

### getRelation()

> **getRelation**(`entity`, `relation`): [`RelationInfo`](../interfaces/RelationInfo.md)

Defined in: packages/base/build/lib/schema/application/services/config/viewDomainConfigService.d.ts:13

#### Parameters

##### entity

`string`

##### relation

`string`

#### Returns

[`RelationInfo`](../interfaces/RelationInfo.md)

#### Overrides

[`DomainConfigService`](DomainConfigService.md).[`getRelation`](DomainConfigService.md#getrelation)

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

[`DomainConfigService`](DomainConfigService.md).[`getWriteProperty`](DomainConfigService.md#getwriteproperty)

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

[`DomainConfigService`](DomainConfigService.md).[`isChild`](DomainConfigService.md#ischild)

***

### listEntities()

> **listEntities**(): `string`[]

Defined in: packages/base/build/lib/schema/application/services/config/domainConfigServiceBase.d.ts:15

#### Returns

`string`[]

#### Inherited from

[`DomainConfigService`](DomainConfigService.md).[`listEntities`](DomainConfigService.md#listentities)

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

[`DomainConfigService`](DomainConfigService.md).[`memberSuggestions`](DomainConfigService.md#membersuggestions)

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

[`DomainConfigService`](DomainConfigService.md).[`notMember`](DomainConfigService.md#notmember)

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

[`DomainConfigService`](DomainConfigService.md).[`sortByDependencies`](DomainConfigService.md#sortbydependencies)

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

[`DomainConfigService`](DomainConfigService.md).[`sortByRelations`](DomainConfigService.md#sortbyrelations)
