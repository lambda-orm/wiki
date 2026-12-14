# Errors {#errors}

Every operation that fails raises a `GatewayError`, on any transport. Branch on its `code`, an `ErrorCode`: it is the
same on REST, WebSocket and MCP, and in every client of the Data Gateway ([the codes](../index.md#errors)). A
connection string that is wrong raises `ValueError` instead.

```python
from lambdaorm_gateway import ErrorCode, GatewayError

try:
    gw.execute("Categories.insert()", {"name": "Beverages"})
except GatewayError as error:
    if error.code is ErrorCode.UNIQUE:
        print(f"already exists ({error.category} on {error.entity}, database code {error.db_code})")
    elif error.code is ErrorCode.FORBIDDEN:
        print("not allowed:", error.message)
    else:
        print(error)   # "invalid (SchemaError): …": the code, the name and the message
```

## GatewayError {#exception}

| Attribute | |
| --- | --- |
| `code` | the `ErrorCode`, the same on every transport; its `value` is the code as text (`"not_found"`) |
| `message` | what the gateway said |
| `name` | the name the gateway gave the error: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `status` | the HTTP status the gateway answered (also on WebSocket and MCP); 0 when there is none |
| `db_code` | the code of the database for an error of the database (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `category` | what kind of failure of the database it is, the same for every dialect (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `entity`, `action` | the entity and the action (`insert`, `update`, `delete`, `select`) of the sentence that failed |
| `suggestions` | for names of the query that don't exist: `Suggestion(name, did_you_mean)`, with the closest ones of the schema |
| `details` | what the gateway adds to some errors (the management port, a tool of MCP), as it sent them |
| `transport` | the transport the operation went by (`http`, `ws`, `mcp+http`…) |
| `operation` | the operation of the API that failed: `execute`, `entities`, … |

`is_code(error, code)` tells whether any exception is a `GatewayError` with that code; `code_of(status, db_code)` is
the rule from a status to a code.

## The codes {#codes}

| `ErrorCode` | `value` | When |
| --- | --- | --- |
| `INVALID` | `invalid` | 400, 415, 422 or 428: the query, the model or a value is wrong (`SchemaError`, `SintaxisError`, `ValidationError`…); a stream of a write; a statement in a transaction that ended |
| `UNAUTHORIZED` | `unauthorized` | 401: no credential, or a wrong one |
| `FORBIDDEN` | `forbidden` | 403: the credential lacks the permission; interactive transactions disabled; a tool of management that writes without `mcp.adminWrites` |
| `NOT_FOUND` | `not_found` | 404: a name the schema doesn't have, a transaction that doesn't exist, or a script's `throw { status: 404 }` |
| `UNIQUE` | `unique` | 409: a unique key |
| `FOREIGN_KEY` | `foreign_key` | 409: a foreign key |
| `CONFLICT` | `conflict` | any other 409, and the 412 of management: a busy transaction, a command while another runs, a `lambdaORM.yaml` written meanwhile |
| `TIMEOUT` | `timeout` | 408 or 504, or the operation took longer than the `timeout` of the connection |
| `TOO_LARGE` | `too_large` | 413 |
| `RATE_LIMITED` | `rate_limited` | 429: too many requests, or too many transactions open |
| `UNAVAILABLE` | `unavailable` | 503: the schema is not ready (it is loading, or it failed) |
| `INTERNAL` | `internal` | any other status (500, 501 of what is [not available yet](Streams.md#not-yet)) |
| `TRUNCATED` | `truncated` | MCP: the list was cut at `mcp.maxRows` (see [`truncated_rows`](Connection.md#options)) |
| `UNSUPPORTED` | `unsupported` | the operation is not on that transport (a stream on MCP, `on` and `subscribe` outside WebSocket, `general.schemas()` and `files` on MCP, `do` of an admin client over MCP), or a route of management the gateway doesn't have yet (501) |
| `TRANSPORT` | `transport` | the connection failed: refused, closed, a handshake rejected, a stream cut before its end |

`UNIQUE` and `FOREIGN_KEY` come from the `category` the gateway gives; without it, from the codes of the databases.
The message of `UNSUPPORTED` says where the operation is (`use a ws(s):// connection`).

## Timeout {#timeout}

When the `timeout` of the connection runs out (30 s by default), the client raises the code `TIMEOUT`
(`"execute took longer than 30s"`). The client is synchronous: to stop waiting sooner, give a smaller `timeout=` to
`connect`, or run the call in a thread and leave it.

## A name that doesn't exist {#suggestions}

A query with an entity or a property the schema doesn't have fails with `INVALID` or `NOT_FOUND`, and `suggestions`
gives the closest names:

```python
except GatewayError as error:
    for s in error.suggestions:
        print(f"{s.name}? did you mean {', '.join(s.did_you_mean)}")
```

## Retries {#retries}

The client doesn't retry: a retry is a decision of the program, because a write that failed may have been done.

| Code | Retry? |
| --- | --- |
| `UNAVAILABLE`, `RATE_LIMITED`, `TRANSPORT` | yes, with a wait that grows: the gateway or the network will come back |
| `TIMEOUT` | a read, yes; a write, only if it is idempotent (an `upsert`, a `merge`), or after reading whether it was done |
| `CONFLICT` with `category` `deadlock`, `serialization` or `lock_timeout` | yes, the whole transaction or script again |
| `INVALID`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `UNIQUE`, `FOREIGN_KEY`, `TOO_LARGE`, `TRUNCATED`, `UNSUPPORTED` | no: the same request fails again |

```python
import time

RETRY = {ErrorCode.UNAVAILABLE, ErrorCode.RATE_LIMITED, ErrorCode.TRANSPORT}

def with_retry(call, attempts=4):
    for i in range(1, attempts + 1):
        try:
            return call()
        except GatewayError as error:
            if i == attempts or error.code not in RETRY:
                raise
            time.sleep(0.2 * 2 ** i)

products = with_retry(lambda: gw.execute("Products.sort(p => p.name)"))
```

With [tenacity](https://tenacity.readthedocs.io) the same rule is a `retry_if_exception` on the `code`.

## Errors of the admin client {#admin}

`AdminClient` raises the same `GatewayError`. `command` turns a job that failed into one, with the status and the
message of the job, the name of the command as `operation` and the job in `details`. A `write_schema` of a file that
changed is `CONFLICT` (412), with the version and the text there are now in `details`; a preview that expired is
`CONFLICT` (409): ask for it again.

```python
from lambdaorm_gateway import ErrorCode, GatewayError

try:
    admin.write_schema("lab", text, version)
except GatewayError as error:
    if error.code is ErrorCode.CONFLICT and error.details:
        current = error.details   # the version and the text there are now
```
