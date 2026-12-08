[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppListener

# Interface: AppListener

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:541

A listener of the sentences (docs/info/FEATURES.md §3)

## Extends

- [`AppItem`](AppItem.md).[`ListenerConfig`](ListenerConfig.md)

## Properties

### after?

> `optional` **after**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:347

#### Inherited from

[`ListenerConfig`](ListenerConfig.md).[`after`](ListenerConfig.md#after)

***

### before?

> `optional` **before**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:346

#### Inherited from

[`ListenerConfig`](ListenerConfig.md).[`before`](ListenerConfig.md#before)

***

### condition?

> `optional` **condition**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:345

#### Inherited from

[`ListenerConfig`](ListenerConfig.md).[`condition`](ListenerConfig.md#condition)

***

### description?

> `optional` **description**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:504

#### Inherited from

[`AppItem`](AppItem.md).[`description`](AppItem.md#description)

***

### error?

> `optional` **error**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:348

#### Inherited from

[`ListenerConfig`](ListenerConfig.md).[`error`](ListenerConfig.md#error)

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:502

#### Inherited from

[`AppItem`](AppItem.md).[`name`](AppItem.md#name)

***

### on

> **on**: [`SentenceCategory`](../enumerations/SentenceCategory.md)[]

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:344

#### Inherited from

[`ListenerConfig`](ListenerConfig.md).[`on`](ListenerConfig.md#on)

***

### transactional?

> `optional` **transactional**: `boolean`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:354

true (default): the listener runs in the sentence's transaction (its orm.execute calls use the same connections,
a rollback undoes them, an error fails the sentence). false: it runs outside it, and its writes are kept even if
the sentence's transaction rolls back.

#### Inherited from

[`ListenerConfig`](ListenerConfig.md).[`transactional`](ListenerConfig.md#transactional)

***

### type

> **type**: `"listener"`

Defined in: packages/base/build/lib/schema/domain/schema.d.ts:542

#### Overrides

[`AppItem`](AppItem.md).[`type`](AppItem.md#type)
