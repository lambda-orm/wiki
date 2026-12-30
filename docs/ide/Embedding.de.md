# In deiner eigenen Anwendung

Es gibt zwei Wege: [Standardelemente](#elements), für ein Portal mit jedem Framework, und [React-Komponenten](#react).

## In jedem Portal: Standardelemente {#elements}

```sh
npm install @lambdaorm/ui
```

Die UI als Standardelemente, für ein Portal mit einem beliebigen Framework oder ohne eines. Ein einziger Import bringt alles mit,
was sie brauchen: React, Monaco mit seinen Workern und die Styles. Das Portal gibt ihnen die API, den Weg zu den Zugangsdaten, die
Sprache und seine Farben.

```html
<script type="module">
  import '@lambdaorm/ui/elements'
  document.querySelector('dg-workspace').getToken = () => sessionStorage.getItem('token')
</script>
<dg-workspace api="/data" lang="es"></dg-workspace>
```

| Element | Was es ist | Seine eigenen Attribute | Ereignisse |
| --- | --- | --- | --- |
| `<dg-workspace>` | der ganze Workspace: Explorer, Entitäten, Abfragen, Diagramme, Administration | `no-admin`, `workspace-key` (trennt, was im Browser aufbewahrt wird: das Gateway und der Benutzer), `max-tabs`, `operations`, `no-history` | `dg-result` |
| `<dg-query>` | ein einzelner Abfrage-Editor mit seinen Aktionen und seinem Ergebnis | `query` (sein anfänglicher Text), `operations` (`plan,execute`), `no-history` | `dg-result` |
| `<dg-query-tabs>` | mehrere davon in Tabs | `diagram` (ein erster Tab mit der Domäne), `max-tabs`, `operations`, `no-history` | `dg-result` |
| `<dg-diagram>` | die Domäne eines Schemas | `entities` (`Orders,Customers`), `focus-entity` | `dg-entity` (`{ schema, entity }`, ein Doppelklick) |

Alle haben `api` (der REST-Transport des Gateways, so wie die Seite ihn erreicht), `schema` (ohne es wird es gewählt; nicht in
`<dg-workspace>`), `lang` (standardmäßig die Sprache der Seite), `theme` (`light`, `dark`) und `culture` (der Zahlen und Daten:
`es-AR`); und die Eigenschaften `getToken()` (gesendet als `Authorization: Bearer`) und `headers` (ein Objekt oder eine Funktion,
die es liefert: `{ 'X-Api-Key': key }`), bei jeder Anfrage abgefragt: Keine Zugangsdaten werden aufbewahrt. Jedes Attribut ist
auch eine Eigenschaft (`maxTabs`, `noAdmin`).

- **Das Gateway beantwortet kein CORS:** Das Portal leitet `api` an es weiter, von seinem eigenen Origin aus. Mit nginx:
  `location /data/ { proxy_pass http://data-gateway:9291/; }`.
- **Farben und Schrift**, am Element oder an einem beliebigen Vorfahren: `--dg-bg`, `--dg-fg`, `--dg-muted`, `--dg-border`,
  `--dg-accent`, `--dg-on-accent` (was darauf geschrieben wird), `--dg-panel`, `--dg-font`. Auch die Dialoge übernehmen sie. Die
  Editoren und die Zeichnungen folgen nur `theme`.
- **Höhe:** `<dg-workspace>` füllt die, die es bekommt; die anderen reichen bis zum unteren Rand des Fensters.
- Sie werden in der Seite gezeichnet, nicht in einem Shadow Root: Ein Stil des Portals für reine Elemente (`button { … }`)
  erreicht, was die Elemente nicht selbst festlegen.
- **Vite**, während der Entwicklung: `optimizeDeps: { exclude: ['@lambdaorm/ui'] }`, sonst findet es die Worker nicht.
- **Ohne Bundler:** Kopiere `elements/` des Pakets in das Portal und verwende `import '/ui/elements/index.js'`.
- **Metro** (Expo, React Native web) kann Monaco nicht bündeln: Kopiere `elements/` des Pakets nach `public/data-ui/` und lade es
  vom Bildschirm aus, einmal. Die Typen kommen weiterhin aus dem Paket
  (`import type { DgWorkspace } from '@lambdaorm/ui/elements'`).

    ```ts
    const script = document.createElement('script')
    script.type = 'module'
    script.src = '/data-ui/index.js'
    document.head.append(script)
    ```

- **Content-Security-Policy:** `font-src data:`, `style-src 'unsafe-inline'` (Monaco), und `worker-src blob:` nur, wenn die Dateien
  von einem anderen Origin kommen.

Die Verbindungen zu mehreren Gateways, die Sicherheit, die Genehmigungen und die KI sind Seiten der IDE: In den Elementen gibt es
sie nicht.

## Mit React {#react}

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
| `files` | von `QueryWorkbench` und `Workspace`: ein `FileSinkPort`, wohin **in Datei speichern** schreibt; `files={false}` blendet die Aktion aus |
| `FileSinkPort` | `direct` (true: geschrieben, sobald die Zeilen kommen, ohne Grenze; false: bis zum Ende behalten, bis zu `maxStreamRows`) und `open(suggestedName, gzip)`, das fragt wohin und einen `FileSink` gibt (`name`, `path`, wenn die Plattform ihn nennt, `write`, `close`, `abort`), oder `undefined`, wenn der Benutzer abbricht |
| `BrowserFileSinks` | der vorgegebene `FileSinkPort`: die File System Access API in Chrome und Edge (direkt), sonst ein Download am Ende. Ein Browser gibt nur den Namen der Datei |
| `ExecutionOutcome` | was der Verlauf von einer Ausführung behält: Status oder Fehler, Zeilen, Bytes, Gesamtzeit, Zeit bis zu den ersten Zeilen, die Datei (`file.path`, wenn es einen gibt). Nie ihre Zeilen |

Die Desktop-IDE gibt `files` ihren eigenen `FileSinkPort`: den nativen Dialog, die von der App geschriebene Datei (mit
gzip, wenn gewünscht) und ihren ganzen Pfad.
