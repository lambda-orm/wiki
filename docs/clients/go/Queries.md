# Queries {#queries}

A query is the text of a λORM expression ([the query language](../../queries/Query-Language.md)); its variables come
in its data. The gateway runs it with the permissions of the credential, on every transport.

## Execute {#execute}

```go
func (c *Client) Execute(ctx context.Context, query string, data any, options *QueryOptions) (any, error)
func ExecuteInto[T any](ctx context.Context, c *Client, query string, data any, options *QueryOptions) (T, error)
```

- `data` is anything that becomes a JSON object: a `map[string]any`, a struct with `json` tags (the model of
  `dgw build -l go`), a slice for a `bulkInsert`, or `nil` (none).
- `Execute` answers the result as JSON decoded into `any`: a read gives `[]any` of `map[string]any`, numbers as
  `float64`. `ExecuteInto[T]` decodes it into `T`: a slice of structs, a struct, a slice of a type of your own for the
  shape of a `map`.
- A write answers what λORM answers: an insert, the keys it generated; an update or a delete, the rows it changed.

```go
type Product struct {
	ID    int64   `json:"id"`
	Name  string  `json:"name"`
	Price float64 `json:"price"`
}

// a read into the model
products, err := gateway.ExecuteInto[[]Product](ctx, gw,
	"Products.filter(p => p.price > minPrice).sort(p => desc(p.price)).page(1, 10)",
	map[string]any{"minPrice": 50}, nil)

// a map answers its own shape
type byCategory struct {
	Category string  `json:"category"`
	Total    float64 `json:"total"`
}
totals, err := gateway.ExecuteInto[[]byCategory](ctx, gw,
	"Products.map(p => ({ category: p.category.name, total: sum(p.price) }))", nil, nil)

// an insert: the keys it generated
result, err := gw.Execute(ctx, "Categories.insert()", map[string]any{"name": "Drinks"}, nil)
// an update: the rows it changed
changed, err := gw.Execute(ctx, "Products.updateAll(p => ({ price: p.price * 1.1 })).filter(p => p.categoryId == id)",
	map[string]any{"id": 1}, nil)
```

A result that doesn't decode into `T` is an error with the code `internal`. The whole language: [Select](../../queries/Select.md),
[Insert](../../queries/Insert.md), [Update](../../queries/Update.md), [Delete](../../queries/Delete.md),
[Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md).

## How the rows arrive {#rows}

Since 0.14.0, with a gateway ≥ 9.50.0 and over `http(s)://`, the rows come in binary (`application/vnd.lambdaorm.rows`) and go straight
into the type of the program: `ExecuteInto`, the named queries, the transactions and `Stream`. There is nothing to change: the values are the same as with JSON, and with an
older gateway, over WebSocket and over MCP it is JSON.

They are decoded while they arrive, so the whole answer is not in memory. The tags of `encoding/json` and an `UnmarshalJSON` of yours
are respected.

## The options of a query {#options}

`*gateway.QueryOptions` (`nil`: the defaults):

