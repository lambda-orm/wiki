[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Telemetry

# Class: Telemetry

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:99](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L99)

The spans and metrics of λORM, with the API of OpenTelemetry: without an SDK they do nothing. Disabled (the default,
and without infrastructure.observability) every method runs what it receives and nothing else.

## Constructors

### Constructor

> **new Telemetry**(): `Telemetry`

#### Returns

`Telemetry`

## Accessors

### active

#### Get Signature

> **get** **active**(): `boolean`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:133](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L133)

##### Returns

`boolean`

***

### measuring

#### Get Signature

> **get** **measuring**(): `boolean`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:129](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L129)

##### Returns

`boolean`

***

### meter

#### Get Signature

> **get** **meter**(): `Meter`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:151](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L151)

##### Returns

`Meter`

***

### queryText

#### Get Signature

> **get** **queryText**(): [`QueryTextMode`](../type-aliases/QueryTextMode.md)

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:137](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L137)

##### Returns

[`QueryTextMode`](../type-aliases/QueryTextMode.md)

***

### sanitizeSentences

#### Get Signature

> **get** **sanitizeSentences**(): `boolean`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:142](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L142)

build the sanitized text of the sentences when compiling (only if a span will use it)

##### Returns

`boolean`

***

### tracer

#### Get Signature

> **get** **tracer**(): `Tracer`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:146](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L146)

##### Returns

`Tracer`

***

### tracing

#### Get Signature

> **get** **tracing**(): `boolean`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:125](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L125)

##### Returns

`boolean`

## Methods

### compiled()

> **compiled**(`seconds`, `cacheHit`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:323](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L323)

compiling an expression to sentences (lambdaorm.query.compile.duration, lambdaorm.cache.hit)

#### Parameters

##### seconds

`number`

##### cacheHit

`boolean`

#### Returns

`void`

***

### configure()

> **configure**(`config`, `schema?`, `exp?`, `warn?`, `entities?`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:112](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L112)

entities: observability.trace of each entity (entityTraceConditions of @lambdaorm/base), which decides for it

#### Parameters

##### config

[`ResolvedObservability`](../interfaces/ResolvedObservability.md) | `undefined`

##### schema?

`string` = `''`

##### exp?

`Expressions`

##### warn?

(`message`) => `void`

##### entities?

`Record`\<`string`, `string`\> = `{}`

#### Returns

`void`

***

### connectionAcquired()

> **connectionAcquired**(`pool`, `seconds`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:435](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L435)

the time to get a connection of a pool (db.client.connection.wait_time)

#### Parameters

##### pool

`string`

##### seconds

`number`

#### Returns

`void`

***

### constraintViolation()

> **constraintViolation**(`entity`, `constraint`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:420](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L420)

a constraint of the model that rejected a value (lambdaorm.constraint.violations)

#### Parameters

##### entity

`string`

##### constraint

`string`

#### Returns

`void`

***

### execute()

> **execute**\<`T`, `Q`\>(`expression`, `options`, `build`, `run`): `Promise`\<`T`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:180](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L180)

the root span of an expression (lambdaorm.execute) and lambdaorm.query.duration. The span starts after compiling
(the rules need the entity and the action) with the time of before compiling. The rules decide before running when
they can: no span at all when no rule can keep it; if not, they decide when it ends (lambdaorm.trace.record).

#### Type Parameters

##### T

`T`

##### Q

`Q` *extends* [`SentenceTelemetry`](../interfaces/SentenceTelemetry.md)

#### Parameters

##### expression

`string`

##### options

###### actor?

[`Actor`](../interfaces/Actor.md)

###### stage?

`string`

##### build

() => `Q`

##### run

(`query`) => `Promise`\<`T`\>

#### Returns

`Promise`\<`T`\>

***

### schemaChanged()

> **schemaChanged**(`kind`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:425](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L425)

a schema.change (lambdaorm.schema.changes)

#### Parameters

##### kind

`string`

#### Returns

`void`

***

### schemaLoaded()

> **schemaLoaded**(`seconds`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:430](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L430)

loading and extending the schema (lambdaorm.schema.load.duration)

#### Parameters

##### seconds

`number`

#### Returns

`void`

***

### sentence()

> **sentence**\<`T`\>(`query`, `stage`, `server`, `run`): `Promise`\<`T`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:329](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L329)

a span of the database for a sentence sent to a source, db.client.operation.duration and returned_rows

#### Type Parameters

##### T

`T`

#### Parameters

##### query

[`SentenceTelemetry`](../interfaces/SentenceTelemetry.md)

##### stage

`string` | `undefined`

##### server

[`ServerInfo`](../interfaces/ServerInfo.md) & [`SentenceTarget`](../interfaces/SentenceTarget.md)

##### run

() => `Promise`\<`T`\>

#### Returns

`Promise`\<`T`\>

***

### span()

> **span**\<`T`\>(`name`, `kind`, `attributes`, `fn`, `startTime?`): `Promise`\<`T`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:157](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L157)

runs fn inside a span when tracing; the span ends with fn, with the error recorded (without data) if it fails

#### Type Parameters

##### T

`T`

#### Parameters

##### name

`string`

##### kind

`SpanKind`

##### attributes

`Attributes`

##### fn

(`span?`) => `Promise`\<`T`\>

##### startTime?

`number`

#### Returns

`Promise`\<`T`\>

***

### stage()

> **stage**\<`T`\>(`action`, `stage`, `run`): `Promise`\<`T`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:399](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L399)

a command of a stage (lambdaorm.stage.<action>) and lambdaorm.stage.operation.duration

#### Type Parameters

##### T

`T`

#### Parameters

##### action

`string`

##### stage

`string` | `undefined`

##### run

() => `Promise`\<`T`\>

#### Returns

`Promise`\<`T`\>

***

### stream()

> **stream**(`expression`, `options`, `query`): [`StreamTelemetry`](../interfaces/StreamTelemetry.md)

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:258](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L258)

A read in batches (orm.executeStream, PF9): the span lambdaorm.executeStream from its start to its end and
lambdaorm.query.duration, as execute. Each next() of the batches runs inside the span (the sentences of a batch are
its children); end() closes it with the rows given, or with the error. Inactive: a handle that does nothing

#### Parameters

##### expression

`string`

##### options

###### actor?

[`Actor`](../interfaces/Actor.md)

###### stage?

`string`

##### query

[`SentenceTelemetry`](../interfaces/SentenceTelemetry.md)

#### Returns

[`StreamTelemetry`](../interfaces/StreamTelemetry.md)

***

### trackPool()

> **trackPool**(`pool`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:440](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L440)

the pool is counted by db.client.connection.count while it is tracked

#### Parameters

##### pool

[`TrackedPool`](../interfaces/TrackedPool.md)

#### Returns

`void`

***

### transaction()

> **transaction**\<`T`\>(`stage`, `run`): `Promise`\<`T`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:379](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L379)

a transaction (lambdaorm.transaction): commit when run ends, rollback when it fails

#### Type Parameters

##### T

`T`

#### Parameters

##### stage

`string` | `undefined`

##### run

() => `Promise`\<`T`\>

#### Returns

`Promise`\<`T`\>

***

### untrackPool()

> **untrackPool**(`pool`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts:444](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/observability/telemetry.ts#L444)

#### Parameters

##### pool

[`TrackedPool`](../interfaces/TrackedPool.md)

#### Returns

`void`
