[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ViewValidator

# Class: ViewValidator

Defined in: packages/base/build/lib/schema/application/services/viewValidator.d.ts:9

The views of a schema as written, checked when it is loaded (docs/info/VIEWS.md §10, docs/info/VIEWS_AUTHORIZATION.md §11): the
entities and properties they include exist, a new property has its readExp and a valid type, the readExp, the filters
and the expressions of the roles compile on the properties of the entity. What a view or a role names (patterns,
childs, extends) is checked when it is resolved (ViewResolver).

## Constructors

### Constructor

> **new ViewValidator**(`exp`): `ViewValidator`

Defined in: packages/base/build/lib/schema/application/services/viewValidator.d.ts:11

#### Parameters

##### exp

`Expressions`

#### Returns

`ViewValidator`

## Methods

### validate()

> **validate**(`views?`, `entities?`): `string`[]

Defined in: packages/base/build/lib/schema/application/services/viewValidator.d.ts:12

#### Parameters

##### views?

[`View`](../interfaces/View.md)[]

##### entities?

[`Entity`](../interfaces/Entity.md)[]

#### Returns

`string`[]
