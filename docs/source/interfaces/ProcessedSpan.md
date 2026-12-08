[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ProcessedSpan

# Interface: ProcessedSpan

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:4](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L4)

what the processor reads of a span (structural: the types of the SDK are an optional dependency)

## Properties

### attributes

> `readonly` **attributes**: `Attributes`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L6)

***

### instrumentationScope?

> `readonly` `optional` **instrumentationScope**: `object`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L8)

#### name

> **name**: `string`

***

### name

> `readonly` **name**: `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L5)

***

### parentSpanContext?

> `readonly` `optional` **parentSpanContext**: `SpanContext`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L7)

## Methods

### spanContext()

> **spanContext**(): `SpanContext`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L9)

#### Returns

`SpanContext`
