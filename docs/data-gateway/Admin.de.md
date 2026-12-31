# Administration {#administration}

Mit seinem `management`-Port sind das Gateway und seine [UI](../ide/index.md) nicht mehr nur lesend: Schemas werden dort **angelegt,
bearbeitet und entfernt**, als YAML oder Element für Element, Gespeichertes (Abfragen, Skripte, Diagramme) wird in den
Workspaces geteilt, und die **Befehle der [CLI](../clients/cli/index.md)** laufen aus der UI. Alles liegt im Volume des
Gateways, ein Workspace pro Schema; das Gateway bemerkt Änderungen und stellt sie ohne Neustart bereit.

Aktivieren Sie sie dort, wo Menschen die Schemas modellieren (Entwicklung, eine gemeinsame Modellierungsumgebung). In der
Produktion, wenn die Schemas fertig im Volume liegen, lassen Sie `management` weg: Die Datentransporte funktionieren
genauso, und über das Gateway kann nichts die Schemas oder die Struktur der Datenbanken ändern.

## Aktivieren {#turning-it-on}

```yaml
transports:
  management:
    port: 9090               # without a port, no administration (and no IDE)
admin:
  maxFileBytes: 2MB          # the largest file that can be written
orm:
  schemas:
    - path: shop
      authorization:
        roles:                 # was das Gateway den Rollen von λORM von shop hinzufügt
          shop.analyst: { actions: [ workbench.write ] }
          shop.modeler: { stages: [ '*' ], actions: [ config.*, domain.*, infrastructure.*, application.*, ddl, sourceCode.write, workbench.write ] }
authorization:
  roles:                       # die Rollen der Administration: was nicht zu einem Schema gehört
    admin: { actions: [ roles, observability, persist, schema.admin, session.admin, settings ] }
  users:
    modeler: { roles: [ shop.shop.modeler ], keys: [ { name: modeler, value: $MODELER_KEY } ] }
    analyst: { roles: [ shop.shop.analyst ], keys: [ { name: analyst, value: $ANALYST_KEY } ] }
    ops:     { roles: [ admin, shop.default ], keys: [ { name: ops, value: $OPS_KEY } ] }
authentication:
  adapter: local
  type: apikey
```

