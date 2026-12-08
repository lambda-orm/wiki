[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / DmlBuilder

# Interface: DmlBuilder

Defined in: [packages/lib/src/lib/language/domain/ports/DmlBuilder.ts:4](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/ports/DmlBuilder.ts#L4)

## Properties

### sanitize?

> `optional` **sanitize**: `boolean`

Defined in: [packages/lib/src/lib/language/domain/ports/DmlBuilder.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/ports/DmlBuilder.ts#L6)

true: the constants go as "?", for the text of a span (db.query.text) without the values written in the expression

## Methods

### build()

> **build**(`sentence`): [`Query`](../classes/Query.md)

Defined in: [packages/lib/src/lib/language/domain/ports/DmlBuilder.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/ports/DmlBuilder.ts#L7)

#### Parameters

##### sentence

[`Sentence`](../classes/Sentence.md)

#### Returns

[`Query`](../classes/Query.md)

***

### buildExpression()

> **buildExpression**(`operand`): `string`

Defined in: [packages/lib/src/lib/language/domain/ports/DmlBuilder.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/language/domain/ports/DmlBuilder.ts#L9)

an expression without an entity, in the language of the dialect (the tests of a dialect function)

#### Parameters

##### operand

`Operand`

#### Returns

`string`
