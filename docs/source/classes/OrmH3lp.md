[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / OrmH3lp

# Class: OrmH3lp

Defined in: [packages/lib/src/lib/shared/infrastructure/helper.ts:27](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/helper.ts#L27)

## Extends

- [`OrmBaseH3lp`](OrmBaseH3lp.md)

## Constructors

### Constructor

> **new OrmH3lp**(`h3lp`, `logger`): `OrmH3lp`

Defined in: [packages/lib/src/lib/shared/infrastructure/helper.ts:33](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/helper.ts#L33)

#### Parameters

##### h3lp

`H3lp`

##### logger

[`Logger`](Logger.md)

#### Returns

`OrmH3lp`

#### Overrides

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`constructor`](OrmBaseH3lp.md#constructor)

## Properties

### array

> `readonly` **array**: `IArrayHelper`

Defined in: node\_modules/.pnpm/h3lp@5.0.0/node\_modules/h3lp/application/h3lp.d.ts:10

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`array`](OrmBaseH3lp.md#array)

***

### crypto

> **crypto**: [`CryptoHelper`](CryptoHelper.md)

Defined in: [packages/lib/src/lib/shared/infrastructure/helper.ts:28](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/helper.ts#L28)

***

### expression

> **expression**: `ExpressionHelper`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/infrastructure/helper.d.ts:5

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`expression`](OrmBaseH3lp.md#expression)

***

### expressions?

> `optional` **expressions**: `Expressions`

Defined in: [packages/lib/src/lib/shared/infrastructure/helper.ts:32](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/helper.ts#L32)

the 3xpr of this Orm, with its functions: what a source without a query language evaluates in memory with

***

### fs

> `readonly` **fs**: `IFsHelper`

Defined in: node\_modules/.pnpm/h3lp@5.0.0/node\_modules/h3lp/application/h3lp.d.ts:5

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`fs`](OrmBaseH3lp.md#fs)

***

### http

> `readonly` **http**: `IHttpHelper`

Defined in: node\_modules/.pnpm/h3lp@5.0.0/node\_modules/h3lp/application/h3lp.d.ts:6

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`http`](OrmBaseH3lp.md#http)

***

### logger

> **logger**: [`Logger`](Logger.md)

Defined in: packages/base/build/lib/shared/infrastructure/helper.d.ts:39

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`logger`](OrmBaseH3lp.md#logger)

***

### obj

> `readonly` **obj**: `IObjectHelper`

Defined in: node\_modules/.pnpm/h3lp@5.0.0/node\_modules/h3lp/application/h3lp.d.ts:7

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`obj`](OrmBaseH3lp.md#obj)

***

### operand

> **operand**: `OperandHelper`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/infrastructure/helper.d.ts:6

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`operand`](OrmBaseH3lp.md#operand)

***

### query

> **query**: [`QueryHelper`](QueryHelper.md)

Defined in: packages/base/build/lib/shared/infrastructure/helper.d.ts:42

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`query`](OrmBaseH3lp.md#query)

***

### schema

> **schema**: [`SchemaHelper`](SchemaHelper.md)

Defined in: packages/base/build/lib/shared/infrastructure/helper.d.ts:40

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`schema`](OrmBaseH3lp.md#schema)

***

### str

> `readonly` **str**: `IStringHelper`

Defined in: node\_modules/.pnpm/h3lp@5.0.0/node\_modules/h3lp/application/h3lp.d.ts:8

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`str`](OrmBaseH3lp.md#str)

***

### telemetry

> **telemetry**: [`Telemetry`](Telemetry.md)

Defined in: [packages/lib/src/lib/shared/infrastructure/helper.ts:30](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/helper.ts#L30)

the spans and metrics of this Orm (disabled until the schema configures them)

***

### test

> `readonly` **test**: `ITestHelper`

Defined in: node\_modules/.pnpm/h3lp@5.0.0/node\_modules/h3lp/application/h3lp.d.ts:9

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`test`](OrmBaseH3lp.md#test)

***

### utils

> `readonly` **utils**: `IUtils`

Defined in: node\_modules/.pnpm/h3lp@5.0.0/node\_modules/h3lp/application/h3lp.d.ts:3

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`utils`](OrmBaseH3lp.md#utils)

***

### uuid

> **uuid**: [`UUIDWrapper`](UUIDWrapper.md)

Defined in: packages/base/build/lib/shared/infrastructure/helper.d.ts:43

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`uuid`](OrmBaseH3lp.md#uuid)

***

### val

> `readonly` **val**: `IValidator`

Defined in: node\_modules/.pnpm/h3lp@5.0.0/node\_modules/h3lp/application/h3lp.d.ts:4

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`val`](OrmBaseH3lp.md#val)

***

### yaml

> **yaml**: [`YamlWrapper`](YamlWrapper.md)

Defined in: packages/base/build/lib/shared/infrastructure/helper.d.ts:41

#### Inherited from

[`OrmBaseH3lp`](OrmBaseH3lp.md).[`yaml`](OrmBaseH3lp.md#yaml)
