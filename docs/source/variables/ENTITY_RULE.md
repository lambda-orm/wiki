[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ENTITY\_RULE

# Variable: ENTITY\_RULE

> `const` **ENTITY\_RULE**: `-2` = `-2`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts:55](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts#L55)

traces.rules of infrastructure.observability: 3xpr conditions evaluated in order, the first one met decides, as the
sources of a stage. Without rules every expression is traced. A rule that fails to evaluate is not met.

An entity with observability.trace (or the entity it extends) decides for its expressions instead: its condition is
its only rule, met it keeps the trace and not met it doesn't. The rule of an entity is told by its index:
ENTITY_RULE (-2).
