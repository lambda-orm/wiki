[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / RuleBasedSpanProcessorOptions

# Interface: RuleBasedSpanProcessorOptions

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:21](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L21)

## Properties

### maxAgeMs?

> `optional` **maxAgeMs**: `number`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:27](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L27)

the time an expression can wait for its decision (default 60000 ms)

***

### maxPendingRoots?

> `optional` **maxPendingRoots**: `number`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:25](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L25)

the expressions waiting for their decision; beyond them the oldest is dropped (default 1000)

***

### maxSpansPerRoot?

> `optional` **maxSpansPerRoot**: `number`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:23](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L23)

the spans kept for one expression; beyond them they are dropped (default 1000)
