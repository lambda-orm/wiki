# Typed queries

Declare the queries of an application in a project of the schema, with a name, and λORM gives each one the TypeScript
type of its result and a typed function that runs it. Use them when the code must know at compile time what a query
returns, includes and enumerations included.

## Declaring the queries

A query is an element of a [project](../schema/SchemaDefinition-Application.md#queries) (until λORM 6 they were in
`application.queries`):

```yaml
# projects/iot.yaml
name: Iot
content:
  - name: deviceWithType
    type: query
    description: a device with its type and category
    body: 'Devices.filter(p => p.code == code).include(p => p.deviceType.include(t => t.category))'
```

They are checked when the schema loads: the name must be an identifier and unique in its project, and the query must
compile. An error names the query: `Invalid queries: Iot.deviceWithType: …`. With a `signature`
(`deviceWithType(code:string)`), its parameters must be the ones of the query and they get its types.

`orm.executeQuery('Iot.deviceWithType', { code: 'd1' })` runs a query by its name.

## Generating the types

[`lambdaorm build`](../cli/Commands/Build.md) writes `queries.ts` in the domain path (by default `src/domain`), next to
`model.ts`. λORM manages the file and rewrites it on every build; with `--view`, the types are the ones the
[view](../schema/Views.md) (or its [role](../schema/Roles.md)) sees.

```ts
/** a device with its type and category */
export interface IotDeviceWithType {
  code: string
  brand: string | null          // not required: it may have no value
  status: Status                // the enum of model.ts
  deviceType: {                 // an include of one row: it may be missing
    code: string
    category: { code: string; name: string } | null
  } | null
}
export interface IotDeviceWithTypeParams { code?: string }
/** The queries of the project Iot, with the type of their result */
export class IotQueries {
  constructor (orm?: IOrm, options?: QueryOptions)
  deviceWithType (params?: IotDeviceWithTypeParams): Promise<IotDeviceWithType[]>   // orm.executeQuery("Iot.deviceWithType", …)
}
```

Use it:

```ts
import { orm } from '@lambdaorm/lib'
import { IotQueries } from './domain/queries'

await orm.init()
const queries = new IotQueries(orm, { stage: 'default' })
const devices = await queries.deviceWithType({ code: 'd1' })   // IotDeviceWithType[]
```

How the types are built:

- A property that is `required` or part of the primary key is never `null`; any other field, computed ones included,
  can be `null`.
- A property with an enumeration of the domain has the enum type of `model.ts`.
- An include of one row can be `null`; an include of a list is an array, never `null`.
- `json` is `any` and `vector` is `number[]`.

## With the Node.js client

`lambdaorm build` writes `queries.ts` only for the library: `-l client-node`, which wrote it for `@lambdaorm/client`,
was removed in @lambdaorm/cli 3.0.0. With a [Data Gateway](../data-gateway/index.md), the
[Node client](../data-gateway/ClientNode.md) gives the model of the result of a query with `model(query)`, compiled by
the gateway with the view of the caller, and `execute<T>(query, data)` gives the result with the type you declare.

## Where the types come from

The types come from `orm.model(query)` (also [`lambdaorm model`](../cli/Commands/Model.md)), which describes the result
of a query: for each field its `name` and `type`, whether it always has a value (`required`), its `enum`, and the
fields of the includes in `children` (the type of a list ends in `[]`). The parameters come from
`orm.parameters(query)`. See [Query metadata](../queries/Metadata.md).
