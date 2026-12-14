# Transaktionen {#transactions}

Zwei Wege, mehrere Dinge zu schreiben, alles oder nichts:

| | Ein Aufruf | Mehrere Aufrufe |
| --- | --- | --- |
| | **ein λORM-Skript**, das das Gateway in einer Transaktion ausführt | **eine interaktive Transaktion**, offen über mehrere Aufrufe |
| Das Gateway braucht | `scripts.enabled` | Gateway ≥ 9.6, `transactions.enabled` und die Aktion `transaction` für die Rolle |
| In Go | `ExecuteScript`, `ExecuteScriptInto[T]` | `Transaction`, `Begin`, `ExecuteInTx[T]` |
| Wann | die Logik passt in λORM: keine Hin- und Rückwege, nichts zwischen Aufrufen gehalten | das Programm entscheidet zwischen den Schreibvorgängen (liest, prüft, ruft etwas anderes auf) |

## Interaktive Transaktionen {#interactive}

```go
func (c *Client) Transaction(ctx context.Context, options *TransactionOptions, work func(tx *Transaction) error) error
func (c *Client) Begin(ctx context.Context, options *TransactionOptions) (*Transaction, error)
```

`Transaction` führt `work` in einer Transaktion aus: **Commit**, wenn `work` `nil` zurückgibt, und **Rollback**, wenn
es einen Fehler zurückgibt (dieser Fehler wird zurückgegeben) oder in Panik gerät (die Panik läuft weiter). Was darin
läuft, sieht, was sie geschrieben hat.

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
		return errors.New("the states are not there") // macht das Insert rückgängig
	}
	_, err = tx.Execute(ctx, "Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)",
		map[string]any{"iso3": "ARG", "name": "Argentina!"}, nil)
	return err
})
```

`Begin` gibt die `*Transaction`, die Sie selbst beenden. Sie hält eine Verbindung der Datenbank im Gateway: immer
beenden.

```go
tx, err := gw.Begin(ctx, &gateway.TransactionOptions{Stage: "default"})
if err != nil {
	return err
}
defer tx.Rollback(context.Background()) // nichts, wenn sie schon beendet ist
if _, err := tx.Execute(ctx, "Categories.insert()", map[string]any{"name": "Drinks"}, nil); err != nil {
	return err
}
return tx.Commit(ctx)
```

| | |
| --- | --- |
| `tx.Execute(ctx, query, data, *QueryOptions)` | eine Abfrage in der Transaktion |
| `gateway.ExecuteInTx[T](ctx, tx, query, data, *QueryOptions)` | dasselbe, in `T` dekodiert |
| `tx.ExecuteScript(ctx, script, data, *ScriptOptions)` | ein Skript in der Transaktion (`scripts.enabled`) |
| `tx.Commit(ctx)` | macht sie dauerhaft und beendet sie |
| `tx.Rollback(ctx)` | macht sie rückgängig und beendet sie; nichts, wenn sie schon beendet ist |
| `tx.Ended()` | ob sie committet oder zurückgerollt wurde |
| `tx.ID`, `tx.Stage`, `tx.View`, `tx.ExpiresAt` | was das Gateway beim Beginnen geantwortet hat |

`TransactionOptions{Stage, View}`: leer, die der Verbindung. Ein `work`, das selbst committet oder zurückrollt, ist in
Ordnung: `Transaction` beendet sie nicht zweimal.

Die Repositories und die typisierten Abfragen laufen auf der Verbindung, nicht in einer Transaktion; darin verwenden
Sie `tx.Execute` mit dem Text der Abfrage (`q.Text()` und `q.Values()` einer typisierten Abfrage liefern ihn).

### Über jeden Transport {#transports}

Über REST ist `Begin` `POST /transactions`, und jeder Aufruf trägt den Header `X-Data-Gateway-Transaction`
(`gateway.TransactionHeader`); über WebSocket gehört die Transaktion zur Verbindung; über MCP die Tools
`transaction_begin`, `transaction_commit` und `transaction_rollback`. Der Code ist auf allen dreien derselbe.

### Die Konfiguration und ihre Fehler {#configuration}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # ohne Anfrage wird sie zurückgerollt
  maxLifetime: 5m         # ihre ganze Lebensdauer: dann wird sie zurückgerollt
  maxPerCredential: 5     # gleichzeitig offen pro Anmeldedaten
  maxTotal: 100           # gleichzeitig offen im Schema
```

| Was passiert | Code |
| --- | --- |
| Transaktionen nicht aktiviert, oder die Rolle ohne die Aktion `transaction` | `Begin` schlägt fehl (`forbidden` ohne die Aktion) |
| eine Abfrage mit anderer Stage oder View als die der Transaktion | `invalid` (400) |
| eine weitere Anweisung, während eine läuft | `conflict` (409) |
| die Transaktion anderer Anmeldedaten, oder eine, die das Gateway schon zurückgerollt hat (`idleTimeout`, `maxLifetime`) | `not_found` (404) |
| mehr als `maxPerCredential` oder `maxTotal` offen | `rate_limited` (429) |
| `tx.Execute` nach `Commit` oder `Rollback` | `invalid`, ohne das Gateway aufzurufen |

Bei mehreren Datenbanken wird Quelle für Quelle committet: Es gibt keinen Zwei-Phasen-Commit. Mehr:
[Transaktion](../../usage/Transaction.md).

## Skripte {#scripts}

Ein Skript läuft im Gateway in einer Transaktion: Schlägt eine Anweisung fehl oder wirft das Skript, wird nichts
geschrieben.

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

Die Optionen, die Grenzen und die Sprache: [Abfragen](Queries.md#scripts) und [Script](../../usage/Script.md).