| Field | |
| --- | --- |
| `Stage` | the stage; empty, the one of the connection (`WithStage`, `?stage=`), else the default of the role |
| `View` | the `view.role` the user works with; empty, the first one the credential can use |
| `Context` | `map[string]any`: the keys of the context the schema lets the client choose ([Security](../../data-gateway/Security.md#context)) |
| `IncludeNull` | a read keeps the properties whose value is `null` (left out by default) |
| `IncludeEmpty` | a read keeps the properties whose value is `""` or `[]` (an include without rows) |
| `MaxRows` | a query across sources: the rows it can bring to sort or group in memory |
| `ChunkSize` | the rows of each sentence of a bulk insert ([BulkInsert](../../queries/BulkInsert.md)) |
| `TryAllCan` | passed to λORM as its option `tryAllCan` |
| `BatchSize` | only for [`Stream`](Streams.md): the rows of each batch (1 to 10 000) |

```go
rows, err := gw.Execute(ctx, "Customers.include(p => p.orders)", nil,
	&gateway.QueryOptions{Stage: "default", IncludeNull: true, IncludeEmpty: true})
```

## What a query does, without running it {#metadata}

| Method | Answers |
| --- | --- |
| `Plan(ctx, query, *QueryOptions) (Object, error)` | the sentences it would run, on which source and dialect |
| `Metadata(ctx, query) (Object, error)` | what it reads and returns |
| `Model(ctx, query) ([]Object, error)` | the properties it returns, with their types |
| `Parameters(ctx, query) ([]Object, error)` | the variables it needs, with their types |
| `Constraints(ctx, query) (Object, error)` | the constraints a write checks |

`gateway.Object` is `map[string]any`.

```go
plan, err := gw.Plan(ctx, "Orders.filter(p => p.customerId == id).include(p => p.details)", nil)
params, err := gw.Parameters(ctx, "Products.filter(p => p.price > minPrice)")   // each one: name and type
```

More on what they answer: [Metadata](../../queries/Metadata.md).

## Named queries {#named}

The queries of the projects of the application (`[<namespace>.]<query>`, [projects](../../data-gateway/Admin.md#projects))
run by their name, with their parameters; the client never sees their text.

```go
func (c *Client) Queries(ctx context.Context) ([]NamedQuery, error)
func (c *Client) Query(ctx context.Context, name string, data any, options *QueryOptions) (any, error)
func QueryInto[T any](ctx context.Context, c *Client, name string, data any, options *QueryOptions) (T, error)
```

`NamedQuery` has `Name`, `Description`, `Parameters`, `Model` and `Writes` (whether it writes): only the queries the
credential can use.

```go
queries, err := gw.Queries(ctx)
for _, q := range queries {
	fmt.Println(q.Name, q.Writes)
}
top, err := gateway.QueryInto[[]Product](ctx, gw, "Shop.topProducts", map[string]any{"limit": 5}, nil)
```

On MCP each named query is the tool `query_[<namespace>__]<query>`, its parameters as its arguments; `Query` calls it
for you. `Query` runs only the elements of `type: query` ([REST](../../data-gateway/Rest.md#named-queries)).

## Scripts {#scripts}

A script of λORM runs in the gateway, **in one transaction**: all of it is written, or nothing. The gateway needs
`scripts: { enabled: true }`. Its value is the one of its last statement.

```go
func (c *Client) ExecuteScript(ctx context.Context, script string, data any, options *ScriptOptions) (any, error)
func ExecuteScriptInto[T any](ctx context.Context, c *Client, script string, data any, options *ScriptOptions) (T, error)
```

```go
const insertAndRead = `
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
`
countries, err := gateway.ExecuteScriptInto[[]domain.Country](ctx, gw, insertAndRead,
	map[string]any{"country": country}, nil)
```

`ScriptOptions` embeds `QueryOptions` and adds `Timeout` (ms) and `MaxIterations`. The gateway ignores those
two: its limits are those of its configuration (`scripts: { maxLength, timeoutMs, maxIterations }`). In a script,
`orm.execute(query, data)` and `orm.executeQuery(name, data, options)` (a named query, or a script of a project once
its tests pass). A `throw { status: 422, message: "…" }` fails it with that status, and rolls it back. The language of
the scripts and its limits: [Script](../../usage/Script.md).

## The schema {#schema}

`gw.Schema` is the schema as the gateway loaded it, filtered by the view of the credential. A name that doesn't exist
fails with the code `not_found`.

| Method | Answers |
| --- | --- |
| `Get(ctx)` | the whole schema (`Object`) |
| `Version(ctx)` | its version (`VersionInfo{Version}`) |
| `Domain(ctx)` | the domain: its entities and enums |
| `Entities(ctx)`, `Entity(ctx, name)` | the entities, one entity |
| `Enums(ctx)`, `Enum(ctx, name)` | the enums, one enum |
| `Sources(ctx)`, `Source(ctx, name)` | the sources (`Source{Name, Dialect}`) |
| `Mappings(ctx)`, `Mapping(ctx, name)`, `EntityMapping(ctx, mapping, entity)` | the mappings, one, one entity of one |
| `Stages(ctx)`, `Stage(ctx, name)` | the stages, one stage |
| `Views(ctx)` | the views the credential can use (`[]string`) |
| `Search(ctx, text)` | the entities, properties and relations whose name contains the text, one compact line each (`DomainSearch{Matches, More, Hint, DidYouMean}`: `More` beyond 40) |
| `Describe(ctx, entities)` | some entities, two lines each; the names that don't exist apart, with the closest ones (`DescribedEntities{Entities, NotFound}`) |
| `Typings(ctx)` | the TypeScript declarations of the domain, as text |

`Search` and `Describe` are for a large schema: the same compact text an agent of AI reads over MCP.

```go
found, err := gw.Schema.Search(ctx, "price")
described, err := gw.Schema.Describe(ctx, []string{"Products", "Prodcts"})
// described.NotFound: [{Name: Prodcts, DidYouMean: [Products]}]
```

## The data of a stage {#stage}

`gw.Stage` exports and imports the data of a stage (the `SchemaData` of λORM):

```go
exists, err := gw.Stage.Exists(ctx, "default")
data, err := gw.Stage.Export(ctx, "default")        // Object
err = gw.Stage.Import(ctx, "test", data)            // as Export gives it
```

## The gateway {#gateway}

| Method | Answers | Transports |
| --- | --- | --- |
| `General.Ping(ctx)` | `Pong{Message: "pong", Time}`: the gateway answers, without checking the schema | all (on MCP, its own `ping`, without `Time`) |
| `General.Health(ctx)` | `Health{Message, Time, Uptime}` | all |
| `General.Version(ctx)` | `VersionInfo{Version}` of the gateway | all |
| `General.Schemas(ctx)` | `[]SchemaState{Path, Status, Since, Restarts, Error}`, on a connection to the root of the gateway | REST, WebSocket |
| `Whoami(ctx)` | `*Whoami{Name, Permissions, Schema, Scripts}`: the credential and what it can do | REST; WebSocket and MCP with a gateway ≥ 9.6 |

```go
root, err := gateway.Connect(ctx, "http://localhost:8080")   // without a schema
states, err := root.General.Schemas(ctx)

me, err := gw.Whoami(ctx)
fmt.Println(me.Name, me.Permissions, me.Scripts)
```

## Not available yet {#not-yet}

Two operations of the client are not available yet in the gateway: it answers 501.

- `ExecuteQueued(ctx, query, topic, data, chunk, options)` queues a query for the gateway to run in the background (on
  WebSocket, the notifications `queue.completed` and `queue.failed` tell when it ends: [Streams](Streams.md#on)).
- `Approval(ctx, id)` and `IsApprovalPending(result)`: a write that waits for a person to approve it answers at once an
  `ApprovalPending{Approval, Status, ExpiresAt, Message}`; `Approval` tells its state (`pending`, `approved`, `done`
  with its `Result`, `failed`, `rejected` with its `Reason`, `expired`) ([approvals](../../data-gateway/Security.md#approvals)).

```go
result, err := gw.Execute(ctx, "Products.deleteAll()", nil, nil)
if pending, ok := gateway.IsApprovalPending(result); ok {
	state, err := gw.Approval(ctx, pending.Approval)
	// …
}
```
