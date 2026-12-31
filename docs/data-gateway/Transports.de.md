# Transporte {#transports}

Ein Transport ist ein Zugang zum Gateway: ein Protokoll auf einem eigenen Port. Das Gateway hat fünf, vier für die
Daten und einen für die IDE; jeder lauscht nur, wenn sein Port konfiguriert ist
([Konfiguration](Configuration.md#transports-and-ports)), und jeder erreicht jedes Schema über dessen Route. Öffnen Sie
die, die Ihre Clients brauchen: `http` für Anwendungen, `mcpHttp` für KI-Agenten, `webSocket` für einen Prozess, der eine
einzige Verbindung und Benachrichtigungen möchte, `management` nur dort, wo die [IDE](../ide/index.md) genutzt wird.

| Transport | Was er ist | Routen des Schemas `iot/v1` | Routen des Gateways |
| --- | --- | --- | --- |
| [`http`](Rest.md) | REST API, OpenAPI 3 | `POST /iot/v1/execute`, `GET /iot/v1/entities`, … | `/ping`, `/health`, `/metrics`, `/version`, `/schemas`, `/transports`, `/openapi.json`, `/doc`, `/api-docs` |
| [`mcpHttp`](Mcp.md) | MCP für KI-Agenten | `POST/GET/DELETE /iot/v1/mcp` (Streamable HTTP); `GET /iot/v1/sse` + `POST /iot/v1/messages?sessionId=` (HTTP+SSE) | `GET /status` |
| [`mcpWebSocket`](Mcp.md#mcpwebsocket) | MCP über WebSocket | Upgrade unter `/iot/v1/mcp` | `GET /status`, `/asyncapi`, `/asyncapi.json` |
| [`webSocket`](WebSocket.md) | JSON-RPC-API mit Benachrichtigungen | Verbindung zu `ws://host:port/iot/v1` | Verbindung zur Wurzel: `general.*` und `gateway.schemas`; `/asyncapi`, `/asyncapi.json` |
| [`management`](#management) | die API der [IDE](../ide/index.md) | dieselben wie `http`, für jedes Schema | die von `http` (ohne Swagger) und `/admin/…` |

- `{basePath}` (`transports.<t>.basePath`) steht vor jeder Route: mit `basePath: /data-gateway`
  `/data-gateway/iot/v1/execute` und `/data-gateway/schemas`.
- Mit einem einzigen Schema an der Wurzel haben seine Routen kein Präfix (`/execute`, `/mcp`, `ws://host:port/`).
- Ein Schema, das auf einem Transport nicht bereitgestellt wird (`schemas[].transports`), antwortet dort mit `404`. Ein
  Schema, das nicht `ready` ist, antwortet mit `503` und dem Grund.
- Jeder Transport authentifiziert jede Anfrage (bzw. das WebSocket-Upgrade) mit der effektiven Authentifizierung des
  Schemas ([Sicherheit](Security.md)).
- Noch nicht verfügbar: `server.keepAliveTimeout`, `trustedProxies`, das Rate Limit (`rateLimit`) und die Kompression.
- **Kein Transport beantwortet CORS**: Eine Webanwendung ruft das Gateway aus ihrem eigenen Backend auf, wie
  es die [IDE](../ide/index.md) tut.

## Eine Seite, um jeden auszuprobieren {#pages}

Seit 9.52.0. Im Browser ist die Wurzel eines Transports (`{basePath}/`) eine Seite, um ihn auszuprobieren, mit den darin eingegebenen Zugangsdaten, die in ihrem
Speicher bleiben:

| Transport | Seine Seite |
| --- | --- |
| `http` | Swagger UI, auch die Server-Sent Events |
| `webSocket` | jede Methode mit ihren Parametern, einem Beispiel und ihrer Antwort; und die Benachrichtigungen |
| `mcpHttp`, `mcpWebSocket` | die Tools, Resources und Prompts jedes Schemas, ausgeführt wie von einem Agenten; mit `?transport=sse` über das HTTP+SSE von `mcpHttp` (`legacySse`) |

![Die Seite des WebSocket](images/page-websocket.png)

![Die Seite von MCP](images/page-mcp.png)

Nur für den, der `text/html` akzeptiert: Ein Client oder ein Health Check bekommt dasselbe wie immer. **Im Browser öffnen** der
[IDE](../ide/Connections.md#tools) öffnet sie mit den Zugangsdaten ihrer Verbindung (nie in der URL). Wo der Browser das Gateway nicht über den Host der Verbindung der
IDE und den Port erreicht (Docker, Kubernetes, ein Ingress), gib an, wo jeder Transport zu sehen ist:

```yaml
transports:
  mcpHttp:
    port: 8081
    publicUrl: https://mcp.example.com   # mit seinem Base Path, falls er einen hat
```

## http {#http}

Die REST API: alle Operationen von λORM auf einem Schema (Abfragen, Skripte, das Schema, Stages) sowie die Routen des
Gateways. JSON als Ein- und Ausgabe. Methoden und Beispiele unter [REST API](Rest.md).

```yaml
transports:
  http:
    port: 8080
    basePath: /data-gateway   # optional
    trustedProxies: [ 10.0.0.0/8 ]   # not available yet: the balancer: its X-Forwarded-For gives the client's address
```

- `GET /doc` (und `/api-docs` und `/` im Browser) stellt Swagger UI mit dem OpenAPI-Dokument bereit, dessen
  Server die Routen der Schemas sind. Die Schaltfläche **Authorize** fragt die Zugangsdaten so ab, wie die Schemas
  konfiguriert sind: einen API-Key in seinem Header, ein Bearer-Token oder Benutzer und Passwort. `GET /openapi.json` ist
  das Dokument selbst.
- `/ping`, `/health`, `/metrics`, `/version`, `/schemas`, `/transports` und die Dokumentation benötigen keine
  Zugangsdaten (Kubernetes-Probes, Prometheus, ein Client, der sich zurechtfindet).
- Noch nicht verfügbar: Das Rate Limit (`rateLimit`, standardmäßig 600 Anfragen pro 30 s) gilt für diesen Transport und für
  `mcpHttp`, nach der Adresse des Clients. Hinter einem Load Balancer würden alle Clients dessen Adresse teilen:
  `trustedProxies` listet die Adressen oder Netze (CIDR), deren `X-Forwarded-For` geglaubt wird.
- Noch nicht verfügbar: Eine Antwort geht ab `server.compression.threshold` (8 KB) komprimiert, wenn die Anfrage
  `Accept-Encoding` sendet (`br`, sonst `gzip`); `server.compression.enabled: false` deaktiviert es. Ebenso auf
  `management`.
- `POST /execute` mit `Accept: application/x-ndjson` liest [im Streaming](Rest.md#streaming).
- `GET /transports` nennt die Transporte des Gateways, damit ein Client (oder die IDE) sie finden kann:

```json
[
  { "name": "http", "port": 8080, "basePath": "", "page": "/", "docs": "/openapi.json" },
  { "name": "webSocket", "port": 8083, "basePath": "", "page": "/", "schemaPath": "/{schema}", "docs": "/asyncapi.json" },
  { "name": "mcpHttp", "port": 8081, "basePath": "", "page": "/", "schemaPath": "/{schema}/mcp" }
]
```

## mcpHttp {#mcphttp}

[Model Context Protocol](https://modelcontextprotocol.io) für KI-Agenten: ein Server pro Schema, mit einem Tool pro
Operation. Siehe [MCP](Mcp.md).

```yaml
transports:
  mcpHttp:
    port: 8081
    legacySse: true    # also the older HTTP+SSE transport, for older clients
    stateful: false    # stateless: any replica answers any request (stateful MCP is not available yet)
    trustedProxies: [ 10.0.0.0/8 ]   # not available yet: the balancer, for the rate limit by the client's address
```

| Route | Protokoll | Clients |
| --- | --- | --- |
| `POST/GET/DELETE {basePath}/{schema}/mcp` | Streamable HTTP | Claude Code (`--transport http`), aktuelle Clients |
| `GET {basePath}/{schema}/sse` + `POST {basePath}/{schema}/messages?sessionId=<id>` | HTTP+SSE (veraltet), mit `legacySse: true` | ältere Clients |
| `GET {basePath}/status` | der Zustand, die Schemas und die offenen SSE-Sitzungen | Betrieb |

Die Zugangsdaten werden mit jeder Anfrage gesendet (Streamable HTTP) bzw. im `GET` und in jedem `POST` (SSE). HTTP+SSE
hält eine Sitzung im Speicher: Bei mehreren Replikas ist Session-Affinität erforderlich.

## mcpWebSocket {#mcpwebsocket}

Dieselben MCP-Server über WebSocket. **Es ist kein Standard-MCP-Transport**: Er wird für Clients und Gateways angeboten,
die ihn von sich aus unterstützen; die meisten Clients verwenden `mcpHttp`.

```yaml
transports:
  mcpWebSocket:
    port: 8082
    maxConnections: 100
```

Die Verbindung ist ein Upgrade unter `{basePath}/{schema}/mcp` mit dem Subprotokoll `mcp`, authentifiziert im
Handshake (ohne Zugangsdaten antwortet er mit `401` und schließt). Die Nachrichten sind JSON-RPC 2.0 mit den
MCP-Methoden (`initialize`, `ping`, `tools/list`, `tools/call`, `resources/*`, …). `GET {basePath}/status` und
`GET {basePath}/asyncapi` (das AsyncAPI-Dokument als YAML; `/asyncapi.json` als JSON) sind reines HTTP.

## webSocket {#websocket}

Eine JSON-RPC-2.0-API über eine einzige dauerhafte Verbindung, mit denselben Operationen wie REST, dazu
**Benachrichtigungen**, die REST nicht bieten kann: das Ende einer Ausführung in der Warteschlange und die
Zustandsänderungen des Schemas. Siehe [WebSocket API](WebSocket.md).

```yaml
transports:
  webSocket:
    port: 8083
    maxConnections: 100
```

- Das Upgrade wird mit denselben Headern wie REST authentifiziert. **Ein Browser** kann in einem WebSocket keine Header
  senden: Er bietet die Subprotokolle `lambdaorm` und `lambdaorm.headers.<base64url des JSON der Header>` an (zum
  Beispiel von `{"X-Api-Key":"…"}`), und das Gateway authentifiziert mit diesen Headern. Die Zugangsdaten reisen in der
  Anfrage: außerhalb eines lokalen Rechners `wss://` verwenden. Das MCP über WebSocket nimmt sie genauso an.
- Wird das Schema einer Verbindung entfernt (sein Ordner verschwindet), wird die Verbindung mit dem Code `4404`
  geschlossen.

## management {#management}

Die API der [IDE](../ide/index.md), auf einem eigenen Port, damit eine Bereitstellung ihn weglassen kann: Ein
Produktions-Gateway, dessen Schemas in seinen Volumes mitkommen, wird ohne ihn bereitgestellt, ohne Administration und
ohne IDE.

```yaml
transports:
  management:
    port: 9090
    basePath: ''          # optional
    # authentication: …   # wie bei jedem Transport; sonst die globale (was eine Anmeldung prüft)
    trustedProxies: [ 172.30.0.0/16 ]   # noch nicht verfügbar: die IDE: ihr X-Forwarded-For nennt die Adresse des Browsers
    sessions:
      idleTimeout: 30m    # ohne Anfragen endet eine Sitzung
      maxLifetime: 12h    # nach der Anmeldung endet sie
      maxPerCredential: 0 # 0 = kein Limit; darüber schließt eine Anmeldung die älteste dieser Zugangsdaten
```

- **Die Routen von `http` für jedes Schema**, unabhängig davon, was `orm.schemas[].transports` sagt (Abfragen, Skripte,
  das Schema, Stages, `/whoami`, `/typings`, `/schemas`, `/transports`), mit denselben Bodys und Berechtigungen, sowie
  die [Administration](Admin.md) unter `/admin/…`.
- **Dieselben Zugangsdaten und Berechtigungen** wie die anderen Transporte, aber über eine **Sitzung**: Die
  Zugangsdaten gehen nur in die Anmeldung, und jede andere Anfrage trägt das Token der Sitzung ([unten](#sessions)).
  Direkt gesendete Zugangsdaten werden mit `401 SessionRequiredError` beantwortet; `/health`, `/ping`, `/metrics`,
  `/schemas` und `/transports` brauchen keine. Kein Swagger und kein Rate Limit.
- **Nur in einem internen Netzwerk:** Er schreibt die Schemas und die Variablen der Verbindungen und führt DDL aus. In
  einem Compose ohne `ports:`; in Kubernetes ein interner `Service` ohne Ingress. Die IDE erreicht ihn, und
  veröffentlicht wird die IDE.

### Sitzungen {#sessions}

`management` arbeitet mit Sitzungen, damit bekannt ist, wer es nutzt, und der Zugang entzogen werden kann:

| Methode | Route | Tut | Berechtigung |
| --- | --- | --- | --- |
| `POST` | `/sessions` | die **Anmeldung**: die Zugangsdaten in ihren üblichen Headern → `201 { id, token, credential, permissions, createdAt, idleTimeoutMs, expiresAt }` | beliebige gültige Zugangsdaten |
| `GET` / `DELETE` | `/sessions/current` | die Sitzung des Tokens / die **Abmeldung** | die Sitzung |
| `POST` | `/sessions/current/renew` | setzt die Sitzung mit neuen Zugangsdaten desselben Benutzers fort, in den üblichen Headern (ein beim Anbieter erneuertes JWT) | die Sitzung |
| `PUT` | `/sessions/current/schemas/{schema}` | die Rolle und die Stage, mit denen sie in einem Schema arbeitet, `{ view, stage }` (`{}` vergisst sie), für alles, was die Sitzung von ihm verlangt ([Sicherheit](Security.md#choice)) | eine ihrer Rollen (eine andere, `403`) |
| `GET` | `/sessions` | die Sitzungen desselben Benutzers; mit `?all=true` alle | `all` erfordert `session.admin` |
| `DELETE` | `/sessions/{id}` | widerruft eine Sitzung | die eigene oder `session.admin` |
| `DELETE` | `/sessions?credential={name}` | widerruft alle Sitzungen eines Benutzers (`&except=current`: die anderen schließen) | die eigenen oder `session.admin` |

```sh
# die Anmeldung, mit den Zugangsdaten so, wie jeder Transport sie annimmt
curl -X POST http://data-gateway:9090/sessions -H "X-Api-Key: $MODELER_KEY"
# {"id":"…","token":"…","credential":"modeler","permissions":["schema.admin",…],"createdAt":"…","idleTimeoutMs":1800000,"expiresAt":"…"}

# jede andere Anfrage, mit dem Token
curl http://data-gateway:9090/admin/workspaces -H "X-Data-Gateway-Session: $TOKEN"
curl -X PUT http://data-gateway:9090/sessions/current/schemas/shop -H "X-Data-Gateway-Session: $TOKEN" \
  -H "Content-Type: application/json" -d '{"view": "shop.modeler", "stage": "default"}'
curl -X DELETE http://data-gateway:9090/sessions/current -H "X-Data-Gateway-Session: $TOKEN"   # die Abmeldung
```

- Das Token geht in `X-Data-Gateway-Session`. Nur der Hash des Tokens wird gespeichert, in
  `<orm.workspacePath>/.data-gateway/state.sqlite`, geteilt von den Replikas auf diesem Volume (ohne Workspace-Pfad oder
  mit `sessions.store: memory` im Speicher der Replika).
- Der Body der Anmeldung kann angeben, wer der Client ist (`{ "client": { "app", "version", "kind" } }`), was in den
  Listen angezeigt wird.
- Eine Sitzung endet nach `idleTimeout` ohne Anfragen oder `maxLifetime` nach der Anmeldung: `401 SessionExpiredError`.
  Eine widerrufene antwortet mit `401 SessionRevokedError` und nennt, wer sie wann widerrufen hat.
- Eine aufgelistete Sitzung hat ihre Zugangsdaten, die Adresse und den Client (die IDE, ihre Version, Web oder
  Desktop), wann sie zuletzt genutzt wurde und wann sie endet, ob sie gerade **verbunden** ist und was sie sich ansieht.
  Nie ihr Token.
- **Der WebSocket der Ereignisse**, `ws://…/events`, mit der Sitzung im Upgrade (`X-Data-Gateway-Session` oder, aus
  einem Browser, das Subprotokoll `lambdaorm.session.<token>`): Er sendet `session.revoked` (und schließt mit `4401`),
  `session.expiring` (2 Minuten vor dem Ende ihrer Lebensdauer), `schema.statusChanged` und `workspace.changed`. Eine
  Sitzung mit offenem Socket ist *verbunden*; sie zu widerrufen, in welcher Replika auch immer, schließt ihren Socket.
- Jede Anmeldung, Abmeldung, jeder Ablauf und jeder Widerruf hinterlässt eine [Audit](Security.md#audit)-Zeile.
- Die Daten-Transporte ändern sich nicht: Sie nehmen die Zugangsdaten bei jeder Anfrage entgegen.
