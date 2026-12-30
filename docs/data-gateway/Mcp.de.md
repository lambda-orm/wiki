# MCP {#mcp}

!!! tip "KI-Agenten"
    Wie man einen Agenten verbindet, alle Tools, die Rollen und Benutzer der Agenten und die Sitzungen: [KI](../ai/index.md).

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

| Tool | Was es tut | Argumente | REST-Entsprechung | Berechtigung | Hinweis |
| --- | --- | --- | --- | --- | --- |
| `orm_execute` | führt eine Abfrage aus (ein select, oder ein insert/update/delete, wenn seine Rolle schreibt) | `query`, `data?`, `options?` | `POST /execute` | `read` (Selects) oder `write`, pro Entität | nur lesend mit `read`; destruktiv mit `write` |
| `orm_execute_script` | führt ein 3xpr-Skript aus (mehrere Abfragen, Logik) | `script`, `data?`, `options?` | `POST /script` | `script` | destruktiv |
| `orm_call` | ruft eine Prozedur oder Funktion auf, die das Schema deklariert | `name`, `parameters?`, `options?` | `POST /call/{name}` | `call` | destruktiv |
| `transaction_begin` | öffnet eine interaktive Transaktion (ihre id steht im Argument `transaction`) | `stage?`, `view?` | `POST /transactions` | `transaction` | schreibt (`transactions.enabled`) |
| `transaction_commit` | bestätigt eine interaktive Transaktion | `id` | `POST /transactions/{id}/commit` | `transaction` | destruktiv (`transactions.enabled`) |
| `transaction_rollback` | macht eine interaktive Transaktion rückgängig | `id` | `POST /transactions/{id}/rollback` | `transaction` | schreibt (`transactions.enabled`) |
| `orm_execute_queued` | führt eine Abfrage im Hintergrund aus und sendet ihr Ergebnis an ein Topic (noch nicht verfügbar) | `topic`, `query`, `data?`, `chunk?`, `options?` | `POST /execute-queued` | `queue` | destruktiv |
| `orm_plan` | die Anweisungen, die eine Abfrage ausführen würde, pro Source | `query`, `options?` | `POST /plan` | `read` | nur lesend |
| `orm_metadata` | wo jedes Feld einer Abfrage gelesen und geschrieben wird | `query` | `POST /metadata` | `metadata.read` | nur lesend |
| `orm_model` | die Form des Ergebnisses einer Abfrage: ihre Felder und deren Typen | `query` | `POST /model` | `read` | nur lesend |
| `orm_parameters` | die Parameter, die eine Abfrage nimmt, mit ihren Typen | `query` | `POST /parameters` | `read` | nur lesend |
| `orm_constraints` | die Einschränkungen, die eine Abfrage vor dem Schreiben prüft | `query` | `POST /constraints` | `read` | nur lesend |
| `queries_list` | die benannten Abfragen der Projekte | — | `GET /queries` | `read` | nur lesend |
| `query_[<namespace>__]<query>` | ein Tool pro benannter Abfrage, ihre Parameter als Argumente | die Parameter der Abfrage | `POST /queries/{name}` | `read` (oder `write`, wenn sie schreibt) | nur lesend oder destruktiv |
| `schema_get` | das ganze Schema | — | `GET /schema` | `read` | nur lesend |
| `schema_version` | die Version des Schemas | — | `GET /schema/version` | `read` | nur lesend |
| `schema_domain` | die ganze Domäne (groß) | — | `GET /domain` | `read` | nur lesend |
| `schema_entities` | die Entitäten der Domäne, oder eine davon | `entity?` | `GET /entities[/{entity}]` | `read` | nur lesend |
| `schema_enums` | die Enums der Domäne, oder eines davon | `enum?` | `GET /enums[/{enum}]` | `read` | nur lesend |
| `schema_sources` | die Sources des Schemas, mit Name und Dialekt | `source?` | `GET /sources[/{source}]` | `read` | nur lesend |
| `schema_mappings` | die Mappings: von Entitäten zu Tabellen und Spalten | `mapping?`, `entity?` | `GET /mappings…` | `read` | nur lesend |
| `schema_views` | die Views des Schemas | — | `GET /views` | `read` | nur lesend |
| `schema_stages` | die Stages des Schemas, mit ihren Sources | `stage?` | `GET /stages[/{stage}]` | `read` | nur lesend |
| `schema_typings` | die TypeScript-Typen der Domäne | — | `GET /typings` | `read` | nur lesend |
| `schema_search` | Entitäten, Eigenschaften und Relationen nach einem Teil ihres Namens | `text` | `GET /search?q=` | `read` | nur lesend |
| `schema_describe` | bis zu 30 Entitäten in kompakter Form: ihre Eigenschaften und ihre Relationen | `entities` | `GET /describe?entities=` | `read` | nur lesend |
| `export_storages` | die Storages, in denen die Zeilen einer Abfrage abgelegt werden können | — | `GET /exports` | `export` | nur lesend |
| `export_query` | führt eine Abfrage aus und legt ihre Zeilen in Dateien eines Storage ab; es antwortet, wenn es fertig ist | `query`, `to`, `data?`, `options?`, `name?`, `split?`, `encrypt?`, `compression?` | `POST /exports` (es antwortet, wenn es fertig ist) | `export`, `read` | schreibend (`mcp.workWrites`) |
| `backup_list` | die Backups einer Source und wohin sie gehen | `source` | `GET /sources/{source}/backups` | `backup` | nur lesend |
| `backup_get` | wie ein Backup oder eine Wiederherstellung vorangeht | `source`, `id`, `kind?` | `GET /sources/{source}/backups/{id}` | `backup` | nur lesend |
| `backup_start` | startet das Backup einer Source und antwortet sofort mit seiner id | `source`, `objects?`, `encrypt?`, `compression?` | `POST /sources/{source}/backups` | `backup` | schreibend (`mcp.workWrites`) |
| `backup_stop` | hält ein Backup an und behält, was es fertiggestellt hat | `source`, `id` | `POST /sources/{source}/backups/{id}/stop` | `backup` | schreibend (`mcp.workWrites`) |
| `backup_resume` | setzt ein angehaltenes Backup fort | `source`, `id` | `POST /sources/{source}/backups/{id}/resume` | `backup` | schreibend (`mcp.workWrites`) |
| `backup_cancel` | hält ein Backup an und löscht, was es geschrieben hat, oder bricht eine Wiederherstellung ab | `source`, `id`, `kind?` | `POST /sources/{source}/backups/{id}/cancel` | `backup` | schreibend (`mcp.workWrites`) |
| `backup_restore` | stellt ein Backup in seiner Source wieder her, oder in einer anderen mit demselben Dialekt | `source`, `id`, `target?`, `replace?`, `objects?` | `POST /sources/{source}/backups/{id}/restore` | `restore` | destruktiv (`mcp.workWrites`) |
| `backup_delete` | löscht ein Backup einer Source | `source`, `id` | `DELETE /sources/{source}/backups/{id}` | `backup`, `destructive` | destruktiv (`mcp.workWrites`) |
| `stage_backup_list` | die Backups einer ganzen Stage | `stage` | `GET /stages/{stage}/backups` | `backup` | nur lesend |
| `stage_backup_get` | wie das Backup einer Stage vorangeht, mit jeder ihrer Sources | `stage`, `id` | `GET /stages/{stage}/backups/{id}` | `backup` | nur lesend |
| `stage_backup_start` | startet das Backup aller Sources einer Stage parallel, mit derselben id | `stage`, `encrypt?`, `compression?` | `POST /stages/{stage}/backups` | `backup` | schreibend (`mcp.workWrites`) |
| `stage_backup_stop` | hält das Backup einer Stage an und behält, was jede Source fertiggestellt hat | `stage`, `id` | `POST /stages/{stage}/backups/{id}/stop` | `backup` | schreibend (`mcp.workWrites`) |
| `stage_backup_resume` | setzt die Sources des Backups einer Stage fort, die nicht abgeschlossen sind | `stage`, `id` | `POST /stages/{stage}/backups/{id}/resume` | `backup` | schreibend (`mcp.workWrites`) |
| `stage_backup_cancel` | bricht das Backup einer Stage ab; nichts wird behalten | `stage`, `id` | `POST /stages/{stage}/backups/{id}/cancel` | `backup` | schreibend (`mcp.workWrites`) |
| `stage_backup_delete` | löscht das Backup einer Stage, von allen ihren Sources | `stage`, `id` | `DELETE /stages/{stage}/backups/{id}` | `backup`, `destructive` | destruktiv (`mcp.workWrites`) |
| `stage_exists` | ob die Datenbanken einer Stage existieren | `stage` | `GET /stages/{stage}/exists` | `read` | nur lesend |
| `stage_export` | alle Zeilen einer Stage | `stage` | `GET /stages/{stage}/export` | `stage.export` | nur lesend |
| `stage_import` | lädt Zeilen in eine Stage | `stage`, `data` | `POST /stages/{stage}/import` | `stage.import` | destruktiv |
| `gateway_version` | die Version des Gateways | — | `GET /version` | `read` | nur lesend |
| `gateway_health` | der Zustand des Gateways | — | `GET /health` | `read` | nur lesend |
| `gateway_ping` | prüft, ob das Gateway antwortet | — | `GET /ping` | `read` | nur lesend |
| `gateway_whoami` | wer die Anmeldedaten sind: Benutzer, Rollen, Rechte, View und Stage | — | `GET /whoami` | `read` | nur lesend |
| `admin_schema_get` | die `lambdaORM.yaml` eines Schemas und ihre Version | — | `GET /admin/workspaces/{route}/schema` | `config.read` | nur lesend |
| `admin_validate` | prüft den Text einer `lambdaORM.yaml`, ohne ihn zu schreiben: seine Fehler und Warnungen | `text` | `POST /admin/validate` | `config.read` | nur lesend |

