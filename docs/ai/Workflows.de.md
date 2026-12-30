# Mit einem Agenten arbeiten

Was eine Person in der IDE tut, tut ein Agent mit den Tools: dieselben Rechte, dieselben Versionen (ein `412`, wenn ein
anderer geändert hat, was er ändert), und was er speichert, erscheint sofort in der IDE. Das sind die üblichen
Aufgaben, mit der Rolle, die jede braucht, und den Tools, die sie benutzt. Man bittet in Worten; der Agent findet die
Tools.

## Vor allem anderen

1. `gateway_whoami`: wer er ist, seine Rollen und seine Rechte im Schema.
2. `docs_read lambdaorm://guide/start`, das zu den anderen führt: `guide/expressions` für die Abfragen, `guide/work` für die
   übrigen Arbeiten.
3. `schema_search` / `schema_describe` für die Entitäten der Aufgabe; `model_get` für die ganze `lambdaORM.yaml`.

## Eine Frage mit den Daten beantworten

*„Wie viele Bestellungen hatte jedes Land letzten Monat?“* — `agent-analyst`

- `schema_search "order"` → `schema_describe ["Orders", "Customers"]` → `orm_execute`
  `Orders.filter(p => p.orderDate >= from).map(p => ({ country: p.customer.country, orders: count(1) }))`, mit
  `data: { from: "2026-11-01" }` (ein Aggregat in `map` gruppiert nach dem Rest: [Gruppierung](../queries/Grouping.md)).
- `orm_plan` zeigt das SQL, wenn das Ergebnis überrascht. Ein langes Ergebnis kommt auf `mcp.maxRows` gekürzt: blättern
  oder aggregieren.
- Personenbezogene Daten kommen maskiert; dafür ist die Rolle da.

## Ein Modell bewerten

*„Prüfe das Modell von CRM und sag mir, was falsch ist“* — `agent-developer` (liest), `agent-modeler` (zum Beheben)

1. `model_review`: Befunde mit Ort und Schweregrad — Relationen zu Entitäten oder Eigenschaften, die es nicht gibt,
   Entitäten ohne Primärschlüssel, leere Enums, Eigenschaften ohne Beschreibung, Texte ohne `length`, nicht markierte
   personenbezogene Daten (`piiUnmarked`).
2. `model_get` und `schema_describe`, um weiter zu schauen; `orm_execute`, um die Daten hinter einem Zweifel zu sehen.
3. Ein Bericht: was zu ändern ist und warum. Mit Ihrem OK `model_patch` jeder Änderung (ein Element pro Mal, abgelehnt,
   wenn das Schema ungültig würde), `model_references` vor einem Umbenennen oder Entfernen, `model_history` danach.

## Die Datenbanken nachziehen

*„Mach den Push der Änderung auf die Stage default“* — `agent-modeler`

1. `command_list`: die Befehle und Stages, die er ausführen darf.
2. `command_preview { command: "push", stage: "default" }`: die Anweisungen, das Destruktive, eine `previewId`.
3. Sie lesen (oder sie sich vom Agenten zeigen lassen); dann `command_run { command: "push", previewId }`, und
   `job_get`, bis es endet.
4. Eine Vorschau, die Daten verliert (eine entfernte Spalte, ein `drop`), kann nicht mit einer Agentenrolle laufen: Sie
   hat kein `destructive`. Eine Person führt sie aus, aus der IDE ([Administration](../ide/Administration.md)).

Die anderen Befehle genauso: `pull` / `introspect`, um die Struktur der Datenbanken ins Modell zu holen, `migrate`,
`seed`, `import`.

## Ein Diagramm zeichnen

*„Mach ein Diagramm von Installations mit seinen Relationen im Ordner ERP/Work orders“* — `agent-developer`

- `schema_describe` der Entitäten → `workbench_save`:

```json
{ "items": [ { "kind": "diagram", "name": "Installations", "folder": "ERP/Work orders",
               "entities": ["Installations", "Customers", "Locations", "WorkOrders"],
               "detail": "keys", "relationNames": true } ] }
```

- Ohne Positionen ordnet die IDE es beim Öffnen an. `detail`: `all`, `keys`, `pk` oder `name`.

## Eine Abfrage oder ein Skript speichern

*„Speichere ein Skript, das die abgelaufenen Opportunities schließt“* — `agent-developer`

1. Es in einer Transaktion ausprobieren: `transaction_begin` → `orm_execute_script` mit seinem Argument `transaction` → das
   Ergebnis ansehen → `transaction_rollback`.
2. `workbench_save` `{ kind: "query", mode: "script", name, folder, script }` (eine Abfrage: `mode: "query"`, `query`,
   `data`).
3. Eine Person öffnet es in der IDE und führt es aus.

## Eine benannte Abfrage hinzufügen

*„Füge eine benannte Abfrage customersByCountry hinzu“* — `agent-developer`

- `orm_model` / `orm_parameters` / `orm_plan`, um sie auszuprobieren → `project_element_save` in einem Projekt → sie wird
  das Tool `query_customersByCountry` (`query_<namespace>__customersByCountry`, wenn ihre Signatur einen Namespace hat), für diesen und jeden anderen Agenten mit Zugriff, und eine REST-Route
  für Anwendungen. Funktionen werden mit ihren Tests gespeichert; `project_function_test` führt sie aus.

## Eine langsame Abfrage optimieren

*„Warum ist die Geräteliste langsam?“* — `agent-performance`

- `orm_plan` (die Anweisungen pro Source) und `orm_metadata`; der Trace der Anfrage; `schema_mappings` und die Indizes
  der Entität → ein Vorschlag (ein Index, ein Mapping, eine Source) → `model_patch` → `command_preview` des `push`, der
  den Index anlegt → `command_run`.

## Entscheiden, was die Agenten sehen

*„Markiere die personenbezogenen Daten der Domäne und sorge dafür, dass der Analyst die Vektoren nicht sieht“* —
`agent-security`

- `model_agents_view`, wenn das Schema keine View `agents` hat → `model_review` (`piiUnmarked`) → `model_patch` jeder
  Eigenschaft (`pii: email`, `name`, `phone`, `id`…) → die zu verbergenden Eigenschaften, `exclude: true` in der View
  `agents` ([Rollen](Roles.md#the-view-agents)).

## Gute Praxis

- **Ein Agent, eine Rolle, ein Schlüssel**; die kleinste Rolle, die die Arbeit erledigt. `agent-admin` nur, während man
  alles einrichtet.
- **Zuerst einen Bericht** verlangen, dann eine Änderung: „sag mir, was du ändern würdest“ vor „ändere es“.
- **Die Vorschau lesen** jedes Befehls, bevor er läuft, und `destructive` den Personen lassen.
- **Ihn beobachten** unter *Sitzungen* ([Sitzungen](Sessions.md)); ihn trennen, indem man seinen Schlüssel deaktiviert.
- **Die Schlüssel aus den Dateien heraushalten**: eine Umgebungsvariable im Client (`${KEY}` in `.mcp.json`), ein
  Geheimnis in der Bereitstellung des Gateways.
- **Den Client neu verbinden** (`/mcp` in Claude Code) nach einer Änderung seiner Rolle oder des Gateways: Die Liste der
  Tools wird beim Verbinden gelesen.
