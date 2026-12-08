[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / LruCache

# Class: LruCache\<K, T\>

Defined in: [packages/lib/src/lib/shared/infrastructure/lruCache.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/lruCache.ts#L12)

A cache with a limit of entries that drops the least recently used one when full (PF10 of
docs/roadmap/PERFORMANCE.md): a Map keeps the order of insertion, and a hit moves its key to the end. The caches of
compilation of λORM had no limit: a client that writes its values in the text of the query (literals instead of
parameters) made them grow without end

## Type Parameters

### K

`K`

### T

`T`

## Implements

- `ICache`\<`K`, `T`\>

## Constructors

### Constructor

> **new LruCache**\<`K`, `T`\>(`maxEntries?`): `LruCache`\<`K`, `T`\>

Defined in: [packages/lib/src/lib/shared/infrastructure/lruCache.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/lruCache.ts#L14)

#### Parameters

##### maxEntries?

`number` = `DEFAULT_CACHE_ENTRIES`

#### Returns

`LruCache`\<`K`, `T`\>

## Properties

### maxEntries

> `readonly` **maxEntries**: `number` = `DEFAULT_CACHE_ENTRIES`

Defined in: [packages/lib/src/lib/shared/infrastructure/lruCache.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/lruCache.ts#L14)

## Accessors

### size

#### Get Signature

> **get** **size**(): `number`

Defined in: [packages/lib/src/lib/shared/infrastructure/lruCache.ts:16](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/lruCache.ts#L16)

##### Returns

`number`

## Methods

### delete()

> **delete**(`key`): `boolean`

Defined in: [packages/lib/src/lib/shared/infrastructure/lruCache.ts:35](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/lruCache.ts#L35)

#### Parameters

##### key

`K`

#### Returns

`boolean`

#### Implementation of

`ICache.delete`

***

### get()

> **get**(`key`): `T` \| `undefined`

Defined in: [packages/lib/src/lib/shared/infrastructure/lruCache.ts:20](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/lruCache.ts#L20)

#### Parameters

##### key

`K`

#### Returns

`T` \| `undefined`

#### Implementation of

`ICache.get`

***

### set()

> **set**(`key`, `value`): `void`

Defined in: [packages/lib/src/lib/shared/infrastructure/lruCache.ts:29](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/shared/infrastructure/lruCache.ts#L29)

#### Parameters

##### key

`K`

##### value

`T`

#### Returns

`void`

#### Implementation of

`ICache.set`
