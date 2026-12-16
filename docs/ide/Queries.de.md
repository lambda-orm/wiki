# Abfragen

In einem Abfrage-Tab wird eine Abfrage in der [Sprache](../queries/Query-Language.md) von λORM geschrieben, geprüft
und auf einem Schema des Gateways ausgeführt, mit ihren Daten und Optionen, und ihr Ergebnis als Baum, Tabelle, JSON
oder YAML angesehen. Jeder Tab hat sein eigenes Schema, seinen Text, seine Daten, Optionen und sein Ergebnis; beim
Wechseln der Tabs geht nichts verloren. Ein Tab wird mit dem **+** der Tabs geöffnet, mit **Abfragen** einer
[Entität](Entities.md), aus einer gespeicherten Abfrage, mit **Abfrage des Diagramms** eines
[Diagramms](Diagrams.md) oder vom [Abfrage-Assistenten](QueryWizard.md), der eine aus einem Diagramm schreibt.

![Eine Abfrage und ihr Ergebnis](images/ide-query.png)

## Die Werkzeugleiste {#the-toolbar}

| Steuerelement | Was es tut |
| --- | --- |
| **Speichern** (Strg+S), **Speichern unter…**, **Rückgängig** (Strg+Z), **Wiederholen** (Strg+Y) | Symbole am Anfang der Leiste, mit ihren Tooltips, dieselben wie in einem [Diagramm](Diagrams.md#in-a-diagram): bewahren die Abfrage in der [Workbench](Projects.md) auf (**gespeichert** sagt, dass sie keine Änderungen hat) oder eine Kopie unter anderem Namen; machen die Änderungen des Editors rückgängig und wiederholen sie |
| **Schema** | das Schema, auf dem die Abfrage läuft (nur die bereiten; `/` ist das an der Wurzel) |
| **Abfrage** / **Skript** | der Modus: eine Abfrage oder ein [Skript](../data-gateway/Rest.md#script), mehrere Abfragen in einer Transaktion (sie läuft dort, wo das Schema Skripte aktiviert hat). Jeder Modus behält seinen eigenen Text |
| kopieren | kopiert die Abfrage (oder das Skript) |
| formatieren | setzt jede Klausel der Abfrage in eine eigene Zeile ([unten](#format)) |
| **Assistent** | öffnet den [Abfrage-Assistenten](QueryWizard.md) auf dieser Abfrage |

## Der Editor {#the-editor}

Der Editor kennt die Domäne des Schemas und die Sprache von λORM:

- **Vorschläge** beim Tippen, oder mit Strg+Leertaste:

    | Nach | Schlägt er vor |
    | --- | --- |
    | einer Entität, `Products.`, oder einer Klausel, `….` | die Klauseln: `filter`, `include`, `map`, `sort`, `page`, `first`, `distinct`, `having`, `insert`, `update`, `delete`…, jede mit dem, was sie tut |
    | einer Variablen, `p.` | die Eigenschaften (mit ihrem Typ, PK, Pflicht) und die Beziehungen (`→ Categories`) ihrer Entität |
    | einer Beziehung zu vielen, `p.details.` | die Klauseln einer Beziehung (`map`, `filter`, `include`, `first`…) und die Mitglieder ihrer Entität |
    | einer Eigenschaft, `p.name.` | die Funktionen, die zu ihrem Typ passen (`upper()`, `year()`…), mit ihrer Dokumentation |
    | nichts | die Variablen im Gültigkeitsbereich, die Entitäten und die Funktionen |

- **Fehler**, beim Tippen im Text markiert: eine halbe Sekunde nachdem du aufhörst, liest λORM die Abfrage im Gateway
  und markiert, wo sie fehlschlägt (`entity Area not found`). Das braucht `read`.
- **Strg+Enter** führt die Hauptaktion aus: **run** (oder **execute script**).

![Vorschläge](images/ide-autocomplete.png)

### Formatieren {#format}

Die Schaltfläche formatieren schreibt jede Klausel in eine eigene Zeile, eingerückt, und teilt ein include oder ein map,
das nicht in 80 Spalten passt, auf: ein Element pro Zeile. Zweimal formatieren ergibt denselben Text; die Strings
bleiben, wie sie sind.

```ts
Orders.filter(p => p.customer.country == 'Germany').include(p => p.customer).page(1, 10)
```

```ts
Orders
	.filter(p => p.customer.country == 'Germany')
	.include(p => p.customer)
	.page(1, 10)
```

## Die Tabs der Abfrage {#the-tabs}

Unter der Abfrage die Tabs eines Panels: **Daten**, **Optionen**, **ausführen** (der, mit dem es sich öffnet), **plan**
([unten](#plan)), **trace**, wenn das Häkchen **trace** von ausführen gesetzt ist ([unten](#trace)), und **Verlauf**
([unten](#history)). **plan** und **trace** gibt es nur im Abfragemodus. Das Panel lässt sich auf seine Tabs
einklappen (▾), und seine Höhe wird gezogen (oder mit den Pfeiltasten eingestellt); der Browser merkt sich beides. Ein
• auf Daten oder Optionen zeigt, dass dort etwas steht.

## Daten {#data}

Die Werte der Parameter der Abfrage, als JSON-Objekt: in `Orders.filter(p => p.customerId == customer)` ist `customer`
ein Parameter, und **Daten** gibt ihn an, `{ "customer": "ALFKI" }`. Solange es leer ist, ist es zugeklappt, mit seinem
Text in einer Zeile; es öffnet sich, wenn etwas es füllt. Die Aktion **parameters** füllt es mit den Parametern der
Abfrage, jeder mit einem Wert seines Typs (`0`, `""`, heute…), und behält die schon vorhandenen. Sie ist eine
Schaltfläche des Tabs (Abfragemodus) und braucht nur `read`.

## Optionen {#options}

Die Optionen, mit denen die Abfrage läuft, in einer Zeile (`keine: die Standardwerte`, oder `stage: default · view:
sales`), und **bearbeiten**, das sie als **Formular** oder als **JSON** öffnet; **fertig** schließt sie:

| Option | Was sie ist |
| --- | --- |
| **Stage** | wo sie läuft: ein Stage des Schemas, zur Auswahl (mit data-gateway 4.4 die, die die Rollen der Zugangsdaten erlauben); leer, sein Standard-Stage |
| **View** | mit data-gateway 4.4, wenn die Rollen der Zugangsdaten mehr als eine ergeben: welche davon; leer, die ihrer Rollen |
| **Blockgröße** | Zeilen pro Block einer Massenoperation |
| **so viel wie möglich versuchen** | weitermachen, wenn eine Anweisung fehlschlägt: (Standard), ja oder nein |
| **Zeitlimit (ms)** | eines Skripts: es stoppt nach dieser Zeit (Skriptmodus) |
| **max. Iterationen** | eines Skripts: seine Schleifen, alle zusammen (Skriptmodus) |
| **Header** | Paare aus Name und Wert, die mit der Abfrage gesendet werden (**Header hinzufügen**) |

Ein leeres Feld wird nicht gesendet. Optionen, die das Formular nicht kennt, bleiben im JSON, wie sie sind.

![Optionen](images/ide-options.png)

**Topic** und **Block**, neben den Optionen, sind die von **execute queued**: das Topic der Warteschlange und die
Zeilen pro Nachricht.

## Ausführen {#execute}

Der Tab **ausführen** hat in einer Leiste, was die Abfrage ausführt, und darunter das [Ergebnis](#the-result) der
letzten Ausführung:

![Der Tab Ausführen](images/ide-query-execute.png)

| Element | Was es tut | Braucht |
| --- | --- | --- |
| **run** (Strg+Enter) | führt die Abfrage aus und zeigt ihre Zeilen unter der Leiste | `read`, oder `write` für eine Abfrage, die schreibt |
| **execute queued** | stellt sie in die Warteschlange von **Topic**, um sie später auszuführen (noch nicht verfügbar: das Gateway antwortet 501) | `queue` |
| **in Datei speichern…** | führt die Abfrage in eine oder mehrere JSON-Lines-Dateien aus ([unten](#save-to-file)); eine Abfrage, kein Skript | wie **run** |
| **trace** | ein Häkchen, standardmäßig aus: **run** fragt auch nach dem Trace der Abfrage, und der Tab **trace** erscheint ([unten](#trace)) | wie **run**; data-gateway ≥ 9.15 |
| **execute script** | führt das Skript aus (Skriptmodus; dort die einzige) | `script`, und Skripte im Schema aktiviert |

Eine Schaltfläche, die die Zugangsdaten nicht nutzen können, ist deaktiviert, und ihr Tooltip sagt warum
(`„reader“ hat die Berechtigung queue nicht`). Was λORM mit der Abfrage tut, ohne sie auszuführen, steht im Tab
[plan](#plan).

## Plan {#plan}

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
gezeigt…`). Eine Abfrage mit einem Fehler zeigt ihn wie das [Ergebnis](#the-result), mit **use …**, wenn das Gateway
einen Namen vorschlägt.

![Der Tab Plan: sein Diagramm, ein Sentence ausgewählt](images/ide-query-plan.png)

## Trace {#trace}

Das Häkchen **trace** von **ausführen** (standardmäßig aus) lässt **run** nach dem Trace der Abfrage fragen
(`options.trace`; data-gateway ≥ 9.15): was λORM für sie getan hat, als Spans mit ihren Zeiten. Gesetzt, erscheint ein
Tab **trace** zwischen **plan** und **Verlauf**; nicht gesetzt, ändert sich nichts. Ein Gateway, das keinen Trace
liefert, sagt es (`Dieses Gateway lieferte keinen Trace (es braucht ein data-gateway in Rust ≥ 9.15).`).

| Teil | Was er hat |
| --- | --- |
| die Leiste | **gesamt** (die Zeit des Ganzen), wie viele **Sentences** und **Verbindungen**, die **Fehler**, wenn es welche gibt; **alle aufklappen**, **alle zuklappen** und **kopieren** (die Spans als JSON) |
| der Baum | eine Zeile pro Span: `execute` (die Wurzel), `compile`, `connection` (das Warten auf eine Verbindung eines Pools), `sentence` (jede an eine Source gesendete, mit ihren Includes), `includes`, `transaction`, `cursor` und `fetch` (ein Lesen im Streaming); jede mit dem, was sie sagt (Entität, Source, Zeilen…), ihrer Zeit als Balken auf der Zeit des Ganzen und ihrer Dauer. ▾ / ▸ klappen einen Span mit Kindern zu |
| das Detail | ein gewählter Span: sein Start und seine Dauer, sein Fehler, sein Ausdruck oder seine Sentence, seine Parameter (bei einer langen Liste die ersten 20 und wie viele mehr) und seine übrigen Attribute |

Er ist live: Während ein Lesen im Streaming läuft, kommen die Spans, wie sie geschehen (`trace läuft…`), und die noch
nicht beendeten wachsen. Der Trace ist `options.trace` von [execute](../data-gateway/Rest.md#trace); am Ergebnis
ändert er nichts.

![Der Tab Trace: die Spans eines Lesens mit Includes, einer ausgewählt](images/ide-query-trace.png)

## Das Ergebnis {#the-result}

Was **ausführen** unter seiner Leiste zeigt: der Status, die Operation, ihre Zeit (in ms, s oder min; bei einem Lesen im
Streaming auch die Zeit bis zu den ersten Zeilen, `erste Zeilen 120 ms`), die Zeilen und die Größe; dann vier Ansichten:

| Ansicht | Zeigt |
| --- | --- |
| **Baum** | das Ergebnis, zwei Ebenen aufgeklappt, jede Liste und jedes Objekt mit seiner Größe |
| **Tabelle** | die Zeilen als Tabelle, wenn das Ergebnis eine Liste von Zeilen ist; ein Objekt in einer Zelle als JSON |
| **json** / **yaml** | der Text, schreibgeschützt, mit Farben, Einklappen und Suche |

### Wie viele Zeilen es zeigt {#rows-to-show}

Seit der IDE 1.15.0 zeigen die Ansichten **die ersten 20 Zeilen** einer längeren Liste. Die Auswahl in der Leiste des
Ergebnisses, neben Kopieren und Exportieren, zeigt mehr: **20**, **50**, **100**, **500**, **1.000**, **5.000** oder
**alle**. Das Ergebnis behält alle gelesenen Zeilen: Die Auswahl ändert nur, was die Ansichten zeichnen.

Zeigen die Ansichten weniger Zeilen, als das Ergebnis hat, sagt es ein Hinweis darüber, mit dem, was dir alle gibt:

| Im Hinweis | Was es tut |
| --- | --- |
| `Erste 20 Zeilen von 5.000` | wie viele Zeilen die Ansichten zeigen, von wie vielen im Ergebnis |
| **alles herunterladen** | lädt alle Zeilen des Ergebnisses als **JSON**, **YAML** oder **TXT (tabulatorgetrennt)** herunter |
| **in Datei(en) speichern…** | führt die Abfrage erneut in eine oder mehrere JSON-Lines-Dateien aus ([unten](#save-to-file)), nicht während des Lesens |

- Die Tabelle zeichnet nur die sichtbaren Zeilen, sodass sie durch 100 000 Zeilen scrollt wie durch 50. Zahlen und
  Daten folgen dem regionalen Format der [Einstellungen](index.md#the-window) (der Wert, wie er kam, in seinem Tooltip).
- Der Baum zeichnet die Kinder eines Knotens nur, solange er offen ist, jeweils 100 (**N weitere anzeigen**).
- **json** und **yaml** werden erst gebaut, wenn sie gewählt werden. Ein Text, der zu groß zum Anzeigen ist, nennt
  seine Größe und bittet um weniger Zeilen (`Der Text hat 24.3 MB: zu groß, um ihn hier zu zeigen. Zeige weniger
  Zeilen, nutze den Baum oder die Tabelle, oder exportiere ihn.`).
- **freigeben**, neben der Größe (nicht während des Lesens), gibt die im Browser gehaltenen Ergebnisse des Tabs frei:
  ein großer Abruf belegt Hunderte MB, bis ein anderer ihn ersetzt. Eine neue Ausführung gibt beim Start das vorige
  Ergebnis frei.
- **kopieren** kopiert, was angezeigt wird; die Tabelle als tabulatorgetrennter Text, bereit zum Einfügen in eine
  Tabellenkalkulation.
- **exportieren** lädt das ganze Ergebnis als **JSON**, **YAML** oder **TXT (tabulatorgetrennt)** herunter.
- **Ein Fehler** zeigt seinen Namen, Code und seine Meldung. Wenn das Gateway einen Namen vorschlägt (`entity Area not
  found; did you mean Areas?`), ersetzt **Areas verwenden** ihn in der Abfrage.

## Große Ergebnisse {#large-results}

**run** liest eine Abfrage im Streaming ([NDJSON](../data-gateway/Rest.md#streaming)): Die Zeilen erscheinen, sobald sie
kommen (`lese… 35000 Zeilen`), und das Ergebnis wartet nicht auf die letzte.

- **stoppen**, neben der Anzahl, beendet das Lesen: Die bis dahin gelesenen Zeilen bleiben (`Gestoppt: die 35000 bis
  dahin gelesenen Zeilen.`).
- Der Arbeitsbereich behält höchstens **100 000 Zeilen**. Dort hält er an und sagt es (`Bei 100000 Zeilen gestoppt,
  dem Maximum des Arbeitsbereichs: die Abfrage seitenweise lesen (.page(1, n)) oder stärker filtern.`). Für mehr Zeilen
  [in eine Datei speichern](#save-to-file).
- Eine Abfrage, die schreibt, oder eine, die nicht im Streaming gelesen werden kann, kommt ganz, am Ende.

## In Datei speichern {#save-to-file}

**in Datei speichern…**, neben **run** (oder **in Datei(en) speichern…** im Hinweis eines Ergebnisses), führt die
Abfrage im Streaming in [JSON-Lines](https://jsonlines.org/)-Dateien aus: eine Zeile pro Datensatz, so wie das Gateway
sie sendet, ohne sie in der IDE zu behalten. Seit der IDE 1.14.0 öffnet es zuerst einen Dialog:

![In Datei speichern](images/ide-save-to-file.png)

| Option | Was sie tut |
| --- | --- |
| **komprimieren (gzip)** | komprimiert jede Datei beim Schreiben (`.jsonl.gz`) |
| **auf mehrere Dateien aufteilen** | eine neue Datei alle **Zeilen pro Datei** (anfangs 100 000) oder alle **MB pro Datei** (anfangs 100; die Größe vor gzip) |
| **Dateinamen** | die Namen, die die Dateien haben werden |

Die Dateien heißen nach der Entität, von der die Abfrage ausgeht, und der Uhrzeit: `Orders_20261213-093005.jsonl`, oder
`Orders_20261213-093005_1.jsonl`, `_2`… beim Aufteilen (eine Abfrage, die von keiner Entität ausgeht: der Name des
Schemas).

| Wo | Wie die Dateien geschrieben werden | Grenze |
| --- | --- | --- |
| Chrome, Edge, die Desktop-IDE | ein Dialog fragt wohin (bei mehreren Dateien einmal nach einem Ordner), und die Zeilen gehen auf die Festplatte, sobald sie kommen | keine |
| Firefox, Safari | jede Datei bleibt bis zu ihrem Ende im Speicher, dann wird sie heruntergeladen | eine Datei: 100 000 Zeilen, dort hält es an und sagt es; mehrere Dateien: keine Gesamtgrenze, höchstens 100 000 Zeilen pro Datei |

100 000 Mitarbeiter mit 4 Includes ergeben eine Datei von 146 MB (15 MB mit gzip), in etwa 5 s.

- Während des Speicherns zählt das Ergebnis die Zeilen (`speichere… 35000 Zeilen`), und **stoppen** beendet es: Die
  Dateien behalten die geschriebenen Zeilen.
- Am Ende: `100000 Zeilen gespeichert in` der Datei, oder `100000 Zeilen in 4 Dateien gespeichert in` dem Ordner.
- Eine Abfrage, die mittendrin fehlschlägt, lässt ihre Datei mit den bis dahin geschriebenen Zeilen, und das Ergebnis
  sagt, dass sie unvollständig ist (`Unvollständig: 35000 Zeilen vor dem Fehler gespeichert in` der Datei). Eine, die
  vor ihrer ersten Zeile fehlschlägt, hinterlässt keine Datei.

### Der Pfad der Datei {#the-path-of-the-file}

Das Ergebnis und der [Verlauf](#history) zeigen die Datei mit einer Schaltfläche, die sie kopiert:

- **Die Desktop-IDE** speichert mit dem nativen Dialog und schreibt die Datei selbst: Sie zeigt den ganzen Pfad
  (`/data/exports/Orders_20261213-093005.jsonl`) und **Pfad kopieren**.
- **Ein Browser** gibt der Seite nur den Namen der Datei, nicht ihren Ordner: Die IDE zeigt den Namen, **Namen
  kopieren**, und ihr Tooltip sagt, dass die Datei dort ist, wo du sie gespeichert hast.

## Verlauf {#history}

**Verlauf (N)** ist der letzte Tab des Panels. Er hat jede
Ausführung des Schemas, die letzten 100, die neuesten zuerst, auch die fehlgeschlagenen:

| Spalte | Was sie hat |
| --- | --- |
| **wann** | Datum und Uhrzeit der Ausführung |
| **Abfrage** | ihr Text (`script:` vor einem Skript); ein Klick lädt sie in den Editor, mit ihren Daten und Optionen |
| **Ergebnis** | der Status oder der Fehler; `(stopped)`, wenn sie gestoppt wurde, `(cut)`, wenn sie die Grenze erreichte |
| **Zeilen** / **Größe** | was sie gelesen hat |
| **gesamt** | die Zeit der ganzen Ausführung |
| **erste Zeilen** | die Zeit bis zu den ersten Zeilen eines Lesens im Streaming |
| **Datei** | die Datei, in die sie [gespeichert](#the-path-of-the-file) wurde, mit ihrer Kopier-Schaltfläche; ⚠, wenn sie unvollständig ist |

Er behält nie die Zeilen und keine Zugangsdaten. **Verlauf löschen** leert ihn. Er wird im Browser aufbewahrt.
