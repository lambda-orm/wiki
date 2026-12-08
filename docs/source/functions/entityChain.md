[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / entityChain

# Function: entityChain()

> **entityChain**\<`T`\>(`name`, `byName`): `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:452

The entities an entity inherits from, the farthest first, each once, and the entity itself at the end (the order of
its inherited properties: L51). A cycle stops at the entity already seen.

## Type Parameters

### T

`T` *extends* `object`

## Parameters

### name

`string`

### byName

`Map`\<`string`, `T`\>

## Returns

`string`[]
