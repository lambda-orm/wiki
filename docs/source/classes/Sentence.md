[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Sentence

# Class: Sentence

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:61

## Extends

- `Operand`

## Constructors

### Constructor

> **new Sentence**(`pos`, `name`, `children`, `entity`, `alias`): `Sentence`

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:78

#### Parameters

##### pos

`Position`

##### name

`string`

##### children

`Operand`[]

##### entity

`string`

##### alias

`string`

#### Returns

`Sentence`

#### Overrides

`Operand.constructor`

## Properties

### action

> **action**: [`SentenceAction`](../enumerations/SentenceAction.md)

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:66

***

### alias

> **alias**: `string`

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:65

***

### children

> **children**: `Operand`[]

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:45

#### Inherited from

`Operand.children`

***

### columns

> **columns**: [`Property`](../interfaces/Property.md)[]

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:62

***

### constraints

> **constraints**: [`Constraint`](../interfaces/Constraint.md)[]

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:67

***

### contextRequired

> **contextRequired**: `Record`\<`string`, `string`\>

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:71

the values of the context a filter of the mapping or of the view needs: its variable and the filter (docs/info/CONTEXT.md)

***

### defaults

> **defaults**: [`Behavior`](../interfaces/Behavior.md)[]

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:69

***

### entity

> **entity**: `string`

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:64

***

### evaluator?

> `optional` **evaluator**: `IEvaluator`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:47

#### Inherited from

`Operand.evaluator`

***

### id?

> `optional` **id**: `string`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:49

#### Inherited from

`Operand.id`

***

### keyParams?

> `optional` **keyParams**: `Record`\<`string`, `string`\>

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:75

an update or a delete by key: each property of the primary key and the variable with its value (docs/info/DATA_EVENTS.md)

***

### keyValues?

> `optional` **keyValues**: `Record`\<`string`, `any`\>

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:77

an update or a delete by key with a literal (`p.id == 2`): each of those properties and its value (docs/info/VIEWS_AUTHORIZATION.md §5.1)

***

### name

> **name**: `any`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:43

#### Inherited from

`Operand.name`

***

### number?

> `optional` **number**: `number`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:48

#### Inherited from

`Operand.number`

***

### parameters

> **parameters**: `Parameter`[]

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:63

***

### pos

> `readonly` **pos**: `Position`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:42

#### Inherited from

`Operand.pos`

***

### returnType?

> `optional` **returnType**: `Type`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:46

#### Inherited from

`Operand.returnType`

***

### type

> `readonly` **type**: `OperandType`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:44

#### Inherited from

`Operand.type`

***

### values

> **values**: [`Behavior`](../interfaces/Behavior.md)[]

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:68

***

### viewCheck?

> `optional` **viewCheck**: [`ViewCheck`](../interfaces/ViewCheck.md)

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:73

a write in a view with a filter: the condition its values must meet (docs/info/CONTEXT.md §3)

## Methods

### eval()

> **eval**(`context`): `any`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:51

#### Parameters

##### context

`Context`

#### Returns

`any`

#### Inherited from

`Operand.eval`

***

### evalAsync()

> **evalAsync**(`context`): `Promise`\<`any`\>

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:52

#### Parameters

##### context

`Context`

#### Returns

`Promise`\<`any`\>

#### Inherited from

`Operand.evalAsync`

***

### getCompositeIncludes()

> **getCompositeIncludes**(): [`SentenceInclude`](SentenceInclude.md)[]

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:80

#### Returns

[`SentenceInclude`](SentenceInclude.md)[]

***

### getIncludes()

> **getIncludes**(): [`SentenceInclude`](SentenceInclude.md)[]

Defined in: packages/base/build/lib/sentence/domain/sentence.d.ts:79

#### Returns

[`SentenceInclude`](SentenceInclude.md)[]

***

### isAsync()

> **isAsync**(): `boolean`

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:53

#### Returns

`boolean`

#### Inherited from

`Operand.isAsync`

***

### solve()

> **solve**(`context`): `Promise`\<`any`\>

Defined in: node\_modules/.pnpm/3xpr@5.5.0/node\_modules/3xpr/shared/domain/operand.d.ts:54

#### Parameters

##### context

`Context`

#### Returns

`Promise`\<`any`\>

#### Inherited from

`Operand.solve`
