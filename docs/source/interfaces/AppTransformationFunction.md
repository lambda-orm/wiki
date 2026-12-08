[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppTransformationFunction

# Interface: AppTransformationFunction

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:585

Rows of an entity as rows of another (an abstract one, without a mapping), inside a query: Crm.User2Person(Users) is
Users.map(body). Its body is the projection of a row: user => { firstname: user.username, … }

## Extends

- [`AppFunction`](AppFunction.md)

## Properties

### body

> **body**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:587

***

### description?

> `optional` **description**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:504

#### Inherited from

[`AppFunction`](AppFunction.md).[`description`](AppFunction.md#description)

***

### deterministic?

> `optional` **deterministic**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:563

the same arguments give the same result (metadata: λORM never folds a call into a constant while compiling)

#### Inherited from

[`AppFunction`](AppFunction.md).[`deterministic`](AppFunction.md#deterministic)

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:502

#### Inherited from

[`AppFunction`](AppFunction.md).[`name`](AppFunction.md#name)

***

### signature

> **signature**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:561

[namespace.]name(param:type, …):type: the name it is called by (geo.distance; distance, global, without a namespace)

#### Inherited from

[`AppFunction`](AppFunction.md).[`signature`](AppFunction.md#signature)

***

### tests

> **tests**: [`AppFunctionTest`](AppFunctionTest.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:565

at least one: a function is blocked until its tests pass

#### Inherited from

[`AppFunction`](AppFunction.md).[`tests`](AppFunction.md#tests)

***

### type

> **type**: `"transformationFunction"`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:586

#### Overrides

[`AppFunction`](AppFunction.md).[`type`](AppFunction.md#type)
