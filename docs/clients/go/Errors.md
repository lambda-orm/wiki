# Errors {#errors}

Every operation that fails returns an `*gateway.Error`. Its `Code` is the same on every transport and in every client
of the Data Gateway: branch on it, not on the message.

```go
_, err := gw.Execute(ctx, "Categories.insert()", map[string]any{"name": "Beverages"}, nil)
if gateway.IsCode(err, gateway.CodeUnique) {
	// already exists
}
var e *gateway.Error
if errors.As(err, &e) {
	fmt.Println(e.Code, e.Name, e.Status, e.DBCode, e.Category, e.Entity, e.Action, e.Suggestions)
}
```

`IsCode(err, code)` also sees an `*Error` wrapped by your own errors (`fmt.Errorf("…: %w", err)`). `err.Error()` is
`<code> (<Name>): <message>`.

## The codes {#codes}

| `Code` | Constant | When |
| --- | --- | --- |
| `invalid` | `CodeInvalid` | 400, 415, 422 or 428: the query, the model or a value is wrong (`SchemaError`, `SintaxisError`, `ValidationError`…); a stream of a write; a transaction already ended |
| `unauthorized` | `CodeUnauthorized` | 401: no credential, or a wrong or expired one |
| `forbidden` | `CodeForbidden` | 403: the credential lacks the permission (the role, the action, `mcp.adminWrites`) |
| `not_found` | `CodeNotFound` | 404: a name the schema doesn't have, a transaction that doesn't exist, or a script's `throw { status: 404 }` |
| `unique` | `CodeUnique` | 409: the database refused a repeated unique key |
| `foreign_key` | `CodeForeignKey` | 409: the database refused a foreign key |
| `conflict` | `CodeConflict` | any other 409; 412 (a file of management changed since it was read) |
| `timeout` | `CodeTimeout` | 408 or 504, or `WithTimeout` or the `ctx` ran out |
| `too_large` | `CodeTooLarge` | 413 |
| `rate_limited` | `CodeRateLimited` | 429: too many requests, or too many transactions open |
| `unavailable` | `CodeUnavailable` | 503: the schema is not ready (it is loading, or failed to load) |
| `internal` | `CodeInternal` | any other status (a 500); a result that doesn't decode into `T` |
| `truncated` | `CodeTruncated` | MCP: the list was cut at `mcp.maxRows` ([`WithTruncatedRows`](Connection.md#options)) |
| `unsupported` | `CodeUnsupported` | the operation is not on that transport (`Stream` and `Files` on MCP, `Subscribe` and `On` outside WebSocket, `General.Schemas` on MCP); in `admin`, a method without a tool or a route of management answering 501; any 501, of what the gateway doesn't have yet |
| `transport` | `CodeTransport` | the connection failed: refused, closed, a handshake rejected, a stream cut |

`gateway.CodeOf(status, dbCode)` gives the code of a status (and, for a 409, the code of the database), as the client
decides it.

## The fields {#fields}

| Field | |
| --- | --- |
| `Code` | the code of the table |
| `Name` | the name the gateway gave the error: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `Status` | the HTTP status the gateway answers it with (also over WebSocket and MCP); 0 when there is none |
| `Message` | what happened, for a person |
| `DBCode` | the code of the database, for an error of the database (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `Category` | what kind of failure of the database it is, the same for every dialect (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout`; `""` when it is not one |
| `Entity`, `Action` | the entity and what the sentence that failed did (`insert`, `update`, `delete`, `select`) |
| `Suggestions` | for a name of the query that doesn't exist, the closest ones: `[{Name: "nme", DidYouMean: ["name"]}]` |
| `Details` | `json.RawMessage`: what the gateway adds to some errors (the version and text of a file that changed, the issues of a schema that is not valid); `nil` without |
| `Transport`, `Operation` | where it happened: `http`, `ws`, `mcp+http`…, and the operation (`execute`, `plan`…) |

`errors.Unwrap(e)` gives the error behind it, when there is one: a `context.DeadlineExceeded`, a network error.

```go
_, err := gw.Execute(ctx, "Products.filter(p => p.nme == 'Chai')", nil, nil)
var e *gateway.Error
if errors.As(err, &e) && e.Code == gateway.CodeInvalid {
	for _, s := range e.Suggestions {
		fmt.Printf("%s? did you mean %v\n", s.Name, s.DidYouMean)
	}
}
```

## Before connecting {#connect}

`Connect` checks the connection string before it opens anything: no URL, an unknown scheme, a parameter other than
`timeout` or `stage`, a credential in the URL, or a user with `:` are plain Go errors (`errors.New`), not an `*Error`:
they are mistakes of the program, not answers of the gateway. Opening the transport (the socket, the session of MCP)
can then fail with `transport` or `unauthorized`.

## Time limits {#timeouts}

An operation ends at the first of `WithTimeout` (30 s by default, or `?timeout=<ms>`) and the deadline of its `ctx`.
Either way the code is `timeout` and `errors.Is(err, context.DeadlineExceeded)` holds. A request that the gateway
itself cut answers 408 or 504: the same code.

```go
ctx, cancel := context.WithTimeout(ctx, 2*time.Second)
defer cancel()
_, err := gw.Execute(ctx, "Orders.include(p => p.details)", nil, nil)
if errors.Is(err, context.DeadlineExceeded) {
	// gateway.IsCode(err, gateway.CodeTimeout) too
}
```

## Retries {#retries}

The client doesn't retry: an operation is sent once, and a write may have been done even when its answer was lost.
What is worth retrying, and only when the operation is safe to repeat (a read, or a write that is idempotent):

| | |
| --- | --- |
| `unavailable` | the schema is loading: wait and retry |
| `rate_limited` | wait longer each time |
| `timeout`, `transport` | retry a read; for a write, check first whether it was done |
| `Category` `deadlock`, `serialization`, `lock_timeout` | the database gave up the transaction: retry the whole of it (the script, or the work of `Transaction`) |

Never retry `invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`, `conflict`: the same request
gets the same answer.

```go
func withRetry[T any](ctx context.Context, do func() (T, error)) (T, error) {
	var zero T
	for attempt := 1; ; attempt++ {
		v, err := do()
		var e *gateway.Error
		retry := errors.As(err, &e) && (e.Code == gateway.CodeUnavailable || e.Code == gateway.CodeRateLimited ||
			e.Category == "deadlock" || e.Category == "serialization")
		if !retry || attempt == 4 {
			return v, err
		}
		select {
		case <-time.After(time.Duration(attempt*attempt) * 200 * time.Millisecond):
		case <-ctx.Done():
			return zero, ctx.Err()
		}
	}
}
```

## MCP {#mcp}

On MCP an error comes as the result of a tool marked `isError`, with its name, status, code and details in its
`structuredContent`: the client reads it into the same `*Error`. A JSON-RPC error of the server (`gateway.RPCError`)
is `unauthorized` when it is not authenticated (-32001) and `invalid` otherwise (an unknown tool, invalid arguments).
`gateway.ToolResult(transport, result)` reads the result of a `tools/call` of your own the same way.

The codes for every client, and the statuses of each transport: [Clients](../index.md#errors).
