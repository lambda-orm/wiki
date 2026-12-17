# MCP {#mcp}

!!! tip "KI-Agenten"
    Wie man einen Agenten verbindet, alle Tools, die Rollen und Benutzer der Agenten und die Sitzungen: [KI-Agenten](../ai/index.md).

Das Gateway ist ein [Model Context Protocol](https://modelcontextprotocol.io)-Server, sodass KI-Agenten (Claude Code und
jeder MCP-Client) die Domäne erkunden und die Daten mit der Sprache von λORM abfragen können. Es gibt **einen MCP-Server
pro Schema** (`/iot/v1/mcp`): Seine Tools beschreiben die Domäne dieses Schemas, und jede Version wird im Client als
eigener Server registriert (`iot-v1`, `iot-v2`).

```sh
claude mcp add --transport http iot-v1 http://localhost:8081/iot/v1/mcp --header "X-Api-Key: $KEY"
```

Mit einem einzigen Schema an der Wurzel: `http://localhost:8081/mcp`.

## Tools {#tools}

Ein Tool pro Operation des Schemas, **Schreibvorgänge eingeschlossen**: Ein Agent kann tun, was eine Anwendung tut,
**sofern seine Zugangsdaten es erlauben**. Die Beschreibungen und Eingabeschemas werden beim Start des Schemas generiert
und enthalten seine Domäne (Entitäten, Eigenschaften, Beziehungen, Enums), sodass das Modell ohne vorherigen Aufruf weiß,
was es abfragen kann.

| Tool | Argumente | REST-Entsprechung | Berechtigung | Hinweis |
| --- | --- | --- | --- | --- |
| `orm_execute` | `query`, `data?`, `options?` | `POST /execute` | `read` (Selects) oder `write`, pro Entität | nur lesend mit `read`; destruktiv mit `write` |
| `orm_execute_script` | `script`, `data?`, `options?` | `POST /script` | `script` | destruktiv |
| `orm_execute_queued` | `topic`, `query`, `data?`, `chunk?`, `options?` | `POST /execute-queued` | `queue` | destruktiv |
| `orm_plan` | `query`, `options?` | `POST /plan` | `read` | nur lesend |
| `orm_metadata` | `query` | `POST /metadata` | `metadata.read` | nur lesend |
| `orm_model` | `query` | `POST /model` | `read` | nur lesend |
| `orm_parameters` | `query` | `POST /parameters` | `read` | nur lesend |
| `orm_constraints` | `query` | `POST /constraints` | `read` | nur lesend |
| `query_[<namespace>__]<query>` (4.1.0) | die Parameter der Abfrage | `POST /queries/{name}` | `read` (oder `write`, wenn sie schreibt) | nur lesend oder destruktiv |
| `schema_get` | — | `GET /schema` | `read` | nur lesend |
| `schema_version` | — | `GET /schema/version` | `read` | nur lesend |
| `schema_domain` | — | `GET /domain` | `read` | nur lesend |
| `schema_entities` | `entity?` | `GET /entities[/{entity}]` | `read` | nur lesend |
| `schema_enums` | `enum?` | `GET /enums[/{enum}]` | `read` | nur lesend |
| `schema_sources` | `source?` | `GET /sources[/{source}]` | `read` | nur lesend |
| `schema_mappings` | `mapping?`, `entity?` | `GET /mappings…` | `read` | nur lesend |
| `schema_views` | — | `GET /views` | `read` | nur lesend |
| `schema_stages` | `stage?` | `GET /stages[/{stage}]` | `read` | nur lesend |
| `schema_search` | `text` | `GET /search?q=` | `read` | nur lesend |
| `schema_describe` | `entities` | `GET /describe?entities=` | `read` | nur lesend |
| `stage_exists` | `stage` | `GET /stages/{stage}/exists` | `read` | nur lesend |
| `stage_export` | `stage` | `GET /stages/{stage}/export` | `stage.export` | nur lesend |
| `stage_import` | `stage`, `data` | `POST /stages/{stage}/import` | `stage.import` | destruktiv |
| `gateway_version` | — | `GET /version` | `read` | nur lesend |
| `gateway_health` | — | `GET /health` | `read` | nur lesend |
| `admin_schema_get` | — | `GET /admin/workspaces/{route}/schema` | `config.read` | nur lesend |
| `admin_schema_validate` | `text` | `POST /admin/validate` | `config.read` | nur lesend |
| `admin_stage_fetch` | `stage?` | `fetch` | `config.read` | nur lesend |

