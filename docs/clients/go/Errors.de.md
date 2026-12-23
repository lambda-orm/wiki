# Fehler {#errors}

Jede fehlgeschlagene Operation liefert einen `*gateway.Error`. Sein `Code` ist auf jedem Transport und in jedem Client
des Data Gateway derselbe: Entscheiden Sie danach, nicht nach der Meldung.

```go
_, err := gw.Execute(ctx, "Categories.insert()", map[string]any{"name": "Beverages"}, nil)
if gateway.IsCode(err, gateway.CodeUnique) {
	// gibt es schon
}
var e *gateway.Error
if errors.As(err, &e) {
	fmt.Println(e.Code, e.Name, e.Status, e.DBCode, e.Category, e.Entity, e.Action, e.Suggestions)
}
```

`IsCode(err, code)` sieht auch einen `*Error`, der in eigene Fehler eingepackt ist (`fmt.Errorf("…: %w", err)`).
`err.Error()` ist `<code> (<Name>): <message>`.

## Die Codes {#codes}

| `Code` | Konstante | Wann |
| --- | --- | --- |
| `invalid` | `CodeInvalid` | 400, 415, 422 oder 428: die Abfrage, das Modell oder ein Wert ist falsch (`SchemaError`, `SintaxisError`, `ValidationError`…); ein Stream eines Schreibvorgangs; eine schon beendete Transaktion |
| `unauthorized` | `CodeUnauthorized` | 401: keine Anmeldedaten, oder falsche oder abgelaufene |
| `forbidden` | `CodeForbidden` | 403: den Anmeldedaten fehlt die Berechtigung (die Rolle, die Aktion, `mcp.adminWrites`) |
| `not_found` | `CodeNotFound` | 404: ein Name, den das Schema nicht hat, eine Transaktion, die es nicht gibt, oder das `throw { status: 404 }` eines Skripts |
| `unique` | `CodeUnique` | 409: Die Datenbank hat einen doppelten eindeutigen Schlüssel abgelehnt |
| `foreign_key` | `CodeForeignKey` | 409: Die Datenbank hat einen Fremdschlüssel abgelehnt |
| `conflict` | `CodeConflict` | jeder andere 409; 412 (eine Datei von management hat sich seit dem Lesen geändert) |
| `timeout` | `CodeTimeout` | 408 oder 504, oder `WithTimeout` bzw. der `ctx` ist abgelaufen |
| `too_large` | `CodeTooLarge` | 413 |
| `rate_limited` | `CodeRateLimited` | 429: zu viele Anfragen, oder zu viele offene Transaktionen |
| `unavailable` | `CodeUnavailable` | 503: Das Schema ist nicht bereit (es lädt oder das Laden schlug fehl) |
| `internal` | `CodeInternal` | jeder andere Status (ein 500); ein Ergebnis, das sich nicht in `T` dekodieren lässt |
| `truncated` | `CodeTruncated` | MCP: Die Liste wurde bei `mcp.maxRows` abgeschnitten ([`WithTruncatedRows`](Connection.md#options)) |
| `unsupported` | `CodeUnsupported` | die Operation gibt es auf diesem Transport nicht (`Stream` und `Files` über MCP, `Subscribe` und `On` außerhalb von WebSocket, `General.Schemas` über MCP); in `admin` eine Methode ohne Tool oder eine Route von management, die 501 antwortet; jeder 501, für das, was das Gateway noch nicht hat |
| `transport` | `CodeTransport` | die Verbindung schlug fehl: abgelehnt, geschlossen, ein abgelehnter Handshake, ein abgebrochener Stream |

`gateway.CodeOf(status, dbCode)` liefert den Code eines Status (und bei einem 409 des Codes der Datenbank), so wie der
Client ihn bestimmt.

## Die Felder {#fields}

| Feld | |
| --- | --- |
| `Code` | der Code aus der Tabelle |
| `Name` | der Name, den das Gateway dem Fehler gab: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `Status` | der HTTP-Status, mit dem das Gateway antwortet (auch über WebSocket und MCP); 0, wenn es keinen gibt |
| `Message` | was passiert ist, für einen Menschen |
| `DBCode` | der Code der Datenbank, bei einem Datenbankfehler (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `Category` | welche Art von Datenbankfehler es ist, für jeden Dialekt gleich (Gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout`; `""`, wenn es keiner ist |
| `Entity`, `Action` | die Entität und was die fehlgeschlagene Anweisung tat (`insert`, `update`, `delete`, `select`) |
| `Suggestions` | für einen Namen der Abfrage, den es nicht gibt, die ähnlichsten: `[{Name: "nme", DidYouMean: ["name"]}]` |
| `Details` | `json.RawMessage`: was das Gateway manchen Fehlern hinzufügt (Version und Text einer geänderten Datei, die Probleme eines ungültigen Schemas); sonst `nil` |
| `Transport`, `Operation` | wo es passierte: `http`, `ws`, `mcp+http`…, und die Operation (`execute`, `plan`…) |

`errors.Unwrap(e)` liefert den Fehler dahinter, wenn es einen gibt: ein `context.DeadlineExceeded`, ein Netzwerkfehler.

```go
_, err := gw.Execute(ctx, "Products.filter(p => p.nme == 'Chai')", nil, nil)
var e *gateway.Error
if errors.As(err, &e) && e.Code == gateway.CodeInvalid {
	for _, s := range e.Suggestions {
		fmt.Printf("%s? meinten Sie %v\n", s.Name, s.DidYouMean)
	}
}
```

## Vor dem Verbinden {#connect}

`Connect` prüft den Verbindungsstring, bevor es etwas öffnet: keine URL, ein unbekanntes Schema, ein anderer Parameter
als `timeout` oder `stage`, Anmeldedaten in der URL oder ein Benutzer mit `:` sind einfache Go-Fehler (`errors.New`),
kein `*Error`: Es sind Fehler des Programms, keine Antworten des Gateways. Das Öffnen des Transports (Socket,
MCP-Sitzung) kann danach mit `transport` oder `unauthorized` fehlschlagen.

## Zeitgrenzen {#timeouts}

Eine Operation endet beim ersten von `WithTimeout` (standardmäßig 30 s, oder `?timeout=<ms>`) und der Frist ihres
`ctx`. In beiden Fällen ist der Code `timeout` und `errors.Is(err, context.DeadlineExceeded)` gilt. Eine Anfrage, die
das Gateway selbst abgebrochen hat, antwortet 408 oder 504: derselbe Code.

```go
ctx, cancel := context.WithTimeout(ctx, 2*time.Second)
defer cancel()
_, err := gw.Execute(ctx, "Orders.include(p => p.details)", nil, nil)
if errors.Is(err, context.DeadlineExceeded) {
	// auch gateway.IsCode(err, gateway.CodeTimeout)
}
```

## Wiederholungen {#retries}

Der Client wiederholt nicht: Eine Operation wird einmal gesendet, und ein Schreibvorgang kann erfolgt sein, auch wenn
seine Antwort verloren ging. Was sich zu wiederholen lohnt, und nur wenn die Operation gefahrlos wiederholbar ist (ein
Lesen oder ein idempotentes Schreiben):

| | |
| --- | --- |
| `unavailable` | das Schema lädt: warten und wiederholen |
| `rate_limited` | jedes Mal länger warten |
| `timeout`, `transport` | ein Lesen wiederholen; bei einem Schreiben zuerst prüfen, ob es erfolgt ist |
| `Category` `deadlock`, `serialization`, `lock_timeout` | die Datenbank hat die Transaktion aufgegeben: alles wiederholen (das Skript oder die Arbeit von `Transaction`) |

Niemals `invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`, `conflict` wiederholen: Dieselbe
Anfrage bekommt dieselbe Antwort.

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

Über MCP kommt ein Fehler als Ergebnis eines Tools mit `isError`, mit Name, Status, Code und Details in seinem
`structuredContent`: Der Client liest es in denselben `*Error`. Ein JSON-RPC-Fehler des Servers (`gateway.RPCError`)
ist `unauthorized`, wenn nicht authentifiziert (-32001), sonst `invalid` (ein unbekanntes Tool, ungültige Argumente).
`gateway.ToolResult(transport, result)` liest das Ergebnis eines eigenen `tools/call` auf dieselbe Weise.

Die Codes aller Clients und die Status jedes Transports: [Clients](../index.md#errors).