Die Administration antwortet unter `/admin` des [`management`-Transports](Transports.md#management), mit dessen
Authentifizierung; `http` hat sie nicht. Ihre Aktionen werden **nie standardmäßig vergeben**: ein Benutzer hat sie
nur, wenn eine seiner [Rollen](Security.md#roles) sie gibt (`<schema>.default` hat jede seines Schemas). Jeder
Abschnitt des Schemas hat seine eigenen:

| Aktion | Erlaubt |
| --- | --- |
| `config.read` / `config.write` | die ganze `lambdaORM.yaml` des Workspace, ihre Validierung und ihre Historie / sie ersetzen, `pull`, `introspect`, `incorporate`, Name und Beschreibung des Schemas |
| `domain.read` / `domain.write` | seine Entitäten, Abstrakte und Enums / sie ändern |
| `infrastructure.read` / `infrastructure.write` | seine Mappings, Sources, Stages, Views und ihre Rollen, die Variablen seiner Verbindungen, die Outbox / sie ändern |
| `application.read` / `application.write` | seinen Abschnitt `application` / ihn ändern: seine [Projekte](#projects), ihre Elemente, die Tests ihrer Funktionen |
| `state.read` | die Dateien von `data/` |
| `sourceCode.read` / `sourceCode.write` | die Dateien von `src/` / dort den Code der Domäne erzeugen und ihn entfernen |
| `workbench.write` | Abfragen, Skripte, Diagramme, Panels und Leistungstests in den Workspaces speichern, ohne das Schema zu ändern |
| `ddl` | die Struktur der Datenbanken einer Stage ändern (`push`, `drop`, `migrate`) |
| `schema.admin` | Workspaces anlegen und entfernen (eine Rolle der Administration) |
| `session.admin` | jede [Sitzung](Transports.md#sessions) von `management` sehen (wer verbunden ist) und sie widerrufen (eine Rolle der Administration) |
| `roles` | die [Benutzer und Rollen](#roles), und wer hereinkommt (`/admin/access`, `/admin/scopes`) (eine Rolle der Administration) |
| `observability` | die [Observability](#observability) des Gateways (eine Rolle der Administration) |
| `persist` | [wo der Zustand liegt](#persist) (eine Rolle der Administration) |
| `settings` | (9.47.0) die [Einstellungen](#settings) des Gateways, seine [Storages](#storages) und woher seine [Variablen](Configuration.md#secrets) ihren Wert haben; zusammen mit `roles` auch seine ganze Konfiguration (eine Rolle der Administration) |

Ein `.write` gibt sein `.read`; mit irgendeinem `.read` wird das Schema gesehen, und die ganze `lambdaORM.yaml` nur mit
`config.read` (ohne sie die Abschnitte, die er lesen darf). Die Namen von 5.0 (`schemaRead`, `schemaWrite`,
`schemaAdmin`, `workbenchWrite`, `build`, `sessionAdmin`) stoppen das Gateway und nennen den neuen
([Von 5.0](Security.md#from-5-0)).

Mit `authentication: none` administriert niemand, außer mit `admin.allowAnonymous: true` (nur lokale Entwicklung).

## Workspaces im Volume {#workspaces-in-the-volume}

Jeder Ordner unter `orm.workspacePath` mit einer `lambdaORM.yaml` ist ein Schema, seine Route ist sein Pfad (`iot/v1`):

```text
/workspaces/iot/v1/
  lambdaORM.yaml     das Schema
  .env               die Variablen seiner Verbindungen
  workbench/         Gespeichertes: workbench.yaml, und projects/<name>.yaml für jedes Projekt
  data/              Exporte
  src/domain/        der Code von build (nach 4.0.0: src/<language>/domain/)
  orm_state/         der Zustand von λORM und das Protokoll jedes Befehls
```

!!! note "Hinweis"
    Noch nicht verfügbar: das Beobachten der Workspaces. Eine Änderung über die Administration lädt ihr Schema sofort
    neu; eine außerhalb des Gateways bearbeitete Datei wird gelesen, wenn das Gateway startet. Das Folgende beschreibt,
    wie es funktionieren soll.

Solange das Gateway läuft (`orm.watch`, standardmäßig an), beobachtet es sie:

- ein Ordner mit einer `lambdaORM.yaml`, der erscheint, ist ein **neues Schema**, sofort auf allen Transporten;
- eine `lambdaORM.yaml` oder `.env`, deren Inhalt sich geändert hat, **lädt ihr Schema blue-green neu**: die neue
  Version startet neben der aktuellen, die antwortet, bis die neue bereit ist. Startet die neue nicht (ein ungültiges
  YAML), **antwortet weiter die zuletzt gestartete**, und der Zustand des Schemas nennt den Grund (`pending`);
- ein Ordner, der verschwindet, nimmt sein Schema mit;
- andere Dateien (`workbench/`, `data/`) werden nur gemeldet ([`workspace.changed`](WebSocket.md#notifications)).

Die Dateiereignisse sind der schnelle Weg; ein Durchlauf alle `orm.watch.intervalMs` (5 s) sieht, was in manchen
eingehängten Volumes nicht ankommt. Was sich geändert hat, entscheidet der Inhalt, nicht das Ereignis. Eine Datei
kann auch außerhalb des Gateways bearbeitet werden (ein Editor, `git pull`): es geschieht dasselbe.

## Gleichzeitigkeit {#concurrency}

Zwei Personen, oder eine Person und ein Agent, überschreiben sich nicht:

- jedes Lesen liefert die **Version** des Gelesenen, und jedes Schreiben nennt die, die es ändert; eine andere Version
  ist ein `412` mit dem aktuellen Stand, und die UI zeigt beide zur Auswahl;
- ein Formular ändert **ein Element** (eine Entität, eine Eigenschaft, eine Source…): die Änderung eines anderen an
  einem anderen Element kollidiert nicht; am selben Element zeigt das Formular den aktuellen Stand;
- Schreibvorgänge in einem Workspace laufen nacheinander (eine Sperrdatei, auch zwischen Replikas auf demselben
  Volume), und jede Datei wird atomar geschrieben;
- Befehle laufen nacheinander pro Schema.

## Das Schema {#the-schema}

- **Als YAML:** die ganze `lambdaORM.yaml` in einem Editor, beim Tippen geprüft (jeder Fehler in seiner Zeile), mit
  Vervollständigung der Schlüssel jeder Stelle und der bekannten Werte (Typen, Dialekte, Entitäten, Enums, Mappings),
  gespeichert mit Strg+S.
- **Als Formulare:** jeder Abschnitt (Entitäten, Enums, Sources, Mappings, Stages) und jedes Element in einem
  Formular; Eigenschaften, Beziehungen, Indizes und Werte in Tabellen. **Umbenennen** benennt auch um, was das Element
  nennt (Beziehungen, Schlüssel, Indizes, Mappings, Stages, Views und ihre Rollen); **Entfernen** zeigt zuerst, wer es
  verwendet.
- **Eine View mit eigener Datei** ([`file`](../schema/Views.md#file)) wird wie die anderen geändert: Das Gateway
  schreibt sie dorthin, wo sie ist. Ihr Text wird mit `GET` / `PUT …/view-file?file=` gelesen und geschrieben.
- Was das Gateway schreibt, behält **die Kommentare, die Reihenfolge und den Stil** der Datei: neu ist nur, was sich
  geändert hat.
- Ein ungültiges Schema wird nicht geschrieben: die Prüfung umfasst das YAML, die Form, einen doppelten Namen in einer
  Liste, die Typen (ein λORM unbekannter Typ ist eine Warnung) und λORM beim Vervollständigen des Schemas, ohne
  Verbindung und ohne etwas daraus auszuführen.

## Die Verbindungen {#the-connections}

Die Variablen, die ein Schema nennt (`connection: ${SHOP_CNX}`), werden in der `.env` seines Workspace über die UI
(oder die API) gesetzt; sie zeigt, welche das Schema nennt, welche die `.env` definiert und welche Sources sie
verwenden. **Ein Wert wird nie angezeigt**, sobald er gesetzt ist. Eine Änderung lädt das Schema neu. Eine Variable
kann auch aus der Konfiguration des Gateways (`orm.schemas[].env`) oder seiner Umgebung kommen, die Vorrang vor der
`.env` hat.

## Eine Source aus einer Datenbank {#schema-wizard}

Der [Assistent einer neuen Source](../ide/SourceWizard.md) der IDE arbeitet mit diesen Routen. Jede antwortet, was sie
tun würde, und schreibt nichts, außer `known-mock`, das die Datei der Beispieldaten anlegt: Das Schema wird danach
geschrieben, wie jede andere Änderung.

| Methode | Route | | Berechtigung |
| --- | --- | --- | --- |
| `GET` | `/admin/known-schemas` | die [bekannten Produkte](../schema/KnownSchemas.md), jede Version eines Produkts für sich (`name`, `version`, `category`, `description`, `license`…; `dialects`, mit `Mock`, wenn es Beispieldaten hat; `public: true` bei einer öffentlichen Quelle) | eine Sitzung von `management` |
| `GET` | `/admin/known-schemas/{name}?version=` | eines: seine Datenbanken, jede mit ihren Entitäten und, bei einer öffentlichen Quelle, ihrer `connection`; und `mock`, wenn es Beispieldaten hat; ohne `version` die neueste | eine Sitzung von `management` |
| `POST` | `/admin/schema-wizard/structure` | die Tabellen einer Source, mit ihren Spalten: aus ihrer Verbindung, oder aus `known: { name, version?, dialect? }`, oder aus `openapi: { url }` oder `{ text }` | `infrastructure.write` (ein neues Schema, `schema.admin`) |
| `POST` | `/admin/schema-wizard/preview` | die `lambdaORM.yaml` mit den gewählten Tabellen und Spalten, ihr Diff und ihre Warnungen | `config.write`, und `infrastructure.write` mit einer neuen Verbindung (ein neues Schema, `schema.admin`) |
| `POST` | `/admin/schema-wizard/project` | die Abfragen eines bekannten Produkts, jede auf dem Gewählten geplant, mit dem Grund, warum eine es nicht sein kann | wie `preview` |
| `POST` | `/admin/workspaces/{schema}/known-mock` | legt die Beispieldaten von `known: { name, version? }` an: ein SQLite in `data/mock` des Workspace. Antwortet mit seiner `connection`, und `created: false`, wenn es schon da war | `infrastructure.write` |

`structure` und `preview` nehmen das `schema`, in das sie gehen, und die `source` (`{ name, dialect?, connection?
}`, mit den `variables`, die sie verwendet), oder `known` oder `openapi`; `preview` außerdem `stage`, `entities`,
`columns`, `names`, `tablePrefix` (aus den Namen der Entitäten weggelassen) und `entityPrefix` (ihnen
vorangestellt). `known.dialect: "Mock"` sind die Beispieldaten des Produkts: Die Source wird mit dem SQLite von
`known-mock` geschrieben, das vor dem Schreiben des Schemas angelegt wird. Mit `onlySource: true` (9.42.0) fügt
`preview` die Source einer neuen Verbindung ohne Entitäten hinzu und verbindet sich nicht mit ihr: für eine Engine ohne
Tabellen zum Lesen.

## Die Befehle {#the-commands}

Die Befehle der [CLI](../clients/cli/index.md) laufen im Worker des Schemas, mit seinen Verbindungen, als **Jobs**
(einer nach dem anderen pro Schema), über die **Aktionen** eines [Schemas, eines
Stage](../ide/Administration.md#the-schema-tab) oder einer [Source](../ide/Sources.md#actions) in der IDE:

| Befehl | Vor dem Ausführen zeigt die UI | Berechtigung |
| --- | --- | --- |
| `version` | — (die Versionen des Gateways und des Schemas) | `read` |
| `fetch` | — (vergleicht die Datenbanken mit dem Modell) | `read` |
| `export` | — (heruntergeladen oder in `data/` gespeichert, was `workbench.write` braucht) | `stage.export` |
| `push` | die Befehle pro Source und die, die Daten verlieren können (sie laufen nur mit `allowDestructive`) | `ddl` |
| `drop` | die Befehle; der Stage wird erneut eingegeben | `ddl` |
| `import` | die Zeilen jeder Entität | `stage.import` |
| `pull` | das Diff der `lambdaORM.yaml` | `config.write` |
| `introspect` | das Diff und die Zeilen der Daten | `config.write` |
| `incorporate` | das Diff und die Zeilen; danach lädt das Schema neu, `push` legt seine Tabellen an und die Zeilen werden importiert | `config.write`, `ddl`, `stage.import` |
| `build` | — (in `src/` geschrieben oder als `.zip` heruntergeladen) | `sourceCode.write` |
| `migrations` | — (die [Historie der Migrations](../schema/SchemaSynchronization-Migrations.md) der Stage) | `read` |
| `migrate` | das Rückgängigmachen jeder Migration nach der `version` und was davon Daten verlieren kann | `ddl` |
| `seed` | die Dateien des [Seeds](../schema/SchemaSynchronization-Seed.md) der Stage | `stage.import` |
| `test` | — (die Tests der Funktionen und Skripte der [Projekte](#projects); `{ functions? }`; mit `queries: true` auch, dass jede Abfrage der Projekte auf dem Stage geplant werden kann, und die Antwort ist `{ functions, queries }`) | `config.write` |

Ein Befehl, der die Datenbanken oder das Schema ändert, führt **genau die gezeigte Vorschau** aus, einmal, innerhalb
von 10 Minuten, und nur solange die `lambdaORM.yaml` die ist, mit der sie erstellt wurde (sonst
`409 PreviewRequiredError`); ein weiterer Befehl desselben Schemas, während einer läuft, antwortet mit `409 BusyError`.
Jeder Job hinterlässt sein Protokoll in `orm_state/jobs/`; `push`, `drop`, `import`, `migrate` und `seed` werden
[auditiert](Security.md#audit). Ein `push` oder ein `migrate`, dessen Vorschau Änderungen auflistet, die Daten verlieren
können (ein engerer Typ, eine kürzere Länge), führt sie nur mit `"allowDestructive": true` aus; ohne dies schlägt der
Job mit `DestructiveChangeError` fehl. Einer darf bis zu 30 Minuten dauern.

Über die API ist ein Befehl eine Vorschau und dann ein Job:

```sh
S="X-Data-Gateway-Session: $TOKEN"
curl -X POST http://data-gateway:9090/admin/workspaces/~/commands/push/preview -H "$S" -H "Content-Type: application/json" -d '{"stage": "default"}'
# {"previewId":"…","stage":"default","sentences":[…],"expiresAt":"…"}
curl -X POST http://data-gateway:9090/admin/workspaces/~/commands/push -H "$S" -H "Content-Type: application/json" -d '{"stage": "default", "previewId": "…"}'
# 202 {"id":"…","command":"push","status":"running",…}
curl http://data-gateway:9090/admin/workspaces/~/jobs/<id> -H "$S"
```

## Die Projekte der Anwendung {#projects}

Die [Anwendung](../schema/SchemaDefinition-Application.md) eines Schemas besteht aus Projekten, jedes in seiner eigenen
Datei neben der `lambdaORM.yaml` (`projects/northwind.yaml`). Eine Änderung an der Datei eines Projekts über die
Administration lädt sein Schema neu.

- **Seine Datei:** `GET` / `PUT /admin/workspaces/{route}/projects/{name}`, nach dem Namen des Projekts, und
  `…/project-file?file=projects/northwind.yaml`, nach ihrem Pfad, wie `application.projects[].file` ihn nennt (nur eine
  Datei, die die `lambdaORM.yaml` deklariert): ihr Text und ihre Version (`If-Match`; `412` mit dem aktuellen Text,
  `428` ohne), geprüft, wie λORM ein Projekt prüft (`422` mit seinen Problemen). `GET …/projects` listet sie. Mit
  `config.read` / `config.write`.
- **Ein neues Projekt:** `POST …/projects` `{ name, file?, description? }` schreibt seine Datei (standardmäßig
  `projects/<name>.yaml`) und seinen Verweis in `application.projects`; `409`, wenn das Projekt oder die Datei schon da
  ist.
- **Ein Element:** `POST …/project-elements` `{ project, folders?, element }` fügt einem Projekt oder einem seiner
  Ordner einen Ordner, eine Abfrage, ein Skript, einen Listener, einen Task oder eine Funktion hinzu (`409`, wenn sein
  Name im Projekt ist); `PUT` `{ project, folders?, element, expected? }` ersetzt eines, wenn es noch das gelesene ist
  (sonst `412` mit dem aktuellen), mit seinem Namen und seinem Typ. Die Kommentare der Datei bleiben erhalten.
- **Umbenannt**: `POST …/project-elements/rename` `{ project, folders?, name, to, expected? }`. Eine Abfrage,
  ein Skript oder eine Funktion ändert auch den Namen ihrer Signatur (ihr Namespace bleibt) und die Aufrufe ihrer
  eigenen Tests; was andere Elemente mit dem alten Namen aufrufen, ändert sich nicht. `412`, wenn es sich seit dem
  Lesen geändert hat, `409`, wenn `to` im Projekt vergeben ist. Die Antwort ist
  `{ project, file, version, element, called?, tests? }`.
- **Entfernt**: `DELETE …/project-elements` `{ project, folders?, name, expected? }` (ein Ordner mit seinem
  Inhalt; `412` wie oben).
- Hinzufügen, Ändern, Umbenennen und Entfernen benötigen `application.write`.

**Eine Funktion oder ein Skript wird nur gespeichert, wenn ihre Tests bestehen.** Die Datei wird geschrieben, das
Schema lädt mit ihr neu und ihre Tests laufen unter dem Namen, den ihre Signatur nennt, `[namespace.]name` (eine
Funktion in 3xpr und auf einer Quelle jedes Dialekts der ersten Stage; ein Skript in einer Transaktion, die
zurückgerollt wird); die Antwort enthält ihre Ergebnisse in `tests`. Startet das Schema nicht oder schlägt ein Test
fehl, wird die Datei zurückgesetzt und die Antwort ist `422`: `FunctionTestsError` mit `details.tests` oder
`SchemaStartError`. Eine Umbenennung wird ebenso geprüft (die Tests unter dem neuen Namen), ein Entfernen nur daran, ob
das Schema startet.

**Die Tests:** `POST …/function-tests` `{ functions?, stage? }` führt die Tests der Funktionen und Skripte der
Projekte aus (nach Name, `Crm.fullName`, nach Namespace oder nach Projekt; alle, wenn keiner genannt wird), mit
`executeTests` von λORM im Worker des Schemas, und antwortet mit ihren Ergebnissen pro Dialekt. λORM behält sie: Eine
Funktion oder ein Skript ist gesperrt, bis ihre Tests bestehen (`application.write`). Der Befehl `test` führt sie als
Job aus.

```sh
S="X-Data-Gateway-Session: $TOKEN"
curl -X POST http://data-gateway:9090/admin/workspaces/~/project-elements/rename -H "$S" -H "Content-Type: application/json" \
  -d '{"project": "Northwind", "name": "customersOf", "to": "customersByCountry"}'
# {"project":"Northwind","file":"projects/northwind.yaml","version":"…","element":"customersByCountry","called":"Northwind.customersByCountry"}
curl -X POST http://data-gateway:9090/admin/workspaces/~/function-tests -H "$S" -H "Content-Type: application/json" \
  -d '{"functions": ["Crm.fullName"]}'
```

Die Skripte der Projekte werden gespeichert und getestet, aber REST, WebSocket und MCP stellen sie noch nicht bereit;
die Abfragen sind die [benannten Abfragen](Rest.md#named-queries).

## Gespeichertes {#workbench}

Mit `workbench.write` werden Projekte, Ordner, Abfragen, Skripte, Diagramme, Panels und Leistungstests des Explorers in
`workbench/` jedes Workspace gespeichert, und alle mit Zugriff auf das Schema sehen sie (sie lassen sich mit git neben dem
Schema versionieren). Ohne sie bleiben sie im Browser. Ein neuer Workspace hat sein `workbench/`.

Die Wurzel nennt die Projekte und enthält, was in keinem von ihnen ist; jedes Projekt ist eine Datei, mit allem darin:

```yaml
# workbench/workbench.yaml
projects:
  - { name: Sales, file: projects/Sales.yaml }
content:
  - { type: query, name: Countries, id: 1f…, query: Countries }
```

```yaml
# workbench/projects/Sales.yaml
name: Sales
id: 8c…
description: Customers and their orders
content:
  - type: folder
    name: By year
    id: 2a…
    content:
      - { type: query, name: Orders, id: 77…, mode: query, query: "Orders.page(1, 10)", data: "{}", options: "{}" }
  - { type: diagram, name: Model, id: 5b…, entities: [Orders, Customers] }
  - { type: performanceTest, name: Load, id: 9e…, definition: "steps: …" }
```

- Sie lassen sich von Hand schreiben: Ein Element ohne `id` hat seinen Ort als id, bis es gespeichert wird, und `data` und
  `options` dürfen YAML sein. Die Datei eines Projekts ist eine beliebige von `workbench/`, die die Wurzel nennt; eine, die
  keine Wurzel nennt, wird nicht gelesen.
- Eine Änderung schreibt nur die Dateien, deren Inhalt sich ändert. Eine Datei mit etwas Unverständlichem (kein YAML, ein
  Element eines anderen Typs, eine id, die einem anderen gehört) wird als Problem gezeigt und nie geschrieben: Die
  Änderung, die sie schreiben würde, ist ein `409`.
- **Bis 9.40** gab es eine Datei pro Element (`Sales/By year/Orders.query.yaml`): Sie werden weiterhin gelesen, und die
  erste Änderung wandelt sie in diese Form um, mit denselben ids. Ein Gateway vor 9.41 liest die neuen Dateien nicht.
- Die Berichte der Leistungstests liegen in `workbench/.reports/`, jeder in einer Datei, die letzten 50 jedes Tests. Es sind
  Ergebnisse: Nehmen Sie sie nicht in git auf.

| Methode | Route | |
| --- | --- | --- |
| `GET` | `/admin/workbench` | was in jedem Workspace gespeichert ist, den die Zugangsdaten sehen, jedes Element mit seiner Version |
| `PUT` | `/admin/workbench` | Elemente gespeichert, verschoben oder umbenannt, jedes mit der Version, mit der es gelesen wurde (`412`, wenn es sich seitdem geändert hat) |
| `POST` | `/admin/workbench/remove` | Elemente entfernt, mit ihren Versionen |
| `GET` | `/admin/workbench/reports?schema=&test=` | (9.41.0) die Berichte eines Leistungstests, der letzte zuerst |
| `PUT` | `/admin/workbench/reports?schema=` | bewahrt einen auf: `{ id, test, report, … }` |
| `POST` | `/admin/workbench/reports/remove?schema=` | `{ test, ids? }`: diese, oder alle des Tests |

Die Schreibvorgänge nehmen die Sperre des Workspaces (`.lambdaorm.lock`), sodass zwei Schreibvorgänge in einen Workspace
nacheinander laufen.

## Stages und ihre Quellen {#stages-and-their-sources}

In einer Stage hat jede Quelle eine `condition`, einen Ausdruck, der entscheidet, welche Sätze zu ihr gehen (die erste
Quelle, deren Bedingung wahr ist; eine letzte ohne Bedingung nimmt den Rest). Die IDE schreibt sie mit Vorschlägen, und
das Gateway prüft sie während der Eingabe (`/admin/expressions/check`): Eine Bedingung, die sich nicht parsen lässt, ist
ein Fehler des Schemas, eine Variable, die nicht zu einem Satz gehört (`entity`, `action`, `category`, `type`, `read`,
`write`, `dml`, `ddl`), eine Warnung.

## Dateien und wo jeder stand {#files-and-where-each-one-was}

- Die Dateien von `data/` und `src/` können aufgelistet und gelesen werden (`/admin/workspaces/{route}/files`), nie die
  `.env`, `orm_state/` oder eine versteckte Datei.
- Wo die IDE jeder Zugangsdaten stand (ihre Tabs und deren Entwürfe, was aufgeklappt ist), speichert das Gateway in
  seinem [Zustand](Configuration.md#state) (`GET` / `PUT /admin/session`; `{ "state": null }` vergisst ihn): das SQLite
  des Volumes oder die von allen Replikas geteilte `state.source`. Er übersteht einen Neustart, und ein Neuladen oder
  ein anderer Browser beginnt dort. Ohne Zustand wird er im Speicher gehalten.
- Das Schreiben von Dateien in `data/` und `src/` aus der Administration und ihr Herunterladen als Zip (`files.zip`)
  sind noch nicht verfügbar.

## Der Verlauf eines Schemas {#history}

Jede über die Administration gemachte Änderung (die ganze `lambdaORM.yaml`, ein Element davon, die `.env`, die Datei
eines Projekts, ein neues Projekt, ein Element eines Projekts) ist ein Ereignis `schema.change` in
`<paths.logs>/changes.jsonl` des Workspaces: wer sie gemacht hat, das Ziel, das Element vorher und nachher, ihr JSON
Patch und die Versionen. Ein Wert der `.env` wird nie geschrieben.

```sh
curl "http://data-gateway:9090/admin/workspaces/~/history?target=domain/entities&limit=20" -H "X-Data-Gateway-Session: $TOKEN"
```

`GET /admin/workspaces/{route}/history` liest ihn, das Neueste zuerst: `since` (eine ISO-Zeit), `target` (womit es
beginnt, `domain/entities/Orders`), `kind`, `limit` (standardmäßig 50, höchstens 500) und `cursor` (die nächste Seite).
Es braucht `config.read`.

## Migrationen, Seed und Routing {#since-4-1-0}

Auch über die Administration: die Befehle `migrations`, `migrate` und `seed` sowie die Änderungen, die Daten verlieren
können, in `push` (oben); der [Verlauf eines Schemas](#history); das **Routing einer Stage**
(`…/stages/{stage}/routing`: jede Source mit ihrer Bedingung und den Entitäten, die sie nimmt, und die, die keine
Source nimmt) und `build` pro Sprache (`src/<language>/domain/`), mit nur dem Modell oder nur den Repositories, ein
generierter Code als Zip heruntergeladen oder entfernt.

## Ereignisse der Outbox {#since-4-2-0}

!!! note "Hinweis"
    Noch nicht verfügbar: Diese Routen antworten mit `501`.

Die Ereignisse der [Outbox](Changes.md#retries-and-dead-events) eines Schemas: `GET /admin/workspaces/{route}/outbox?status=dead`
listet die, die zu oft fehlgeschlagen sind, mit ihrem Fehler (`infrastructure.read`), und
`POST …/outbox/{id}/retry` setzt eines wieder auf ausstehend (`infrastructure.read` und `ddl`).

## Schreibvorgänge, die auf eine Person warten {#since-4-3-0}

!!! note "Hinweis"
    Noch nicht verfügbar: Diese Routen antworten mit `501`.

Die [Schreibvorgänge, die auf eine Person warten](Security.md#approvals): `GET /admin/workspaces/{route}/approvals?status=pending`
listet sie, jeden mit dem Anfragenden, seiner Abfrage oder seinem Skript, seinen Daten und den Anweisungen, die er
ausführen würde; `POST …/approvals/{id}/approve` führt ihn als der Anfragende aus, `…/reject { reason }` verwirft ihn.
Beide brauchen `approve`, und nie durch den Anfragenden.

## Benutzer und Rollen {#roles}

<span id="since-4-4-0"></span>Mit der Aktion `roles` wird alles der [Autorisierung](Security.md#users) aus der Administration geändert: die Benutzer,
die Rollen der Administration und was das Gateway den Rollen von λORM jedes Schemas hinzufügt, auch die des YAML. Die
Rollen von λORM selbst werden in der `lambdaORM.yaml` geändert (`infrastructure.write`).

| Methode | Route | |
| --- | --- | --- |
| `GET` / `PUT` / `DELETE` | `/admin/users[/{name}]` | die Benutzer / einer angelegt oder geändert (`{ config: { roles, context, password, keys }, reason? }`) / entfernt |
| `POST` | `/admin/users/{name}/keys` | `{ name }`: ein neuer Schlüssel des Benutzers, einmal gezeigt |
| `GET` / `PUT` / `DELETE` | `/admin/roles[/{name}]` | die Rollen der Administration (`{ config: { actions } }`) |
| `GET` / `PUT` / `DELETE` | `/admin/schemas/{path}/roles[/{name}]` | was das Gateway einer Rolle von λORM eines Schemas hinzufügt (`{ config: { stages, actions, maxRows, maxTotalRows, maxBytes, maxQueriesPerMinute, timeout, approval } }`); der Name ist die `view.role` oder die View (`crm.company`), der Pfad in einem Segment (`iot%2Fv1`, `~` die Wurzel) |
| `POST` | `…/{name}/revert` | ein Benutzer oder eine Rolle zurück zu dem, was das YAML sagt |
| `GET` | `/admin/changes` | wer was wann geändert hat, vorher und nachher |
| `GET` | `/admin/scopes` | die Rollen von λORM (`view.role`), die Stages und die Entitäten jedes bedienten Schemas |
| `GET` | `/admin/state` | wo das Gateway seinen [Zustand](#persist) hält (`roles` oder `persist`) |

- Ein `PUT` eines Benutzers: ein neues `password` (sein Hash wird gespeichert; ohne es das, das er hatte), `keys` die
  Namen derer, die er behält. Die Passwörter und die Schlüssel werden als Hashes gespeichert; ein Schlüssel wird nur
  einmal gezeigt, wenn er angelegt wird (`dgk_…`).
- Was aus dem YAML kommt und aus der Administration geändert wird, wird im
  [Zustand des Gateways](Configuration.md#state) gespeichert (die Tabelle `dg_access_items`) und hat Vorrang vor dem YAML,
  auch beim Neustart; was entfernt wird, bleibt entfernt, obwohl das YAML es hat. `revert` geht zum YAML zurück.
- Niemand gibt sich eine Rolle oder eine Aktion, die er nicht hat (`403`), und irgendeine Rolle der Administration
  behält immer die Aktion `roles`.
- Jede Änderung geht nach `/admin/changes` mit wer, wann, vorher, nachher und ihrem Grund (nie ein Passwort oder ein
  Schlüssel) und erreicht die Replikas: jede liest sie neu, wenn sie sich ändern (innerhalb von `state.refresh`,
  standardmäßig 30 s). Eine Sitzung von `management` nimmt die Rollen ihres Benutzers bei jeder Anfrage: eine Änderung
  gilt sofort, und ein entfernter Benutzer verliert seine Sitzungen.
- Wer einen Workspace anlegt, behält dessen `<schema>.default`.

## Wer hereinkommt {#access}

- **`GET /admin/me`** (beliebige Zugangsdaten, über sich selbst): sein Benutzer, wie er hereingekommen ist, seine
  Rollen der Administration und, pro Schema, seine Rolle von λORM mit ihren Stages, was sie pro Entität liest und
  schreibt, und seine Aktionen. Die Seite einer Verbindung der [IDE](../ide/Connections.md) zeigt es.
- **`GET /admin/access`** (Aktion `roles`): wie man hereinkommen kann, wie die Konfiguration es sagt: die Methoden der
  Authentifizierung jeder Ebene (global, Transport, Schema), Aussteller und Claims einer Methode `jwt`, und die
  Aktionen jeder Art von Rolle. **Nie ein Geheimnis.**

## Die Observability {#observability}

!!! note "Hinweis"
    Noch nicht verfügbar: Diese Routen antworten mit `501`.

Mit der Berechtigung `observability`: `GET /admin/observability` gibt die geltende
[Observability](Configuration.md#observability) und woher sie kommt; `PUT /admin/observability` `{ config, reason }`
ersetzt ganze Abschnitte (`exporter`, `traces`, `metrics`, `logs`, `explore`), geprüft wie das YAML (der Exporter trägt
nie Header: sie gehören in `OTEL_EXPORTER_OTLP_HEADERS`); `DELETE` kehrt zum YAML zurück.

- Sie wird im Zustand des Gateways gespeichert, über dem YAML, mit wer sie geändert hat und warum.
- **Sofort angewendet:** der Edge startet neu, und die Worker der Schemas, deren SDK sich ändert, werden blue-green neu
  geladen (laufende Anfragen enden im alten), in jeder Replika.

## Wo der Zustand liegt {#persist}

!!! note "Hinweis"
    `GET /admin/state` funktioniert. Zu ändern, wo der Zustand liegt (`/admin/persist`), ist noch nicht verfügbar: Diese
    Routen antworten mit `501`.

`GET /admin/state` (Berechtigung `roles` oder `persist`) sagt, wo das Gateway seinen
[Zustand](Configuration.md#state) hält (das SQLite des Volumes, eine Datenbank über λORM, Speicher), wie er gelesen wird,
wie oft die Replikas ihn neu lesen, ob er jetzt lesbar ist, und das `lambdaORM.yaml` seines Systemschemas; die
Verbindung ohne Geheimnisse. Mit der Berechtigung `persist` wird er geändert:

- `PUT /admin/persist/connection` `{ dialect, connection, reason }`: eine andere Datenbank (`SQLite`, `PostgreSQL`,
  `MySQL`, `MariaDB`, `SqlServer`, `Oracle`; die Verbindung darf Variablen nennen, `$STATE_DB`).
- `PUT /admin/persist/schema` `{ text, reason }`: das bearbeitete `lambdaORM.yaml` des Zustands, von dem sich nur das
  Mapping ändert (die Tabelle jeder Entität und ihre Spalten).
- `DELETE /admin/persist`: zurück zu `state` des YAML.
- Es wird in `.data-gateway/persist.yaml` des Volumes gespeichert (braucht `orm.workspacePath`), das beim Start
  `state.source` und `state.mapping` des YAML ersetzt.
- **Der Zustand wird mit λORM kopiert:** `push` der Tabellen am neuen Ort, `export` des aktuellen und `import` in den
  neuen. Eine neue Datenbank, die schon einen Zustand hat, wird abgelehnt (`409`); ein SQLite, das einen hatte, wird
  beiseitegelegt (`.bak-<Zeit>`); scheitert die Kopie, ändert sich nichts. Danach startet das Gateway seinen Edge neu
  und lädt die Schemas mit der neuen Quelle; die Sitzungen bleiben (sie wurden kopiert), und die alten Tabellen werden
  nicht gelöscht.

## Die Einstellungen {#settings}

Seit 9.47.0. Mit der Aktion `settings`, unter `/admin/settings`. Die ganze Konfiguration sagt, wer die Benutzer sind: Um sie
zu lesen oder zu ersetzen, braucht es auch `roles` (**＋**).

| Methode | Route | |
| --- | --- | --- |
| `GET` | `/admin/settings` | die Version, wo die Konfigurationsdatei liegt und ob sie geschrieben werden kann, die Schemas, die Abschnitte, die auf den nächsten Start warten (`restart`), und wo Zugangsdaten statt einer Variable stehen (`plainSecrets`) |
| `GET` / `PUT` | `/admin/settings/config` | ＋ die `data-gateway.config.yaml` / ersetzt (`{ text, version }`; `412`, wenn sie sich geändert hat). Eine, mit der das Gateway nicht starten würde, wird abgelehnt (`422`) |
| `GET` / `PUT` / `DELETE` | `/admin/settings/repository` | das [Repository](Configuration.md#repository); `POST …/test` sagt, ob es antwortet |
| `GET` / `PUT` / `DELETE` | `/admin/settings/vault` | der [Vault](Configuration.md#vault); `POST …/test` nennt die Namen seiner Variablen, nie ihre Werte (**noch nicht verfügbar**: ein Gateway nach 9.52.2) |
| `GET` | `/admin/settings/variables` | die Variablen der Konfiguration und jedes Schemas: woher jede ihren Wert hat (`from`: `file` des [Deployments](Configuration.md#secrets), `environment`, `.env` oder `null`), wann er sich geändert hat und ob er auf einen Neustart wartet; nie der Wert |
| `GET` | `/admin/settings/download` | ＋ ein `.zip` mit allen Dateien der Konfiguration |
| `POST` | `/admin/settings/upload` | ＋ der Body ist ein solches `.zip` oder eine `data-gateway.config.yaml`: antwortet, was sich ändern würde |
| `POST` | `/admin/settings/pull` | ＋ was das Repository ändern würde |
| `POST` | `/admin/settings/apply/{id}` | ＋ schreibt, was `upload` oder `pull` gezeigt hat: alles oder nichts |
| `POST` | `/admin/settings/push/preview`, `/admin/settings/push` | ＋ was sich im Repository ändern würde / ein Commit damit (`{ message?, replace? }`) |

Diese Dateien sind die `data-gateway.config.yaml` und, in `schemas/<route>/` (`schemas/_/` das an der Wurzel), der Workspace
jedes Schemas: seine `lambdaORM.yaml`, seine Projekte und Views, `data/`, `src/` und `workbench/`. Nie die `.env`, was das
Gateway für sich selbst schreibt (`.data-gateway/`, der Zustand, die Logs, die Berichte), Datenbanken, Dateien über 5 MB und
auch nicht die in der Administration angelegten Benutzer und Rollen, die in ihrem [Zustand](#persist) liegen.

- **Was kommt, wird zuerst gezeigt.** `upload` und `pull` schreiben nichts: Sie antworten mit den Dateien, die sich ändern,
  den Variablen, die hier keinen Wert haben, und dem, was falsch ist. `apply` schreibt genau das, wenn sich inzwischen nichts
  geändert hat (`409`). Was es ersetzt, wird in `.data-gateway/settings/<date>.zip` der Workspaces aufbewahrt.
- Ein Schema, das nicht dabei ist, bleibt, wie es ist; ein neues wird sofort bereitgestellt (es braucht
  `orm.workspacePath`).
- **`push` verliert nicht die Arbeit anderer:** Hat das Repository Änderungen, die dieses Gateway nicht geholt hat, antwortet
  es `409`, außer mit `replace: true`. Es sendet auch keine Zugangsdaten: Stehen welche in einer Datei statt in einer
  Variable, stoppt es (`422`, mit der Stelle).
- Die Storages, das Repository und die Schemas gelten sofort. Die anderen Abschnitte, wenn das Gateway neu startet.
- **Die Datei muss beschreibbar sein.** Mit `:ro` eingebunden, wie in den Beispielen, kann sie gelesen, heruntergeladen und
  per `push` gesendet, aber nicht geändert werden (`409`).

## Die Storages {#storages}

`GET /admin/storages` antwortet mit den [Storages](Configuration.md#storages) und den Sources, die jeden verwenden.
`PUT /admin/storages/{name}` legt einen an oder ändert ihn, `DELETE` nimmt ihn aus der Konfiguration (was er enthält, bleibt
dort), und `POST /admin/storages/test` schreibt eine kleine Datei, liest und löscht sie. Einer, den eine Source verwendet,
wird weder entfernt noch umbenannt und verliert auch den verwendeten Pfad nicht (`409`). Sie brauchen `settings`; wer
`infrastructure.read` oder `backup` hat, sieht nur die Namen, um einen zu wählen.

## Über MCP {#over-mcp}

Ein Agent arbeitet an einem Schema mit den Tools seines MCP: er liest und bewertet das Modell, ändert es
(`model_patch`), speichert in der Workbench und führt die Befehle mit Vorschau aus (`command_preview`, `command_run`),
mit den Rechten seiner Rolle; die schreibenden Tools nur mit `mcp.workWrites: true`. Management hat ein eigenes MCP,
`POST /admin/mcp`, mit den Tools `admin_*` (schreibend mit `mcp.adminWrites: true`). Siehe [KI-Agenten](../ai/Tools.md).

## Die API {#the-api}

Die REST-Routen stehen in der [REST-API](Rest.md#administration); ein Workspace wird über seine Route in einem
URL-Segment benannt (`iot%2Fv1`).
