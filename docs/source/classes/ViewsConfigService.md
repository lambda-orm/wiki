[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ViewsConfigService

# Class: ViewsConfigService

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:9

The views of the schema as written (views) and resolved for each of their roles (docs/info/VIEWS_AUTHORIZATION.md §10): a
query names view.role (or a view without roles); without a view, or with default, it is default.owner.

## Constructors

### Constructor

> **new ViewsConfigService**(): `ViewsConfigService`

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:15

#### Returns

`ViewsConfigService`

## Properties

### views

> **views**: [`View`](../interfaces/View.md)[]

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:10

## Methods

### access()

> **access**(`name?`): [`ViewAccess`](../interfaces/ViewAccess.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:31

what the role of a view can do (undefined: everything)

#### Parameters

##### name?

`string`

#### Returns

[`ViewAccess`](../interfaces/ViewAccess.md) \| `undefined`

***

### changes()

> **changes**(`name?`): `boolean`

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:39

whether a view.role changes something of the domain (default.owner is the domain itself)

#### Parameters

##### name?

`string`

#### Returns

`boolean`

***

### domainOf()

> **domainOf**(`name?`): [`DomainConfigService`](DomainConfigService.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:35

the domain of a view.role: without what it excludes, with its new and masked properties

#### Parameters

##### name?

`string`

#### Returns

[`DomainConfigService`](DomainConfigService.md) \| `undefined`

***

### excludes()

> **excludes**(`name`, `entity`): `boolean`

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:41

whether a view.role excludes an entity

#### Parameters

##### name

`string` | `undefined`

##### entity

`string`

#### Returns

`boolean`

***

### get()

> **get**(`name?`): [`View`](../interfaces/View.md)

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:28

the resolved view of a name (view, view.role, default or none)

#### Parameters

##### name?

`string`

#### Returns

[`View`](../interfaces/View.md)

***

### getInstance()

> **getInstance**(`name?`): [`ViewConfigService`](ViewConfigService.md)

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:29

#### Parameters

##### name?

`string`

#### Returns

[`ViewConfigService`](ViewConfigService.md)

***

### load()

> **load**(`value`): `void`

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:16

#### Parameters

##### value

[`View`](../interfaces/View.md)

#### Returns

`void`

***

### mappingOf()

> **mappingOf**(`name`, `mapping`): [`MappingConfigService`](MappingConfigService.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:37

a mapping as a view.role sees it

#### Parameters

##### name

`string` | `undefined`

##### mapping

`string`

#### Returns

[`MappingConfigService`](MappingConfigService.md) \| `undefined`

***

### names()

> **names**(): `string`[]

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:33

the names of every view.role (and of the views without roles)

#### Returns

`string`[]

***

### prepare()

> **prepare**(`entities`, `mappings`, `enums?`, `hierarchy?`): `string`[]

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:21

every view and every role, resolved, with its domain and its mappings, from the ones of the schema (once loaded);
the errors of what the views and roles name (an entity or a pattern that matches nothing, an extends...)

#### Parameters

##### entities

[`Entity`](../interfaces/Entity.md)[]

##### mappings

[`Mapping`](../interfaces/Mapping.md)[]

##### enums?

[`Enum`](../interfaces/Enum.md)[]

##### hierarchy?

[`Entity`](../interfaces/Entity.md)[]

#### Returns

`string`[]

***

### resolveName()

> **resolveName**(`name?`): `string`

Defined in: packages/base/build/lib/schema/application/services/config/viewsConfigService.d.ts:26

The name a query gives (options.view) as the one of a resolved view: without a view, or default, default.owner; a
view with roles needs its role (view.role)

#### Parameters

##### name?

`string`

#### Returns

`string`
