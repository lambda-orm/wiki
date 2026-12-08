[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Connection

# Interface: Connection

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:5](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L5)

## Properties

### cnx

> **cnx**: `any`

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L7)

***

### id

> **id**: `string`

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L6)

***

### inTransaction

> **inTransaction**: `boolean`

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L9)

***

### maxChunkSizeIdsOnSelect

> **maxChunkSizeIdsOnSelect**: `number`

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:11](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L11)

***

### maxChunkSizeOnBulkInsert

> **maxChunkSizeOnBulkInsert**: `number`

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L12)

***

### maxChunkSizeOnSelect

> **maxChunkSizeOnSelect**: `number`

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L10)

***

### pool

> **pool**: `any`

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L8)

## Accessors

### config

#### Get Signature

> **get** **config**(): [`ConnectionConfig`](ConnectionConfig.md)

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L13)

##### Returns

[`ConnectionConfig`](ConnectionConfig.md)

## Methods

### addFk()

> **addFk**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:57](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L57)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### addPk()

> **addPk**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:55](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L55)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### addProperty()

> **addProperty**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:54](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L54)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### addUk()

> **addUk**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:56](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L56)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### alterProperty()

> **alterProperty**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:53](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L53)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### beginTransaction()

> **beginTransaction**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:44](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L44)

#### Returns

`Promise`\<`void`\>

***

### bulkDelete()

> **bulkDelete**(`_mapping`, `_dialect`, `_query`, `_array`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:33](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L33)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### \_dialect

[`DialectService`](DialectService.md)

##### \_query

[`Query`](../classes/Query.md)

##### \_array

`any`[]

#### Returns

`Promise`\<`number`\>

***

### bulkInsert()

> **bulkInsert**(`mapping`, `dialect`, `query`, `array`, `context?`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:28](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L28)

context: the one of who runs it (QueryOptions.context), for a source whose requests carry it (Http forward)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### array

`any`[]

##### context?

`Record`\<`string`, `any`\>

#### Returns

`Promise`\<`any`[]\>

***

### bulkMerge()

> **bulkMerge**(`mapping`, `dialect`, `query`, `array`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:35](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L35)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### array

`any`[]

#### Returns

`Promise`\<`any`[]\>

***

### bulkUpdate()

> **bulkUpdate**(`_mapping`, `_dialect`, `_query`, `_array`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:31](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L31)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### \_dialect

[`DialectService`](DialectService.md)

##### \_query

[`Query`](../classes/Query.md)

##### \_array

`any`[]

#### Returns

`Promise`\<`number`\>

***

### commit()

> **commit**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L45)

#### Returns

`Promise`\<`void`\>

***

### createEntity()

> **createEntity**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:49](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L49)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### createFk()

> **createFk**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:51](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L51)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### createIndex()

> **createIndex**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:52](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L52)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### createSequence()

> **createSequence**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:50](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L50)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### currentSchema()?

> `optional` **currentSchema**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`string` \| `undefined`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:67](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L67)

the schema of the database it reads: optional, a connection without it (an adapter of its own) says none

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`string` \| `undefined`\>

***

### delete()

> **delete**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:32](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L32)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`number`\>

***

### dropEntity()

> **dropEntity**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:59](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L59)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### dropFk()

> **dropFk**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:63](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L63)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### dropIndex()

> **dropIndex**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:64](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L64)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### dropPk()

> **dropPk**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:61](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L61)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### dropProperty()

> **dropProperty**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:60](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L60)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### dropSequence()

> **dropSequence**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:58](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L58)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### dropUk()

> **dropUk**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:62](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L62)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### end()

> **end**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L14)

#### Returns

`Promise`\<`void`\>

***

### evaluate()

> **evaluate**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:41](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L41)

the value of an expression without an entity (the selectExpression of the dialect, docs/info/APPLICATION.md): what
the tests of a dialect function run

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### execute()

> **execute**(`query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:36](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L36)

#### Parameters

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### executeDDL()

> **executeDDL**(`query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:42](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L42)

#### Parameters

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### executeSentence()

> **executeSentence**(`sentence`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:43](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L43)

#### Parameters

##### sentence

`any`

#### Returns

`Promise`\<`any`\>

***

### foreignKeys()

> **foreignKeys**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:72](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L72)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### indexes()

> **indexes**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:75](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L75)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### insert()

> **insert**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:25](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L25)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### insertConditional()

> **insertConditional**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:26](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L26)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### merge()

> **merge**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:34](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L34)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### objects()

> **objects**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:65](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L65)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### partitions()

> **partitions**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:70](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L70)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### primaryKeys()

> **primaryKeys**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:73](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L73)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### rollback()

> **rollback**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:46](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L46)

#### Returns

`Promise`\<`void`\>

***

### select()

> **select**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:18](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L18)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### selectStream()?

> `optional` **selectStream**(`mapping`, `dialect`, `query`, `data`, `batchSize`): `AsyncIterable`\<`any`[]\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:24](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L24)

the rows of a read in batches of at most batchSize, with a cursor of the database (PF9 of
docs/roadmap/PERFORMANCE.md): the memory of a batch, not of the whole result. Stopping the iteration closes the
cursor. Without one, the adapter reads everything and gives it in batches

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

##### batchSize

`number`

#### Returns

`AsyncIterable`\<`any`[]\>

***

### sequences()

> **sequences**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:71](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L71)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### tables()

> **tables**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:68](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L68)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### truncateEntity()

> **truncateEntity**(`_mapping`, `query`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:48](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L48)

#### Parameters

##### \_mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### query

[`Query`](../classes/Query.md)

#### Returns

`Promise`\<`any`\>

***

### uniqueKeys()

> **uniqueKeys**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:74](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L74)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### update()

> **update**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:29](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L29)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`number`\>

***

### upsert()

> **upsert**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:30](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L30)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### views()

> **views**(`mapping`, `dialect`, `query`, `data`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:69](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L69)

#### Parameters

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

##### query

[`Query`](../classes/Query.md)

##### data

[`Data`](../classes/Data.md)

#### Returns

`Promise`\<`any`\>

***

### writeDate()

> **writeDate**(`value`, `mapping`, `dialect`): `any`

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:15](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L15)

#### Parameters

##### value

`any`

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

#### Returns

`any`

***

### writeTime()

> **writeTime**(`value`, `mapping`, `dialect`): `any`

Defined in: [packages/lib/src/lib/connection/domain/ports/connection.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/connection/domain/ports/connection.ts#L16)

#### Parameters

##### value

`any`

##### mapping

[`MappingConfigService`](../classes/MappingConfigService.md)

##### dialect

[`DialectService`](DialectService.md)

#### Returns

`any`
