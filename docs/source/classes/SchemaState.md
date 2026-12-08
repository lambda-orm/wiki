[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / SchemaState

# Class: SchemaState

Defined in: packages/base/build/lib/schema/application/state.d.ts:12

## Constructors

### Constructor

> **new SchemaState**(`source`, `domain`, `mapping`, `stage`, `view`, `routeService`, `facade`, `loadSchema`, `helper`, `fork?`, `functions?`): `SchemaState`

Defined in: packages/base/build/lib/schema/application/state.d.ts:31

#### Parameters

##### source

[`DataSourceConfigService`](DataSourceConfigService.md)

##### domain

[`DomainConfigService`](DomainConfigService.md)

##### mapping

[`MappingsConfigService`](MappingsConfigService.md)

##### stage

[`StageConfigService`](StageConfigService.md)

##### view

[`ViewsConfigService`](ViewsConfigService.md)

##### routeService

[`RouteService`](RouteService.md)

##### facade

[`SchemaFacade`](SchemaFacade.md)

##### loadSchema

[`LoadSchema`](LoadSchema.md)

##### helper

[`OrmBaseH3lp`](OrmBaseH3lp.md)

##### fork?

() => `SchemaState`

a new, empty state like this one (SchemaStateBuilder), for a copy

##### functions?

[`AppFunctionRegistry`](AppFunctionRegistry.md)

the functions of the projects (docs/info/APPLICATION.md); a copy doesn't have them

#### Returns

`SchemaState`

## Properties

### domain

> `readonly` **domain**: [`DomainConfigService`](DomainConfigService.md)

Defined in: packages/base/build/lib/schema/application/state.d.ts:14

***

### functions?

> `readonly` `optional` **functions**: [`AppFunctionRegistry`](AppFunctionRegistry.md)

Defined in: packages/base/build/lib/schema/application/state.d.ts:25

the functions of the projects (docs/info/APPLICATION.md); a copy doesn't have them

***

### mapping

> `readonly` **mapping**: [`MappingsConfigService`](MappingsConfigService.md)

Defined in: packages/base/build/lib/schema/application/state.d.ts:15

***

### originalSchema

> **originalSchema**: [`Schema`](../interfaces/Schema.md)

Defined in: packages/base/build/lib/schema/application/state.d.ts:27

***

### schema

> **schema**: [`Schema`](../interfaces/Schema.md)

Defined in: packages/base/build/lib/schema/application/state.d.ts:26

***

### schemaPath?

> `optional` **schemaPath**: `string`

Defined in: packages/base/build/lib/schema/application/state.d.ts:28

***

### source

> `readonly` **source**: [`DataSourceConfigService`](DataSourceConfigService.md)

Defined in: packages/base/build/lib/schema/application/state.d.ts:13

***

### stage

> `readonly` **stage**: [`StageConfigService`](StageConfigService.md)

Defined in: packages/base/build/lib/schema/application/state.d.ts:16

***

### view

> `readonly` **view**: [`ViewsConfigService`](ViewsConfigService.md)

Defined in: packages/base/build/lib/schema/application/state.d.ts:17

## Methods

### copy()

> **copy**(`schema`): `Promise`\<`SchemaState`\>

Defined in: packages/base/build/lib/schema/application/state.d.ts:59

another state with a schema (a preview of introspect or pull), without its file: this one doesn't change

#### Parameters

##### schema

[`Schema`](../interfaces/Schema.md)

#### Returns

`Promise`\<`SchemaState`\>

***

### evalSourceRule()

> **evalSourceRule**(`rule`, `info`): `boolean`

Defined in: packages/base/build/lib/schema/application/state.d.ts:70

#### Parameters

##### rule

[`SourceRule`](../interfaces/SourceRule.md)

##### info

[`SentenceInfo`](../interfaces/SentenceInfo.md)

#### Returns

`boolean`

***

### forView()

> **forView**(`name`): `SchemaState` \| `undefined`

Defined in: packages/base/build/lib/schema/application/state.d.ts:87

This state as a view sees it (docs/info/VIEWS.md §2): its domain and its mappings are the ones of the view, the rest is
this one. Undefined for a view that changes nothing (the state itself serves it).

#### Parameters

##### name

`string`

#### Returns

`SchemaState` \| `undefined`

***

### getSchemaDomain()

> **getSchemaDomain**(`view?`): [`DomainSchema`](../interfaces/DomainSchema.md)

Defined in: packages/base/build/lib/schema/application/state.d.ts:89

the domain, or the one of a view: without what it excludes, with its new and masked properties (docs/info/VIEWS.md)

#### Parameters

##### view?

`string`

#### Returns

[`DomainSchema`](../interfaces/DomainSchema.md)

***

### getSchemaEntities()

> **getSchemaEntities**(`view?`): [`Entity`](../interfaces/Entity.md)[]

Defined in: packages/base/build/lib/schema/application/state.d.ts:90

#### Parameters

##### view?

`string`

#### Returns

[`Entity`](../interfaces/Entity.md)[]

***

### getSchemaEntity()

> **getSchemaEntity**(`entity`, `view?`): [`Entity`](../interfaces/Entity.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/state.d.ts:91

#### Parameters

##### entity

`string`

##### view?

`string`

#### Returns

[`Entity`](../interfaces/Entity.md) \| `undefined`

***

### getSchemaEntityMapping()

> **getSchemaEntityMapping**(`mapping`, `entity`): [`EntityMapping`](../interfaces/EntityMapping.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/state.d.ts:96

#### Parameters

##### mapping

`string`

##### entity

`string`

#### Returns

[`EntityMapping`](../interfaces/EntityMapping.md) \| `undefined`

***

### getSchemaEnum()

> **getSchemaEnum**(`_enum`): [`Enum`](../interfaces/Enum.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/state.d.ts:93

#### Parameters

##### \_enum

`string`

#### Returns

[`Enum`](../interfaces/Enum.md) \| `undefined`

***

### getSchemaEnums()

> **getSchemaEnums**(): [`Enum`](../interfaces/Enum.md)[]

Defined in: packages/base/build/lib/schema/application/state.d.ts:92

#### Returns

[`Enum`](../interfaces/Enum.md)[]

***

### getSchemaMapping()

> **getSchemaMapping**(`mapping`): [`Mapping`](../interfaces/Mapping.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/state.d.ts:95

#### Parameters

##### mapping

`string`

#### Returns

[`Mapping`](../interfaces/Mapping.md) \| `undefined`

***

### getSchemaMappings()

> **getSchemaMappings**(): [`Mapping`](../interfaces/Mapping.md)[]

Defined in: packages/base/build/lib/schema/application/state.d.ts:94

#### Returns

[`Mapping`](../interfaces/Mapping.md)[]

***

### getSchemaSource()

> **getSchemaSource**(`source`): `object`

Defined in: packages/base/build/lib/schema/application/state.d.ts:76

#### Parameters

##### source

`string`

#### Returns

`object`

##### dialect

> **dialect**: `string`

##### name

> **name**: `string`

***

### getSchemaSources()

> **getSchemaSources**(): `object`[]

Defined in: packages/base/build/lib/schema/application/state.d.ts:72

#### Returns

`object`[]

***

### getSchemaStage()

> **getSchemaStage**(`stage`): [`Stage`](../interfaces/Stage.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/state.d.ts:98

#### Parameters

##### stage

`string`

#### Returns

[`Stage`](../interfaces/Stage.md) \| `undefined`

***

### getSchemaStages()

> **getSchemaStages**(): [`Stage`](../interfaces/Stage.md)[]

Defined in: packages/base/build/lib/schema/application/state.d.ts:97

#### Returns

[`Stage`](../interfaces/Stage.md)[]

***

### getSchemaVersion()

> **getSchemaVersion**(): `object`

Defined in: packages/base/build/lib/schema/application/state.d.ts:80

#### Returns

`object`

##### version

> **version**: `string`

***

### getSchemaViewRoles()

> **getSchemaViewRoles**(): [`ViewRoles`](../interfaces/ViewRoles.md)[]

Defined in: packages/base/build/lib/schema/application/state.d.ts:106

The views with their roles (V4): for each view, the full name of each role (`view.role`), or the name of the view
when it has no roles; the view default always with `default.owner`. Who builds the roles of a user (`<view>.*`,
`<schema>.*`) or says `default` ≡ `default.owner` reads it from here instead of comparing prefixes.

#### Returns

[`ViewRoles`](../interfaces/ViewRoles.md)[]

***

### getSchemaViews()

> **getSchemaViews**(): `string`[]

Defined in: packages/base/build/lib/schema/application/state.d.ts:100

what a query can name in options.view: each view.role, and each view without roles (docs/info/VIEWS_AUTHORIZATION.md §2)

#### Returns

`string`[]

***

### getSource()

> **getSource**(`info`, `stage?`): `string`

Defined in: packages/base/build/lib/schema/application/state.d.ts:71

#### Parameters

##### info

[`SentenceInfo`](../interfaces/SentenceInfo.md)

##### stage?

`string`

#### Returns

`string`

***

### initialize()

> **initialize**(`args`): `Promise`\<[`Schema`](../interfaces/Schema.md)\>

Defined in: packages/base/build/lib/schema/application/state.d.ts:36

#### Parameters

##### args

[`InitializeSchemaArgs`](../interfaces/InitializeSchemaArgs.md)

#### Returns

`Promise`\<[`Schema`](../interfaces/Schema.md)\>

***

### introspect()

> **introspect**(`data`, `name`): `Promise`\<[`SchemaData`](../interfaces/SchemaData.md)\>

Defined in: packages/base/build/lib/schema/application/state.d.ts:49

#### Parameters

##### data

`any`

##### name

`string`

#### Returns

`Promise`\<[`SchemaData`](../interfaces/SchemaData.md)\>

***

### introspectPreview()

> **introspectPreview**(`data`, `name`): `object`

Defined in: packages/base/build/lib/schema/application/state.d.ts:54

the schema introspect would leave and the rows it would import, on a copy: neither the schema, nor its file, nor
the data given change (docs/info/FEATURES.md §24, S8)

#### Parameters

##### data

`any`

##### name

`string`

#### Returns

`object`

##### data

> **data**: [`SchemaData`](../interfaces/SchemaData.md)

##### schema

> **schema**: [`Schema`](../interfaces/Schema.md)

***

### load()

> **load**(`source`, `projectsFrom?`): `Promise`\<[`Schema`](../interfaces/Schema.md)\>

Defined in: packages/base/build/lib/schema/application/state.d.ts:41

#### Parameters

##### source

the schema's file (or its folder, or a URL) or the schema

`string` | [`Schema`](../interfaces/Schema.md)

##### projectsFrom?

`string`

with a schema given as an object: the file its projects' files are relative to (it isn't its file)

#### Returns

`Promise`\<[`Schema`](../interfaces/Schema.md)\>

***

### match()

> **match**(`mappings`, `options?`, `write?`): `Promise`\<`void`\>

Defined in: packages/base/build/lib/schema/application/state.d.ts:64

updates the model with the mappings read; with `write` false it doesn't write the schema's file: whoever calls
writes `originalSchema` (C8 of the source view)

#### Parameters

##### mappings

[`Mapping`](../interfaces/Mapping.md)[]

##### options?

[`MatchOptions`](../interfaces/MatchOptions.md)

##### write?

`boolean`

#### Returns

`Promise`\<`void`\>

***

### matchPreview()

> **matchPreview**(`mappings`, `options?`): [`Schema`](../interfaces/Schema.md)

Defined in: packages/base/build/lib/schema/application/state.d.ts:69

the schema match would leave (as pull writes it in the schema's file), on a copy: neither the file nor the model
change (docs/info/FEATURES.md §24, S7)

#### Parameters

##### mappings

[`Mapping`](../interfaces/Mapping.md)[]

##### options?

[`MatchOptions`](../interfaces/MatchOptions.md)

#### Returns

[`Schema`](../interfaces/Schema.md)

***

### writeProject()

> **writeProject**(`project`): `Promise`\<[`Schema`](../interfaces/Schema.md)\>

Defined in: packages/base/build/lib/schema/application/state.d.ts:46

Writes a project (docs/info/APPLICATION.md): in its file, or in the schema when it is written there; the schema
loaded is updated.

#### Parameters

##### project

[`AppProject`](../interfaces/AppProject.md)

#### Returns

`Promise`\<[`Schema`](../interfaces/Schema.md)\>
