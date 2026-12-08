[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / DDLBuilderService

# Class: DDLBuilderService

Defined in: [packages/lib/src/lib/language/application/services/ddlBuilder.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/ddlBuilder.ts#L12)

## Constructors

### Constructor

> **new DDLBuilderService**(`schemaState`, `languages`, `stage`, `helper`, `scope?`): `DDLBuilderService`

Defined in: [packages/lib/src/lib/language/application/services/ddlBuilder.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/ddlBuilder.ts#L16)

#### Parameters

##### schemaState

[`SchemaState`](SchemaState.md)

##### languages

[`LanguagesService`](LanguagesService.md)

##### stage

`string`

##### helper

[`OrmH3lp`](OrmH3lp.md)

##### scope?

[`StageScope`](StageScope.md)

some sources or entities of the stage (docs/info/FEATURES.md §24, S1); without it, the whole stage

#### Returns

`DDLBuilderService`

## Properties

### stage

> `readonly` **stage**: `string`

Defined in: [packages/lib/src/lib/language/application/services/ddlBuilder.ts:18](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/ddlBuilder.ts#L18)

## Methods

### drop()

> **drop**(`mappings`): [`Query`](Query.md)[]

Defined in: [packages/lib/src/lib/language/application/services/ddlBuilder.ts:26](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/ddlBuilder.ts#L26)

#### Parameters

##### mappings

[`Mapping`](../interfaces/Mapping.md)[]

#### Returns

[`Query`](Query.md)[]

***

### sync()

> **sync**(`mappings`): [`Query`](Query.md)[]

Defined in: [packages/lib/src/lib/language/application/services/ddlBuilder.ts:52](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/ddlBuilder.ts#L52)

#### Parameters

##### mappings

[`Mapping`](../interfaces/Mapping.md)[]

#### Returns

[`Query`](Query.md)[]

***

### syncWithDatabase()

> **syncWithDatabase**(`database`): [`Query`](Query.md)[]

Defined in: [packages/lib/src/lib/language/application/services/ddlBuilder.ts:81](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/ddlBuilder.ts#L81)

The DDL that takes the databases (as fetch reads them) to the model — L19, L27, L20:
tables missing in the database are created (with their keys, FKs and indexes, as the usual sync does from a state
without them); in the existing tables, missing columns are added (or renamed from previousMapping), and columns
with another type, length or nullability are altered. Nothing that exists only in the database is dropped
(stage.fetch reports it).

#### Parameters

##### database

[`Mapping`](../interfaces/Mapping.md)[]

#### Returns

[`Query`](Query.md)[]

***

### syncWithDatabasePlan()

> **syncWithDatabasePlan**(`database`): `object`

Defined in: [packages/lib/src/lib/language/application/services/ddlBuilder.ts:91](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/ddlBuilder.ts#L91)

The DDL of syncWithDatabase and its undo (docs/info/MIGRATIONS.md): what takes the databases back to how they were —
the tables created are dropped, the columns added are dropped, the renamed ones get their name back, the altered
ones their type and nullability of the database. In the reverse order. What push writes in a column that the undo
drops doesn't come back.

#### Parameters

##### database

[`Mapping`](../interfaces/Mapping.md)[]

#### Returns

`object`

##### queries

> **queries**: [`Query`](Query.md)[]

##### undo

> **undo**: [`Query`](Query.md)[]

***

### truncate()

> **truncate**(`mappings`): [`Query`](Query.md)[]

Defined in: [packages/lib/src/lib/language/application/services/ddlBuilder.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/ddlBuilder.ts#L39)

#### Parameters

##### mappings

[`Mapping`](../interfaces/Mapping.md)[]

#### Returns

[`Query`](Query.md)[]
