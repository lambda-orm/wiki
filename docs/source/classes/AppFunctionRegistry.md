[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppFunctionRegistry

# Class: AppFunctionRegistry

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:53

The functions of the projects (docs/info/APPLICATION.md) in the 3xpr of an Orm: it registers them when the schema loads,
keeps the results of their tests and blocks a function on a dialect until its tests pass there (D2).

## Constructors

### Constructor

> **new AppFunctionRegistry**(`exp`): `AppFunctionRegistry`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:63

#### Parameters

##### exp

`Expressions`

#### Returns

`AppFunctionRegistry`

## Accessors

### size

#### Get Signature

> **get** **size**(): `number`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:67

how many functions the schema has

##### Returns

`number`

***

### testState

#### Get Signature

> **get** **testState**(): [`AppTestState`](../type-aliases/AppTestState.md)

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:85

##### Returns

[`AppTestState`](../type-aliases/AppTestState.md)

***

### version

#### Get Signature

> **get** **version**(): `number`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:84

##### Returns

`number`

## Methods

### baseOperand()

> **baseOperand**(`name`): `Operand` \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:73

the base of a dialect function compiled, a new operand each time: its keys are variables (person.title)

#### Parameters

##### name

`string`

#### Returns

`Operand` \| `undefined`

***

### blocked()

> **blocked**(`name`, `dialect`): `string` \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:93

why a function can't be used on a dialect (undefined: it can)

#### Parameters

##### name

`string`

##### dialect

`string`

#### Returns

`string` \| `undefined`

***

### flat()

> **flat**(`flatName`): [`AppFlatFunction`](../interfaces/AppFlatFunction.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:71

a dialect function as a query has it, by the name of its flat call (<name>__flat)

#### Parameters

##### flatName

`string`

#### Returns

[`AppFlatFunction`](../interfaces/AppFlatFunction.md) \| `undefined`

***

### get()

> **get**(`name`): [`AppElementInfo`](../interfaces/AppElementInfo.md)\<[`AppFunction`](../interfaces/AppFunction.md)\> \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:69

#### Parameters

##### name

`string`

#### Returns

[`AppElementInfo`](../interfaces/AppElementInfo.md)\<[`AppFunction`](../interfaces/AppFunction.md)\> \| `undefined`

***

### has()

> **has**(`name`): `boolean`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:68

#### Parameters

##### name

`string`

#### Returns

`boolean`

***

### hash()

> **hash**(`name`): `string` \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:83

the hash of the definition of a function and of the ones it calls: its tests are valid while it is the same

#### Parameters

##### name

`string`

#### Returns

`string` \| `undefined`

***

### isDialectFunction()

> **isDialectFunction**(`name`): `boolean`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:79

the dialect functions: the expander flattens their calls in a query

#### Parameters

##### name

`string`

#### Returns

`boolean`

***

### order()

> **order**(`names?`): `string`[]

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:81

the full names of the functions, each after the ones it calls

#### Parameters

##### names?

`string`[]

#### Returns

`string`[]

***

### projection()

> **projection**(`name`): `Operand` \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:77

<rows>.map(<body>) of a transformation compiled, a new operand each time: its first child is the one to replace

#### Parameters

##### name

`string`

#### Returns

`Operand` \| `undefined`

***

### register()

> **register**(`schema`): `string`[]

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:65

registers the functions of a loaded schema; the errors of their definitions

#### Parameters

##### schema

[`Schema`](../interfaces/Schema.md)

#### Returns

`string`[]

***

### result()

> **result**(`name`, `dialect`): [`AppTestResult`](../interfaces/AppTestResult.md) \| `undefined`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:91

the result of its tests on a dialect, if they ran on its current definition

#### Parameters

##### name

`string`

##### dialect

`string`

#### Returns

[`AppTestResult`](../interfaces/AppTestResult.md) \| `undefined`

***

### setResult()

> **setResult**(`name`, `dialect`, `result`): `void`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:89

keeps the result of the tests of a function on a dialect, with its current hash

#### Parameters

##### name

`string`

##### dialect

`string`

##### result

[`AppTestResult`](../interfaces/AppTestResult.md)

#### Returns

`void`

***

### setTestState()

> **setTestState**(`state`): `void`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:87

the results read from the state of the schema (or empty)

#### Parameters

##### state

[`AppTestState`](../type-aliases/AppTestState.md) | `undefined`

#### Returns

`void`

***

### testIn3xpr()

> **testIn3xpr**(`names?`): `Promise`\<[`AppFunctionTestReport`](../interfaces/AppFunctionTestReport.md)[]\>

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:102

Runs in 3xpr the tests of the functions that run there (each after the ones it calls, so a function that calls a
failing one fails), keeps their results and returns them

#### Parameters

##### names?

`string`[]

#### Returns

`Promise`\<[`AppFunctionTestReport`](../interfaces/AppFunctionTestReport.md)[]\>

***

### transformations()

> **transformations**(): `string`[]

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:75

the transformation functions: the expander writes their calls in a query as a map

#### Returns

`string`[]

***

### unlock()

> **unlock**\<`T`\>(`name`, `run`): `Promise`\<`T`\>

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:95

runs something with a function usable before its tests pass: its own tests

#### Type Parameters

##### T

`T`

#### Parameters

##### name

`string`

##### run

() => `Promise`\<`T`\>

#### Returns

`Promise`\<`T`\>
