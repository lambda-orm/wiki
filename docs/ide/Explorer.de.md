# Explorer

Links die Verbindungen und die Schemas jeder einzelnen: ihre application, ihre domain, ihre infrastructure und was in
ihrer workbench gespeichert ist. Hier beginnt alles: Ein Klick öffnet eine Entität, eine Abfrage, ein Diagramm oder ein
Formular in einem Tab auf der rechten Seite.

## Sein Baum {#its-tree}

```text
λORM Data Gateway ▾   Verbindungen 1        ⟳ · + Neue Verbindung
northwind  http://data-gateway:9090         ⟳ Aktualisieren
├─ Administration                           Benutzer · Sicherheit · Aktivität · Observability · Persistenz · Werkzeuge
└─ Schemas                                  Neues Schema · Exportieren · Importieren
└─ /  crm.company · default                 sein Tab: View, Stage, Befehle, Informationen, Verlauf   ⟳
   ├─ application  +                        ihr YAML; ihre Projekte             (application.read)
   │  └─ crm  +                             ein Projekt: seine Ordner und Elemente
   │     ├─ geo  +                          ein Ordner
   │     │  └─ ƒ geo.distance               eine Funktion, unter dem Namen, mit dem sie aufgerufen wird
   │     ├─ customersOf                     eine Abfrage
   │     └─ onOrder                         ein Listener
   ├─ domain                                Config (ihr YAML) · Diagramm
   │  ├─ Abstrakte  +                       die abstrakten Entitäten, die die anderen erweitern
   │  ├─ Entitäten  +                       Filter · jede Entität: Eigenschaften (n), Beziehungen (n)
   │  └─ Enums  +
   ├─ infrastructure
   │  ├─ in
   │  │  ├─ views  +                        jede View: Entitäten, Roles  +      (infrastructure.read)
   │  │  ├─ source code  </>                der erzeugte Code, nach Sprache      (sourceCode.read)
   │  │  │  └─ TypeScript · node            ⤓ .zip · ↻ neu erzeugen · 🗑 löschen
   │  │  └─ state                                                               (state.read)
   │  │     └─ data                         die Dateien von data/
   │  └─ out
   │     ├─ config                          lambdaORM.yaml, projects/crm.yaml    (config.read)
   │     ├─ mappings  +                                                         (infrastructure.read)
   │     ├─ sources  +
   │     ├─ stages  +                       jeder Stage: ◇ sein Diagramm
   │     └─ variablen (.env)
   └─ workbench  +                          Projekte, Ordner, Abfragen und Diagramme
```

![Der Explorer](images/ide-explorer.png)

