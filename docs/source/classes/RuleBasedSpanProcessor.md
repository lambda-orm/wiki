[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / RuleBasedSpanProcessor

# Class: RuleBasedSpanProcessor

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:49](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L49)

Applies the decision of the trace rules of λORM (docs/info/OBSERVABILITY.md §7.2): each lambdaorm.execute and its
descendants are kept until it ends, and go to the next processor only if its attribute lambdaorm.trace.record is not
false. A lambdaorm.transaction goes if one of its expressions goes. The other spans (of the caller, of other
libraries) go on as they are. It reads the decision from the span, not from a schema: one processor serves several.

## Implements

- [`NextSpanProcessor`](../interfaces/NextSpanProcessor.md)

## Constructors

### Constructor

> **new RuleBasedSpanProcessor**(`next`, `options?`): `RuleBasedSpanProcessor`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:61](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L61)

#### Parameters

##### next

[`NextSpanProcessor`](../interfaces/NextSpanProcessor.md)

##### options?

[`RuleBasedSpanProcessorOptions`](../interfaces/RuleBasedSpanProcessorOptions.md) = `{}`

#### Returns

`RuleBasedSpanProcessor`

## Properties

### dropped

> **dropped**: `number` = `0`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:59](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L59)

the spans dropped by the limits (not the ones a rule discarded)

## Methods

### forceFlush()

> **forceFlush**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:132](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L132)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`NextSpanProcessor`](../interfaces/NextSpanProcessor.md).[`forceFlush`](../interfaces/NextSpanProcessor.md#forceflush)

***

### onEnd()

> **onEnd**(`span`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:92](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L92)

#### Parameters

##### span

[`ProcessedSpan`](../interfaces/ProcessedSpan.md)

#### Returns

`void`

#### Implementation of

[`NextSpanProcessor`](../interfaces/NextSpanProcessor.md).[`onEnd`](../interfaces/NextSpanProcessor.md#onend)

***

### onEnding()

> **onEnding**(`span`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:88](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L88)

#### Parameters

##### span

`any`

#### Returns

`void`

#### Implementation of

[`NextSpanProcessor`](../interfaces/NextSpanProcessor.md).[`onEnding`](../interfaces/NextSpanProcessor.md#onending)

***

### onStart()

> **onStart**(`span`, `parentContext`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:67](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L67)

#### Parameters

##### span

[`ProcessedSpan`](../interfaces/ProcessedSpan.md)

##### parentContext

`Context`

#### Returns

`void`

#### Implementation of

[`NextSpanProcessor`](../interfaces/NextSpanProcessor.md).[`onStart`](../interfaces/NextSpanProcessor.md#onstart)

***

### shutdown()

> **shutdown**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:136](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L136)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`NextSpanProcessor`](../interfaces/NextSpanProcessor.md).[`shutdown`](../interfaces/NextSpanProcessor.md#shutdown)
