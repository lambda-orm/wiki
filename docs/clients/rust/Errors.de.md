# Fehler {#errors}

Jede fehlgeschlagene Operation liefert einen `lambdaorm_gateway::Error` (`lambdaorm_gateway::Result<T>` ist
`Result<T, Error>`). Sein `code` ist auf jedem Transport und in jedem Client des Data Gateway derselbe: Entscheiden Sie
danach, nicht nach der Meldung.

```rust
use lambdaorm_gateway::ErrorCode;

match gw.execute("Categories.insert()", json!({ "name": "Beverages" }), None).await {
    Err(e) if e.is(ErrorCode::Unique) => println!("gibt es schon"),
    Err(e) => println!("{} {:?} {} {:?} {:?}", e.code, e.name, e.status, e.db_code, e.suggestions),
    Ok(inserted) => println!("{inserted}"),
}
```

`Error` implementiert `std::error::Error` und `Display` (`<code> (<name>): <message>`), sodass `?` ihn in ein
`Box<dyn std::error::Error>` überführt. Er ist `Clone` und `Debug`.

## Die Codes {#codes}

| `ErrorCode` | `as_str()` | Wann |
| --- | --- | --- |
| `Invalid` | `invalid` | 400, 415 oder 422: die Abfrage, das Modell oder ein Wert ist falsch (`SchemaError`, `SintaxisError`, `ValidationError`…); Daten, die kein JSON sind; ein Stream eines Schreibvorgangs; eine schon beendete Transaktion; ein ungültiger Verbindungsstring |
| `Unauthorized` | `unauthorized` | 401: keine Anmeldedaten, oder falsche oder abgelaufene |
| `Forbidden` | `forbidden` | 403: den Anmeldedaten fehlt die Berechtigung (die Rolle, die Aktion, `mcp.adminWrites`) |
| `NotFound` | `not_found` | 404: ein Name, den das Schema nicht hat, eine Transaktion, die es nicht gibt, oder das `throw { status: 404 }` eines Skripts |
| `Unique` | `unique` | 409: Die Datenbank hat einen doppelten eindeutigen Schlüssel abgelehnt |
| `ForeignKey` | `foreign_key` | 409: Die Datenbank hat einen Fremdschlüssel abgelehnt |
| `Conflict` | `conflict` | jeder andere 409 |
| `Timeout` | `timeout` | 408 oder 504, oder der Timeout der Verbindung (`.timeout`, `?timeout=`) ist abgelaufen |
| `TooLarge` | `too_large` | 413 |
| `RateLimited` | `rate_limited` | 429: zu viele Anfragen, oder zu viele offene Transaktionen |
| `Unavailable` | `unavailable` | 503: Das Schema ist nicht bereit (es lädt oder das Laden schlug fehl) |
| `Internal` | `internal` | jeder andere Status (ein 500); ein Ergebnis, das sich nicht in `T` dekodieren lässt |
| `Truncated` | `truncated` | MCP: Die Liste wurde bei `mcp.maxRows` abgeschnitten ([`.truncated_rows()`](Connection.md#options)) |
| `Unsupported` | `unsupported` | die Operation gibt es auf diesem Transport nicht (`stream` und `files()` über MCP, `subscribe` und `on` außerhalb von WebSocket, `general().schemas()` über MCP); in `admin` `send` über MCP oder eine Route von management, die 501 antwortet; jeder 501, für das, was das Gateway noch nicht hat |
| `Transport` | `transport` | die Verbindung schlug fehl: abgelehnt, geschlossen, ein abgelehnter Handshake, ein abgebrochener Stream |

`ErrorCode::of(status, db_code)` liefert den Code eines Status (und bei einem 409 des Codes der Datenbank), so wie der
Client ihn bestimmt. `ErrorCode` ist `Serialize`/`Deserialize` in Snake Case, wie `as_str()`.

## Die Felder {#fields}

| Feld | |
| --- | --- |
| `code` | der Code aus der Tabelle |
| `name` | `Option<String>`: der Name, den das Gateway dem Fehler gab: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `status` | `u16`: der HTTP-Status, mit dem das Gateway antwortet (auch über WebSocket und MCP); 0, wenn es keinen gibt |
| `message` | was passiert ist, für einen Menschen |
| `db_code` | `Option<String>`: der Code der Datenbank, bei einem Datenbankfehler (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `category` | `Option<String>`: welche Art von Datenbankfehler es ist, für jeden Dialekt gleich (Gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `entity`, `action` | `Option<String>`: die Entität und was die fehlgeschlagene Anweisung tat (`insert`, `update`, `delete`, `select`) |
| `suggestions` | `Vec<Suggestion { name, did_you_mean }>`: für einen Namen der Abfrage, den es nicht gibt, die ähnlichsten |
| `transport`, `operation` | `Option`s: wo es passierte (`Transport::Http`, `Transport::WebSocket`…) und die Operation (`execute`, `plan`…) |

```rust
if let Err(e) = gw.execute("Products.filter(p => p.nme == 'Chai')", (), None).await {
    for s in &e.suggestions {
        println!("{}? meinten Sie {:?}", s.name, s.did_you_mean);
    }
}
```

## Zeitgrenzen {#timeouts}

Jede Operation ist durch den Timeout der Verbindung begrenzt (`Options::timeout`, standardmäßig 30 s, oder
`?timeout=<ms>`): danach `ErrorCode::Timeout`. Eine Anfrage, die das Gateway selbst abgebrochen hat, antwortet 408 oder
504: derselbe Code. Für eine kürzere Grenze bei einem Aufruf ihn in `tokio::time::timeout` einpacken; das Future fallen zu
lassen gibt die Anfrage auf der Seite des Clients auf.

## Wiederholungen {#retries}

Der Client wiederholt nicht: Eine Operation wird einmal gesendet, und ein Schreibvorgang kann erfolgt sein, auch wenn
seine Antwort verloren ging. Was sich zu wiederholen lohnt, und nur wenn die Operation gefahrlos wiederholbar ist (ein
Lesen oder ein idempotentes Schreiben):

| | |
| --- | --- |
| `Unavailable` | das Schema lädt: warten und wiederholen |
| `RateLimited` | jedes Mal länger warten |
| `Timeout`, `Transport` | ein Lesen wiederholen; bei einem Schreiben zuerst prüfen, ob es erfolgt ist |
| `category` `deadlock`, `serialization`, `lock_timeout` | die Datenbank hat die Transaktion aufgegeben: alles wiederholen (das Skript oder die Arbeit von `transaction`) |

Niemals `Invalid`, `Unauthorized`, `Forbidden`, `NotFound`, `Unique`, `ForeignKey`, `Conflict` wiederholen: Dieselbe
Anfrage bekommt dieselbe Antwort.

```rust
use std::time::Duration;
use lambdaorm_gateway::{Error, ErrorCode};

async fn with_retry<T, F, Fut>(mut call: F) -> Result<T, Error>
where
    F: FnMut() -> Fut,
    Fut: std::future::Future<Output = Result<T, Error>>,
{
    let mut attempt = 1u32;
    loop {
        match call().await {
            Err(e) if attempt < 4
                && (matches!(e.code, ErrorCode::Unavailable | ErrorCode::RateLimited)
                    || matches!(e.category.as_deref(), Some("deadlock" | "serialization"))) =>
            {
                tokio::time::sleep(Duration::from_millis(200 * u64::from(attempt * attempt))).await;
                attempt += 1;
            }
            other => return other,
        }
    }
}

let products = with_retry(|| gw.execute("Products.page(1, 10)", (), None)).await?;
```

## MCP {#mcp}

Über MCP kommt ein Fehler als Ergebnis eines Tools mit `isError`, mit Name, Status und Code in seinem
`structuredContent`: Der Client liest es in denselben `Error`. Ein JSON-RPC-Fehler des Servers ist `Unauthorized`, wenn
nicht authentifiziert, sonst `Invalid` (ein unbekanntes Tool, ungültige Argumente).

Die Codes aller Clients und die Status jedes Transports: [Clients](../index.md#errors).