Jede Verbindung ist ein Baum: ihre **Administration** ([Verbindungen](Connections.md#administration)) und ihre
**Schemas**. Seit IDE 1.9.0 hat ein Schema vier Knoten, kleingeschrieben, wie λORM sie nennt: **application**,
**domain**, **infrastructure** und **workbench** (der Ordner **Metadaten** ist weg). **infrastructure** hat zwei, jeder
mit seinem Symbol (ein Pfeil in einen Ordner hinein, einer aus ihm heraus): **in** (views, source code, state) und
**out** (config, mappings, sources, stages, Variablen).

Neben jedem Schema die Rolle von λORM und der Stage, mit denen die Sitzung dort arbeitet (`crm.company · default`,
data-gateway 6.0), gewählt in seinem [Tab](Administration.md#the-schema-tab); eine andere Wahl liest den Baum des
Schemas neu, so wie diese Rolle ihn sieht. Die **Abstrakten** einer Domäne kommen zuerst, nach Namen: Seit IDE 1.6.0
werden sie aus der Domäne gelesen, die das Gateway gibt (`domain.abstracts`, data-gateway 6.0), nur mit `read`; mit
einem älteren Gateway aus der `lambdaORM.yaml`, mit `domain.read`. Ihr **+** öffnet eine neue Entität, die abstrakt
beginnt. Was eine Berechtigung braucht, erscheint ohne sie nicht: Nur mit `read` hat ein Schema seine **domain** und
seine **workbench**. Das **+** von **Abstrakte**, **Entitäten** und **Enums** (mit `domain.write`) und von
**mappings**, **sources**, **stages**, **views** und den **Roles** einer View (mit `infrastructure.write`) öffnet das
Formular eines neuen Elements ([Verwaltung](Administration.md#forms)). Das **+** von **application**, eines Projekts
und eines Ordners eines Projekts (mit `application.write`) fügt ein Projekt oder ein Element hinzu
([Anwendung](Application.md)).

**Ein Knoten mit Formular, der aufklappt** (ein Schema, seine Domäne, eine Entität, eine View, ein Projekt, ein Knoten
der Administration mit Seite): Ein Klick auf seinen Namen öffnet sein Formular, und nur sein Chevron klappt ihn auf
oder zu. Ein Doppelklick öffnet ihn auch.

| Zeile | Ein Klick | Ihre Schaltflächen |
| --- | --- | --- |
| eine Verbindung | ihr Name öffnet ihre Seite ([Verbindungen](Connections.md)) | ⟳ aktualisieren |
| **Administration** | klappt auf, was ihre Zugangsdaten vom Gateway verwalten dürfen ([Verbindungen](Connections.md#administration)) | |
| ein Schema | öffnet seinen Tab ([Verwaltung](Administration.md#the-schema-tab)); sein Chevron klappt es auf | ⟳ es aktualisieren |
| **application** | öffnet die application als YAML, schreibgeschützt bis **Bearbeiten** ([Anwendung](Application.md)); ihr Chevron klappt ihre Projekte auf | **+** ein neues Projekt |
| ein Projekt | öffnet seine Datei (oder die application, wenn das Projekt in der `lambdaORM.yaml` steht); sein Chevron klappt seine Ordner und Elemente auf | **+** ein Ordner oder ein Element |
| ein Ordner eines Projekts | klappt ihn auf | **+** ein Ordner oder ein Element |
| eine Abfrage, ein Script, ein Listener, ein Task, eine Funktion | öffnet sein [Formular](Application.md#forms); eine Abfrage, ein Script und eine Funktion erscheinen unter dem Namen, mit dem sie aufgerufen werden (`geo.distance`), eine Funktion mit dem Symbol ihrer Art | |
| **domain** | öffnet die Domäne in zwei Tabs, **Config** (ihr YAML, schreibgeschützt: nie die Quellen, die Verbindungen oder den Rest der Konfiguration) und **Diagramm** ([Diagramme](Diagrams.md#the-diagram-of-the-domain)); ihr Chevron klappt sie auf | |
| eine Entität | öffnet ihre [Ansicht](Entities.md); ihr Chevron klappt sie auf | |
| eine abstrakte Entität (**Abstrakte**) | öffnet ihre Ansicht, wie die einer Entität ([Entitäten](Entities.md#abstract)); ihr Chevron klappt sie auf (ihre Eigenschaften und Beziehungen) | |
| eine Eigenschaft einer Entität | nichts: **PK** oder **FK**, wenn sie ein Schlüssel ist, das Symbol ihres Typs (der ganze Typ als Tooltip) und ihr Name, fett für den Primärschlüssel (IDE 1.15.0) | |
| eine Beziehung einer Entität | öffnet die Entität, die sie erreicht (`customer → Customers · N — 1`) | ↗ sie öffnen |
| eine View | öffnet ihr Formular ([Verwaltung](Administration.md#views-and-roles)); ihr Chevron klappt ihre **Entitäten** und **Roles** auf | |
| eine Entität einer View | öffnet die Entität (ein Name der Domäne); ein Muster (`Case*`) sagt nur, was es einschließt | |
| eine Rolle einer View | öffnet ihr Formular ([Verwaltung](Administration.md#views-and-roles)) | |
| ein Code von **source code** | klappt seine Dateien auf | ⤓, ↻, 🗑 ([Verwaltung](Administration.md#source-code)) |
| eine Datei von **data** oder eines Codes | öffnet sie, schreibgeschützt | |
| **config** | klappt die `lambdaORM.yaml` und die Datei jedes Projekts der application auf; jede öffnet sich in ihrem Editor ([Verwaltung](Administration.md#the-yaml)) | |
| ein Mapping | öffnet seine Ansicht: **Config**, **Liste**, **Diagramm** ([Verwaltung](Administration.md#mappings)) | |
| eine Source | öffnet ihre [Ansicht](Sources.md) (vor IDE 1.8.0 ihr Formular) | |
| ein Enum, ein Stage | öffnet sein Formular ([Verwaltung](Administration.md#forms)) | ein Stage: ◇ sein [Diagramm](Administration.md#the-diagram-of-a-stage) |
| **variablen (.env)** | öffnet sie ([Verwaltung](Administration.md#variables)) | |
| ein Ordner, eine Abfrage, ein Diagramm von **workbench** | öffnet ihn/sie ([Workbench](Projects.md)) | **+** in einem Ordner, ✎ bearbeiten, 🗑 löschen |

Ein Schema, das nicht gestartet ist, erscheint abgeblendet, mit seinem Zustand und seinem Grund (oder `Das Gateway nennt
keinen Grund: siehe sein Log`), seiner **lambdaORM.yaml**, um es zu korrigieren, und, mit `schema.admin`, 🗑, um es zu
entfernen; eines, dessen neue Version nicht gestartet ist, zeigt ⚠, während die vorherige antwortet. Seit IDE 1.9.0
öffnet sich ein Schema, dessen Konfiguration einen Fehler hat, trotzdem: Sein Baum ist da wie immer, das fehlerhafte
Element mit ⚠ markiert, ebenso die Knoten darüber; sein Formular sagt an der Stelle, wo es ist, was falsch ist, um es
dort zu korrigieren.

**Aktualisieren.** Die Schemas werden von selbst neu gelesen, und sofort, wenn das Gateway eine Änderung ankündigt. ⟳
liest neu, was sich anderswo geändert hat (durch eine andere IDE, die CLI, jemanden, der die Dateien bearbeitet): an der
Wurzel jede Verbindung; an einer Verbindung ihre Schemas, deren Domänen und das Gespeicherte; an einem Schema nur
dieses.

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
Schaltfläche ◫ links von den Tabs blendet ihn aus und ein. Die Breite wird gemerkt.

## Die Tabs {#the-tabs}

| Tab | Geöffnet von | Titel |
| --- | --- | --- |
| eine Abfrage | **+** der Tabs, **Abfragen** einer Entität, eine gespeicherte Abfrage, der Assistent | `Abfrage 1`, die Entität, der Name der gespeicherten Abfrage |
| eine Entität | eine Zeile einer Entität | ihr Name |
| ein Diagramm | ein gespeichertes Diagramm | sein Name |
| die Domäne | ein Klick auf **domain** | `Domäne (YAML) /` |
| ein Element eines Projekts, die Datei eines Projekts | seine Zeile | `crm.customersOf`, `crm.yaml` |
| ein Schema | eine Zeile eines Schemas | `Schema /` |
| sein YAML, ein Element, ein Stage-Diagramm | die Zeilen der [Verwaltung](Administration.md) | `lambdaORM.yaml /`, `Orders`, `Neu in Entitäten`, `Stage default`… |
| eine Datei | eine Datei von data oder eines Codes | ihr Name |
| eine Verbindung, Einstellungen, Werkzeuge | die Verbindung, das Menü | `Verbindung: northwind`, `Einstellungen`, `REST API · northwind`… |

- **+** öffnet einen Abfrage-Tab auf der Verbindung des aktiven Tabs, auf ihrem ersten Schema, das bereit ist; **×**
  schließt einen Tab; bis zu 20 Tabs.
- Ein Rechtsklick auf einen Tab: **Schließen**, **Andere schließen**, **Alle schließen** (seit IDE 1.9.0 ist das
  **⋯** der Leiste weg).
- Ein **•** nach dem Titel markiert ungespeicherte Änderungen.
- Mit mehreren Verbindungen sagt der Titel, welche: `Orders · production`.
- Ohne offenen Tab: `Öffne eine Abfrage, eine Entität oder ein Diagramm im Explorer oder beginne eine Abfrage mit +.`

**Wo es war.** Die offenen Tabs (mit dem Text jeder Abfrage, wie er getippt wurde, und den noch nicht gespeicherten
Diagrammen), der aktive und was im Explorer aufgeklappt war, werden im Browser aufbewahrt: Ein Neuladen, oder der
nächste Tag, beginnt dort, wo es war.
