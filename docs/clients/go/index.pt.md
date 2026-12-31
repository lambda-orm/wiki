# Cliente Go {#go}

[`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go)
(pacote `gateway`) é o cliente Go do Data Gateway: a mesma API dos outros clientes, sobre todos os transportes. O
esquema da string de conexão escolhe REST, WebSocket ou MCP, e a mesma consulta dá o mesmo resultado, e o mesmo erro o
mesmo código, qualquer que seja o usado. O [`dgw`](../cli/index.md) é construído sobre ele.

## Instalação {#install}

```sh
go get github.com/lambda-orm/data-gateway/packages/client-go
```

```go
import gateway "github.com/lambda-orm/data-gateway/packages/client-go"
```

- **Go 1.22 ou posterior.** Sua única dependência é [`github.com/coder/websocket`](https://github.com/coder/websocket).
- **Versão 0.16.0** (`gateway.Version`). Go não tem registro: o módulo é a pasta `packages/client-go` do repositório
  [lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway), e uma versão é sua tag
  `packages/client-go/v<versão>` (`go get github.com/lambda-orm/data-gateway/packages/client-go@v0.16.0`). Até a 0.5 o
  módulo era `github.com/lambda-orm/data-gateway-client-go`, que não tem versões novas.
- Tem três pacotes: `gateway` (os dados: consultas, repositórios, transações, streams), `gateway/query` (as expressões
  das [consultas tipadas](Repositories.md#typed)) e `gateway/admin` (a [administração](Admin.md) do gateway, a API do
  `dgw`).

## Compatibilidade com o gateway {#compatibility}

O Data Gateway é escrito em Rust (9.x, imagem `flaviorita/data-gateway`), com o λORM, também em Rust, como motor.
Algumas operações precisam de uma versão do gateway:

| Operação | Gateway |
| --- | --- |
| `Execute`, `ExecuteScript`, consultas nomeadas, o schema, `Plan`, `Metadata`… | qualquer |
| `Stream` (leitura em streaming) | ≥ 8.2 |
| `dgw build -l go`: o modelo e os repositórios | ≥ 9.3 (cliente ≥ 0.8.0) |
| Transações interativas, consultas tipadas (`metamodel.go`), `WithTraceparent`, `Whoami` por WebSocket e MCP, a administração por MCP | ≥ 9.6 (cliente ≥ 0.10.0) |

Desde a 9.8 o gateway serve as assinaturas e as notificações (`Subscribe`, `On`, por WebSocket), os arquivos (`Files`,
por REST e WebSocket) e os cinco transportes, também `mcp+sse://` e `mcp+ws://`. O que ainda não faz responde 501, e o
cliente o devolve como erro: as consultas enfileiradas (`ExecuteQueued`) e as aprovações (`Approval`).

## Um primeiro programa {#first-program}

Estes passos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind:
`docker compose up -d` e os dados importados). Suas chaves são `reader-demo-key` (lê) e `backend-demo-key` (também
escreve).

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
	// "" pega DATA_GATEWAY_URL; a chave, DATA_GATEWAY_API_KEY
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
		fmt.Println("já existe")
	case err != nil:
		fmt.Println(err)
	}
}
```

**4. Executá-lo.**

```sh
go run .
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Com `DATA_GATEWAY_API_KEY=backend-demo-key` a escrita chega ao banco de dados, que recusa a categoria repetida:
`já existe`. Com `DATA_GATEWAY_URL=ws://localhost:8083/` ou `mcp+http://localhost:8081/` o mesmo código vai por
WebSocket ou MCP.

## A API num relance {#api}

| | |
| --- | --- |
| `gateway.Connect(ctx, url, options...)`, `Close`, `Transport` | [a conexão](Connection.md) |
| `Execute`, `ExecuteInto[T]`, `ExecuteScript`, `ExecuteScriptInto[T]`, `Queries`, `Query`, `QueryInto[T]` | [consultas e scripts](Queries.md) |
| `Plan`, `Metadata`, `Model`, `Parameters`, `Constraints` | [o que uma consulta faz, sem executá-la](Queries.md#metadata) |
| `Schema.*`, `Stage.*`, `General.*`, `Whoami` | [o schema, os stages, o gateway](Queries.md#schema) |
| `Stream`, `Files.*`, `Subscribe`, `On` | [streams, arquivos e notificações](Streams.md) |
| `NewRepository[T]`, `Repository[T]`, `Query[T]`, `Typed`, `TypedList`, pacote `query` | [repositórios e consultas tipadas](Repositories.md) |
| `Transaction`, `Begin`, `ExecuteInTx[T]` | [transações](Transactions.md) |
| pacote `admin` | [a administração](Admin.md) |
| `*gateway.Error`, `IsCode`, `Code*` | [erros](Errors.md) |

## Esta seção {#section}

- [Conexão](Connection.md): a string de conexão, os transportes, as credenciais, as opções, o ciclo de vida.
- [Consultas](Queries.md): consultas com seus dados, resultados, opções, metadados, consultas nomeadas, scripts, o
  schema.
- [Streams e arquivos](Streams.md): a leitura em streaming, os arquivos das propriedades, as notificações.
- [Repositórios e consultas tipadas](Repositories.md): `dgw build -l go`, o modelo, os repositórios, o metamodelo.
- [Transações](Transactions.md): transações interativas e scripts.
- [Administração](Admin.md): o pacote `admin`, por REST ou pelo MCP de management.
- [Erros](Errors.md): os códigos, os campos de um erro, o que repetir.
- [Comparação](Comparison.md): os tempos contra GORM, e como cada consulta é escrita.
- [Labs](Labs.md): os dez labs de Go, passo a passo.

## Testes {#tests}

```sh
go test ./...          # os transportes contra gateways falsos (httptest), sem Docker
go run ./conformance   # a suíte de conformidade (packages/conformance) em cada transporte, contra um gateway real
```

Cada caso da [suíte de conformidade](../index.md#conformance) roda com este cliente em cada transporte.
