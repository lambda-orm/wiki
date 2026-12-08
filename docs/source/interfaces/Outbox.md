[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Outbox

# Interface: Outbox

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:25](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L25)

The outbox of the changes of the data (docs/info/OUTBOX.md), as an Orm gives it (orm.outbox)

## Methods

### dispatch()

> **dispatch**(`handler`, `options?`): [`OutboxDispatcher`](OutboxDispatcher.md)

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:33](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L33)

delivers the events with handler, round after round: one dispatcher per outbox

#### Parameters

##### handler

(`event`) => `void` \| `Promise`\<`void`\>

##### options?

###### interval?

`number`

###### limit?

`number`

###### stage?

`string`

#### Returns

[`OutboxDispatcher`](OutboxDispatcher.md)

***

### done()

> **done**(`ids`, `stage?`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:29](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L29)

the events delivered

#### Parameters

##### ids

`string`[]

##### stage?

`string`

#### Returns

`Promise`\<`void`\>

***

### failed()

> **failed**(`id`, `error`, `stage?`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:31](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L31)

an event that failed: retried later, dead after maxAttempts

#### Parameters

##### id

`string`

##### error

`any`

##### stage?

`string`

#### Returns

`Promise`\<`void`\>

***

### pending()

> **pending**(`options?`): `Promise`\<[`OutboxEvent`](OutboxEvent.md)[]\>

Defined in: [packages/lib/src/lib/orm/application/outbox.ts:27](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/application/outbox.ts#L27)

the events to deliver now: pending, and whose next attempt has come; the oldest first

#### Parameters

##### options?

###### limit?

`number`

###### stage?

`string`

#### Returns

`Promise`\<[`OutboxEvent`](OutboxEvent.md)[]\>
