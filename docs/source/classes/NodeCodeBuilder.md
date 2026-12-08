[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / NodeCodeBuilder

# Class: NodeCodeBuilder

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:36

The code of a domain for Node (TypeScript): its model and a repository per entity, as `lambdaorm build -l node`
writes them. Only text: writing the files (and installing packages) is the caller's (the CLI, the data gateway).

## Constructors

### Constructor

> **new NodeCodeBuilder**(`library?`, `str?`): `NodeCodeBuilder`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:39

#### Parameters

##### library?

`string`

##### str?

`IStringHelper`

#### Returns

`NodeCodeBuilder`

## Methods

### files()

> **files**(`domain`, `options?`): [`GeneratedFile`](../interfaces/GeneratedFile.md)[]

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:45

model.ts and the repositories of the entities that are not abstract; view: the domain is the one of that view.role
(state.getSchemaDomain(view)) and its repositories use it; access: what the role can do (state.view.access(view)),
its properties it doesn't write are readonly (docs/info/VIEWS_AUTHORIZATION.md §10)

#### Parameters

##### domain

[`DomainSchema`](../interfaces/DomainSchema.md)

##### options?

###### access?

[`ViewAccess`](../interfaces/ViewAccess.md)

###### model?

`boolean`

###### repositories?

`boolean`

###### view?

`string`

#### Returns

[`GeneratedFile`](../interfaces/GeneratedFile.md)[]

***

### model()

> **model**(`source`, `access?`): `string`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:63

model.ts: the classes, query interfaces and enums of the domain (managed by λORM, rewritten every time). With the
domain of a view.role, its entities and properties; access: the properties the role doesn't write are readonly

#### Parameters

##### source

[`DomainSchema`](../interfaces/DomainSchema.md)

##### access?

[`ViewAccess`](../interfaces/ViewAccess.md)

#### Returns

`string`

***

### queries()

> **queries**(`queries`, `enums?`): `string`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:69

queries.ts (docs/info/RESULT_TYPES.md): for each query, the interface of a row of its result (<Namespace><Query>),
the one of its parameters, and a method of <Namespace>Queries (Queries for the global ones) that runs it by its
name (orm.executeQuery). Managed by λORM: rewritten every time.

#### Parameters

##### queries

[`QueryTypes`](../interfaces/QueryTypes.md)[]

##### enums?

`string`[]

#### Returns

`string`

***

### repository()

> **repository**(`entity`, `view?`, `access?`): `string`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:58

The repository of an entity (repository<Singular>.ts): written once, then it is the user's. With a view (not the
default, which is the domain), the repository uses it unless it is given another one. access: what the role of the
view can do (docs/info/VIEWS_AUTHORIZATION.md §10): an entity it only reads, a ReadRepository (no writes); one it only
writes, a WriteRepository (insert, update, delete).

#### Parameters

##### entity

[`Entity`](../interfaces/Entity.md)

##### view?

`string`

##### access?

[`ViewAccess`](../interfaces/ViewAccess.md)

#### Returns

`string`

***

### singular()

> **singular**(`entity`): `string`

Defined in: packages/base/build/lib/schema/application/services/nodeCode.d.ts:51

#### Parameters

##### entity

[`Entity`](../interfaces/Entity.md)

#### Returns

`string`
