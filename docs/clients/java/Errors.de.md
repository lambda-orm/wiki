# Fehler {#errors}

Jede scheiternde Operation wirft eine `GatewayException` (ungeprüft, eine `RuntimeException`). Ihr `code()` ist auf
jedem Transport und in jedem Client des Data Gateways derselbe ([Fehler](../index.md#errors)): verzweigen Sie danach,
nicht nach der Meldung.

```java
try {
	gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
} catch (GatewayException e) {
	if (e.is(ErrorCode.UNIQUE)) {
		System.out.println("it already exists");
	} else {
		System.out.println(e.code() + " " + e.status() + " " + e.name() + ": " + e.getMessage());
	}
}
```

## GatewayException {#exception}

| | |
| --- | --- |
| `code()` | der `ErrorCode`, auf jedem Transport derselbe |
| `is(ErrorCode.UNIQUE)` | ob sie diesen Code hat |
| `getMessage()` | was passiert ist, wie das Gateway es gesagt hat |
| `name()` | der Name, den das Gateway dem Fehler gab: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… (oder null) |
| `status()` | der HTTP-Status, mit dem das Gateway antwortet (auch auf WebSocket und MCP); 0, wenn es keinen gibt |
| `dbCode()` | der Code der Datenbank bei einem Datenbankfehler (PostgreSQL `23505`, MySQL `ER_DUP_ENTRY`…), oder null |
| `category()` | welche Art Datenbankfehler es ist, für jeden Dialekt gleich: `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` (Gateway ≥ 9.6; null, wenn es keiner ist) |
| `entity()`, `action()` | die Entität und was der gescheiterte Satz tat (`insert`, `update`, `delete`, `select`), oder null |
| `suggestions()` | die Namen der Abfrage, die es nicht gibt, mit den nächstliegenden (`Suggestion`: `name`, `didYouMean`) |
| `transport()` | der Transport, über den die Operation lief |
| `operation()` | die Operation der API, die scheiterte: `execute`, `entities`… |

## Die Codes {#codes}

| `ErrorCode` | `text()` | Wann |
| --- | --- | --- |
| `INVALID` | `invalid` | 400, 415 oder 422: die Abfrage, das Modell oder ein Wert ist falsch (`SchemaError`, `SintaxisError`, `ValidationError`…); eine Verbindungszeichenfolge mit Anmeldedaten; eine Datei eines Typs, den ihr Speicher nicht annimmt |
| `UNAUTHORIZED` | `unauthorized` | 401: keine Anmeldedaten, oder falsche |
| `FORBIDDEN` | `forbidden` | 403: den Anmeldedaten fehlt die Berechtigung (eine Entität, eine Aktion, ein Stage, eine View); ein schreibendes Tool von management ohne `mcp.adminWrites` |
| `NOT_FOUND` | `not_found` | 404: ein Name, den das Schema nicht hat, oder ein `throw { status: 404 }` eines Skripts |
| `UNIQUE` | `unique` | 409: ein eindeutiger Schlüssel der Datenbank |
| `FOREIGN_KEY` | `foreign_key` | 409: ein Fremdschlüssel der Datenbank |
| `CONFLICT` | `conflict` | jeder andere 409 |
| `TIMEOUT` | `timeout` | 408 oder 504, oder die Operation dauerte länger als das Timeout der Verbindung |
| `TOO_LARGE` | `too_large` | 413 |
| `RATE_LIMITED` | `rate_limited` | 429 |
| `UNAVAILABLE` | `unavailable` | 503: das Schema ist nicht bereit |
| `INTERNAL` | `internal` | jeder andere Status |
| `TRUNCATED` | `truncated` | nur MCP: die Liste wurde bei `mcp.maxRows` abgeschnitten (siehe `GatewayOptions.truncatedRows()`) |
| `UNSUPPORTED` | `unsupported` | die Operation gibt es auf diesem Transport nicht (`stream` auf MCP, `on` und `subscribe` außerhalb von WebSocket, `schemas` und `files()` auf MCP, `AdminClient.request` über MCP); jeder 501, für das, was das Gateway noch nicht hat |
| `TRANSPORT` | `transport` | die Verbindung scheiterte: abgelehnt, geschlossen, ein abgewiesener Handshake, ein abgebrochener Stream, ein Token-Supplier, der warf |

`code().text()` ist der Code, wie die anderen Clients ihn schreiben. `ErrorCode.of(status, dbCode)` und
`ErrorCode.of(status, dbCode, category)` geben den Code eines Status, wie der Client es tut: ein 409 ist `UNIQUE` oder
`FOREIGN_KEY` nach seiner `category`, wenn das Gateway eine gibt, sonst nach dem Code der Datenbank.

## Was man wiederholt {#retries}

Der Client wiederholt nicht: er kann nicht wissen, ob ein unterwegs gescheitertes Schreiben ausgeführt wurde. Was
jeder Code für eine Wiederholung bedeutet:

| Code | Wiederholen? |
| --- | --- |
| `TRANSPORT`, `UNAVAILABLE` | ja, nach einer Pause (die Verbindung, oder ein startendes Schema); ein Schreiben nur, wenn es zweimal laufen darf (ein `upsert`, ein `merge`, ein eigener Schlüssel) |
| `TIMEOUT` | ein Lesen ja; ein Schreiben kann ausgeführt worden sein: prüfen, bevor man es wiederholt |
| `RATE_LIMITED` | ja, langsamer |
| `CONFLICT` mit `category()` `deadlock`, `serialization` oder `lock_timeout` | ja: die ganze Transaktion oder das ganze Skript erneut |
| `UNIQUE`, `FOREIGN_KEY`, `INVALID`, `NOT_FOUND`, `FORBIDDEN`, `UNAUTHORIZED` | nein: die Daten, die Abfrage oder die Anmeldedaten müssen sich ändern |
| `TRUNCATED` | nein: die Abfrage seitenweise, oder die abgeschnittenen Zeilen mit `truncatedRows()` |
| `INTERNAL` | nein, solange man nicht weiß, warum (das Log des Gateways, über die Trace-ID) |

```java
static <T> T withRetry(Supplier<T> work) {
	for (int attempt = 1; ; attempt++) {
		try {
			return work.get();
		} catch (GatewayException e) {
			boolean again = e.is(ErrorCode.TRANSPORT) || e.is(ErrorCode.UNAVAILABLE) || e.is(ErrorCode.RATE_LIMITED)
				|| "deadlock".equals(e.category()) || "serialization".equals(e.category());
			if (!again || attempt == 3) throw e;
			try { Thread.sleep(200L * attempt); } catch (InterruptedException i) { Thread.currentThread().interrupt(); throw e; }
		}
	}
}

Country[] result = withRetry(() -> gw.executeScript(script, data, null, Country[].class));
```

## Woher ein Fehler kommt {#where}

- **Vor dem Gateway**: eine falsche Verbindungszeichenfolge oder eine mit Anmeldedaten (`INVALID`), ein Gateway, das
  nicht antwortet (`TRANSPORT`), das Timeout der Verbindung (`TIMEOUT`).
- **Vom Gateway**: die Abfrage gegen das Schema (`INVALID`, `NOT_FOUND`, mit `suggestions()`), die Berechtigungen
  (`FORBIDDEN`), die Grenzen (`TOO_LARGE`, `RATE_LIMITED`, `TRUNCATED`).
- **Von der Datenbank**, über das Gateway: `UNIQUE`, `FOREIGN_KEY`, `CONFLICT`, mit `dbCode()`, `category()`,
  `entity()` und `action()`.
- **Aus einem Skript**: was es wirft (`throw { status: 422, message: "…" }`), mit diesem Status und dieser Meldung.
- **In einem Stream**: ein Fehler nach den ersten Zeilen kommt aus `nextBatch` ([Streams](Streams.md#stream)).
- **In management**: 412 `CONFLICT`, 428 `INVALID`, 501 `UNSUPPORTED`, und ein gescheiterter Job
  ([Administration](Admin.md#errors)).

Die [JPA-Provider](Jpa.md#errors) wandeln diese Fehler in die Exceptions von JPA um, mit der `GatewayException` als
Ursache.
