# Drop

Removes all the database objects of a stage, but not the database itself. With `-o`, it prints the statements instead of executing them.

It plans from what the databases have of the model and of `orm_state`, as [push](Push.md) does: it drops only the tables,
foreign keys and indexes the databases have, the foreign keys by the names the database gives them. So the statements
of `-o` are the ones that run, even when the database was changed outside λORM or `orm_state` is missing (another host,
a CI job). To drop only some sources or entities, use `orm.stage.drop({ stage, sources, entities })` of the library
(see [Some sources or entities](../../schema/SchemaSynchronization.md#some-sources-or-entities)).

## Options

| Option | Short | Description |
| :-- | :-- | :-- |
| workspace | `-w` | Project path (default: the current directory). |
| stage | `-s` | Name of the stage (default: the first stage of the schema). |
| envfile | `-e` | Reads a file of environment variables. |
| output | `-o` | Generates the statements but does not apply them. |
| force | `-f` | If a statement fails, continue with the next statements. |

## Example

```sh
lambdaorm drop -w lab/countries -e lab/countries/.env
```
