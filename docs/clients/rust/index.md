# Rust client {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (0.8.0, crate
`lambdaorm_gateway`) is the Rust client of the Data Gateway: the same API as the other clients, over every transport,
`async` on [tokio](https://tokio.rs). It needs Rust 1.80 or later; its dependencies are `reqwest` and
`tokio-tungstenite` (with rustls), `serde`, `serde_json` and `url`.

```sh
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

## Step by step {#step-by-step}

These steps use the gateway of [Getting started](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
and the data imported). Its keys are `reader-demo-key` (reads) and `backend-demo-key` (writes too).

**1. The project.**

```sh
cargo new shop && cd shop
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

**2. Where the gateway is**, in the environment:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Connect, query, handle the errors.** `src/main.rs`:

```rust
use lambdaorm_gateway::{Client, ErrorCode, Options};
use serde::Deserialize;
use serde_json::json;

#[derive(Deserialize)]
struct Product {
    name: String,
    price: f64,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // "" takes DATA_GATEWAY_URL; the key, DATA_GATEWAY_API_KEY
    let gw = Client::connect("", Options::new()).await?;
    let products: Vec<Product> = gw
        .execute_as(
            "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
            json!({ "minPrice": 50 }),
            None,
        )
        .await?;
    for p in &products {
        println!("{} {}", p.name, p.price);
    }
    match gw.execute("Categories.insert()", json!({ "name": "Beverages" }), None).await {
        Err(e) if e.is(ErrorCode::Unique) => println!("it already exists"),
        Err(e) => println!("{}: {}", e.code.as_str(), e),
        Ok(_) => {}
    }
    gw.close().await;
    Ok(())
}
```

**4. Run it.**

```sh
cargo run
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

With `DATA_GATEWAY_API_KEY=backend-demo-key` the write reaches the database, which refuses the repeated category: `it
already exists`. With `DATA_GATEWAY_URL=ws://localhost:8083/` or `mcp+http://localhost:8081/` the same code goes by
WebSocket or MCP.

## Connect {#connect}

`Client::connect(url, options)` gives a `Client` that can be cloned and used from several tasks (the clones share the
connection); `close()` closes it. `data` is anything `Serialize` (`json!({ … })`, a struct, `()` for nothing).

| `Options` | Environment | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | the connection string when `connect` gets `""` |
| `.api_key(key)` | `DATA_GATEWAY_API_KEY` | sent as `X-Api-Key` |
| `.token(token)`, `.token_fn(…)` | `DATA_GATEWAY_TOKEN` | sent as `Authorization: Bearer`; the function is asked on every request |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | a user of the gateway and its password, as `Authorization: Basic` |
| `.header(name, value)`, `.timeout(duration)`, `.stage(stage)` | | another header, the time of each operation (30 s), the stage of every query |
| `.traceparent(…)` | | the W3C context of the trace of each request |
| `.truncated_rows()` | | MCP: a list cut at `mcp.maxRows` gives its rows instead of the error `Truncated` |

## Queries {#queries}

| | |
| --- | --- |
| `execute(query, data, options)` → `Value`, `execute_as::<T>(…)` | runs a query: its rows, or what a write answers |
| `execute_script(script, data, options)`, `execute_script_as::<T>` | a script of λORM in one transaction (`scripts.enabled`) |
| `queries()`, `query(name, data, options)`, `query_as::<T>` | the named queries, and one by its name |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | what a query would run, read, return, need and check |
| `schema().entities()`, `.entity(name)`, `.search(text)`, `.describe(&[…])`, … | the schema as the gateway loaded it |
| `stage().exists(s)`, `.export(s)`, `.import(s, data)` | the data of a stage |
| `general().version()`, `.health()`, `.ping()`, `.schemas()`, `schema().typings()`, `whoami()` | [the gateway](../index.md#gateway-files) |

## Repositories {#repositories}

[`dgw build -l rust`](../cli/index.md#build) writes `model.rs` (a struct per entity, with serde, and the metamodel of each
entity for the typed queries), a repository per entity and `mod.rs`. A repository is a `Repository::<T>`: `insert`,
`bulk_insert`, `update`, `merge`, `upsert`, `delete`, `bulk_delete`, `bulk_merge`, `list`, and `query()`, a query by
its clauses (`filter`, `include`, `having`, `map`, `sort`, `page`) that runs with `execute`, `execute_as::<R>`, `list`,
`first`, `delete_all`, `update_all`.

```sh
dgw build -l rust --out src/domain    # model.rs, country_repository.rs, state_repository.rs, mod.rs
```

```rust
let countries = CountryRepository::new(&client);
countries.insert(&country, &["p => p.states"]).await?;
let argentina = countries.query().filter("p => p.iso3 == iso3").include("p => p.states").first(json!({ "iso3": "ARG" })).await?;
let page = countries.query().sort("p => p.name").page(1, 20).list(json!({})).await?;
```

## Typed queries {#typed}

The module `typed` builds the queries with the metamodel `dgw build -l rust` writes: the properties and relations of
each entity are constants, and a comparison between different types, or a field of another entity in a filter, doesn't
compile. The values a query meets go to its data as variables (`_v1`, `_v2`…), never into its text; `var("name")` is a
variable of your data. A repository runs them: `fetch` (its rows into the model), `fetch_as::<R>` (into a type of its
own) and `count` (the rows of a write).

```rust
use lambdaorm_gateway::typed::{count, select, var, Entity};

let by_letter = Countries::filter(Countries::NAME.starts_with("A"))
    .map(select().named("country", Countries::NAME).named("code", Countries::ISO3))
    .sort([Countries::NAME.asc()]);
let rows: Vec<Row> = countries.fetch_as(&by_letter, ()).await?;

let query = Countries::filter(Countries::ISO3.eq("ARG"))
    .include([Countries::STATES.with(|s| s.filter(States::NAME.starts_with("B")).sort([States::NAME.asc()]))]);
let argentina = countries.fetch(&query, ()).await?.remove(0);
```

## Transactions {#transactions}

`execute_script` runs a script of λORM in one transaction. An interactive transaction (gateway ≥ 9.6,
`transactions.enabled` and the action `transaction`) stays open across calls, over REST, WebSocket and MCP:
`transaction` commits when the work returns `Ok` and rolls back on an error; `begin` gives the `Transaction` to
`commit` or `rollback` yourself.

```rust
gw.transaction(None, |tx| async move {
    let category = tx.execute("Categories.insert()", json!({ "name": "Drinks" }), None).await?;
    tx.execute("Products.insert()", json!({ "name": "Mate", "categoryId": category["id"], "price": 10 }), None).await?;
    Ok(())
})
.await?;
```

## Streams {#stream}

`stream(query, data, options)` gives a `RowStream` (REST and WebSocket): `next_batch()` or `next_batch_as::<T>()` give
its rows a batch at a time as the gateway reads them, `batch_size` rows each; dropping it or `close()` before its end
stops the read in the gateway ([streaming](../index.md#stream)).

```rust
let options = QueryOptions { batch_size: Some(500), ..Default::default() };
let mut s = gw.stream("Orders.include(p => p.details)", (), Some(&options)).await?;
while let Some(orders) = s.next_batch_as::<Order>().await? {
    process(orders);
}
```

## Admin client {#admin}

`lambdaorm_gateway::admin::AdminClient` is the client of the `management` port: sessions, workspaces, the
`lambdaORM.yaml`, the commands of λORM as jobs (`command`, from its preview to its result), `build`, `structure`. Over
REST by default, or over the MCP of management with `with_transport(AdminTransport::Mcp)`
([the admin client](../index.md#admin)); `tools()` and `call_tool(name, args)` on both. The tools that write need
`mcp.adminWrites: true` in the gateway: without it, `ErrorCode::Forbidden`.

```rust
let mut admin = AdminClient::new("http://localhost:9292")?.with_transport(AdminTransport::Mcp);
admin.login(Credential::api_key(&std::env::var("LAB_API_KEY")?, None), ClientInfo::default()).await?;   // always REST
let file = admin.read_schema("lab").await?;                                                             // admin_schema_get
let request = CommandRequest { stage: Some("default".into()), ..Default::default() };
let job = admin.command("lab", "push", &request, RunRequest::default()).await?;
admin.logout().await?;
```

## Errors {#errors}

Every operation that fails returns a `lambdaorm_gateway::Error`, with a `code` that is the same on every transport
([the codes](../index.md#errors)): `e.is(ErrorCode::Unique)`; `name`, `status`, `db_code`, `category`, `entity`, `action`
and `suggestions` say more. `code.as_str()` is the code as the other clients write it.

## Labs {#labs}

The [Rust labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic) | `dgw build`, insert and query into the model |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries) | include, sort, page, map, aggregates, variables |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository) | the repositories `dgw build` writes |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/04-repository-query) | the queries of a repository by their clauses |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction) | several writes in one script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query) | the metamodel `Countries`, checked by the compiler |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch) | the databases against the schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull) | the schema from the databases |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect) | the schema from a data file |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate) | the schema, the tables and the data from a data file |
