[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / SentenceFacade

# Class: SentenceFacade

Defined in: [packages/lib/src/lib/sentence/application/facade.ts:18](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/facade.ts#L18)

## Extended by

- [`ViewSentenceFacade`](ViewSentenceFacade.md)

## Constructors

### Constructor

> **new SentenceFacade**(`schemaState`, `operandFacade`, `expressions`, `cache`, `serializer`, `helper`): `SentenceFacade`

Defined in: [packages/lib/src/lib/sentence/application/facade.ts:27](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/facade.ts#L27)

#### Parameters

##### schemaState

[`SchemaState`](SchemaState.md)

##### operandFacade

[`OperandFacade`](OperandFacade.md)

##### expressions

`Expressions`

##### cache

`ICache`\<`string`, `string`\>

##### serializer

[`SentenceSerializer`](../interfaces/SentenceSerializer.md)

##### helper

[`OrmH3lp`](OrmH3lp.md)

#### Returns

`SentenceFacade`

## Methods

### build()

> **build**(`expression`, `view`, `stage`): [`Sentence`](Sentence.md)

Defined in: [packages/lib/src/lib/sentence/application/facade.ts:44](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/facade.ts#L44)

#### Parameters

##### expression

`string`

##### view

[`ViewConfigService`](ViewConfigService.md)

##### stage

`string`

#### Returns

[`Sentence`](Sentence.md)

***

### constraints()

> **constraints**(`expression`, `_view?`): [`MetadataConstraint`](../interfaces/MetadataConstraint.md)

Defined in: [packages/lib/src/lib/sentence/application/facade.ts:49](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/facade.ts#L49)

#### Parameters

##### expression

`string`

##### \_view?

`string`

#### Returns

[`MetadataConstraint`](../interfaces/MetadataConstraint.md)

***

### getSource()

> **getSource**(`sentence`, `stage`): [`Source`](../interfaces/Source.md)

Defined in: [packages/lib/src/lib/sentence/application/facade.ts:68](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/facade.ts#L68)

#### Parameters

##### sentence

[`Sentence`](Sentence.md)

##### stage

`string`

#### Returns

[`Source`](../interfaces/Source.md)

***

### metadata()

> **metadata**(`expression`, `_view?`): [`Metadata`](../interfaces/Metadata.md)

Defined in: [packages/lib/src/lib/sentence/application/facade.ts:54](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/facade.ts#L54)

#### Parameters

##### expression

`string`

##### \_view?

`string`

#### Returns

[`Metadata`](../interfaces/Metadata.md)

***

### model()

> **model**(`expression`, `_view?`): [`MetadataModel`](../interfaces/MetadataModel.md)[]

Defined in: [packages/lib/src/lib/sentence/application/facade.ts:59](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/facade.ts#L59)

#### Parameters

##### expression

`string`

##### \_view?

`string`

#### Returns

[`MetadataModel`](../interfaces/MetadataModel.md)[]

***

### parameters()

> **parameters**(`expression`, `_view?`): [`MetadataParameter`](../interfaces/MetadataParameter.md)[]

Defined in: [packages/lib/src/lib/sentence/application/facade.ts:64](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/facade.ts#L64)

#### Parameters

##### expression

`string`

##### \_view?

`string`

#### Returns

[`MetadataParameter`](../interfaces/MetadataParameter.md)[]
