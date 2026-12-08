[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ViewSentenceFacade

# Class: ViewSentenceFacade

Defined in: [packages/lib/src/lib/sentence/application/viewSentenceFacade.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/viewSentenceFacade.ts#L13)

The sentences of each view (docs/info/VIEWS.md §2): an expression is compiled against the domain of its view, by a
SentenceFacade of that view (its own operands and caches), made the first time the view is used and again when the
schema is reloaded. A view that changes nothing (default without entities) is compiled by this one, as always.

## Extends

- [`SentenceFacade`](SentenceFacade.md)

## Constructors

### Constructor

> **new ViewSentenceFacade**(`schemaState`, `operandFacade`, `expressions`, `cache`, `serializer`, `helper`, `create`): `ViewSentenceFacade`

Defined in: [packages/lib/src/lib/sentence/application/viewSentenceFacade.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/viewSentenceFacade.ts#L16)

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

##### create

(`state`) => [`SentenceFacade`](SentenceFacade.md)

#### Returns

`ViewSentenceFacade`

#### Overrides

[`SentenceFacade`](SentenceFacade.md).[`constructor`](SentenceFacade.md#constructor)

## Methods

### build()

> **build**(`expression`, `view`, `stage`): [`Sentence`](Sentence.md)

Defined in: [packages/lib/src/lib/sentence/application/viewSentenceFacade.ts:21](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/viewSentenceFacade.ts#L21)

#### Parameters

##### expression

`string`

##### view

[`ViewConfigService`](ViewConfigService.md)

##### stage

`string`

#### Returns

[`Sentence`](Sentence.md)

#### Overrides

[`SentenceFacade`](SentenceFacade.md).[`build`](SentenceFacade.md#build)

***

### constraints()

> **constraints**(`expression`, `view?`): [`MetadataConstraint`](../interfaces/MetadataConstraint.md)

Defined in: [packages/lib/src/lib/sentence/application/viewSentenceFacade.ts:26](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/viewSentenceFacade.ts#L26)

#### Parameters

##### expression

`string`

##### view?

`string`

#### Returns

[`MetadataConstraint`](../interfaces/MetadataConstraint.md)

#### Overrides

[`SentenceFacade`](SentenceFacade.md).[`constraints`](SentenceFacade.md#constraints)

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

#### Inherited from

[`SentenceFacade`](SentenceFacade.md).[`getSource`](SentenceFacade.md#getsource)

***

### metadata()

> **metadata**(`expression`, `view?`): [`Metadata`](../interfaces/Metadata.md)

Defined in: [packages/lib/src/lib/sentence/application/viewSentenceFacade.ts:31](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/viewSentenceFacade.ts#L31)

#### Parameters

##### expression

`string`

##### view?

`string`

#### Returns

[`Metadata`](../interfaces/Metadata.md)

#### Overrides

[`SentenceFacade`](SentenceFacade.md).[`metadata`](SentenceFacade.md#metadata)

***

### model()

> **model**(`expression`, `view?`): [`MetadataModel`](../interfaces/MetadataModel.md)[]

Defined in: [packages/lib/src/lib/sentence/application/viewSentenceFacade.ts:36](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/viewSentenceFacade.ts#L36)

#### Parameters

##### expression

`string`

##### view?

`string`

#### Returns

[`MetadataModel`](../interfaces/MetadataModel.md)[]

#### Overrides

[`SentenceFacade`](SentenceFacade.md).[`model`](SentenceFacade.md#model)

***

### parameters()

> **parameters**(`expression`, `view?`): [`MetadataParameter`](../interfaces/MetadataParameter.md)[]

Defined in: [packages/lib/src/lib/sentence/application/viewSentenceFacade.ts:41](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/sentence/application/viewSentenceFacade.ts#L41)

#### Parameters

##### expression

`string`

##### view?

`string`

#### Returns

[`MetadataParameter`](../interfaces/MetadataParameter.md)[]

#### Overrides

[`SentenceFacade`](SentenceFacade.md).[`parameters`](SentenceFacade.md#parameters)
