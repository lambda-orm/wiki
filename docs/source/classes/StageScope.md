[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / StageScope

# Class: StageScope

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L8)

What a stage command acts on (docs/info/FEATURES.md §24, S1): `QueryOptions.sources` (sources of the stage) and
`QueryOptions.entities` (entities of the model; for a table the model doesn't have, its name). Without them, the whole
stage. Out of the scope means not read and not changed, with its orm_state as it was.

## Constructors

### Constructor

> **new StageScope**(`schemaState`, `helper`, `stage`, `options?`, `history?`): `StageScope`

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L16)

#### Parameters

##### schemaState

[`SchemaState`](SchemaState.md)

##### helper

[`SchemaHelper`](SchemaHelper.md)

##### stage

`string`

##### options?

[`QueryOptions`](../interfaces/QueryOptions.md) = `{}`

##### history?

`boolean` = `false`

push: the table of the history of the migrations (infrastructure.migrations) is in every scope, so
that a push of a source records its migration in the one history of the stage

#### Returns

`StageScope`

## Properties

### entities?

> `readonly` `optional` **entities**: `string`[]

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L10)

***

### sources?

> `readonly` `optional` **sources**: `string`[]

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L9)

***

### stage

> `readonly` **stage**: `string`

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:18](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L18)

## Accessors

### scoped

#### Get Signature

> **get** **scoped**(): `boolean`

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:30](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L30)

whether the command is limited to some sources or entities

##### Returns

`boolean`

## Methods

### covers()

> **covers**(`entity`): `boolean`

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:58](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L58)

whether an entity of the model, wherever it lives, is in the scope

#### Parameters

##### entity

`string`

#### Returns

`boolean`

***

### hasSource()

> **hasSource**(`source`): `boolean`

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L45)

whether the command visits this source

#### Parameters

##### source

`string`

#### Returns

`boolean`

***

### includes()

> **includes**(`source`, `entity`): `boolean`

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:51](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L51)

whether an entity of the model that lives in this source is in the scope

#### Parameters

##### source

`string`

##### entity

`string`

#### Returns

`boolean`

***

### includesTable()

> **includesTable**(`source`, `table`, `model?`): `boolean`

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:68](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L68)

whether a table read from the database of a source is in the scope: by the entity of the model mapped to it, or by
its own name and the name λORM gives it when the model doesn't have it

#### Parameters

##### source

`string`

##### table

[`EntityMapping`](../interfaces/EntityMapping.md)

##### model?

[`EntityMapping`](../interfaces/EntityMapping.md)

#### Returns

`boolean`

***

### merge()

> **merge**(`previous`, `current`): [`Mapping`](../interfaces/Mapping.md)[]

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:79](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L79)

The orm_state of the stage after a scoped command: the entities of the scope as `current` has them (absent when
`current` doesn't have them), the others as `previous` had them

#### Parameters

##### previous

[`Mapping`](../interfaces/Mapping.md)[]

##### current

[`Mapping`](../interfaces/Mapping.md)[]

#### Returns

[`Mapping`](../interfaces/Mapping.md)[]

***

### sourceOf()

> **sourceOf**(`entity`): `string` \| `undefined`

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:35](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L35)

the source of the stage where an entity lives (the first one whose condition matches, as in DML)

#### Parameters

##### entity

`string`

#### Returns

`string` \| `undefined`

***

### without()

> **without**(`previous`): [`Mapping`](../interfaces/Mapping.md)[]

Defined in: [packages/lib/src/lib/language/application/services/stageScope.ts:108](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/application/services/stageScope.ts#L108)

the orm_state after a scoped drop: the entities of the scope leave it

#### Parameters

##### previous

[`Mapping`](../interfaces/Mapping.md)[]

#### Returns

[`Mapping`](../interfaces/Mapping.md)[]
