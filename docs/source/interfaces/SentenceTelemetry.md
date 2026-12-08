[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / SentenceTelemetry

# Interface: SentenceTelemetry

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:37](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L37)

what a span or a metric needs of a sentence (a Query of λORM)

## Properties

### action

> **action**: `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L39)

***

### category

> **category**: `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:40](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L40)

***

### dialect

> **dialect**: `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:42](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L42)

***

### entity

> **entity**: `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:38](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L38)

***

### includes?

> `optional` **includes**: `object`[]

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:47](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L47)

#### query

> **query**: `SentenceTelemetry`

***

### sanitized?

> `optional` **sanitized**: `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:46](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L46)

the sentence with its constants as parameters, when it was built (queryText: sanitized)

***

### sentence

> **sentence**: `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:44](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L44)

***

### source

> **source**: `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:43](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L43)

***

### type?

> `optional` **type**: `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:41](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L41)
