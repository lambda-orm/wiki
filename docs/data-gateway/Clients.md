# Clients

A Data Gateway is plain HTTP, WebSocket and MCP: any language can call it. This page lists the clients made for it:
the Node, Go, Rust, C# and Java clients, the CLI, a generated client from its OpenAPI document, and an AI agent through MCP.

## Step by step {#step-by-step}

The clients (Node, Go, Rust, C# and Java) are used the same way: a **connection string** says where the gateway is and by which
transport, a **credential** says who calls, and every operation answers what the gateway answers or an error with a
`code` that is the same on every transport. These steps use the gateway of [Getting started](GettingStarted.md)
(Northwind, its steps 1 to 3: `docker compose up -d` and the data imported):

| Transport | Connection string | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | the default choice |
| WebSocket | `ws://localhost:8083/` | one connection for every operation; subscriptions and notifications |
| MCP | `mcp+http://localhost:8081/` | when only the port of MCP is open |

The path after the port is the **route of the schema**: `/` there, because that example serves a single schema at the
root; in a gateway with several, `http://gateway:8080/iot/v1`. The credentials are the keys of its users: `reader-demo-key`
(its role reads) and `backend-demo-key` (writes too).

Each one step by step, in its own page: [Node](ClientNode.md), [Go](ClientGo.md), [Rust](ClientRust.md),
[C#](ClientCSharp.md) and [Java](ClientJava.md).

### The options of a query {#options}

Since the clients 0.2.0 (Go, Rust, C# and Java; in Node, the `QueryOptions` of `@lambdaorm/base` 4.1.0) the options
of a query have `includeNull` and `includeEmpty`: since the gateway 6.0.0 (λORM 5) a read doesn't answer the
properties whose value is `null`, `""` or `[]`, and they keep them ([REST](Rest.md#execute)). The other options are
those of the gateway too: `view` and `stage`, [the role and the stage](Security.md#choice) the user works with, and
`context`, only the [keys the schema lets the client choose](Security.md#context).

| Client | A read that keeps the `null` |
| --- | --- |
| Node | `await gw.execute(query, data, { includeNull: true })` |
| Go | `gw.Execute(ctx, query, data, &gateway.QueryOptions{IncludeNull: true})` |
| Rust | `gw.execute(query, data, Some(&QueryOptions { include_null: Some(true), ..Default::default() })).await?` |
| C# | `await gw.ExecuteAsync(query, data, new QueryOptions { IncludeNull = true })` |
| Java | `gw.execute(query, data, new QueryOptions().includeNull(true))` |

## Node: @lambdaorm/data-gateway-client-node {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) is the
Node client: one API over every data transport of the gateway, chosen by the scheme of the connection string
(`http://` REST, `ws://` WebSocket, `mcp+http://` MCP Streamable HTTP, `mcp+sse://` the older MCP HTTP+SSE, `mcp+ws://`
MCP over WebSocket), and the same error code on all of them. It passes the conformance suite of the gateway on each
one. It needs Node 22 or later.

Step by step: [the Node client](ClientNode.md).

## Go: github.com/lambda-orm/data-gateway-client-go {#go}

[`github.com/lambda-orm/data-gateway-client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway-client-go)
(package `gateway`) is the same client in Go: the same connection strings, the same five transports, the same
operations and the same error codes, and it passes the same conformance suite. It needs Go 1.22 or later; its only
dependency is [`github.com/coder/websocket`](https://github.com/coder/websocket).

Step by step: [the Go client](ClientGo.md).

## Rust: lambdaorm-data-gateway-client {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (crate `lambdaorm_gateway`)
is the same client in Rust, `async` on tokio: the same connection strings, transports, operations and error codes, and
the same conformance suite. It needs Rust 1.80 or later.

Step by step: [the Rust client](ClientRust.md).

## C#: LambdaOrm.DataGateway.Client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) is the same client in
C#, `async` with `Task`: the same connection strings, transports, operations and error codes, and the same conformance
suite. It needs .NET 8 or later and has no dependencies.

Step by step: [the C# client](ClientCSharp.md).

## Java: io.github.lambda-orm:data-gateway-client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
is the same client in Java, on `java.net.http` and Jackson: the same connection strings, transports, operations and
error codes, and the same conformance suite. It needs Java 17 or later.

Step by step: [the Java client](ClientJava.md).

## Side by side {#side-by-side}

| | Node | Go |
| --- | --- | --- |
| Connect | `const gw = await connect(url, { apiKey })` | `gw, err := gateway.Connect(ctx, url, gateway.WithAPIKey(key))` |
| A query | `await gw.execute<Product[]>(query, data)` | `gateway.ExecuteInto[[]Product](ctx, gw, query, data, nil)` |
| A script | `await gw.executeScript(script, data)` | `gw.ExecuteScript(ctx, script, data, nil)` |
| A named query | `await gw.query(name, data)` | `gw.Query(ctx, name, data, nil)` |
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
| The schema | `gw.schema().search(text).await?` | `await gw.Schema.SearchAsync(text)` | `gw.schema().search(text)` |
| An error | `e.is(ErrorCode::Unique)` | `catch (GatewayException e) when (e.Code == ErrorCode.Unique)` | `e.is(ErrorCode.UNIQUE)` |
| Changes of the data (`ws://`) | `gw.subscribe(SubscribeTarget::Entity(…), listener).await?` | `await gw.SubscribeAsync(new SubscribeTarget { Entity = … }, listener)` | `gw.subscribe(SubscribeTarget.entity(…), listener)` |
| Close | `gw.close().await` | `await gw.DisposeAsync()` (`await using`) | `gw.close()` (`try (…)`) |

## Node: @lambdaorm/client

[`@lambdaorm/client`](https://www.npmjs.com/package/@lambdaorm/client) has the same interface as the library
(`orm.execute`, `orm.plan`, `orm.executeScript`, …) and runs it on a Data Gateway. The URL includes the schema's
route; `http(s)://` uses the REST API and `ws(s)://` the [WebSocket API](WebSocket.md).

```sh
npm install @lambdaorm/client
```

```ts
import { orm } from '@lambdaorm/client'

// REST, an API key
await orm.init('http://gateway:8080/iot/v1', { headers: { 'X-Api-Key': process.env.IOT_KEY } })
const devices = await orm.execute('Devices.filter(p => p.status == status)', { status: 'active' })

// a bearer token: sent as Authorization: Bearer <token>
await orm.init('http://gateway:8080/iot/v1', { token: process.env.IOT_TOKEN })
```

Over WebSocket, every operation uses one persistent connection, and `orm.on` receives the [notifications](WebSocket.md#notifications)
(`queue.completed`, `queue.failed`, `schema.statusChanged`):

```ts
await orm.init('ws://gateway:8083/iot/v1', { headers: { 'X-Api-Key': process.env.IOT_KEY } })
const stop = orm.on('schema.statusChanged', state => console.log(state.path, state.status, state.reason))
const products = await orm.execute('Products.filter(p => p.price > minPrice)', { minPrice: 50 })
// …
stop()
await orm.end()     // closes the connection
```

With a single schema at the root, the URL is the gateway's: `http://gateway:8080`.

## CLI

The [CLI](../cli/index.md) runs its commands locally with a workspace (`-w`) or on a Data Gateway with `-u` and the
schema's URL. With bearer authentication, the token is taken from the `SERVICE_TOKEN` environment variable:

```sh
export SERVICE_TOKEN=…
lambdaorm execute -q "Devices.filter(p => p.status == 'active')" -u http://gateway:8080/iot/v1
lambdaorm script -x "orm.execute(\"Devices.map(p => count(1))\")" -u http://gateway:8080/iot/v1
```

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

Through [MCP](Mcp.md):

```sh
claude mcp add --transport http iot-v1 http://gateway:8081/iot/v1/mcp --header "X-Api-Key: $KEY"
```

## Web

The [IDE](../ide/index.md) of the gateway, and [`@lambdaorm/ui`](../ide/Embedding.md) to put it in an application of
your own. The gateway answers no CORS: a web application calls it from its backend.
