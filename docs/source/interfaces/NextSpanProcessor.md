[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / NextSpanProcessor

# Interface: NextSpanProcessor

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L13)

the next processor of the SDK (a BatchSpanProcessor)

## Methods

### forceFlush()

> **forceFlush**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:17](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L17)

#### Returns

`Promise`\<`void`\>

***

### onEnd()

> **onEnd**(`span`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L16)

#### Parameters

##### span

`any`

#### Returns

`void`

***

### onEnding()?

> `optional` **onEnding**(`span`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:15](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L15)

#### Parameters

##### span

`any`

#### Returns

`void`

***

### onStart()

> **onStart**(`span`, `parentContext`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L14)

#### Parameters

##### span

`any`

##### parentContext

`Context`

#### Returns

`void`

***

### shutdown()

> **shutdown**(): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts:18](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/ruleBasedSpanProcessor.ts#L18)

#### Returns

`Promise`\<`void`\>
