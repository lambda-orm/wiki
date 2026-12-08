[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / callerParameters

# Function: callerParameters()

> **callerParameters**(`parameters`): `object`[]

Defined in: packages/base/build/lib/schema/application/services/appProjects.d.ts:50

The parameters a caller gives to a query, from the ones λORM finds in it (orm.parameters): the root of each variable
(person of person.title), without the internal ones (the keys of an include, LambdaOrmParentId, __*, context)

## Parameters

### parameters

`object`[]

## Returns

`object`[]
