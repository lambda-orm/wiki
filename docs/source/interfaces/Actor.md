[**Lambda ORM**](../README.md)

***

[Lambda ORM](../README.md) / Actor

# Interface: Actor

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:2

Who makes a change or runs an expression: what the caller knows of them (never an email as the user)

## Properties

### client?

> `optional` **client**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:8

the program: "lambdaorm-cli 1.7.0", "data-gateway-ide 2.1.0"

***

### credential?

> `optional` **credential**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:4

the name of the credential (a gateway)

***

### ip?

> `optional` **ip**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:10

the address of the client

***

### session?

> `optional` **session**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:6

the session

***

### user?

> `optional` **user**: `string`

Defined in: packages/base/build/lib/shared/domain/schemaChange.d.ts:12

the user of the system (the CLI) or an id
