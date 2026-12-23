# Erros {#errors}

Cada operação que falha devolve um `*gateway.Error`. Seu `Code` é o mesmo em todos os transportes e em todos os
clientes do Data Gateway: decida por ele, não pela mensagem.

```go
_, err := gw.Execute(ctx, "Categories.insert()", map[string]any{"name": "Beverages"}, nil)
if gateway.IsCode(err, gateway.CodeUnique) {
	// já existe
}
var e *gateway.Error
if errors.As(err, &e) {
	fmt.Println(e.Code, e.Name, e.Status, e.DBCode, e.Category, e.Entity, e.Action, e.Suggestions)
}
```

`IsCode(err, code)` também vê um `*Error` embrulhado por seus próprios erros (`fmt.Errorf("…: %w", err)`). `err.Error()`
é `<code> (<Name>): <message>`.

## Os códigos {#codes}

| `Code` | Constante | Quando |
| --- | --- | --- |
| `invalid` | `CodeInvalid` | 400, 415, 422 ou 428: a consulta, o modelo ou um valor está errado (`SchemaError`, `SintaxisError`, `ValidationError`…); um stream de uma escrita; uma transação já terminada |
| `unauthorized` | `CodeUnauthorized` | 401: sem credencial, ou uma errada ou expirada |
| `forbidden` | `CodeForbidden` | 403: falta a permissão à credencial (o papel, a ação, `mcp.adminWrites`) |
| `not_found` | `CodeNotFound` | 404: um nome que o schema não tem, uma transação que não existe, ou o `throw { status: 404 }` de um script |
| `unique` | `CodeUnique` | 409: o banco de dados recusou uma chave única repetida |
| `foreign_key` | `CodeForeignKey` | 409: o banco de dados recusou uma chave estrangeira |
| `conflict` | `CodeConflict` | qualquer outro 409; 412 (um arquivo de management mudou desde que foi lido) |
| `timeout` | `CodeTimeout` | 408 ou 504, ou se esgotou `WithTimeout` ou o `ctx` |
| `too_large` | `CodeTooLarge` | 413 |
| `rate_limited` | `CodeRateLimited` | 429: requisições demais, ou transações abertas demais |
| `unavailable` | `CodeUnavailable` | 503: o schema não está pronto (está carregando, ou falhou ao carregar) |
| `internal` | `CodeInternal` | qualquer outro status (um 500); um resultado que não se decodifica em `T` |
| `truncated` | `CodeTruncated` | MCP: a lista foi cortada em `mcp.maxRows` ([`WithTruncatedRows`](Connection.md#options)) |
| `unsupported` | `CodeUnsupported` | a operação não existe nesse transporte (`Stream` e `Files` no MCP, `Subscribe` e `On` fora do WebSocket, `General.Schemas` no MCP); no `admin`, um método sem ferramenta ou uma rota de management que responde 501; qualquer 501, do que o gateway ainda não tem |
| `transport` | `CodeTransport` | a conexão falhou: recusada, fechada, um handshake recusado, um stream cortado |

`gateway.CodeOf(status, dbCode)` dá o código de um status (e, para um 409, do código do banco de dados), como o cliente
o decide.

## Os campos {#fields}

| Campo | |
| --- | --- |
| `Code` | o código da tabela |
| `Name` | o nome que o gateway deu ao erro: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `Status` | o status HTTP com que o gateway o responde (também por WebSocket e MCP); 0 quando não há |
| `Message` | o que aconteceu, para uma pessoa |
| `DBCode` | o código do banco de dados, para um erro do banco (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `Category` | que tipo de falha do banco de dados é, a mesma para todos os dialetos (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout`; `""` quando não é uma |
| `Entity`, `Action` | a entidade e o que a sentença que falhou fazia (`insert`, `update`, `delete`, `select`) |
| `Suggestions` | para um nome da consulta que não existe, os mais próximos: `[{Name: "nme", DidYouMean: ["name"]}]` |
| `Details` | `json.RawMessage`: o que o gateway acrescenta a alguns erros (a versão e o texto de um arquivo que mudou, os problemas de um schema que não é válido); `nil` sem eles |
| `Transport`, `Operation` | onde aconteceu: `http`, `ws`, `mcp+http`…, e a operação (`execute`, `plan`…) |

`errors.Unwrap(e)` dá o erro por trás, quando há um: um `context.DeadlineExceeded`, um erro de rede.

```go
_, err := gw.Execute(ctx, "Products.filter(p => p.nme == 'Chai')", nil, nil)
var e *gateway.Error
if errors.As(err, &e) && e.Code == gateway.CodeInvalid {
	for _, s := range e.Suggestions {
		fmt.Printf("%s? você quis dizer %v\n", s.Name, s.DidYouMean)
	}
}
```

## Antes de conectar {#connect}

`Connect` verifica a string de conexão antes de abrir qualquer coisa: sem URL, um esquema desconhecido, um parâmetro que
não seja `timeout` ou `stage`, uma credencial na URL ou um usuário com `:` são erros simples de Go (`errors.New`), não
um `*Error`: são erros do programa, não respostas do gateway. Abrir o transporte (o socket, a sessão de MCP) pode falhar
depois com `transport` ou `unauthorized`.

## Limites de tempo {#timeouts}

Uma operação termina no primeiro entre `WithTimeout` (30 s por padrão, ou `?timeout=<ms>`) e o prazo do seu `ctx`. Nos
dois casos o código é `timeout` e vale `errors.Is(err, context.DeadlineExceeded)`. Uma requisição que o próprio gateway
cortou responde 408 ou 504: o mesmo código.

```go
ctx, cancel := context.WithTimeout(ctx, 2*time.Second)
defer cancel()
_, err := gw.Execute(ctx, "Orders.include(p => p.details)", nil, nil)
if errors.Is(err, context.DeadlineExceeded) {
	// também gateway.IsCode(err, gateway.CodeTimeout)
}
```

## Repetições {#retries}

O cliente não repete: uma operação é enviada uma vez, e uma escrita pode ter sido feita mesmo que sua resposta tenha se
perdido. O que vale a pena repetir, e só quando a operação pode ser repetida sem risco (uma leitura, ou uma escrita
idempotente):

| | |
| --- | --- |
| `unavailable` | o schema está carregando: espere e repita |
| `rate_limited` | espere mais a cada vez |
| `timeout`, `transport` | repita uma leitura; para uma escrita, verifique antes se foi feita |
| `Category` `deadlock`, `serialization`, `lock_timeout` | o banco de dados abandonou a transação: repita-a inteira (o script, ou o trabalho de `Transaction`) |

Nunca repita `invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`, `conflict`: a mesma
requisição recebe a mesma resposta.

```go
func withRetry[T any](ctx context.Context, do func() (T, error)) (T, error) {
	var zero T
	for attempt := 1; ; attempt++ {
		v, err := do()
		var e *gateway.Error
		retry := errors.As(err, &e) && (e.Code == gateway.CodeUnavailable || e.Code == gateway.CodeRateLimited ||
			e.Category == "deadlock" || e.Category == "serialization")
		if !retry || attempt == 4 {
			return v, err
		}
		select {
		case <-time.After(time.Duration(attempt*attempt) * 200 * time.Millisecond):
		case <-ctx.Done():
			return zero, ctx.Err()
		}
	}
}
```

## MCP {#mcp}

No MCP um erro chega como o resultado de uma ferramenta marcado `isError`, com seu nome, status, código e detalhes no
seu `structuredContent`: o cliente o lê no mesmo `*Error`. Um erro JSON-RPC do servidor (`gateway.RPCError`) é
`unauthorized` quando não está autenticado (-32001) e `invalid` nos outros casos (uma ferramenta desconhecida,
argumentos inválidos). `gateway.ToolResult(transport, result)` lê da mesma forma o resultado de um `tools/call` próprio.

Os códigos de todos os clientes, e os status de cada transporte: [Clientes](../index.md#errors).
