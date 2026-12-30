# Cliente de Go {#go}

[`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go)
(paquete `gateway`) es el cliente de Go del Data Gateway: la misma API que los otros clientes, sobre todos los
transportes. El esquema de la cadena de conexión elige REST, WebSocket o MCP, y la misma consulta da el mismo resultado,
y el mismo error el mismo código, use el que use. [`dgw`](../cli/index.md) está construido sobre él.

## Instalación {#install}

```sh
go get github.com/lambda-orm/data-gateway/packages/client-go
```

```go
import gateway "github.com/lambda-orm/data-gateway/packages/client-go"
```

- **Go 1.22 o posterior.** Su única dependencia es [`github.com/coder/websocket`](https://github.com/coder/websocket).
- **Versión 0.13.0** (`gateway.Version`). Go no tiene registro: el módulo es la carpeta `packages/client-go` del
  repositorio [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway), y una versión es su tag
  `packages/client-go/v<versión>` (`go get github.com/lambda-orm/data-gateway/packages/client-go@v0.13.0`). Hasta la 0.5
  el módulo era `github.com/lambda-orm/data-gateway-client-go`, que no tiene versiones nuevas.
- Tiene tres paquetes: `gateway` (los datos: consultas, repositorios, transacciones, streams), `gateway/query` (las
  expresiones de las [consultas tipadas](Repositories.md#typed)) y `gateway/admin` (la [administración](Admin.md) del
  gateway, la API de `dgw`).

## Compatibilidad con el gateway {#compatibility}

El Data Gateway está escrito en Rust (9.x, imagen `flaviorita/data-gateway`), con λORM, también en Rust, como motor.
Algunas operaciones necesitan una versión del gateway:

| Operación | Gateway |
| --- | --- |
| `Execute`, `ExecuteScript`, consultas con nombre, el esquema, `Plan`, `Metadata`… | cualquiera |
| `Stream` (lectura en streaming) | ≥ 8.2 |
| `dgw build -l go`: el modelo y los repositorios | ≥ 9.3 (cliente ≥ 0.8.0) |
| Transacciones interactivas, consultas tipadas (`metamodel.go`), `WithTraceparent`, `Whoami` por WebSocket y MCP, la administración por MCP | ≥ 9.6 (cliente ≥ 0.10.0) |

Desde la 9.8 el gateway sirve las suscripciones y las notificaciones (`Subscribe`, `On`, por WebSocket), los archivos
(`Files`, por REST y WebSocket) y los cinco transportes, también `mcp+sse://` y `mcp+ws://`. Lo que todavía no hace
responde 501, y el cliente lo da como error: las consultas encoladas (`ExecuteQueued`) y las aprobaciones (`Approval`).

## Un primer programa {#first-program}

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

**3. Conectar, consultar, tratar los errores.** `main.go`:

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
	// "" toma DATA_GATEWAY_URL; la clave, DATA_GATEWAY_API_KEY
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
		fmt.Println("ya existe")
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
`ya existe`. Con `DATA_GATEWAY_URL=ws://localhost:8083/` o `mcp+http://localhost:8081/` el mismo código va por
WebSocket o MCP.

## La API de un vistazo {#api}

| | |
| --- | --- |
| `gateway.Connect(ctx, url, options...)`, `Close`, `Transport` | [la conexión](Connection.md) |
| `Execute`, `ExecuteInto[T]`, `ExecuteScript`, `ExecuteScriptInto[T]`, `Queries`, `Query`, `QueryInto[T]` | [consultas y scripts](Queries.md) |
| `Plan`, `Metadata`, `Model`, `Parameters`, `Constraints` | [lo que hace una consulta, sin ejecutarla](Queries.md#metadata) |
| `Schema.*`, `Stage.*`, `General.*`, `Whoami` | [el esquema, los stages, el gateway](Queries.md#schema) |
| `Stream`, `Files.*`, `Subscribe`, `On` | [streams, archivos y notificaciones](Streams.md) |
| `NewRepository[T]`, `Repository[T]`, `Query[T]`, `Typed`, `TypedList`, paquete `query` | [repositorios y consultas tipadas](Repositories.md) |
| `Transaction`, `Begin`, `ExecuteInTx[T]` | [transacciones](Transactions.md) |
| paquete `admin` | [la administración](Admin.md) |
| `*gateway.Error`, `IsCode`, `Code*` | [errores](Errors.md) |

## Esta sección {#section}

- [Conexión](Connection.md): la cadena de conexión, los transportes, las credenciales, las opciones, el ciclo de vida.
- [Consultas](Queries.md): consultas con sus datos, resultados, opciones, metadatos, consultas con nombre, scripts, el
  esquema.
- [Streams y archivos](Streams.md): la lectura en streaming, los archivos de las propiedades, las notificaciones.
- [Repositorios y consultas tipadas](Repositories.md): `dgw build -l go`, el modelo, los repositorios, el metamodelo.
- [Transacciones](Transactions.md): transacciones interactivas y scripts.
- [Administración](Admin.md): el paquete `admin`, por REST o por el MCP de management.
- [Errores](Errors.md): los códigos, los campos de un error, qué reintentar.
- [Comparación](Comparison.md): los tiempos contra GORM, y cómo se escribe cada consulta.
- [Labs](Labs.md): los diez labs de Go, paso a paso.

## Pruebas {#tests}

```sh
go test ./...          # los transportes contra gateways falsos (httptest), sin Docker
go run ./conformance   # la suite de conformidad (packages/conformance) en cada transporte, contra un gateway real
```

Cada caso de la [suite de conformidad](../index.md#conformance) se ejecuta con este cliente en cada transporte.
