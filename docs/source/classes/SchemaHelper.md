[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / SchemaHelper

# Class: SchemaHelper

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:3

## Constructors

### Constructor

> **new SchemaHelper**(`str`): `SchemaHelper`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:7

#### Parameters

##### str

`IStringHelper`

#### Returns

`SchemaHelper`

## Properties

### DEFAULT\_LENGTH

> `readonly` **DEFAULT\_LENGTH**: `80` = `80`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:6

***

### DEFAULT\_TYPE

> `readonly` **DEFAULT\_TYPE**: `"string"` = `"string"`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:5

***

### KEY\_MIN\_SAMPLE

> `readonly` **KEY\_MIN\_SAMPLE**: `100` = `100`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:19

the values a property must have, all different, to be a key without a name that says so (S8)

## Methods

### capitalize()

> **capitalize**(`name`): `string`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:13

#### Parameters

##### name

`string`

#### Returns

`string`

***

### entityName()

> **entityName**(`name`): `string`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:10

#### Parameters

##### name

`string`

#### Returns

`string`

***

### equalName()

> **equalName**(`name1?`, `name2?`): `boolean`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:9

#### Parameters

##### name1?

`string`

##### name2?

`string`

#### Returns

`boolean`

***

### getFk()

> **getFk**(`objType`, `entityName?`): `PropertyType` \| `undefined`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:25

#### Parameters

##### objType

`ObjType`

##### entityName?

`string`

#### Returns

`PropertyType` \| `undefined`

***

### getKey()

> **getKey**(`uniques`, `entityName?`): `PropertyType` \| `undefined`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:32

The key among the properties whose values are all different (docs/info/FEATURES.md §24, S8): one whose name says it is
a key (_id, id, <entity>Id, code, <entity>Code, key, <entity>Key, uuid, name), or else, only when the sample has
KEY_MIN_SAMPLE values or more, a number, or the first one. Values that happen to be unique in a few rows (a
latitude, a phone code) are not a key.

#### Parameters

##### uniques

`PropertyType`[]

##### entityName?

`string`

#### Returns

`PropertyType` \| `undefined`

***

### getPk()

> **getPk**(`objType`, `entityName?`): `PropertyType` \| `undefined`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:20

#### Parameters

##### objType

`ObjType`

##### entityName?

`string`

#### Returns

`PropertyType` \| `undefined`

***

### getPkName()

> **getPkName**(`objType`, `entityName?`): `string`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:22

the key of the rows: the inferred one, or the id introspect adds when there is none

#### Parameters

##### objType

`ObjType`

##### entityName?

`string`

#### Returns

`string`

***

### indexName()

> **indexName**(`name`): `string`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:14

#### Parameters

##### name

`string`

#### Returns

`string`

***

### isUniqueCandidate()

> **isUniqueCandidate**(`property`, `entityName?`): `boolean`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:34

whether a property that isn't a key can be a unique key: its name says so, or the sample is large enough

#### Parameters

##### property

`PropertyType`

##### entityName?

`string`

#### Returns

`boolean`

***

### length()

> **length**(`length?`): `number` \| `undefined`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:38

#### Parameters

##### length?

`number`

#### Returns

`number` \| `undefined`

***

### lengthFromType()

> **lengthFromType**(`type`): `number` \| `undefined`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:39

#### Parameters

##### type

`Type`

#### Returns

`number` \| `undefined`

***

### newId()

> **newId**(): `string`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:8

#### Returns

`string`

***

### propertyName()

> **propertyName**(`name`): `string`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:11

#### Parameters

##### name

`string`

#### Returns

`string`

***

### refPropertyName()

> **refPropertyName**(`entityName`, `propertyName`): `string`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:12

#### Parameters

##### entityName

`string`

##### propertyName

`string`

#### Returns

`string`

***

### relationName()

> **relationName**(`name`): `string`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:17

#### Parameters

##### name

`string`

#### Returns

`string`

***

### singular()

> **singular**(`name`): `string`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:16

a name in singular (Customers → Customer), for the relation to an entity

#### Parameters

##### name

`string`

#### Returns

`string`

***

### surrogateKeyName()

> **surrogateKeyName**(`objType`): `string`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:24

the name of the id introspect adds to rows without a key: id, or _id when the rows have an id that isn't one

#### Parameters

##### objType

`ObjType`

#### Returns

`string`

***

### type()

> **type**(`type?`, `length?`): `string` \| `undefined`

Defined in: packages/base/build/lib/schema/infrastructure/schemaHelper.d.ts:37

#### Parameters

##### type?

`string`

##### length?

`number`

#### Returns

`string` \| `undefined`
