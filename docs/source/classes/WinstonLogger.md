[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / WinstonLogger

# Class: WinstonLogger

Defined in: packages/base/build/lib/shared/infrastructure/winstonLogger.d.ts:3

The logger of before with winston: console, error.log and combined.log.

## Extends

- [`Logger`](Logger.md)

## Constructors

### Constructor

> **new WinstonLogger**(`options?`): `WinstonLogger`

Defined in: packages/base/build/lib/shared/infrastructure/winstonLogger.d.ts:4

#### Parameters

##### options?

[`LoggerOptions`](../interfaces/LoggerOptions.md)

#### Returns

`WinstonLogger`

#### Overrides

[`Logger`](Logger.md).[`constructor`](Logger.md#constructor)

## Methods

### close()

> **close**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:57

#### Returns

`Promise`\<`void`\>

#### Inherited from

[`Logger`](Logger.md).[`close`](Logger.md#close)

***

### event()

> **event**(`name`, `attributes?`, `level?`): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:55

a record with a name, such as "schema.change", and its attributes

#### Parameters

##### name

`string`

##### attributes?

`Record`\<`string`, `unknown`\>

##### level?

[`LogLevel`](../enumerations/LogLevel.md)

#### Returns

`Promise`\<`void`\>

#### Inherited from

[`Logger`](Logger.md).[`event`](Logger.md#event)

***

### flush()

> **flush**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:56

#### Returns

`Promise`\<`void`\>

#### Inherited from

[`Logger`](Logger.md).[`flush`](Logger.md#flush)

***

### isEnabled()

> **isEnabled**(`level`): `boolean`

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:51

#### Parameters

##### level

[`LogLevel`](../enumerations/LogLevel.md)

#### Returns

`boolean`

#### Inherited from

[`Logger`](Logger.md).[`isEnabled`](Logger.md#isenabled)

***

### log()

> **log**(`message`, `level?`): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:53

compatible with the logger of before: a text, an Error, an object or a date

#### Parameters

##### message

`any`

##### level?

[`LogLevel`](../enumerations/LogLevel.md)

#### Returns

`Promise`\<`void`\>

#### Inherited from

[`Logger`](Logger.md).[`log`](Logger.md#log)

***

### redact()

> **redact**(`attributes`): `Record`\<`string`, `unknown`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:58

#### Parameters

##### attributes

`Record`\<`string`, `unknown`\>

#### Returns

`Record`\<`string`, `unknown`\>

#### Inherited from

[`Logger`](Logger.md).[`redact`](Logger.md#redact)
