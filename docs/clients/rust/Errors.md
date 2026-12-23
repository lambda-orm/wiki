# Errors {#errors}

Every operation that fails returns a `lambdaorm_gateway::Error` (`lambdaorm_gateway::Result<T>` is
`Result<T, Error>`). Its `code` is the same on every transport and in every client of the Data Gateway: match on it,
not on the message.

```rust
use lambdaorm_gateway::ErrorCode;

match gw.execute("Categories.insert()", json!({ "name": "Beverages" }), None).await {
    Err(e) if e.is(ErrorCode::Unique) => println!("already exists"),
    Err(e) => println!("{} {:?} {} {:?} {:?}", e.code, e.name, e.status, e.db_code, e.suggestions),
    Ok(inserted) => println!("{inserted}"),
}
```

`Error` implements `std::error::Error` and `Display` (`<code> (<name>): <message>`), so `?` takes it into a
`Box<dyn std::error::Error>`. It is `Clone` and `Debug`.

## The codes {#codes}

| `ErrorCode` | `as_str()` | When |
| --- | --- | --- |
| `Invalid` | `invalid` | 400, 415 or 422: the query, the model or a value is wrong (`SchemaError`, `SintaxisError`, `ValidationError`…); data that is not JSON; a stream of a write; a transaction already ended; a connection string that is not valid |
| `Unauthorized` | `unauthorized` | 401: no credential, or a wrong or expired one |
| `Forbidden` | `forbidden` | 403: the credential lacks the permission (the role, the action, `mcp.adminWrites`) |
| `NotFound` | `not_found` | 404: a name the schema doesn't have, a transaction that doesn't exist, or a script's `throw { status: 404 }` |
| `Unique` | `unique` | 409: the database refused a repeated unique key |
| `ForeignKey` | `foreign_key` | 409: the database refused a foreign key |
| `Conflict` | `conflict` | any other 409 |
| `Timeout` | `timeout` | 408 or 504, or the timeout of the connection (`.timeout`, `?timeout=`) ran out |
| `TooLarge` | `too_large` | 413 |
| `RateLimited` | `rate_limited` | 429: too many requests, or too many transactions open |
| `Unavailable` | `unavailable` | 503: the schema is not ready (it is loading, or failed to load) |
| `Internal` | `internal` | any other status (a 500); a result that doesn't decode into `T` |
| `Truncated` | `truncated` | MCP: the list was cut at `mcp.maxRows` ([`.truncated_rows()`](Connection.md#options)) |
| `Unsupported` | `unsupported` | the operation is not on that transport (`stream` and `files()` on MCP, `subscribe` and `on` outside WebSocket, `general().schemas()` on MCP); in `admin`, `send` over MCP or a route of management answering 501; any 501, of what the gateway doesn't have yet |
| `Transport` | `transport` | the connection failed: refused, closed, a handshake rejected, a stream cut |

`ErrorCode::of(status, db_code)` gives the code of a status (and, for a 409, of the code of the database), as the
client decides it. `ErrorCode` is `Serialize`/`Deserialize` in snake case, as `as_str()`.

## The fields {#fields}

| Field | |
| --- | --- |
| `code` | the code of the table |
| `name` | `Option<String>`: the name the gateway gave the error: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `status` | `u16`: the HTTP status the gateway answers it with (also over WebSocket and MCP); 0 when there is none |
| `message` | what happened, for a person |
| `db_code` | `Option<String>`: the code of the database, for an error of the database (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `category` | `Option<String>`: what kind of failure of the database it is, the same for every dialect (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `entity`, `action` | `Option<String>`: the entity and what the sentence that failed did (`insert`, `update`, `delete`, `select`) |
| `suggestions` | `Vec<Suggestion { name, did_you_mean }>`: for a name of the query that doesn't exist, the closest ones |
| `transport`, `operation` | `Option`s: where it happened (`Transport::Http`, `Transport::WebSocket`…) and the operation (`execute`, `plan`…) |

```rust
if let Err(e) = gw.execute("Products.filter(p => p.nme == 'Chai')", (), None).await {
    for s in &e.suggestions {
        println!("{}? did you mean {:?}", s.name, s.did_you_mean);
    }
}
```

## Time limits {#timeouts}

Every operation is bounded by the timeout of the connection (`Options::timeout`, 30 s by default, or `?timeout=<ms>`):
past it, `ErrorCode::Timeout`. A request that the gateway itself cut answers 408 or 504: the same code. For a shorter
limit on one call, wrap it in `tokio::time::timeout`; dropping the future abandons the request on the client side.

## Retries {#retries}

The client doesn't retry: an operation is sent once, and a write may have been done even when its answer was lost.
What is worth retrying, and only when the operation is safe to repeat (a read, or a write that is idempotent):

| | |
| --- | --- |
| `Unavailable` | the schema is loading: wait and retry |
| `RateLimited` | wait longer each time |
| `Timeout`, `Transport` | retry a read; for a write, check first whether it was done |
| `category` `deadlock`, `serialization`, `lock_timeout` | the database gave up the transaction: retry the whole of it (the script, or the work of `transaction`) |

Never retry `Invalid`, `Unauthorized`, `Forbidden`, `NotFound`, `Unique`, `ForeignKey`, `Conflict`: the same request
gets the same answer.

```rust
use std::time::Duration;
use lambdaorm_gateway::{Error, ErrorCode};

async fn with_retry<T, F, Fut>(mut call: F) -> Result<T, Error>
where
    F: FnMut() -> Fut,
    Fut: std::future::Future<Output = Result<T, Error>>,
{
    let mut attempt = 1u32;
    loop {
        match call().await {
            Err(e) if attempt < 4
                && (matches!(e.code, ErrorCode::Unavailable | ErrorCode::RateLimited)
                    || matches!(e.category.as_deref(), Some("deadlock" | "serialization"))) =>
            {
                tokio::time::sleep(Duration::from_millis(200 * u64::from(attempt * attempt))).await;
                attempt += 1;
            }
            other => return other,
        }
    }
}

let products = with_retry(|| gw.execute("Products.page(1, 10)", (), None)).await?;
```

## MCP {#mcp}

On MCP an error comes as the result of a tool marked `isError`, with its name, status and code in its
`structuredContent`: the client reads it into the same `Error`. A JSON-RPC error of the server is `Unauthorized` when
it is not authenticated and `Invalid` otherwise (an unknown tool, invalid arguments).

The codes for every client, and the statuses of each transport: [Clients](../index.md#errors).
