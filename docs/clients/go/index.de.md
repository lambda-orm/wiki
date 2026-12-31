# Go-Client {#go}

[`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go)
(Paket `gateway`) ist der Go-Client des Data Gateway: dieselbe API wie die anderen Clients, über jeden Transport. Das
Schema des Verbindungsstrings wählt REST, WebSocket oder MCP, und dieselbe Abfrage liefert dasselbe Ergebnis und derselbe
Fehler denselben Code, egal welcher Transport. [`dgw`](../cli/index.md) baut darauf auf.

## Installation {#install}

```sh
go get github.com/lambda-orm/data-gateway/packages/client-go
```

```go
import gateway "github.com/lambda-orm/data-gateway/packages/client-go"
```

- **Go 1.22 oder neuer.** Die einzige Abhängigkeit ist [`github.com/coder/websocket`](https://github.com/coder/websocket).
- **Version 0.16.0** (`gateway.Version`). Go hat keine Registry: Das Modul ist der Ordner `packages/client-go` des
  Repositorys [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway), und eine Version ist sein Tag
  `packages/client-go/v<version>` (`go get github.com/lambda-orm/data-gateway/packages/client-go@v0.16.0`). Bis 0.5
  hieß das Modul `github.com/lambda-orm/data-gateway-client-go`, das keine neuen Versionen mehr bekommt.
- Es hat drei Pakete: `gateway` (die Daten: Abfragen, Repositories, Transaktionen, Streams), `gateway/query` (die
  Ausdrücke der [typisierten Abfragen](Repositories.md#typed)) und `gateway/admin` (die [Administration](Admin.md) des
  Gateways, die API von `dgw`).

## Kompatibilität mit dem Gateway {#compatibility}

Das Data Gateway ist in Rust geschrieben (9.x, Image `flaviorita/data-gateway`), mit λORM, ebenfalls in Rust, als
Engine. Manche Operationen brauchen eine bestimmte Version des Gateways:

| Operation | Gateway |
| --- | --- |
| `Execute`, `ExecuteScript`, benannte Abfragen, das Schema, `Plan`, `Metadata`… | jede |
| `Stream` (Lesen im Streaming) | ≥ 8.2 |
| `dgw build -l go`: das Modell und die Repositories | ≥ 9.3 (Client ≥ 0.8.0) |
| Interaktive Transaktionen, typisierte Abfragen (`metamodel.go`), `WithTraceparent`, `Whoami` über WebSocket und MCP, die Administration über MCP | ≥ 9.6 (Client ≥ 0.10.0) |

Seit 9.8 bedient das Gateway die Abonnements und die Benachrichtigungen (`Subscribe`, `On`, über WebSocket), die Dateien
(`Files`, über REST und WebSocket) und die fünf Transporte, auch `mcp+sse://` und `mcp+ws://`. Was es noch nicht kann,
beantwortet es mit 501, und der Client gibt es als Fehler zurück: die eingereihten Abfragen (`ExecuteQueued`) und die
Freigaben (`Approval`).

## Ein erstes Programm {#first-program}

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

**3. Verbinden, abfragen, Fehler behandeln.** `main.go`:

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
	// "" nimmt DATA_GATEWAY_URL; den Schlüssel, DATA_GATEWAY_API_KEY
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
		fmt.Println("gibt es schon")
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

Mit `DATA_GATEWAY_API_KEY=backend-demo-key` erreicht das Schreiben die Datenbank, die die doppelte Kategorie ablehnt:
`gibt es schon`. Mit `DATA_GATEWAY_URL=ws://localhost:8083/` oder `mcp+http://localhost:8081/` geht derselbe Code über
WebSocket oder MCP.

## Die API im Überblick {#api}

| | |
| --- | --- |
| `gateway.Connect(ctx, url, options...)`, `Close`, `Transport` | [die Verbindung](Connection.md) |
| `Execute`, `ExecuteInto[T]`, `ExecuteScript`, `ExecuteScriptInto[T]`, `Queries`, `Query`, `QueryInto[T]` | [Abfragen und Skripte](Queries.md) |
| `Plan`, `Metadata`, `Model`, `Parameters`, `Constraints` | [was eine Abfrage tut, ohne sie auszuführen](Queries.md#metadata) |
| `Schema.*`, `Stage.*`, `General.*`, `Whoami` | [das Schema, die Stages, das Gateway](Queries.md#schema) |
| `Stream`, `Files.*`, `Subscribe`, `On` | [Streams, Dateien und Benachrichtigungen](Streams.md) |
| `NewRepository[T]`, `Repository[T]`, `Query[T]`, `Typed`, `TypedList`, Paket `query` | [Repositories und typisierte Abfragen](Repositories.md) |
| `Transaction`, `Begin`, `ExecuteInTx[T]` | [Transaktionen](Transactions.md) |
| Paket `admin` | [die Administration](Admin.md) |
| `*gateway.Error`, `IsCode`, `Code*` | [Fehler](Errors.md) |

## Dieser Abschnitt {#section}

- [Verbindung](Connection.md): der Verbindungsstring, die Transporte, die Anmeldedaten, die Optionen, der Lebenszyklus.
- [Abfragen](Queries.md): Abfragen mit ihren Daten, Ergebnisse, Optionen, Metadaten, benannte Abfragen, Skripte, das
  Schema.
- [Streams und Dateien](Streams.md): Lesen im Streaming, die Dateien der Eigenschaften, die Benachrichtigungen.
- [Repositories und typisierte Abfragen](Repositories.md): `dgw build -l go`, das Modell, die Repositories, das
  Metamodell.
- [Transaktionen](Transactions.md): interaktive Transaktionen und Skripte.
- [Administration](Admin.md): das Paket `admin`, über REST oder das MCP von management.
- [Fehler](Errors.md): die Codes, die Felder eines Fehlers, was man wiederholen sollte.
- [Vergleich](Comparison.md): die Zeiten gegen GORM, und wie jede Abfrage geschrieben wird.
- [Labs](Labs.md): die zehn Go-Labs, Schritt für Schritt.

## Tests {#tests}

```sh
go test ./...          # die Transporte gegen nachgebildete Gateways (httptest), ohne Docker
go run ./conformance   # die Konformitätssuite (packages/conformance) auf jedem Transport, gegen ein echtes Gateway
```

Jeder Fall der [Konformitätssuite](../index.md#conformance) läuft mit diesem Client auf jedem Transport.
