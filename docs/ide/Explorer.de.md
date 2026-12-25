# Explorer

Links die Verbindungen und die Schemas jeder einzelnen: ihre application, ihre domain, ihre infrastructure und was in
ihrer workbench gespeichert ist. Hier beginnt alles: Ein Klick öffnet eine Entität, eine Abfrage, ein Diagramm oder ein
Formular in einem Tab auf der rechten Seite.

## Sein Baum {#its-tree}

```text
northwind  http://data-gateway:9090         ⟳
├─ Administration                           Benutzer · Sicherheit · Aktivität · Observability · Persistenz · AI · Endpoints
└─ Schemas                                  ihre Liste; Import und Export ihrer Workbench
   └─ northwind  default · default          sein Tab: View, Rolle, Stage, Verlauf, Aktionen   ⟳
      ├─ application                        ihr YAML; ihre Projekte             (application.read)
      │  └─ storefront                      ein Projekt: seine Ordner und Elemente
      │     ├─ catalog                      ein Ordner
      │     │  └─ ƒ catalog.discount        eine Funktion, unter dem Namen, mit dem sie aufgerufen wird
      │     ├─ customersOf                  eine Abfrage
      │     └─ onOrder                      ein Listener
      ├─ domain                             Informationen · Config (ihr YAML) · Diagramm
      │  ├─ Abstrakte                       die abstrakten Entitäten, die die anderen erweitern
      │  ├─ Entitäten                       Filter · jede Entität: Eigenschaften (n), Beziehungen (n)
      │  └─ Enums
      ├─ infrastructure
      │  ├─ in
      │  │  ├─ views                        jede View: Entitäten, Roles         (infrastructure.read)
      │  │  ├─ source code                  der erzeugte Code, nach Sprache     (sourceCode.read)
      │  │  │  └─ TypeScript · node         ⤓ .zip · ↻ neu erzeugen · 🗑 löschen
      │  │  └─ state                                                            (state.read)
      │  │     └─ data                      die Dateien von data/
      │  └─ out
      │     ├─ config                       lambdaORM.yaml, projects/…, views/… (config.read)
      │     ├─ mappings                                                         (infrastructure.read)
      │     ├─ sources
      │     ├─ stages                       jeder Stage: ◇ sein Diagramm
      │     └─ variablen (.env)
      └─ workbench                          Projekte, Ordner, Abfragen, Skripte, Diagramme und Panels
```

![Der Explorer](images/ide-explorer.png)

