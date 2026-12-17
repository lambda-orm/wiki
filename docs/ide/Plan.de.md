# Plan

Was λORM mit einer Abfrage tut, ohne sie auszuführen: die Anweisung, die es an jede Quelle sendet, wie jedes Feld aus
seiner Spalte gelesen wird, die Filter, die das Mapping und die View hinzufügen, und was im Speicher läuft. Er ist ein
Tab einer [Abfrage](Queries.md), neben **ausführen**.

**plan** ist ein Tab der Abfrage, zwischen **ausführen** und **Verlauf** (nur im Abfragemodus). Geöffnet, fragt er das
Gateway nach dem Plan der Abfrage, wie sie ist, mit ihren Optionen; er fragt erneut, wenn sich die Abfrage oder ihre
Optionen ändern, eine halbe Sekunde nachdem man aufhört zu tippen (nicht bei jeder Taste). Er sendet keine Daten und
führt nichts aus. Er braucht `read`.

Er hat zwei Unter-Tabs (der Browser merkt sich den gewählten):

- **Diagramm**: was λORM mit der Abfrage tut, in Swimlanes, von links nach rechts:

    | Lane | Was sie hat |
    | --- | --- |
    | **domain** | eine Tabelle pro Sentence (die Wurzel und jedes Include, mit seinem Elternteil über seine Relation verbunden), so wie der [Assistent](QueryWizard.md) eine Abfrage zeichnet: die Properties ihres map als Zeilen, mit ihren Ausdrücken und dem, was über die Abfrage hinaus mit ihnen geschieht (`readExp`, eine Maske der View, `writeExp`, `default`); darunter ihr Filter (und die Filter, die die View hinzufügt, nach ihrem Ursprung benannt), sort und page |
    | **mapping** | die Tabelle ihres Mappings, jede Property durch eine Linie mit ihrer Spalte verbunden; die Filter, die das Mapping hinzufügt, nach ihrem Ursprung |
    | **dialect** | die Sentence, die läuft: das SQL an seinen Klauseln umbrochen, oder die Pipeline von MongoDB als JSON |
    | **source** | die Source, auf der sie läuft |
    | **in memory** | was λORM nach den Sentences im Speicher tut |

    Eine gewählte Tabelle, Zeile oder ein Abschnitt zeigt ihr Detail rechts; eine Property und ihre Spalte leuchten
    zusammen auf. Das Mausrad zoomt, Ziehen verschiebt, **verkleinern**, **vergrößern** und **einpassen** sind in seiner
    Leiste.

- **YAML**: dasselbe als YAML, mit **kopieren** und **herunterladen**.

Die Mappings, die Ausdrücke jedes Feldes und die Filter und Masken der View sind die ganzen Metadaten der Abfrage: Sie
brauchen `metadata.read` (data-gateway ≥ 9.11). Ohne sie, oder mit einem älteren Gateway, zeigt der Plan nur seine
Sentences und Sources, und eine Zeile darüber sagt warum (`„reader“ hat kein metadata.read: nur der Plan wird
gezeigt…`). Eine Abfrage mit einem Fehler zeigt ihn wie das [Ergebnis](Queries.md#the-result), mit **use …**, wenn das Gateway
einen Namen vorschlägt.

![Der Tab Plan: sein Diagramm, ein Sentence ausgewählt](images/ide-query-plan.png)

## Was er das Gateway fragt {#gateway}

| Was | Anfrage | Braucht |
| --- | --- | --- |
| die Anweisungen und ihre Quellen | [`POST /plan`](../data-gateway/Rest.md#plan): `{ entity, dialect, source, sentence, children?, inMemory? }` | `read` |
| die Mappings, die Felder und die Filter | [`POST /metadata`](../data-gateway/Rest.md#metadata) | `metadata.read` (data-gateway ≥ 9.11) |

Das YAML des Unter-Tabs ist, was sie antworten. Derselbe Plan ist `dgw plan`, `orm_plan` über MCP und `query.plan`
über WebSocket ([die Operationen](../data-gateway/Rest.md#summary)).
