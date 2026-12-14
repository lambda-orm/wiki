# Transaktion {#transaction}

Eine Transaktion fasst mehrere Ausführungen zusammen, damit sie alle gemeinsam bestätigt oder alle zurückgerollt werden.
Über ein Data Gateway gibt es zwei Wege:

- eine **interaktive Transaktion** (Gateway 9.6 oder neuer): Die Anwendung beginnt sie, führt darin Abfragen aus, eine
  Anfrage nach der anderen, mit ihrem eigenen Code dazwischen, und bestätigt sie oder rollt sie zurück;
- ein **[Skript](Script.md)**: der ganze Anwendungsfall in einem Aufruf, den das Gateway in einer Transaktion ausführt.

Ein Skript hält zwischen Anfragen nichts fest und ist die Wahl, wenn die Logik hineinpasst; eine interaktive
Transaktion ist für Logik, die in der Anwendung bleiben muss.

## Aktivieren {#enabling}

Die interaktiven Transaktionen sind standardmäßig aus: Sie halten Verbindungen und Sperren der Datenbank zwischen
Anfragen. Sie werden in der Konfiguration des Gateways aktiviert, und die Rolle der Anmeldedaten braucht die Aktion
`transaction` (die Rolle `<schema>.<stage>.owner` hat sie):

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a request, it is rolled back
  maxLifetime: 5m         # its whole life: then it is rolled back
  maxPerCredential: 5     # open at once by a credential
  maxTotal: 100           # open at once in the schema
```

## Verwendung {#usage}

In Node.js führt `transaction(options, work)` `work(tx)` in einer Transaktion aus: bestätigt, wenn `work` endet,
zurückgerollt, wenn es einen Fehler wirft. `tx.execute()` und `tx.executeScript()` sehen, was die Transaktion
geschrieben hat.

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const country = { name: 'Argentina', iso3: 'ARG', states: [{ id: 1, name: 'Bs As' }, { id: 2, name: 'Cordoba' }] }
await gateway.transaction({ stage: 'default' }, async tx => {
	await tx.execute('Countries.insert().include(p => p.states)', country)
	const [inserted] = await tx.execute('Countries.filter(p => p.iso3 == iso3).include(p => p.states)', { iso3: 'ARG' })
	if (inserted.states.length !== 2) throw new Error('the states are not there')   // rolls back the insert
	await tx.execute('Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)', { iso3: 'ARG', name: 'Argentina!' })
})
```

`begin(options?)` liefert die `Transaction`, um selbst `commit()` oder `rollback()` aufzurufen.

In Java liefert `begin` eine `Transaction`; sie ohne Commit zu schließen rollt sie zurück:

```java
try (Transaction tx = client.begin(null)) {
	tx.execute("Countries.insert().include(p => p.states)", country);
	JsonNode inserted = tx.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", Map.of("iso3", "ARG"));
	tx.execute("Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)", Map.of("iso3", "ARG", "name", "Argentina!"));
	tx.commit();
}
```

Die anderen Clients haben dasselbe: `TransactionAsync` und `BeginAsync` in [C#](../clients/csharp/index.md),
`transaction(work)` und `with gw.begin() as tx` in [Python](../clients/python/index.md), `Transaction(ctx, opts, func)` und
`Begin` in [Go](../clients/go/index.md), `transaction(options, |tx| …)` und `begin` in [Rust](../clients/rust/index.md).

Mit REST beginnt `POST /transactions` sie und antwortet mit ihrer `id`; jedes `execute` oder `script` der Transaktion
trägt sie im Header `X-Data-Gateway-Transaction`, und `POST /transactions/{id}/commit` oder `/rollback` beendet sie:

```sh
TX=$(curl -s -X POST http://localhost:9291/lab/transactions -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -d '{"stage": "default"}' | jq -r .id)
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -H "X-Data-Gateway-Transaction: $TX" -d '{"query": "Countries.insert()", "data": {"name": "Brazil", "iso3": "BRA"}}'
curl -s -X POST http://localhost:9291/lab/transactions/$TX/commit -H "X-Api-Key: $LAB_API_KEY"
```

Über WebSocket gehört die Transaktion zur Verbindung; über MCP gibt es die Tools `transaction_begin`,
`transaction_commit` und `transaction_rollback`.

## Verhalten {#behavior}

- Was in der Transaktion läuft, sieht vor dem Commit, was sie geschrieben hat.
- Ihre Stage und ihre View sind die ihres Begins: Eine Abfrage mit anderen wird abgelehnt (`400`).
- Eine Anweisung nach der anderen: Eine weitere, während eine Anweisung läuft, wird abgelehnt (`409`).
- Nur die Anmeldedaten, die sie begonnen haben, können sie verwenden; für andere existiert sie nicht (`404`).
- Ohne Anfrage während `idleTimeout` oder älter als `maxLifetime` rollt das Gateway sie zurück. Mehr als
  `maxPerCredential` oder `maxTotal` gleichzeitig offene werden abgelehnt (`429`).
- Über HTTP trägt jede Anfrage ihre ID: Ein Gateway mit mehreren Replikaten braucht Affinität danach.
- Eine beendete Transaktion lehnt spätere Ausführungen ab.

!!! warning
    Es gibt keinen Zwei-Phasen-Commit: Bei mehreren Datenbanken erfolgt der Commit Quelle für Quelle. Schlägt ein
    späterer Commit fehl, bleiben die früheren bestehen.

## Labs {#labs}

- `05-transaction` jedes Clients: mehrere Schreibvorgänge in einer Transaktion mit einem Skript, und ein
  fehlschlagendes Skript hinterlässt nichts; zum Beispiel [node/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction)
  und [java/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction).
- [java/21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa):
  `@Transactional` von Spring auf dem Gateway.
