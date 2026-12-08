[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / TracePreDecision

# Type Alias: TracePreDecision

> **TracePreDecision** = \{ `kind`: `"decided"`; `record`: `boolean`; `rule`: `number`; \} \| \{ `from`: `number`; `kind`: `"pending"`; \}

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts:31](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts#L31)

Before running: off (no spans: no rule can be met, or the first one met says record: false), decided (the first one
met uses only the sentence) or pending (a rule that needs the result comes first: the spans are kept until the end).
