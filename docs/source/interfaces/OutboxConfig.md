[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / OutboxConfig

# Interface: OutboxConfig

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:463

The outbox (docs/info/OUTBOX.md): the changes of the data (DataChange of docs/info/DATA_EVENTS.md) written in the same
transaction, in the entity LambdaOrmOutbox, for a dispatcher to deliver them

## Properties

### actions?

> `optional` **actions**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:467

the actions (insert, update, delete, upsert, bulkInsert, bulkMerge, bulkDelete); all of them when it isn't given

***

### condition?

> `optional` **condition**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:469

a 3xpr condition on the change (entity, action, keys, source, actor…)

***

### entities?

> `optional` **entities**: `string`[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:465

the entities whose writes go to the outbox; all of them when it isn't given

***

### maxAttempts?

> `optional` **maxAttempts**: `number`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:471

the attempts of a dispatcher before an event is dead (10 by default)
