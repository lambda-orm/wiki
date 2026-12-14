# Transacciones {#transactions}

Dos formas de escribir varias cosas, todo o nada:

| | Una llamada | Varias llamadas |
| --- | --- | --- |
| | **un script** de λORM, que el gateway ejecuta en una transacción | **una transacción interactiva**, abierta entre llamadas |
| El gateway necesita | `scripts.enabled` | gateway ≥ 9.6, `transactions.enabled` y la acción `transaction` para el rol |
| En Go | `ExecuteScript`, `ExecuteScriptInto[T]` | `Transaction`, `Begin`, `ExecuteInTx[T]` |
| Cuándo | la lógica cabe en λORM: sin idas y vueltas, nada retenido entre llamadas | el programa decide entre las escrituras (lee, comprueba, llama a otra cosa) |

## Transacciones interactivas {#interactive}

```go
func (c *Client) Transaction(ctx context.Context, options *TransactionOptions, work func(tx *Transaction) error) error
func (c *Client) Begin(ctx context.Context, options *TransactionOptions) (*Transaction, error)
```

`Transaction` ejecuta `work` en una transacción: hace **commit** cuando `work` devuelve `nil`, y **rollback** cuando
devuelve un error (se devuelve ese error) o entra en pánico (el pánico sigue). Lo que se ejecuta en ella ve lo que
escribió.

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
		return errors.New("the states are not there") // revierte el insert
	}
	_, err = tx.Execute(ctx, "Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)",
		map[string]any{"iso3": "ARG", "name": "Argentina!"}, nil)
	return err
})
```

`Begin` da la `*Transaction` para terminarla usted. Retiene una conexión de la base de datos en el gateway: termínela
siempre.

```go
tx, err := gw.Begin(ctx, &gateway.TransactionOptions{Stage: "default"})
if err != nil {
	return err
}
defer tx.Rollback(context.Background()) // nada si ya terminó
if _, err := tx.Execute(ctx, "Categories.insert()", map[string]any{"name": "Drinks"}, nil); err != nil {
	return err
}
return tx.Commit(ctx)
```

| | |
| --- | --- |
| `tx.Execute(ctx, query, data, *QueryOptions)` | una consulta en la transacción |
| `gateway.ExecuteInTx[T](ctx, tx, query, data, *QueryOptions)` | lo mismo, decodificado en `T` |
| `tx.ExecuteScript(ctx, script, data, *ScriptOptions)` | un script en la transacción (`scripts.enabled`) |
| `tx.Commit(ctx)` | la hace durable, y la termina |
| `tx.Rollback(ctx)` | la deshace, y la termina; nada si ya terminó |
| `tx.Ended()` | si se hizo commit o rollback |
| `tx.ID`, `tx.Stage`, `tx.View`, `tx.ExpiresAt` | lo que respondió el gateway al empezarla |

`TransactionOptions{Stage, View}`: vacíos, los de la conexión. Un `work` que hace commit o rollback por sí mismo está
bien: `Transaction` no la termina dos veces.

Los repositorios y las consultas tipadas se ejecutan en la conexión, no en una transacción; dentro de una, use
`tx.Execute` con el texto de la consulta (`q.Text()` y `q.Values()` de una consulta tipada lo dan).

### Por cada transporte {#transports}

Por REST, `Begin` es `POST /transactions` y cada llamada lleva la cabecera `X-Data-Gateway-Transaction`
(`gateway.TransactionHeader`); por WebSocket la transacción pertenece a la conexión; por MCP, las herramientas
`transaction_begin`, `transaction_commit` y `transaction_rollback`. El código es el mismo en los tres.

### La configuración y sus errores {#configuration}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # sin una petición, se revierte
  maxLifetime: 5m         # toda su vida: luego se revierte
  maxPerCredential: 5     # abiertas a la vez por una credencial
  maxTotal: 100           # abiertas a la vez en el esquema
```

| Qué pasa | Código |
| --- | --- |
| transacciones no habilitadas, o el rol sin la acción `transaction` | `Begin` falla (`forbidden` sin la acción) |
| una consulta con otro stage o vista que los de la transacción | `invalid` (400) |
| otra sentencia mientras se ejecuta una | `conflict` (409) |
| la transacción de otra credencial, o una que el gateway ya revirtió (`idleTimeout`, `maxLifetime`) | `not_found` (404) |
| más de `maxPerCredential` o `maxTotal` abiertas | `rate_limited` (429) |
| `tx.Execute` después de `Commit` o `Rollback` | `invalid`, sin llamar al gateway |

Con varias bases de datos el commit se hace fuente por fuente: no hay commit en dos fases. Más:
[Transacción](../../usage/Transaction.md).

## Scripts {#scripts}

Un script se ejecuta en el gateway en una transacción: si alguna sentencia falla, o el script lanza un error, no se
escribe nada.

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

Las opciones, los límites y el lenguaje: [Consultas](Queries.md#scripts) y [Script](../../usage/Script.md).
