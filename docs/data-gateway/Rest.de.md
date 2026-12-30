# REST API {#rest-api}

Der Transport `http` ([Transporte](Transports.md#http)) stellt alle Operationen von λORM auf einem Schema als REST
bereit, mit JSON als Ein- und Ausgabe: der Zugang für eine Anwendung in jeder Sprache oder für ein Werkzeug, das HTTP
spricht. Das Gateway stellt sein OpenAPI-3-Dokument unter `/openapi.json` bereit und Swagger UI, um jede Methode zu
lesen und auszuprobieren, unter `/doc` (und `/api-docs`).

## Routen {#routes}

Die Beispiele verwenden ein Gateway unter `http://localhost:8080` mit einem API-Key. Die Methoden jedes Schemas liegen
unter seiner Route:

| Gateway | Schema `iot/v1` | Einziges Schema an der Wurzel |
| --- | --- | --- |
| `http://localhost:8080` | `http://localhost:8080/iot/v1/execute` | `http://localhost:8080/execute` |

Mit `transports.http.basePath: /data-gateway` liegt jede Route darunter: `/data-gateway/iot/v1/execute`.

- Jede Anfrage benötigt die Zugangsdaten, außer `/ping`, `/health`, `/metrics` und `/version` (an der Wurzel und unter
  jedem Schema), `/schemas`, `/transports` und der Dokumentation (`/openapi.json`, `/doc`, `/api-docs`). Wie sie
  gesendet werden, hängt von der
  [Authentifizierung](Security.md) ab: `X-Api-Key: <key>`, `Authorization: Bearer <token>` oder
  `Authorization: Basic <base64>`.
- `?format=beautiful` rückt das JSON der Antwort ein.
- `data` (die Parameter einer Abfrage) und `options` (zum Beispiel `{ "stage": "default" }`) sind JSON-Objekte; JSON-Text
  (`"data": "{\"id\": 10}"`) wird ebenfalls akzeptiert.
- Ein Fehler liefert einen Status und `{ "error", "code"?, "message" }` ([Fehler](Security.md#errors)).
- Eine Antwort ab `server.compression.threshold` (8 KB) geht komprimiert, wenn die Anfrage
  `Accept-Encoding` sendet (`br`, sonst `gzip`); `curl --compressed` fordert es an.
- Eine Abfrage mit einem Namen, den das Schema nicht hat, liefert `400` mit den nächstliegenden Namen, in der Meldung
  (`nam is neither a property nor a relation of Areas; did you mean name?`) und als Daten: `"suggestions": [{ "name": "nam", "didYouMean": ["name"] }]`.
- Eine Route, die es nicht gibt, liefert `404` als JSON, mit den nächstliegenden Routen in der Meldung.

## Methoden des Gateways {#gateway-methods}

| Methode | Route | Antwortet | Zugangsdaten |
| --- | --- | --- | --- |
| `GET` | `/ping` | `{ "message": "pong", "time" }` | nein |
| `GET` | `/health` | `{ "message", "time", "uptime", "schemas" }`: `OK`, wenn jedes Schema `ready` ist, sonst `DEGRADED`; immer `200`, solange das Gateway antwortet | nein |
| `GET` | `/metrics` | die Metriken aller Worker, Prometheus-Text | nein |
| `GET` | `/version` | `{ "version" }`, die Version des Gateways | nein |
| `GET` | `/schemas` | jedes Schema mit seinem Zustand | nein |
| `GET` | `/transports` | die Transporte des Gateways: Port, Base-Path, wie ein Schema erreicht wird, sein Dokument ([Transporte](Transports.md#http)) | nein |
| `GET` | `/openapi.json` | das OpenAPI-3-Dokument | nein |

Mit einem einzigen Schema an der Wurzel treten dessen eigene Routen (unten) an die Stelle von `/ping`, `/health` und
`/version`, und `/whoami` liegt ebenfalls an der Wurzel.

```sh
curl http://localhost:8080/schemas
```

```json
[
  { "path": "iot/v1", "status": "ready", "since": "2026-11-18T13:35:56.407Z", "restarts": 0 },
  { "path": "iot/v2", "status": "error", "reason": "connect ECONNREFUSED 10.0.0.5:5432", "since": "…", "restarts": 3 }
]
```

Die Zustände sind `starting`, `ready`, `error` und `restarting`; `reason` sagt, warum ein Schema nicht `ready` ist, und
`pending`, warum eine neue Version seines Workspaces nicht startete, während die letzte weiter bedient
([Administration](Admin.md#workspaces-in-the-volume)).

## Zustand eines Schemas {#state-of-a-schema}

Unter der Route jedes Schemas (`/iot/v1/…`) antworten diese nur zu diesem Schema:

| Methode | Route | Antwortet |
| --- | --- | --- |
| `GET` | `/{schema}/ping` | `200`, wenn das Schema `ready` ist, sonst `503` |
| `GET` | `/{schema}/health` | `{ "message": "OK", "time", "uptime" }`; `503`, wenn das Schema nicht `ready` ist |
| `GET` | `/{schema}/metrics` | die Metriken dieses Schemas |
| `GET` | `/{schema}/version` | `{ "version" }`, die Version des Gateways (die Version des Schemas ist `GET /{schema}/schema/version`) |
| `GET` | `/{schema}/whoami` | der Benutzer mit der Authentifizierung dieses Schemas und ob das Schema Skripte aktiviert hat; seine Rolle von λORM hier und seine Stage (`view`, `stage`), jede Rolle und Stage, die er wählen darf (`views`, `stages`), seine Aktionen (`permissions`), was er pro Entität liest und schreibt (`access`) und sein `maxRows` (benötigt die Zugangsdaten) |

```sh
curl http://localhost:8080/iot/v1/whoami -H "X-Api-Key: $KEY"
```

```json
{ "name": "ana", "permissions": ["read"], "view": "shop.reporter", "views": ["shop.reporter", "shop.tenant"],
  "stage": "reporting", "stages": ["reporting"], "roles": ["iot/v1.shop.reporter"],
  "access": { "Customers": { "read": true, "write": false } }, "maxRows": 5, "schema": "iot/v1", "scripts": true }
```

`options.view` und `options.stage` einer Anfrage wählen unter ihnen ([die Rolle und die Stage einer
Anfrage](Security.md#choice)): eine Stage, die seine Rolle nicht hat, ist `403`; eine `view`, die keine seiner Rollen
ist, ändert nichts. Ohne eine Rolle im Schema sagt `refused`, warum.

Das Secret der Zugangsdaten wird nie zurückgegeben.

## Abfragemethoden {#query-methods}

### execute {#execute}

`POST /{schema}/execute` führt eine Abfrage aus. Der Body ist `{ query, data?, options? }`.

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => p.details)", "data": {"customerId": "CENTC"}}'
```

```json
[
  {
    "id": 12,
    "customerId": "CENTC",
    "orderDate": "1996-07-18T00:00:00.000Z",
    "details": [
      { "orderId": 12, "productId": 21, "unitPrice": 8, "quantity": 10 },
      { "orderId": 12, "productId": 37, "unitPrice": 20.8, "quantity": 1 }
    ]
  }
]
```

- Ein Select liefert die Zeilen; `update` und `delete` liefern die Anzahl der betroffenen Zeilen (`0`, wenn nichts
  zutraf); `insert` liefert die eingefügten Daten.
- Die Antwort eines Lesevorgangs hat ein `ETag` (und `Cache-Control: private, no-cache`); eine Anfrage
  mit demselben `If-None-Match` wird mit `304` ohne Body beantwortet. Auch `POST /queries/{name}`. Mit dem
  [Cache](Configuration.md#cache) erreicht ein wiederholter Lesevorgang die Datenbank nicht.
- Noch nicht verfügbar (`501`): Ein Schreibvorgang, der [auf eine Person wartet](Security.md#approvals), antwortet mit
  `202` und seiner Genehmigung; `GET /{schema}/approvals/{id}` sagt seinen Zustand.
- Was die [Rolle von λORM](Security.md#views) des Benutzers nicht schreibt (oder nicht liest), wird mit `403` abgelehnt,
  bevor es die Datenbank erreicht, mit allem, was fehlt (`"reader" may not write Orders (shop.reader, stage default)`);
  eine Zeile außerhalb ihres `writeExp` ist ein `403 AuthorizationError` von λORM.
- **Ein Lesen liefert die Eigenschaften nicht, deren Wert `null`, `""` oder `[]` ist** (auch nicht
  in den Zeilen seiner Includes). Die Optionen behalten sie, auf jedem Transport und in den [Clients](../clients/index.md):

| Option | Behält |
| --- | --- |
| `includeNull: true` | die Eigenschaften, die `null` sind |
| `includeEmpty: true` | die Eigenschaften, die `""` oder `[]` sind (ein Include ohne Zeilen) |

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Customers.map(p => ({ id: p.id, region: p.region }))", "options": {"includeNull": true}}'
```

Andere sagen, wie sie läuft:

| `options` | Was es tut |
| --- | --- |
| `maxRows` | ein Lesen gibt höchstens diese Zeilen; eine mehr ist ein Fehler |
| `maxTotalRows` | ein Lesen bringt höchstens diese Zeilen, mit denen seiner Includes; eine mehr ist ein Fehler |
| `includeCacheSize` | wie viele Kinder von Includes zu einem ein Lesen behält, um sie nicht erneut zu lesen (200 000; `0`, keine) |
| `maxConnections`, `maxConnectionsPerSource` | wie viele Verbindungen die Abfrage gleichzeitig nimmt, insgesamt und von jeder Source; mit mehreren werden ihre Includes parallel gelesen. Ohne sie die, die die Pools frei haben |
| `transactional` | `true` in einer Transaktion, `false` ohne eine (jede Anweisung committet für sich). Ohne die Option entscheidet λORM: ein Schreiben eines Aggregats und ein Skript, ja; ein Lesen, nein |
| `chunkSize`, `tryAllCan` | die Zeilen jedes Blocks einer Massenoperation; weitermachen, wenn eine Anweisung fehlschlägt |
| `timeout`, `maxIterations`, `rollback` | eines [Skripts](#script): wann es stoppt (ms), seine Schleifen insgesamt, und ob das, was es getan hat, rückgängig gemacht wird, wenn es seinen Wert gibt |

Sie erreichen λORM so, wie der Client sie sendet, und der [Cache](Configuration.md#cache) unterscheidet sie. Auch die
anderen Optionen, aber die, die das Gateway entscheidet: `view` und `stage` unter denen der Rolle, `context` (nur die
[Schlüssel, die das Schema deklariert](Security.md#context)), `maxRows` bis zu dem der Rolle, `actor`.

**Das `maxRows` der Rolle gilt für jede Lesung** (vorher nur über Quellen hinweg): Die Datenbank bringt
höchstens `maxRows + 1` Zeilen, und eine mehr ist `422 TooManyRowsError`, nie ein stiller Schnitt. Fordern Sie eine
Seite an (`.page(1, n)`) oder lesen Sie es [im Streaming](#streaming).

```json
{ "error": "TooManyRowsError", "message": "…", "details": { "entity": "Orders", "maxRows": 5000 } }
```

Ein Ergebnis größer als das `maxBytes` der [Rolle](Security.md#roles) ist `413 ResponseTooLargeError`. Ein Limit für das ganze Gateway
(`server.maxResponseBytes`) ist noch nicht verfügbar.

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.update(p => ({ freight: freight })).filter(p => p.id == id)", "data": {"id": 10248, "freight": 40}}'
```

```json
1
```

### Streaming {#streaming}

`POST /{schema}/execute` beantwortet eine Lesung im Streaming, wenn die Anfrage `Accept: application/x-ndjson` sendet: eine
Zeile pro Zeile des Ergebnisses, so wie λORM sie liest (ein Cursor der Datenbank in PostgreSQL, MySQL und MongoDB), und
eine letzte Zeile, die sagt, wie es endete. Das Gateway hält nie das ganze Ergebnis, und der Client kann jede Zeile
verwenden, sobald sie kommt.

```sh
curl -N -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -H "Accept: application/x-ndjson" \
  -d '{"query": "Products.map(p => ({ id: p.id, name: p.name })).sort(p => p.id)", "options": {"batchSize": 500}}'
```

```
{"id":1,"name":"Chai"}
{"id":2,"name":"Chang"}
…
{"@end":{"rows":77}}
```

- Der Body und die Optionen sind die von `execute`, mit derselben Rolle, Stage und demselben Kontext.
  `options.batchSize` (1–10 000; der Standard von λORM ist 1 000) ist die Größe der Batches; der nächste wird gelesen,
  wenn der Client den vorherigen abgenommen hat, sodass ein langsamer Client den Speicher des Gateways nicht füllt.
- **Die letzte Zeile** ist `{"@end":{"rows":n}}`, wenn es gut endete. Ein Fehler vor der ersten Zeile ist die übliche
  Antwort (ihr Status und ihr JSON); danach war der Status schon `200`, also ist der Fehler die letzte Zeile,
  `{"@error":{"error":"TooManyRowsError","message":"…","details":{…},"status":422}}`. Ein Stream ohne `@end` ist nicht
  vollständig.
- **Nur eine Lesung einer Quelle:** Ein Schreibvorgang oder eine Abfrage, die λORM im Speicher löst (über Quellen
  hinweg, eine Transformation), ist `422 StreamNotSupportedError`: Führen Sie sie ohne den Header aus.
- Das `maxRows` der Rolle gilt (sein Fehler ist die letzte Zeile). Es geht nie durch den
  [Cache](Configuration.md#cache) und hat kein `ETag` (`Cache-Control: no-store`).
- Batch für Batch komprimiert mit `Accept-Encoding` (`br`, `gzip`). Ein Client, der die Verbindung schließt, stoppt es:
  λORM schließt seinen Cursor.
- Über [WebSocket](WebSocket.md#streaming) `query.stream` und `query.cancel`. MCP streamt nicht.

### In Dateien eines Storage {#exports}

(9.48.0) `POST /{schema}/exports` führt eine Abfrage aus, die nur liest, und legt ihre Zeilen in Dateien eines
[Storage](Configuration.md#storages) ab: Das Gateway schreibt sie, und sie gehen nicht über den Aufrufer. Es braucht `read`, wie
die Abfrage, und die Aktion `export`.

```json
{ "query": "Orders.include(p => p.details)", "data": {}, "options": { "stage": "default" },
  "to": { "storage": "archive", "path": "daily", "folder": "monthly" },
  "name": "Orders_20261228-101500", "split": { "rows": 100000 },
  "compression": "zstd", "encrypt": true }
```

- `to`: ein Storage und, optional, einer seiner Pfade und ein Ordner darin. Die Dateien gehen nach
  `<path>/<folder>/<route>/exports`.
- `split`, optional: eine neue Datei alle so viele `rows` oder `bytes` (vor der Komprimierung). Eine Datei hat vor der
  Komprimierung nie mehr als 128 MB: Was größer ist, geht in einer weiteren weiter.
- `compression` und `encrypt`, optional: ohne sie, wie der Storage und sein Pfad es sagen. Einer, der Verschlüsselung
  verlangt, lehnt `encrypt: false` ab (`409`).
- Die Dateien sind [JSON Lines](https://jsonlines.org/): `Orders_20261228-101500-1a2b3c4d_1.jsonl.zst.age`. Das Gateway hängt
  acht Zeichen an den Namen an, sodass nie eine die andere überschreibt; `.gz` oder `.zst`, wenn sie komprimiert ist, und
  `.age`, wenn sie verschlüsselt ist. Eine verschlüsselte wird mit `age` oder `rage` und dem privaten Schlüssel geöffnet. Sie
  werden nicht signiert.

Es antwortet in NDJSON, wie es vorangeht, ein Ereignis pro Zeile: `{"@start":{"id":…}}`, `{"@progress":{"rows":…,"files":…}}` und
am Ende `{"@end":{…}}` mit `place`, `files`, `rows`, `bytes`, `stopped`, `compression`, `encrypted` und `elapsedMs`; oder
`{"@error":{…}}`, dessen `saved` sagt, was davon vorhanden ist. `POST /{schema}/exports/{id}/stop` beendet es und behält die
geschriebenen Zeilen, ebenso das Schließen der Verbindung.

`GET /{schema}/exports`: die Storages, in die es gehen kann, mit ihren Pfaden, ihrer Verschlüsselung und ihrer Komprimierung, nie
wo sie liegen.

### Der Trace einer Ausführung {#trace}

Mit `options.trace: true` liefert `execute` auch, was λORM für die Abfrage getan hat: einen Baum von
Spans mit ihren Zeiten. Er ist für den, der die Abfrage ausführt (die IDE, ein Entwickler, der eine langsame oder
falsche Abfrage ansieht), nicht für einen Collector: Er braucht keine `observability`. Ohne `options.trace` ändert sich
nichts, und es kostet nichts.

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.include(p => p.details)", "options": {"trace": true}}'
```

```json
{
  "result": [ { "id": 10248, "customerId": "VINET", "details": [ "…" ] } ],
  "trace": [
    { "id": 1, "name": "execute", "startMs": 0, "durationMs": 12.4, "attributes": { "expression": "Orders.include(p => p.details)", "stage": "default", "rows": 830 } },
    { "id": 2, "parent": 1, "name": "compile", "startMs": 0.1, "durationMs": 0.3, "attributes": { "cacheHit": true, "entity": "Orders", "action": "select" } },
    { "id": 3, "parent": 1, "name": "sentence", "startMs": 0.6, "durationMs": 11.7, "attributes": { "entity": "Orders", "action": "select", "source": "default", "dialect": "PostgreSQL", "sentence": "SELECT o.OrderID AS \"id\", … FROM Orders o ", "rows": 830 } },
    { "id": 4, "parent": 3, "name": "connection", "startMs": 0.6, "durationMs": 0.3, "attributes": { "source": "default" } },
    { "id": 5, "parent": 3, "name": "includes", "startMs": 6.1, "durationMs": 6.2, "attributes": { "includes": ["details"], "parents": 830, "mode": "sequential" } },
    { "id": 6, "parent": 5, "name": "sentence", "startMs": 6.2, "durationMs": 5.9, "attributes": { "entity": "Orders.details", "action": "select", "source": "default", "dialect": "PostgreSQL", "sentence": "SELECT o1.OrderID AS \"orderId\", … FROM \"Order Details\" o1  WHERE  o1.OrderID IN ($1) ", "parameters": { "LambdaOrmParentId": [10248, 10249, "…", "… 810 more"] }, "rows": 2155 } }
  ]
}
```

| Span | Was | Attribute |
| --- | --- | --- |
| `execute` | der Ausdruck (die Wurzel; einer in einem anderen, wenn λORM zuerst eine Abfrage ausführt, über Sources hinweg) | `expression`, `stage`, `view`, `rows` (an seinem Ende), `stream` |
| `compile` | seine Kompilierung oder die kompilierte Abfrage aus dem Cache | `cacheHit`, `entity`, `action` |
| `connection` | eine aus einem Pool genommene Verbindung (ihre Zeit ist das Warten) | `source`, `parallel` (eine mehr, für Includes) |
| `sentence` | eine an eine Source gesendete Anweisung; ihre Zeit schließt ihre Includes ein | `entity`, `action`, `source`, `dialect`, `sentence`, `parameters`, `rows` |
| `includes` | die Includes der Zeilen einer Ebene | `includes`, `parents`, `mode` (`spread`, `parallel`, `sequential`) |
| `transaction` | eine Transaktion (ein Schreibvorgang eines Aggregats, Listener) | `result` (`commit`) |
| `cursor`, `fetch` | der Cursor eines Lesevorgangs im Streaming und jeder Batch, den er holt | `cursor`, `size`, `rows` |

- Ein Span ist `{ id, parent?, name, startMs, durationMs?, attributes, error? }`; `startMs` zählt ab dem Start des
  Traces. Von einer langen Liste von `parameters` (die IDs eines Includes) gehen nur die ersten 20 Werte mit, und wie
  viele es mehr sind.
- **Der Baum:** Ein Span ist ein Kind dessen, in dem er lief. Die `connection`, die eine Anweisung nimmt, und ihre
  `includes` sind Kinder dieser `sentence`; die Anweisung jedes Includes ist ein Kind ihrer `includes`; ein `execute`
  kann in einem anderen liegen (λORM führt zuerst eine Abfrage aus, über Sources hinweg). Die Spans kommen in der
  Reihenfolge, in der sie begannen.
- Ein Attribut ohne Wert fehlt (`view`, wenn die Abfrage keine hat); von einem Text in `parameters` gehen die ersten
  200 Zeichen mit.
- **Ein Fehler** ist der übliche Fehler, mit dem Trace in `details.trace`.
- **Im Streaming** (NDJSON) eine Zeile pro Ereignis zwischen den Zeilen, sobald es geschieht:
  `{"@trace":{"event":"start", …span}}` und `{"@trace":{"event":"end","id":…,"durationMs":…,"attributes":{…}}}`, dann
  `{"@end":…}`. Die Wurzel ist ein `execute` mit `stream: true`.
- Über [WebSocket](WebSocket.md#notifications) antwortet `query.execute` mit `{ result, trace }`, und `query.stream`
  sendet die Ereignisse als Benachrichtigungen `query.trace` zwischen den `query.rows`.
- Die IDE hat neben Ausführen ein Häkchen **trace** und einen Tab **trace** mit den Spans als Baum, live, während ein
  Lesevorgang im Streaming läuft ([Trace](../ide/Trace.md)).

### plan {#plan}

`POST /{schema}/plan` liefert, wie die Abfrage ausgeführt wird: den Dialekt, die Quelle und die Anweisung jedes Teils,
ohne sie auszuführen. Body `{ query, options? }`.

```sh
curl -X POST http://localhost:8080/plan -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => p.details)"}'
```

```json
{
  "entity": "Orders",
  "dialect": "PostgreSQL",
  "source": "default",
  "sentence": "SELECT o.OrderID AS \"id\", o.CustomerID AS \"customerId\", o.OrderDate AS \"orderDate\", o.OrderID AS \"__id\" FROM Orders o  WHERE o.CustomerID = $1 ",
  "children": [
    {
      "entity": "Orders.details",
      "dialect": "PostgreSQL",
      "source": "default",
      "sentence": "SELECT o1.OrderID AS \"orderId\", o1.ProductID AS \"productId\", o1.UnitPrice AS \"unitPrice\", o1.Quantity AS \"quantity\", o1.OrderID AS \"LambdaOrmParentId\" FROM \"Order Details\" o1  WHERE  o1.OrderID IN ($1) "
    }
  ]
}
```

| Feld | Was |
| --- | --- |
| `entity` | die Entität der Anweisung: die Wurzel oder die Entität eines Includes (`Orders.details`, `Customers`) |
| `dialect` | der Dialekt ihrer Quelle (`PostgreSQL`, `MySQL`, `MongoDB`…) |
| `source` | die Quelle, auf der sie läuft, in der Stage der Optionen |
| `sentence` | das SQL (oder die Pipeline von MongoDB), das sie sendet, mit ihren Parametern als `$1`, `?`…; die eines Includes liest die IDs ihrer Eltern (`IN ($1)`) |
| `children` | ein Plan pro Include, in der Reihenfolge der Abfrage; fehlt, wenn sie keine Includes hat |
| `inMemory` | an der Wurzel: die Schritte, die λORM nach den Anweisungen im Speicher ausführt, die einer Abfrage über Quellen hinweg oder einer Transformation (`["map", "sort"]`); fehlt, wenn alles in den Quellen läuft |

Er braucht `read`. Alles, was λORM mit jedem Feld, Mapping und Filter tut, steht in [metadata](#metadata); die
[IDE](../ide/Plan.md) zeichnet beides.

### model {#model}

`POST /{schema}/model` liefert die Struktur des Ergebnisses: seine Eigenschaften und deren Typen.

```json
[
  { "name": "id", "type": "integer" },
  { "name": "customerId", "type": "string" },
  { "name": "orderDate", "type": "dateTime" },
  { "name": "details", "type": "Orders.details[]", "children": [
    { "name": "orderId", "type": "integer" },
    { "name": "productId", "type": "integer" },
    { "name": "unitPrice", "type": "decimal" },
    { "name": "quantity", "type": "decimal" }
  ] }
]
```

### parameters {#parameters}

`POST /{schema}/parameters` liefert die Variablen, die die Abfrage verwendet und die in `data` übergeben werden. Fehlt eine in `data`, ist die Abfrage ein `400` ([Die Variablen und die Daten](../queries/Query-Language.md#variables)).

```json
[ { "name": "customerId", "type": "string" } ]
```

### constraints {#constraints}

`POST /{schema}/constraints` liefert die Constraints, die für die Entitäten der Abfrage gelten.

```json
{ "entity": "Orders", "constraints": [], "children": [ { "entity": "Orders.details", "constraints": [] } ] }
```

### metadata {#metadata}

`POST /{schema}/metadata` liefert alles, was λORM mit einer Abfrage tut, einem Lese- oder einem Schreibvorgang, ohne sie
auszuführen. Body `{ query, options? }`: Sie wird mit der `stage` und der `view` der Anfrage aufgelöst. Jede Anweisung
(die Wurzel und jedes Include in `children`) hat ihre Aktion (`select`, `insert`, …), Entität, Spalten, Parameter und
Constraints, und:

| Feld | Was |
| --- | --- |
| `stage`, `view` | die Stage und die View, mit denen sie aufgelöst wurde |
| `source` | `{ name, dialect, mapping }`: die Source, an die die Anweisung in dieser Stage geht |
| `mapping` | `{ name, entity, table, dbSchema }`: die Tabelle oder Collection der Entität |
| `sentence` | das SQL oder die Pipeline, der Text, den `plan` liefert |
| `relation` | in einem Include: die Relation, über die es gelesen wird |
| `clauses` | jede Klausel der Reihe nach, `{ name, pos, expression, resolved }`: wie geschrieben, und nach den Ausdrücken des Mappings und der View und den hinzugefügten Filtern |
| `filters` | die Filter, die λORM hinzugefügt hat, jeder mit seinem `origin` (`entity.readFilter`, `entity.writeFilter`, `view.filter`, `view.readFilter`, `view.writeFilter`, `role.writeFilter`, `context`) |
| `fields` | wie jedes Feld gelesen oder geschrieben wird: seine `property`, `column`, `dbType`, `pii`, `readMappingExp`, `readExp`, `viewReadExp` (die Maske der View), `writeExp`, `default`, `resolved` |
| `context` | die Schlüssel des Kontexts, die die Abfrage braucht |
| `inMemory` | an der Wurzel: was im Speicher läuft (eine Transformation, eine Abfrage über Sources hinweg) |

```yaml
entity: Orders
clause: select
stage: default
view: customer
source: { name: Postgres, dialect: PostgreSQL, mapping: default }
mapping: { name: default, entity: Orders, table: orders, dbSchema: public }
sentence: SELECT o.OrderID AS "id", … FROM orders o … WHERE (o.CustomerID = $1) AND …
clauses:
  - name: filter
    expression: o => o.customerId == customerId
    resolved: o => o.customerId == customerId && o.customerId == context.customerId
filters:
  - { origin: view.filter, expression: o => o.customerId == context.customerId }
fields:
  - { name: phone, property: Customers.phone, column: Phone, pii: phone, viewReadExp: mask(phone), resolved: mask(o.customer.phone) }
```

Sie braucht die Aktion **`metadata.read`** der Rolle ([Aktionen](Security.md#permissions)), nicht `read`: Sie sagt, wie
jedes Datum gespeichert und geschützt wird. `plan`, `model`, `parameters` und `constraints` bleiben bei `read`. Ein Feld,
das sich nicht wissen lässt (ein Schema ohne Sources), fehlt; das ist kein Fehler.

### script {#script}

`POST /{schema}/script` führt ein [Skript](../usage/Script.md) aus: mehrere Abfragen und Logik in einer Transaktion.
Body `{ script, data?, options? }`. Es benötigt `scripts.enabled` (sonst `403`) und die Berechtigung `script`; es gelten
die Limits von `scripts` (`maxLength`, `timeoutMs`, `maxIterations`).

```sh
curl -X POST http://localhost:8080/script -H "X-Api-Key: $KEY" -H "Content-Type: application/json" -d '{
  "script": "order = orm.execute(\"Orders.filter(p => p.id == id)\", { id: id }); if (order.length() == 0) { throw { status: 404, message: \"order not found\" }; } order[0]",
  "data": { "id": 10248 }
}'
```

Ein Skript kann den Status der Antwort mit `throw { status, message }` bestimmen.

### call {#call}

`POST /{schema}/call/{name}` ruft eine Prozedur oder Funktion der Datenbank auf, die das Schema deklariert
([`domain.procedures`](../schema/SchemaDefinition-Domain.md#procedure)), über ihren Namen in der Domain. Body `{ parameters?, options? }`: die Parameter nach Namen, oder eine
Liste in der Reihenfolge, in der das Schema sie deklariert. Es benötigt die Aktion `call`.

```sh
curl -X POST http://localhost:8080/call/countCustomers -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{ "parameters": { "country": "Germany" } }'
# {"out":{"total":2},"outList":[null,2],"rows":[]}
```

Die Antwort enthält die Ausgabeparameter nach Namen (`out`) und nach Position (`outList`), die Zeilen (`rows`) und den Wert
(`value`) einer Funktion.

### Interaktive Transaktionen {#transactions}

Mehrere Anfragen in einer [Transaktion](../usage/Transaction.md): Jedes `execute` oder `script` trägt ihre `id` im Header
`X-Data-Gateway-Transaction`. Sie benötigen `transactions.enabled` (sonst `403`) und die Aktion `transaction`.

| Methode | Pfad | Was sie tut |
| --- | --- | --- |
| `POST` | `/{schema}/transactions` | beginnt eine: `{ stage?, view? }` → `{ id, stage, view, expiresAt }` |
| `POST` | `/{schema}/transactions/{id}/commit` | übernimmt, was in ihr getan wurde |
| `POST` | `/{schema}/transactions/{id}/rollback` | macht es rückgängig |

Eine Anweisung nach der anderen: eine weitere währenddessen ergibt `409 TransactionBusyError`. Zu viele offene ergeben
`429 TooManyTransactionsError`, und eine beendete, abgelaufene oder fremde `404`. Die Limits stehen in der
[Konfiguration](Configuration.md#reference).

### execute-queued {#execute-queued}

!!! note "Hinweis"
    Noch nicht verfügbar: Das Gateway antwortet darauf mit `501`. Das Folgende beschreibt, wie es funktionieren soll ([Noch nicht verfügbar](Comparison.md#not-yet)).

`POST /{schema}/execute-queued` führt eine Abfrage im Hintergrund aus und sendet ihr Ergebnis in Blöcken an ein
Kafka-Topic. Es antwortet sofort mit der ID der Ausführung als JSON-String (`"…"`); die Nachrichten tragen die Schlüssel `<queueId>-<chunk>`. Body
`{ topic, query, data?, chunk?, options? }`. Es benötigt die Berechtigung `queue` (und `write`, wenn die Abfrage
schreibt) sowie eine `infrastructure.queue` in der `lambdaORM.yaml` des Schemas.

```sh
curl -X POST http://localhost:8080/execute-queued -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Countries.map(p => [p.iso3, p.name])", "topic": "countries", "chunk": 1000}'
```

Die Warteschlange eines Schemas wird in seiner `lambdaORM.yaml` konfiguriert (`config` ist die
[kafkajs](https://kafka.js.org/docs/configuration)-Konfiguration), wo auch Consumer deklariert werden können:

```yaml
infrastructure:
  queue:
    config: $QUEUE_CONFIG
    consumers:
      - name: syncInsights
        config: { groupId: group1 }
        subscribe: { topic: insights-sync, fromBeginning: true }
        execute: orm.execute(message.query, message.data, { stage: "insights" })
```

Über die [WebSocket API](WebSocket.md) teilt `query.executeQueued` mit `notify: true` der Verbindung zusätzlich mit,
wann die Ausführung endet.

### Benannte Abfragen {#named-queries}

Die Abfragen der [Projekte der Anwendung](../schema/SchemaDefinition-Application.md#queries)
(`type: query`) werden über ihren Namen bereitgestellt: Ein Client (oder ein Agent) verwendet eine kuratierte Abfrage,
statt eine eigene zu schreiben, und sieht ihren Text nie.

```yaml
# projects/northwind.yaml (application.projects of the lambdaORM.yaml)
name: Northwind
content:
  - name: customersOf
    type: query
    signature: Northwind.customersOf(country:string)
    description: the customers of a country, by their id
    body: Customers.filter(p => p.country == country).map(p => [p.id, p.city]).sort(p => p.id)
```

```sh
curl http://localhost:8080/queries -H "X-Api-Key: $KEY"
# [{ "name": "Northwind.customersOf", "description": "…", "parameters": [{ "name": "country", "type": "string" }],
#    "model": [{ "name": "id", "type": "string" }, { "name": "city", "type": "string" }],
#    "signature": "Northwind.customersOf(country:string)", "entity": "Customers", "writes": false, "reads": ["Customers"] }]
curl -X POST http://localhost:8080/queries/Northwind.customersOf -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{ "data": { "country": "Germany" } }'
```

- **Ihr Name** ist der, den ihre `signature` nennt, `[namespace.]name` (λORM 7): `Northwind.customersOf`. Eine
  Abfrage ohne Signatur, oder mit einer ohne Namespace, ist global: `customersOf`. Der Namespace ist frei (er muss nicht
  das Projekt sein), und ein Name kommt in der Anwendung nur einmal vor. In 7.x war er immer `<project>.<query>`; vor
  7.0.0 waren die Abfragen `application.queries`.
- `GET /queries` liefert für jede ihre `parameters`, das `model` ihrer Zeilen, ob sie schreibt (`writes`) und was sie
  liest (`reads`); auch ihre `signature` und die `entity` ihrer Zeilen (die, von der ihr Rumpf ausgeht).
- In der [Rolle des Aufrufers](Security.md#views): Eine Abfrage, die verwendet, was seine Rolle nicht hat, wird ihm
  nicht aufgelistet, und ihre Zeilen sind die seiner Rolle.
- Sie läuft als `execute`: Eine Abfrage, die schreibt, benötigt `write`, und das [Audit](Security.md#audit) nennt ihren
  `name`.
- Ihre Limits sind die ihrer [Rolle](Security.md#roles) und die des Gateways. Eigene Limits (`orm.schemas[].queries`) sind noch nicht
  verfügbar: Das Gateway warnt beim Start davor und ignoriert sie.
- Über [WebSocket](WebSocket.md#methods) `queries.list` und `queries.execute`; über [MCP](Mcp.md#named-queries) je ein
  Tool `query_[<namespace>__]<query>` (`query_Northwind__customersOf`: Ein Tool-Name hat keinen Punkt).
- Die Skripte der Projekte (`type: script`) werden über die [Administration](Admin.md#projects) gespeichert und
  getestet, aber REST, WebSocket und MCP stellen sie noch nicht bereit.

### Dateien {#files}

Die Eigenschaften, die [Dateien](Configuration.md#files) halten: für den Speicher signierte URLs (S3 mit
SigV4, Azure Blob mit einer SAS), nie die Bytes.

```sh
curl http://localhost:8080/files -H "X-Api-Key: $KEY"
curl -X POST http://localhost:8080/files/Products/photo/upload -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{ "name": "chai.png", "type": "image/png", "size": 48213 }'
# { "key": "products/Products/photo/0b1e….png", "url": "https://…", "method": "PUT", "headers": { … }, "expiresAt": "…" }
curl -X PUT "<url>" -H "Content-Type: image/png" --data-binary @chai.png
curl "http://localhost:8080/files/Products/photo/url?key=products/Products/photo/0b1e….png" -H "X-Api-Key: $KEY"
```

- Hochladen braucht `write` und bleibt innerhalb von `types` und `maxBytes` des Speichers; den Schlüssel bildet das
  Gateway (niemand überschreibt die Datei eines anderen). Danach kommt der Schlüssel mit einem `update` in die Zeile.
- Eine URL zum Lesen wird nur für einen Schlüssel signiert, den eine Zeile der [Rolle](Security.md#views) des Aufrufers
  hält; eine Eigenschaft, die seine Rolle nicht hat, ist `403`.
- Ein Typ außerhalb der `types` des Speichers ist `415 FileTypeError`; eine Größe über seinem `maxBytes`,
  `413 FileTooLargeError`.

## Schema-Methoden {#schema-methods}

Das Modell des Schemas. Sie benötigen `read`. Die Verbindungen der Quellen werden nie zurückgegeben.

| Methode | Route | Antwortet |
| --- | --- | --- |
| `GET` | `/{schema}/schema` | die Version und die Domäne des Schemas |
| `GET` | `/{schema}/schema/version` | die Version des Schemas |
| `GET` | `/{schema}/domain` | die Domäne: Entitäten (Eigenschaften, Beziehungen, Schlüssel, Indizes, Constraints) und Enums |
| `GET` | `/{schema}/entities` | die Entitäten |
| `GET` | `/{schema}/entities/{entity}` | eine Entität |
| `GET` | `/{schema}/enums` | die Enums |
| `GET` | `/{schema}/enums/{enum}` | ein Enum |
| `GET` | `/{schema}/sources` | die Quellen, mit Name und Dialekt |
| `GET` | `/{schema}/sources/{source}` | eine Quelle |
| `GET` | `/{schema}/mappings` | die Mappings (Entitäten auf Tabellen und Spalten) |
| `GET` | `/{schema}/mappings/{mapping}` | ein Mapping |
| `GET` | `/{schema}/mappings/{mapping}/{entity}` | das Mapping einer Entität |
| `GET` | `/{schema}/views` | die Views |
| `GET` | `/{schema}/stages` | die Stages, mit ihren Quellen |
| `GET` | `/{schema}/stages/{stage}` | ein Stage |
| `GET` | `/{schema}/typings` | die Domäne als TypeScript-Deklarationen (`text/plain`), für die Autovervollständigung eines Editors |
| `GET` | `/{schema}/search?q={text}` | die Entitäten, Eigenschaften und Beziehungen, deren Name den Text enthält, kompakt ([große Schemas](#large-schemas)) |
| `GET` | `/{schema}/describe?entities={A,B}` | einige Entitäten in je zwei Zeilen, und die unbekannten Namen mit den nächstliegenden |

```sh
curl http://localhost:8080/sources -H "X-Api-Key: $KEY"
```

```json
[ { "name": "catalog", "dialect": "PostgreSQL" }, { "name": "accounts", "dialect": "PostgreSQL" } ]
```

```sh
curl http://localhost:8080/entities/Categories -H "X-Api-Key: $KEY"
```

```json
{
  "name": "Categories",
  "primaryKey": ["id"],
  "uniqueKey": ["name"],
  "properties": [
    { "name": "id", "type": "integer", "required": true, "autoIncrement": true },
    { "name": "name", "type": "string", "length": 80, "required": true },
    { "name": "description", "type": "string", "length": 1000 }
  ],
  "relations": []
}
```

### Die Backups einer Source {#backups}

(9.45.0) Dorthin, wo die Source es sagt: ein [Storage des Gateways](Configuration.md#storages), `backup: { storage, path?, folder? }` (9.47.0), oder ein
eigenes Ziel, `backup: { type: file | ftp | s3, … }` (9.46.0; vorher nur in ihrer Verbindung), mit den Schlüsseln der Storages.

| Methode | Route | Was sie tut | Aktionen |
| --- | --- | --- | --- |
| `GET` | `/{schema}/sources/{source}/backups` | die Backups, das letzte zuerst, wohin sie gehen und die Wiederherstellungen dieses Gateways | `backup` |
| `POST` | `/{schema}/sources/{source}/backups` | startet eines (`{ objects?, encrypt? }`) | `backup` |
| `GET` | `/{schema}/sources/{source}/backups/{id}` | wie es vorangeht | `backup` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/stop` | hält es an; was es fertiggestellt hat, bleibt | `backup` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/resume` | macht beim letzten vollständigen Objekt weiter (`{ identity? }`) | `backup` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/cancel` | hält es an und löscht, was es geschrieben hat | `backup` |
| `DELETE` | `/{schema}/sources/{source}/backups/{id}` | löscht eines | `backup`, `destructive` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/restore` | stellt es wieder her (`{ target?, replace?, objects?, identity?, unsigned? }`) | `restore`; mit `replace` oder `unsigned` auch `destructive` |
| `GET` | `/{schema}/sources/{source}/restores/{id}` | wie eine Wiederherstellung vorangeht (`source`: das Ziel) | `backup` |
| `POST` | `/{schema}/sources/{source}/restores/{id}/cancel` | bricht eine Wiederherstellung ab | `restore` |

- Starten, Fortsetzen und Wiederherstellen antworten sofort mit **202** und dem Zustand: `running`, `stopping`, `stopped`,
  `cancelling`, `cancelled`, `completed`, `failed`.
- **409**: Auf der Source läuft schon ein Backup oder eine Wiederherstellung, der Zustand des Backups lässt das nicht zu, oder
  die Datenbank hat schon Objekte des Backups und `replace` wurde nicht verlangt. **400**: Die Source kennt kein Backup (ihr
  Dialekt), oder sie sagt nicht, wohin sie gehen.
- Ein fortgesetztes Backup ist nicht mehr von einem einzigen Zeitpunkt: `consistent` ist `false`.

#### Verschlüsselung und Signatur {#backup-encryption}

(9.48.0) Mit `encryption` im [Storage oder in seinem Pfad](Configuration.md#storages) werden die Backups verschlüsselt, bevor sie
das Gateway verlassen, und signiert. `encrypt` beim Starten sagt, ob eines verschlüsselt wird; ohne es, wie die Source es sagt
(`backup.encrypt`), oder, wenn sie nichts sagt, wie der Storage und sein Pfad. Unverschlüsselt wird es nur signiert; wo die
Verschlüsselung verlangt ist, wird `false` abgelehnt (409). Um ein verschlüsseltes wiederherzustellen, ist `identity` sein
privater Schlüssel: Er wird im Speicher verwendet und weder aufbewahrt noch ins Log geschrieben. Verwenden Sie HTTPS.

**Jedes Backup sagt, womit es erstellt wurde**, auch in der Liste und ohne es zu öffnen: `compression`
(`{ algorithm, level }`), `encrypted` und `encryption`: sein Algorithmus und, in `keys`, der SHA256 jedes öffentlichen
Schlüssels, für den es verschlüsselt wurde. `lambdaorm backup-keys` zeigt dieselbe Referenz neben jedem Schlüssel: Der private
eines beliebigen von ihnen öffnet es. Kein Schlüssel wird geschrieben. Eines von einem Gateway vor 9.48.0 ist mit gzip
komprimiert.

Es sagt auch `by`, wer es angefordert hat (der Benutzer oder der Schlüssel der Anfrage, nie was die Anfrage angibt), und
`elapsedMs`, wie lange es gedauert hat, ohne die Pausen zwischen Anhalten und Fortsetzen. Der Name ist dort sichtbar, wo die
Backups aufbewahrt werden.

`compression` beim Starten wählt, wie es komprimiert wird (`zstd` oder `{ "algorithm": "zstd", "level": 9 }`); ohne es, wie sein
Ziel es sagt. Es geschieht vor der Verschlüsselung.

Die Signatur wird geprüft, bevor die Datenbank angefasst wird. In einem Storage, der signiert, wird ein Backup ohne Signatur nur
mit `unsigned: true` wiederhergestellt (es braucht `destructive`): Eine Wiederherstellung führt die Anweisungen aus, die das
Backup mitbringt. `encrypted` und `signature` (`valid`, `invalid`, `untrusted`) stehen in seinem Zustand.

### Die Backups einer Stage {#stage-backups}

(9.45.0) Alle ihre Sources auf einmal, jede an ihr Ziel und mit derselben id.

| Methode | Route | Was sie tut | Aktionen |
| --- | --- | --- | --- |
| `GET` | `/{schema}/stages/{stage}/backups` | die Backups der Stage, das letzte zuerst | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups` | startet alle ihre Sources parallel (`{ encrypt? }`, 202) | `backup` |
| `GET` | `/{schema}/stages/{stage}/backups/{id}` | wie es vorangeht: die Summen, und jede Source in `sources` | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups/{id}/stop` | hält alle an; was jede fertiggestellt hat, bleibt | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups/{id}/resume` | setzt die fort, die nicht abgeschlossen sind (`{ identity? }`, 202) | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups/{id}/cancel` | bricht alle ab: Nichts wird behalten, auch nicht von denen, die schon fertig waren | `backup` |
| `DELETE` | `/{schema}/stages/{stage}/backups/{id}` | löscht es, von allen ihren Sources | `backup`, `destructive` |

- **Alle starten oder keine**: 400, wenn eine nicht sagt, wohin es geht, 409, wenn eine beschäftigt ist. Die Sources ohne
  Backup (eine API) stehen in `skipped`.
- Es ist `completed`, wenn jede Source es ist. Schlägt eine fehl, machen die anderen weiter, und die Stage kann fortgesetzt
  werden.
- Jede Source hat ihren eigenen Zeitpunkt: Einen gemeinsamen für mehrere Datenbanken gibt es nicht.
- Eine Source wird für sich wiederhergestellt, mit derselben id:
  `POST /{schema}/sources/{source}/backups/{id}/restore`.

### Große Schemas {#large-schemas}

Bei Hunderten von Entitäten ist die ganze Domäne zu viel, um sie vor einer Abfrage zu lesen. `/search` findet Namen
über einen Teil davon (`Products.cat` sucht nur in Products; ohne Treffer die nächstliegenden Namen), und `/describe`
liefert einige Entitäten in je zwei Zeilen. MCP hat dasselbe als [`schema_search` und `schema_describe`](Mcp.md#large-schemas).

```sh
curl "http://localhost:8080/search?q=Products.cat" -H "X-Api-Key: $KEY"
```

```json
{ "matches": [ "Products.categoryId: integer", "Products.category → Categories" ] }
```

```sh
curl "http://localhost:8080/describe?entities=Categories,Categorie" -H "X-Api-Key: $KEY"
```

```json
{
  "entities": [ "- Categories: id: integer (pk, auto); name: string (required)\n  relations: products → Products[]" ],
  "notFound": [ { "name": "Categorie", "didYouMean": [ "Categories" ] } ]
}
```

## Stage-Methoden {#stage-methods}

| Methode | Route | Antwortet | Berechtigung |
| --- | --- | --- | --- |
| `GET` | `/{schema}/stages/{stage}/exists` | `{ "exists": true }`, wenn der Stage erstellt wurde und ihre Zustandsdatei existiert | `read` |
| `GET` | `/{schema}/stages/{stage}/export` | die Zeilen aller Entitäten des Stages | `stage.export` |
| `POST` | `/{schema}/stages/{stage}/import` | importiert Zeilen (der Body ist ein Export) in die Entitäten des Stages | `stage.import` |

```sh
curl http://localhost:8080/stages/default/export -H "X-Api-Key: $KEY" > data.json
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: $BACKEND_KEY" -H "Content-Type: application/json" -d @data.json
```

## Zusammenfassung {#summary}

| Operation | REST | [MCP-Tool](Mcp.md#tools) | [WebSocket-Methode](WebSocket.md#methods) | Berechtigung |
| --- | --- | --- | --- | --- |
| execute | `POST /execute` | `orm_execute` | `query.execute` | `read` (Selects) / `write` |
| [Streaming](#streaming) | `POST /execute` mit `Accept: application/x-ndjson` | — | `query.stream`, `query.cancel` | `read` |
| Skript | `POST /script` | `orm_execute_script` | `query.script` | `script` |
| [Prozeduren](#call) | `POST /call/{name}` | `orm_call` | `procedure.call` | `call` |
| [Transaktionen](#transactions) | `POST /transactions`, `…/{id}/commit`, `…/{id}/rollback` | `transaction_*` | `transaction.*` | `transaction` |
| Ausführung in der Warteschlange (noch nicht verfügbar) | `POST /execute-queued` | `orm_execute_queued` | `query.executeQueued` | `queue` |
| plan | `POST /plan` | `orm_plan` | `query.plan` | `read` |
| metadata | `POST /metadata` | `orm_metadata` | `query.metadata` | `metadata.read` |
| model | `POST /model` | `orm_model` | `query.model` | `read` |
| parameters | `POST /parameters` | `orm_parameters` | `query.parameters` | `read` |
| constraints | `POST /constraints` | `orm_constraints` | `query.constraints` | `read` |
| [benannte Abfragen](#named-queries) | `GET /queries`, `POST /queries/{name}` | `query_[<namespace>__]<query>` | `queries.list`, `queries.execute` | `read` / `write` |
| [abonnieren](Changes.md#subscriptions) | `GET /subscribe` (SSE) | — | `subscribe.entity`, `subscribe.query`, `unsubscribe` | `read` |
| [eine Genehmigung](Security.md#approvals) (noch nicht verfügbar) | `GET /approvals/{id}` | `approval_status` | `approvals.status` | `read` / `write` |
| [Dateien](#files) | `GET /files`, `POST /files/{Entity}/{property}/upload`, `GET /files/{Entity}/{property}/url` | — | `files.list`, `files.upload`, `files.url` | `read` / `write` |
| Schema | `GET /schema` | `schema_get` | `schema.schema` | `read` |
| Schema-Version | `GET /schema/version` | `schema_version` | `schema.version` | `read` |
| Domäne | `GET /domain` | `schema_domain` | `schema.domain` | `read` |
| Entitäten | `GET /entities[/{entity}]` | `schema_entities` | `schema.entities`, `schema.entity` | `read` |
| Enums | `GET /enums[/{enum}]` | `schema_enums` | `schema.enums`, `schema.enum` | `read` |
| Backups | `/sources/{source}/backups…`, `/sources/{source}/restores…` | `backup_*` | `backups.*` | `backup`, `restore`, `destructive` |
| Backups einer Stage | `/stages/{stage}/backups…` | `stage_backup_*` | `stageBackups.*` | `backup`, `destructive` |
| Quellen | `GET /sources[/{source}]` | `schema_sources` | `schema.sources`, `schema.source` | `read` |
| Mappings | `GET /mappings[/{mapping}[/{entity}]]` | `schema_mappings` | `schema.mappings`, `schema.mapping`, `schema.entityMapping` | `read` |
| Views | `GET /views` | `schema_views` | `schema.views` | `read` |
| Stages | `GET /stages[/{stage}]` | `schema_stages` | `schema.stages`, `schema.stage` | `read` |
| Typings | `GET /typings` | — | `schema.typings` | `read` |
| Search | `GET /search?q=` | `schema_search` | `schema.search` | `read` |
| Describe | `GET /describe?entities=` | `schema_describe` | `schema.describe` | `read` |
| Stage existiert | `GET /stages/{stage}/exists` | `stage_exists` | `stage.exists` | `read` |
| Stage-Export | `GET /stages/{stage}/export` | `stage_export` | `stage.export` | `stage.export` |
| Stage-Import | `POST /stages/{stage}/import` | `stage_import` | `stage.import` | `stage.import` |
| Version | `GET /version` | `gateway_version` | `general.version` | — |
| Health | `GET /health` | `gateway_health` | `general.health` | — |
| ping | `GET /ping` | — | `general.ping` | — |

## Administration {#administration}

Auf dem [`management`-Transport](Transports.md#management) ([Administration](Admin.md)), unter `/admin`. Ein Workspace wird über seine Route in einem Segment benannt (`iot%2Fv1`; `~` die Wurzel). Jedes Lesen liefert seine Version (`ETag`); jedes Schreiben nennt die, die es ändert (`If-Match`, oder das Element wie gelesen): eine andere Version ist ein `412` mit dem aktuellen Stand.

| Methode | Route | | Berechtigung |
| --- | --- | --- | --- |
| `GET` | `/admin` | `{ enabled, can }`: was dieser Benutzer tun darf | — |
| `GET` / `POST` | `/admin/workspaces` | die Workspaces / ein neuer (`{ path, template?, copyOf?, name?, description?, text?, variables? }`: `text` seine `lambdaORM.yaml`, `variables` seine `.env`) | ein `.read` eines Abschnitts / `schema.admin` |
| `DELETE` | `/admin/workspaces/{route}?confirm={route}` | nach `.trash` | `schema.admin` |
| `GET` / `PUT` / `PATCH` | `/admin/workspaces/{route}/schema` | die `lambdaORM.yaml`; ersetzt; ein Element geändert (`{ op, at, value?, to?, expected? }`), oder mehrere auf einmal (`{ patches: [ … ] }`: alle, oder keines). `?complete=true` gibt die Views mit eigener Datei vollständig | ein `.read` eines Abschnitts (die ganze Datei, `config.read`) / `config.write`; ein Element, das `.write` seines Abschnitts |
| `GET` / `PUT` | `/admin/workspaces/{route}/view-file?file=` | die Datei einer [View](../schema/Views.md#file) / ersetzt | `infrastructure.read` / `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/stages/{stage}/routing` | jede Source eines Stage, mit ihrer Bedingung und den Entitäten, die sie nimmt | `infrastructure.read` |
| `GET` | `/admin/known-schemas[/{name}]` | die [bekannten Produkte](Admin.md#schema-wizard) | jede |
| `POST` | `/admin/schema-wizard/structure`, `…/preview`, `…/project` | die Tabellen einer Source, und das Schema mit den gewählten ([eine Source aus einer Datenbank](Admin.md#schema-wizard)); nichts wird geschrieben | `infrastructure.write`, `config.write` |
| `POST` | `/admin/workspaces/{route}/references` | wer ein Element verwendet | das `.read` seines Abschnitts |
| `POST` | `/admin/workspaces/{route}/sources/check` | öffnet eine Verbindung jeder Source des Schemas: welche sich öffnete, in welcher Zeit, und warum nicht (`{ stage?, sources?, timeout? }`) | `infrastructure.read` |
| `POST` | `/admin/workspaces/{route}/sources/test` | dasselbe für eine noch nicht gespeicherte Verbindung (`{ dialect, connection, name?, timeout? }`) | `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/structure?stage=`, `…/sources/{source}/structure?stage=` | die Tabellen, Spalten, Schlüssel und Relationen, die die Datenbanken eines Stage oder einer Source jetzt haben; nichts wird geschrieben | `infrastructure.read` |
| `POST` | `/admin/workspaces/{route}/agents-view` | fügt dem Schema die [View der Agenten](../ai/Roles.md) hinzu; `added: false`, wenn es sie schon hat | `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/sources/{source}/related` | was nur zu einer Source gehört: ihre Regeln in den Stages, ihre Entitäten, ihr Mapping und die Views, Rollen und Projekte, die mit nichts anderem arbeiten; was auch andere verwenden, wird gesondert genannt | `infrastructure.read`, `domain.read`, `application.read` |
| `POST` | `/admin/workspaces/{route}/sources/{source}/remove` | entfernt eine Source, ihre Regeln in den Stages und, was von dem gewählt ist, das nur ihr gehört (`{ views?, projects?, entities?, mapping?, version? }`), in einem einzigen Schreibvorgang oder gar nichts. Die Entitäten nehmen ihre Views mit; die Dateien der Projekte werden gelöscht; 412, wenn das Schema nicht die gelesene `version` ist. Die Datenbanken bleiben unberührt | `infrastructure.write`; `domain.write` für die Entitäten; `application.write` für die Projekte |
| `POST` | `/admin/validate` | `{ text }` → `{ valid, issues }` | `config.read` |
| `GET` / `PUT` | `/admin/workspaces/{route}/variables` | die Variablen der Verbindungen (nie ihr Wert) / gesetzt oder entfernt (`{ set?, remove? }`) | `infrastructure.read` / `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/files?dir=`, `…/files/content?path=` | die Dateien von `data/` und `src/` / der Text einer Datei (nie `.env`, `orm_state/` oder eine versteckte Datei) | `state.read` (`data/`), `sourceCode.read` (`src/`) |
| `GET` / `POST` | `/admin/expressions`, `/admin/expressions/check` | die Sprache der Ausdrücke (3xpr) / ein geprüfter Ausdruck (`{ expression, context? }`), für die Bedingung einer Quelle einer Stage | ein `.read` eines Abschnitts |
| `GET` / `PUT` | `/admin/session` | wo die IDE dieses Benutzers stand (ihre Tabs, was aufgeklappt war) / gespeichert | beliebig |
| `GET` / `PUT` / `POST` | `/admin/workbench`, `/admin/workbench/remove` | das Gespeicherte / gespeichert / entfernt | `read` / `workbench.write` |
| `GET` | `/admin/workspaces/{route}/commands` | die Stages und was ausgeführt werden darf | `read` |
| `POST` | `/admin/workspaces/{route}/commands/{command}/preview` | was er tun wird | die des Befehls |
| `POST` | `/admin/workspaces/{route}/commands/{command}` | führt ihn aus (`{ stage?, previewId?, force?, save? }`) → ein Job | die des Befehls |
| `GET` | `/admin/workspaces/{route}/jobs[/{id}]` | die letzten Jobs / einer mit seinem Ergebnis | `read` |
| `POST` / `GET` | `/admin/workspaces/{route}/build`, `…/build.zip` | der Code der Domäne in `src/` / als Zip | `sourceCode.write` |

Der [Verlauf eines Schemas](Admin.md#history): `GET /admin/workspaces/{route}/history` (`since`, `target`, `kind`,
`limit`, `cursor`; `config.read`). Noch nicht verfügbar: `GET …/files.zip?dir=` (ein Ordner von `data/` oder `src/`
als Zip) und `DELETE …/files?dir=src/…` (entfernt einen generierten Code).

Die [Benutzer und Rollen](Admin.md#roles): `/admin/users`, `/admin/roles`, `/admin/schemas/{path}/roles`, `…/keys`,
`…/revert`, `/admin/changes`, `/admin/access`, `/admin/scopes` (`roles`) und `/admin/state` (`roles` oder `persist`);
und von einer Sitzung `PUT /sessions/current/schemas/{schema}` ([Sitzungen](Transports.md#sessions)).

Die [Einstellungen](Admin.md#settings) des Gateways: `/admin/settings…`, und seine [Storages](Admin.md#storages):
`/admin/storages…` (`settings`).

Die [Projekte der Anwendung](Admin.md#projects): `GET …/projects`, `GET` / `PUT …/projects/{name}` und
`…/project-file?file=` (die Datei eines Projekts; `config.read` / `config.write`), `POST …/projects` (ein neues),
`POST` / `PUT …/project-elements` (ein Element hinzugefügt oder ersetzt; eine Funktion oder ein Skript nur, wenn ihre
Tests bestehen, sonst `422 FunctionTestsError`) und `POST …/function-tests` (`application.write`); der Befehl `test`.
Auch `POST …/project-elements/rename` und `DELETE …/project-elements`
(`{ project, folders?, name, to?, expected? }`: `412`, wenn es sich geändert hat, `409`, wenn der neue Name vergeben ist).
