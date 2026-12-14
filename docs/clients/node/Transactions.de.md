# Transaktionen {#transactions}

Zwei Wege, mehreres zu schreiben, alles oder nichts ([Transaktion](../../usage/Transaction.md)):

- eine **interaktive Transaktion** (Gateway 9.6 oder neuer): Die Anwendung beginnt sie, führt Abfragen darin Aufruf für
  Aufruf aus, mit eigenem Code dazwischen, und bestätigt oder verwirft sie;
- ein **Skript**: der ganze Anwendungsfall in einem Aufruf, den das Gateway in einer Transaktion ausführt
  ([Skripte](#scripts)).

## Im Gateway aktivieren {#enabling}

Die interaktiven Transaktionen sind standardmäßig aus: Sie halten eine Verbindung der Datenbank und ihre Sperren
zwischen Anfragen. Die Konfiguration des Gateways aktiviert sie, und die Rolle der Anmeldedaten braucht die Aktion
`transaction` (die Rolle `<schema>.<stage>.owner` hat sie):

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # ohne Anfrage wird sie zurückgerollt
  maxLifetime: 5m         # ihre ganze Lebensdauer: danach wird sie zurückgerollt
  maxPerCredential: 5     # gleichzeitig offen pro Anmeldedaten
  maxTotal: 100           # gleichzeitig offen im Schema
```

## transaction(work) {#transaction}

`transaction<T>(work)` und `transaction<T>(options, work)` führen `work(tx)` in einer Transaktion aus: bestätigt, wenn
`work` endet, zurückgerollt, wenn es wirft, und der Fehler wird erneut geworfen. `tx.execute()` und
`tx.executeScript()` sehen, was die Transaktion geschrieben hat. Es antwortet, was `work` antwortet.

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const country = { name: 'Argentina', iso3: 'ARG', states: [{ id: 1, name: 'Bs As' }, { id: 2, name: 'Cordoba' }] }

const states = await gateway.transaction({ stage: 'default' }, async tx => {
	await tx.execute('Countries.insert().include(p => p.states)', country)
	const [inserted] = await tx.execute('Countries.filter(p => p.iso3 == iso3).include(p => p.states)', { iso3: 'ARG' })
	if (inserted.states.length !== 2) throw new Error('the states are not there')   // rollt das Insert zurück
	await tx.execute('Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)', { iso3: 'ARG', name: 'Argentina!' })
	return inserted.states.length
})
```

Die Optionen sind `{ stage?, view? }`: die Stage und die [View und Rolle](../../data-gateway/Security.md#choice) jeder
Abfrage der Transaktion. Ohne sie die Stage der Verbindung oder der Standard des Gateways.

## begin() {#begin}

`begin(options?)` gibt die `Transaction`, um sie selbst zu beenden:

```ts
const tx = await gateway.begin({ stage: 'default' })
try {
	const category = await tx.execute('Categories.insert()', { name: 'Drinks' })
	await tx.execute('Products.insert()', { name: 'Mate', categoryId: category.id, price: 10 })
	await tx.commit()
} catch (error) {
	await tx.rollback()
	throw error
}
```

| Member | |
| --- | --- |
| `id`, `stage`, `view`, `expiresAt` | was das Gateway beim Beginnen geantwortet hat |
| `execute(query, data?, options?)` | führt eine Abfrage in der Transaktion aus |
| `executeScript(script, data?, options?)` | führt ein Skript in der Transaktion aus (`scripts.enabled`) |
| `commit()` | macht dauerhaft, was sie geschrieben hat, und beendet sie |
| `rollback()` | macht rückgängig, was sie geschrieben hat, und beendet sie; nichts, wenn sie schon beendet ist |
| `ended` | sie wurde bestätigt oder zurückgerollt |

Jede Transaktion hält im Gateway eine Verbindung der Datenbank, bis sie endet: Beenden Sie sie immer.
`transaction()` tut es.

## Auf jedem Transport {#transports}

Die API ist auf den drei Transporten des Gateways dieselbe:

- **REST**: `POST /transactions` beginnt sie; jedes `execute` oder `script` trägt ihre ID im Header
  `X-Data-Gateway-Transaction`; `POST /transactions/{id}/commit` oder `/rollback` beendet sie. Jede Anfrage trägt die
  ID, daher braucht ein Gateway mit mehreren Replikas Affinität nach ihr.
- **WebSocket**: die Methoden `transaction.begin`, `transaction.commit` und `transaction.rollback`; eine offen
  gelassene Transaktion rollt das Gateway nach ihrem `idleTimeout` zurück.
- **MCP**: die Tools `transaction_begin`, `transaction_commit` und `transaction_rollback`, nur gelistet, wenn
  `transactions.enabled` an ist (ohne es ist das Tool unbekannt: der Code `invalid`).

## Fehler {#errors}

| Wann | Code |
| --- | --- |
| `transactions.enabled` ist aus, oder der Rolle fehlt die Aktion `transaction` | `forbidden` |
| Mehr als `maxPerCredential` oder `maxTotal` gleichzeitig offen | `rate_limited` (429) |
| Eine Abfrage mit anderer Stage oder View als die der Transaktion | `invalid` (400) |
| Eine weitere Anweisung, während eine in derselben Transaktion läuft | `conflict` (409) |
| Ihre ID für andere Anmeldedaten, oder eine Transaktion, die das Gateway schon zurückgerollt hat (`idleTimeout`, `maxLifetime`) | `not_found` (404) |
| `execute`, `executeScript` oder `commit` auf einer schon beendeten `Transaction` | `invalid`, vom Client, ohne Anfrage |

Eine fehlgeschlagene Abfrage beendet die Transaktion nicht: `transaction()` rollt sie zurück, weil `work` wirft; mit
`begin()` entscheidet der Code. Ein `unique` oder `foreign_key` innerhalb einer Transaktion ist derselbe
[Fehler](Errors.md) wie außerhalb.

!!! warning
    Es gibt kein Two-Phase-Commit: Bei mehreren Datenbanken wird Quelle für Quelle committet. Schlägt ein späterer
    Commit fehl, bleiben die früheren bestehen.

## Skripte als Alternative {#scripts}

Ein [Skript](Queries.md#scripts) führt den ganzen Anwendungsfall im Gateway aus, in einem Aufruf und einer
Transaktion: Es hält nichts zwischen Anfragen und braucht nur `scripts.enabled`. Es ist die Wahl, wenn die Logik in die
Sprache der Skripte passt; eine interaktive Transaktion, wenn die Logik in der Anwendung bleiben muss (sie ruft andere
Dienste auf, sie fragt den Benutzer).

```ts
await gateway.executeScript(`
	category = orm.execute("Categories.insert()", { name: name });
	orm.execute("Products.insert()", { name: product, categoryId: category.id, price: price })
`, { name: 'Drinks', product: 'Mate', price: 10 })
```

Das Lab [Transaction](Labs.md#transaction) schreibt mit einem Skript und zeigt, dass eines, das fehlschlägt, nichts
hinterlässt.
