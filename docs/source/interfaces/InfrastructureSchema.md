[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / InfrastructureSchema

# Interface: InfrastructureSchema

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:482

## Properties

### crossSource?

> `optional` **crossSource**: `object`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:488

the queries with fields of several sources, solved in memory (docs/info/CROSS_SOURCE.md)

#### maxRows?

> `optional` **maxRows**: `number`

***

### mappings?

> `optional` **mappings**: [`Mapping`](Mapping.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:492

***

### migrations?

> `optional` **migrations**: [`MigrationsConfig`](MigrationsConfig.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:486

the history of the migrations in the database, for migrate (docs/info/MIGRATIONS.md)

***

### observability?

> `optional` **observability**: [`ObservabilityConfig`](ObservabilityConfig.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:497

***

### outbox?

> `optional` **outbox**: [`OutboxConfig`](OutboxConfig.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:484

the outbox of the changes of the data (docs/info/OUTBOX.md)

***

### paths?

> `optional` **paths**: [`AppPathsConfig`](AppPathsConfig.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:491

***

### server?

> `optional` **server**: [`ServerConfig`](ServerConfig.md)

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:496

***

### sources?

> `optional` **sources**: [`Source`](Source.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:494

***

### stages?

> `optional` **stages**: [`Stage`](Stage.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:495

***

### views?

> `optional` **views**: [`View`](View.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:493
