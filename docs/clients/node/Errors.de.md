# Fehler {#errors}

Jede fehlgeschlagene Operation wirft einen `GatewayError`. Sein `code` ist auf jedem Transport und in jedem Client des
Gateways derselbe: Ein Programm entscheidet danach, nicht nach der Meldung oder der Datenbank.

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'

try {
	await gateway.execute('Categories.insert()', { name: 'Beverages' })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'unique') {
		// existiert schon
	} else throw error
}
```

## GatewayError {#gateway-error}

| Feld | |
| --- | --- |
| `code` | der Code: die Tabelle unten (`GatewayErrorCode`) |
| `message` | was geschah, in Worten |
| `errorName` | der Name, den das Gateway dem Fehler gab: `ValidationError`, `ForbiddenError`, `NotFoundError`, `TooManyRowsError`, `NotImplementedError`… |
| `status` | der HTTP-Status, mit dem das Gateway antwortete (auch auf WebSocket und MCP) |
| `dbCode` | bei einem Fehler der Datenbank ihr Code (`23505` von PostgreSQL, `ER_DUP_ENTRY` von MySQL…) |
| `category` | bei einem Fehler der Datenbank seine Art, für jeden Dialekt gleich: `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` (Gateway ≥ 9.6) |
| `entity`, `action` | die Entität des fehlgeschlagenen Satzes und was er tat: `insert`, `update`, `delete`, `select` |
| `suggestions` | bei einem Namen der Abfrage, den es nicht gibt, die nächstliegenden: `[{ name: 'nme', didYouMean: ['name'] }]` |
| `details` | was das Gateway manchen Fehlern hinzufügt: die Version und den Text einer geänderten Datei, die Probleme eines Schemas, das `maxRows` eines Lesens |
| `transport` | der Transport, über den er kam: `http`, `ws`, `mcp+http`… |
| `operation` | die fehlgeschlagene Operation: `execute`, `stream`, `transactionBegin`, `push`… |

## Die Codes {#codes}

| `code` | Status | Wann | Was tun |
| --- | --- | --- | --- |
| `invalid` | 400, 415, 422, 428 | die Abfrage, das Modell oder ein Wert ist falsch (`SchemaError`, `SintaxisError`, `ValidationError`, `TooManyRowsError`, ein `throw { status: 422 }` eines Skripts) | die Anfrage korrigieren; `suggestions` hat die nächstliegenden Namen; nicht wiederholen |
| `unauthorized` | 401 | keine Anmeldedaten, oder falsche oder abgelaufene | das Token erneuern (eine `token`-Funktion tut es bei der nächsten Anfrage) oder den Schlüssel prüfen |
| `forbidden` | 403 | der Rolle der Anmeldedaten fehlt die Berechtigung, oder die Funktion ist aus (`scripts.enabled`, `transactions.enabled`, `mcp.adminWrites`) | andere Anmeldedaten oder Rolle; nicht wiederholen |
| `not_found` | 404 | ein Name, den das Schema nicht hat, eine Transaktion, die es nicht gibt, ein `throw { status: 404 }` | nicht wiederholen |
| `unique` | 409 | ein eindeutiger Schlüssel der Datenbank | die Zeile existiert: sie lesen oder stattdessen aktualisieren |
| `foreign_key` | 409 | ein Fremdschlüssel: ein Elternteil, das es nicht gibt, oder verbleibende Kinder | zuerst das Elternteil schreiben, oder die Kinder danach |
| `conflict` | 409, 412 | jeder andere Konflikt: eine geänderte Version der `lambdaORM.yaml` (412), ein schon laufender Befehl, eine weitere Anweisung in derselben Transaktion | neu lesen und wiederholen |
| `timeout` | 408, 504 | die Operation dauerte länger als das `timeout` der Verbindung oder das des Gateways | ein Lesen wiederholen; ein Schreiben kann ausgeführt worden sein |
| `too_large` | 413 | die Anfrage oder die Antwort ist größer, als das Gateway annimmt | eine Seite anfordern, oder [im Streaming](Streams.md) lesen |
| `rate_limited` | 429 | zu viele Anfragen, oder zu viele offene Transaktionen | warten und wiederholen |
| `unavailable` | 503 | das Schema ist nicht bereit (es startet oder lädt neu) | warten und wiederholen |
| `internal` | 500, 501, jeder andere | ein Fehler des Gateways; 501 (`NotImplementedError`) ist eine noch nicht verfügbare Funktion | ein 501 nicht wiederholen |
| `truncated` | | MCP: die Liste wurde bei `mcp.maxRows` abgeschnitten (siehe `onTruncated`) | eine Seite anfordern, oder REST nutzen |
| `unsupported` | | die Operation gibt es auf diesem Transport nicht (`stream`, `files` und `schemas` auf MCP, `on` außerhalb von WebSocket, `request` des Admin-Clients über MCP) | einen anderen Transport nutzen |
| `transport` | | die Verbindung schlug fehl: abgelehnt, geschlossen, mitten in einem Stream abgeschnitten | neu verbinden und wiederholen |

`errorCode(status, dbCode?, category?)` gibt den Code eines Status, wie der Client es tut.

**Ein Fehler der Datenbank.** Ein `409` ist `unique` oder `foreign_key` nach seiner `category` (oder, ohne sie, nach
dem Code der Datenbank: `23505`, `ER_DUP_ENTRY`, `1062`, `ORA-00001`, `2627`, `2601`, `11000`…), sonst `conflict`.
Dasselbe `unique`, egal welche Datenbank:

```ts
try {
	await gateway.execute('Orders.delete()', { id: 10248 })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'foreign_key') console.log(`${error.entity} ${error.action}: it has details`)
	else throw error
}
```

**Eine Rolle, die es nicht darf.** Was die Rolle nicht liest oder schreibt, wird abgelehnt, bevor es die Datenbank
erreicht, mit dem, was fehlt: `forbidden: "reader" may not write Categories (shop.reader, stage default)`.

## Wiederholungen {#retries}

Der Client wiederholt nicht von sich aus: Ein blind wiederholtes Schreiben kann zweimal ausgeführt werden. Eine Regel:

- **Wiederholen**: `transport`, `unavailable`, `rate_limited` und ein `timeout` eines Lesens, mit wachsender Wartezeit.
- **Nicht wiederholen**: `invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`, `truncated`,
  `unsupported`, und kein 501.
- **Ein Schreiben mit Timeout** kann ausgeführt worden sein: nur wiederholen, wenn es idempotent ist (ein `update` oder
  `merge` per Schlüssel, ein `upsert`), oder vorher prüfen.
- In einer [interaktiven Transaktion](Transactions.md) heißt ein `conflict` der Datenbank (`deadlock`, `serialization`
  in `category`), dass die ganze Transaktion wiederholt wird, nicht die Anweisung.

```ts
const RETRY = new Set(['transport', 'unavailable', 'rate_limited'])

export const withRetry = async <T>(work: () => Promise<T>, attempts = 3): Promise<T> => {
	for (let attempt = 1; ; attempt++) {
		try {
			return await work()
		} catch (error) {
			if (!(error instanceof GatewayError) || !RETRY.has(error.code) || attempt >= attempts) throw error
			await new Promise(resolve => setTimeout(resolve, 200 * 2 ** attempt))
		}
	}
}

const rows = await withRetry(() => gateway.execute('Products.filter(p => p.price > 50)'))
```

Die Codes sind die [aller Clients](../index.md#errors) und der [Konformitätssuite](../index.md#conformance).
