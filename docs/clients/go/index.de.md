# Go-Client {#go}

[`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go)
(0.11.0, Paket `gateway`) ist der Go-Client des Data Gateways: dieselbe API wie die anderen Clients, über jeden
Transport. Er braucht Go 1.22 oder neuer; seine einzige Abhängigkeit ist [`github.com/coder/websocket`](https://github.com/coder/websocket).
[`dgw`](../cli/index.md) baut auf ihm auf.

```sh
go get github.com/lambda-orm/data-gateway/packages/client-go
```

## Schritt für Schritt {#step-by-step}

Diese Schritte nutzen das Gateway aus [Erste Schritte](../../data-gateway/GettingStarted.md) (Northwind:
`docker compose up -d` und die Daten importiert). Seine Schlüssel sind `reader-demo-key` (liest) und
`backend-demo-key` (schreibt auch).

**1. Das Projekt.**

```sh
mkdir shop && cd shop
go mod init example.com/shop
go get github.com/lambda-orm/data-gateway/packages/client-go
```

**2. Wo das Gateway ist**, in der Umgebung:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Verbinden, abfragen, die Fehler behandeln.** `main.go`:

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

**4. Ausführen.**

```sh
go run .
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Mit `DATA_GATEWAY_API_KEY=backend-demo-key` erreicht das Schreiben die Datenbank, die die wiederholte Kategorie
ablehnt: `it already exists`. Mit `DATA_GATEWAY_URL=ws://localhost:8083/` oder `mcp+http://localhost:8081/` geht
derselbe Code über WebSocket oder MCP.

## Verbinden {#connect}

`gateway.Connect(ctx, url, options...)` gibt einen `*Client`, sicher für nebenläufige Nutzung; `Close()` schließt
ihn. Jede Operation nimmt einen `context.Context`.

| Option | Umgebung | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | die Verbindungszeichenfolge, wenn `Connect` `""` bekommt |
| `WithAPIKey(key)` | `DATA_GATEWAY_API_KEY` | gesendet als `X-Api-Key` |
| `WithToken(token)`, `WithTokenFunc(f)` | `DATA_GATEWAY_TOKEN` | gesendet als `Authorization: Bearer`; die Funktion wird bei jeder Anfrage gefragt |
| `WithBasic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | ein Benutzer des Gateways und sein Passwort, als `Authorization: Basic` |
| `WithHeader`, `WithTimeout`, `WithStage` | | ein weiterer Header, die Zeit jeder Operation (30 s), der Stage jeder Abfrage |
| `WithTraceparent(f)` | | der W3C-Kontext des Traces jeder Anfrage |
| `WithTruncatedRows()` | | MCP: Eine bei `mcp.maxRows` abgeschnittene Liste gibt ihre Zeilen statt des Fehlers `truncated` |

## Abfragen {#queries}

| | |
| --- | --- |
| `Execute(ctx, query, data, *QueryOptions)`, `ExecuteInto[T](ctx, c, …)` | führt eine Abfrage aus: ihre Zeilen, oder was ein Schreibvorgang antwortet |
| `ExecuteScript(ctx, script, data, *ScriptOptions)`, `ExecuteScriptInto[T]` | ein Skript von λORM in einer Transaktion (`scripts.enabled`) |
| `Queries(ctx)`, `Query(ctx, name, data, *QueryOptions)`, `QueryInto[T]` | die benannten Abfragen, und eine über ihren Namen |
| `Plan`, `Metadata`, `Model`, `Parameters`, `Constraints` | was eine Abfrage ausführen, lesen, zurückgeben, brauchen und prüfen würde |
| `Schema.Entities(ctx)`, `Schema.Entity(ctx, name)`, `Schema.Search(ctx, text)`, `Schema.Describe(ctx, entities)`, … | das Schema, wie das Gateway es geladen hat |
| `Stage.Exists`, `Stage.Export`, `Stage.Import` | die Daten eines Stage |
| `General.Version(ctx)`, `.Health(ctx)`, `.Ping(ctx)`, `.Schemas(ctx)`, `Schema.Typings(ctx)`, `Whoami(ctx)` | [das Gateway](../index.md#gateway-files) |

## Repositories {#repositories}

[`dgw build -l go`](../cli/index.md#build) schreibt `model.go` (ein Struct pro Entität, im Paket `domain`) und ein Repository
pro Entität (`NewCountryRepository(client)`), auf `Repository[T]` des Clients: `Insert`, `BulkInsert`, `Update`,
`Merge`, `Upsert`, `Delete`, `BulkDelete`, `BulkMerge`, `List`, und `Query()`, eine Abfrage über ihre Klauseln
(`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`), die mit `Execute`, `List`, `First`, `DeleteAll`, `UpdateAll`
läuft.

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

## Typisierte Abfragen {#typed}

`gateway.Typed(repository, domain.NewQProduct)` baut eine Abfrage mit dem Metamodell der Entität, das
`dgw build -l go` in `metamodel.go` schreibt: vom Compiler geprüft, nur mit den Ausdrücken von λORM (`Eq`, `Ne`, `Gt`,
`Ge`, `Lt`, `Le`, `And`, `Or`, `Not`, `In`, `Between`, `IsNull`, `Like`, `StartsWith`, den Funktionen für Texte,
Zahlen und Datumswerte, den Aggregaten) im Paket `query`. Jeder Wert geht als Variable in die Daten der Abfrage, nie in
ihren Text.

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

## Transaktionen {#transactions}

`ExecuteScript` führt ein Skript von λORM in einer Transaktion aus. Eine interaktive Transaktion (Gateway ≥ 9.6,
`transactions.enabled` und die Aktion `transaction`) bleibt über mehrere Aufrufe offen, über REST, WebSocket und MCP:
`Transaction` bestätigt, wenn die Arbeit `nil` zurückgibt, und rollt zurück, wenn sie einen Fehler zurückgibt; `Begin`
gibt die `*Transaction`, um selbst `Commit` oder `Rollback` aufzurufen.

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

`Stream(ctx, query, data, *QueryOptions)` liest eine Abfrage im Streaming (REST und WebSocket): `Next`, `Batch`,
`Decode`, `Err` und `Close`, `QueryOptions.BatchSize` Zeilen pro Stapel; `Close` vor dem Ende stoppt das Lesen im
Gateway ([Streaming](../index.md#stream)).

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

## Admin-Client {#admin}

Das Paket `admin` (`github.com/lambda-orm/data-gateway/packages/client-go/admin`) ist der Client des Ports
`management`, die API, die `dgw` nutzt: Sitzungen, Workspaces, die `lambdaORM.yaml`, die Befehle von λORM als Jobs
(`Command`, von seiner Vorschau bis zu seinem Ergebnis), `Build`, `Structure`. Standardmäßig über REST, oder über das
MCP von management mit `admin.WithTransport(admin.MCP)` ([der Admin-Client](../index.md#admin)); `Tools` und `CallTool`
auf beiden. Die Tools, die schreiben, brauchen `mcp.adminWrites: true` im Gateway: ohne das der Code `forbidden`; eine
Methode ohne Tool ist `unsupported`.

```go
c, err := admin.New("http://localhost:9292", admin.WithTransport(admin.MCP))
if err != nil {
	return err
}
_, err = c.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "my-tool"})   // always REST
file, err := c.ReadSchema(ctx, "lab")                                                                  // admin_schema_get
job, err := c.Command(ctx, "lab", "push", admin.CommandRequest{Stage: "default"}, admin.RunRequest{})
```

## Fehler {#errors}

Jede fehlgeschlagene Operation gibt einen `*gateway.Error` zurück, mit einem `Code`, der auf jedem Transport gleich
ist ([die Codes](../index.md#errors)): `gateway.IsCode(err, gateway.CodeUnique)`, oder `errors.As(err, &e)` für `Name`,
`Status`, `DBCode`, `Category`, `Entity`, `Action` und `Suggestions`. Wenn `WithTimeout` oder der `ctx` abläuft, ist
der Code `timeout` und `errors.Is(err, context.DeadlineExceeded)`.

## Labs {#labs}

Die [Go-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic) | `dgw build`, einfügen und ins Modell abfragen |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries) | include, sort, page, map, Aggregate, Variablen |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository) | die Repositories, die `dgw build` schreibt |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/04-repository-query) | die Abfragen eines Repositorys über ihre Klauseln |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction) | mehrere Schreibvorgänge in einem Skript |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query) | das Metamodell `QCountry` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch) | die Datenbanken gegenüber dem Schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull) | das Schema aus den Datenbanken |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect) | das Schema aus einer Datendatei |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate) | das Schema, die Tabellen und die Daten aus einer Datendatei |
