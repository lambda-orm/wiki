[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Logger

# Class: Logger

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:45

The logger of λORM: it filters by level, redacts the secrets of the attributes and hands the records to its
adapters (console, file, OpenTelemetry, winston). An adapter that fails doesn't break the operation.

## Extended by

- [`ConsoleLogger`](ConsoleLogger.md)
- [`WinstonLogger`](WinstonLogger.md)

## Constructors

### Constructor

> **new Logger**(`adapters?`, `options?`): `Logger`

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:50

#### Parameters

##### adapters?

[`LogAdapter`](../interfaces/LogAdapter.md)[]

##### options?

[`LoggerOptions`](../interfaces/LoggerOptions.md)

#### Returns

`Logger`

## Methods

### close()

> **close**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:57

#### Returns

`Promise`\<`void`\>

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

***

### flush()

> **flush**(): `Promise`\<`void`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:56

#### Returns

`Promise`\<`void`\>

***

### isEnabled()

> **isEnabled**(`level`): `boolean`

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:51

#### Parameters

##### level

[`LogLevel`](../enumerations/LogLevel.md)

#### Returns

`boolean`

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

***

### redact()

> **redact**(`attributes`): `Record`\<`string`, `unknown`\>

Defined in: packages/base/build/lib/shared/domain/ports/logger.d.ts:58

#### Parameters

##### attributes

`Record`\<`string`, `unknown`\>

#### Returns

`Record`\<`string`, `unknown`\>
