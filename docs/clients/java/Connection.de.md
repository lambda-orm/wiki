# Verbindung {#connection}

Ein `GatewayClient` ist eine Verbindung zu **einem Schema** eines Data Gateways. `GatewayClient.connect(url, options)`
öffnet sie; `close()` beendet sie. Alles andere (Abfragen, Skripte, Transaktionen, das Schema) läuft über sie.

```java
import io.github.lambdaorm.gateway.GatewayClient;
import io.github.lambdaorm.gateway.GatewayOptions;
import java.time.Duration;

GatewayOptions options = GatewayOptions.builder()
	.apiKey(System.getenv("SHOP_API_KEY"))
	.timeout(Duration.ofSeconds(10))
	.build();
try (GatewayClient gw = GatewayClient.connect("http://localhost:8080/northwind", options)) {
	System.out.println(gw.transport());          // http
	System.out.println(gw.general().version());  // VersionInfo[version=9.53.0]
}
```

| | |
| --- | --- |
| `GatewayClient.connect(url, options)` | öffnet eine Verbindung; `options` null ist `GatewayOptions.defaults()` (die Anmeldedaten der Umgebung) |
| `GatewayClient.connect(url)` | dasselbe, mit den Anmeldedaten der Umgebung |
| `GatewayClient.connect(null)` | die URL aus `DATA_GATEWAY_URL` |
| `gw.transport()` | der `Transport` der Verbindung: `HTTP`, `WEBSOCKET`, `MCP_HTTP`, `MCP_SSE`, `MCP_WEBSOCKET` (`text()`: `http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`) |
| `gw.close()` | schließt den Socket oder die MCP-Sitzung; mit `try (…)` |

## Die Verbindungszeichenfolge {#connection-string}

Das Schema der URL wählt den Transport; der Pfad ist die Route des Schemas.

| Verbindungszeichenfolge | Transport des Gateways |
| --- | --- |
| `http://host:8080/northwind`, `https://…` | REST-API (`transports.http`) |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 über WebSocket (`transports.webSocket`), mit Benachrichtigungen |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`transports.mcpHttp`) |
| `mcp+sse://host:8081/northwind`, `mcp+sses://…` | MCP HTTP+SSE, das alte (`transports.mcpHttp` mit `legacySse`) |
| `mcp+ws://host:8082/northwind`, `mcp+wss://…` | MCP über WebSocket (`transports.mcpWebSocket`, kein Standard) |

