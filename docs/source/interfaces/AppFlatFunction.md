[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / AppFlatFunction

# Interface: AppFlatFunction

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:37

A dialect function as a query has it (OrmOperandExpander): <name>__flat(<keys>), each key a parameter or a path of one
(person.title), in the order of keys

## Properties

### base?

> `optional` **base**: `string`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:47

***

### keys

> **keys**: `string`[]

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:39

***

### name

> **name**: `string`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:38

***

### params

> **params**: `string`[]

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:41

the parameters of the signature, in order

***

### returnType?

> `optional` **returnType**: `string`

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:44

***

### templates

> **templates**: `Record`\<`string`, `string`\>

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:46

a template by dialect, with its keys as {person.title}

***

### types

> **types**: `string`[]

Defined in: packages/base/build/lib/schema/application/services/appFunctionRegistry.d.ts:43

the type of each parameter of the signature