Die Tools `admin_*` sind die des MCP von `management` ([Tools](../ai/Tools.md#management)); die Arbeits-Tools eines Schemas (Workbench, Modell, Projekte, Befehle) stehen unter [Tools](../ai/Tools.md).

- **`tools/list` zeigt einem Benutzer nur die Tools, die er verwenden darf.** Ohne `script` erscheint
  `orm_execute_script` nicht; wenn seine Rolle nichts schreibt, wird `orm_execute` als „read-only queries with this credential“ beschrieben.
- Die Hinweise (`readOnlyHint`, `destructiveHint`) blockieren nichts: Sie teilen dem Client mit, welche Tools Daten
  ändern, damit er eine Bestätigung anfordern kann. Was blockiert, sind die [Rolle und ihre Aktionen](Security.md#permissions).
- Es gelten dieselben Regeln wie bei REST: `orm_execute_script` schlägt fehl, wenn Skripte deaktiviert sind;
  `orm_execute_queued`, wenn das Schema keine Warteschlange hat.
- `mcp.tools.include` / `exclude` (global oder pro Schema) schränken die Liste weiter ein, zum Beispiel
  `exclude: [ orm_execute_script, stage_import ]` (oder `query_[<namespace>__]<query>`).
- Die Beschreibungen und die Ressourcen tragen die Domäne **der [Rolle](Security.md#views) des Aufrufers** (4.1.0 seine
  View, 6.0.0 seine Rolle von λORM): einem Agenten wird nichts von dem mitgeteilt, was er nicht sehen kann.
- `options` von `orm_execute` und `orm_plan` sind die von REST: `includeNull` und `includeEmpty` (6.0.0) behalten die
  Eigenschaften, die `null`, `""` oder `[]` sind ([REST](Rest.md#execute)); `view` und `context` wie in
  [Sicherheit](Security.md#choice).

### Benannte Abfragen und kuratierte Tools {#named-queries}

Seit data-gateway 4.1.0. Jede [benannte Abfrage](Rest.md#named-queries) des Schemas ist ein Tool
`query_[<namespace>__]<query>`: ihre Beschreibung, ihre Parameter als typisierte Argumente und was sie zurückgibt. Ein
Agent ruft eine kuratierte Abfrage auf, statt selbst eine zu schreiben.

- **Der Name des Tools** ist der, den die Signatur der Abfrage nennt, sein Punkt als `__` (ein Tool-Name hat keinen
  Punkt): `Northwind.customersOf` ist `query_Northwind__customersOf`, und ein globales `customersOf` ist
  `query_customersOf` (8.0.0, λORM 7; in 7.x `query_<project>__<query>`).
- Die Skripte der Projekte (`type: script`) sind noch keine Tools.

```yaml
mcp:
  freeQueries: false      # without orm_execute, orm_execute_script, orm_execute_queued nor orm_plan
orm:
  schemas:
    - path: shop
      mcp: { freeQueries: false }                         # or per schema
      queries:
        Northwind.customersOf: { maxRows: 100, timeout: 5s }  # the limits of a query
```

Mit `freeQueries: false` hat ein Agent nur die benannten Abfragen und die Tools des Schemas (`schema_*`): Was er
ausführen kann, ist das, was das Schema deklariert. Die Tools werden in der Rolle des Aufrufers aufgelistet, und eine
Abfrage, die schreibt, nur für eine Rolle, die schreibt.

### Große Schemas {#large-schemas}

Passt die Domäne nicht in die Beschreibung von `orm_execute` (Ilusors Cloud: 192 Entitäten, 389 KB als JSON), nennt
die Beschreibung die Namen der Entitäten und verweist auf zwei Tools, damit das Modell nur liest, was es braucht:

- `schema_search { text }`: die Entitäten, Eigenschaften und Beziehungen, deren Name den Text enthält, je eine Zeile
  (`Products.cat` → `Products.categoryId: integer`, `Products.category → Categories`); ohne Treffer die
  nächstliegenden Namen (`Prodcts` → `products`, `Products`, `product`).
- `schema_describe { entities }`: bis zu 30 Entitäten in je zwei Zeilen, ihre Eigenschaften und Beziehungen; ein
  unbekannter Name kommt in `notFound` mit den nächstliegenden.

## Ergebnisse und Fehler {#results-and-errors}

- Ein Ergebnis ist `{ content: [{ type: "text", text: <JSON> }] }`, bei kleinen Ergebnissen zusätzlich mit
  `structuredContent`.
- **Zeilenlimit (`mcp.maxRows`, Standard 500).** Wenn `orm_execute` oder `orm_execute_script` eine längere Liste
  liefern, wird sie abgeschnitten, und dem Modell wird mitgeteilt, wie es weniger anfordern kann:

  ```json
  { "rows": [ "…500 rows…" ], "truncated": true, "returned": 500, "total": 18234,
    "hint": "The result was cut to 500 rows. Use .page(1, 500) (or a smaller page), aggregate with map/count, or filter the query more." }
  ```

  **Seit 8.2.0** liest `orm_execute` eine Lesung im Streaming und hört bei `mcp.maxRows + 1` Zeilen auf, ohne den Rest
  zu lesen: `total` ist dann, was es gelesen hat, mit `atLeast: true` (das Ergebnis hat mindestens so viele).

  ```json
  { "rows": [ "…500 rows…" ], "truncated": true, "returned": 500, "total": 501, "atLeast": true,
    "hint": "The result has more than 500 rows and was cut to 500. Use .page(1, 500) (or a smaller page), aggregate with map/count, or filter the query more." }
  ```

  Ein Schreibvorgang, eine Abfrage über Quellen hinweg und `orm_execute_script` werden nach ihrer Ausführung
  abgeschnitten, mit ihrem ganzen `total`. Dies gilt nur für MCP: Es schützt den Kontext des Modells. Die Datenbank wird
  durch das `maxRows` der [Rolle](Security.md#roles), `server.maxResponseBytes` und `server.timeout` geschützt.
- **Seit 8.2.0** ist eine Lesung über dem `maxRows` der Rolle `TooManyRowsError` (`isError: true`, mit
  `details: { entity, maxRows }` und wie man weniger anfordert).
- Ein Fehler von λORM (Syntax, eine unbekannte Entität, ein Constraint, ein deaktiviertes Skript) oder eine fehlende
  Aktion oder ein fehlender Zugriff liefert `isError: true` mit der Meldung, sodass das Modell sie lesen und die Abfrage korrigieren kann.
- Der Fehler kommt auch in `structuredContent`: `{ error, status, code?, message, suggestions?, details? }`, der Status und der
  Datenbankcode, die REST liefern würde, und für einen Namen, den es nicht gibt, die nächstliegenden.

## Ressourcen {#resources}

| URI | Inhalt |
| --- | --- |
| `lambdaorm://guide/expressions` | eine kurze Anleitung zur Abfragesprache (Markdown), um dem Modell Kontext zu geben |
| `lambdaorm://schema/domain` | die gesamte Domäne des Schemas, JSON |
| `lambdaorm://entities/{entity}` | eine Entität (Template) |

## Was ein Agent tun kann {#what-an-agent-can-do}

Seit 4.3.0 können die Schreibvorgänge eines Agenten [auf eine Person warten](Security.md#approvals)
(`mcp.approval: writes`): Das Werkzeug antwortet sofort, dass der Schreibvorgang aussteht, und `approval_status` sagt
später, ob er genehmigt wurde, und sein Ergebnis.

Es gibt keinen Nur-Lese-Modus des Transports: Was ein Agent tun kann, bestimmen **die Rollen seines
Benutzers**. Ein Agent, der nur abfragt, erhält einen Benutzer, dessen Rolle von λORM nur liest, ohne Aktionen: Er kann
Selects ausführen, aber über keinen Transport schreiben, Skripte ausführen, Warteschlangen nutzen oder importieren. Außerdem: `schemas[].transports`,
um ein Schema aus MCP herauszuhalten, `mcp.tools.exclude`, die Hinweise und die Berechtigungen des Datenbankbenutzers
(die darunterliegende Garantie). Jeder Schreibvorgang eines Agenten wird mit dem Namen seines Benutzers und
`"transport": "mcpHttp"` [protokolliert](Security.md#audit).

## Transporte {#transports}

### mcpHttp {#mcphttp}

| Route | Protokoll |
| --- | --- |
| `POST/GET/DELETE {basePath}/{schema}/mcp` | Streamable HTTP: Claude Code `--transport http` und aktuelle Clients |
| `GET {basePath}/{schema}/sse` + `POST {basePath}/{schema}/messages?sessionId=<id>` | HTTP+SSE (veraltet), mit `legacySse: true` |
| `GET {basePath}/status` | der Zustand des Transports, die Schemas und die offenen SSE-Sitzungen |

Streamable HTTP ist standardmäßig zustandslos (`stateful: false`): Jeder `POST` steht für sich, und jede Replika kann ihn
beantworten. Mit `stateful: true` soll der Server eine Sitzung pro Client halten (`Mcp-Session-Id`, bis zu
`maxConnections`), was bei mehreren Replikas Session-Affinität erfordert, wie bei HTTP+SSE: Das ist noch nicht
verfügbar. Die Zugangsdaten werden mit jeder Anfrage gesendet.

### mcpWebSocket {#mcpwebsocket}

Ein Upgrade unter `{basePath}/{schema}/mcp` mit dem Subprotokoll `mcp`, authentifiziert im Handshake (ein Browser
sendet die Zugangsdaten in den Subprotokollen, wie bei der [WebSocket API](Transports.md#websocket));
JSON-RPC-2.0-Nachrichten mit den MCP-Methoden (`initialize`, `ping`, `tools/list`, `tools/call`, `resources/list`,
`resources/read`, …). Es ist kein Standard-MCP-Transport: Er wird für Clients und Gateways angeboten, die ihn von sich
aus unterstützen. Sein AsyncAPI-Dokument befindet sich unter `GET {basePath}/asyncapi` (und `/asyncapi.json`).

```json
→ { "jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": { "name": "orm_execute", "arguments": { "query": "Products.filter(p => p.price > 50).map(p => p.name)" } } }
← { "jsonrpc": "2.0", "id": 1, "result": { "content": [ { "type": "text", "text": "[\"Côte de Blaye\", \"Thüringer Rostbratwurst\"]" } ] } }
```
