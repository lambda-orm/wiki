[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ObservabilityExporterConfig

# Interface: ObservabilityExporterConfig

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:374

The default exporter of the three signals. There are no headers: they carry tokens and a "${VAR}" is solved when the
schema is loaded (a gateway shows the loaded schema), so they are read only from OTEL_EXPORTER_OTLP_HEADERS.

## Properties

### endpoint?

> `optional` **endpoint**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:377

***

### protocol?

> `optional` **protocol**: [`OtlpProtocol`](../type-aliases/OtlpProtocol.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:376

***

### type?

> `optional` **type**: [`ObservabilityExporterType`](../type-aliases/ObservabilityExporterType.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:375
