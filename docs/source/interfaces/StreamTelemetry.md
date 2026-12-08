[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / StreamTelemetry

# Interface: StreamTelemetry

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L16)

the telemetry of a read in batches (Telemetry.stream)

## Methods

### add()

> **add**(`count`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:20](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L20)

rows given

#### Parameters

##### count

`number`

#### Returns

`void`

***

### end()

> **end**(`error?`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:22](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L22)

the read ended: well, stopped by who reads it, or with an error

#### Parameters

##### error?

`any`

#### Returns

`void`

***

### within()

> **within**\<`T`\>(`fn`): `Promise`\<`T`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:18](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L18)

runs a step of the read (a next() of its batches) inside its span

#### Type Parameters

##### T

`T`

#### Parameters

##### fn

() => `Promise`\<`T`\>

#### Returns

`Promise`\<`T`\>
