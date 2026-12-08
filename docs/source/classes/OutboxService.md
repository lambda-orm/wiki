[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / OutboxService

# Class: OutboxService

Defined in: [packages/lib/src/lib/orm/infrastructure/outbox.ts:15](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/outbox.ts#L15)

The outbox of the changes of the data (docs/info/OUTBOX.md): the events a transaction wrote in LambdaOrmOutbox, for a
dispatcher (the data gateway, or dispatch with a function) to deliver them; a failed one is retried later, with a
wait that grows, until maxAttempts: then it is dead.

## Implements

- [`Outbox`](../interfaces/Outbox.md)

## Constructors

### Constructor

> **new OutboxService**(`orm`): `OutboxService`

Defined in: [packages/lib/src/lib/orm/infrastructure/outbox.ts:17](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/outbox.ts#L17)

#### Parameters

##### orm

[`OutboxRunner`](../interfaces/OutboxRunner.md)

#### Returns

`OutboxService`

## Methods

### dispatch()

> **dispatch**(`handler`, `options?`): [`OutboxDispatcher`](../interfaces/OutboxDispatcher.md)

Defined in: [packages/lib/src/lib/orm/infrastructure/outbox.ts:57](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/outbox.ts#L57)

Delivers the events with handler, round after round (interval ms between them): each one that the handler
resolves is done, each one that it rejects is retried later. One dispatcher per outbox: two of them could take
the same event.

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

[`OutboxDispatcher`](../interfaces/OutboxDispatcher.md)

#### Implementation of

[`Outbox`](../interfaces/Outbox.md).[`dispatch`](../interfaces/Outbox.md#dispatch)

***

### done()

> **done**(`ids`, `stage?`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/orm/infrastructure/outbox.ts:33](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/outbox.ts#L33)

the events delivered

#### Parameters

##### ids

`string`[]

##### stage?

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`Outbox`](../interfaces/Outbox.md).[`done`](../interfaces/Outbox.md#done)

***

### failed()

> **failed**(`id`, `error`, `stage?`): `Promise`\<`void`\>

Defined in: [packages/lib/src/lib/orm/infrastructure/outbox.ts:39](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/outbox.ts#L39)

an event that failed: retried later (1, 2, 4… seconds, an hour at most), dead after maxAttempts

#### Parameters

##### id

`string`

##### error

`any`

##### stage?

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`Outbox`](../interfaces/Outbox.md).[`failed`](../interfaces/Outbox.md#failed)

***

### pending()

> **pending**(`options?`): `Promise`\<[`OutboxEvent`](../interfaces/OutboxEvent.md)[]\>

Defined in: [packages/lib/src/lib/orm/infrastructure/outbox.ts:24](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/orm/infrastructure/outbox.ts#L24)

the events to deliver now: pending, and whose next attempt has come; the oldest first

#### Parameters

##### options?

###### limit?

`number`

###### stage?

`string`

#### Returns

`Promise`\<[`OutboxEvent`](../interfaces/OutboxEvent.md)[]\>

#### Implementation of

[`Outbox`](../interfaces/Outbox.md).[`pending`](../interfaces/Outbox.md#pending)
