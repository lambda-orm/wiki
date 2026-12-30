# Queries {#queries}

A query is the text of a λORM expression ([the query language](../../queries/Query-Language.md)); its variables come
in its data. The gateway runs it with the permissions of the credential, on every transport.

## Execute {#execute}

```rust
pub async fn execute(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<Value>
pub async fn execute_as<T: DeserializeOwned>(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<T>
```

- `data` is anything `Serialize` that becomes a JSON object: `json!({ … })`, a struct (the model of
  `dgw build -l rust`), a slice for a `bulkInsert`, or `()` for nothing.
- `execute` answers the result as a `serde_json::Value`; `execute_as::<T>` decodes it into `T`: a `Vec` of structs, a
  struct, a type of your own for the shape of a `map`.
- A write answers what λORM answers: an insert, the keys it generated; an update or a delete, the rows it changed.

```rust
#[derive(Deserialize)]
struct Product {
    id: i64,
    name: String,
    price: f64,
}

// a read into a type
let products: Vec<Product> = gw
    .execute_as("Products.filter(p => p.price > minPrice).sort(p => desc(p.price)).page(1, 10)", json!({ "minPrice": 50 }), None)
    .await?;

// a map answers its own shape
#[derive(Deserialize)]
struct ByCategory {
    category: String,
    total: f64,
}
let totals: Vec<ByCategory> = gw
    .execute_as("Products.map(p => ({ category: p.category.name, total: sum(p.price) }))", (), None)
    .await?;

// an insert: the keys it generated
let inserted = gw.execute("Categories.insert()", json!({ "name": "Drinks" }), None).await?;
// an update: the rows it changed
let changed = gw
    .execute("Products.updateAll(p => ({ price: p.price * 1.1 })).filter(p => p.categoryId == id)", json!({ "id": 1 }), None)
    .await?;
```

Data that is not JSON is `ErrorCode::Invalid`; a result that doesn't decode into `T`, `ErrorCode::Internal`. The whole
language: [Select](../../queries/Select.md), [Insert](../../queries/Insert.md), [Update](../../queries/Update.md),
[Delete](../../queries/Delete.md), [Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md).

## How the rows arrive {#rows}

Since 0.11.0, with a gateway ≥ 9.50.0 and over `http(s)://`, the rows come in binary (`application/vnd.lambdaorm.rows`) and go straight
into the type of the program: `execute_as`, the named queries, the transactions and `stream`. There is nothing to change: the values are the same as with JSON, and with an
older gateway, over WebSocket and over MCP it is JSON.

