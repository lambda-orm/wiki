# Go client {#go}

[`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go)
(0.11.0, package `gateway`) is the Go client of the Data Gateway: the same API as the other clients, over every
transport. It needs Go 1.22 or later; its only dependency is [`github.com/coder/websocket`](https://github.com/coder/websocket).
[`dgw`](../cli/index.md) is built on it.

```sh
go get github.com/lambda-orm/data-gateway/packages/client-go
```

## Step by step {#step-by-step}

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

## Connect {#connect}

`gateway.Connect(ctx, url, options...)` gives a `*Client`, safe for concurrent use; `Close()` closes it. Every
operation takes a `context.Context`.

| Option | Environment | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | the connection string when `Connect` gets `""` |
| `WithAPIKey(key)` | `DATA_GATEWAY_API_KEY` | sent as `X-Api-Key` |
| `WithToken(token)`, `WithTokenFunc(f)` | `DATA_GATEWAY_TOKEN` | sent as `Authorization: Bearer`; the function is asked on every request |
| `WithBasic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | a user of the gateway and its password, as `Authorization: Basic` |
| `WithHeader`, `WithTimeout`, `WithStage` | | another header, the time of each operation (30 s), the stage of every query |
| `WithTraceparent(f)` | | the W3C context of the trace of each request |
| `WithTruncatedRows()` | | MCP: a list cut at `mcp.maxRows` gives its rows instead of the error `truncated` |

## Queries {#queries}

| | |
| --- | --- |
| `Execute(ctx, query, data, *QueryOptions)`, `ExecuteInto[T](ctx, c, …)` | runs a query: its rows, or what a write answers |
| `ExecuteScript(ctx, script, data, *ScriptOptions)`, `ExecuteScriptInto[T]` | a script of λORM in one transaction (`scripts.enabled`) |
| `Queries(ctx)`, `Query(ctx, name, data, *QueryOptions)`, `QueryInto[T]` | the named queries, and one by its name |
| `Plan`, `Metadata`, `Model`, `Parameters`, `Constraints` | what a query would run, read, return, need and check |
| `Schema.Entities(ctx)`, `Schema.Entity(ctx, name)`, `Schema.Search(ctx, text)`, `Schema.Describe(ctx, entities)`, … | the schema as the gateway loaded it |
| `Stage.Exists`, `Stage.Export`, `Stage.Import` | the data of a stage |
| `General.Version(ctx)`, `.Health(ctx)`, `.Ping(ctx)`, `.Schemas(ctx)`, `Schema.Typings(ctx)`, `Whoami(ctx)` | [the gateway](../index.md#gateway-files) |

## Repositories {#repositories}

[`dgw build -l go`](../cli/index.md#build) writes `model.go` (a struct per entity, in the package `domain`) and a repository per
entity (`NewCountryRepository(client)`), on `Repository[T]` of the client: `Insert`, `BulkInsert`, `Update`, `Merge`,
`Upsert`, `Delete`, `BulkDelete`, `BulkMerge`, `List`, and `Query()`, a query by its clauses (`Filter`, `Include`,
`Having`, `Map`, `Sort`, `Page`) that runs with `Execute`, `List`, `First`, `DeleteAll`, `UpdateAll`.

```sh
dgw build -l go --out countries/domain    # model.go, metamodel.go and a repository per entity
```

```go
countries := domain.NewCountryRepository(client)
if _, err := countries.Insert(ctx, country, "p => p.states"); err != nil {
	return err
}
arg, err := countries.Query().Filter("p => p.iso3 == iso3").Include("p => p.states").First(ctx, map[string]any{"iso3": "ARG"})
```

## Typed queries {#typed}

`gateway.Typed(repository, domain.NewQProduct)` builds a query with the metamodel of the entity, which
`dgw build -l go` writes in `metamodel.go`: checked by the compiler, with the expressions of λORM only (`Eq`, `Ne`,
`Gt`, `Ge`, `Lt`, `Le`, `And`, `Or`, `Not`, `In`, `Between`, `IsNull`, `Like`, `StartsWith`, the functions of texts,
numbers and dates, the aggregates) in the package `query`. Every value goes to the data of the query as a variable,
never into its text.

```go
rows, err := gateway.Typed(products.Repository, domain.NewQProduct).
	Filter(func(p domain.QProduct) query.Condition {
		return p.Price.Gt(minPrice).And(p.Category().Name.Eq("Beverages"))
	}).
	Include(func(p domain.QProduct) query.Expr { return p.Category() }).
	Sort(func(p domain.QProduct) query.Expr { return query.Many(p.Category().Name, p.Price.Desc()) }).
	Page(1, 20).
	List(ctx)
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…
```

## Transactions {#transactions}

`ExecuteScript` runs a script of λORM in one transaction. An interactive transaction (gateway ≥ 9.6,
`transactions.enabled` and the action `transaction`) stays open across calls, over REST, WebSocket and MCP:
`Transaction` commits when the work returns `nil` and rolls back when it returns an error; `Begin` gives the
`*Transaction` to `Commit` or `Rollback` yourself.

```go
err := gw.Transaction(ctx, nil, func(tx *gateway.Transaction) error {
	category, err := tx.Execute(ctx, "Categories.insert()", map[string]any{"name": "Drinks"}, nil)
	if err != nil {
		return err
	}
	_, err = tx.Execute(ctx, "Products.insert()", map[string]any{"name": "Mate", "categoryId": category.(map[string]any)["id"], "price": 10}, nil)
	return err
})
```

## Streams {#stream}

`Stream(ctx, query, data, *QueryOptions)` reads a query in streaming (REST and WebSocket): `Next`, `Batch`, `Decode`,
`Err` and `Close`, `QueryOptions.BatchSize` rows each batch; `Close` before its end stops the read in the gateway
([streaming](../index.md#stream)).

```go
s, err := gw.Stream(ctx, "Orders.include(p => p.details)", nil, &gateway.QueryOptions{BatchSize: 500})
if err != nil {
	return err
}
defer s.Close()
for s.Next() {
	var orders []Order
	if err := s.Decode(&orders); err != nil {
		return err
	}
	process(orders)
}
return s.Err()
```

## Admin client {#admin}

The package `admin` (`github.com/lambda-orm/data-gateway/packages/client-go/admin`) is the client of the `management`
port, the API `dgw` uses: sessions, workspaces, the `lambdaORM.yaml`, the commands of λORM as jobs (`Command`, from
its preview to its result), `Build`, `Structure`. Over REST by default, or over the MCP of management with
`admin.WithTransport(admin.MCP)` ([the admin client](../index.md#admin)); `Tools` and `CallTool` on both. The tools that
write need `mcp.adminWrites: true` in the gateway: without it, the code `forbidden`; a method with no tool is
`unsupported`.

```go
c, err := admin.New("http://localhost:9292", admin.WithTransport(admin.MCP))
if err != nil {
	return err
}
_, err = c.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "my-tool"})   // always REST
file, err := c.ReadSchema(ctx, "lab")                                                                  // admin_schema_get
job, err := c.Command(ctx, "lab", "push", admin.CommandRequest{Stage: "default"}, admin.RunRequest{})
```

## Errors {#errors}

Every operation that fails returns an `*gateway.Error`, with a `Code` that is the same on every transport
([the codes](../index.md#errors)): `gateway.IsCode(err, gateway.CodeUnique)`, or `errors.As(err, &e)` for `Name`,
`Status`, `DBCode`, `Category`, `Entity`, `Action` and `Suggestions`. When `WithTimeout` or the `ctx` runs out, the
code is `timeout` and `errors.Is(err, context.DeadlineExceeded)`.

## Labs {#labs}

The [Go labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic) | `dgw build`, insert and query into the model |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries) | include, sort, page, map, aggregates, variables |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository) | the repositories `dgw build` writes |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/04-repository-query) | the queries of a repository by their clauses |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction) | several writes in one script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query) | the metamodel `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch) | the databases against the schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull) | the schema from the databases |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect) | the schema from a data file |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate) | the schema, the tables and the data from a data file |
