# Verbindung {#connection}

`GatewayClient.ConnectAsync(connection, options, cancel)` verbindet sich mit einem Schema eines Gateways und gibt einen
`GatewayClient`: von mehreren Threads aus nutzbar, geschlossen mit `await using` (`DisposeAsync`).

```csharp
using LambdaOrm.DataGateway;

await using var gw = await GatewayClient.ConnectAsync("http://localhost:8080/northwind",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("GATEWAY_KEY") });
```

Mit `null` als Verbindungszeichenfolge nimmt der Client `DATA_GATEWAY_URL`; ohne beides schlägt `ConnectAsync` mit
`ErrorCode.Invalid` fehl.

## Die Verbindungszeichenfolge {#string}

Das Schema der URL wählt den Transport:

| Verbindungszeichenfolge | Transport (`Transport`) | Port des Gateways |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`Transport.Http`) | `transports.http` |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 über WebSocket (`Transport.WebSocket`) | `transports.webSocket` |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`Transport.McpHttp`) | `transports.mcpHttp` |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, das alte (`Transport.McpSse`) | des Node-Gateways |
| `mcp+ws://…`, `mcp+wss://…` | MCP über WebSocket, nicht standardisiert (`Transport.McpWebSocket`) | des Node-Gateways |

Das Gateway in Rust bietet REST, WebSocket und MCP Streamable HTTP an ([Transporte](../../data-gateway/Transports.md));
`mcp+sse` und `mcp+ws` sind für ein Node-Gateway.

- Der Pfad ist die **Route des Schemas** (`northwind`, `iot/v1`, nach einem `basePath`, falls das Gateway einen hat).
  Ein Gateway, das ein Schema an seiner Wurzel anbietet, nimmt `http://localhost:8080/`.
- Die URL kann `?timeout=<ms>` und `?stage=<stage>` tragen. Jede andere Option ist ein Fehler.
- Anmeldedaten in der URL (`user:pass@`, `?apiKey=`, `?token=`) sind ein Fehler: Sie gehören in die Optionen oder in
  die Umgebung.

`gw.Transport` nennt den Transport einer Verbindung; `gw.Transport.Text()` gibt seinen Namen so, wie ihn die anderen
Clients schreiben (`http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`).

## Welcher Transport {#choose}

| | REST | WebSocket | MCP |
| --- | --- | --- | --- |
| Abfragen, Skripte, benannte Abfragen, das Schema, die Stages | ja | ja | ja |
| [Interaktive Transaktionen](Transactions.md) | ja | ja | ja |
| [Lesen im Streaming](Streams.md) | ja (NDJSON) | ja (`query.stream`) | nein: `Unsupported` |
| `General.SchemasAsync()` | ja | ja | nein |
| Eine große Liste | ganz | ganz | bei `mcp.maxRows` abgeschnitten: `Truncated` |
| Verbindung | eine Anfrage pro Operation | ein Socket für alle Operationen | ein POST von JSON-RPC pro Operation |

REST ist die Standardwahl. WebSocket hält eine Verbindung offen, nützlich für viele kleine Operationen. MCP ist der
Transport der KI-Agenten: Der Client kann ihn nutzen, aber eine Liste wird beim `mcp.maxRows` des Gateways
abgeschnitten (siehe `TruncatedRows` unten).

## Die Anmeldedaten {#auth}

| `GatewayOptions` | Umgebung | Gesendet als |
| --- | --- | --- |
| `ApiKey` | `DATA_GATEWAY_API_KEY` | `X-Api-Key`, oder der Header aus `ApiKeyHeader`, wenn das Gateway einen anderen nutzt |
| `Token` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `TokenProvider` | | `Authorization: Bearer <token>`, bei jeder Anfrage und beim Öffnen eines WebSockets abgefragt |
| `User`, `Password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic`; ein Token hat Vorrang |

