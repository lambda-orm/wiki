[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / SchemaStateBuilder

# Class: SchemaStateBuilder

Defined in: packages/base/build/lib/schema/infrastructure/stateBuilder.d.ts:4

## Constructors

### Constructor

> **new SchemaStateBuilder**(`exp`, `facade`, `helper`): `SchemaStateBuilder`

Defined in: packages/base/build/lib/schema/infrastructure/stateBuilder.d.ts:8

#### Parameters

##### exp

`Expressions`

##### facade

[`SchemaFacade`](SchemaFacade.md)

##### helper

[`OrmBaseH3lp`](OrmBaseH3lp.md)

#### Returns

`SchemaStateBuilder`

## Methods

### build()

> **build**(`functions?`): [`SchemaState`](SchemaState.md)

Defined in: packages/base/build/lib/schema/infrastructure/stateBuilder.d.ts:13

#### Parameters

##### functions?

[`AppFunctionRegistry`](AppFunctionRegistry.md)

the registry of the functions of the projects in this 3xpr; a copy of a state (a preview) doesn't
register them: it would replace the ones of its original

#### Returns

[`SchemaState`](SchemaState.md)
