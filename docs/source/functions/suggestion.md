[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / suggestion

# Function: suggestion()

> **suggestion**(`name`, `candidates`, `owner?`, `listUpTo?`): `string`

Defined in: packages/base/build/lib/shared/domain/suggest.d.ts:12

What to add to "x not found": `; did you mean name?`, or, with no close name and few candidates, the ones there are
(`; Areas has: code, name, …`). Empty when there is nothing useful to say.

## Parameters

### name

`string`

### candidates

`string`[]

### owner?

`string`

### listUpTo?

`number`

## Returns

`string`
