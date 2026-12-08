[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ObservabilityValidator

# Class: ObservabilityValidator

Defined in: packages/base/build/lib/schema/application/services/observabilityValidator.d.ts:20

Validates infrastructure.observability of a schema, including the 3xpr conditions of traces.rules.

## Constructors

### Constructor

> **new ObservabilityValidator**(`exp`): `ObservabilityValidator`

Defined in: packages/base/build/lib/schema/application/services/observabilityValidator.d.ts:22

#### Parameters

##### exp

`Expressions`

#### Returns

`ObservabilityValidator`

## Methods

### isSentenceRule()

> **isSentenceRule**(`condition`): `boolean`

Defined in: packages/base/build/lib/schema/application/services/observabilityValidator.d.ts:30

true when the condition uses only variables known before running the sentence

#### Parameters

##### condition

`string`

#### Returns

`boolean`

***

### validate()

> **validate**(`config?`): [`ObservabilityValidation`](../interfaces/ObservabilityValidation.md)

Defined in: packages/base/build/lib/schema/application/services/observabilityValidator.d.ts:23

#### Parameters

##### config?

[`ObservabilityConfig`](../interfaces/ObservabilityConfig.md)

#### Returns

[`ObservabilityValidation`](../interfaces/ObservabilityValidation.md)

***

### validateEntities()

> **validateEntities**(`entities?`): [`ObservabilityValidation`](../interfaces/ObservabilityValidation.md)

Defined in: packages/base/build/lib/schema/application/services/observabilityValidator.d.ts:25

observability.trace of the entities: a 3xpr condition with the variables of a trace rule

#### Parameters

##### entities?

[`Entity`](../interfaces/Entity.md)[]

#### Returns

[`ObservabilityValidation`](../interfaces/ObservabilityValidation.md)

***

### variables()

> **variables**(`condition`): `string`[]

Defined in: packages/base/build/lib/schema/application/services/observabilityValidator.d.ts:28

the root names of the variables a condition uses, without the ones of its arrow functions

#### Parameters

##### condition

`string`

#### Returns

`string`[]
