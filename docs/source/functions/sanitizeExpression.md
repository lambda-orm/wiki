[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / sanitizeExpression

# Function: sanitizeExpression()

> **sanitizeExpression**(`expression`): `string`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/sanitizer.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/sanitizer.ts#L6)

Replaces the literals of a λORM expression (strings and numbers) by "?", so its text can go in a span without the
values written in it: Customers.filter(p => p.email == "x@y.com") → Customers.filter(p => p.email == ?).
Identifiers with digits (p.col1) and environment variables ($VAR) stay.

## Parameters

### expression

`string`

## Returns

`string`
