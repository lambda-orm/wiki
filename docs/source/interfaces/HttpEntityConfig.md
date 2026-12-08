[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / HttpEntityConfig

# Interface: HttpEntityConfig

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:167

How an entity is reached on a REST API (docs/info/HTTP_SOURCE.md): what differs from the convention, where mapping is the
route (/invoices): GET /invoices, GET /invoices/{id}, POST /invoices, PATCH /invoices/{id}, DELETE /invoices/{id}

## Properties

### delete?

> `optional` **delete**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:173

***

### filters?

> `optional` **filters**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:177

the properties the API filters by as parameters (?status=paid); the others are filtered in memory

***

### get?

> `optional` **get**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:170

***

### insert?

> `optional` **insert**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:171

***

### items?

> `optional` **items**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:175

where the rows are in the answer of a list: 'data.items' (an array, or data, or items, by default)

***

### list?

> `optional` **list**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:169

another list: 'GET /v2/invoices/search'

***

### update?

> `optional` **update**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:172
