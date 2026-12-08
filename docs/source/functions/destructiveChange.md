[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / destructiveChange

# Function: destructiveChange()

> **destructiveChange**(`model`, `database`): `string` \| `undefined`

Defined in: [packages/lib/src/lib/language/application/services/columnType.ts:112](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/columnType.ts#L112)

Whether taking a column of the database to the type of the model can lose data (docs/info/MIGRATIONS.md): a type that
isn't wider (decimal to integer, text to dateTime) or a shorter text. Answers why, or undefined.

## Parameters

### model

[`PropertyMapping`](../interfaces/PropertyMapping.md)

### database

[`PropertyMapping`](../interfaces/PropertyMapping.md)

## Returns

`string` \| `undefined`
