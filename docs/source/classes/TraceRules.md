[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / TraceRules

# Class: TraceRules

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts:57](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts#L57)

## Constructors

### Constructor

> **new TraceRules**(`rules`, `exp`, `warn?`, `entities?`): `TraceRules`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts:63](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts#L63)

#### Parameters

##### rules

[`TraceRule`](../interfaces/TraceRule.md)[]

##### exp

`Expressions`

##### warn?

(`message`) => `void`

##### entities?

`Record`\<`string`, `string`\> = `{}`

#### Returns

`TraceRules`

## Accessors

### empty

#### Get Signature

> **get** **empty**(): `boolean`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts:70](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts#L70)

##### Returns

`boolean`

## Methods

### after()

> **after**(`from`, `variables`): [`TraceDecision`](../interfaces/TraceDecision.md)

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts:95](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts#L95)

#### Parameters

##### from

`number`

##### variables

[`TraceSentenceVariables`](../interfaces/TraceSentenceVariables.md) & [`TraceResultVariables`](../interfaces/TraceResultVariables.md)

#### Returns

[`TraceDecision`](../interfaces/TraceDecision.md)

***

### before()

> **before**(`sentence`): [`TracePreDecision`](../type-aliases/TracePreDecision.md)

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts:74](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/traceRules.ts#L74)

#### Parameters

##### sentence

[`TraceSentenceVariables`](../interfaces/TraceSentenceVariables.md)

#### Returns

[`TracePreDecision`](../type-aliases/TracePreDecision.md)
