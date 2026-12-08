[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ViewDomainService

# Class: ViewDomainService

Defined in: packages/base/build/lib/schema/application/services/viewDomainService.d.ts:17

The domain of a view (docs/info/VIEWS.md §2): the domain of the schema without what the view excludes, with its new
properties (computed by readExp, not stored: view: true) and its masked ones (viewReadExp). An expression with that
view is compiled against it, so the errors, "all the fields", the writes, the types and the metadata follow the view.
The entities that don't change are the same objects. The view is a resolved one (ViewResolver): for view.role, the
entities that aren't (exclude), the properties that aren't (exclude) or change, and the filters of the rows.

## Constructors

### Constructor

> **new ViewDomainService**(): `ViewDomainService`

#### Returns

`ViewDomainService`

## Methods

### domainOf()

> **domainOf**(`entities`, `view`, `hierarchy?`): [`Entity`](../interfaces/Entity.md)[]

Defined in: packages/base/build/lib/schema/application/services/viewDomainService.d.ts:34

#### Parameters

##### entities

[`Entity`](../interfaces/Entity.md)[]

##### view

[`View`](../interfaces/View.md)

##### hierarchy?

[`Entity`](../interfaces/Entity.md)[]

#### Returns

[`Entity`](../interfaces/Entity.md)[]

***

### excluded()

> **excluded**(`view`): `Set`\<`string`\>

Defined in: packages/base/build/lib/schema/application/services/viewDomainService.d.ts:19

the entities the view excludes

#### Parameters

##### view

[`View`](../interfaces/View.md)

#### Returns

`Set`\<`string`\>

***

### filterOf()

> **filterOf**(`view`, `_entities`, `name`): `object`

Defined in: packages/base/build/lib/schema/application/services/viewDomainService.d.ts:30

the filters of the rows of an entity in a resolved view: the ones it reads and the ones it writes (§8.1)

#### Parameters

##### view

[`View`](../interfaces/View.md)

##### \_entities

[`Entity`](../interfaces/Entity.md)[]

##### name

`string`

#### Returns

`object`

##### read?

> `optional` **read**: `string`

##### write?

> `optional` **write**: `string`

***

### mappingOf()

> **mappingOf**(`mapping`, `view`, `hierarchy`, `domain?`): [`Mapping`](../interfaces/Mapping.md)

Defined in: packages/base/build/lib/schema/application/services/viewDomainService.d.ts:36

domain: the entities of the domain, that say which properties are pii (a mapping doesn't)

#### Parameters

##### mapping

[`Mapping`](../interfaces/Mapping.md)

##### view

[`View`](../interfaces/View.md)

##### hierarchy

[`Entity`](../interfaces/Entity.md)[]

##### domain?

[`Entity`](../interfaces/Entity.md)[]

#### Returns

[`Mapping`](../interfaces/Mapping.md)

***

### propertyViews()

> **propertyViews**(`view`, `entities`, `name`): [`PropertyView`](../interfaces/PropertyView.md)[]

Defined in: packages/base/build/lib/schema/application/services/viewDomainService.d.ts:24

The property views of an entity: its own and the ones of the entities it extends (its own win, by name), so a view
of an abstract entity reaches the ones that extend it

#### Parameters

##### view

[`View`](../interfaces/View.md)

##### entities

[`Entity`](../interfaces/Entity.md)[]

##### name

`string`

#### Returns

[`PropertyView`](../interfaces/PropertyView.md)[]

***

### withPii()

> **withPii**(`view`, `entity`, `views`, `excluded`): [`PropertyView`](../interfaces/PropertyView.md)[]

Defined in: packages/base/build/lib/schema/application/services/viewDomainService.d.ts:41

The property views a view with pii gives to the properties with pii (docs/info/MASKING.md §3): its mask, its hash or
excluded. What the view says of a property wins; the keys (primary and of the relations it keeps) stay as they are.

#### Parameters

##### view

[`View`](../interfaces/View.md)

##### entity

[`Entity`](../interfaces/Entity.md)

##### views

[`PropertyView`](../interfaces/PropertyView.md)[]

##### excluded

`Set`\<`string`\>

#### Returns

[`PropertyView`](../interfaces/PropertyView.md)[]
