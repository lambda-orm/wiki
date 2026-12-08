[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / IFileSchemaService

# Interface: IFileSchemaService

Defined in: packages/base/build/lib/schema/domain/ports/fileSchemaService.d.ts:2

## Methods

### read()

> **read**(`source`): `Promise`\<[`SchemaInfo`](SchemaInfo.md) \| `null`\>

Defined in: packages/base/build/lib/schema/domain/ports/fileSchemaService.d.ts:3

#### Parameters

##### source

`string`

#### Returns

`Promise`\<[`SchemaInfo`](SchemaInfo.md) \| `null`\>

***

### readProject()

> **readProject**(`file`, `schemaPath?`): `Promise`\<[`AppProject`](AppProject.md)\>

Defined in: packages/base/build/lib/schema/domain/ports/fileSchemaService.d.ts:6

the file of a project (docs/info/APPLICATION.md): relative to the schema's file, absolute or a URL

#### Parameters

##### file

`string`

##### schemaPath?

`string`

#### Returns

`Promise`\<[`AppProject`](AppProject.md)\>

***

### write()

> **write**(`schema`, `fullPath`): `Promise`\<`void`\>

Defined in: packages/base/build/lib/schema/domain/ports/fileSchemaService.d.ts:4

#### Parameters

##### schema

[`Schema`](Schema.md)

##### fullPath

`string`

#### Returns

`Promise`\<`void`\>

***

### writeProject()

> **writeProject**(`project`, `file`, `schemaPath?`): `Promise`\<`void`\>

Defined in: packages/base/build/lib/schema/domain/ports/fileSchemaService.d.ts:7

#### Parameters

##### project

[`AppProject`](AppProject.md)

##### file

`string`

##### schemaPath?

`string`

#### Returns

`Promise`\<`void`\>
