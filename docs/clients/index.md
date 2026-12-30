# Clients

A Data Gateway is plain HTTP, WebSocket and MCP: any language can call it. The ways to consume it:

- **Client libraries**, the same API in each language: [Node.js](node/index.md), [Java](java/index.md) (also for
  Kotlin, and its JPA providers), [Python](python/index.md), [Go](go/index.md), [C#](csharp/index.md) and
  [Rust](rust/index.md).
- **Command line**: [`dgw`](cli/index.md), for terminals, scripts and pipelines.
- **HTTP (REST)**: any language, with the OpenAPI document of the gateway ([REST API](../data-gateway/Rest.md)).
- **MCP**: AI agents ([MCP](../data-gateway/Mcp.md)).

| Client | Package | Install | Version | Page | Labs |
| --- | --- | --- | --- | --- | --- |
| dgw | [`packages/cli`](https://github.com/lambda-orm/data-gateway/tree/main/packages/cli) (Go) | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, or a [binary](../Downloads.md#dgw) | 0.7.0 | [dgw](cli/index.md) | [cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) |
| Node.js | npm [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | `npm install @lambdaorm/data-gateway-client-node` | 0.14.0 | [Node.js](node/index.md) | [node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) |
| Java, Kotlin | Maven [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | `implementation("io.github.lambda-orm:data-gateway-client:0.12.0")` | 0.12.0 | [Java](java/index.md) | [java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java), [kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) |
| JPA | Maven `io.github.lambda-orm:data-gateway-jpa-3.1`, `-3.2`, `data-gateway-jpa-spring-boot-3-starter`, `-4-starter` | `implementation("io.github.lambda-orm:data-gateway-jpa-3.2:0.5.0")` | 0.5.0 | [Java: JPA](java/Jpa.md) | [20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa), [21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa) |
| C# | NuGet [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) | `dotnet add package LambdaOrm.DataGateway.Client` | 0.11.0 | [C#](csharp/index.md) | [csharp](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) |
| Python | PyPI [`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) | `pip install lambdaorm-data-gateway-client` | 0.6.0 | [Python](python/index.md) | [python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) |
| Go | [`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go) | `go get github.com/lambda-orm/data-gateway/packages/client-go` | 0.14.0 | [Go](go/index.md) | [go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) |
| Rust | crates.io [`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) | `cargo add lambdaorm-data-gateway-client` | 0.11.0 | [Rust](rust/index.md) | [rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) |

Where to download each one: [Downloads](../Downloads.md#clients). All the labs: [Labs](../labs/index.md).

## What every client offers {#what}

The same operations, with the names of each language, and the same results:

- **One API, every transport.** The scheme of the connection string chooses the transport; the code doesn't change.
- **Queries**: `execute` runs a query of λORM, its values apart, as variables of its data; scripts (several writes in
  one transaction), named queries (the queries of the projects of the schema), and the plan, metadata, model,
  parameters and constraints of a query.
- **Repositories**: one per entity, with the methods of λORM (`insert`, `update`, `delete`, `list`, `first`,
  `query()`…). [`dgw build`](cli/Build.md) writes the model and the repositories of a schema for each language.
- **Typed queries**: queries written with the metamodel of the entities that `dgw build` writes, checked by the
  compiler (Java, Kotlin, C#, Go, Rust) or written with the operators of the language (Python); in Node, lambdas typed
  by the model. Their values go to the data, never into the text.
- **Interactive transactions** (gateway ≥ 9.6): a transaction open across calls, whose queries see what it wrote.
- **Streams**: a read whose rows come a batch at a time, never the whole result in memory.
- **The schema, the stages and the gateway**: entities, enums, sources, mappings, stages, views, search, describe,
  export and import of a stage, version, health, ping, the schemas of the gateway, `whoami`.
- **The admin client**: the `management` port (workspaces, the `lambdaORM.yaml`, the commands of λORM as jobs, the
  code of a schema), over REST or over the MCP of management.
- **The same errors**: a `code` that is the same on every transport and in every client.
- **The credential** in the options or in the environment, never in the URL: `DATA_GATEWAY_URL`,
  `DATA_GATEWAY_API_KEY`, `DATA_GATEWAY_TOKEN`, `DATA_GATEWAY_USER` and `DATA_GATEWAY_PASSWORD`. A token can be a
  function, asked on every request (one of an identity provider, refreshed).

## The connection string {#connection}

| Connection string | Transport |
| --- | --- |
| `http://host:8080/northwind`, `https://…` | REST |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 over WebSocket |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, the legacy one |
| `mcp+ws://…`, `mcp+wss://…` | MCP over WebSocket |

The path after the port is the **route of the schema** (`iot/v1` in a gateway with several, `/` when it serves one at
its root). The URL can carry `?timeout=<ms>` and `?stage=<stage>`; a credential in it is an error. The examples of
these pages use the gateway of [Getting started](../data-gateway/GettingStarted.md): REST on 8080, MCP on 8081,
WebSocket on 8083, and the keys `reader-demo-key` (reads) and `backend-demo-key` (writes too).

The subscriptions to the changes of the data (`subscribe`) and the notifications (`on`, `listen`) are over WebSocket;
the files, over REST and WebSocket. What the gateway doesn't do yet answers 501, and the clients give it as an error:
the queued queries (`executeQueued`) and the approvals.

### The options of a query {#options}

The options of a query are those of the gateway: `stage` and `view` ([the role and the stage](../data-gateway/Security.md#choice)
the user works with), `context` (only the [keys the schema lets the client choose](../data-gateway/Security.md#context)),
`batchSize` for a stream, and `includeNull` and `includeEmpty`: a read doesn't answer the properties whose value is
`null`, `""` or `[]`, and they keep them ([REST](../data-gateway/Rest.md#execute)).

The gateway (≥ 9.15) also takes `trace: true`: `execute` then answers `{ result, trace }`, its result and what λORM did
for it, as a tree of spans with their times. No client has it among the fields of its options yet; those that take the
options as an object (Node, a `dict` in Python) send it as it is, and give that answer.

| Client | A read that keeps the `null` |
| --- | --- |
| Node | `await gw.execute(query, data, { includeNull: true })` |
| Java | `gw.execute(query, data, new QueryOptions().includeNull(true))` |
| C# | `await gw.ExecuteAsync(query, data, new QueryOptions { IncludeNull = true })` |
| Python | `gw.execute(query, data, QueryOptions(include_null=True))` |
| Go | `gw.Execute(ctx, query, data, &gateway.QueryOptions{IncludeNull: true})` |
| Rust | `gw.execute(query, data, Some(&QueryOptions { include_null: Some(true), ..Default::default() })).await?` |
| dgw | `dgw x <query> --include-null` |

### The gateway, its schemas and its types {#gateway-files}

| Operation | What it answers | Transports |
| --- | --- | --- |
| **ping** | `{ message: "pong", time }`: the gateway answers, without checking the schema | all (on MCP, MCP's own `ping`) |
| **schemas** | the schemas of the gateway and their state, on a connection to its root (`http://localhost:8080`, without the route of a schema) | REST, WebSocket |
| **typings** | the TypeScript declarations of the domain of the schema, as text | all (WebSocket and MCP with a gateway ≥ 9.6) |
| **whoami** | the credential, its roles and its permissions | all (WebSocket and MCP with a gateway ≥ 9.6) |
| **files** | the properties that keep files, and signed URLs to upload and read them | REST, WebSocket |

| Client | ping | schemas | typings |
| --- | --- | --- | --- |
| Node | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` |
| Java | `gw.general().ping()` | `gw.general().schemas()` | `gw.schema().typings()` |
| C# | `await gw.General.PingAsync()` | `await gw.General.SchemasAsync()` | `await gw.Schema.TypingsAsync()` |
| Python | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` |
| Go | `gw.General.Ping(ctx)` | `gw.General.Schemas(ctx)` | `gw.Schema.Typings(ctx)` |
| Rust | `gw.general().ping().await?` | `gw.general().schemas().await?` | `gw.schema().typings().await?` |
| dgw | `dgw ping` | `dgw schemas` | `dgw schema typings > model.d.ts` |

### Reading in streaming {#stream}

A read can come in streaming: its rows a batch at a time as the gateway reads them, never the whole result in memory
on either side. It is on REST ([`POST /execute` with `Accept: application/x-ndjson`](../data-gateway/Rest.md#streaming))
and WebSocket ([`query.stream`](../data-gateway/WebSocket.md#streaming)); on MCP it fails with the code `unsupported`.
The rows of each batch are the option `batchSize` (1 to 10 000). Stopping before the end (leaving the loop, closing the
stream) stops the read in the gateway. Only reads: a write fails with the code `invalid`; an error after the first rows
comes in the loop, and a stream cut before its end is the code `transport`.

| Client | A read in streaming |
| --- | --- |
| Node | `for await (const row of gw.stream(query, data, { batchSize: 500 }))`; `gw.streamBatches(…)` a batch at a time |
| Java | `try (RowStream s = gw.stream(query, data, new QueryOptions().batchSize(500)))`, `s.nextBatch(T.class)` until `null` |
| C# | `await foreach (var row in gw.StreamAsync<T>(query, data, new QueryOptions { BatchSize = 500 }))` |
| Python | `with gw.stream(query, data, QueryOptions(batch_size=500)) as s:`, `for batch in s:` (or `s.rows()`) |
| Go | `s, err := gw.Stream(ctx, query, data, &gateway.QueryOptions{BatchSize: 500})`, `for s.Next() { s.Decode(&rows) }` |
| Rust | `let mut s = gw.stream(query, data, Some(&options)).await?`, `while let Some(rows) = s.next_batch_as::<T>().await? { … }` |
| dgw | `dgw stream <query> --batch-size 500 > rows.ndjson` ([dgw](cli/Data.md#stream)) |

## Transactions {#transactions}

Two ways to write several things, all or nothing:

- **A script** of λORM: the gateway runs it in one transaction (`scripts.enabled` in its configuration). One call.
- **An interactive transaction** (gateway ≥ 9.6, `transactions.enabled` and the action `transaction` for the role):
  it stays open across calls, and its queries see what it wrote. Committed when the work ends, rolled back when it
  fails. Over REST, WebSocket and MCP ([Transaction](../usage/Transaction.md)).

| Client | A script | An interactive transaction |
| --- | --- | --- |
| Node | `await gw.executeScript(script, data)` | `await gw.transaction(async tx => { await tx.execute(q, data) })`; `gw.begin()` |
| Java | `gw.executeScript(script, data, null)` | `try (Transaction tx = gw.begin(null)) { tx.execute(q, data); tx.commit(); }` |
| C# | `await gw.ExecuteScriptAsync(script, data)` | `await gw.TransactionAsync(async tx => await tx.ExecuteAsync(q, data))`; `BeginAsync()` |
| Python | `gw.execute_script(script, data)` | `with gw.begin() as tx: tx.execute(q, data)`; `gw.transaction(work)` |
| Go | `gw.ExecuteScript(ctx, script, data, nil)` | `gw.Transaction(ctx, nil, func(tx *gateway.Transaction) error { … })`; `gw.Begin` |
| Rust | `gw.execute_script(script, data, None).await?` | `gw.transaction(None, \|tx\| async move { … }).await?`; `gw.begin(None)` |
| dgw | `dgw script @script.txt` | — |

## Typed queries {#typed}

| Client | A typed query | The metamodel |
| --- | --- | --- |
| Node | `products.query().filter(p => p.price > minPrice)` (lambdas typed by the model) | `model.ts` of `dgw build` |
| Java, Kotlin | `products.query(QProduct::new).filter(p -> p.price.gt(minPrice))` | `QProduct.java` of `dgw build -l java` |
| C# | `products.Query(p => new QProduct(p)).Filter(p => p.Price > minPrice)` | `Metamodel.cs` of `dgw build -l csharp` |
| Python | `query(Products).filter(Products.price > var("min"))` | `model.py` of `dgw build -l python` |
| Go | `gateway.Typed(products.Repository, domain.NewQProduct).Filter(…)` | `metamodel.go` of `dgw build -l go` |
| Rust | `Products::filter(Products::PRICE.gt(var("min")))` | `model.rs` of `dgw build -l rust` |

They write the same text of λORM as a query written by hand: [Typed queries](../usage/TypedQueries.md).

## The admin client {#admin}

Each client has a client of the `management` port of the gateway (`http(s)://host:port[/basePath]`): the API that
`dgw` and the IDE use ([Administration](../data-gateway/Admin.md)). It opens a session (`login` with a user and its
password, an API key or a token), and then: the workspaces and their `lambdaORM.yaml` (read, write, patch, validate,
references, variables), the commands of λORM on a stage as jobs (`push`, `pull`, `fetch`, `import`, `export`,
`introspect`…, with their preview), the code of a schema (`build`) and the structure of its databases.

It goes over the REST API of `/admin` by default, or over the **MCP of management** (`POST {basePath}/admin/mcp`,
gateway ≥ 9.6): each method calls its tool (`admin_me`, `admin_schema_get`, `admin_command_run`…) and answers the same
as over REST. The session is always opened over REST. `tools()` lists the tools and `callTool(name, args)` calls any of
them. The tools that write (`admin_schema_put`, `admin_command_run`, `admin_variables_set`…) exist only when the
gateway has `mcp.adminWrites: true`, off by default: without it they fail with the code `forbidden`.

| Client | Over the MCP of management |
| --- | --- |
| Node | `createAdmin(url, { transport: 'mcp' })` |
| Java | `new AdminClient(url, AdminTransport.MCP)` |
| C# | `new AdminClient(url, new AdminOptions { Transport = AdminTransport.Mcp })` |
| Python | `AdminClient(url, transport="mcp")` |
| Go | `admin.New(url, admin.WithTransport(admin.MCP))` |
| Rust | `AdminClient::new(url)?.with_transport(AdminTransport::Mcp)` |

## Errors {#errors}

Every operation that fails gives an error with a `code` that is the same on every transport and in every client (in
upper case in Java and Python, `ErrorCode.UNIQUE`; in Pascal case in C# and Rust, `ErrorCode.Unique`):

| Code | When |
| --- | --- |
| `invalid` | 400, 415 or 422: the query, the model or a value is wrong |
| `unauthorized` | 401: no credential, or a wrong one |
| `forbidden` | 403: the credential lacks the permission |
| `not_found` | 404: a name the schema doesn't have |
| `unique`, `foreign_key`, `conflict` | 409: a unique key, a foreign key, any other conflict |
| `timeout` | 408 or 504, or the timeout of the connection ran out |
| `too_large`, `rate_limited`, `unavailable`, `internal` | 413, 429, 503 (the schema is not ready), any other status |
| `truncated` | MCP: the list was cut at `mcp.maxRows` |
| `unsupported` | the operation is not on that transport |
| `transport` | the connection failed |

The error also has the name the gateway gave it, its HTTP status, the code of the database and, for a failure of the
database, its `category` (`unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`,
`query_timeout`, the same for every dialect) and the `entity` and `action` of the sentence that failed. For a name that
doesn't exist, the closest ones (`suggestions`).

## The conformance suite {#conformance}

Every client passes the same suite,
[`packages/conformance`](https://github.com/lambda-orm/data-gateway/tree/main/packages/conformance) of the repository
of the gateway, against a real gateway with Postgres and Northwind: each case (queries, writes, errors, the schema,
JWT and basic credentials, views and roles, named queries, streams, transactions…) runs on each transport, and the
same query must give the same result, and the same error the same code, whichever the client and the transport. `dgw`
runs it too, each operation as its command. It is what keeps the clients one API.

## Side by side {#side-by-side}

| | Node | Python | Go |
| --- | --- | --- | --- |
| Connect | `const gw = await connect(url, { apiKey })` | `gw = connect(url, api_key=key)` | `gw, err := gateway.Connect(ctx, url, gateway.WithAPIKey(key))` |
| A query | `await gw.execute<Product[]>(query, data)` | `gw.execute(query, data, factory=Product.from_json)` | `gateway.ExecuteInto[[]Product](ctx, gw, query, data, nil)` |
| A named query | `await gw.query(name, data)` | `gw.query(name, data)` | `gw.Query(ctx, name, data, nil)` |
| The schema | `await gw.schema.search(text)` | `gw.schema.search(text)` | `gw.Schema.Search(ctx, text)` |
| An error | `error instanceof GatewayError && error.code === 'unique'` | `except GatewayError as e: e.code is ErrorCode.UNIQUE` | `gateway.IsCode(err, gateway.CodeUnique)` |
| Close | `await gw.close()` | `gw.close()` (`with connect(…)`) | `gw.Close()` |

| | Rust | C# | Java |
| --- | --- | --- | --- |
| Connect | `Client::connect(url, Options::new().api_key(key)).await?` | `await GatewayClient.ConnectAsync(url, new() { ApiKey = key })` | `GatewayClient.connect(url, GatewayOptions.builder().apiKey(key).build())` |
| A query | `gw.execute_as::<Vec<Product>>(query, data, None).await?` | `await gw.ExecuteAsync<List<Product>>(query, data)` | `gw.execute(query, data, null, new TypeReference<List<Product>>() {})` |
| A named query | `gw.query(name, data, None).await?` | `await gw.QueryAsync(name, data)` | `gw.query(name, data, null)` |
| The schema | `gw.schema().search(text).await?` | `await gw.Schema.SearchAsync(text)` | `gw.schema().search(text)` |
| An error | `e.is(ErrorCode::Unique)` | `catch (GatewayException e) when (e.Code == ErrorCode.Unique)` | `e.is(ErrorCode.UNIQUE)` |
| Close | `gw.close().await` | `await gw.DisposeAsync()` (`await using`) | `gw.close()` (`try (…)`) |

The name of a named query is `[namespace.]name` ([named queries](../data-gateway/Rest.md#named-queries)):
`gw.query("Northwind.customersOf", { country: "Germany" })`, the same in every client.

## Other languages {#other}

The OpenAPI 3 document of the REST API is served by the gateway at `/openapi.json` (Swagger UI at `/doc`): a client
for any language can be generated from it with [OpenAPI Generator](https://openapi-generator.tech), or the API called
with any HTTP library:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{ "query": "Products.filter(p => p.price > min).map(p => p.name)", "data": { "min": 100 } }'
```

## AI agents {#ai}

Through [MCP](../data-gateway/Mcp.md):

```sh
claude mcp add --transport http northwind http://localhost:8081/mcp --header "X-Api-Key: reader-demo-key"
```

## Web {#web}

The [IDE](../ide/index.md) of the gateway, and [`@lambdaorm/ui`](../ide/Embedding.md) to put it in an application of
your own. The gateway answers no CORS: a web application calls it from its backend.
