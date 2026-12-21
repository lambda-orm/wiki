# Verbindung {#connection}

`Client::connect(connection, options)` verbindet sich mit **einem Schema** eines Data Gateway und liefert einen
`Client`. Jede Operation ist `async`. Ein `Client` lässt sich klonen und aus mehreren Tasks nutzen: Die Klone teilen die
Verbindung.

```rust
use lambdaorm_gateway::{Client, Options};

let gw = Client::connect("http://localhost:8080/northwind", Options::new().api_key(std::env::var("GATEWAY_KEY")?)).await?;
// …
gw.close().await;
```

## Der Verbindungsstring {#connection-string}

Das Schema der URL wählt den Transport:

| Verbindungsstring | Transport | `gw.transport()` |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`transports.http`) | `Transport::Http` (`http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 über WebSocket (`transports.webSocket`), mit Benachrichtigungen | `Transport::WebSocket` (`ws`) |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) | `Transport::McpHttp` (`mcp+http`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, das alte | `Transport::McpSse` (`mcp+sse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP über WebSocket, nicht standardisiert | `Transport::McpWebSocket` (`mcp+ws`) |

`transport.as_str()` (und `Display`) liefern den Namen in Klammern, wie die anderen Clients ihn schreiben.

- Der **Pfad** ist die Route des Schemas (`iot/v1`, nach dem `basePath` des Gateways, falls es einen hat). Eine URL ohne
  Schema (`http://localhost:8080`) ist eine Verbindung zur Wurzel des Gateways: `general().schemas()` listet seine
  Schemas.
- Die URL kann `?timeout=<ms>` und `?stage=<stage>` tragen; jeder andere Parameter ist ein Fehler.
- **Anmeldedaten in der URL sind ein Fehler**: `user:pass@`, `?apiKey=`, `?token=`, `?password=`… Die Anmeldedaten
  gehören in die Optionen oder in die Umgebung.
- `Client::connect("", …)` nimmt die URL aus `DATA_GATEWAY_URL`.

Wie man wählt: **REST** ist der Standard, zustandslos und leicht hinter einen Load Balancer zu stellen; **WebSocket**
hält eine Verbindung für viele kleine Anfragen (und ist der für Benachrichtigungen vorgesehene); **MCP** ist das
Protokoll der KI-Agenten: Der Client spricht es auch, sodass ein Programm dieselben Tools aufrufen kann, die ein Agent
sieht. Jede Operation dieses Abschnitts funktioniert auf allen dreien gleich, außer wo eine Seite etwas anderes sagt
([Transporte](../../data-gateway/Transports.md)).

## Authentifizierung {#authentication}

`Options` ist ein Builder: `Options::new()` und eine Methode pro Option.

| `Options` | Umgebung | Gesendet als |
| --- | --- | --- |
| `.api_key(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>` |
| `.api_key_header(header)` | | der Header des API-Schlüssels, wenn das Gateway einen anderen nutzt |
| `.token(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `.token_fn(\|\| async { … })` | | `Authorization: Bearer <token>`, bei jeder Anfrage abgefragt (und beim Öffnen eines WebSockets) |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic` (ein Gateway mit lokaler Authentifizierung vom Typ `basic`) |

- Eine angegebene Option gewinnt gegen ihre Umgebungsvariable.
- Ein Token (fest oder von `.token_fn`) hat Vorrang vor Benutzer und Passwort: Bei beiden wird `Basic` nicht gesendet.
- Ein Benutzer mit Doppelpunkt (`:`) ist ein Fehler.
- Welche Anmeldedaten das Gateway annimmt und was jede Rolle darf: [Sicherheit](../../data-gateway/Security.md).

```rust
// ein API-Schlüssel in einem anderen Header
let gw = Client::connect("http://localhost:8080/northwind",
    Options::new().api_key(std::env::var("GATEWAY_KEY")?).api_key_header("X-Northwind-Key")).await?;

// ein Benutzer des Gateways und sein Passwort
let gw = Client::connect("https://gw.example.com/northwind",
    Options::new().basic("ana", std::env::var("ANA_PASSWORD")?)).await?;
```

### Tokens eines Identitätsanbieters (JWT / OIDC) {#oidc}

Bei einem Gateway, das die Tokens eines Identitätsanbieters prüft ([JWT / OIDC](../../data-gateway/Security.md#jwt)),
fragt `.token_fn` das Token ab, wenn es gebraucht wird, sodass immer das von der Bibliothek Ihres Anbieters erneuerte
Token gesendet wird. Der Client hat keinen eigenen OIDC-Ablauf: Die Funktion liefert das Token. Sie ist
`Fn() -> Future<Output = Result<String, String>>`, `Send + Sync + 'static`:

```rust
let gw = Client::connect("https://gw.example.com/northwind", Options::new().token_fn(|| async {
    // z. B. das Access Token, das Ihre OIDC-Bibliothek aktuell hält
    std::env::var("TOKEN").map_err(|e| e.to_string())
})).await?;
```

Über WebSocket wird das Token einmal abgefragt, beim Öffnen des Sockets.

## Optionen {#options}

| `Options` | Standard | |
| --- | --- | --- |
| `.timeout(Duration)` | 30 s (`lambdaorm_gateway::DEFAULT_TIMEOUT`) oder `?timeout=<ms>` | wie lange jede Operation dauern darf, bevor sie mit `ErrorCode::Timeout` fehlschlägt |
| `.stage(stage)` | `?stage=` der URL | die Stage jeder Abfrage, sofern ihre Optionen keine andere nennen |
| `.header(name, value)` | | jeder weitere Header, bei jeder Anfrage (und beim Handshake eines WebSockets) |
| `.traceparent(\|\| …)` | der Span von OpenTelemetry (Feature `opentelemetry`) | der W3C-Kontext des Traces jeder Anfrage ([unten](#traceparent)) |
| `.truncated_rows()` | | MCP: Eine bei `mcp.maxRows` abgeschnittene Liste liefert ihre abgeschnittenen Zeilen (`{ rows, truncated, … }`) statt des Fehlers `Truncated` |

### Stage, View und Kontext {#stage-view-context}

Die Stage, die View (die `view.role`, mit der der Benutzer arbeitet) und der Kontext einer Anfrage stehen in den
Optionen jeder Abfrage, `QueryOptions`; die Verbindung gibt nur eine Standard-Stage vor. Ihre Felder sind `Option`s:
die nötigen füllen und den Rest mit `..Default::default()`.

```rust
use lambdaorm_gateway::QueryOptions;

let options = QueryOptions {
    stage: Some("default".into()),
    view: Some("shop.reader".into()),
    context: Some(serde_json::from_value(json!({ "tenant": "north" }))?),
    ..Default::default()
};
let rows = gw.execute("Orders.filter(p => p.customerId == id)", json!({ "id": "ALFKI" }), Some(&options)).await?;
```

- `stage`: `None`, die von `.stage` (oder `?stage=`), sonst die Standard-Stage der Rolle.
- `view`: eine der Views des Schemas, die die Anmeldedaten nutzen dürfen (`gw.schema().views()`); `None`, die erste.
- `context`: nur die Schlüssel, die das Schema den Client wählen lässt ([der Kontext](../../data-gateway/Security.md#context)).

Die Repositories (`RepositoryOptions { stage, view }`) und die Transaktionen (`TransactionOptions { stage, view }`)
nehmen sie auch. Alle Optionen einer Abfrage: [Abfragen](Queries.md#options).

### Der Trace jeder Anfrage {#traceparent}

`.traceparent(|| -> Option<String>)` liefert den W3C-`traceparent` jeder Anfrage: Das Gateway (≥ 9.6) setzt den Trace
fort, und sein Log trägt dessen ID. Über HTTP (REST, MCP) geht er im Header `traceparent` (und im Handshake eines
WebSockets); über einen WebSocket im `params._meta.traceparent` jeder Nachricht. `None`, ein leerer Wert, einer, der
kein gültiger Header ist, oder eine Funktion, die in Panik gerät, senden nichts: Ein Trace lässt nie eine Anfrage
fehlschlagen. Die Funktion nimmt keine Argumente: Lesen Sie darin den aktuellen Span Ihrer Tracing-Bibliothek.

```rust
let options = Options::new().traceparent(|| std::env::var("TRACEPARENT").ok());
```

**Mit OpenTelemetry wird nichts geschrieben** (das Feature `opentelemetry` des Crates, auf `opentelemetry` 0.33): Ohne
`.traceparent` sendet der Client den Span von `opentelemetry::Context::current()` (`active_traceparent()`): den eines
Futures, das mit `.with_context(cx)` läuft, oder den eines aktuell gemachten Spans.

## Die Adresse von management {#management}

Die Verbindung dieser Seite geht zu einem Datenport (`http`, `webSocket`, `mcpHttp`). Die Administration des Gateways
(Workspaces, `lambdaORM.yaml`, `push`, `pull`, `build`…) liegt auf einem anderen Port, `management`, mit eigenen
Sitzungen: Das Modul `admin` verbindet sich mit `AdminClient::new("http://localhost:9090")?` ([Administration](Admin.md)).

## Lebenszyklus {#lifecycle}

- `connect` öffnet den Transport: Bei WebSocket öffnet es den Socket; bei MCP die MCP-Sitzung (`initialize`). Ein
  Fehler dort ist `ErrorCode::Transport` (oder `Unauthorized`).
- `gw.close().await` schließt den Socket oder die MCP-Sitzung. Einmal aufrufen, wenn das Programm endet.
- Ein `Client` (und seine Klone) bedient alle Tasks. Ein WebSocket trägt die Anfragen aller über einen Socket; die
  Listener von `on` und `subscribe` laufen auf dem Task, der ihn liest, und dürfen nicht blockieren.
- Bricht ein WebSocket ab, schlagen seine offenen Operationen mit `ErrorCode::Transport` fehl: neu verbinden.
