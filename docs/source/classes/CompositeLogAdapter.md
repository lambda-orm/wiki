[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / CompositeLogAdapter

# Class: CompositeLogAdapter

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/compositeLogAdapter.d.ts:3

Hands each record to several adapters; one that fails doesn't stop the others.

## Implements

- [`LogAdapter`](../interfaces/LogAdapter.md)

## Constructors

### Constructor

> **new CompositeLogAdapter**(`adapters`, `level?`): `CompositeLogAdapter`

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/compositeLogAdapter.d.ts:6

#### Parameters

##### adapters

[`LogAdapter`](../interfaces/LogAdapter.md)[]

##### level?

[`LogLevel`](../enumerations/LogLevel.md)

#### Returns

`CompositeLogAdapter`

## Properties

### level?

> `readonly` `optional` **level**: [`LogLevel`](../enumerations/LogLevel.md)

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/compositeLogAdapter.d.ts:5

the adapter's own minimum level, above the logger's

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`level`](../interfaces/LogAdapter.md#level)

## Methods

### close()

> **close**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/compositeLogAdapter.d.ts:9

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`close`](../interfaces/LogAdapter.md#close)

***

### flush()

> **flush**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/compositeLogAdapter.d.ts:8

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`flush`](../interfaces/LogAdapter.md#flush)

***

### write()

> **write**(`record`): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/infrastructure/logAdapters/compositeLogAdapter.d.ts:7

#### Parameters

##### record

[`LogRecord`](../interfaces/LogRecord.md)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`LogAdapter`](../interfaces/LogAdapter.md).[`write`](../interfaces/LogAdapter.md#write)
