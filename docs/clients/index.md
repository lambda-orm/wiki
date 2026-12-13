# Clients

A Data Gateway is plain HTTP, WebSocket and MCP: any language can call it. This page lists the clients made for it:
the Node, Go, Rust, C# and Java clients, [`dgw`](Cli.md) (its command line, for terminals, scripts and pipelines), a
generated client from its OpenAPI document, and an AI agent through MCP. Where to get each one: [Downloads](../Downloads.md#clients).

## Step by step {#step-by-step}

The clients (Node, Go, Rust, C# and Java) are used the same way: a **connection string** says where the gateway is and by which
transport, a **credential** says who calls, and every operation answers what the gateway answers or an error with a
`code` that is the same on every transport. These steps use the gateway of [Getting started](../data-gateway/GettingStarted.md)
(Northwind, its steps 1 to 3: `docker compose up -d` and the data imported):

| Transport | Connection string | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | the default choice |
| WebSocket | `ws://localhost:8083/` | one connection for every operation; subscriptions and notifications |
| MCP | `mcp+http://localhost:8081/` | when only the port of MCP is open |

The path after the port is the **route of the schema**: `/` there, because that example serves a single schema at the
root; in a gateway with several, `http://gateway:8080/iot/v1`. The credentials are the keys of its users: `reader-demo-key`
(its role reads) and `backend-demo-key` (writes too).

Each one step by step, in its own page: [Node](Node.md), [Go](Go.md), [Rust](Rust.md),
[C#](CSharp.md) and [Java](Java.md).

### The options of a query {#options}

Since the clients 0.2.0 (Go, Rust, C# and Java; in Node, the `QueryOptions` of `@lambdaorm/base` 4.1.0) the options
of a query have `includeNull` and `includeEmpty`: since the gateway 6.0.0 (λORM 5) a read doesn't answer the
properties whose value is `null`, `""` or `[]`, and they keep them ([REST](../data-gateway/Rest.md#execute)). The other options are
those of the gateway too: `view` and `stage`, [the role and the stage](../data-gateway/Security.md#choice) the user works with, and
`context`, only the [keys the schema lets the client choose](../data-gateway/Security.md#context).

| Client | A read that keeps the `null` |
| --- | --- |
| Node | `await gw.execute(query, data, { includeNull: true })` |
| Go | `gw.Execute(ctx, query, data, &gateway.QueryOptions{IncludeNull: true})` |
| Rust | `gw.execute(query, data, Some(&QueryOptions { include_null: Some(true), ..Default::default() })).await?` |
| C# | `await gw.ExecuteAsync(query, data, new QueryOptions { IncludeNull = true })` |
| Java | `gw.execute(query, data, new QueryOptions().includeNull(true))` |

### The gateway, its schemas, its types and its files {#gateway-files}

Since the clients 0.4.0 (Node 0.5.0) they also have what the gateway 8 serves besides the queries:

| Operation | What it answers | Transports |
| --- | --- | --- |
| **ping** | `{ message: "pong", time }`: the gateway answers, without checking the schema | all (on MCP, MCP's own `ping`) |
| **schemas** | the schemas of the gateway and their state (`path`, `status`, `since`, `restarts`, and why when it is not ready), on a connection to its root (`http://localhost:8080`, without the route of a schema) | REST, WebSocket |
| **typings** | the TypeScript declarations of the domain of the schema, as text ([REST](../data-gateway/Rest.md)) | REST, WebSocket |
| **files** | the properties that keep files ([Files](../data-gateway/Rest.md#files)): `list`, `upload` (a URL signed by the gateway to `PUT` the bytes of a file, with its `key`) and `url` (a signed URL to read one by its key) | REST, WebSocket |

On MCP, schemas, typings and files fail with the code `unsupported`; a type of file the property doesn't take
(`FileTypeError`, 415) is the code `invalid`.

| Client | ping | schemas | typings | files |
| --- | --- | --- | --- | --- |
| Node | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` | `gw.files.list()`, `.upload(entity, property, { name, type, size })`, `.url(entity, property, key)` |
| Go | `gw.General.Ping(ctx)` | `gw.General.Schemas(ctx)` | `gw.Schema.Typings(ctx)` | `gw.Files.List(ctx)`, `.Upload(ctx, entity, property, gateway.FileUploadRequest{…})`, `.URL(ctx, entity, property, key)` |
| Rust | `gw.general().ping().await?` | `gw.general().schemas().await?` | `gw.schema().typings().await?` | `gw.files().list()`, `.upload(entity, property, &FileUploadRequest { name, kind, size })`, `.url(entity, property, key)` |
| C# | `await gw.General.PingAsync()` | `await gw.General.SchemasAsync()` | `await gw.Schema.TypingsAsync()` | `gw.Files.ListAsync()`, `.UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })`, `.UrlAsync(entity, property, key)` |
| Java | `gw.general().ping()` | `gw.general().schemas()` | `gw.schema().typings()` | `gw.files().list()`, `.upload(entity, property, new FileUploadRequest(name, type, size))`, `.url(entity, property, key)` |
| dgw | `dgw ping` | `dgw schemas` | `dgw schema typings > model.d.ts` | `dgw files list`, `dgw files upload <entity> <property> <file>` (it also sends the bytes), `dgw files url <entity> <property> <key>` |

An upload is two steps: the client asks the gateway for the URL (it checks the type and the size of the file against
the storage of the property), then sends the bytes to the storage with a `PUT` to that URL, and the `key` it answered
is what the property keeps:

```ts
const file = await readFile('chai.png')
const upload = await gw.files.upload('Products', 'photo', { name: 'chai.png', type: 'image/png', size: file.length })
await fetch(upload.url, { method: upload.method, body: file, headers: { 'Content-Type': 'image/png', ...upload.headers } })
await gw.execute('Products.update(p => ({ photo: key })).filter(p => p.id == id)', { key: upload.key, id: 1 })
```

### Reading in streaming {#stream}

Since the clients 0.5.0 (Node 0.6.0; `dgw` 0.2.0) a read can come in streaming, from a gateway 8.2 or later: its
rows a batch at a time as the gateway reads them, never the whole result in memory on either side. It is on REST
([`POST /execute` with `Accept: application/x-ndjson`](../data-gateway/Rest.md#streaming)) and WebSocket ([`query.stream`](../data-gateway/WebSocket.md#streaming)); on MCP it fails with the code
`unsupported`. The rows of each batch are an option of the query, `batchSize` (1 to 10 000). Stopping before the end
(leaving the loop, closing the stream) stops the read in the gateway. Only reads: a write, or a query across
sources, fails with the code `invalid`; an error after the first rows comes in the loop, with the same code as a
query's, and a stream cut before its end is the code `transport`.

| Client | A read in streaming |
| --- | --- |
| Node | `for await (const row of gw.stream(query, data, { batchSize: 500 }))`; `gw.streamBatches(…)` a batch at a time |
| Go | `s, err := gw.Stream(ctx, query, data, &gateway.QueryOptions{BatchSize: 500})`, `for s.Next() { s.Decode(&rows) }`, `s.Err()`, `s.Close()` |
| Rust | `let mut s = gw.stream(query, data, Some(&options)).await?`, `while let Some(rows) = s.next_batch_as::<T>().await? { … }` |
| C# | `await foreach (var row in gw.StreamAsync<T>(query, data, new QueryOptions { BatchSize = 500 }))`; `StreamBatchesAsync` a batch at a time |
| Java | `try (RowStream s = gw.stream(query, data, new QueryOptions().batchSize(500)))`, `s.nextBatch(T.class)` until `null` |
| dgw | `dgw stream <query> --batch-size 500 > rows.ndjson` ([dgw](Cli.md#stream)) |

Since the clients 0.5.0 the REST of Rust, C# and Java also asks for its answers compressed (`Accept-Encoding`): a
large result of a gateway with `server.compression` (8.2) travels several times smaller.

## Node: @lambdaorm/data-gateway-client-node {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) is the
Node client: one API over every data transport of the gateway, chosen by the scheme of the connection string
(`http://` REST, `ws://` WebSocket, `mcp+http://` MCP Streamable HTTP, `mcp+sse://` the older MCP HTTP+SSE, `mcp+ws://`
MCP over WebSocket), and the same error code on all of them. It passes the conformance suite of the gateway on each
one. It needs Node 22 or later.

Step by step: [the Node client](Node.md).

It replaces `@lambdaorm/client`, the earlier Node client with the interface of the library, which is deprecated (its
last version is 1.0.4). The [CLI](Cli.md) no longer runs on a gateway: its REST mode (`-u <url>`) was removed
in @lambdaorm/cli 3.0.0.

## Go: github.com/lambda-orm/data-gateway-client-go {#go}

[`github.com/lambda-orm/data-gateway-client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway-client-go)
(package `gateway`) is the same client in Go: the same connection strings, the same five transports, the same
operations and the same error codes, and it passes the same conformance suite. It needs Go 1.22 or later; its only
dependency is [`github.com/coder/websocket`](https://github.com/coder/websocket).

Step by step: [the Go client](Go.md).

## Rust: lambdaorm-data-gateway-client {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (crate `lambdaorm_gateway`)
is the same client in Rust, `async` on tokio: the same connection strings, transports, operations and error codes, and
the same conformance suite. It needs Rust 1.80 or later.

Step by step: [the Rust client](Rust.md).

## C#: LambdaOrm.DataGateway.Client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) is the same client in
C#, `async` with `Task`: the same connection strings, transports, operations and error codes, and the same conformance
suite. It needs .NET 8 or later and has no dependencies.

Step by step: [the C# client](CSharp.md).

## Java: io.github.lambda-orm:data-gateway-client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
is the same client in Java, on `java.net.http` and Jackson: the same connection strings, transports, operations and
error codes, and the same conformance suite. It needs Java 17 or later.

Step by step: [the Java client](Java.md).

## dgw: the command line {#dgw}

[`dgw`](Cli.md) is the command line of the gateway, built on the Go client: one static binary for Linux, macOS and
Windows ([Downloads](../Downloads.md#dgw)), with the same connection strings and error codes, its credential in the
environment (`DATA_GATEWAY_URL`, `DATA_GATEWAY_API_KEY`, `DATA_GATEWAY_TOKEN`) or in a profile, and its output as JSON,
YAML, a table, NDJSON or values for the shell. It passes the same conformance suite, each operation run as its command.

```sh
dgw x 'Products.filter(p => p.price > min).map(p => [p.name, p.price])' --var min=100 -o raw
```

Step by step: [the command line](Cli.md).

## Side by side {#side-by-side}

| | Node | Go |
| --- | --- | --- |
| Connect | `const gw = await connect(url, { apiKey })` | `gw, err := gateway.Connect(ctx, url, gateway.WithAPIKey(key))` |
| A query | `await gw.execute<Product[]>(query, data)` | `gateway.ExecuteInto[[]Product](ctx, gw, query, data, nil)` |
| A script | `await gw.executeScript(script, data)` | `gw.ExecuteScript(ctx, script, data, nil)` |
| A named query | `await gw.query(name, data)` | `gw.Query(ctx, name, data, nil)` |
| A read in streaming | `for await (const row of gw.stream(query, data))` | `s, err := gw.Stream(ctx, query, data, nil)`, `for s.Next() { s.Decode(&rows) }` |
| The schema | `await gw.schema.search(text)` | `gw.Schema.Search(ctx, text)` |
| An error | `error instanceof GatewayError && error.code === 'unique'` | `gateway.IsCode(err, gateway.CodeUnique)` |
| Changes of the data (`ws://`) | `await gw.subscribe({ entity }, listener)` | `gw.Subscribe(ctx, gateway.SubscribeTarget{Entity: …}, listener)` |
| Close | `await gw.close()` | `gw.Close()` |

| | Rust | C# | Java |
| --- | --- | --- | --- |
| Connect | `Client::connect(url, Options::new().api_key(key)).await?` | `await GatewayClient.ConnectAsync(url, new() { ApiKey = key })` | `GatewayClient.connect(url, GatewayOptions.builder().apiKey(key).build())` |
| A query | `gw.execute_as::<Vec<Product>>(query, data, None).await?` | `await gw.ExecuteAsync<List<Product>>(query, data)` | `gw.execute(query, data, null, new TypeReference<List<Product>>() {})` |
| A script | `gw.execute_script(script, data, None).await?` | `await gw.ExecuteScriptAsync(script, data)` | `gw.executeScript(script, data, null)` |
| A named query | `gw.query(name, data, None).await?` | `await gw.QueryAsync(name, data)` | `gw.query(name, data, null)` |
| A read in streaming | `gw.stream(query, data, None).await?`, `next_batch_as::<T>()` | `await foreach (var row in gw.StreamAsync<T>(query, data))` | `gw.stream(query, data, null)`, `nextBatch(type)` |
| The schema | `gw.schema().search(text).await?` | `await gw.Schema.SearchAsync(text)` | `gw.schema().search(text)` |
| An error | `e.is(ErrorCode::Unique)` | `catch (GatewayException e) when (e.Code == ErrorCode.Unique)` | `e.is(ErrorCode.UNIQUE)` |
| Changes of the data (`ws://`) | `gw.subscribe(SubscribeTarget::Entity(…), listener).await?` | `await gw.SubscribeAsync(new SubscribeTarget { Entity = … }, listener)` | `gw.subscribe(SubscribeTarget.entity(…), listener)` |
| Close | `gw.close().await` | `await gw.DisposeAsync()` (`await using`) | `gw.close()` (`try (…)`) |

The `name` of a named query is the one its signature says, `[namespace.]name` ([named queries](../data-gateway/Rest.md#named-queries),
8.0.0): `gw.query("Northwind.customersOf", { country: "Germany" })`, the same in every client.

## Other languages

The OpenAPI 3 document of the REST API is served by the gateway at `/openapi.json` (Swagger UI at `/doc`): a client
for any language can be generated from it with [OpenAPI Generator](https://openapi-generator.tech), or the API called
with any HTTP library:

```python
import requests

rows = requests.post("http://gateway:8080/iot/v1/execute", headers={"X-Api-Key": key}, json={
    "query": "Devices.filter(p => p.status == status)",
    "data": {"status": "active"},
}).json()
```

## AI agents

Through [MCP](../data-gateway/Mcp.md):

```sh
claude mcp add --transport http iot-v1 http://gateway:8081/iot/v1/mcp --header "X-Api-Key: $KEY"
```

## Web

The [IDE](../ide/index.md) of the gateway, and [`@lambdaorm/ui`](../ide/Embedding.md) to put it in an application of
your own. The gateway answers no CORS: a web application calls it from its backend.
