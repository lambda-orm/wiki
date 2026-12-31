# Tools

Das MCP eines Schemas hat **73 Tools** (eines mehr pro benannter Abfrage), in Familien. **Ein Agent sieht nur die, die
seine Anmeldedaten benutzen dürfen**: Die Liste, die er von `tools/list` bekommt, hängt von seinen Rollen und der
Konfiguration des Gateways ab. Jedes Tool hat ein Eingabe- und ein Ausgabeschema und Beispiele, damit das Modell weiß,
was es senden soll und was es zurückbekommt.

Die Liste steht auch in der IDE unter *Administration › Sicherheit › Berechtigungen*: jedes Recht mit
den Tools, die es zeigt. Damit entscheidet man, was man einer Rolle gibt.

## Wer ein Tool sieht {#who-sees-a-tool}

Ein Tool wird gelistet, wenn **alles** davon gilt:

1. **Seine Anmeldedaten haben eines seiner Rechte** (*Recht*) im Schema: `read` und `write` kommen aus der View
   seiner Rolle (sie liest oder schreibt eine Entität), der Rest sind die `actions` seiner Rolle
   ([Aktionen](../data-gateway/Security.md#permissions)). *Alle Anmeldedaten*: `docs_search`, `docs_read`.
2. **Die Konfiguration bietet es an** (*Braucht*):
    - `mcp.workWrites: true` für die schreibenden Arbeits-Tools (Workbench, Modell, Projekte, `command_run`);
    - `freeQueries` (Standard `true`): mit `false` hat der Agent keine freien Abfragen, nur die benannten und das Schema;
    - `scripts.enabled`, `transactions.enabled` für Skripte und Transaktionen;
    - `mcp.tools.include` / `exclude` (global oder pro Schema) verkleinern die Liste nach Namen.
3. Beim Aufruf wird **die Anfrage autorisiert** wie jede andere: die Aktion auf dieser Stage, der Zugriff seiner View
   auf jede Entität, sein `maxRows`. Ein gelistetes Tool kann trotzdem `403` antworten für eine Entität oder Stage, die
   seine Rolle nicht hat.

Die Hinweise `readOnlyHint` und `destructiveHint` sagen dem Client, welche Tools Daten ändern, damit er vorher fragen
kann; sie blockieren nichts.

## Die Tools eines Schemas

Wenn Ihr Agent nur abfragt, genügen die ersten drei Familien: abfragen, eine Abfrage ansehen und das Schema lesen.

### Die Daten abfragen {#query}

| Tool | Was es tut | Recht (eines) | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `orm_execute` | führt eine Abfrage aus (ein select, oder ein insert/update/delete, wenn seine Rolle schreibt) | `read`, `write` | ja | `freeQueries` |
| `orm_execute_script` | führt ein 3xpr-Skript aus (mehrere Abfragen, Logik) | `script` | ja | `freeQueries`, `scripts.enabled` |
| `orm_call` | ruft eine Prozedur oder Funktion auf, die das Schema deklariert | `call` | ja |  |
| `transaction_begin` | öffnet eine interaktive Transaktion (ihre id steht im Argument `transaction`) | `transaction` | ja | `freeQueries`, `transactions.enabled` |
| `transaction_commit` | bestätigt eine interaktive Transaktion | `transaction` | ja | `freeQueries`, `transactions.enabled` |
| `transaction_rollback` | macht eine interaktive Transaktion rückgängig | `transaction` | ja | `freeQueries`, `transactions.enabled` |
| `queries_list` | die benannten Abfragen der Projekte | `read` |  |  |
| `query_[<namespace>__]<name>` | ein Tool pro benannter Abfrage, ihre Parameter als Argumente | `read`, `write` |  | eine benannte Abfrage |

### Eine Abfrage ansehen, ohne sie auszuführen {#review}

| Tool | Was es tut | Recht (eines) | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `orm_plan` | die Anweisungen, die eine Abfrage ausführen würde, pro Source | `read` |  | `freeQueries` |
| `orm_metadata` | wo jedes Feld einer Abfrage gelesen und geschrieben wird | `metadata.read` |  |  |
| `orm_model` | die Form des Ergebnisses einer Abfrage: ihre Felder und deren Typen | `read` |  |  |
| `orm_parameters` | die Parameter, die eine Abfrage nimmt, mit ihren Typen | `read` |  |  |
| `orm_constraints` | die Einschränkungen, die eine Abfrage vor dem Schreiben prüft | `read` |  |  |

### Das Schema lesen {#schema}

| Tool | Was es tut | Recht (eines) | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `schema_search` | Entitäten, Eigenschaften und Relationen nach einem Teil ihres Namens | `read` |  |  |
| `schema_describe` | bis zu 30 Entitäten in kompakter Form: ihre Eigenschaften und ihre Relationen | `read` |  |  |
| `schema_entities` | die Entitäten der Domäne, oder eine davon | `read` |  |  |
| `schema_domain` | die ganze Domäne (groß) | `read` |  |  |
| `schema_get` | das ganze Schema | `read` |  |  |
| `schema_typings` | die TypeScript-Typen der Domäne | `read` |  |  |
| `schema_enums` | die Enums der Domäne, oder eines davon | `read` |  |  |
| `schema_sources` | die Sources des Schemas, mit Name und Dialekt | `read` |  |  |
| `schema_mappings` | die Mappings: von Entitäten zu Tabellen und Spalten | `read` |  |  |
| `schema_views` | die Views des Schemas | `read` |  |  |
| `schema_stages` | die Stages des Schemas, mit ihren Sources | `read` |  |  |
| `schema_version` | die Version des Schemas | `read` |  |  |

### Stages {#stages}

| Tool | Was es tut | Recht (eines) | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `stage_exists` | ob die Datenbanken einer Stage existieren | `read` |  |  |
| `stage_export` | alle Zeilen einer Stage | `stage.export` |  |  |
| `stage_import` | lädt Zeilen in eine Stage | `stage.import` | ja |  |

### Die Zeilen einer Abfrage in Dateien {#exports}

| Tool | Was es tut | Recht | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `export_storages` | die Storages, in denen die Zeilen einer Abfrage abgelegt werden können | `export` |  |  |
| `export_query` | führt eine Abfrage aus und legt ihre Zeilen in Dateien eines Storage ab; es antwortet, wenn es fertig ist | `export` und `read` | ja | `mcp.workWrites` |

### Backups {#backups}

Von einer Source, die sagt, wohin sie gehen ([Backups](../data-gateway/Rest.md#backups)). Sie laufen im Gateway: Das Tool
antwortet sofort, und `backup_get` sagt, wie es vorangeht. Ein [verschlüsseltes](../data-gateway/Rest.md#backup-encryption)
Backup stellt eine Person wieder her, in der IDE oder über REST: Kein Tool nimmt einen privaten Schlüssel an.

| Tool | Was es tut | Recht | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `backup_list` | die Backups einer Source und wohin sie gehen | `backup` |  |  |
| `backup_get` | wie ein Backup oder eine Wiederherstellung vorangeht | `backup` |  |  |
| `backup_start` | startet das Backup einer Source und antwortet sofort mit seiner id | `backup` | ja | `mcp.workWrites` |
| `backup_stop` | hält ein Backup an und behält, was es fertiggestellt hat | `backup` | ja | `mcp.workWrites` |
| `backup_resume` | setzt ein angehaltenes Backup fort | `backup` | ja | `mcp.workWrites` |
| `backup_cancel` | hält ein Backup an und löscht, was es geschrieben hat, oder bricht eine Wiederherstellung ab | `backup` (bei einer Wiederherstellung `restore`) | ja | `mcp.workWrites` |
| `backup_restore` | stellt ein Backup in seiner Source wieder her, oder in einer anderen mit demselben Dialekt | `restore`; mit `replace` auch `destructive` | ja | `mcp.workWrites` |
| `backup_delete` | löscht ein Backup einer Source | `backup` und `destructive` | ja | `mcp.workWrites` |
| `stage_backup_list` | die Backups einer ganzen Stage | `backup` |  |  |
| `stage_backup_get` | wie das Backup einer Stage vorangeht, mit jeder ihrer Sources | `backup` |  |  |
| `stage_backup_start` | startet das Backup aller Sources einer Stage parallel, mit derselben id | `backup` | ja | `mcp.workWrites` |
| `stage_backup_stop` | hält das Backup einer Stage an und behält, was jede Source fertiggestellt hat | `backup` | ja | `mcp.workWrites` |
| `stage_backup_resume` | setzt die Sources des Backups einer Stage fort, die nicht abgeschlossen sind | `backup` | ja | `mcp.workWrites` |
| `stage_backup_cancel` | bricht das Backup einer Stage ab; nichts wird behalten | `backup` | ja | `mcp.workWrites` |
| `stage_backup_delete` | löscht das Backup einer Stage, von allen ihren Sources | `backup` und `destructive` | ja | `mcp.workWrites` |

### Das Gateway {#gateway}

| Tool | Was es tut | Recht (eines) | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `gateway_whoami` | wer die Anmeldedaten sind: Benutzer, Rollen, Rechte, View und Stage | `read` |  |  |
| `gateway_ping` | prüft, ob das Gateway antwortet | `read` |  |  |
| `gateway_version` | die Version des Gateways | `read` |  |  |
| `gateway_health` | der Zustand des Gateways | `read` |  |  |

### Die Dokumentation {#docs}

| Tool | Was es tut | Recht (eines) | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `docs_search` | sucht in den Leitfäden und der Dokumentation | alle Anmeldedaten |  |  |
| `docs_read` | liest eine Seite der Anleitungen oder der Dokumentation | alle Anmeldedaten |  |  |

### Die Workbench {#workbench}

| Tool | Was es tut | Recht (eines) | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `workbench_list` | die Elemente der Workbench: Abfragen, Skripte, Diagramme, Panels, Ordner | `read`, `workbench.write` |  |  |
| `workbench_get` | ein Element der Workbench, nach id oder Pfad (`CRM/Presales/Orders`) | `read`, `workbench.write` |  |  |
| `workbench_save` | erstellt oder ändert Elemente; die IDE zeigt sie sofort | `workbench.write` | ja | `mcp.workWrites` |
| `workbench_remove` | entfernt Elemente (einen Ordner mit seinem Inhalt) | `workbench.write` | ja | `mcp.workWrites` |

### Das Modell (lambdaORM.yaml) {#model}

| Tool | Was es tut | Recht (eines) | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `model_get` | die `lambdaORM.yaml`, wie sie geschrieben ist, und ihre Version | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |  |
| `model_references` | wo ein Element genannt wird (vor dem Umbenennen oder Entfernen) | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |  |
| `model_review` | Befunde der Domäne, jeder mit Ort und Schweregrad | `read`, `config.read`, `domain.read` |  |  |
| `model_validate` | prüft eine `lambdaORM.yaml`, ohne sie zu speichern | `config.read` |  |  |
| `model_history` | wer was am Schema geändert hat, und wann | `config.read` |  |  |
| `model_patch` | eine Änderung eines Elements (`set`, `add`, `remove`, `rename`); nicht gespeichert, wenn ungültig | `domain.write`, `infrastructure.write`, `application.write`, `config.write` | ja | `mcp.workWrites` |
| `model_agents_view` | fügt die View `agents` hinzu ([Rollen](Roles.md#the-view-agents)) | `infrastructure.write` | ja | `mcp.workWrites` |

### Projekte {#projects}

| Tool | Was es tut | Recht (eines) | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `project_list` | die Projekte des Schemas | `config.read`, `application.read` |  |  |
| `project_get` | ein Projekt und seine Elemente | `config.read`, `application.read` |  |  |
| `project_create` | erstellt ein Projekt | `application.write` | ja | `mcp.workWrites` |
| `project_element_save` | erstellt oder ändert eine benannte Abfrage, ein Skript oder eine Funktion, mit ihren Tests | `application.write` | ja | `mcp.workWrites` |
| `project_element_rename` | benennt ein Element eines Projekts um, und was es nennt | `application.write` | ja | `mcp.workWrites` |
| `project_element_remove` | entfernt ein Element eines Projekts | `application.write` | ja | `mcp.workWrites` |
| `project_function_test` | führt die Tests der Funktionen aus | `application.write` | ja | `mcp.workWrites` |

### Befehle auf den Datenbanken {#commands}

| Tool | Was es tut | Recht (eines) | Schreibt | Braucht |
| --- | --- | --- | --- | --- |
| `command_list` | die Befehle und welche die Anmeldedaten ausführen dürfen | `ddl`, `config.read` |  |  |
| `command_preview` | was `push`, `pull`, `migrate`, `seed`, `import`, `drop`… ausführen würden, und eine `previewId` | `ddl`, `config.read` |  |  |
| `command_run` | führt genau das aus, was eine Vorschau gezeigt hat | `ddl`, `destructive`, `write` | ja | `mcp.workWrites` |
| `job_list` | die Jobs der Befehle | `ddl`, `config.read` |  |  |
| `job_get` | der Zustand und das Ergebnis eines Jobs | `ddl`, `config.read` |  |  |

- **Freie Abfragen.** `orm_execute` liest mit `read` und schreibt mit `write`; einer Rolle, die nur liest, wird es als
  „Nur-Lese-Abfragen mit diesen Anmeldedaten“ beschrieben.
- **Benannte Abfragen** sind der sicherste Weg, einem Agenten Daten zu geben: jede ist ein Tool mit typisierten
  Argumenten und eigenen Grenzen; mit `freeQueries: false` sind sie alles, was er ausführen kann
  ([MCP](../data-gateway/Mcp.md#named-queries)).
- **Die Befehle**: `command_preview` → die Anweisungen und das Destruktive lesen → `command_run` mit dem Befehl und seiner
  `previewId` führt genau das aus; Daten zu verlieren braucht `allowDestructive` und die Aktion `destructive`. `job_get`
  verfolgt es. Keine [Agentenrolle](Roles.md) hat `destructive`: ein `drop` oder ein `push`, der Spalten entfernt, führt
  eine Person aus.

## Ergebnisse und Fehler

- Ein Ergebnis kommt als Text (JSON) und, wenn es klein ist, als `structuredContent`, nach dem Ausgabeschema des Tools.
- **Die Zeilen sind begrenzt** wegen des Kontexts des Modells: `mcp.maxRows` (Standard 500). Ein längeres Ergebnis wird
  mit `truncated: true`, `returned`, `total` und einem Hinweis gekürzt (`.page(1, 500)`, aggregieren, stärker filtern).
  Das `maxRows` der Rolle schützt die Datenbank: ein Lesen darüber ist `TooManyRowsError`.
- Ein Fehler (Syntax, eine unbekannte Entität, eine Einschränkung, ein fehlendes Recht) antwortet `isError: true` mit
  der Meldung, ihrem Status, dem Code der Datenbank und, für einen Namen, den es nicht gibt, den ähnlichsten, damit sich
  das Modell korrigiert.
- Schreiben über eine Version, die ein anderer geändert hat, antwortet `412` mit dem, was sich geändert hat: Der Agent
  liest neu und versucht es noch einmal.

## Konfiguration {#configuration}

```yaml
mcp:
  name: data-gateway
  maxRows: 500              # Zeilen, die ein Tool dem Modell zurückgibt
  freeQueries: true         # false: nur benannte Abfragen und das Schema
  workWrites: false         # true: die Workbench, das Modell, Projekte und command_run
  adminWrites: false        # true: die schreibenden admin_*-Tools (MCP von management)
  tools: { include: [], exclude: [ stage_import ] }
orm:
  schemas:
    - path: northwind
      mcp: { maxRows: 100, freeQueries: false }   # pro Schema
transports:
  mcpHttp: { port: $DATA_GATEWAY_MCP_HTTP_PORT }
  mcpWebSocket: { port: $DATA_GATEWAY_MCP_WS_PORT }
```

`workWrites` und `adminWrites` sind **standardmäßig aus**: Ohne sie liest, bewertet und schlägt ein Agent vor, und eine
Person wendet an. `workWrites` einschalten, wenn die Agenten wie eine Person in der IDE arbeiten sollen, und die Rollen
entscheiden lassen, welche schreiben dürfen.

## Das MCP von management {#management}

Neben dem MCP jedes Schemas hat der Transport `management` (die API der IDE) sein eigenes, `POST /admin/mcp`, mit den
Tools `admin_*` über alle Workspaces. Es braucht **eine Sitzung** von management (`POST /sessions` mit dem Schlüssel,
danach der Header `X-Data-Gateway-Session`), die ein Client mit festem Header nicht öffnen kann: Für einen Agenten
leisten die Arbeits-Tools des Schemas dasselbe mit dem Schlüssel. Die schreibenden brauchen `mcp.adminWrites: true`.

Es ist über drei Transporte erreichbar, alle am Port von `management` und immer an (die letzten beiden seit 9.52.0):

| Transport | Route |
| --- | --- |
| Streamable HTTP | `POST /admin/mcp` |
| HTTP+SSE (MCP 2024-11-05) | `GET /admin/sse`, dessen erstes Ereignis nennt, wohin die Nachrichten per POST gehen (`/admin/messages?sessionId=…`) |
| WebSocket | `ws://…/admin/mcp`; ein Browser sendet seine Sitzung im Subprotokoll `lambdaorm.session.<token>` |

Eine offene Verbindung lebt so lange wie ihre Sitzung: Jede Nachricht erneuert sie, und wenn sie endet (Abmeldung, Widerruf,
Inaktivität), endet der Stream und der WebSocket schließt mit dem Code 4401. Wie viele gleichzeitig offen sind, begrenzt
`maxConnections` von `management`.

| Tool | Was es tut | Recht (eines) | Schreibt |
| --- | --- | --- | --- |
| `admin_me` | wer die Anmeldedaten in der Verwaltung sind: ihre Rollen und was sie erlauben, pro Schema | alle Anmeldedaten |  |
| `admin_workspaces` | die Workspaces, die die Anmeldedaten sehen können, mit ihrem Zustand | alle Anmeldedaten |  |
| `admin_workspace_create` | erstellt einen Workspace, leer oder als Kopie eines anderen, und stellt ihn sofort bereit | `schema.admin` | ja (`mcp.adminWrites`) |
| `admin_workspace_remove` | hält ein Schema an und verschiebt seinen Workspace nach `.trash` | `schema.admin` | ja (`mcp.adminWrites`) |
| `admin_schema_get` | die `lambdaORM.yaml` eines Schemas und ihre Version | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |
| `admin_schema_put` | schreibt die ganze `lambdaORM.yaml`, wenn niemand sie seit dem Lesen geändert hat und sie gültig ist | `config.write` | ja (`mcp.adminWrites`) |
| `admin_schema_patch` | ändert ein Element der `lambdaORM.yaml` (`set`, `add`, `remove`, `rename`) und behält den Rest | `domain.write`, `infrastructure.write`, `application.write`, `config.write` | ja (`mcp.adminWrites`) |
| `admin_references` | wo ein Element des Schemas genannt wird (vor dem Umbenennen oder Entfernen) | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |
| `admin_variables` | die Variablen eines Schemas und ob sie gesetzt sind, nie ihre Werte | `infrastructure.read` |  |
| `admin_variables_set` | setzt und entfernt Variablen eines Schemas und lädt es neu | `infrastructure.write` | ja (`mcp.adminWrites`) |
| `admin_files` | die Dateien des Workspace eines Schemas, in einem Ordner | `state.read`, `sourceCode.read` |  |
| `admin_file_content` | der Text einer Datei des Workspace | `state.read`, `sourceCode.read` |  |
| `admin_commands` | die Befehle eines Schemas (`fetch`, `push`, `migrate`, `seed`…) und welche die Anmeldedaten ausführen dürfen | `ddl`, `config.read` |  |
| `admin_command_preview` | was ein Befehl auf den Datenbanken ausführen würde: seine Anweisungen und eine `previewId`, um genau das auszuführen | `ddl`, `config.read` |  |
| `admin_command_run` | führt einen Befehl aus; einer, der die Datenbanken ändert, führt nur aus, was seine Vorschau gezeigt hat | `ddl`, `destructive`, `config.write`, `write` | ja (`mcp.adminWrites`) |
| `admin_jobs` | die Jobs der Befehle eines Schemas | `ddl`, `config.read` |  |
| `admin_job` | der Zustand und das Ergebnis eines Jobs | `ddl`, `config.read` |  |
| `admin_build` | erzeugt den Code der Domäne für eine Sprache: ihr Modell und ihre Repositories | `sourceCode.read` |  |
| `admin_structure` | die Tabellen oder Collections der Sources, wie sie in den Datenbanken sind | `infrastructure.read` |  |
| `admin_sources_check` | öffnet eine Verbindung jeder Source: welche sich öffneten, in wie vielen ms, und warum nicht | `infrastructure.read` |  |
| `admin_connection_test` | testet eine noch nicht gespeicherte Verbindung: öffnet sie einmal und schließt sie | `infrastructure.write` | ja (`mcp.adminWrites`) |
| `admin_validate` | prüft den Text einer `lambdaORM.yaml`, ohne ihn zu schreiben: seine Fehler und Warnungen | `config.read` |  |
| `admin_expressions` | die Sprache der Ausdrücke: ihre Funktionen, Operatoren und Typen | alle Anmeldedaten |  |
| `admin_expression_check` | prüft, ob ein Ausdruck gültig ist und nur die Variablen seines Kontexts verwendet | alle Anmeldedaten |  |
