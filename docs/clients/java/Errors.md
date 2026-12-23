# Errors {#errors}

Every operation that fails throws a `GatewayException` (unchecked, a `RuntimeException`). Its `code()` is the same on
every transport and in every client of the Data Gateway ([Errors](../index.md#errors)): branch on it, not on the
message.

```java
try {
	gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
} catch (GatewayException e) {
	if (e.is(ErrorCode.UNIQUE)) {
		System.out.println("it already exists");
	} else {
		System.out.println(e.code() + " " + e.status() + " " + e.name() + ": " + e.getMessage());
	}
}
```

## GatewayException {#exception}

| | |
| --- | --- |
| `code()` | the `ErrorCode`, the same on every transport |
| `is(ErrorCode.UNIQUE)` | whether it has that code |
| `getMessage()` | what happened, as the gateway said it |
| `name()` | the name the gateway gave the error: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… (or null) |
| `status()` | the HTTP status the gateway answers it with (also on WebSocket and MCP); 0 when there is none |
| `dbCode()` | the code of the database for an error of the database (PostgreSQL `23505`, MySQL `ER_DUP_ENTRY`…), or null |
| `category()` | what kind of failure of the database it is, the same for every dialect: `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` (gateway ≥ 9.6; null when it is not one) |
| `entity()`, `action()` | the entity and what the sentence that failed did (`insert`, `update`, `delete`, `select`), or null |
| `suggestions()` | the names of the query that don't exist, with the closest ones (`Suggestion`: `name`, `didYouMean`) |
| `transport()` | the transport the operation went by |
| `operation()` | the operation of the API that failed: `execute`, `entities`… |

## The codes {#codes}

| `ErrorCode` | `text()` | When |
| --- | --- | --- |
| `INVALID` | `invalid` | 400, 415 or 422: the query, the model or a value is wrong (`SchemaError`, `SintaxisError`, `ValidationError`…); a connection string with a credential; a file of a type its storage doesn't take |
| `UNAUTHORIZED` | `unauthorized` | 401: no credential, or a wrong one |
| `FORBIDDEN` | `forbidden` | 403: the credential lacks the permission (an entity, an action, a stage, a view); a tool of management that writes without `mcp.adminWrites` |
| `NOT_FOUND` | `not_found` | 404: a name the schema doesn't have, or a script's `throw { status: 404 }` |
| `UNIQUE` | `unique` | 409: a unique key of the database |
| `FOREIGN_KEY` | `foreign_key` | 409: a foreign key of the database |
| `CONFLICT` | `conflict` | any other 409 |
| `TIMEOUT` | `timeout` | 408 or 504, or the operation took longer than the timeout of the connection |
| `TOO_LARGE` | `too_large` | 413 |
| `RATE_LIMITED` | `rate_limited` | 429 |
| `UNAVAILABLE` | `unavailable` | 503: the schema is not ready |
| `INTERNAL` | `internal` | any other status |
| `TRUNCATED` | `truncated` | MCP only: the list was cut at `mcp.maxRows` (see `GatewayOptions.truncatedRows()`) |
| `UNSUPPORTED` | `unsupported` | the operation is not on that transport (`stream` on MCP, `on` and `subscribe` outside WebSocket, `schemas` and `files()` on MCP, `AdminClient.request` over MCP); any 501, of what the gateway doesn't have yet |
| `TRANSPORT` | `transport` | the connection failed: refused, closed, a handshake rejected, a stream cut, a token supplier that threw |

`code().text()` is the code as the other clients write it. `ErrorCode.of(status, dbCode)` and
`ErrorCode.of(status, dbCode, category)` give the code of a status, as the client does: a 409 is `UNIQUE` or
`FOREIGN_KEY` by its `category` when the gateway gives one, by the code of the database otherwise.

## What to retry {#retries}

The client doesn't retry: it can't know whether a write that failed on the way was done. What each code means for a
retry:

| Code | Retry? |
| --- | --- |
| `TRANSPORT`, `UNAVAILABLE` | yes, after a pause (the connection, or a schema that is starting); for a write, only if it can run twice (an `upsert`, a `merge`, a key of yours) |
| `TIMEOUT` | a read, yes; a write may have been done: check before repeating it |
| `RATE_LIMITED` | yes, slower |
| `CONFLICT` with `category()` `deadlock`, `serialization` or `lock_timeout` | yes: the whole transaction or script again |
| `UNIQUE`, `FOREIGN_KEY`, `INVALID`, `NOT_FOUND`, `FORBIDDEN`, `UNAUTHORIZED` | no: the data, the query or the credential must change |
| `TRUNCATED` | no: page the query, or take the cut rows with `truncatedRows()` |
| `INTERNAL` | no, until you know why (the log of the gateway, by the trace id) |

```java
static <T> T withRetry(Supplier<T> work) {
	for (int attempt = 1; ; attempt++) {
		try {
			return work.get();
		} catch (GatewayException e) {
			boolean again = e.is(ErrorCode.TRANSPORT) || e.is(ErrorCode.UNAVAILABLE) || e.is(ErrorCode.RATE_LIMITED)
				|| "deadlock".equals(e.category()) || "serialization".equals(e.category());
			if (!again || attempt == 3) throw e;
			try { Thread.sleep(200L * attempt); } catch (InterruptedException i) { Thread.currentThread().interrupt(); throw e; }
		}
	}
}

Country[] result = withRetry(() -> gw.executeScript(script, data, null, Country[].class));
```

## Where an error comes from {#where}

- **Before the gateway**: a connection string that is wrong or has a credential (`INVALID`), a gateway that doesn't
  answer (`TRANSPORT`), the timeout of the connection (`TIMEOUT`).
- **From the gateway**: the query against the schema (`INVALID`, `NOT_FOUND`, with `suggestions()`), the permissions
  (`FORBIDDEN`), the limits (`TOO_LARGE`, `RATE_LIMITED`, `TRUNCATED`).
- **From the database**, through the gateway: `UNIQUE`, `FOREIGN_KEY`, `CONFLICT`, with `dbCode()`, `category()`,
  `entity()` and `action()`.
- **From a script**: what it throws (`throw { status: 422, message: "…" }`), with that status and message.
- **In a stream**: an error after the first rows comes from `nextBatch` ([Streams](Streams.md#stream)).
- **In management**: 412 `CONFLICT`, 428 `INVALID`, 501 `UNSUPPORTED`, and a job that failed
  ([Administration](Admin.md#errors)).

The [JPA providers](Jpa.md#errors) turn these errors into the exceptions of JPA, with the `GatewayException` as their
cause.