Die Tools `admin_*` sind die des MCP von `management` ([Tools](../ai/Tools.md#management)); die Arbeits-Tools eines Schemas (Workbench, Modell, Projekte, Befehle) stehen unter [Tools](../ai/Tools.md).

- **`tools/list` zeigt einem Benutzer nur die Tools, die er verwenden darf.** Ohne `script` erscheint
  `orm_execute_script` nicht; wenn seine Rolle nichts schreibt, wird `orm_execute` als „read-only queries with this credential“ beschrieben.
- Die Hinweise (`readOnlyHint`, `destructiveHint`) blockieren nichts: Sie teilen dem Client mit, welche Tools Daten
  ändern, damit er eine Bestätigung anfordern kann. Was blockiert, sind die [Rolle und ihre Aktionen](Security.md#permissions).
- Es gelten dieselben Regeln wie bei REST: `orm_execute_script` schlägt fehl, wenn Skripte deaktiviert sind;
  `orm_execute_queued`, wenn das Schema keine Warteschlange hat.
- `mcp.tools.include` / `exclude` (global oder pro Schema) schränken die Liste weiter ein, zum Beispiel
  `exclude: [ orm_execute_script, stage_import ]` (oder `query_[<namespace>__]<query>`).
- Die Beschreibungen und die Ressourcen tragen die Domäne **der [Rolle](Security.md#views) des Aufrufers** (seine
  Rolle von λORM): einem Agenten wird nichts von dem mitgeteilt, was er nicht sehen kann.
- `options` von `orm_execute` und `orm_plan` sind die von REST: `includeNull` und `includeEmpty` behalten die
  Eigenschaften, die `null`, `""` oder `[]` sind ([REST](Rest.md#execute)); `view` und `context` wie in
  [Sicherheit](Security.md#choice).

### Benannte Abfragen und kuratierte Tools {#named-queries}

Jede [benannte Abfrage](Rest.md#named-queries) des Schemas ist ein Tool
`query_[<namespace>__]<query>`: ihre Beschreibung, ihre Parameter als typisierte Argumente und was sie zurückgibt. Ein
Agent ruft eine kuratierte Abfrage auf, statt selbst eine zu schreiben.

- **Der Name des Tools** ist der, den die Signatur der Abfrage nennt, sein Punkt als `__` (ein Tool-Name hat keinen
  Punkt): `Northwind.customersOf` ist `query_Northwind__customersOf`, und ein globales `customersOf` ist
  `query_customersOf` (λORM 7; in 7.x `query_<project>__<query>`).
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

  `orm_execute` liest eine Lesung im Streaming und hört bei `mcp.maxRows + 1` Zeilen auf, ohne den Rest
  zu lesen: `total` ist dann, was es gelesen hat, mit `atLeast: true` (das Ergebnis hat mindestens so viele).

  ```json
  { "rows": [ "…500 rows…" ], "truncated": true, "returned": 500, "total": 501, "atLeast": true,
    "hint": "The result has more than 500 rows and was cut to 500. Use .page(1, 500) (or a smaller page), aggregate with map/count, or filter the query more." }
  ```

  Ein Schreibvorgang, eine Abfrage über Quellen hinweg und `orm_execute_script` werden nach ihrer Ausführung
  abgeschnitten, mit ihrem ganzen `total`. Dies gilt nur für MCP: Es schützt den Kontext des Modells. Die Datenbank wird
  durch das `maxRows` der [Rolle](Security.md#roles), ihr `maxBytes` und `server.timeout` geschützt.
- Eine Lesung über dem `maxRows` der Rolle ist `TooManyRowsError` (`isError: true`, mit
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

Die Schreibvorgänge eines Agenten können [auf eine Person warten](Security.md#approvals)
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
