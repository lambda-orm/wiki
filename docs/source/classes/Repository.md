[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Repository

# Class: Repository\<TEntity, TQuery\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:9](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L9)

## Type Parameters

### TEntity

`TEntity`

### TQuery

`TQuery`

## Implements

- [`IRepository`](../interfaces/IRepository.md)\<`TEntity`, `TQuery`\>

## Constructors

### Constructor

> **new Repository**\<`TEntity`, `TQuery`\>(`name`, `stage?`, `orm?`, `view?`): `Repository`\<`TEntity`, `TQuery`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L12)

view: the one its queries use (docs/info/VIEWS.md §8); without it, the first one

#### Parameters

##### name

`string`

##### stage?

`string`

##### orm?

[`IOrm`](../interfaces/IOrm.md) = `_orm`

##### view?

`string`

#### Returns

`Repository`\<`TEntity`, `TQuery`\>

## Properties

### name

> `readonly` **name**: `string`

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L12)

***

### stage?

> `optional` **stage**: `string`

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L12)

***

### view?

> `optional` **view**: `string`

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L12)

## Methods

### bulkDelete()

#### Call Signature

> **bulkDelete**(`entities`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:19](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L19)

##### Parameters

###### entities

`TEntity`[]

##### Returns

`Promise`\<`any`[]\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`bulkDelete`](../interfaces/IRepository.md#bulkdelete)

#### Call Signature

> **bulkDelete**(`entities`, `include`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:20](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L20)

##### Parameters

###### entities

`TEntity`[]

###### include

(`value`, `index`, `array`) => `unknown`

##### Returns

`Promise`\<`any`[]\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`bulkDelete`](../interfaces/IRepository.md#bulkdelete)

***

### bulkInsert()

#### Call Signature

> **bulkInsert**(`entities`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:60](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L60)

##### Parameters

###### entities

`TEntity`[]

##### Returns

`Promise`\<`any`[]\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`bulkInsert`](../interfaces/IRepository.md#bulkinsert)

#### Call Signature

> **bulkInsert**(`entities`, `include`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:62](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L62)

##### Parameters

###### entities

`TEntity`[]

###### include

(`value`, `index`, `array`) => `unknown`

##### Returns

`Promise`\<`any`[]\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`bulkInsert`](../interfaces/IRepository.md#bulkinsert)

***

### bulkMerge()

#### Call Signature

> **bulkMerge**(`entities`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:25](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L25)

##### Parameters

###### entities

`TEntity`[]

##### Returns

`Promise`\<`any`[]\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`bulkMerge`](../interfaces/IRepository.md#bulkmerge)

#### Call Signature

> **bulkMerge**(`entities`, `include`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:26](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L26)

##### Parameters

###### entities

`TEntity`[]

###### include

(`value`, `index`, `array`) => `unknown`

##### Returns

`Promise`\<`any`[]\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`bulkMerge`](../interfaces/IRepository.md#bulkmerge)

***

### delete()

#### Call Signature

> **delete**(`entity`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:92](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L92)

##### Parameters

###### entity

`TEntity`

##### Returns

`Promise`\<`number`\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`delete`](../interfaces/IRepository.md#delete)

#### Call Signature

> **delete**(`entity`, `include`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:94](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L94)

##### Parameters

###### entity

`TEntity`

###### include

(`value`, `index`, `array`) => `unknown`

##### Returns

`Promise`\<`number`\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`delete`](../interfaces/IRepository.md#delete)

***

### deleteAll()

> **deleteAll**(`data`, `filter?`, `include?`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:99](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L99)

#### Parameters

##### data

`any`

##### filter?

(`value`, `index`, `array`) => `unknown`

##### include?

(`value`, `index`, `array`) => `unknown`

#### Returns

`Promise`\<`number`\>

#### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`deleteAll`](../interfaces/IRepository.md#deleteall)

***

### distinct()

> **distinct**(`data`, `filter?`, `include?`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:113](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L113)

#### Parameters

##### data

`any`

##### filter?

(`value`, `index`, `array`) => `unknown`

##### include?

(`value`, `index`, `array`) => `unknown`

#### Returns

`Promise`\<`any`[]\>

#### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`distinct`](../interfaces/IRepository.md#distinct)

***

### execute()

> **execute**(`query`, `data?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:47](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L47)

#### Parameters

##### query

`string`

##### data?

`any`

#### Returns

`Promise`\<`any`\>

#### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`execute`](../interfaces/IRepository.md#execute)

***

### first()

> **first**(`data`, `filter?`, `include?`): `Promise`\<`TEntity` \| `null`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:120](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L120)

#### Parameters

##### data

`any`

##### filter?

(`value`, `index`, `array`) => `unknown`

##### include?

(`value`, `index`, `array`) => `unknown`

#### Returns

`Promise`\<`TEntity` \| `null`\>

#### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`first`](../interfaces/IRepository.md#first)

***

### insert()

#### Call Signature

> **insert**(`entity`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:52](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L52)

##### Parameters

###### entity

`TEntity`

##### Returns

`Promise`\<`any`\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`insert`](../interfaces/IRepository.md#insert)

#### Call Signature

> **insert**(`entity`, `include`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:54](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L54)

##### Parameters

###### entity

`TEntity`

###### include

(`value`, `index`, `array`) => `unknown`

##### Returns

`Promise`\<`any`\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`insert`](../interfaces/IRepository.md#insert)

***

### last()

> **last**(`data`, `filter?`, `include?`): `Promise`\<`TEntity` \| `null`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:132](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L132)

#### Parameters

##### data

`any`

##### filter?

(`value`, `index`, `array`) => `unknown`

##### include?

(`value`, `index`, `array`) => `unknown`

#### Returns

`Promise`\<`TEntity` \| `null`\>

#### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`last`](../interfaces/IRepository.md#last)

***

### list()

> **list**(`data`, `filter?`, `include?`): `Promise`\<`TEntity`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:106](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L106)

#### Parameters

##### data

`any`

##### filter?

(`value`, `index`, `array`) => `unknown`

##### include?

(`value`, `index`, `array`) => `unknown`

#### Returns

`Promise`\<`TEntity`[]\>

#### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`list`](../interfaces/IRepository.md#list)

***

### merge()

#### Call Signature

> **merge**(`entity`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:84](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L84)

##### Parameters

###### entity

`TEntity`

##### Returns

`Promise`\<`number`\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`merge`](../interfaces/IRepository.md#merge)

#### Call Signature

> **merge**(`entity`, `include`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:86](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L86)

##### Parameters

###### entity

`TEntity`

###### include

(`value`, `index`, `array`) => `unknown`

##### Returns

`Promise`\<`number`\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`merge`](../interfaces/IRepository.md#merge)

***

### query()

> **query**(): [`Queryable`](Queryable.md)\<`TQuery`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:144](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L144)

#### Returns

[`Queryable`](Queryable.md)\<`TQuery`\>

#### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`query`](../interfaces/IRepository.md#query)

***

### update()

#### Call Signature

> **update**(`entity`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:68](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L68)

##### Parameters

###### entity

`TEntity`

##### Returns

`Promise`\<`number`\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`update`](../interfaces/IRepository.md#update)

#### Call Signature

> **update**(`entity`, `include`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:70](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L70)

##### Parameters

###### entity

`TEntity`

###### include

(`value`, `index`, `array`) => `unknown`

##### Returns

`Promise`\<`number`\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`update`](../interfaces/IRepository.md#update)

***

### updateAll()

> **updateAll**(`data`, `map`, `filter?`, `include?`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:75](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L75)

#### Parameters

##### data

`any`

##### map

(`value`) => `unknown`

##### filter?

(`value`, `index`, `array`) => `unknown`

##### include?

(`value`, `index`, `array`) => `unknown`

#### Returns

`Promise`\<`number`\>

#### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`updateAll`](../interfaces/IRepository.md#updateall)

***

### upsert()

#### Call Signature

> **upsert**(`entity`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:13](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L13)

##### Parameters

###### entity

`TEntity`

##### Returns

`Promise`\<`number`\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`upsert`](../interfaces/IRepository.md#upsert)

#### Call Signature

> **upsert**(`entity`, `include`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/repository.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/repository.ts#L14)

##### Parameters

###### entity

`TEntity`

###### include

(`value`, `index`, `array`) => `unknown`

##### Returns

`Promise`\<`number`\>

##### Implementation of

[`IRepository`](../interfaces/IRepository.md).[`upsert`](../interfaces/IRepository.md#upsert)