- **Der Pfad** ist die Route des Schemas (`northwind`, `iot/v1`), nach dem `basePath` des Gateways, falls es einen hat
  (`https://api.example.com/data/iot/v1`). Eine URL ohne Schema (`http://host:8080`) ist die Wurzel des Gateways: was
  `general().schemas()` liest ([Abfragen](Queries.md#gateway)).
- **Ihre Optionen**: `?timeout=<ms>` (die Zeit jeder Operation) und `?stage=<stage>` (der Stage jeder Abfrage). Jede
  andere Option ist ein Fehler.
- **Keine Anmeldedaten in der URL**: `user:password@`, `?apiKey=`, `?token=` (und `key`, `password`, `secret`…) sind
  ein Fehler `INVALID`, der sagt, wohin sie gehören. Die Anmeldedaten gehören in die Optionen oder in die Umgebung.

Das Gateway bedient `http`, `webSocket`, `mcpHttp` (Streamable HTTP, und mit `legacySse` das alte SSE von MCP) und
`mcpWebSocket`; das alte SSE und `mcpWebSocket` seit 9.8. Die Ports sind die seiner Konfiguration ([Transporte](../../data-gateway/Transports.md)).

### Welcher Transport {#which-transport}

Die API ist auf jedem Transport dieselbe; dieselbe Abfrage gibt dasselbe Ergebnis und derselbe Fehler denselben Code.
Was sich ändert:

| | REST (`http`) | WebSocket (`ws`) | MCP (`mcp+http`) |
| --- | --- | --- | --- |
| Wann | der Standard: eine Anfrage pro Operation, jeder Proxy, jede Replika | eine Verbindung für alles; Benachrichtigungen | die Tools des Schemas, wie ein Agent sie sieht |
| `connect` | öffnet nichts: die erste Operation ist die erste Anfrage | öffnet den Socket (ein Handshake mit den Headern) | öffnet die MCP-Sitzung (`initialize`) |
| `stream` | ja (NDJSON) | ja (`query.stream`) | `UNSUPPORTED` |
| `on`, `subscribe` | `UNSUPPORTED` | ja | `UNSUPPORTED` |
| `general().schemas()`, `files()` | ja | ja | `UNSUPPORTED` |
| `whoami`, `queries`, `schema().typings()` | ja | Gateway ≥ 9.6 | Gateway ≥ 9.6 (`queries` listet die Tools `query_<name>`) |
| Eine bei `mcp.maxRows` abgeschnittene Liste | — | — | der Fehler `TRUNCATED`, oder ihre Zeilen mit `truncatedRows()` |
| Kompression | `Accept-Encoding: gzip` (ein Gateway mit `server.compression`) | — | — |

REST fordert seine Antworten mit gzip komprimiert an (das JDK hat kein Brotli) und entpackt sie.

## Anmeldedaten {#credentials}

Das Gateway erkennt den Aufrufer an einem Header ([Authentifizierung](../../data-gateway/Security.md#authentication)).
Der Client nimmt ihn aus den Optionen oder, wenn diese nichts sagen, aus der Umgebung:

| `GatewayOptions.builder()` | Umgebung | Gesendet als |
| --- | --- | --- |
| `.apiKey(key)` | `DATA_GATEWAY_API_KEY` | `X-Api-Key: <key>`, oder der Header von `.apiKeyHeader(name)`, wenn das Gateway einen anderen nutzt |
| `.token(token)` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `.tokenSupplier(() -> …)` | | `Authorization: Bearer <token>`, bei jeder Anfrage (und beim Öffnen eines WebSockets) erfragt |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic …`: ein Benutzer des Gateways und sein Passwort (lokale Authentifizierung vom Typ `basic`) |

Ein Token (fest oder geliefert) hat Vorrang vor Benutzer und Passwort: mit beiden trägt die Anfrage das Token. Ein
Benutzer mit einem Doppelpunkt ist ein Fehler.

**Ein API-Schlüssel** ist die übliche Anmeldung eines Backends:

```java
GatewayOptions.builder().apiKey(System.getenv("SHOP_API_KEY")).build()
```

**Ein Token eines Identitätsanbieters** (JWT, OIDC: [Tokens](../../data-gateway/Security.md#jwt)) läuft ab: Geben Sie
einen Supplier an, der das aktuelle Token liefert, erneuert von Ihrer OAuth-Bibliothek. Er wird im aufrufenden Thread
vor jeder Anfrage gefragt; wirft er, scheitert die Operation mit `TRANSPORT`.

```java
GatewayOptions.builder().tokenSupplier(() -> tokens.current().accessToken()).build()
```

**Ein Benutzer und sein Passwort**:

```java
GatewayOptions.builder().basic("ana", System.getenv("ANA_PASSWORD")).build()
```

## Die Optionen einer Verbindung {#options}

| `GatewayOptions.builder()` | Standard | |
| --- | --- | --- |
| `.apiKey(key)`, `.apiKeyHeader(header)`, `.token(token)`, `.tokenSupplier(supplier)`, `.basic(user, password)` | die Umgebung | die Anmeldedaten (oben) |
| `.header(name, value)` | | ein weiterer Header jeder Anfrage (und des Handshakes eines WebSockets); er kommt nach den Anmeldedaten und kann sie also ersetzen |
| `.timeout(duration)` | `?timeout=` der URL, sonst 30 s (`GatewayOptions.DEFAULT_TIMEOUT`) | wie lange jede Operation dauern darf, bevor sie mit `TIMEOUT` scheitert |
| `.stage(stage)` | `?stage=` der URL, sonst der, den das Gateway wählt | der Stage jeder Abfrage, sofern ihre Optionen keinen anderen nennen |
| `.truncatedRows()` | aus | MCP: eine bei `mcp.maxRows` des Gateways abgeschnittene Liste gibt ihre Zeilen (`{ rows, truncated, … }`) statt des Fehlers `TRUNCATED`. Standardmäßig aus: ein Programm bekommt nie unvollständige Daten, ohne es zu wissen |
| `.traceparent(supplier)` | der aktuelle Span von OpenTelemetry | der Kontext der Trace jeder Anfrage ([unten](#trace)) |
| `.httpClient(client)` | einer der Verbindung, HTTP/1.1 | der `java.net.http.HttpClient` von REST, MCP und den WebSockets: ein Proxy, ein `SSLContext`, ein eigener Executor |
| `.objectMapper(mapper)` | der des Clients, der `java.time` kennt | (0.12.0) ein eigener Mapper von Jackson, um Ihre Klassen zu lesen und zu schreiben |
| `.sharedObjects()` | nur die Records | (0.12.0) ein Objekt, das in mehreren Zeilen steht, ist in allen eines ([Wie die Zeilen ankommen](Queries.md#rows)) |
| `.build()` | | die Optionen |

`GatewayOptions.defaults()` ist `builder().build()`: die Anmeldedaten der Umgebung und sonst nichts.

## Stage, View und Kontext {#stage-view}

Ein Benutzer des Gateways arbeitet mit **einer** seiner Rollen (seiner *View* des Schemas) und einem Stage dieser
Rolle ([Rolle und Stage einer Anfrage](../../data-gateway/Security.md#choice)). Ohne Nachfrage wählt das Gateway sie:
die erste Rolle nach Namen und den ersten Stage dieser Rolle. Um andere zu verlangen:

- **Der Stage**: `GatewayOptions.builder().stage("prod")` für die ganze Verbindung, `?stage=prod` in der URL, oder
  `new QueryOptions().stage("prod")` für eine Abfrage.
- **Die View** (eine `view.role` des Schemas): `new QueryOptions().view("shop.seller")` für eine Abfrage, oder
  `RepositoryOptions.view("shop.seller")` für ein Repository. Eine View, die keine Rolle des Benutzers ist, ändert nichts.
- **Der Kontext**: `new QueryOptions().context(Map.of("locationId", 7))`, die Schlüssel, die das Schema einen Client
  wählen lässt ([Der Kontext](../../data-gateway/Security.md#context)) (Gateway ≥ 9.8).

`gw.whoami()` sagt, welche Rolle und welchen Stage das Gateway gewählt hat und welche die Anmeldedaten wählen dürfen;
`gw.schema().views()` listet die Views, die sie nutzen können ([Abfragen](Queries.md#gateway)).

## Die Trace {#trace}

`traceparent(supplier)` sendet den W3C-Kontext der Trace mit jeder Anfrage: über HTTP im Header `traceparent` (und im
Handshake eines WebSockets), über einen WebSocket in `params._meta.traceparent` jeder Nachricht. Das Gateway (≥ 9.6)
setzt sie fort: sein Log und sein `traceresponse` tragen die Trace-ID. Der Supplier wird im aufrufenden Thread gefragt;
null oder leer sendet nichts, und ein scheiternder Supplier lässt die Anfrage nie scheitern. **Mit OpenTelemetry wird
nichts geschrieben**: Ohne `traceparent(…)` sendet der Client den von `Span.current()`, wenn `opentelemetry-api` im
Class Path ist (eine optionale Abhängigkeit, die der Anwendung), sodass die Spans des Gateways unter denen der Anwendung
liegen. `GatewayOptions.activeTraceparent()` liefert ihn.

## Threads und Lebenszyklus {#lifecycle}

- Ein `GatewayClient` kann sicher aus mehreren Threads genutzt werden. Öffnen Sie einen pro Schema und behalten Sie
  ihn: über REST hält er keine eigene Verbindung (der `HttpClient` verwaltet sie im Pool); über WebSocket und MCP ist es
  ein Socket oder eine Sitzung für alles.
- Die Operationen blockieren, bis das Gateway antwortet oder das Timeout abläuft. Mit virtuellen Threads (Java 21) so
  viele gleichzeitige Aufrufe wie nötig: der WebSocket-Transport sperrt mit `ReentrantLock`, sodass ein wartender
  virtueller Thread seinen Carrier nicht blockiert.
- Die Listener von `on` und `subscribe` laufen im Thread, der den Socket liest: sie dürfen nicht blockieren
  ([Streams](Streams.md#notifications)).
- Über `http://`, ohne Proxy und ohne eigenen `HttpClient`, gehen die Anfragen bis 16 KB über Sockets, die der Client offen hält (seit 0.12.0):
  ein Lesen per Schlüssel braucht etwa die halbe Zeit. Die anderen gehen über `java.net.http`.
- `close()` schließt den Socket oder die MCP-Sitzung (try-with-resources). Eine offene `Transaction` oder ein offener
  `RowStream` sollte vorher geschlossen werden.

## Die Adresse von management {#management}

Der `management`-Port des Gateways (Sitzungen, Workspaces, Befehle, `build`) ist kein Schema: er hat seinen eigenen
Client, `AdminClient`, mit eigener URL (`http://host:9292`) und einer Sitzung ([Administration](Admin.md)).
