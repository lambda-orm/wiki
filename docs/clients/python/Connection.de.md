# Verbindung {#connection}

`connect(connection, …)` verbindet sich mit einem Schema eines Gateways und gibt einen `Client`: einen Context Manager,
der die Verbindung schließt, von mehreren Threads aus nutzbar.

```python
import os
from lambdaorm_gateway import connect

with connect("http://localhost:8080/northwind", api_key=os.environ["GATEWAY_KEY"]) as gw:
    print(gw.general.ping())
```

Ohne Verbindungszeichenfolge nimmt `connect()` `DATA_GATEWAY_URL`. Eine falsche Verbindungszeichenfolge wirft
`ValueError`; eine scheiternde Verbindung (ein WebSocket, der sich nicht öffnet, das `initialize` von MCP)
`GatewayError`.

## Die Verbindungszeichenfolge {#string}

Das Schema der URL wählt den Transport:

| Verbindungszeichenfolge | Transport (`Transport`) | Port des Gateways |
| --- | --- | --- |
| `http://host:8080/northwind`, `https://…` | REST (`Transport.HTTP`) | `transports.http` |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 über WebSocket (`Transport.WEBSOCKET`) | `transports.webSocket` |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP (`Transport.MCP_HTTP`) | `transports.mcpHttp` |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, das alte (`Transport.MCP_SSE`) | `transports.mcpHttp` (mit `legacySse`) |
| `mcp+ws://…`, `mcp+wss://…` | MCP über WebSocket, nicht standardisiert (`Transport.MCP_WEBSOCKET`) | `transports.mcpWebSocket` |

Das Gateway bietet alle fünf an ([Transporte](../../data-gateway/Transports.md)); `mcp+sse` und `mcp+ws` seit 9.8.

- Der Pfad ist die **Route des Schemas** (`northwind`, `iot/v1`, nach einem `basePath`, falls das Gateway einen hat).
  Ein Gateway, das ein Schema an seiner Wurzel anbietet, nimmt `http://localhost:8080/`.
- Die URL kann `?timeout=<ms>` und `?stage=<stage>` tragen. Jede andere Option ist ein Fehler.
- Anmeldedaten in der URL (`user:pass@`, `?apiKey=`, `?token=`) sind ein Fehler: Sie gehören in die Argumente von
  `connect` oder in die Umgebung.

`gw.transport` nennt den Transport einer Verbindung: ein `Transport`, ein `str`-Enum, dessen Wert sein Name ist, wie
ihn die anderen Clients schreiben (`http`, `ws`, `mcp+http`, `mcp+sse`, `mcp+ws`).

## Welcher Transport {#choose}

| | REST | WebSocket | MCP |
| --- | --- | --- | --- |
| Abfragen, Skripte, benannte Abfragen, Prozeduren, das Schema, die Stages | ja | ja | ja |
| [Interaktive Transaktionen](Transactions.md) | ja | ja | ja |
| [Lesen im Streaming](Streams.md) | ja (NDJSON) | ja (`query.stream`) | nein: `UNSUPPORTED` |
| `general.schemas()` | ja | ja | nein |
| Eine große Liste | ganz | ganz | bei `mcp.maxRows` abgeschnitten: `TRUNCATED` |
| Verbindung | eine Anfrage pro Operation | ein Socket für alle Operationen | ein POST von JSON-RPC pro Operation |

REST ist die Standardwahl. WebSocket hält eine Verbindung offen, nützlich für viele kleine Operationen. MCP ist der
Transport der KI-Agenten: Der Client kann ihn nutzen, aber eine Liste wird beim `mcp.maxRows` des Gateways
abgeschnitten (siehe `truncated_rows` unten).

## Die Anmeldedaten {#auth}

