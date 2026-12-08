[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / closestNames

# Function: closestNames()

> **closestNames**(`name`, `candidates`, `max?`): `string`[]

Defined in: packages/base/build/lib/shared/domain/suggest.d.ts:7

The names closest to one that doesn't exist: a typo (`nam` → `name`), another case (`areas` → `Areas`), a missing or
extra plural (`Area` → `Areas`), or a name that contains it (`type` → `areaType`). At most `max`, the closest first.

## Parameters

### name

`string`

### candidates

`string`[]

### max?

`number`

## Returns

`string`[]
