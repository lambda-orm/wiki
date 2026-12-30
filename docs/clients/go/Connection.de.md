# Verbindung {#connection}

`gateway.Connect(ctx, connection, options...)` verbindet sich mit **einem Schema** eines Data Gateway und liefert einen
`*Client`. Der `ctx` begrenzt nur das Öffnen; jede Operation nimmt ihren eigenen `context.Context`. Ein `*Client` ist
für die gleichzeitige Nutzung sicher: einen öffnen und teilen.

```go
gw, err := gateway.Connect(ctx, "http://localhost:8080/northwind", gateway.WithAPIKey(os.Getenv("GATEWAY_KEY")))
if err != nil {
	return err
}
defer gw.Close()
```

## Der Verbindungsstring {#connection-string}

Das Schema der URL wählt den Transport:

| Verbindungsstring | Transport | `gw.Transport()` |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`transports.http`) | `gateway.TransportHTTP` (`http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 über WebSocket (`transports.webSocket`), mit Benachrichtigungen | `gateway.TransportWebSocket` (`ws`) |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) | `gateway.TransportMCPHTTP` (`mcp+http`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, das alte | `gateway.TransportMCPSSE` (`mcp+sse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP über WebSocket, nicht standardisiert | `gateway.TransportMCPWebSocket` (`mcp+ws`) |

- Der **Pfad** ist die Route des Schemas (`iot/v1`, nach dem `basePath` des Gateways, falls es einen hat). Eine URL ohne
  Schema (`http://localhost:8080`) ist eine Verbindung zur Wurzel des Gateways: `General.Schemas` listet seine Schemas.
- Die URL kann `?timeout=<ms>` und `?stage=<stage>` tragen; jeder andere Parameter ist ein Fehler.
- **Anmeldedaten in der URL sind ein Fehler**: `user:pass@`, `?apiKey=`, `?token=`, `?password=`… Die Anmeldedaten
  gehören in die Optionen oder in die Umgebung.
- `Connect(ctx, "")` nimmt die URL aus `DATA_GATEWAY_URL`.

Wie man wählt: **REST** ist der Standard, zustandslos und leicht hinter einen Load Balancer zu stellen; **WebSocket**
hält eine Verbindung für viele kleine Anfragen (und ist der für Benachrichtigungen vorgesehene); **MCP**
ist das Protokoll der KI-Agenten: Der Client spricht es auch, sodass ein Programm dieselben Tools aufrufen kann, die ein
Agent sieht. Jede Operation dieses Abschnitts funktioniert auf allen dreien gleich, außer wo eine Seite etwas anderes
sagt ([Transporte](../../data-gateway/Transports.md)).

## Authentifizierung {#authentication}

| Option | Umgebung | Gesendet als |
| --- | --- | --- |
| `WithAPIKey(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>` |
| `WithAPIKeyHeader(header)` | | der Header des API-Schlüssels, wenn das Gateway einen anderen nutzt |
| `WithToken(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `WithTokenFunc(f)` | | `Authorization: Bearer <f(ctx)>`, bei jeder Anfrage abgefragt (und beim Öffnen eines WebSockets) |
| `WithBasic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic` (ein Gateway mit lokaler Authentifizierung vom Typ `basic`) |

- Eine angegebene Option gewinnt gegen ihre Umgebungsvariable.
- Ein Token (fest oder von `WithTokenFunc`) hat Vorrang vor Benutzer und Passwort: Bei beiden wird `Basic` nicht
  gesendet.
- Ein Benutzer mit Doppelpunkt (`:`) ist ein Fehler.
- Welche Anmeldedaten das Gateway annimmt und was jede Rolle darf: [Sicherheit](../../data-gateway/Security.md).

```go
// ein API-Schlüssel in einem anderen Header
gw, err := gateway.Connect(ctx, "http://localhost:8080/northwind",
	gateway.WithAPIKey(os.Getenv("GATEWAY_KEY")), gateway.WithAPIKeyHeader("X-Northwind-Key"))

// ein Benutzer des Gateways und sein Passwort
gw, err := gateway.Connect(ctx, "https://gw.example.com/northwind", gateway.WithBasic("ana", os.Getenv("ANA_PASSWORD")))
```

### Tokens eines Identitätsanbieters (JWT / OIDC) {#oidc}

Bei einem Gateway, das die Tokens eines Identitätsanbieters prüft ([JWT / OIDC](../../data-gateway/Security.md#jwt)),
fragt `WithTokenFunc` das Token ab, wenn es gebraucht wird, sodass immer das von der Bibliothek Ihres Anbieters
erneuerte Token gesendet wird. Der Client hat keinen eigenen OIDC-Ablauf: Die Funktion liefert das Token.

```go
gw, err := gateway.Connect(ctx, "https://gw.example.com/northwind",
	gateway.WithTokenFunc(func(ctx context.Context) (string, error) {
		token, err := tokenSource.Token() // z. B. eine oauth2.TokenSource Ihres Anbieters
		if err != nil {
			return "", err
		}
		return token.AccessToken, nil
	}))
```

Über WebSocket wird das Token einmal abgefragt, beim Öffnen des Sockets.

## Optionen {#options}

| Option | Standard | |
| --- | --- | --- |
| `WithTimeout(d)` | 30 s (`gateway.DefaultTimeout`) oder `?timeout=<ms>` | wie lange jede Operation dauern darf, bevor sie mit dem Code `timeout` fehlschlägt; der `ctx` des Aufrufs kann sie vorher beenden |
| `WithStage(stage)` | `?stage=` der URL | die Stage jeder Abfrage, sofern ihre Optionen keine andere nennen |
| `WithHeader(name, value)` | | jeder weitere Header, bei jeder Anfrage (und beim Handshake eines WebSockets) |
| `WithTraceparent(f)` | der Span von OpenTelemetry im `ctx` | der W3C-Kontext des Traces jeder Anfrage ([unten](#traceparent)) |
| `WithTruncatedRows()` | | MCP: Eine bei `mcp.maxRows` abgeschnittene Liste liefert ihre abgeschnittenen Zeilen (`{ rows, truncated, … }`) statt des Fehlers `truncated` |
| `WithHTTPClient(client)` | einer, den alle Verbindungen teilen | (0.14.0) ein `http.Client` des Programms: sein Proxy, seine Zertifikate oder sein Pool. Sein `Timeout` gilt für die ganze Antwort, auch eines Streams: `WithTimeout` nutzen |

### Stage, View und Kontext {#stage-view-context}

Die Stage, die View (die `view.role`, mit der der Benutzer arbeitet) und der Kontext einer Anfrage stehen in den
Optionen jeder Abfrage, `*gateway.QueryOptions`; die Verbindung gibt nur eine Standard-Stage vor.

```go
rows, err := gw.Execute(ctx, "Orders.filter(p => p.customerId == id)", map[string]any{"id": "ALFKI"},
	&gateway.QueryOptions{Stage: "default", View: "shop.reader", Context: map[string]any{"tenant": "north"}})
```

- `Stage`: leer, die von `WithStage` (oder `?stage=`), sonst die Standard-Stage der Rolle.
- `View`: eine der Views des Schemas, die die Anmeldedaten nutzen dürfen (`gw.Schema.Views(ctx)`); leer, die erste.
- `Context`: nur die Schlüssel, die das Schema den Client wählen lässt ([der Kontext](../../data-gateway/Security.md#context)).

Die Repositories (`RepositoryOptions{Stage, View}`) und die Transaktionen (`TransactionOptions{Stage, View}`) nehmen sie
auch. Alle Optionen einer Abfrage: [Abfragen](Queries.md#options).

### Der Trace jeder Anfrage {#traceparent}

`WithTraceparent(func(ctx context.Context) string)` liefert den W3C-`traceparent` jeder Anfrage, gelesen aus dem `ctx`
der Operation; das Gateway (≥ 9.6) setzt den Trace fort, und sein Log und sein `traceresponse` tragen dessen ID. Über
HTTP (REST, MCP) geht er im Header `traceparent`; über einen WebSocket im `params._meta.traceparent` jeder Nachricht.
`""` heißt keiner, und ein Trace lässt nie eine Anfrage fehlschlagen. **Mit OpenTelemetry wird nichts geschrieben**:
Ohne `WithTraceparent` sendet der Client den Span von OpenTelemetry im `ctx` jeder Operation
(`gateway.ActiveTraceparent(ctx)`), sodass die Spans des Gateways unter denen der Anwendung liegen: Übergeben Sie den
`ctx` des Spans.

## Die Adresse von management {#management}

Die Verbindung dieser Seite geht zu einem Datenport (`http`, `webSocket`, `mcpHttp`). Die Administration des Gateways
(Workspaces, `lambdaORM.yaml`, `push`, `pull`, `build`…) liegt auf einem anderen Port, `management`, mit eigenen
Sitzungen: Das Paket `admin` verbindet sich mit `admin.New("http://localhost:9090")` ([Administration](Admin.md)).

## Lebenszyklus {#lifecycle}

- `Connect` öffnet den Transport: Bei REST prüft es nur die URL; bei WebSocket öffnet es den Socket; bei MCP öffnet es
  die MCP-Sitzung (`initialize`). Ein Fehler dort ist der Code `transport` (oder `unauthorized`).
- `gw.Close()` schließt den Socket oder die MCP-Sitzung. Einmal aufrufen, wenn das Programm endet (`defer gw.Close()`).
- Ein `*Client` bedient alle Goroutinen. Ein WebSocket trägt die Anfragen aller über einen Socket; die Listener von
  `On` und `Subscribe` laufen auf der Goroutine, die ihn liest, und dürfen nicht blockieren.
- Über `http(s)://` hält er bis zu 256 freie Verbindungen pro Gateway (seit 0.14.0), sodass viele gleichzeitige Aufrufe sie wiederverwenden.
- Bricht ein WebSocket ab, schlagen seine offenen Operationen mit dem Code `transport` fehl: neu verbinden.
