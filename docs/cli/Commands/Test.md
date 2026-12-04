# Test

Runs the tests of the functions and the scripts of the projects and keeps their results: a function or a script is
blocked until its tests pass.
See [Application: tests](../../schema/SchemaDefinition-Application.md#tests).

## Options

| Option | Short | Description |
| :-- | :-- | :-- |
| workspace | `-w` | Project path (default: the current directory). |
| stage | `-s` | The stage whose sources (one of each dialect) test the dialect functions. |
| functions | `-f` | Functions or scripts by the name of their signature (`Crm.fullName`), namespaces or projects (`Crm`), separated by commas; all of them when it isn't given. |
| output | `-o` | `json`: the result of each test. |
| envfile | `-e` | Reads a file of environment variables. |

The exit code is 1 when a test fails. The tests of a script run on the stage (`-s`), in a transaction that always
rolls back; its line says `script`.

## Example

```sh
lambdaorm test -s default
```

```text
passed  Crm.shout  3xpr
FAILED  Crm.wrong  3xpr
        two: expected 3, got 2
passed  Crm.shout  SQLjs
passed  Crm.rename  script
3 passed, 1 failed
```
