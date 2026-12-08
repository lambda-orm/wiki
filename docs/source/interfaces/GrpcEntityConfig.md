[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / GrpcEntityConfig

# Interface: GrpcEntityConfig

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:184

How an entity is reached on a gRPC API (docs/info/GRPC_SOURCE.md): what differs from the convention (Google's AIP), where
mapping is the resource in plural (Invoices): ListInvoices, GetInvoice, CreateInvoice, UpdateInvoice and
DeleteInvoice of the connection's service

## Properties

### body?

> `optional` **body**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:200

the field of the request of a write that carries the resource ('invoice', by default); '' sends it as the request

***

### delete?

> `optional` **delete**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:194

***

### filters?

> `optional` **filters**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:198

the fields of the request of the list the API filters by; the others are filtered in memory

***

### get?

> `optional` **get**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:191

***

### insert?

> `optional` **insert**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:192

***

### items?

> `optional` **items**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:196

where the rows are in the answer of a list: 'invoices' (the first list of the answer, by default)

***

### list?

> `optional` **list**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:190

another method: 'SearchInvoices'

***

### service?

> `optional` **service**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:186

its service, when it isn't the connection's: 'billing.v1.InvoiceService'

***

### singular?

> `optional` **singular**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:188

the resource in singular (Invoice): the mapping without its plural, by default

***

### update?

> `optional` **update**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:193
