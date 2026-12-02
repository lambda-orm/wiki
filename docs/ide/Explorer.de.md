# Explorer

Links die Verbindungen und die Schemas jeder einzelnen: ihre Metadaten, ihr Zustand, ihr Quellcode und was in ihnen
gespeichert ist. Hier beginnt alles: Ein Klick öffnet eine Entität, eine Abfrage, ein Diagramm oder ein Formular in
einem Tab auf der rechten Seite.

## Sein Baum {#its-tree}

```text
λORM Data Gateway ▾   Verbindungen 1        ⟳ · + Neue Verbindung
northwind  http://data-gateway:9090         ⟳ Aktualisieren
├─ Administration                           Benutzer · Sicherheit · Aktivität · Observability · Persistenz · Werkzeuge
└─ Schemas                                  Neues Schema · Exportieren · Importieren
└─ /  crm.company · default                 sein Tab: View, Stage, Befehle, Informationen, Verlauf   ⟳
   ├─ Metadaten
   │  ├─ config                             die lambdaORM.yaml                  (config.read)
   │  ├─ domain                             die Domäne als YAML, schreibgeschützt
   │  │  ├─ Abstrakte  +                    die abstrakten Entitäten, die die anderen erweitern
   │  │  ├─ Entitäten  +                    Filter · jede Entität: Eigenschaften (n), Beziehungen (n)
   │  │  └─ Enums  +
   │  ├─ application                        ihre Start-Tasks und Listener       (application.read)
   │  └─ infrastructure                                                         (infrastructure.read)
   │     ├─ Mappings  +
   │     ├─ Quellen  +
   │     ├─ Stages  +                       jeder Stage: ◇ sein Diagramm
   │     ├─ Views  +                        jede View: Entitäten, Roles  +
   │     └─ Variablen (.env)
   ├─ Zustand                                                                   (state.read)
   │  └─ data                               die Dateien von data/
   ├─ Quellcode  </>                        der erzeugte Code, nach Sprache     (sourceCode.read)
   │  └─ TypeScript · node                  ⤓ .zip · ↻ neu erzeugen · 🗑 löschen
   └─ Workbench  +                          Projekte, Ordner, Abfragen und Diagramme
```

![Der Explorer](images/ide-explorer.png)

