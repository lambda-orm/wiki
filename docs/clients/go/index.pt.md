# Cliente Go {#go}

[`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go)
(0.11.0, pacote `gateway`) é o cliente Go do Data Gateway: a mesma API dos outros clientes, sobre todos os
transportes. Precisa do Go 1.22 ou posterior; sua única dependência é o [`github.com/coder/websocket`](https://github.com/coder/websocket).
O [`dgw`](../cli/index.md) é construído sobre ele.

```sh
go get github.com/lambda-orm/data-gateway/packages/client-go
```

## Passo a passo {#step-by-step}

Estes passos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
e os dados importados). Suas chaves são `reader-demo-key` (lê) e `backend-demo-key` (também escreve).

**1. O projeto.**

```sh
mkdir shop && cd shop
go mod init example.com/shop
go get github.com/lambda-orm/data-gateway/packages/client-go
```

**2. Onde está o gateway**, no ambiente:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, tratar os erros.** `main.go`:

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

**4. Executar.**

```sh
go run .
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Com `DATA_GATEWAY_API_KEY=backend-demo-key` a escrita chega ao banco de dados, que recusa a categoria repetida: `it
already exists`. Com `DATA_GATEWAY_URL=ws://localhost:8083/` ou `mcp+http://localhost:8081/` o mesmo código vai por
WebSocket ou MCP.

## Conectar {#connect}

`gateway.Connect(ctx, url, options...)` dá um `*Client`, seguro para uso concorrente; `Close()` o fecha. Cada operação
recebe um `context.Context`.

| Opção | Ambiente | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | a string de conexão quando `Connect` recebe `""` |
| `WithAPIKey(key)` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `WithToken(token)`, `WithTokenFunc(f)` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer`; a função é consultada a cada requisição |
| `WithBasic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | um usuário do gateway e sua senha, como `Authorization: Basic` |
| `WithHeader`, `WithTimeout`, `WithStage` | | outro cabeçalho, o tempo de cada operação (30 s), o stage de cada consulta |
| `WithTraceparent(f)` | | o contexto W3C do trace de cada requisição |
| `WithTruncatedRows()` | | MCP: uma lista cortada em `mcp.maxRows` dá suas linhas em vez do erro `truncated` |

## Consultas {#queries}

| | |
| --- | --- |
| `Execute(ctx, query, data, *QueryOptions)`, `ExecuteInto[T](ctx, c, …)` | executa uma consulta: suas linhas, ou o que uma escrita responde |
| `ExecuteScript(ctx, script, data, *ScriptOptions)`, `ExecuteScriptInto[T]` | um script de λORM em uma transação (`scripts.enabled`) |
| `Queries(ctx)`, `Query(ctx, name, data, *QueryOptions)`, `QueryInto[T]` | as consultas nomeadas, e uma pelo seu nome |
| `Plan`, `Metadata`, `Model`, `Parameters`, `Constraints` | o que uma consulta executaria, leria, retornaria, precisaria e verificaria |
| `Schema.Entities(ctx)`, `Schema.Entity(ctx, name)`, `Schema.Search(ctx, text)`, `Schema.Describe(ctx, entities)`, … | o schema como o gateway o carregou |
| `Stage.Exists`, `Stage.Export`, `Stage.Import` | os dados de um stage |
| `General.Version(ctx)`, `.Health(ctx)`, `.Ping(ctx)`, `.Schemas(ctx)`, `Schema.Typings(ctx)`, `Whoami(ctx)` | [o gateway](../index.md#gateway-files) |

## Repositórios {#repositories}

O [`dgw build -l go`](../cli/index.md#build) escreve `model.go` (um struct por entidade, no pacote `domain`) e um repositório
por entidade (`NewCountryRepository(client)`), sobre o `Repository[T]` do cliente: `Insert`, `BulkInsert`, `Update`,
`Merge`, `Upsert`, `Delete`, `BulkDelete`, `BulkMerge`, `List`, e `Query()`, uma consulta pelas suas cláusulas
(`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`) que roda com `Execute`, `List`, `First`, `DeleteAll`,
`UpdateAll`.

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

## Consultas tipadas {#typed}

`gateway.Typed(repository, domain.NewQProduct)` monta uma consulta com o metamodelo da entidade, que o
`dgw build -l go` escreve em `metamodel.go`: verificada pelo compilador, só com as expressões de λORM (`Eq`, `Ne`,
`Gt`, `Ge`, `Lt`, `Le`, `And`, `Or`, `Not`, `In`, `Between`, `IsNull`, `Like`, `StartsWith`, as funções de textos,
números e datas, os agregados) no pacote `query`. Cada valor vai para os dados da consulta como variável, nunca para o
seu texto.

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

## Transações {#transactions}

`ExecuteScript` executa um script de λORM em uma transação. Uma transação interativa (gateway ≥ 9.6,
`transactions.enabled` e a ação `transaction`) fica aberta entre chamadas, por REST, WebSocket e MCP: `Transaction`
confirma quando o trabalho retorna `nil` e desfaz quando retorna um erro; `Begin` dá a `*Transaction` para você fazer
`Commit` ou `Rollback`.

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

`Stream(ctx, query, data, *QueryOptions)` lê uma consulta em streaming (REST e WebSocket): `Next`, `Batch`, `Decode`,
`Err` e `Close`, `QueryOptions.BatchSize` linhas por lote; `Close` antes do fim para a leitura no gateway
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

## Cliente de administração {#admin}

O pacote `admin` (`github.com/lambda-orm/data-gateway/packages/client-go/admin`) é o cliente da porta `management`, a
API que o `dgw` usa: sessões, workspaces, o `lambdaORM.yaml`, os comandos de λORM como jobs (`Command`, da sua prévia
ao seu resultado), `Build`, `Structure`. Por REST por padrão, ou pelo MCP de management com
`admin.WithTransport(admin.MCP)` ([o cliente de administração](../index.md#admin)); `Tools` e `CallTool` nos dois. As
ferramentas que escrevem precisam de `mcp.adminWrites: true` no gateway: sem ele, o código `forbidden`; um método sem
ferramenta é `unsupported`.

```go
c, err := admin.New("http://localhost:9292", admin.WithTransport(admin.MCP))
if err != nil {
	return err
}
_, err = c.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "my-tool"})   // always REST
file, err := c.ReadSchema(ctx, "lab")                                                                  // admin_schema_get
job, err := c.Command(ctx, "lab", "push", admin.CommandRequest{Stage: "default"}, admin.RunRequest{})
```

## Erros {#errors}

Toda operação que falha retorna um `*gateway.Error`, com um `Code` que é o mesmo em todos os transportes
([os códigos](../index.md#errors)): `gateway.IsCode(err, gateway.CodeUnique)`, ou `errors.As(err, &e)` para `Name`,
`Status`, `DBCode`, `Category`, `Entity`, `Action` e `Suggestions`. Quando `WithTimeout` ou o `ctx` se esgota, o código
é `timeout` e `errors.Is(err, context.DeadlineExceeded)`.

## Labs {#labs}

Os [labs de Go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic) | `dgw build`, inserir e consultar no modelo |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries) | include, sort, page, map, agregados, variáveis |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository) | os repositórios que o `dgw build` escreve |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/04-repository-query) | as consultas de um repositório pelas suas cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction) | várias escritas em um script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query) | o metamodelo `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch) | os bancos de dados frente ao schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull) | o schema a partir dos bancos de dados |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect) | o schema a partir de um arquivo de dados |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate) | o schema, as tabelas e os dados a partir de um arquivo de dados |
