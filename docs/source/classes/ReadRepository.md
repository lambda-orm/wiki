[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / ReadRepository

# Class: ReadRepository\<TEntity, TQuery\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:12](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L12)

The repository of an entity that the role of its view only reads (docs/info/VIEWS_AUTHORIZATION.md §10): the methods of a
Repository that read, and nothing that writes. What `lambdaorm build --view view.role` generates for such an entity.

## Type Parameters

### TEntity

`TEntity`

### TQuery

`TQuery`

## Constructors

### Constructor

> **new ReadRepository**\<`TEntity`, `TQuery`\>(`name`, `stage?`, `orm?`, `view?`): `ReadRepository`\<`TEntity`, `TQuery`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L14)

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

`ReadRepository`\<`TEntity`, `TQuery`\>

## Properties

### name

> `readonly` **name**: `string`

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L14)

***

### stage?

> `optional` **stage**: `string`

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L14)

***

### view?

> `optional` **view**: `string`

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:14](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L14)

## Methods

### distinct()

> **distinct**(`data`, `filter?`, `include?`): `Promise`\<`any`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:22](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L22)

#### Parameters

##### data

`any`

##### filter?

`Predicate`\<`TQuery`\>

##### include?

`Predicate`\<`TQuery`\>

#### Returns

`Promise`\<`any`[]\>

***

### first()

> **first**(`data`, `filter?`, `include?`): `Promise`\<`TEntity` \| `null`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:26](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L26)

#### Parameters

##### data

`any`

##### filter?

`Predicate`\<`TQuery`\>

##### include?

`Predicate`\<`TQuery`\>

#### Returns

`Promise`\<`TEntity` \| `null`\>

***

### last()

> **last**(`data`, `filter?`, `include?`): `Promise`\<`TEntity` \| `null`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:30](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L30)

#### Parameters

##### data

`any`

##### filter?

`Predicate`\<`TQuery`\>

##### include?

`Predicate`\<`TQuery`\>

#### Returns

`Promise`\<`TEntity` \| `null`\>

***

### list()

> **list**(`data`, `filter?`, `include?`): `Promise`\<`TEntity`[]\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:18](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L18)

#### Parameters

##### data

`any`

##### filter?

`Predicate`\<`TQuery`\>

##### include?

`Predicate`\<`TQuery`\>

#### Returns

`Promise`\<`TEntity`[]\>

***

### query()

> **query**(): [`Queryable`](Queryable.md)\<`TQuery`\>

Defined in: [packages/lib/src/lib/repository/infrastructure/roleRepository.ts:34](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/lib/src/lib/repository/infrastructure/roleRepository.ts#L34)

#### Returns

[`Queryable`](Queryable.md)\<`TQuery`\>
