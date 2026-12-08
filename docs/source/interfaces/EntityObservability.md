[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / EntityObservability

# Interface: EntityObservability

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:99

The observability of an entity (docs/info/OBSERVABILITY.md §7.2)

## Properties

### trace?

> `optional` **trace**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:106

Which of its expressions are traced: a 3xpr condition on the data of the context (the variables of the trace
rules: entity, action, write, durationMs, error, user…), as the condition of a source of a stage. With it, it
decides for this entity instead of traces.rules: met, the trace is kept; not met, it isn't ('false': never).
An entity without it takes the one of the entity it extends.
