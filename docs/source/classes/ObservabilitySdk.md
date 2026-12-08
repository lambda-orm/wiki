[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ObservabilitySdk

# Class: ObservabilitySdk

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/sdk.ts:34](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/sdk.ts#L34)

The OpenTelemetry SDK that λORM starts when the configuration asks for it and nobody registered one before (a
gateway, or an application with its own SDK, registers it first and λORM uses it). Once per process: each Orm that
starts it takes a reference, and the last one that releases it shuts it down. The SDK packages are optional peer
dependencies: they are loaded only here, and a missing one is a clear warning, without that signal.
λORM doesn't listen to SIGTERM (it would take away the default exit of Node): the application calls shutdown().

## Properties

### signals

> `readonly` **signals**: `Signal`[] = `[]`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/sdk.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/sdk.ts#L39)

***

### warnings

> `readonly` **warnings**: `string`[] = `[]`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/sdk.ts:40](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/sdk.ts#L40)

## Accessors

### started

#### Get Signature

> **get** `static` **started**(): `ObservabilitySdk` \| `undefined`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/sdk.ts:87](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/sdk.ts#L87)

##### Returns

`ObservabilitySdk` \| `undefined`

## Methods

### collectMetrics()

> `static` **collectMetrics**(): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/sdk.ts:95](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/sdk.ts#L95)

the metrics as the SDK has them (ResourceMetrics of @opentelemetry/sdk-metrics), when the metrics exporter
prometheus is configured: for whoever renders them with others (a gateway that adds those of several workers)

#### Returns

`Promise`\<`any`\>

***

### prometheusMetrics()

> `static` **prometheusMetrics**(): `Promise`\<`string` \| `undefined`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/sdk.ts:103](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/sdk.ts#L103)

the metrics in the text format of Prometheus, when the metrics exporter prometheus is configured

#### Returns

`Promise`\<`string` \| `undefined`\>

***

### release()

> `static` **release**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/sdk.ts:69](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/sdk.ts#L69)

releases a reference; the last one shuts the SDK down (flushing what is pending)

#### Returns

`Promise`\<`void`\>

***

### shutdown()

> `static` **shutdown**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/sdk.ts:78](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/sdk.ts#L78)

shuts the SDK down whatever its references: for the application, when the process ends

#### Returns

`Promise`\<`void`\>

***

### start()

> `static` **start**(`config`, `warn?`): `Promise`\<`ObservabilitySdk` \| `undefined`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/sdk.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/sdk.ts#L45)

starts the SDK (or takes a reference to the one already started); undefined when there is nothing to start

#### Parameters

##### config

[`ResolvedObservability`](../interfaces/ResolvedObservability.md)

##### warn?

(`message`) => `void`

#### Returns

`Promise`\<`ObservabilitySdk` \| `undefined`\>
