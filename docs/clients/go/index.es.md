# Cliente de Go {#go}

[`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go)
(0.11.0, paquete `gateway`) es el cliente de Go del Data Gateway: la misma API que los otros clientes, sobre todos los
transportes. Necesita Go 1.22 o posterior; su única dependencia es [`github.com/coder/websocket`](https://github.com/coder/websocket).
[`dgw`](../cli/index.md) está construido sobre él.

```sh
go get github.com/lambda-orm/data-gateway/packages/client-go
```

## Paso a paso {#step-by-step}

Estos pasos usan el gateway de [Primeros pasos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
y los datos importados). Sus claves son `reader-demo-key` (lee) y `backend-demo-key` (también escribe).

**1. El proyecto.**

```sh
mkdir shop && cd shop
go mod init example.com/shop
go get github.com/lambda-orm/data-gateway/packages/client-go
```

**2. Dónde está el gateway**, en el entorno:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, manejar los errores.** `main.go`:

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

**4. Ejecutarlo.**

```sh
go run .
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Con `DATA_GATEWAY_API_KEY=backend-demo-key` la escritura llega a la base de datos, que rechaza la categoría repetida:
`it already exists`. Con `DATA_GATEWAY_URL=ws://localhost:8083/` o `mcp+http://localhost:8081/` el mismo código va por
WebSocket o MCP.

## Conectar {#connect}

`gateway.Connect(ctx, url, options...)` da un `*Client`, seguro para uso concurrente; `Close()` lo cierra. Cada
operación recibe un `context.Context`.

| Opción | Entorno | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | la cadena de conexión cuando `Connect` recibe `""` |
| `WithAPIKey(key)` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `WithToken(token)`, `WithTokenFunc(f)` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer`; la función se consulta en cada petición |
| `WithBasic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | un usuario del gateway y su contraseña, como `Authorization: Basic` |
| `WithHeader`, `WithTimeout`, `WithStage` | | otra cabecera, el tiempo de cada operación (30 s), el stage de cada consulta |
| `WithTraceparent(f)` | | el contexto W3C de la traza de cada petición |
| `WithTruncatedRows()` | | MCP: una lista cortada en `mcp.maxRows` da sus filas en lugar del error `truncated` |

## Consultas {#queries}

| | |
| --- | --- |
| `Execute(ctx, query, data, *QueryOptions)`, `ExecuteInto[T](ctx, c, …)` | ejecuta una consulta: sus filas, o lo que responde una escritura |
| `ExecuteScript(ctx, script, data, *ScriptOptions)`, `ExecuteScriptInto[T]` | un script de λORM en una transacción (`scripts.enabled`) |
| `Queries(ctx)`, `Query(ctx, name, data, *QueryOptions)`, `QueryInto[T]` | las consultas con nombre, y una por su nombre |
| `Plan`, `Metadata`, `Model`, `Parameters`, `Constraints` | lo que una consulta ejecutaría, leería, devolvería, necesitaría y comprobaría |
| `Schema.Entities(ctx)`, `Schema.Entity(ctx, name)`, `Schema.Search(ctx, text)`, `Schema.Describe(ctx, entities)`, … | el schema tal como lo cargó el gateway |
| `Stage.Exists`, `Stage.Export`, `Stage.Import` | los datos de un stage |
| `General.Version(ctx)`, `.Health(ctx)`, `.Ping(ctx)`, `.Schemas(ctx)`, `Schema.Typings(ctx)`, `Whoami(ctx)` | [el gateway](../index.md#gateway-files) |

## Repositorios {#repositories}

[`dgw build -l go`](../cli/index.md#build) escribe `model.go` (un struct por entidad, en el paquete `domain`) y un repositorio
por entidad (`NewCountryRepository(client)`), sobre `Repository[T]` del cliente: `Insert`, `BulkInsert`, `Update`,
`Merge`, `Upsert`, `Delete`, `BulkDelete`, `BulkMerge`, `List`, y `Query()`, una consulta por sus cláusulas (`Filter`,
`Include`, `Having`, `Map`, `Sort`, `Page`) que se ejecuta con `Execute`, `List`, `First`, `DeleteAll`, `UpdateAll`.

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

`gateway.Typed(repository, domain.NewQProduct)` construye una consulta con el metamodelo de la entidad, que
`dgw build -l go` escribe en `metamodel.go`: comprobada por el compilador, solo con las expresiones de λORM (`Eq`,
`Ne`, `Gt`, `Ge`, `Lt`, `Le`, `And`, `Or`, `Not`, `In`, `Between`, `IsNull`, `Like`, `StartsWith`, las funciones de
textos, números y fechas, los agregados) en el paquete `query`. Cada valor va a los datos de la consulta como
variable, nunca a su texto.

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

## Transacciones {#transactions}

`ExecuteScript` ejecuta un script de λORM en una transacción. Una transacción interactiva (gateway ≥ 9.6,
`transactions.enabled` y la acción `transaction`) queda abierta entre llamadas, por REST, WebSocket y MCP:
`Transaction` confirma cuando el trabajo devuelve `nil` y revierte cuando devuelve un error; `Begin` da la
`*Transaction` para hacer `Commit` o `Rollback` uno mismo.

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

`Stream(ctx, query, data, *QueryOptions)` lee una consulta en streaming (REST y WebSocket): `Next`, `Batch`, `Decode`,
`Err` y `Close`, `QueryOptions.BatchSize` filas por lote; `Close` antes del final detiene la lectura en el gateway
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

## Cliente de administración {#admin}

El paquete `admin` (`github.com/lambda-orm/data-gateway/packages/client-go/admin`) es el cliente del puerto
`management`, la API que usa `dgw`: sesiones, workspaces, el `lambdaORM.yaml`, los comandos de λORM como jobs
(`Command`, de su vista previa a su resultado), `Build`, `Structure`. Por REST por defecto, o por el MCP de management
con `admin.WithTransport(admin.MCP)` ([el cliente de administración](../index.md#admin)); `Tools` y `CallTool` en ambos.
Las herramientas que escriben necesitan `mcp.adminWrites: true` en el gateway: sin él, el código `forbidden`; un
método sin herramienta es `unsupported`.

```go
c, err := admin.New("http://localhost:9292", admin.WithTransport(admin.MCP))
if err != nil {
	return err
}
_, err = c.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "my-tool"})   // always REST
file, err := c.ReadSchema(ctx, "lab")                                                                  // admin_schema_get
job, err := c.Command(ctx, "lab", "push", admin.CommandRequest{Stage: "default"}, admin.RunRequest{})
```

## Errores {#errors}

Toda operación que falla devuelve un `*gateway.Error`, con un `Code` que es el mismo en todos los transportes
([los códigos](../index.md#errors)): `gateway.IsCode(err, gateway.CodeUnique)`, o `errors.As(err, &e)` para `Name`,
`Status`, `DBCode`, `Category`, `Entity`, `Action` y `Suggestions`. Cuando se agota `WithTimeout` o el `ctx`, el código
es `timeout` y `errors.Is(err, context.DeadlineExceeded)`.

## Labs {#labs}

Los [labs de Go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic) | `dgw build`, insertar y consultar en el modelo |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries) | include, sort, page, map, agregados, variables |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository) | los repositorios que escribe `dgw build` |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/04-repository-query) | las consultas de un repositorio por sus cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction) | varias escrituras en un script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query) | el metamodelo `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch) | las bases de datos frente al schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull) | el schema desde las bases de datos |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect) | el schema desde un archivo de datos |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate) | el schema, las tablas y los datos desde un archivo de datos |
