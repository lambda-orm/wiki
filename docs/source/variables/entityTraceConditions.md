[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / entityTraceConditions

# Variable: entityTraceConditions()

> `const` **entityTraceConditions**: (`entities?`) => `Record`\<`string`, `string`\>

Defined in: packages/base/build/lib/schema/application/services/observabilityValidator.d.ts:42

The trace condition of each entity (observability.trace), the one of the entity it extends when it has none: what
decides, per entity, which expressions are traced

## Parameters

### entities?

[`Entity`](../interfaces/Entity.md)[]

## Returns

`Record`\<`string`, `string`\>
