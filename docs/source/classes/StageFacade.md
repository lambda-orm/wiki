[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / StageFacade

# Class: StageFacade

Defined in: [packages/lib/src/lib/stage/application/facade.ts:23](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L23)

## Constructors

### Constructor

> **new StageFacade**(`schemaState`, `expression`, `executor`, `languages`, `helper`): `StageFacade`

Defined in: [packages/lib/src/lib/stage/application/facade.ts:29](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L29)

#### Parameters

##### schemaState

[`SchemaState`](SchemaState.md)

##### expression

[`ExpressionFacade`](ExpressionFacade.md)

##### executor

[`Executor`](../interfaces/Executor.md)

##### languages

[`LanguagesService`](LanguagesService.md)

##### helper

[`OrmH3lp`](OrmH3lp.md)

#### Returns

`StageFacade`

## Properties

### events

> `readonly` **events**: `SchemaEventService`

Defined in: [packages/lib/src/lib/stage/application/facade.ts:27](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L27)

the events schema.change of the stage commands, and schema.file

## Accessors

### migrations

#### Get Signature

> **get** **migrations**(): [`MigrationService`](MigrationService.md)

Defined in: [packages/lib/src/lib/stage/application/facade.ts:64](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L64)

the history of the migrations (infrastructure.migrations, docs/info/MIGRATIONS.md)

##### Returns

[`MigrationService`](MigrationService.md)

## Methods

### delete()

> **delete**(`options?`): [`StageDelete`](StageDelete.md)

Defined in: [packages/lib/src/lib/stage/application/facade.ts:103](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L103)

Delete source entities related to the stage

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

#### Returns

[`StageDelete`](StageDelete.md)

***

### drop()

> **drop**(`options?`): [`StageActionDDL`](StageActionDDL.md)

Defined in: [packages/lib/src/lib/stage/application/facade.ts:83](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L83)

Drop source entities related to the stage

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

#### Returns

[`StageActionDDL`](StageActionDDL.md)

***

### exists()

> **exists**(`name`): `Promise`\<`boolean`\>

Defined in: [packages/lib/src/lib/stage/application/facade.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L45)

Check if the stage exists

#### Parameters

##### name

`string`

string

#### Returns

`Promise`\<`boolean`\>

***

### export()

> **export**(`options?`): [`StageExport`](StageExport.md)

Defined in: [packages/lib/src/lib/stage/application/facade.ts:113](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L113)

Export source entities related to the stage

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

#### Returns

[`StageExport`](StageExport.md)

***

### fetch()

> **fetch**(`options?`): `Promise`\<[`Mapping`](../interfaces/Mapping.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/facade.ts:145](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L145)

Compare the databases of the stage with the model (drift): per mapping, the entities that differ, each with its
`differences`; no entities when the database is in step with the model (L22)

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

#### Returns

`Promise`\<[`Mapping`](../interfaces/Mapping.md)[]\>

***

### import()

> **import**(`options?`): [`StageImport`](StageImport.md)

Defined in: [packages/lib/src/lib/stage/application/facade.ts:123](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L123)

Import data into source entities related to the stage

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

#### Returns

[`StageImport`](StageImport.md)

***

### incorporate()

> **incorporate**(`data`, `name`, `options?`): `Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/facade.ts:249](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L249)

Update and Push Schema and import data

#### Parameters

##### data

`any`

any|any[]

##### name

`string`

string

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

#### Returns

`Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

***

### introspect()

#### Call Signature

> **introspect**(`data`, `name`, `options`): `Promise`\<[`IntrospectPreview`](../interfaces/IntrospectPreview.md)\>

Defined in: [packages/lib/src/lib/stage/application/facade.ts:210](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L210)

Update the schema with the entities of the data and push them (docs/info/FEATURES.md §24, S8): the push is only of
the entities introspect creates or changes; `sources` says the source they go to (an entity the stage routes to
another one is an error); with `dryRun` it answers the schema, the rows and the plan, and writes nothing

##### Parameters

###### data

`any`

any|any[]

###### name

`string`

string

###### options

[`IntrospectOptions`](../interfaces/IntrospectOptions.md) & `object`

IntrospectOptions

##### Returns

`Promise`\<[`IntrospectPreview`](../interfaces/IntrospectPreview.md)\>

#### Call Signature

> **introspect**(`data`, `name`, `options?`): `Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/facade.ts:212](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L212)

Update the schema with the entities of the data and push them (docs/info/FEATURES.md §24, S8): the push is only of
the entities introspect creates or changes; `sources` says the source they go to (an entity the stage routes to
another one is an error); with `dryRun` it answers the schema, the rows and the plan, and writes nothing

##### Parameters

###### data

`any`

any|any[]

###### name

`string`

string

###### options?

[`IntrospectOptions`](../interfaces/IntrospectOptions.md)

IntrospectOptions

##### Returns

`Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

***

### migrate()

> **migrate**(`version`, `options?`): `Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/facade.ts:73](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L73)

Goes back to a version of the stage (docs/info/MIGRATIONS.md): the undo of the migrations after it, the newest first

#### Parameters

##### version

`string`

the version to go back to (yyMMddHHmmss, as migrate list shows it)

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions (allowDestructive: also the changes that can lose data)

#### Returns

`Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

***

### pull()

#### Call Signature

> **pull**(`options`): `Promise`\<[`Schema`](../interfaces/Schema.md)\>

Defined in: [packages/lib/src/lib/stage/application/facade.ts:165](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L165)

Pull the stage with the sources

##### Parameters

###### options

[`StagePullOptions`](../interfaces/StagePullOptions.md) & `object`

StagePullOptions

##### Returns

`Promise`\<[`Schema`](../interfaces/Schema.md)\>

#### Call Signature

> **pull**(`options?`): `Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/facade.ts:167](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L167)

Pull the stage with the sources

##### Parameters

###### options?

[`StagePullOptions`](../interfaces/StagePullOptions.md)

StagePullOptions

##### Returns

`Promise`\<[`ExecuteResult`](../interfaces/ExecuteResult.md)[]\>

***

### push()

> **push**(`options?`): [`StageActionDDL`](StageActionDDL.md)

Defined in: [packages/lib/src/lib/stage/application/facade.ts:55](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L55)

Push the stage with sources

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

#### Returns

[`StageActionDDL`](StageActionDDL.md)

***

### read()

> **read**(`options?`): `Promise`\<[`Mapping`](../interfaces/Mapping.md)[]\>

Defined in: [packages/lib/src/lib/stage/application/facade.ts:155](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L155)

Read the mappings of the stage's databases (every table and view, as the database has them)

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

#### Returns

`Promise`\<[`Mapping`](../interfaces/Mapping.md)[]\>

***

### seed()

> **seed**(`options?`): [`StageSeed`](StageSeed.md)

Defined in: [packages/lib/src/lib/stage/application/facade.ts:133](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L133)

Apply the seed of the stage (stages[].seed, docs/info/SEED.md): of each file, in order, the rows whose key is not in
the database yet; the ones that are there are left as they are

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

#### Returns

[`StageSeed`](StageSeed.md)

***

### truncate()

> **truncate**(`options?`): [`StageActionDDL`](StageActionDDL.md)

Defined in: [packages/lib/src/lib/stage/application/facade.ts:93](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/stage/application/facade.ts#L93)

Truncate source entities related to the stage

#### Parameters

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md)

QueryOptions

#### Returns

[`StageActionDDL`](StageActionDDL.md)
