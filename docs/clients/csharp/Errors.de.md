# Fehler {#errors}

Jede fehlgeschlagene Operation wirft eine `GatewayException`, auf jedem Transport. Entscheiden Sie nach ihrem `Code`:
Er ist auf REST, WebSocket und MCP und in allen Clients des Data Gateways gleich ([die Codes](../index.md#errors)).

```csharp
try
{
    await gw.ExecuteAsync("Categories.insert()", new { name = "Beverages" });
}
catch (GatewayException e) when (e.Code == ErrorCode.Unique)
{
    Console.WriteLine($"already exists ({e.Category} on {e.Entity}, database code {e.DbCode})");
}
catch (GatewayException e) when (e.Is(ErrorCode.Forbidden))
{
    Console.WriteLine($"not allowed: {e.Message}");
}
catch (GatewayException e)
{
    Console.WriteLine(e);   // "invalid (SchemaError): …": the code, the name and the message
}
```

## GatewayException {#exception}

| Eigenschaft | |
| --- | --- |
| `Code` | der `ErrorCode`, auf jedem Transport gleich |
| `Message` | was das Gateway sagte |
| `Name` | der Name, den das Gateway dem Fehler gab: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `Status` | der HTTP-Status, den das Gateway antwortete (auch bei WebSocket und MCP); 0, wenn es keinen gibt |
| `DbCode` | der Code der Datenbank bei einem Datenbankfehler (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `Category` | welche Art von Datenbankfehler es ist, für jeden Dialekt gleich (Gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `Entity`, `Action` | die Entität und die Aktion (`insert`, `update`, `delete`, `select`) der gescheiterten Anweisung |
| `Suggestions` | für Namen der Abfrage, die es nicht gibt: `Suggestion(Name, DidYouMean)` mit den nächstliegenden des Schemas |
| `Transport` | der Transport, über den die Operation ging |
| `Operation` | die Operation der API, die scheiterte: `execute`, `entities`, … |

`e.Is(code)` ist `e.Code == code`. `ToString()` gibt `code (Name): message`.

## Die Codes {#codes}

| `ErrorCode` | `Text()` | Wann |
| --- | --- | --- |
| `Invalid` | `invalid` | 400, 415 oder 422: die Abfrage, das Modell oder ein Wert ist falsch (`SchemaError`, `SintaxisError`, `ValidationError`…); ein Stream eines Schreibvorgangs; eine Datei eines Typs, den ihr Speicher nicht annimmt |
| `Unauthorized` | `unauthorized` | 401: keine Anmeldedaten oder falsche |
| `Forbidden` | `forbidden` | 403: den Anmeldedaten fehlt die Berechtigung; interaktive Transaktionen deaktiviert; ein schreibendes Tool von management ohne `mcp.adminWrites` |
| `NotFound` | `not_found` | 404: ein Name, den das Schema nicht hat, eine Transaktion, die es nicht gibt, oder ein `throw { status: 404 }` eines Skripts |
| `Unique` | `unique` | 409: ein eindeutiger Schlüssel |
| `ForeignKey` | `foreign_key` | 409: ein Fremdschlüssel |
| `Conflict` | `conflict` | jeder andere 409: eine belegte Transaktion, ein Befehl, während ein anderer läuft, eine zwischenzeitlich geschriebene `lambdaORM.yaml` |
| `Timeout` | `timeout` | 408 oder 504, oder die Operation dauerte länger als das `Timeout` der Verbindung |
| `TooLarge` | `too_large` | 413 |
| `RateLimited` | `rate_limited` | 429: zu viele Anfragen, oder zu viele offene Transaktionen |
| `Unavailable` | `unavailable` | 503: das Schema ist nicht bereit (es lädt, oder es ist gescheitert) |
| `Internal` | `internal` | jeder andere Status (500, 501 dessen, was [noch nicht verfügbar](Streams.md#not-yet) ist), oder ein Ergebnis, das sich nicht in `T` dekodieren lässt |
| `Truncated` | `truncated` | MCP: die Liste wurde bei `mcp.maxRows` abgeschnitten (siehe [`TruncatedRows`](Connection.md#options)) |
| `Unsupported` | `unsupported` | die Operation gibt es auf diesem Transport nicht: ein Stream bei MCP, `On` und `SubscribeAsync` außerhalb von WebSocket, `SchemasAsync` und `Files` bei MCP, `RequestAsync` eines Admin-Clients über MCP |
| `Transport` | `transport` | die Verbindung scheiterte: abgelehnt, geschlossen, ein abgelehnter Handshake, ein vor seinem Ende abgerissener Stream |

`Unique` und `ForeignKey` ergeben sich aus der `Category`, die das Gateway liefert; ohne sie aus den Codes der
Datenbanken (`ErrorCodes.Of(status, dbCode, category)` ist die Regel). `code.Text()` ist der Code, wie ihn die anderen
Clients und `dgw` schreiben.

## Abbruch und Timeout {#cancel}

Ein Abbruch Ihres `CancellationToken` bleibt eine `OperationCanceledException`: Das ist Ihre Entscheidung, kein Fehler
des Gateways. Läuft das `Timeout` der Verbindung ab, wirft der Client eine `GatewayException` mit
`ErrorCode.Timeout`.

```csharp
using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
try
{
    await gw.ExecuteAsync("Orders.include(p => p.details)", null, null, cts.Token);
}
catch (OperationCanceledException) { /* cancelled by us */ }
catch (GatewayException e) when (e.Code == ErrorCode.Timeout) { /* the timeout of the connection */ }
```

## Ein Name, den es nicht gibt {#suggestions}

Eine Abfrage mit einer Entität oder Eigenschaft, die das Schema nicht hat, scheitert mit `Invalid` oder `NotFound`,
und `Suggestions` liefert die nächstliegenden Namen:

```csharp
catch (GatewayException e) when (e.Suggestions.Count > 0)
{
    foreach (var s in e.Suggestions)
        Console.WriteLine($"{s.Name}? did you mean {string.Join(", ", s.DidYouMean ?? [])}");
}
```

## Wiederholungen {#retries}

Der Client wiederholt nichts: Eine Wiederholung ist eine Entscheidung des Programms, denn ein gescheiterter
Schreibvorgang kann ausgeführt worden sein.

| Code | Wiederholen? |
| --- | --- |
| `Unavailable`, `RateLimited`, `Transport` | ja, mit wachsender Wartezeit: das Gateway oder das Netz kommt zurück |
| `Timeout` | ein Lesen ja; ein Schreiben nur, wenn es idempotent ist (ein `UpsertAsync`, ein `MergeAsync`), oder nachdem gelesen wurde, ob es ausgeführt wurde |
| `Conflict` mit `Category` `deadlock`, `serialization` oder `lock_timeout` | ja, die ganze Transaktion oder das ganze Skript erneut |
| `Invalid`, `Unauthorized`, `Forbidden`, `NotFound`, `Unique`, `ForeignKey`, `TooLarge`, `Truncated`, `Unsupported` | nein: dieselbe Anfrage scheitert wieder |

```csharp
async Task<T> WithRetry<T>(Func<Task<T>> call, int attempts = 4)
{
    for (var i = 1; ; i++)
    {
        try { return await call(); }
        catch (GatewayException e) when (i < attempts && e.Code is ErrorCode.Unavailable or ErrorCode.RateLimited or ErrorCode.Transport)
        {
            await Task.Delay(TimeSpan.FromMilliseconds(200 * Math.Pow(2, i)));
        }
    }
}

var products = await WithRetry(() => gw.ExecuteAsync<List<Product>>("Products.sort(p => p.name)"));
```

Mit `Microsoft.Extensions.Http.Resilience` oder Polly kommt dieselbe Regel in eine Policy, die `GatewayException` nach
ihrem `Code` behandelt.

## Fehler des Admin-Clients {#admin}

`AdminClient` wirft dieselbe `GatewayException`. `CommandAsync` macht aus einem gescheiterten Job eine, mit Status und
Meldung des Jobs (`JobError`) und dem Namen des Befehls als `Operation`. Eine abgelaufene Vorschau oder eine geänderte
`lambdaORM.yaml` ist `Conflict` (409): Fordern Sie die Vorschau erneut an.
