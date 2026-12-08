[**λORM CLI**](../README.md)

***

[λORM CLI](../README.md) / SeedCommand

# Class: SeedCommand

Defined in: [packages/cli/src/lib/infrastructure/command/seed.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/cli/src/lib/infrastructure/command/seed.ts#L6)

## Implements

- `CommandModule`

## Constructors

### Constructor

> **new SeedCommand**(): `SeedCommand`

#### Returns

`SeedCommand`

## Properties

### command

> **command**: `string` = `'seed'`

Defined in: [packages/cli/src/lib/infrastructure/command/seed.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/cli/src/lib/infrastructure/command/seed.ts#L7)

string (or array of strings) that executes this command when given on the command line, first string may contain positional args

#### Implementation of

`CommandModule.command`

***

### describe

> **describe**: `string` = `'Insert the data the stage starts with (stages[].seed): the rows that are not there yet.'`

Defined in: [packages/cli/src/lib/infrastructure/command/seed.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/cli/src/lib/infrastructure/command/seed.ts#L8)

string used as the description for the command in help text, use `false` for a hidden command

#### Implementation of

`CommandModule.describe`

## Methods

### builder()

> **builder**(`args`): `Argv`\<`object` & `object` & `object`\>

Defined in: [packages/cli/src/lib/infrastructure/command/seed.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/cli/src/lib/infrastructure/command/seed.ts#L10)

object declaring the options the command accepts, or a function accepting and returning a yargs instance

#### Parameters

##### args

`Argv`

#### Returns

`Argv`\<`object` & `object` & `object`\>

#### Implementation of

`CommandModule.builder`

***

### handler()

> **handler**(`args`): `Promise`\<`void`\>

Defined in: [packages/cli/src/lib/infrastructure/command/seed.ts:26](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/cli/src/lib/infrastructure/command/seed.ts#L26)

a function which will be passed the parsed argv.

#### Parameters

##### args

###### _

(`string` \| `number`)[]

Non-option arguments

###### $0

`string`

The script name or node command

#### Returns

`Promise`\<`void`\>

#### Implementation of

`CommandModule.handler`
