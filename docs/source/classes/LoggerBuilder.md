[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / LoggerBuilder

# Class: LoggerBuilder

Defined in: packages/base/build/lib/shared/infrastructure/loggerBuilder.d.ts:9

## Constructors

### Constructor

> **new LoggerBuilder**(): `LoggerBuilder`

#### Returns

`LoggerBuilder`

## Methods

### build()

> **build**(`config?`, `options?`): [`Logger`](Logger.md)

Defined in: packages/base/build/lib/shared/infrastructure/loggerBuilder.d.ts:14

build() and build('winston') work as before. With the logs of infrastructure.observability (better, the
resolved ones of ObservabilityConfigService, where OTEL_* override) it builds the logger with its adapters.

#### Parameters

##### config?

`string` | [`LogsConfig`](../interfaces/LogsConfig.md)

##### options?

[`LoggerBuildOptions`](../interfaces/LoggerBuildOptions.md)

#### Returns

[`Logger`](Logger.md)
