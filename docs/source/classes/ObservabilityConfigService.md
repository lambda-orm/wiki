[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ObservabilityConfigService

# Class: ObservabilityConfigService

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:45

The effective configuration: infrastructure.observability gives the values by default, and the standard OTEL_*
variables override them, as is usual in OpenTelemetry (the destination changes by environment without touching the
schema). Without observability nor OTEL_* variables λORM behaves as before: text to the console, no metrics, no traces.

## Constructors

### Constructor

> **new ObservabilityConfigService**(): `ObservabilityConfigService`

#### Returns

`ObservabilityConfigService`

## Methods

### resolve()

> **resolve**(`config?`, `env?`): [`ResolvedObservability`](../interfaces/ResolvedObservability.md)

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:46

#### Parameters

##### config?

[`ObservabilityConfig`](../interfaces/ObservabilityConfig.md)

##### env?

`Env`

#### Returns

[`ResolvedObservability`](../interfaces/ResolvedObservability.md)
