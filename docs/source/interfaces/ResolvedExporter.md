[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ResolvedExporter

# Interface: ResolvedExporter

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:6

## Properties

### endpoint?

> `optional` **endpoint**: `string`

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:9

***

### headers

> **headers**: `Record`\<`string`, `string`\>

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:11

only from OTEL_EXPORTER_OTLP_HEADERS; never written to a schema or a log

***

### protocol

> **protocol**: [`OtlpProtocol`](../type-aliases/OtlpProtocol.md)

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:8

***

### type

> **type**: [`ObservabilityExporterType`](../type-aliases/ObservabilityExporterType.md)

Defined in: packages/base/build/lib/schema/application/services/observabilityConfigService.d.ts:7