Jede Verbindung ist ein Baum: ihre **Administration** ([Verbindungen](Connections.md#administration)) und ihre
**Schemas**. Neben jedem Schema die Rolle von λORM und der Stage, mit denen die Sitzung dort arbeitet (`crm.company ·
default`, data-gateway 6.0), gewählt in seinem [Tab](Administration.md#the-schema-tab); eine andere Wahl liest den
Baum des Schemas neu, so wie diese Rolle ihn sieht. Die **Abstrakten** einer Domäne kommen zuerst, nach Namen: Seit IDE
1.6.0 werden sie aus der Domäne gelesen, die das Gateway gibt (`domain.abstracts`, data-gateway 6.0), nur mit `read`;
mit einem älteren Gateway aus der `lambdaORM.yaml`, mit `domain.read`. Ihr **+** öffnet eine neue Entität, die abstrakt
beginnt. Was eine Berechtigung braucht, erscheint ohne sie nicht: Nur mit `read` hat ein Schema seine **Metadaten →
domain** und seine **Workbench**. Das **+** von **Abstrakte**, **Entitäten** und **Enums** (mit `domain.write`) und von
**Mappings**, **Quellen**, **Stages**, **Views** und den **Roles** einer View (mit `infrastructure.write`) öffnet das
Formular eines neuen Elements ([Verwaltung](Administration.md#forms)).

**Ein Knoten mit Formular, der aufklappt** (ein Schema, seine Domäne, eine Entität, eine View, ein Knoten der
Administration mit Seite): Ein Klick auf seinen Namen öffnet sein Formular, und nur sein Chevron klappt ihn auf oder
zu. Ein Doppelklick öffnet ihn auch.

| Zeile | Ein Klick | Ihre Schaltflächen |
| --- | --- | --- |
| eine Verbindung | ihr Name öffnet ihre Seite ([Verbindungen](Connections.md)) | ⟳ aktualisieren |
| **Administration** | klappt auf, was ihre Zugangsdaten vom Gateway verwalten dürfen ([Verbindungen](Connections.md#administration)) | |
| ein Schema | öffnet seinen Tab ([Verwaltung](Administration.md#the-schema-tab)); sein Chevron klappt es auf | ⟳ es aktualisieren |
| **config** | öffnet die `lambdaORM.yaml` ([Verwaltung](Administration.md#the-yaml)) | |
| **domain** | öffnet die Domäne als YAML (nur die Domäne: nie die Quellen, die Verbindungen oder den Rest der Konfiguration); ihr Chevron klappt sie auf | |
| eine Entität | öffnet ihre [Ansicht](Entities.md); ihr Chevron klappt sie auf | |
| eine abstrakte Entität (**Abstrakte**) | öffnet ihre Ansicht, wie die einer Entität ([Entitäten](Entities.md#abstract)); ihr Chevron klappt sie auf (ihre Eigenschaften und Beziehungen) | |
| eine Eigenschaft einer Entität | nichts: ihr Name, fett für den Primärschlüssel, und ihr Typ | |
| eine Beziehung einer Entität | öffnet die Entität, die sie erreicht (`customer → Customers · N — 1`) | ↗ sie öffnen |
| eine Source | öffnet ihre [Ansicht](Sources.md) (vor IDE 1.8.0 ihr Formular) | |
| ein Enum, ein Mapping, ein Stage | öffnet sein Formular ([Verwaltung](Administration.md#forms)) | ein Stage: ◇ sein [Diagramm](Administration.md#the-diagram-of-a-stage) |
| eine View | öffnet ihr Formular ([Verwaltung](Administration.md#views-and-roles)); ihr Chevron klappt ihre **Entitäten** und **Roles** auf | |
| eine Entität einer View | öffnet die Entität (ein Name der Domäne); ein Muster (`Case*`) sagt nur, was es einschließt | |
| eine Rolle einer View | öffnet ihr Formular ([Verwaltung](Administration.md#views-and-roles)) | |
| **application**, **Variablen (.env)** | öffnet es ([Verwaltung](Administration.md)) | |
| eine Datei von **data** oder eines Codes | öffnet sie, schreibgeschützt | |
| ein Code von **Quellcode** | klappt seine Dateien auf | ⤓, ↻, 🗑 ([Verwaltung](Administration.md#source-code)) |
| ein Ordner, eine Abfrage, ein Diagramm | öffnet ihn/sie ([Workbench](Projects.md)) | **+** in einem Ordner, ✎ bearbeiten, 🗑 löschen |

Ein Schema, das nicht gestartet ist, erscheint abgeblendet, mit seinem Zustand und seinem Grund (oder `Das Gateway nennt
keinen Grund: siehe sein Log`), seiner **config**, um es zu korrigieren, und, mit `schema.admin`, 🗑, um es zu
entfernen; eines, dessen neue Version nicht gestartet ist, zeigt ⚠, während die vorherige antwortet.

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
| die Domäne | Doppelklick auf **domain** | `Domäne (YAML) /` |
| ein Schema | eine Zeile eines Schemas | `Schema /` |
| sein YAML, ein Element, ein Stage-Diagramm | die Zeilen der [Verwaltung](Administration.md) | `lambdaORM.yaml /`, `Orders`, `Neu in Entitäten`, `Stage default`… |
| eine Datei | eine Datei von data oder eines Codes | ihr Name |
| eine Verbindung, Einstellungen, Werkzeuge | die Verbindung, das Menü | `Verbindung: northwind`, `Einstellungen`, `REST API · northwind`… |

- **+** öffnet einen Abfrage-Tab auf der Verbindung des aktiven Tabs, auf ihrem ersten Schema, das bereit ist; **×**
  schließt einen Tab; bis zu 20 Tabs.
- Ein Rechtsklick auf einen Tab, oder **⋯** am Ende der Leiste: **Schließen**, **Andere schließen**, **Alle
  schließen**.
- Ein **•** nach dem Titel markiert ungespeicherte Änderungen.
- Mit mehreren Verbindungen sagt der Titel, welche: `Orders · production`.
- Ohne offenen Tab: `Öffne eine Abfrage, eine Entität oder ein Diagramm im Explorer oder beginne eine Abfrage mit +.`

**Wo es war.** Die offenen Tabs (mit dem Text jeder Abfrage, wie er getippt wurde, und den noch nicht gespeicherten
Diagrammen), der aktive und was im Explorer aufgeklappt war, werden im Browser aufbewahrt: Ein Neuladen, oder der
nächste Tag, beginnt dort, wo es war.
