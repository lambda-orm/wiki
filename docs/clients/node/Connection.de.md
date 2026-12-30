# Verbindung {#connection}

`connect(connection?, options?)` öffnet eine Verbindung zu einem Schema eines Gateways und gibt einen
`DataGatewayClient`. Das Schema der Verbindungszeichenfolge wählt den Transport; die Anmeldedaten und der Rest stehen
in den Optionen oder in der Umgebung, nie in der URL.

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('http://localhost:8080/', { apiKey: process.env.GATEWAY_KEY })
console.log(gateway.transportName)   // http
// … die Abfragen
await gateway.close()
```

## Die Verbindungszeichenfolge {#connection-string}

`<scheme>://host[:port][/basePath]/<schema>[?timeout=<ms>&stage=<stage>]`

| Schema | Transport | Port des Gateways |
| --- | --- | --- |
| `http://`, `https://` | REST | `transports.http` |
| `ws://`, `wss://` | JSON-RPC 2.0 über WebSocket | `transports.webSocket` |
| `mcp+http://`, `mcp+https://` | MCP Streamable HTTP | `transports.mcpHttp` |
| `mcp+sse://`, `mcp+sses://` | MCP HTTP+SSE, das alte | `transports.mcpHttp` (mit `legacySse`) |
| `mcp+ws://`, `mcp+wss://` | MCP über WebSocket (nicht standardisiert) | `transports.mcpWebSocket` |

- **Der Pfad** ist die Route des Schemas (`northwind`, `iot/v1`), nach dem `basePath` des Gateways, falls es einen hat.
  Ein Gateway, das ein Schema an seiner Wurzel bedient, nimmt `http://localhost:8080/`. Eine Verbindung zur Wurzel
  eines Gateways mit mehreren Schemas kann trotzdem `general.schemas()`, `general.version()` und `general.health()`
  aufrufen.
- **`?timeout=<ms>`** und **`?stage=<stage>`** sind die einzigen Parameter: jeder andere ist ein Fehler (`unknown
  option of the connection string`). Die Optionen von `connect` haben Vorrang vor ihnen.
- **Anmeldedaten in der URL sind ein Fehler**: `user:password@`, `?apiKey=`, `?token=`, `?password=`… Die
  Verbindungszeichenfolge darf protokolliert oder angezeigt werden; die Anmeldedaten nicht.
- Ohne Verbindungszeichenfolge nimmt `connect()` `DATA_GATEWAY_URL`; ohne beides wirft es einen Fehler.

`parseConnection(connection, options?, env?)` gibt, was `connect` verwenden würde (den Transport, die URL, die Header,
das Timeout, die Stage), ohne zu verbinden: nützlich, um eine Konfiguration in einem Test zu prüfen.

## Einen Transport wählen {#transports}

Die API ist auf jedem Transport dieselbe; was sich ändert, ist, was jeder kann:

| | REST `http://` | WebSocket `ws://` | MCP `mcp+http://`, `mcp+sse://`, `mcp+ws://` |
| --- | --- | --- | --- |
| `execute`, Skripte, benannte Abfragen, Plan, Metadaten, Schema, Stages | ja | ja | ja |
| `stream()` | ja (NDJSON) | ja (`query.stream`) | nein: `unsupported` |
| Interaktive Transaktionen | ja | ja | ja |
| `whoami()`, `typings()`, `queries()` | ja | Gateway ≥ 9.6 | Gateway ≥ 9.6 |
| `general.schemas()`, `files` | ja | ja | nein: `unsupported` |
| Benachrichtigungen, `on()`, `subscribe()` | nein | ja | nein |
| Eine Liste mit mehr als `mcp.maxRows` Zeilen | ganz | ganz | abgeschnitten: der Fehler `truncated` |
| Verbindung | eine Anfrage pro Operation | ein Socket, geöffnet von `connect` | `initialize` von MCP, gesendet von `connect` |

- **REST** ist die Standardwahl: zustandslos, jeder Proxy und Load Balancer versteht es, und `connect` sendet nichts
  (die erste Anfrage ist die erste Operation).
- **WebSocket** hält eine Verbindung: weniger Overhead für viele kleine Abfragen, und seine Transaktion gehört zur
  Verbindung. `connect` öffnet den Socket und schlägt fehl, wenn das Gateway ihn ablehnt.