Die Optionen gewinnen gegen die Umgebung. Ein Token (`Token` oder `TokenProvider`) lässt `User` und `Password` weg;
ein `TokenProvider` ersetzt `Token`. Ein Benutzer mit Doppelpunkt ist ein Fehler. Wie das Gateway jede Variante prüft:
[Sicherheit](../../data-gateway/Security.md#authentication).

**Ein API-Schlüssel** (ein Schlüssel eines Benutzers des Gateways):

```csharp
await using var gw = await GatewayClient.ConnectAsync("http://localhost:8080/northwind",
    new GatewayOptions { ApiKey = "backend-demo-key" });
```

**Ein Benutzer und sein Passwort** (ein Gateway mit der lokalen Authentifizierung vom Typ `basic`):

```csharp
var options = new GatewayOptions { User = "ana", Password = Environment.GetEnvironmentVariable("ANA_PASSWORD") };
```

**Ein Token (JWT)** eines Identity Providers ([JWT](../../data-gateway/Security.md#jwt)). Ein festes mit `Token`; eines,
das abläuft, mit `TokenProvider`, einem `Func<CancellationToken, Task<string>>`, das der Client vor jeder Anfrage
fragt, sodass es das erneuerte Token liefern kann. Der Client hat keinen eigenen OIDC-Ablauf: Der Provider ist Ihrer
(MSAL, IdentityModel…).

```csharp
var options = new GatewayOptions
{
    TokenProvider = async cancel => await tokens.GetAccessTokenAsync(cancel),   // your code
};
```

## Die anderen Optionen {#options}

| `GatewayOptions` | Standard | |
| --- | --- | --- |
| `Timeout` | 30 s, oder `?timeout=<ms>` | wie lange jede Operation dauern darf: danach `ErrorCode.Timeout` |
| `Stage` | `?stage=` der URL | der Stage jeder Abfrage, außer ihre Optionen nennen einen anderen |
| `Headers` | | jeder weitere Header jeder Anfrage (und des Handshakes eines WebSockets) |
| `Traceparent` | | ein `Func<string?>`: der W3C-Kontext des Traces jeder Anfrage |
| `TruncatedRows` | `false` | MCP: Eine bei `mcp.maxRows` abgeschnittene Liste gibt ihre Zeilen statt des Fehlers `Truncated` |
| `HttpClient` | einer der Verbindung | der `HttpClient` von REST und MCP über HTTP |

`GatewayOptions.DefaultTimeout` sind die 30 s. Jede Operation nimmt außerdem ein `CancellationToken`: Ein Abbruch
Ihrerseits beendet sie vor dem Timeout und bleibt eine `OperationCanceledException`.

Die **View** (die Rolle, die die Abfragen sehen) und der **Kontext** gehen mit jeder Abfrage, in ihren `QueryOptions`
(`View`, `Context`), oder mit einem Repository oder einer Transaktion: [Abfragen](Queries.md#options) und
[Rolle und Stage](../../data-gateway/Security.md#choice).

### Der Trace {#trace}

Das Gateway (≥ 9.6) setzt den Trace des Aufrufers fort: Sein Log und sein `traceresponse` tragen dieselbe Trace-ID.
Der Client fragt `Traceparent` bei jeder Anfrage ab und sendet ihn über HTTP im Header `traceparent` (REST und MCP,
und der Handshake eines WebSockets) und über einen WebSocket in `params._meta.traceparent` jeder Nachricht. Null, leer
oder eine Ausnahme senden nichts: Ein Trace lässt nie eine Anfrage scheitern. Mit `System.Diagnostics.Activity`
(OpenTelemetry .NET baut darauf auf) braucht es keine Abhängigkeit:

```csharp
using System.Diagnostics;

var options = new GatewayOptions
{
    Traceparent = () => Activity.Current is { IdFormat: ActivityIdFormat.W3C } a ? a.Id : null,
};
```

### Ein eigener HttpClient {#httpclient}

Standardmäßig erzeugt der Client einen `HttpClient`, der seine Antworten komprimiert anfordert (`gzip`, `br`) und sie
entpackt: Ein Gateway, das komprimiert (das Node-Gateway mit `server.compression`; das Gateway in Rust noch nicht),
schickt ein großes Ergebnis um ein Vielfaches kleiner. Ein in `HttpClient` übergebener wird so genutzt, wie er ist
(setzen Sie sein `AutomaticDecompression`, wenn Sie dasselbe wollen), zum Beispiel einer aus `IHttpClientFactory`:

```csharp
var options = new GatewayOptions { ApiKey = key, HttpClient = factory.CreateClient("gateway") };
```

## Die Wurzel des Gateways {#root}

Eine Verbindung ohne die Route eines Schemas (`http://localhost:8080`) erreicht das Gateway selbst:
`General.SchemasAsync()` listet seine Schemas und ihren Zustand (REST und WebSocket).

```csharp
await using var root = await GatewayClient.ConnectAsync("http://localhost:8080", new GatewayOptions { ApiKey = key });
foreach (var s in await root.General.SchemasAsync()) Console.WriteLine($"{s.Path} {s.Status}");
```

## Der management-Port {#management}

`GatewayClient` geht an die Datenports. Der Port `management` (die API von `dgw` und der IDE) ist ein anderer Client,
`AdminClient`, mit eigener Adresse: `new AdminClient("http://localhost:9292")` ([Administration](Admin.md)).

## Lebenszyklus {#lifecycle}

- Ein `GatewayClient` pro Gateway und Schema, von der ganzen Anwendung geteilt (als Singleton registrieren): Er ist
  von mehreren Threads aus sicher.
- `await using` (oder `DisposeAsync()`) schließt den Socket eines WebSockets oder die Sitzung von MCP.
- Über einen WebSocket laufen die Listener von `On` und `SubscribeAsync` auf dem Thread, der den Socket liest: Sie
  dürfen nicht blockieren ([Streams und Dateien](Streams.md#notifications)).
- Der Client wiederholt nichts: Eine fehlgeschlagene Operation wirft eine `GatewayException` ([Fehler](Errors.md#retries)).
