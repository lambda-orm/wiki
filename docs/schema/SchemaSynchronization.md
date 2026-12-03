# Synchronization

This page summarizes the commands that keep the schema and the databases of a stage in step.

Synchronization works in both directions: from the schema to the sources (databases), and from the sources to the schema file.
Each operation is available as a command of the CLI ([@lambdaorm/cli](https://www.npmjs.com/package/@lambdaorm/cli)) and as a method of `orm.stage` in [@lambdaorm/lib](https://www.npmjs.com/package/@lambdaorm/lib).

| Operation   | Direction                    | Changes the schema | Changes the databases |
|-------------|------------------------------|:------------------:|:---------------------:|
| push        | schema → databases           | no                 | yes                   |
| pull        | databases → schema           | yes                | no                    |
| fetch       | compares both                | no                 | no                    |
| read        | reads the databases as they are | no              | no                    |
| introspect  | data file → schema → databases | yes              | yes                   |
| incorporate | data file → schema → databases, then imports the data | yes | yes      |
| migrate     | history → databases (goes back to a version) | no      | yes                   |
| seed        | data files of the stage → databases | no          | yes                   |

## Some sources or entities

`read`, `fetch`, `push`, `drop`, `truncate` and `pull` can work on part of a stage: `sources` takes some sources of the
stage, and `entities` some entities of the model (a table the model doesn't have, by its name).

```typescript
await orm.stage.push({ stage: 'default', sources: ['sales'] }).execute()
await orm.stage.drop({ stage: 'default', entities: ['AuditLogs'] }).execute()
const differences = await orm.stage.fetch({ stage: 'default', entities: ['Orders'] })
```

What is out of the scope is neither read nor changed, and keeps its `orm_state`. A drop of an entity also drops the
foreign keys of other tables that point to it, without touching their data; a push of an entity creates its foreign
keys to a table out of the scope only when the database has it. A source that is not in the stage is an error. In the
CLI, `lambdaorm read` and `lambdaorm fetch` take `--sources` and `--entities` (lists separated by commas).

## Push

Push updates the sources (databases) with the schema, with the command `lambdaorm push`.

Push compares the model with the databases themselves: it creates missing tables, adds and alters columns, renames the columns declared with `previousMapping`, and never drops what exists only in the database. A change that can lose data stops it unless `--allow-destructive` is given. `lambdaorm push -o <dir>` writes the DDL as one script per source (`<stage>.<source>.sql`) without applying it.

[More information](SchemaSynchronization-Push.md)

## Pull

Pull updates the schema with the structure of the sources (databases), with the command `lambdaorm pull`. What was written by hand in the schema (relations, listeners, stages) is kept. By default it also removes from the schema what the databases no longer have; `lambdaorm pull --keep` removes nothing.

[More information](SchemaSynchronization-Pull.md)

## Fetch

Fetch shows the differences between the sources and the schema, without applying any change, with the command `lambdaorm fetch`. The result is empty when the databases are in step with the model, and the command exits with code 1 when there are differences (useful in CI).
To see the databases as they are (tables, columns with their native type, keys, indexes and relations), use `lambdaorm read` or `orm.stage.read()`. Each mapping it gives says, in `dbSchema`, the schema of the database it read (see [Engines](Engines.md#stage-commands)).

[More information](SchemaSynchronization-Fetch.md)

## Introspect

Introspect updates the schema from the structure of a JSON data file and then pushes the changes to the sources (databases), with the command `lambdaorm introspect`.

[More information](SchemaSynchronization-Introspect.md)

## Incorporate

Incorporate does the same as introspect and then imports the data of the file into the sources (databases), with the command `lambdaorm incorporate`.

[More information](SchemaSynchronization-Incorporate.md)

## Migrations

Each push writes its DDL and the DDL that undoes it. With `infrastructure.migrations`, the database keeps the history of its migrations, and `lambdaorm migrate` lists them or goes back to a version.

[More information](SchemaSynchronization-Migrations.md)

## Seed

Seed inserts the data a stage starts with (`stages[].seed`), with the command `lambdaorm seed` or `lambdaorm push --seed`. It only inserts the rows that are not there yet, so it can be run again.

[More information](SchemaSynchronization-Seed.md)
