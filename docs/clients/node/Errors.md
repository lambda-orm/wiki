# Errors {#errors}

Every operation that fails throws a `GatewayError`. Its `code` is the same on every transport and in every client of
the gateway: a program branches on it, not on the message nor on the database.

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'

try {
	await gateway.execute('Categories.insert()', { name: 'Beverages' })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'unique') {
		// already exists
	} else throw error
}
```

## GatewayError {#gateway-error}

| Field | |
| --- | --- |
| `code` | the code: the table below (`GatewayErrorCode`) |
| `message` | what happened, in words |
| `errorName` | the name the gateway gave the error: `ValidationError`, `ForbiddenError`, `NotFoundError`, `TooManyRowsError`, `NotImplementedError`… |
| `status` | the HTTP status the gateway answered it with (also on WebSocket and MCP) |
| `dbCode` | for an error of the database, its code (`23505` of PostgreSQL, `ER_DUP_ENTRY` of MySQL…) |
| `category` | for an error of the database, what kind it is, the same for every dialect: `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` (gateway ≥ 9.6) |
| `entity`, `action` | the entity of the sentence that failed and what it did: `insert`, `update`, `delete`, `select` |
| `suggestions` | for a name of the query that doesn't exist, the closest ones: `[{ name: 'nme', didYouMean: ['name'] }]` |
| `details` | what the gateway adds to some errors: the version and the text of a file that changed, the issues of a schema, the `maxRows` of a read |
| `transport` | the transport it came by: `http`, `ws`, `mcp+http`… |
| `operation` | the operation that failed: `execute`, `stream`, `transactionBegin`, `push`… |

## The codes {#codes}

| `code` | Status | When | What to do |
| --- | --- | --- | --- |
| `invalid` | 400, 415, 422, 428 | the query, the model or a value is wrong (`SchemaError`, `SintaxisError`, `ValidationError`, `TooManyRowsError`, a `throw { status: 422 }` of a script) | fix the request; `suggestions` has the closest names; don't retry |
| `unauthorized` | 401 | no credential, or a wrong or expired one | refresh the token (a `token` function does it on the next request) or check the key |
| `forbidden` | 403 | the role of the credential lacks the permission, or the feature is off (`scripts.enabled`, `transactions.enabled`, `mcp.adminWrites`) | another credential or role; don't retry |
| `not_found` | 404 | a name the schema doesn't have, a transaction that doesn't exist, a `throw { status: 404 }` | don't retry |
| `unique` | 409 | a unique key of the database | the row exists: read it, or update instead |
| `foreign_key` | 409 | a foreign key: a parent that doesn't exist, or children that remain | write the parent first, or the children after |
| `conflict` | 409, 412 | any other conflict: a version of the `lambdaORM.yaml` that changed (412), a command already running, another statement in the same transaction | read again and repeat |
| `timeout` | 408, 504 | the operation took longer than the `timeout` of the connection, or the gateway's | retry a read; a write may have been done |
| `too_large` | 413 | the request or the answer is larger than the gateway takes | ask for a page, or read [in streaming](Streams.md) |
| `rate_limited` | 429 | too many requests, or too many transactions open | wait and retry |
| `unavailable` | 503 | the schema is not ready (it is starting or reloading) | wait and retry |
| `internal` | 500, 501, any other | a failure of the gateway; 501 (`NotImplementedError`) is a feature not available yet | don't retry 501 |
| `truncated` | | MCP: the list was cut at `mcp.maxRows` (see `onTruncated`) | ask for a page, or use REST |
| `unsupported` | | the operation is not on that transport (`stream`, `files` and `schemas` on MCP, `on` outside WebSocket, `request` of the admin client over MCP) | use another transport |
| `transport` | | the connection failed: refused, closed, cut in the middle of a stream | connect again and retry |

`errorCode(status, dbCode?, category?)` gives the code of a status, as the client does.

**A failure of the database.** A `409` is `unique` or `foreign_key` by its `category` (or, without one, by the code
of the database: `23505`, `ER_DUP_ENTRY`, `1062`, `ORA-00001`, `2627`, `2601`, `11000`…), and otherwise `conflict`.
The same `unique` whatever the database:

```ts
try {
	await gateway.execute('Orders.delete()', { id: 10248 })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'foreign_key') console.log(`${error.entity} ${error.action}: it has details`)
	else throw error
}
```

**A role that can't.** What the role doesn't read or write is refused before reaching the database, with what is
missing: `forbidden: "reader" may not write Categories (shop.reader, stage default)`.

## Retries {#retries}

The client doesn't retry on its own: a write retried blindly can be done twice. A rule:

- **Retry** `transport`, `unavailable`, `rate_limited` and a `timeout` of a read, with a wait that grows.
- **Don't retry** `invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`, `truncated`,
  `unsupported`, nor a 501.
- **A write that timed out** may have been done: retry it only when it is idempotent (an `update` or `merge` by key, an
  `upsert`), or check first.
- In an [interactive transaction](Transactions.md), a `conflict` of the database (`deadlock`, `serialization` in
  `category`) means the whole transaction is retried, not the statement.

```ts
const RETRY = new Set(['transport', 'unavailable', 'rate_limited'])

export const withRetry = async <T>(work: () => Promise<T>, attempts = 3): Promise<T> => {
	for (let attempt = 1; ; attempt++) {
		try {
			return await work()
		} catch (error) {
			if (!(error instanceof GatewayError) || !RETRY.has(error.code) || attempt >= attempts) throw error
			await new Promise(resolve => setTimeout(resolve, 200 * 2 ** attempt))
		}
	}
}

const rows = await withRetry(() => gateway.execute('Products.filter(p => p.price > 50)'))
```

The codes are those of [every client](../index.md#errors) and of the [conformance suite](../index.md#conformance).
