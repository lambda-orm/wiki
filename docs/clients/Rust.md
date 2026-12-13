# Rust client {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (crate
`lambdaorm_gateway`) is the same client in Rust: the same connection strings, the same five transports, the same
operations and the same error codes, and it passes the same conformance suite. It is `async`, on
[tokio](https://tokio.rs), and needs Rust 1.80 or later; it uses `reqwest` and `tokio-tungstenite` (with rustls) and
`serde_json`.

## Before you start {#before-you-start}

These steps use the gateway of [Getting started](../data-gateway/GettingStarted.md)
(Northwind, its steps 1 to 3: `docker compose up -d` and the data imported):

| Transport | Connection string | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | the default choice |
| WebSocket | `ws://localhost:8083/` | one connection for every operation; subscriptions and notifications |
| MCP | `mcp+http://localhost:8081/` | when only the port of MCP is open |

The path after the port is the **route of the schema**: `/` there, because that example serves a single schema at the
root; in a gateway with several, `http://gateway:8080/iot/v1`. The credentials are its keys `reader-demo-key` (reads)
and `backend-demo-key` (writes too).

## 1. Create the project {#rust-in-a-project}

```sh
cargo new shop && cd shop
```

## 2. Add the client

```sh
cargo add lambdaorm-data-gateway-client serde_json
cargo add serde --features derive
cargo add tokio --features macros,rt-multi-thread
```

## 3. Say where the gateway is

The same variables as in Node and Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

## 4. Connect, query, handle the errors

`src/main.rs`:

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
async fn main() -> Result<(), lambdaorm_gateway::Error> {
    // "" takes DATA_GATEWAY_URL; the key, DATA_GATEWAY_API_KEY (or Options::new().api_key(…))
    let gw = Client::connect("", Options::new()).await?;

    let products: Vec<Product> = gw
        .execute_as(
            "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
            json!({ "minPrice": 50 }),
            None,
        )
        .await?;
    for p in &products {
        println!("{} {:.2}", p.name, p.price);
    }

    match gw.execute("Categories.insert()", json!({ "name": "Beverages" }), None).await {
        Ok(_) => println!("added"),
        Err(e) if e.is(ErrorCode::Unique) => println!("it already exists"),
        Err(e) => println!("{}: {}", e.code, e.message),
    }
    gw.close().await;
    Ok(())
}
```

## 5. Run it

```sh
cargo run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

and with the key that writes, the database refuses the repeated category, with the same code on every database:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key cargo run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

`execute_as::<T>` decodes the result into a type (a struct that derives `Deserialize`, a `Vec` of them); `execute`
gives it as a `serde_json::Value`. `data` is anything `Serialize`: `json!({ … })`, a struct of yours, or `()` for none.

## 6. Another transport

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ cargo run          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ cargo run    # MCP
```

## 7. In a server

A `Client` can be cloned: the clones share one connection, so it goes in the state of the application. With
[axum](https://github.com/tokio-rs/axum) (`cargo add axum`):

```rust
use axum::{extract::State, http::StatusCode, routing::get, Json, Router};
use lambdaorm_gateway::{Client, ErrorCode, Options};
use serde_json::Value;

async fn products(State(gw): State<Client>) -> Result<Json<Value>, (StatusCode, String)> {
    gw.execute("Products.map(p => ({ name: p.name, price: p.price })).page(1, 20)", (), None)
        .await
        .map(Json)
        .map_err(|e| match e.code {
            ErrorCode::Forbidden => (StatusCode::FORBIDDEN, "forbidden".into()),
            _ => (StatusCode::BAD_GATEWAY, e.to_string()),
        })
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let gw = Client::connect("", Options::new()).await?;
    let app = Router::new().route("/products", get(products)).with_state(gw);
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    axum::serve(listener, app).await?;
    Ok(())
}
```

## What else it does {#rust-more}

The options of a query, `QueryOptions`, have since 0.2.0 `include_null` and `include_empty`: since the gateway 6.0.0
a read leaves out the properties whose value is `null`, `""` or `[]`, and they keep them
(`Some(&QueryOptions { include_null: Some(true), ..Default::default() })`; [the options](index.md#options)).

The options of `connect`, as a builder: `Options::new().api_key(…)`, `.api_key_header(…)`, `.token(…)`,
`.token_fn(|| async { … })` (the token of an identity provider, asked for on every request), `.header(…)`,
`.timeout(…)` (30 s by default), `.stage(…)` and `.truncated_rows()` (MCP: the rows cut at `mcp.maxRows` instead of
the error `Truncated`). The rest of the API is the one of Node with the names of Rust: `execute_script`,
`execute_queued`, `plan`, `metadata`, `queries`, `query`, `approval`, `whoami`, `gw.schema().search(…)`,
`gw.stage().export(…)`, `gw.general().health()`, … An error is a `lambdaorm_gateway::Error` with its `code`, `name`,
`status`, `db_code` and `suggestions`. Over a `ws://` connection, `subscribe` is told of the
[changes of the data](../data-gateway/Changes.md) and `on` receives the [notifications](../data-gateway/WebSocket.md#notifications):

```rust
let sub = gw
    .subscribe(SubscribeTarget::Entity("Orders".into()), |e| {
        println!("{} {:?}", e.kind, e.params.get("action")) // on the task that reads the socket: don't block it
    })
    .await?;
// …
sub.unsubscribe().await?;
```

### The gateway, its types and its files {#gateway-files}

Since 0.4.0, what the gateway 8 serves besides the queries: `gw.general().ping()`, `gw.general().schemas()` (on a connection to the root of the gateway, `http://localhost:8080`), `gw.schema().typings()` and `gw.files()` (`list()`, `upload(entity, property, &FileUploadRequest { name, kind, size })`, `url(entity, property, key)`; `kind` is the MIME type, sent as `type`). Typings, schemas and the files are on REST and
WebSocket; on MCP they fail with the code `unsupported` ([the operations](index.md#gateway-files)).

```rust
let pong = gw.general().ping().await?;          // pong.message == "pong"
let typings = gw.schema().typings().await?;     // the TypeScript declarations of the domain
let files = gw.files().list().await?;           // the properties that keep files
```

### Reading in streaming {#stream}

Since 0.5.0, `gw.stream(query, data, options)` gives a `RowStream`: the rows of a query a batch at a time as the
gateway reads them (`next_batch()`, or `next_batch_as::<T>()` decoded into a type; `None` at the end), never the
whole result in memory, `QueryOptions::batch_size` rows each (1 to 10 000). Dropping it, or `close()`, before its end
stops the read in the gateway.

```rust
let options = QueryOptions { batch_size: Some(500), ..Default::default() };
let mut stream = gw
    .stream("Products.map(p => ({ name: p.name, price: p.price }))", json!({}), Some(&options))
    .await?;
while let Some(products) = stream.next_batch_as::<Product>().await? {
    for p in &products {
        println!("{} {:.2}", p.name, p.price);
    }
}
```

It needs a gateway 8.2 or later, on REST (`POST /execute` with `Accept: application/x-ndjson`) and WebSocket
(`query.stream`); on MCP it fails with the code `unsupported`. Only reads: a write, or a query across sources, fails
with the code `invalid` (`StreamNotSupportedError`). An error after the first rows comes in the loop, with the same
code as a query's; a stream cut before its end is the code `transport` ([all the clients](index.md#stream)).

Since 0.5.0, REST asks for its answers compressed (`Accept-Encoding: gzip, br`, the `gzip` and `brotli` features of `reqwest`) and uncompresses them: a large result of a gateway with
`server.compression` (8.2) travels several times smaller.
