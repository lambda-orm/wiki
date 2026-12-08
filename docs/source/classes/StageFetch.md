[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / StageFetch

# Class: StageFetch

Defined in: [packages/lib/src/lib/stage/application/useCases/fetch.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/fetch.ts#L7)

## Constructors

### Constructor

> **new StageFetch**(`executor`, `schemaState`, `languages`, `helper`, `options`, `scope?`): `StageFetch`

Defined in: [packages/lib/src/lib/stage/application/useCases/fetch.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/fetch.ts#L9)

#### Parameters

##### executor

[`Executor`](../interfaces/Executor.md)

##### schemaState

[`SchemaState`](SchemaState.md)

##### languages

[`LanguagesService`](LanguagesService.md)

##### helper

[`SchemaHelper`](SchemaHelper.md)

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

##### scope?

[`StageScope`](StageScope.md)

#### Returns

`StageFetch`

## Methods

### differences()

> **differences**(): `Promise`\<[`Mapping`](../interfaces/Mapping.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/useCases/fetch.ts:61](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/fetch.ts#L61)

The database compared with the model (L22): per mapping, only the entities that differ — present in one side only,
or with different columns (name, type, length, required), primary key, FKs, unique key or indexes (S10: by their
columns, whatever their names). Empty entities: in step. Each entity carries `differences` (what differs,
readable) and is the database's version (or the model's, when the table is missing). On MongoDB, the fields of the
documents the model doesn't have.

#### Returns

`Promise`\<[`Mapping`](../interfaces/Mapping.md)[]\>

***

### execute()

> **execute**(): `Promise`\<[`Mapping`](../interfaces/Mapping.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/useCases/fetch.ts:23](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/fetch.ts#L23)

#### Returns

`Promise`\<[`Mapping`](../interfaces/Mapping.md)[]\>