Jede Verbindung ist ein Baum: ihre **Administration** ([Verbindungen](Connections.md#administration)) und ihre
**Schemas**. Ein Schema hat vier Knoten, kleingeschrieben, wie λORM sie nennt: **application**, **domain**,
**infrastructure** und **workbench**. **infrastructure** hat zwei: **in** (views, source code, state) und **out**
(config, mappings, sources, stages, Variablen).

Neben jedem Schema die Rolle von λORM und der Stage, mit denen die Sitzung dort arbeitet (`crm.company · default`),
gewählt in seinem [Tab](Administration.md#the-schema-tab); eine andere Wahl liest den Baum des Schemas neu, so wie diese
Rolle ihn sieht. Was eine Berechtigung braucht, erscheint ohne sie nicht: Nur mit `read` hat ein Schema seine **domain**
und seine **workbench**.

**Erstellen.** Das **+** der [Leiste](index.md#the-bar) erstellt alles, im Schema des aktiven Tabs. Auch die Knoten, die
Elemente enthalten (**application**, ein Projekt, **Entitäten**, **mappings**, **sources**, **workbench**…), haben ein
**+**, wenn der Mauszeiger über ihnen ist, um dort eines zu erstellen. Das **+** von **sources** öffnet den
[Assistenten einer neuen Source](SourceWizard.md).

**Ein Knoten mit Formular, der aufklappt** (ein Schema, seine Domäne, eine Entität, eine View, ein Projekt, ein Knoten
der Administration mit Seite): Ein Klick auf seinen Namen öffnet sein Formular, und nur sein Chevron klappt ihn auf
oder zu.

| Zeile | Ein Klick | Ihre Schaltflächen |
| --- | --- | --- |
| eine Verbindung | ihr Name öffnet ihre Seite ([Verbindungen](Connections.md)) | ⟳ liest sie neu |
| **Administration** | klappt auf, was ihre Zugangsdaten vom Gateway verwalten dürfen ([Verbindungen](Connections.md#administration)) | |
| **Schemas** | öffnet die [Liste der Schemas](Administration.md#the-schemas); sein Chevron klappt es auf | |
| ein Schema | öffnet seinen [Tab](Administration.md#the-schema-tab); sein Chevron klappt es auf | ⟳ liest es neu |
| **application** | öffnet die application: **Informationen** und **Config** ([Anwendung](Application.md)); ihr Chevron klappt ihre Projekte auf | **+** ein neues Projekt |
| ein Projekt | öffnet seine Datei (oder die application, wenn das Projekt in der `lambdaORM.yaml` steht); sein Chevron klappt es auf | **+** ein Ordner oder ein Element |
| ein Ordner eines Projekts | klappt ihn auf | **+** ein Ordner oder ein Element |
| eine Abfrage, ein Script, ein Listener, ein Task, eine Funktion | öffnet sein [Formular](Application.md#forms); eine Abfrage, ein Script und eine Funktion erscheinen unter dem Namen, mit dem sie aufgerufen werden (`catalog.discount`) | |
| **domain** | öffnet die Domäne: **Informationen**, **Config** (ihr YAML, schreibgeschützt) und **Diagramm** ([Diagramme](Diagrams.md#the-diagram-of-the-domain)); ihr Chevron klappt sie auf | |
| eine Entität | öffnet ihre [Ansicht](Entities.md); ihr Chevron klappt sie auf | |
| eine abstrakte Entität (**Abstrakte**) | öffnet ihre Ansicht, wie die einer Entität ([Entitäten](Entities.md#abstract)) | |
| eine Eigenschaft einer Entität | nichts: **PK** oder **FK**, wenn sie ein Schlüssel ist, das Symbol ihres Typs (der ganze Typ als Tooltip) und ihr Name, fett für den Primärschlüssel | |
| eine Beziehung einer Entität | öffnet die Entität, die sie erreicht (`customer → Customers · N — 1`) | ↗ sie öffnen |
| eine View, eine Rolle einer View | öffnet ihr Formular ([Verwaltung](Administration.md#views-and-roles)) | |
| eine Entität einer View | öffnet die Entität; ein Muster (`Case*`) sagt nur, was es einschließt | |
| ein Code von **source code** | klappt seine Dateien auf | ⤓, ↻, 🗑 ([Verwaltung](Administration.md#source-code)) |
| eine Datei von **data** oder eines Codes | öffnet sie, schreibgeschützt | |
| **config** | klappt die `lambdaORM.yaml` und die Datei jedes Projekts und jeder View, die eine hat, auf; jede öffnet sich in ihrem Editor ([Verwaltung](Administration.md#the-yaml)) | |
| ein Mapping | öffnet seine Ansicht ([Verwaltung](Administration.md#mappings)) | |
| eine Source | öffnet ihre [Ansicht](Sources.md); ein Symbol markiert eine, die noch keine Verbindung hat | |
| ein Stage | öffnet seine Ansicht ([Verwaltung](Administration.md#stages)) | ◇ sein [Diagramm](Administration.md#the-diagram-of-a-stage) |
| ein Enum | öffnet sein Formular ([Verwaltung](Administration.md#forms)) | |
| **variablen (.env)** | öffnet sie ([Verwaltung](Administration.md#variables)) | |
| ein Ordner, eine Abfrage, ein Skript, ein Diagramm, ein Panel von **workbench** | öffnet es ([Workbench](Projects.md)); gezogen wandert es in einen anderen Ordner | **+** in einem Ordner, ✎ bearbeiten, 🗑 löschen |

Ein Schema, das nicht gestartet ist, erscheint abgeblendet, mit seinem Zustand und seinem Grund (oder `Das Gateway
nennt keinen Grund: siehe sein Log`), seiner **lambdaORM.yaml**, um es zu korrigieren, und, mit `schema.admin`, 🗑,
um es zu entfernen; eines, dessen neue Version nicht gestartet ist, zeigt ⚠, während die vorherige antwortet. Ein
Schema, dessen Konfiguration einen Fehler hat, öffnet sich trotzdem: Das fehlerhafte Element ist mit ⚠ markiert,
ebenso die Knoten darüber; sein Formular sagt an der Stelle, wo es ist, was falsch ist, um es dort zu korrigieren.

**Aktualisieren.** Die Schemas werden von selbst neu gelesen, und sofort, wenn das Gateway eine Änderung ankündigt.
⟳ liest neu, was sich anderswo geändert hat (durch eine andere IDE, die CLI, jemanden, der die Dateien bearbeitet):
an einer Verbindung ihre Schemas, deren Domänen und das Gespeicherte; an einem Schema nur dieses.

## Der Filter der Entitäten {#the-filter-of-the-entities}

Das Feld über den Entitäten (`Filtern: Entität, Eigenschaft, Entität.Feld`) behält die, deren Name, oder der Name einer
ihrer Eigenschaften oder Beziehungen, den Text enthält: `21 von 192`, oder `Keine Treffer`. Die passenden Eigenschaften
und Beziehungen erscheinen unter ihrer Entität, auch zugeklappt. `Orders.customer` sucht die Beziehung `customer` von
`Orders`. Escape leert ihn.

## Tastatur {#keyboard}

| Taste | Tut |
| --- | --- |
| Tab | wechselt zwischen Zeilen |
| → / ← | klappt auf / zu |
| Enter | öffnet die Zeile (oder klappt sie auf) |

## Seine Breite {#its-width}

Ziehe seinen Rand, um die Breite zu ändern (zwischen 180 und 720 px); ein Doppelklick auf den Rand passt sie an die
Namen an. Über die Tastatur, auf dem Rand: ← und → ändern sie um 20 px (mit Umschalt um 60), Enter passt sie an. Die
Schaltfläche ◫ der Leiste blendet ihn aus und ein. Die Breite wird gemerkt.

## Die Tabs {#the-tabs}

| Tab | Geöffnet von | Titel |
| --- | --- | --- |
| eine Abfrage, ein Skript | das **+** der Leiste, **Abfragen** einer Entität, eine gespeicherte, der Assistent | der Name, den sie bekommen hat, oder die Entität |
| eine Entität | eine Zeile einer Entität | ihr Name |
| ein Diagramm, ein Panel | ein gespeichertes, das **+** | sein Name |
| die Domäne | ein Klick auf **domain** | `Domäne (YAML)` und ihr Schema |
| ein Element eines Projekts, die Datei eines Projekts | seine Zeile | `storefront.customersOf`, `storefront.yaml` |
| die Schemas, ein Schema | **Schemas**, eine Zeile eines Schemas | `Schemas`, `Schema northwind` |
| sein YAML, ein Element, ein Stage-Diagramm | die Zeilen der [Verwaltung](Administration.md) | `lambdaORM.yaml`, `Orders`, `Stage default`… |
| eine neue Source | das **+** → **source** | `Neuer Source · northwind` |
| eine Datei | eine Datei von data oder eines Codes | ihr Name |
| eine Verbindung, eine Seite der Administration, Einstellungen | die Verbindung, ihre Administration, das Menü | `Verbindung: northwind`, `Sitzungen · northwind`, `Einstellungen`… |

- **×** schließt einen Tab; bis zu 20 Tabs. Ein Rechtsklick auf einen Tab: **Schließen**, **Andere schließen**, **Alle
  schließen**.
- Was geöffnet wird, öffnet sich im **zuletzt gewählten Tab** (**Query**, **Config**, **Diagramm**…), wenn es ihn hat.
- Ein **•** nach dem Titel markiert ungespeicherte Änderungen; **Alles speichern**, in der Leiste, speichert sie.
- Mit mehreren Verbindungen sagt der Titel, welche: `Orders · production`.

**Wo es war.** Die offenen Tabs (mit dem Text jeder Abfrage, wie er getippt wurde, und den noch nicht gespeicherten
Diagrammen), der aktive und was im Explorer aufgeklappt war, werden aufbewahrt: Ein Neuladen, oder der nächste Tag,
beginnt dort, wo es war. Der Assistent einer neuen Source ist die Ausnahme: Er wird nicht aufbewahrt.