- **MCP** ist der Transport der KI-Agenten: dieselben Tools, die ein Agent sieht ([MCP](../../data-gateway/Mcp.md)).
  Ein Programm nutzt ihn, wenn das Gateway nur MCP veröffentlicht. Eine bei `mcp.maxRows` abgeschnittene Liste ist
  standardmäßig ein Fehler (siehe `onTruncated`), damit ein Programm nie unvollständige Daten bekommt, ohne es zu
  wissen.

## Die Anmeldedaten {#authentication}

Welche das Gateway annimmt, sagt seine [Authentifizierung](../../data-gateway/Security.md#authentication). Der Client
sendet eine davon:

**Einen API-Schlüssel**, als Header `X-Api-Key` oder den, den `apiKeyHeader` nennt:

```ts
const gateway = await connect('http://localhost:8080/', { apiKey: process.env.GATEWAY_KEY })
const other = await connect('http://localhost:8080/', { apiKey: key, apiKeyHeader: 'X-Shop-Key' })
```

**Ein Token** (ein JWT eines Identitätsanbieters: [JWT / OIDC](../../data-gateway/Security.md#jwt)), als
`Authorization: Bearer <token>`. Eine Funktion gibt es, wenn es gebraucht wird: bei jeder Anfrage von REST und von MCP
über HTTP und beim Öffnen eines WebSockets, sodass ein ablaufendes Token erneuert werden kann. Der Client hat keinen
eigenen OIDC-Ablauf: Die Funktion fragt die Bibliothek des Identitätsanbieters.

```ts
const gateway = await connect('https://gateway.example.com/shop', {
	token: async () => (await idp.getAccessToken()).value   // bei jeder Anfrage gefragt
})
```

**Einen Benutzer und sein Passwort**, als `Authorization: Basic` (ein Gateway mit der Authentifizierung `local` von
`type: basic`). Der Benutzer darf keinen Doppelpunkt haben; ein Benutzer ohne sein Passwort ist ein Fehler. Gibt es
auch ein Token, geht das Token und nicht der Benutzer.

```ts
const gateway = await connect('http://localhost:8080/', { user: 'basic-reader', password: process.env.GATEWAY_PASSWORD })
```

Dasselbe aus der Umgebung, so bleiben sie aus dem Code heraus:

| Option | Umgebung |
| --- | --- |
| — | `DATA_GATEWAY_URL`: die Verbindungszeichenfolge, wenn `connect()` keine bekommt |
| `apiKey` | `DATA_GATEWAY_API_KEY` |
| `token` | `DATA_GATEWAY_TOKEN` |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` |

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

```ts
const gateway = await connect()   // DATA_GATEWAY_URL und DATA_GATEWAY_API_KEY
```

`whoami()` sagt, wer die Anmeldedaten für das Gateway sind: `{ name, permissions, schema, scripts }`.

## Die Optionen {#options}

`ConnectOptions`, alle optional:

| Option | Standard | |
| --- | --- | --- |
| `apiKey` | `DATA_GATEWAY_API_KEY` | der API-Schlüssel |
| `apiKeyHeader` | `X-Api-Key` | der Header des API-Schlüssels, wenn das Gateway einen anderen nutzt |
| `token` | `DATA_GATEWAY_TOKEN` | ein Token oder eine Funktion, die es gibt (`() => string \| Promise<string>`) |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | ein Benutzer des Gateways und sein Passwort (Basic) |
| `headers` | | jeder andere Header jeder Anfrage (und des Handshakes eines WebSockets) |
| `timeout` | `?timeout=` oder 30000 | die Millisekunden, die eine Operation dauern darf, bevor sie mit dem Code `timeout` fehlschlägt |
| `stage` | `?stage=` | die Stage jeder Abfrage, sofern deren Optionen keine andere nennen |
| `onTruncated` | `'error'` | MCP: eine bei `mcp.maxRows` abgeschnittene Liste ist der Fehler `truncated`; `'return'` gibt das abgeschnittene Ergebnis, `{ rows, truncated, … }` |
| `traceparent` | der aktive Span von OpenTelemetry | eine Funktion, die den W3C-Kontext des Traces jeder Anfrage gibt ([der Trace](#trace)) |

Die **Stage** und die **View** (die Rolle des Benutzers) jeder Abfrage stehen auch in ihren Optionen
([Abfragen](Queries.md#options)); eine Stage in `connect` ist der Standard jeder Abfrage, eines Skripts, einer
Transaktion und eines Repositorys.

Das **Timeout** gilt pro Operation: eine Anfrage von REST oder MCP, eine Nachricht eines WebSockets, das Öffnen eines
WebSockets. Bei einem Stream ist es das Warten auf seine ersten Zeilen, nicht auf das ganze Lesen.

## Der Trace {#trace}

`traceparent` ist eine Funktion, die der Client bei jeder Anfrage im Kontext des Aufrufers fragt. Ihr Wert (W3C Trace
Context) geht über HTTP (REST, MCP, der Handshake eines WebSockets) im Header `traceparent` und über einen WebSocket in
`params._meta.traceparent` jeder Nachricht. Das Gateway (≥ 9.6) setzt den Trace fort, und sein Log trägt dessen Trace
ID. Gibt die Funktion nichts oder wirft sie, wird nichts gesendet: Ein Trace lässt nie eine Anfrage fehlschlagen.

**Mit OpenTelemetry wird nichts geschrieben**: Ohne `traceparent` sendet der Client den des aktiven Spans, wenn
`@opentelemetry/api` installiert ist (eine optionale Peer-Dependency, die des SDK der Anwendung), sodass die Spans des
Gateways unter denen der Anwendung liegen. `activeTraceparent()` liefert ihn; eine Funktion, die nichts gibt
(`() => undefined`), sendet keinen.

## Die Adresse von management {#management}

Ein `DataGatewayClient` erreicht die Datenports des Gateways (`http`, `webSocket`, `mcpHttp`). Der Port `management`
(die Workspaces, die `lambdaORM.yaml`, die Befehle von λORM) hat einen eigenen Client mit eigener Sitzung:
`createAdmin('http://localhost:9090')` ([Administration](Admin.md)).

## Lebenszyklus {#lifecycle}

- **Eine Verbindung für die Anwendung**, einmal geöffnet und geteilt: Ein `DataGatewayClient` kann viele Operationen
  gleichzeitig ausführen, auf jedem Transport. Das [erste Programm](index.md#step-by-step) öffnet sie, wenn sie zum
  ersten Mal gebraucht wird.
- **Über `http(s)://` halten die Aufrufe ihre Verbindungen offen** (`node:http`, seit 0.14.0). Über `fetch` gehen sie weiterhin bei einem
  Stream, um einer Weiterleitung zu folgen, mit `NODE_USE_ENV_PROXY`, und wenn das Programm `fetch` oder seinen Dispatcher geändert hat
  (ein Proxy, seine Zertifikate, ein Mock der Tests). Eine Instrumentierung von OpenTelemetry sieht sie als Aufrufe von `http`.
- **`close()`** beendet sie: Es schließt den Socket eines WebSockets und beendet die Sitzung von MCP, wenn der Server
  eine gehalten hat (REST hält nichts). Schließen Sie sie, wenn die Anwendung endet.
- **Ein WebSocket, der sich schließt, wird nicht wieder geöffnet**: Die Operationen schlagen mit dem Code `transport`
  fehl (`the connection was closed`), auch die, die gerade warteten. Die Anwendung verbindet sich neu:

```ts
import { connect, DataGatewayClient, GatewayError } from '@lambdaorm/data-gateway-client-node'

let client: Promise<DataGatewayClient> | undefined

export const gateway = (): Promise<DataGatewayClient> =>
	(client ??= connect('ws://localhost:8083/', { apiKey: process.env.GATEWAY_KEY }).catch(error => { client = undefined; throw error }))

export const execute = async <T>(query: string, data?: unknown): Promise<T> => {
	try {
		return await (await gateway()).execute<T>(query, data)
	} catch (error) {
		if (error instanceof GatewayError && error.code === 'transport') client = undefined   // der nächste Aufruf verbindet neu
		throw error
	}
}
```

- `transportName` sagt den Transport der Verbindung: `http`, `ws`, `mcp+http`, `mcp+sse` oder `mcp+ws`.
