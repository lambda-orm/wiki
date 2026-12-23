# In deiner eigenen Anwendung

Die IDE ist mit [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) gebaut, einer Bibliothek von
React-Komponenten, die jede Webanwendung gegenüber einem Data Gateway verwenden kann: den ganzen Workspace, oder einen
einzelnen Abfrage-Editor, ein Diagramm, das Formular einer Entität. Das Gateway beantwortet kein CORS: Die Anwendung
ruft es über ihr eigenes Backend auf, wie es die IDE tut.

```sh
npm install @lambdaorm/ui react react-dom
```

```tsx
import { Workspace } from '@lambdaorm/ui'
import '@lambdaorm/ui/styles.css'

<Workspace
  baseUrl="/api/gateway"                         // your backend, which forwards to the gateway (it answers no CORS)
  headers={() => ({ 'X-Api-Key': key })}         // how to authenticate; the library keeps no credential
  locale="es"
  theme="dark"
  workspaceKey={`gateway.example.com|${user}`}   // separates what is saved
/>
```

| Komponente | Was sie ist |
| --- | --- |
| `Workspace` | der ganze Workspace: Explorer, Formulare der Entitäten, Abfragen und ihr [Assistent](QueryWizard.md), gespeicherte Elemente und Diagramme |
| `QueryWorkbench` | ein einzelner Abfrage-Editor mit seinen Aktionen und seinem Ergebnis |
| `QueryTabs` | mehrere Workbenches in Tabs |
| `DomainDiagram` | ein Diagramm der Domäne (eine Entität und ihre Nachbarn, das ganze Modell oder gewählte Entitäten) |
| `EntityView` | das Formular einer Entität |
| `ResultViewer` | ein Ergebnis als Baum, Tabelle, JSON oder YAML, mit Kopieren und Exportieren |
| `QueryPlanView` | der Plan einer Abfrage, als Diagramm in Swimlanes und als YAML ([Abfragen](Plan.md)) |
| `TraceView` | der Trace einer Ausführung: ihre Spans als Baum mit ihren Zeiten, live ([Abfragen](Trace.md)) |
| `ExecutionHistory` | die Ausführungen eines Schemas, wie der Tab **Verlauf** sie zeigt ([Abfragen](Queries.md#history)) |
| `FilePath` | die Datei, in die ein Ergebnis gespeichert wurde: ihr Pfad (oder ihr Name), mit einer Schaltfläche, die ihn kopiert |
| `ExpressionInput` | ein Editor für einen einzelnen Ausdruck von 3xpr, vom Gateway geprüft |
| `SchemaEditor` | die `lambdaORM.yaml` eines Schemas, beim Schreiben geprüft ([Verwaltung](Administration.md#the-yaml)) |
| `SchemaForms` | die Formulare der Elemente eines Schemas ([Verwaltung](Administration.md#forms)) |
| `CommandsPanel` | die Aktionen eines Schemas, eines Stage oder einer Source, mit ihren Vorschauen und Jobs |
| `SourceView` | die Ansicht einer Source: ihre Verbindung, ihre Tabellen, ihr Diagramm und ihre Aktionen ([Sources](Sources.md)) |
| `StageDiagram` | das Diagramm eines Stage ([Verwaltung](Administration.md#the-diagram-of-a-stage)) |
| `HistoryView` | der Verlauf eines Schemas oder eines seiner Elemente |

Das Gespeicherte kann an einen anderen Ort als den Browser gehen, indem man `store` übergibt (ein `WorkspaceStore`, zum
Beispiel ein eigenes Backend). Mehrere Gateways kommen mit `connections` in einen `Workspace` (jedes mit seinem Namen,
seiner `baseUrl`, seinen `headers` oder seinem eigenen `fetch`), wie es die IDE tut; `pages` und `openPage` zeigen
Seiten deiner Anwendung (ein Konto, die Einstellungen) als Tabs.

## Große Ergebnisse und Dateien {#large-results-and-files}

Die Workbench liest eine Abfrage im Streaming und speichert sie in eine Datei
([Abfragen](Queries.md#large-results)):

| Name | Was es ist |
| --- | --- |
| `QueryApiPort.stream` | ein Lesen im Streaming: die Zeilen an `onRows`, sobald sie kommen (`RestQueryApi.stream`: `POST /execute` als NDJSON, ein Gateway ≥ 8.2). Eine `api` ohne es führt jede Abfrage wie bisher aus |
| `WorkbenchController.maxStreamRows` | die Zeilen, die ein Lesen im Streaming behält, und die, die eine am Ende geschriebene Datei aufnimmt (100 000) |
| `maxTextBytes` | von `ResultViewer`: darüber (10 MB) werden die Ansichten json und yaml nicht gebaut |
| `files` | von `QueryWorkbench` und `Workspace`: ein `FileSinkPort`, wohin **in Datei speichern…** schreibt; `files={false}` blendet die Aktion aus |
| `FileSinkPort` | `direct` (true: geschrieben, sobald die Zeilen kommen, ohne Grenze; false: bis zum Ende behalten, bis zu `maxStreamRows`) und `open(suggestedName, gzip)`, das fragt wohin und einen `FileSink` gibt (`name`, `path`, wenn die Plattform ihn nennt, `write`, `close`, `abort`), oder `undefined`, wenn der Benutzer abbricht |
| `BrowserFileSinks` | der vorgegebene `FileSinkPort`: die File System Access API in Chrome und Edge (direkt), sonst ein Download am Ende. Ein Browser gibt nur den Namen der Datei |
| `ExecutionOutcome` | was der Verlauf von einer Ausführung behält: Status oder Fehler, Zeilen, Bytes, Gesamtzeit, Zeit bis zu den ersten Zeilen, die Datei (`file.path`, wenn es einen gibt). Nie ihre Zeilen |

Die Desktop-IDE gibt `files` ihren eigenen `FileSinkPort`: den nativen Dialog, die von der App geschriebene Datei (mit
gzip, wenn gewünscht) und ihren ganzen Pfad.
