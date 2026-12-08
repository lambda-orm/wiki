[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / LoadSchema

# Class: LoadSchema

Defined in: packages/base/build/lib/schema/application/useCases/load.d.ts:11

## Constructors

### Constructor

> **new LoadSchema**(`source`, `domain`, `mapping`, `stage`, `view`, `helper`, `observability?`, `views?`, `functions?`): `LoadSchema`

Defined in: packages/base/build/lib/schema/application/useCases/load.d.ts:22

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

##### helper

[`OrmBaseH3lp`](OrmBaseH3lp.md)

##### observability?

[`ObservabilityValidator`](ObservabilityValidator.md)

##### views?

[`ViewValidator`](ViewValidator.md)

##### functions?

[`AppFunctionRegistry`](AppFunctionRegistry.md)

the functions of the projects: registered in 3xpr before the validators compile expressions that may call them

#### Returns

`LoadSchema`

## Methods

### load()

> **load**(`source`, `original?`): [`Schema`](../interfaces/Schema.md)

Defined in: packages/base/build/lib/schema/application/useCases/load.d.ts:26

original: the entities as written (with the abstract ones, which the loaded domain doesn't keep), for the views

#### Parameters

##### source

[`Schema`](../interfaces/Schema.md)

##### original?

[`Entity`](../interfaces/Entity.md)[]

#### Returns

[`Schema`](../interfaces/Schema.md)
