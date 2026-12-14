# Transações {#transactions}

Duas formas de escrever várias coisas, tudo ou nada:

| | Uma chamada | Várias chamadas |
| --- | --- | --- |
| | **um script** de λORM, que o gateway executa em uma transação | **uma transação interativa**, aberta entre chamadas |
| O gateway precisa de | `scripts.enabled` | gateway ≥ 9.6, `transactions.enabled` e a ação `transaction` para o papel |
| Em Go | `ExecuteScript`, `ExecuteScriptInto[T]` | `Transaction`, `Begin`, `ExecuteInTx[T]` |
| Quando | a lógica cabe no λORM: sem idas e voltas, nada retido entre chamadas | o programa decide entre as escritas (lê, verifica, chama outra coisa) |

## Transações interativas {#interactive}

```go
func (c *Client) Transaction(ctx context.Context, options *TransactionOptions, work func(tx *Transaction) error) error
func (c *Client) Begin(ctx context.Context, options *TransactionOptions) (*Transaction, error)
```

`Transaction` executa `work` em uma transação: faz **commit** quando `work` devolve `nil`, e **rollback** quando
devolve um erro (esse erro é devolvido) ou entra em pânico (o pânico continua). O que roda nela vê o que ela escreveu.

```go
err := gw.Transaction(ctx, nil, func(tx *gateway.Transaction) error {
	if _, err := tx.Execute(ctx, "Countries.insert().include(p => p.states)", country, nil); err != nil {
		return err
	}
	inserted, err := gateway.ExecuteInTx[[]domain.Country](ctx, tx,
		"Countries.filter(p => p.iso3 == iso3).include(p => p.states)", map[string]any{"iso3": "ARG"}, nil)
	if err != nil {
		return err
	}
	if len(inserted[0].States) != 2 {
		return errors.New("the states are not there") // desfaz o insert
	}
	_, err = tx.Execute(ctx, "Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)",
		map[string]any{"iso3": "ARG", "name": "Argentina!"}, nil)
	return err
})
```

`Begin` dá a `*Transaction` para você terminá-la. Ela retém uma conexão do banco de dados no gateway: termine-a sempre.

```go
tx, err := gw.Begin(ctx, &gateway.TransactionOptions{Stage: "default"})
if err != nil {
	return err
}
defer tx.Rollback(context.Background()) // nada se já terminou
if _, err := tx.Execute(ctx, "Categories.insert()", map[string]any{"name": "Drinks"}, nil); err != nil {
	return err
}
return tx.Commit(ctx)
```

| | |
| --- | --- |
| `tx.Execute(ctx, query, data, *QueryOptions)` | uma consulta na transação |
| `gateway.ExecuteInTx[T](ctx, tx, query, data, *QueryOptions)` | o mesmo, decodificado em `T` |
| `tx.ExecuteScript(ctx, script, data, *ScriptOptions)` | um script na transação (`scripts.enabled`) |
| `tx.Commit(ctx)` | a torna durável, e a termina |
| `tx.Rollback(ctx)` | a desfaz, e a termina; nada se já terminou |
| `tx.Ended()` | se foi feito commit ou rollback |
| `tx.ID`, `tx.Stage`, `tx.View`, `tx.ExpiresAt` | o que o gateway respondeu ao iniciá-la |

`TransactionOptions{Stage, View}`: vazios, os da conexão. Um `work` que faz commit ou rollback sozinho está certo:
`Transaction` não a termina duas vezes.

Os repositórios e as consultas tipadas rodam na conexão, não em uma transação; dentro de uma, use `tx.Execute` com o
texto da consulta (`q.Text()` e `q.Values()` de uma consulta tipada o dão).

### Por transporte {#transports}

Por REST, `Begin` é `POST /transactions` e cada chamada leva o cabeçalho `X-Data-Gateway-Transaction`
(`gateway.TransactionHeader`); por WebSocket a transação pertence à conexão; por MCP, as ferramentas
`transaction_begin`, `transaction_commit` e `transaction_rollback`. O código é o mesmo nos três.

### A configuração e seus erros {#configuration}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # sem uma requisição, é desfeita
  maxLifetime: 5m         # toda a sua vida: depois é desfeita
  maxPerCredential: 5     # abertas ao mesmo tempo por uma credencial
  maxTotal: 100           # abertas ao mesmo tempo no schema
```

| O que acontece | Código |
| --- | --- |
| transações não habilitadas, ou o papel sem a ação `transaction` | `Begin` falha (`forbidden` sem a ação) |
| uma consulta com outro stage ou view que os da transação | `invalid` (400) |
| outra sentença enquanto uma roda | `conflict` (409) |
| a transação de outra credencial, ou uma que o gateway já desfez (`idleTimeout`, `maxLifetime`) | `not_found` (404) |
| mais de `maxPerCredential` ou `maxTotal` abertas | `rate_limited` (429) |
| `tx.Execute` depois de `Commit` ou `Rollback` | `invalid`, sem chamar o gateway |

Com vários bancos de dados o commit é feito fonte por fonte: não há commit em duas fases. Mais:
[Transação](../../usage/Transaction.md).

## Scripts {#scripts}

Um script roda no gateway em uma transação: se alguma sentença falha, ou o script lança um erro, nada é escrito.

```go
const insertAndFail = `
	orm.execute("Countries.insert()", country);
	throw { status: 422, message: "something went wrong after the insert" }
`
_, err := gw.ExecuteScript(ctx, insertAndFail, map[string]any{"country": domain.Country{Name: "Brazil", Iso3: "BRA"}}, nil)
var failed *gateway.Error
if errors.As(err, &failed) {
	fmt.Println(failed.Status, failed.Message) // 422 something went wrong after the insert
}
```

As opções, os limites e a linguagem: [Consultas](Queries.md#scripts) e [Script](../../usage/Script.md).
