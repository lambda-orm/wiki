[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / StageSeed

# Class: StageSeed

Defined in: [packages/lib/src/lib/stage/application/useCases/seed.ts:19](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/seed.ts#L19)

The seed of a stage (docs/info/SEED.md): its files (stages[].seed, as the ones of stage export, relative to the schema),
in order; of each entity, only the rows whose key (the primary one, or the unique one when the rows don't bring it)
is not in the database yet, written as stage import writes them (relations, the ids of the stage). Run it again and
it inserts nothing.

## Constructors

### Constructor

> **new StageSeed**(`schemaState`, `importer`, `expression`, `options`, `helper`): `StageSeed`

Defined in: [packages/lib/src/lib/stage/application/useCases/seed.ts:21](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/seed.ts#L21)

#### Parameters

##### schemaState

[`SchemaState`](SchemaState.md)

##### importer

[`StageImport`](StageImport.md)

##### expression

[`ExpressionFacade`](ExpressionFacade.md)

##### options

[`QueryOptions`](../interfaces/QueryOptions.md)

##### helper

[`OrmH3lp`](OrmH3lp.md)

#### Returns

`StageSeed`

## Methods

### execute()

> **execute**(): `Promise`\<[`SeedResult`](../interfaces/SeedResult.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/useCases/seed.ts:34](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/seed.ts#L34)

#### Returns

`Promise`\<[`SeedResult`](../interfaces/SeedResult.md)[]\>

***

### files()

> **files**(): `string`[]

Defined in: [packages/lib/src/lib/stage/application/useCases/seed.ts:28](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/useCases/seed.ts#L28)

the files of the seed of the stage, as paths

#### Returns

`string`[]
