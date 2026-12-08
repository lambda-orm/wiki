[**λORM CLI**](../README.md)

***

[λORM CLI](../README.md) / MigrateCommand

# Class: MigrateCommand

Defined in: [packages/cli/src/lib/infrastructure/command/migrate.ts:6](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/cli/src/lib/infrastructure/command/migrate.ts#L6)

## Implements

- `CommandModule`

## Constructors

### Constructor

> **new MigrateCommand**(): `MigrateCommand`

#### Returns

`MigrateCommand`

## Properties

### command

> **command**: `string` = `'migrate'`

Defined in: [packages/cli/src/lib/infrastructure/command/migrate.ts:7](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/cli/src/lib/infrastructure/command/migrate.ts#L7)

string (or array of strings) that executes this command when given on the command line, first string may contain positional args

#### Implementation of

`CommandModule.command`

***

### describe

> **describe**: `string` = `'The history of the migrations of a stage (--list), or go back to a version (--to).'`

Defined in: [packages/cli/src/lib/infrastructure/command/migrate.ts:8](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/cli/src/lib/infrastructure/command/migrate.ts#L8)

string used as the description for the command in help text, use `false` for a hidden command

#### Implementation of

`CommandModule.describe`

## Methods

### builder()

> **builder**(`args`): `Argv`\<`object` & `object` & `object` & `object` & `object` & `object`\>

Defined in: [packages/cli/src/lib/infrastructure/command/migrate.ts:10](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/cli/src/lib/infrastructure/command/migrate.ts#L10)

object declaring the options the command accepts, or a function accepting and returning a yargs instance

#### Parameters

##### args

`Argv`

#### Returns

`Argv`\<`object` & `object` & `object` & `object` & `object` & `object`\>

#### Implementation of

`CommandModule.builder`

***

### handler()

> **handler**(`args`): `Promise`\<`void`\>

Defined in: [packages/cli/src/lib/infrastructure/command/migrate.ts:20](https://github.com/lambda-orm/core/blob/ddd43e9a3715e1985630a4497066a9554179877b/packages/cli/src/lib/infrastructure/command/migrate.ts#L20)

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
