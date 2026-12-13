# Usage

These pages show different ways of using λORM with the same example domain (Northwind) on different infrastructures:
a single source, several sources, CQRS with several stages, and a Node.js client connected to a
[Data Gateway](../data-gateway/index.md).

To keep the schemas short, the properties, keys, indexes and relations of the entities, as well as the mappings, are
omitted. The complete schemas are in the [labs](../labs/index.md).

- [Single source](SingleSource.md)
- [Multiple sources](MultipleSources.md)
- [CQRS](Cqrs.md)
- [CQRS with Kafka](CqrsKafka.md)
- [Node.js client](../clients/Node.md)

## Checking the connections

`orm.checkConnections()` opens and releases a connection of each source, so a database that is down, wrong credentials or an environment variable that isn't set show up at start, and not in the first query. It doesn't throw: it answers, for each source, whether the connection opened, in how many milliseconds and why not.

```typescript
await orm.init('./lambdaORM.yaml')
const checks = await orm.checkConnections({ timeout: 5000 })
// [ { source: 'Catalog', ok: true, ms: 12 }, { source: 'Crm', ok: false, ms: 5001, error: 'no answer in 5000 ms' } ]
for (const check of checks.filter(p => !p.ok)) console.error(check.source, check.error)
```

| Option | Description | Default |
| --- | --- | --- |
| `stage` | The sources of this stage. |  |
| `sources` | These sources. |  |
| `timeout` | Milliseconds to wait for each connection. | 10000 |

Without `stage` nor `sources`, it checks every source that has a connection. Since `@lambdaorm/lib` 6.1.0; `checkConnections`, `onDataChange` and `outbox` are part of the `IOrm` interface.

## Considerations

- With both `@lambdaorm/lib` and `@lambdaorm/data-gateway-client-node`, queries can be written as lambda expressions or
  as strings.
- Queries are written against the domain model and do not depend on the infrastructure. A project can start with a
  simple infrastructure and change it later without touching the code.
- Development, test and production environments can have different infrastructures (stages) with the same code.
- Since `@lambdaorm/lib` 5.0.0, a read leaves out the properties whose value is `null`, `""` or `[]`: a row of the
  results above has only the properties with a value. `includeNull` and `includeEmpty` keep them (see
  [Null and empty values](../queries/Select.md#null-and-empty-values)).

Many other use cases can be solved by configuring the schema and writing queries. Explore the
[labs](../labs/index.md) and the rest of this documentation.
