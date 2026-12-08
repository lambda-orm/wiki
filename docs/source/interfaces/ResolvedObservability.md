[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ResolvedObservability

# Interface: ResolvedObservability

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:13

## Properties

### exporter

> **exporter**: [`ResolvedExporter`](ResolvedExporter.md)

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:16

***

### logs

> **logs**: `object`

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:17

#### adapters

> **adapters**: [`LogAdapterConfig`](LogAdapterConfig.md)[]

#### level

> **level**: [`LogLevelName`](../type-aliases/LogLevelName.md)

***

### metrics

> **metrics**: `object`

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:21

#### enabled

> **enabled**: `boolean`

#### entityAttribute

> **entityAttribute**: `boolean`

#### exporters

> **exporters**: [`MetricExporterConfig`](MetricExporterConfig.md)[]

#### histogramBuckets

> **histogramBuckets**: `number`[]

***

### resource

> **resource**: `Record`\<`string`, `string` \| `number` \| `boolean`\>

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:15

***

### sdkDisabled

> **sdkDisabled**: `boolean`

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:37

OTEL_SDK_DISABLED=true: λORM doesn't start an SDK nor sends anything to OpenTelemetry

***

### serviceName

> **serviceName**: `string`

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:14

***

### traces

> **traces**: `object`

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:27

#### enabled

> **enabled**: `boolean`

#### queryText

> **queryText**: [`QueryTextMode`](../type-aliases/QueryTextMode.md)

#### rules

> **rules**: [`TraceRule`](TraceRule.md)[]

#### sampler

> **sampler**: `object`

##### sampler.parentBased

> **parentBased**: `boolean`

##### sampler.ratio

> **ratio**: `number`