| `connect(…)` | Umgebung | Gesendet als |
| --- | --- | --- |
| `api_key=` | `DATA_GATEWAY_API_KEY` | `X-Api-Key`, oder der Header aus `api_key_header=`, wenn das Gateway einen anderen nutzt |
| `token=` | `DATA_GATEWAY_TOKEN` | `Authorization: Bearer <token>` |
| `token_fn=` | | `Authorization: Bearer <token>`: eine Funktion ohne Argumente, die bei jeder Anfrage und beim Öffnen eines WebSockets nach dem Token gefragt wird |
| `basic=(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | `Authorization: Basic`; ein Token hat Vorrang |

Ein übergebenes Argument gewinnt gegen die Umgebung; `api_key=None`, `token=None` oder `basic=None` lassen auch diese
Umgebungsvariable weg. Ein Token (`token` oder `token_fn`) lässt Benutzer und Passwort weg; ein `token_fn` ersetzt
`token`. Ein Benutzer mit Doppelpunkt ist ein Fehler. Wie das Gateway jede Variante prüft:
[Sicherheit](../../data-gateway/Security.md#authentication).

**Ein API-Schlüssel** (ein Schlüssel eines Benutzers des Gateways):

```python
gw = connect("http://localhost:8080/northwind", api_key="backend-demo-key")
```

**Ein Benutzer und sein Passwort** (ein Gateway mit der lokalen Authentifizierung vom Typ `basic`):

```python
gw = connect("http://localhost:8080/northwind", basic=("ana", os.environ["ANA_PASSWORD"]))
```

**Ein Token (JWT)** eines Identity Providers ([JWT](../../data-gateway/Security.md#jwt)). Ein festes mit `token=`;
eines, das abläuft, mit `token_fn=`, vor jeder Anfrage gefragt, sodass es das erneuerte Token liefern kann. Der Client
hat keinen eigenen OIDC-Ablauf: Der Provider ist Ihrer (Authlib, MSAL, google-auth…).

```python
gw = connect("https://gateway.example.com/northwind", token_fn=lambda: tokens.access_token())   # your code
```

## Die anderen Argumente {#options}

| `connect(…)` | Standard | |
| --- | --- | --- |
| `timeout=` | 30 s (`DEFAULT_TIMEOUT`), oder `?timeout=<ms>` | die Sekunden, die jede Operation dauern darf: danach der Code `TIMEOUT` |
| `stage=` | `?stage=` der URL | der Stage jeder Abfrage, außer ihre Optionen nennen einen anderen |
| `headers=` | | jeder weitere Header jeder Anfrage (und des Handshakes eines WebSockets) |
| `traceparent=` | der aktive Span von OpenTelemetry | eine Funktion, die den W3C-Kontext des Traces jeder Anfrage liefert; `""` für keinen |
| `truncated_rows=True` | `False` | MCP: Eine bei `mcp.maxRows` abgeschnittene Liste gibt ihre Zeilen (`{ rows, truncated, … }`) statt des Fehlers `TRUNCATED` |

Die **View** (die Rolle, die die Abfragen sehen) und der **Kontext** gehen mit jeder Abfrage, in ihren Optionen
(`QueryOptions(view=…, context=…)`), oder mit einem Repository oder einer Transaktion: [Abfragen](Queries.md#options)
und [Rolle und Stage](../../data-gateway/Security.md#choice).

### Der Trace {#trace}

Das Gateway (≥ 9.6) setzt den Trace des Aufrufers fort: Sein Log und sein `traceresponse` tragen dieselbe Trace-ID.
Der Client fragt `traceparent()` bei jeder Anfrage ab und sendet ihn über HTTP im Header `traceparent` (REST und MCP,
und der Handshake eines WebSockets) und über einen WebSocket in `params._meta.traceparent` jeder Nachricht. Ein Trace
lässt nie eine Anfrage scheitern. **Mit OpenTelemetry wird nichts geschrieben**: Ohne `traceparent` sendet der Client
den des aktiven Spans, wenn `opentelemetry-api` installiert ist
(`pip install "lambdaorm-data-gateway-client[opentelemetry]"`, oder schon in der Anwendung), sodass die Spans des
Gateways unter denen der Anwendung liegen. `active_traceparent()` liefert ihn; eine Funktion, die `""` gibt, sendet
keinen.

## Die Wurzel des Gateways {#root}

Eine Verbindung ohne die Route eines Schemas (`http://localhost:8080`) erreicht das Gateway selbst:
`general.schemas()` listet seine Schemas und ihren Zustand (REST und WebSocket).

```python
with connect("http://localhost:8080", api_key=key) as root:
    for schema in root.general.schemas():
        print(schema["path"], schema["status"])
```

## Der management-Port {#management}

`Client` geht an die Datenports. Der Port `management` (die API von `dgw` und der IDE) ist ein anderer Client,
`lambdaorm_gateway.admin.AdminClient`, mit eigener Adresse: `AdminClient("http://localhost:9292")`
([Administration](Admin.md)).

## Lebenszyklus {#lifecycle}

- Ein `Client` pro Gateway und Schema, vom ganzen Programm geteilt: Er ist von mehreren Threads aus sicher. Seine
  Operationen blockieren den aufrufenden Thread; aus `asyncio` führen Sie sie mit `asyncio.to_thread` aus.
- Über `http(s)://` bleiben die Verbindungen offen und werden wiederverwendet (seit 0.6.0; REST, MCP und die Administration). Sie gehören dem
  Prozess: bis zu 64 freie pro Host, 30 Sekunden lang. Ein Proxy der Umgebung wird wie bisher genutzt.
- `with connect(…) as gw:` (oder `gw.close()`) schließt den Socket eines WebSockets oder die Sitzung von MCP.
- Über einen WebSocket laufen die Listener von `on` und `subscribe` auf dem Thread, der den Socket liest: Sie dürfen
  nicht blockieren ([Streams und Dateien](Streams.md#notifications)).
- Der Client wiederholt nichts: Eine fehlgeschlagene Operation wirft einen `GatewayError` ([Fehler](Errors.md#retries)).