They are decoded by the `Deserialize` of the type, when the answer is complete. To have the rows while they arrive, use
[`stream`](Streams.md#stream).

## The options of a query {#options}

`QueryOptions` (`None`: the defaults); every field is an `Option`:

| Field | |
| --- | --- |
| `stage` | the stage; `None`, the one of the connection (`.stage`, `?stage=`), else the default of the role |
| `view` | the `view.role` the user works with; `None`, the first one the credential can use |
| `context` | `Object` (`serde_json::Map`): the keys of the context the schema lets the client choose ([Security](../../data-gateway/Security.md#context)) |
| `include_null` | a read keeps the properties whose value is `null` (left out by default) |
| `include_empty` | a read keeps the properties whose value is `""` or `[]` (an include without rows) |
| `max_rows` | a query across sources: the rows it can bring to sort or group in memory |
| `chunk_size` | the rows of each sentence of a bulk insert ([BulkInsert](../../queries/BulkInsert.md)) |
| `try_all_can` | passed to λORM as its option `tryAllCan` |
| `batch_size` | only for [`stream`](Streams.md): the rows of each batch (1 to 10 000) |

```rust
let options = QueryOptions { include_null: Some(true), include_empty: Some(true), ..Default::default() };
let rows = gw.execute("Customers.include(p => p.orders)", (), Some(&options)).await?;
```

## What a query does, without running it {#metadata}

| Method | Answers |
| --- | --- |
| `plan(query, options) -> Result<Object>` | the sentences it would run, on which source and dialect |
| `metadata(query) -> Result<Object>` | what it reads and returns |
| `model(query) -> Result<Vec<Object>>` | the properties it returns, with their types |
| `parameters(query) -> Result<Vec<Object>>` | the variables it needs, with their types |
| `constraints(query) -> Result<Object>` | the constraints a write checks |

`Object` is `serde_json::Map<String, Value>`.

```rust
let plan = gw.plan("Orders.filter(p => p.customerId == id).include(p => p.details)", None).await?;
let params = gw.parameters("Products.filter(p => p.price > minPrice)").await?;   // each one: name and type
```

More on what they answer: [Metadata](../../queries/Metadata.md).

## Named queries {#named}

The queries of the projects of the application (`[<namespace>.]<query>`, [projects](../../data-gateway/Admin.md#projects))
run by their name, with their parameters; the client never sees their text.

```rust
pub async fn queries(&self) -> Result<Vec<NamedQuery>>
pub async fn query(&self, name: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<Value>
pub async fn query_as<T: DeserializeOwned>(&self, name: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<T>
```

`NamedQuery` has `name`, `description`, `parameters`, `model` and `writes` (whether it writes): only the queries the
credential can use.

```rust
for q in gw.queries().await? {
    println!("{} {}", q.name, q.writes);
}
let top: Vec<Product> = gw.query_as("Shop.topProducts", json!({ "limit": 5 }), None).await?;
```

On MCP each named query is the tool `query_[<namespace>__]<query>`, its parameters as its arguments; `query` calls it
for you. `query` runs only the elements of `type: query` ([REST](../../data-gateway/Rest.md#named-queries)).

## Scripts {#scripts}

A script of λORM runs in the gateway, **in one transaction**: all of it is written, or nothing. The gateway needs
`scripts: { enabled: true }`. Its value is the one of its last statement.

```rust
pub async fn execute_script(&self, script: &str, data: impl Serialize, options: Option<&ScriptOptions>) -> Result<Value>
pub async fn execute_script_as<T: DeserializeOwned>(&self, script: &str, data: impl Serialize, options: Option<&ScriptOptions>) -> Result<T>
```

```rust
const INSERT_AND_READ: &str = r#"
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
"#;
let countries: Vec<Country> = gw.execute_script_as(INSERT_AND_READ, json!({ "country": country }), None).await?;
```

`ScriptOptions` has `query` (a `QueryOptions`), `timeout` (ms) and `max_iterations`. The gateway ignores those two: its
limits are those of its configuration (`scripts: { maxLength, timeoutMs, maxIterations }`). In a script,
`orm.execute(query, data)` and `orm.executeQuery(name, data, options)` (a named query, or a script of a project once
its tests pass). A `throw { status: 422, message: "…" }` fails it with that status, and rolls it back. The language of
the scripts and its limits: [Script](../../usage/Script.md).

## The schema {#schema}

`gw.schema()` is the schema as the gateway loaded it, filtered by the view of the credential. A name that doesn't
exist fails with `ErrorCode::NotFound`.

| Method | Answers |
| --- | --- |
| `get()` | the whole schema (`Object`) |
| `version()` | its version (`VersionInfo { version }`) |
| `domain()` | the domain: its entities and enums |
| `entities()`, `entity(name)` | the entities, one entity |
| `enums()`, `enum_(name)` | the enums, one enum |
| `sources()`, `source(name)` | the sources (`Source { name, dialect }`) |
| `mappings()`, `mapping(name)`, `entity_mapping(mapping, entity)` | the mappings, one, one entity of one |
| `stages()`, `stage(name)` | the stages, one stage |
| `views()` | the views the credential can use (`Vec<String>`) |
| `search(text)` | the entities, properties and relations whose name contains the text, one compact line each (`DomainSearch { matches, more, hint, did_you_mean }`: `more` beyond 40) |
| `describe(&[…])` | some entities, two lines each; the names that don't exist apart, with the closest ones (`DescribedEntities { entities, not_found }`) |
| `typings()` | the TypeScript declarations of the domain, as text |

`search` and `describe` are for a large schema: the same compact text an agent of AI reads over MCP.

```rust
let found = gw.schema().search("price").await?;
let described = gw.schema().describe(&["Products", "Prodcts"]).await?;
// described.not_found: [Suggestion { name: "Prodcts", did_you_mean: ["Products"] }]
```

## The data of a stage {#stage}

`gw.stage()` exports and imports the data of a stage (the `SchemaData` of λORM):

```rust
let exists = gw.stage().exists("default").await?;
let data = gw.stage().export("default").await?;     // Object
gw.stage().import("test", &data).await?;            // as export gives it
```

## The gateway {#gateway}

| Method | Answers | Transports |
| --- | --- | --- |
| `general().ping()` | `Pong { message: "pong", time }`: the gateway answers, without checking the schema | all (on MCP, its own `ping`, without `time`) |
| `general().health()` | `Health { message, time, uptime }` | all |
| `general().version()` | `VersionInfo { version }` of the gateway | all |
| `general().schemas()` | `Vec<SchemaState { path, status, since, restarts, error }>`, on a connection to the root of the gateway | REST, WebSocket |
| `whoami()` | `Whoami { name, permissions, schema, scripts, other }`: the credential and what it can do | REST; WebSocket and MCP with a gateway ≥ 9.6 |

```rust
let root = Client::connect("http://localhost:8080", Options::new()).await?;   // without a schema
let states = root.general().schemas().await?;

let me = gw.whoami().await?;
println!("{} {:?} {}", me.name, me.permissions, me.scripts);
```

## Not available yet {#not-yet}

Two operations of the client are not available yet in the gateway: it answers 501.

- `execute_queued(query, topic, data, chunk, options)` queues a query for the gateway to run in the background (on
  WebSocket, the notifications `queue.completed` and `queue.failed` tell when it ends: [Streams](Streams.md#on)).
- `approval(id)` and `is_approval_pending(&result)`: a write that waits for a person to approve it answers at once an
  `ApprovalPending { approval, status, expires_at, message }`; `approval` tells its state (`Approval { id, status,
  result, error, reason, expires_at }`: `pending`, `approved`, `done`, `failed`, `rejected`, `expired`)
  ([approvals](../../data-gateway/Security.md#approvals)).

```rust
use lambdaorm_gateway::is_approval_pending;

let result = gw.execute("Products.deleteAll()", (), None).await?;
if let Some(pending) = is_approval_pending(&result) {
    let state = gw.approval(&pending.approval).await?;
}
```
