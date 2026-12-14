# Errors {#errors}

Every operation that fails throws a `GatewayException`, on any transport. Branch on its `Code`: it is the same on
REST, WebSocket and MCP, and in every client of the Data Gateway ([the codes](../index.md#errors)).

```csharp
try
{
    await gw.ExecuteAsync("Categories.insert()", new { name = "Beverages" });
}
catch (GatewayException e) when (e.Code == ErrorCode.Unique)
{
    Console.WriteLine($"already exists ({e.Category} on {e.Entity}, database code {e.DbCode})");
}
catch (GatewayException e) when (e.Is(ErrorCode.Forbidden))
{
    Console.WriteLine($"not allowed: {e.Message}");
}
catch (GatewayException e)
{
    Console.WriteLine(e);   // "invalid (SchemaError): …": the code, the name and the message
}
```

## GatewayException {#exception}

| Property | |
| --- | --- |
| `Code` | the `ErrorCode`, the same on every transport |
| `Message` | what the gateway said |
| `Name` | the name the gateway gave the error: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `Status` | the HTTP status the gateway answered (also on WebSocket and MCP); 0 when there is none |
| `DbCode` | the code of the database for an error of the database (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `Category` | what kind of failure of the database it is, the same for every dialect (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `Entity`, `Action` | the entity and the action (`insert`, `update`, `delete`, `select`) of the sentence that failed |
| `Suggestions` | for names of the query that don't exist: `Suggestion(Name, DidYouMean)` with the closest ones of the schema |
| `Transport` | the transport the operation went by |
| `Operation` | the operation of the API that failed: `execute`, `entities`, … |

`e.Is(code)` is `e.Code == code`. `ToString()` gives `code (Name): message`.

## The codes {#codes}

| `ErrorCode` | `Text()` | When |
| --- | --- | --- |
| `Invalid` | `invalid` | 400, 415 or 422: the query, the model or a value is wrong (`SchemaError`, `SintaxisError`, `ValidationError`…); a stream of a write; a file of a type its storage doesn't take |
| `Unauthorized` | `unauthorized` | 401: no credential, or a wrong one |
| `Forbidden` | `forbidden` | 403: the credential lacks the permission; interactive transactions disabled; a tool of management that writes without `mcp.adminWrites` |
| `NotFound` | `not_found` | 404: a name the schema doesn't have, a transaction that doesn't exist, or a script's `throw { status: 404 }` |
| `Unique` | `unique` | 409: a unique key |
| `ForeignKey` | `foreign_key` | 409: a foreign key |
| `Conflict` | `conflict` | any other 409: a busy transaction, a command while another runs, a `lambdaORM.yaml` written meanwhile |
| `Timeout` | `timeout` | 408 or 504, or the operation took longer than the `Timeout` of the connection |
| `TooLarge` | `too_large` | 413 |
| `RateLimited` | `rate_limited` | 429: too many requests, or too many transactions open |
| `Unavailable` | `unavailable` | 503: the schema is not ready (it is loading, or it failed) |
| `Internal` | `internal` | any other status (500, 501 of what is [not available yet](Streams.md#not-yet)), or a result that doesn't decode into `T` |
| `Truncated` | `truncated` | MCP: the list was cut at `mcp.maxRows` (see [`TruncatedRows`](Connection.md#options)) |
| `Unsupported` | `unsupported` | the operation is not on that transport: a stream on MCP, `On` and `SubscribeAsync` outside WebSocket, `SchemasAsync` and `Files` on MCP, `RequestAsync` of an admin client over MCP |
| `Transport` | `transport` | the connection failed: refused, closed, a handshake rejected, a stream cut before its end |

`Unique` and `ForeignKey` come from the `Category` the gateway gives; without it, from the codes of the databases
(`ErrorCodes.Of(status, dbCode, category)` is the rule). `code.Text()` is the code as the other clients and `dgw`
write it.

## Cancel and timeout {#cancel}

A cancel of your `CancellationToken` stays an `OperationCanceledException`: it is your decision, not an error of the
gateway. When the `Timeout` of the connection runs out, the client throws a `GatewayException` with
`ErrorCode.Timeout`.

```csharp
using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
try
{
    await gw.ExecuteAsync("Orders.include(p => p.details)", null, null, cts.Token);
}
catch (OperationCanceledException) { /* cancelled by us */ }
catch (GatewayException e) when (e.Code == ErrorCode.Timeout) { /* the timeout of the connection */ }
```

## A name that doesn't exist {#suggestions}

A query with an entity or a property the schema doesn't have fails with `Invalid` or `NotFound`, and `Suggestions`
gives the closest names:

```csharp
catch (GatewayException e) when (e.Suggestions.Count > 0)
{
    foreach (var s in e.Suggestions)
        Console.WriteLine($"{s.Name}? did you mean {string.Join(", ", s.DidYouMean ?? [])}");
}
```

## Retries {#retries}

The client doesn't retry: a retry is a decision of the program, because a write that failed may have been done.

| Code | Retry? |
| --- | --- |
| `Unavailable`, `RateLimited`, `Transport` | yes, with a wait that grows: the gateway or the network will come back |
| `Timeout` | a read, yes; a write, only if it is idempotent (an `UpsertAsync`, a `MergeAsync`), or after reading whether it was done |
| `Conflict` with `Category` `deadlock`, `serialization` or `lock_timeout` | yes, the whole transaction or script again |
| `Invalid`, `Unauthorized`, `Forbidden`, `NotFound`, `Unique`, `ForeignKey`, `TooLarge`, `Truncated`, `Unsupported` | no: the same request fails again |

```csharp
async Task<T> WithRetry<T>(Func<Task<T>> call, int attempts = 4)
{
    for (var i = 1; ; i++)
    {
        try { return await call(); }
        catch (GatewayException e) when (i < attempts && e.Code is ErrorCode.Unavailable or ErrorCode.RateLimited or ErrorCode.Transport)
        {
            await Task.Delay(TimeSpan.FromMilliseconds(200 * Math.Pow(2, i)));
        }
    }
}

var products = await WithRetry(() => gw.ExecuteAsync<List<Product>>("Products.sort(p => p.name)"));
```

With `Microsoft.Extensions.Http.Resilience` or Polly the same rule goes in a policy that handles `GatewayException` by
its `Code`.

## Errors of the admin client {#admin}

`AdminClient` throws the same `GatewayException`. `CommandAsync` turns a job that failed into one, with the status
and the message of the job (`JobError`), and the name of the command as `Operation`. A preview that expired or a
`lambdaORM.yaml` that changed is `Conflict` (409): ask for the preview again.
