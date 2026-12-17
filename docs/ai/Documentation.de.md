# Dokumentation für den Agenten

Ein Agent braucht mehr als die Tools: wie man eine `lambdaORM.yaml` schreibt, die Abfragesprache, die Skripte, wie man
mit dem Gateway arbeitet. **Das Gateway stellt das selbst bereit**, für alle Anmeldedaten, als MCP-Ressourcen und zwei
Tools: die für einen Agenten geschriebenen Leitfäden und die englischen Seiten dieses Wikis, beim Release in das Gateway
kopiert.

- Es funktioniert **ohne Internet**, und der Agent liest die Dokumentation **der Version, die ihm antwortet**, nie die
  einer anderen.
- Es gibt keine zweite Dokumentation für Agenten, die zurückbleiben könnte: Die Seiten sind die dieses Wikis.

## Die Leitfäden

Kurze Seiten, für einen Agenten geschrieben, die Tür zum Rest; jede verlinkt die Seiten, die weitergehen.

| Ressource | Was sie sagt |
| --- | --- |
| `lambdaorm://guide/expressions` | die Abfragesprache: Lambda-Ausdrücke, nicht SQL; select, filter, include, gruppieren, insert, update, delete |
| `lambdaorm://guide/work` | wie man wie die IDE arbeitet: das Modell lesen und bewerten, in der Workbench speichern, das Modell ändern, Befehle mit Vorschau ausführen, Projekte |
| `lambdaorm://guide/schema` | die Abschnitte der `lambdaORM.yaml` und welches `model_patch` jeden ändert |
| `lambdaorm://guide/scripts` | die 3xpr-Skripte: mehrere Abfragen und Logik in einem Aufruf |

Die Anweisungen, die der Agent beim Verbinden bekommt, schicken ihn zu `guide/expressions` und `guide/work`.

## Die Seiten des Wikis

Jede Seite der Abschnitte *Data Gateway*, *Data Gateway IDE*, *Abfragen*, *Schema*, *Verwendung* und *KI-Agenten* (diese seit
data-gateway 9.24.0), auf Englisch, als `lambdaorm://docs/<Abschnitt>/<Seite>`:

```text
lambdaorm://docs/queries/Select
lambdaorm://docs/schema/SchemaDefinition
lambdaorm://docs/schema/Views
lambdaorm://docs/data-gateway/Security
lambdaorm://docs/ai/Roles
```

`resources/list` gibt jede mit ihrem Titel und einer Zeile darüber, was sie sagt.

## Suchen und lesen

| Tool | Was es tut |
| --- | --- |
| `docs_search` `{ text }` | sucht in den Leitfäden und Seiten (Titel, Überschriften, Text) und gibt die besten, jede mit ihrer URI, ihrem Titel und den passenden Stellen |
| `docs_read` `{ uri }` | liest einen Leitfaden oder eine Seite ganz, nach ihrer URI (`lambdaorm://docs/queries/Include`) oder ihrem Namen (`queries/Include`, `guide/schema`) |

Beide sind für alle Anmeldedaten. Viele Clients zeigen dem Modell keine Ressourcen; ein Tool erreicht es immer, also
kann sich ein Agent auf `docs_search` + `docs_read` verlassen.

```json
→ docs_search { "text": "include a relation with a filter" }
← { "results": [ { "uri": "lambdaorm://docs/queries/Include", "title": "Include", "description": "…", "score": 12.5,
                   "snippets": [ "…" ] }, … ], "total": 7 }
```

## Das Schema als Ressource

| Ressource | Inhalt |
| --- | --- |
| `lambdaorm://schema/domain` | die ganze Domäne des Schemas, wie seine Sicht sie sieht (JSON) |
| `lambdaorm://entities/{entity}` | eine Entität |

In einem großen Schema lesen `schema_search` und `schema_describe` nur das Nötige ([Tools](Tools.md#schema)).

In der IDE (1.28.0) listet *Administration › AI › MCP › Resources* alle Ressourcen des MCP eines Schemas, als Raster
oder als Karten, gefiltert nach ihren Wörtern: URI, Titel, Beschreibung, Gruppe und Typ. Ein Klick öffnet eine mit
ihrem Inhalt (Markdown oder JSON); eine Vorlage (`lambdaorm://entities/{entity}`) fragt zuerst nach ihren Parametern.
Es ist, was der Agent liest, so wie er es liest.

## Dem Agenten sagen, wo er anfangen soll

Eine Zeile im Prompt oder in der `CLAUDE.md` des Projekts erspart ihm das Raten:

```markdown
Arbeite am Schema `northwind` nur über sein MCP. Beginne mit gateway_whoami und lies lambdaorm://guide/work.
Abfragen sind Lambda-Ausdrücke von λORM, nicht SQL (lambdaorm://guide/expressions). Bevor du das Modell änderst,
führe model_review aus und nenne mir die Befunde.
```
