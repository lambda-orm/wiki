[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / WriteRepository

# Class: WriteRepository\<TEntity, TQuery\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:43](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L43)

The repository of an entity that the role of its view only writes (docs/info/VIEWS_AUTHORIZATION.md §10): insert, update and
delete (an update or a delete by its key doesn't read), and nothing that reads or that needs to read (upsert, merge).

## Type Parameters

### TEntity

`TEntity`

### TQuery

`TQuery`

## Constructors

### Constructor

> **new WriteRepository**\<`TEntity`, `TQuery`\>(`name`, `stage?`, `orm?`, `view?`): `WriteRepository`\<`TEntity`, `TQuery`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L45)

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

`WriteRepository`\<`TEntity`, `TQuery`\>

## Properties

### name

> `readonly` **name**: `string`

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L45)

***

### stage?

> `optional` **stage**: `string`

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L45)

***

### view?

> `optional` **view**: `string`

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:45](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L45)

## Methods

### bulkInsert()

> **bulkInsert**(`entities`, `include?`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:53](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L53)

#### Parameters

##### entities

`TEntity`[]

##### include?

`Predicate`\<`TQuery`\>

#### Returns

`Promise`\<`any`[]\>

***

### delete()

> **delete**(`entity`, `include?`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:61](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L61)

#### Parameters

##### entity

`TEntity`

##### include?

`Predicate`\<`TQuery`\>

#### Returns

`Promise`\<`number`\>

***

### insert()

> **insert**(`entity`, `include?`): `Promise`\<`any`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:49](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L49)

#### Parameters

##### entity

`TEntity`

##### include?

`Predicate`\<`TQuery`\>

#### Returns

`Promise`\<`any`\>

***

### update()

> **update**(`entity`, `include?`): `Promise`\<`number`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:57](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L57)

#### Parameters

##### entity

`TEntity`

##### include?

`Predicate`\<`TQuery`\>

#### Returns

`Promise`\<`number`\>
