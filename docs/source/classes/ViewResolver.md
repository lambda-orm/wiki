[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ViewResolver

# Class: ViewResolver

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:35

The views of a schema resolved for each of its roles (docs/info/VIEWS.md, docs/info/VIEWS_AUTHORIZATION.md), once when the schema
is loaded: the entities a view includes (names, patterns, childs), its properties (inclusion), and for each role its
entities, properties, permissions and filters. The result is a view in the form ViewDomainService derives a domain from
(the entities that aren't, exclude: true), so the domain of view.role is calculated as the one of a view.

## Constructors

### Constructor

> **new ViewResolver**(): `ViewResolver`

#### Returns

`ViewResolver`

## Methods

### included()

> **included**(`view`, `entities`, `hierarchy`, `errors?`): `Set`\<`string`\>

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:47

the entities a view includes: its names and patterns, and their children when childs (docs/info/VIEWS.md §3)

#### Parameters

##### view

[`View`](../interfaces/View.md)

##### entities

[`Entity`](../interfaces/Entity.md)[]

##### hierarchy

[`Entity`](../interfaces/Entity.md)[]

##### errors?

`string`[]

#### Returns

`Set`\<`string`\>

***

### resolve()

> **resolve**(`views`, `entities`, `hierarchy?`): `object`

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:40

entities: the loaded ones (concrete, with what they inherit); hierarchy: also the abstract ones with their extends
(a view can say something of an abstract entity for the ones that extend it)

#### Parameters

##### views

[`View`](../interfaces/View.md)[]

##### entities

[`Entity`](../interfaces/Entity.md)[]

##### hierarchy?

[`Entity`](../interfaces/Entity.md)[]

#### Returns

`object`

##### errors

> **errors**: `string`[]

##### views

> **views**: [`ResolvedView`](../interfaces/ResolvedView.md)[]

***

### withDefault()

> **withDefault**(`views?`): [`View`](../interfaces/View.md)[]

Defined in: packages/base/build/lib/schema/application/services/viewResolver.d.ts:45

the views with default (assumed when it isn't, and with the role owner when it has no roles)

#### Parameters

##### views?

[`View`](../interfaces/View.md)[]

#### Returns

[`View`](../interfaces/View.md)[]
