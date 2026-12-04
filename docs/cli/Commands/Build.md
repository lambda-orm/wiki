# Build

Generates the source code of the domain for the development language: the model (`model.ts`, with the entities and
enumerations) and one repository per entity (`repository<Entity>.ts`). See [Repositories](../../usage/Repository.md).

A repository file is generated only if it does not exist yet, so custom code added to it is kept; the model is
regenerated every time.

## Options

| Option | Short | Description |
| :-- | :-- | :-- |
| workspace | `-w` | Project path. |
| language | `-l` | Development language: `node` (the default and the only one, uses `@lambdaorm/lib`). `client-node` was removed in @lambdaorm/cli 3.0.0. |
| model | `-m` | Builds the model. |
| repositories | `-r` | Builds the repositories. |
| all | `-a` | Builds the model and the repositories (the default when none of `-m`, `-r`, `-a` is given). |
| src-path | | Relative path of the source code in the workspace (`--src-path`). |
| data-path | | Relative path of the data folder in the workspace (`--data-path`). |
| domain-path | | Relative path of the domain in the source code path (`--domain-path`). |
| view | | Builds the model and the repositories of a [view](../../schema/Views.md) or of a [role](../../schema/Roles.md) (`--view crm.customer`): only its entities and properties; its repositories use it and have the methods the role allows. |
| all-roles | | With `--view` of a view with roles: the model and the repositories of each role, each in its folder (`domain/<role>/`). |

With [queries](../../schema/SchemaDefinition-Application.md#queries) or
[scripts](../../schema/SchemaDefinition-Application.md#scripts) in the projects of the schema, the model also writes
`queries.ts`: a class per namespace of their signatures (`CrmQueries`, `Queries` for the global ones), the type of the
result of each query and a typed method that runs it; a script gets a method with its parameters and the type of its
result ([Typed queries](../../usage/TypedQueries.md)). Before @lambdaorm/cli 5.0.0 the class was per project.

It also prepares the project: it creates `package.json` and `tsconfig.json` if they don't exist, and installs
`typescript`, the library (`@lambdaorm/lib`) and the driver of each source's dialect (`mysql2`, `pg`, `tedious`, …)
when they are missing. The source path defaults to `src` and the domain path to `domain` (from `infrastructure.paths`
of the schema when set).

Since @lambdaorm/cli 3.0.0, `build` only generates code for the library: `-l client-node` (the code for
`@lambdaorm/client`, which was removed) no longer exists. An application that queries a Data Gateway uses its
[Node client](../../data-gateway/ClientNode.md).

## Examples

```sh
lambdaorm build -w lab/countries
```

The model and the repositories of a role, and of every role of a view (`src/domain/<role>/`):

```sh
lambdaorm build -w lab/crm --view crm.customer
lambdaorm build -w lab/crm --view crm --all-roles
```
