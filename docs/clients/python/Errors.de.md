# Fehler {#errors}

Jede fehlgeschlagene Operation wirft einen `GatewayError`, auf jedem Transport. Entscheiden Sie nach seinem `code`,
einem `ErrorCode`: Er ist auf REST, WebSocket und MCP und in allen Clients des Data Gateways gleich
([die Codes](../index.md#errors)). Eine falsche Verbindungszeichenfolge wirft stattdessen `ValueError`.

```python
from lambdaorm_gateway import ErrorCode, GatewayError

try:
    gw.execute("Categories.insert()", {"name": "Beverages"})
except GatewayError as error:
    if error.code is ErrorCode.UNIQUE:
        print(f"already exists ({error.category} on {error.entity}, database code {error.db_code})")
    elif error.code is ErrorCode.FORBIDDEN:
        print("not allowed:", error.message)
    else:
        print(error)   # "invalid (SchemaError): …": the code, the name and the message
```

## GatewayError {#exception}

| Attribut | |
| --- | --- |
| `code` | der `ErrorCode`, auf jedem Transport gleich; sein `value` ist der Code als Text (`"not_found"`) |
| `message` | was das Gateway sagte |
| `name` | der Name, den das Gateway dem Fehler gab: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `status` | der HTTP-Status, den das Gateway antwortete (auch bei WebSocket und MCP); 0, wenn es keinen gibt |
| `db_code` | der Code der Datenbank bei einem Datenbankfehler (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `category` | welche Art von Datenbankfehler es ist, für jeden Dialekt gleich (Gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `entity`, `action` | die Entität und die Aktion (`insert`, `update`, `delete`, `select`) der gescheiterten Anweisung |
| `suggestions` | für Namen der Abfrage, die es nicht gibt: `Suggestion(name, did_you_mean)`, mit den nächstliegenden des Schemas |
| `details` | was das Gateway manchen Fehlern hinzufügt (der management-Port, ein Tool von MCP), wie es sie schickte |
| `transport` | der Transport, über den die Operation ging (`http`, `ws`, `mcp+http`…) |
| `operation` | die Operation der API, die scheiterte: `execute`, `entities`, … |

`is_code(error, code)` sagt, ob eine beliebige Ausnahme ein `GatewayError` mit diesem Code ist; `code_of(status,
db_code)` ist die Regel von einem Status zu einem Code.

## Die Codes {#codes}

| `ErrorCode` | `value` | Wann |
| --- | --- | --- |
| `INVALID` | `invalid` | 400, 415, 422 oder 428: die Abfrage, das Modell oder ein Wert ist falsch (`SchemaError`, `SintaxisError`, `ValidationError`…); ein Stream eines Schreibvorgangs; eine Anweisung in einer beendeten Transaktion |
| `UNAUTHORIZED` | `unauthorized` | 401: keine Anmeldedaten oder falsche |
| `FORBIDDEN` | `forbidden` | 403: den Anmeldedaten fehlt die Berechtigung; interaktive Transaktionen deaktiviert; ein schreibendes Tool von management ohne `mcp.adminWrites` |
| `NOT_FOUND` | `not_found` | 404: ein Name, den das Schema nicht hat, eine Transaktion, die es nicht gibt, oder ein `throw { status: 404 }` eines Skripts |
| `UNIQUE` | `unique` | 409: ein eindeutiger Schlüssel |
| `FOREIGN_KEY` | `foreign_key` | 409: ein Fremdschlüssel |
| `CONFLICT` | `conflict` | jeder andere 409, und der 412 von management: eine belegte Transaktion, ein Befehl, während ein anderer läuft, eine zwischenzeitlich geschriebene `lambdaORM.yaml` |
| `TIMEOUT` | `timeout` | 408 oder 504, oder die Operation dauerte länger als das `timeout` der Verbindung |
| `TOO_LARGE` | `too_large` | 413 |
| `RATE_LIMITED` | `rate_limited` | 429: zu viele Anfragen, oder zu viele offene Transaktionen |
| `UNAVAILABLE` | `unavailable` | 503: das Schema ist nicht bereit (es lädt, oder es ist gescheitert) |
| `INTERNAL` | `internal` | jeder andere Status (500, 501 dessen, was [noch nicht verfügbar](Streams.md#not-yet) ist) |
| `TRUNCATED` | `truncated` | MCP: die Liste wurde bei `mcp.maxRows` abgeschnitten (siehe [`truncated_rows`](Connection.md#options)) |
| `UNSUPPORTED` | `unsupported` | die Operation gibt es auf diesem Transport nicht (ein Stream bei MCP, `on` und `subscribe` außerhalb von WebSocket, `general.schemas()` und `files` bei MCP, `do` eines Admin-Clients über MCP), oder eine Route von management, die das Gateway noch nicht hat (501) |
| `TRANSPORT` | `transport` | die Verbindung scheiterte: abgelehnt, geschlossen, ein abgelehnter Handshake, ein vor seinem Ende abgerissener Stream |

`UNIQUE` und `FOREIGN_KEY` ergeben sich aus der `category`, die das Gateway liefert; ohne sie aus den Codes der
Datenbanken. Die Meldung von `UNSUPPORTED` sagt, wo es die Operation gibt (`use a ws(s):// connection`).

## Timeout {#timeout}

Läuft das `timeout` der Verbindung ab (standardmäßig 30 s), wirft der Client den Code `TIMEOUT`
(`"execute took longer than 30s"`). Der Client ist synchron: Um früher aufzuhören zu warten, geben Sie `connect` ein
kleineres `timeout=`, oder führen Sie den Aufruf in einem Thread aus und lassen ihn laufen.

## Ein Name, den es nicht gibt {#suggestions}

Eine Abfrage mit einer Entität oder Eigenschaft, die das Schema nicht hat, scheitert mit `INVALID` oder `NOT_FOUND`,
und `suggestions` liefert die nächstliegenden Namen:

```python
except GatewayError as error:
    for s in error.suggestions:
        print(f"{s.name}? did you mean {', '.join(s.did_you_mean)}")
```

## Wiederholungen {#retries}

Der Client wiederholt nichts: Eine Wiederholung ist eine Entscheidung des Programms, denn ein gescheiterter
Schreibvorgang kann ausgeführt worden sein.

| Code | Wiederholen? |
| --- | --- |
| `UNAVAILABLE`, `RATE_LIMITED`, `TRANSPORT` | ja, mit wachsender Wartezeit: das Gateway oder das Netz kommt zurück |
| `TIMEOUT` | ein Lesen ja; ein Schreiben nur, wenn es idempotent ist (ein `upsert`, ein `merge`), oder nachdem gelesen wurde, ob es ausgeführt wurde |
| `CONFLICT` mit `category` `deadlock`, `serialization` oder `lock_timeout` | ja, die ganze Transaktion oder das ganze Skript erneut |
| `INVALID`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `UNIQUE`, `FOREIGN_KEY`, `TOO_LARGE`, `TRUNCATED`, `UNSUPPORTED` | nein: dieselbe Anfrage scheitert wieder |

```python
import time

RETRY = {ErrorCode.UNAVAILABLE, ErrorCode.RATE_LIMITED, ErrorCode.TRANSPORT}

def with_retry(call, attempts=4):
    for i in range(1, attempts + 1):
        try:
            return call()
        except GatewayError as error:
            if i == attempts or error.code not in RETRY:
                raise
            time.sleep(0.2 * 2 ** i)

products = with_retry(lambda: gw.execute("Products.sort(p => p.name)"))
```

Mit [tenacity](https://tenacity.readthedocs.io) ist dieselbe Regel ein `retry_if_exception` auf den `code`.

## Fehler des Admin-Clients {#admin}

`AdminClient` wirft denselben `GatewayError`. `command` macht aus einem gescheiterten Job einen, mit Status und Meldung
des Jobs, dem Namen des Befehls als `operation` und dem Job in `details`. Ein `write_schema` einer geänderten Datei ist
`CONFLICT` (412), mit der aktuellen Version und dem Text in `details`; eine abgelaufene Vorschau ist `CONFLICT` (409):
Fordern Sie sie erneut an.

```python
from lambdaorm_gateway import ErrorCode, GatewayError

try:
    admin.write_schema("lab", text, version)
except GatewayError as error:
    if error.code is ErrorCode.CONFLICT and error.details:
        current = error.details   # the version and the text there are now
```
