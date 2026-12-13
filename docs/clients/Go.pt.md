# Cliente Go {#go}

[`github.com/lambda-orm/data-gateway-client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway-client-go)
(pacote `gateway`) é o mesmo cliente em Go: as mesmas strings de conexão, os mesmos cinco transportes, as mesmas
operações e os mesmos códigos de erro, e passa a mesma suíte de conformidade. Precisa do Go 1.22 ou posterior; sua
única dependência é [`github.com/coder/websocket`](https://github.com/coder/websocket).

## Antes de começar {#before-you-start}

Estes passos usam o gateway de [Primeiros passos](../data-gateway/GettingStarted.md)
(Northwind, seus passos 1 a 3: `docker compose up -d` e os dados importados):

| Transporte | String de conexão | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | a escolha padrão |
| WebSocket | `ws://localhost:8083/` | uma conexão para todas as operações; assinaturas e notificações |
| MCP | `mcp+http://localhost:8081/` | quando só a porta do MCP está aberta |

O caminho depois da porta é a **rota do esquema**: `/` ali, porque esse exemplo serve um só esquema na raiz; num gateway
com vários, `http://gateway:8080/iot/v1`. As credenciais são suas chaves `reader-demo-key` (lê) e `backend-demo-key`
(também grava).

## 1. Criar o módulo {#go-in-a-project}

```sh
mkdir shop && cd shop
go mod init example.com/shop
```

## 2. Adicionar o cliente

```sh
go get github.com/lambda-orm/data-gateway-client-go
```

## 3. Dizer onde está o gateway

As mesmas variáveis que em Node:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

## 4. Conectar, consultar, tratar os erros

`main.go`:

```go
package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"time"

	gateway "github.com/lambda-orm/data-gateway-client-go"
)

type Product struct {
	Name  string  `json:"name"`
	Price float64 `json:"price"`
}

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	// "" usa DATA_GATEWAY_URL; a chave, DATA_GATEWAY_API_KEY (ou gateway.WithAPIKey)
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
		fmt.Printf("%s %.2f\n", p.Name, p.Price)
	}

	_, err = gw.Execute(ctx, "Categories.insert()", map[string]any{"name": "Beverages"}, nil)
	var e *gateway.Error
	switch {
	case err == nil:
		fmt.Println("added")
	case gateway.IsCode(err, gateway.CodeUnique):
		fmt.Println("it already exists")
	case errors.As(err, &e):
		fmt.Printf("%s: %s\n", e.Code, e.Message)
	default:
		log.Fatal(err)
	}
}
```

## 5. Executar

```sh
go run .
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

e com a chave que grava, o banco recusa a categoria repetida, com o mesmo código em todos os bancos:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key go run .
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

`ExecuteInto[T]` decodifica o resultado num tipo (um struct pelas suas tags `json`, um slice deles); `Execute` o dá como
`any`. Toda operação recebe um `context.Context`, que pode encerrá-la antes do timeout da conexão.

## 6. Outro transporte

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ go run .          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ go run .    # MCP
```

## 7. Num servidor

Um `*gateway.Client` atende toda a aplicação (pode ser usado de forma concorrente), e cada requisição passa seu próprio
contexto:

```go
func products(gw *gateway.Client) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rows, err := gateway.ExecuteInto[[]Product](r.Context(), gw, "Products.map(p => ({ name: p.name, price: p.price })).page(1, 20)", nil, nil)
		switch {
		case gateway.IsCode(err, gateway.CodeForbidden):
			http.Error(w, "forbidden", http.StatusForbidden)
		case err != nil:
			http.Error(w, err.Error(), http.StatusBadGateway)
		default:
			_ = json.NewEncoder(w).Encode(rows)
		}
	}
}
```

## O que mais faz {#go-more}

As opções de uma consulta, `*QueryOptions`, têm desde a 0.2.0 `IncludeNull` e `IncludeEmpty`: desde o gateway 6.0.0
uma leitura omite as propriedades cujo valor é `null`, `""` ou `[]`, e elas as mantêm
(`gw.Execute(ctx, query, data, &gateway.QueryOptions{IncludeNull: true})`; [as opções](index.md#options)).

As opções de `Connect`: `WithAPIKey`, `WithAPIKeyHeader`, `WithToken`, `WithTokenFunc` (o token de um provedor de
identidade, pedido em cada requisição), `WithHeader`, `WithTimeout` (30 s por padrão), `WithStage` e
`WithTruncatedRows` (MCP: as linhas cortadas em `mcp.maxRows` em vez do erro `truncated`). O resto da API é o do Node
com os nomes do Go: `ExecuteScript`, `ExecuteQueued`, `Plan`, `Metadata`, `Queries`, `Query`, `Approval`, `Whoami`,
`gw.Schema.Search`, `gw.Stage.Export`, `gw.General.Health`, … Com uma conexão `ws://`, `Subscribe` fica sabendo das
[mudanças dos dados](../data-gateway/Changes.md) e `On` recebe as [notificações](../data-gateway/WebSocket.md#notifications):

```go
sub, err := gw.Subscribe(ctx, gateway.SubscribeTarget{Entity: "Orders"}, func(e gateway.Event) {
	log.Println(e.Type, e.Params["action"]) // na goroutine que lê o socket: não bloqueá-la
})
if err != nil {
	log.Fatal(err)
}
defer sub.Unsubscribe(ctx)
```

### O gateway, seus tipos e seus arquivos {#gateway-files}

Desde a 0.4.0, o que o gateway 8 serve além das consultas: `gw.General.Ping`, `gw.General.Schemas` (numa conexão à raiz do gateway, `http://localhost:8080`), `gw.Schema.Typings` e `gw.Files` (`List`, `Upload(ctx, entity, property, gateway.FileUploadRequest{Name, Type, Size})`, `URL(ctx, entity, property, key)`). Os tipos, os esquemas e os arquivos estão em REST e
WebSocket; em MCP falham com o código `unsupported` ([as operações](index.md#gateway-files)).

```go
pong, err := gw.General.Ping(ctx)          // pong.Message == "pong"
typings, err := gw.Schema.Typings(ctx)     // as declarações TypeScript do domínio
files, err := gw.Files.List(ctx)           // as propriedades que guardam arquivos
```

### Ler em streaming {#stream}

Desde a 0.5.0, `gw.Stream(ctx, query, data, options)` lê uma consulta em streaming: as linhas um lote de cada vez, à
medida que o gateway as lê, nunca o resultado inteiro em memória, `QueryOptions.BatchSize` linhas cada um (de 1 a
10 000; com 0, o padrão do gateway). Usa-se como `sql.Rows`: `Next` avança ao lote seguinte, `Decode` o decodifica
num slice (`Batch` dá as linhas como JSON), `Err` diz o erro que o terminou. `Close` antes do fim interrompe a
leitura no gateway.

```go
stream, err := gw.Stream(ctx, "Products.map(p => ({ name: p.name, price: p.price }))", nil, &gateway.QueryOptions{BatchSize: 500})
if err != nil {
	log.Fatal(err)
}
defer stream.Close()
for stream.Next() {
	var products []Product
	if err := stream.Decode(&products); err != nil {
		log.Fatal(err)
	}
	for _, p := range products {
		fmt.Printf("%s %.2f\n", p.Name, p.Price)
	}
}
if err := stream.Err(); err != nil {
	log.Fatal(err)
}
```

Precisa de um gateway 8.2 ou posterior, em REST (`POST /execute` com `Accept: application/x-ndjson`) e WebSocket
(`query.stream`); em MCP falha com o código `unsupported`. Só leituras: uma escrita, ou uma consulta entre várias
fontes, falha com o código `invalid` (`StreamNotSupportedError`). Um erro depois das primeiras linhas chega no laço,
com o mesmo código que o de uma consulta; um stream cortado antes do fim é o código `transport`
([todos os clientes](index.md#stream)).
