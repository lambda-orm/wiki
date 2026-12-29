# Go client {#go}

[`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go)
(package `gateway`) is the Go client of the Data Gateway: the same API as the other clients, over every transport. The
scheme of the connection string chooses REST, WebSocket or MCP, and the same query gives the same result, and the same
error the same code, whichever you use. [`dgw`](../cli/index.md) is built on it.

## Install {#install}

```sh
go get github.com/lambda-orm/data-gateway/packages/client-go
```

```go
import gateway "github.com/lambda-orm/data-gateway/packages/client-go"
```

- **Go 1.22 or later.** Its only dependency is [`github.com/coder/websocket`](https://github.com/coder/websocket).
- **Version 0.12.0** (`gateway.Version`). Go has no registry: the module is the folder `packages/client-go` of the
  repository [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway), and a version is its tag
  `packages/client-go/v<version>` (`go get github.com/lambda-orm/data-gateway/packages/client-go@v0.12.0`). Up to 0.5
  the module was `github.com/lambda-orm/data-gateway-client-go`, which has no new versions.
- It has three packages: `gateway` (the data: queries, repositories, transactions, streams), `gateway/query` (the
  expressions of the [typed queries](Repositories.md#typed)) and `gateway/admin` (the [administration](Admin.md) of
  the gateway, the API of `dgw`).

## Compatibility with the gateway {#compatibility}

The Data Gateway is written in Rust (9.x, image `flaviorita/data-gateway`), with λORM, also in Rust, as its engine.
Some operations need a version of the gateway:

| Operation | Gateway |
| --- | --- |
| `Execute`, `ExecuteScript`, named queries, the schema, `Plan`, `Metadata`… | any |
| `Stream` (reading in streaming) | ≥ 8.2 |
| `dgw build -l go`: the model and the repositories | ≥ 9.3 (client ≥ 0.8.0) |
| Interactive transactions, typed queries (`metamodel.go`), `WithTraceparent`, `Whoami` over WebSocket and MCP, the admin over MCP | ≥ 9.6 (client ≥ 0.10.0) |

Since 9.8 the gateway serves the subscriptions and the notifications (`Subscribe`, `On`, over WebSocket), the files
(`Files`, over REST and WebSocket) and the five transports, `mcp+sse://` and `mcp+ws://` too. What it doesn't do yet
answers 501, and the client gives it as an error: the queued queries (`ExecuteQueued`) and the approvals (`Approval`).

## A first program {#first-program}

These steps use the gateway of [Getting started](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
and the data imported). Its keys are `reader-demo-key` (reads) and `backend-demo-key` (writes too).

**1. The project.**

```sh
mkdir shop && cd shop
go mod init example.com/shop
go get github.com/lambda-orm/data-gateway/packages/client-go
```

**2. Where the gateway is**, in the environment:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Connect, query, handle the errors.** `main.go`:

```go
package main

import (
	"context"
	"fmt"
	"log"

	gateway "github.com/lambda-orm/data-gateway/packages/client-go"
)

type Product struct {
	Name  string  `json:"name"`
	Price float64 `json:"price"`
}

func main() {
	ctx := context.Background()
	// "" takes DATA_GATEWAY_URL; the key, DATA_GATEWAY_API_KEY
	gw, err := gateway.Connect(ctx, "")
	if err != nil {
		log.Fatal(err)
	}
	defer gw.Close()

	products, err := gateway.ExecuteInto[[]Product](ctx, gw,
		"Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
		map[string]any{"minPrice": 50}, nil)
	if err != nil {
		log.Fatal(err)
	}
	for _, p := range products {
		fmt.Println(p.Name, p.Price)
	}

	_, err = gw.Execute(ctx, "Categories.insert()", map[string]any{"name": "Beverages"}, nil)
	switch {
	case gateway.IsCode(err, gateway.CodeUnique):
		fmt.Println("it already exists")
	case err != nil:
		fmt.Println(err)
	}
}
```

**4. Run it.**

```sh
go run .
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

With `DATA_GATEWAY_API_KEY=backend-demo-key` the write reaches the database, which refuses the repeated category: `it
already exists`. With `DATA_GATEWAY_URL=ws://localhost:8083/` or `mcp+http://localhost:8081/` the same code goes by
WebSocket or MCP.

## The API at a glance {#api}

| | |
| --- | --- |
| `gateway.Connect(ctx, url, options...)`, `Close`, `Transport` | [the connection](Connection.md) |
| `Execute`, `ExecuteInto[T]`, `ExecuteScript`, `ExecuteScriptInto[T]`, `Queries`, `Query`, `QueryInto[T]` | [queries and scripts](Queries.md) |
| `Plan`, `Metadata`, `Model`, `Parameters`, `Constraints` | [what a query does, without running it](Queries.md#metadata) |
| `Schema.*`, `Stage.*`, `General.*`, `Whoami` | [the schema, the stages, the gateway](Queries.md#schema) |
| `Stream`, `Files.*`, `Subscribe`, `On` | [streams, files and notifications](Streams.md) |
| `NewRepository[T]`, `Repository[T]`, `Query[T]`, `Typed`, `TypedList`, package `query` | [repositories and typed queries](Repositories.md) |
| `Transaction`, `Begin`, `ExecuteInTx[T]` | [transactions](Transactions.md) |
| package `admin` | [the administration](Admin.md) |
| `*gateway.Error`, `IsCode`, `Code*` | [errors](Errors.md) |

## This section {#section}

- [Connection](Connection.md): the connection string, the transports, the credentials, the options, the lifecycle.
- [Queries](Queries.md): queries with their data, results, options, metadata, named queries, scripts, the schema.
- [Streams and files](Streams.md): reading in streaming, the files of the properties, the notifications.
- [Repositories and typed queries](Repositories.md): `dgw build -l go`, the model, the repositories, the metamodel.
- [Transactions](Transactions.md): interactive transactions and scripts.
- [Administration](Admin.md): the package `admin`, over REST or the MCP of management.
- [Errors](Errors.md): the codes, the fields of an error, what to retry.
- [Comparison](Comparison.md): the times against GORM, and how each query is written.
- [Labs](Labs.md): the ten Go labs, step by step.

## Tests {#tests}

```sh
go test ./...          # the transports against fake gateways (httptest), no Docker
go run ./conformance   # the conformance suite (packages/conformance) on every transport, against a real gateway
```

Every case of the [conformance suite](../index.md#conformance) runs with this client on every transport.
