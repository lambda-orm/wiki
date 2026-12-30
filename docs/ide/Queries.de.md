# Abfragen

In einem Abfrage-Tab wird eine Abfrage in der [Sprache](../queries/Query-Language.md) von λORM geschrieben, geprüft
und auf einem Schema des Gateways ausgeführt, mit ihren Daten und Optionen, und ihr Ergebnis als Baum, Tabelle,
JSON oder YAML angesehen. Jeder Tab hat seinen eigenen Text, seine Daten, Optionen und sein Ergebnis; beim Wechseln
der Tabs geht nichts verloren. Ein Tab wird mit dem **+** der [Leiste](index.md#the-bar) geöffnet, mit **Abfragen**
einer [Entität](Entities.md), aus einer gespeicherten Abfrage, mit **Abfrage des Diagramms** eines
[Diagramms](Diagrams.md) oder vom [Abfrage-Assistenten](QueryWizard.md), der eine aus einem Diagramm schreibt.

![Eine Abfrage und ihr Ergebnis](images/ide-query.png)

## Eine neue Abfrage, ein neues Skript {#new}

Das **+** der Leiste hat **Neue Abfrage** und **Neues Skript**, für das Schema des aktiven Tabs. Beide fragen nach
**Name**, **Beschreibung** und **Ordner** der [Workbench](Projects.md), und **Erstellen** öffnet sie. Ein
[Skript](../data-gateway/Rest.md#script) sind mehrere Abfragen in einer Transaktion; es läuft dort, wo das Schema
Skripte aktiviert hat.

Ihr Tab hat zwei Tabs: **Informationen** (ihr Name, ihre Beschreibung, ihr Schema, wann sie erstellt und geändert
wurde) und **Abfrage** (oder **Skript**). Eine gespeicherte öffnet sich auf Informationen; eine aus einer Entität
geöffnete Abfrage hat nur ihren Text, bis sie gespeichert wird.

## Die Werkzeugleiste {#the-toolbar}

Was mit der Abfrage getan wird, ist in der [Leiste](index.md#the-bar) des Fensters:

| Steuerelement | Was es tut |
| --- | --- |
| **speichern** (Strg+S), **speichern unter…**, **rückgängig** (Strg+Z), **wiederholen** (Strg+Y) | bewahren die Abfrage in der [Workbench](Projects.md) auf (ein **•** in ihrem Tab sagt, dass sie Änderungen hat) oder eine Kopie unter anderem Namen; machen die Änderungen des Editors rückgängig und wiederholen sie |
| kopieren | kopiert die Abfrage (oder das Skript) |
| formatieren | setzt jede Klausel der Abfrage in eine eigene Zeile ([unten](#format)) |
| **Assistent** | öffnet den [Abfrage-Assistenten](QueryWizard.md) auf dieser Abfrage |
| **Ansicht** | die Form des Ergebnisses: Baum, Tabelle, JSON oder YAML |
| **Exportieren** | der Text der Abfrage, oder ihr Ergebnis |
| **Im Text suchen** | sucht in der Abfrage; Enter und Umschalt+Enter gehen durch die Treffer |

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

Unter der Abfrage die Tabs eines Panels: **Daten**, **Optionen**, **ausführen** (der, mit dem es sich öffnet),
**plan** ([Plan](Plan.md)), **trace**, wenn das Häkchen **trace** von ausführen gesetzt ist ([Trace](Trace.md)),
und **Verlauf** ([unten](#history)). **plan** und **trace** gibt es nur bei einer Abfrage, nicht bei einem Skript.
Das Panel lässt sich auf seine Tabs einklappen (▾), und seine Höhe wird gezogen (oder mit den Pfeiltasten
eingestellt); der Browser merkt sich beides. Ein • auf Daten oder Optionen zeigt, dass dort etwas steht.

## Daten {#data}

Die Werte der Parameter der Abfrage, als JSON-Objekt: in `Orders.filter(p => p.customerId == customer)` ist `customer`
ein Parameter, und **Daten** gibt ihn an, `{ "customer": "ALFKI" }`. Solange es leer ist, ist es zugeklappt, mit seinem
Text in einer Zeile; es öffnet sich, wenn etwas es füllt. Die Aktion **parameters** füllt es mit den Parametern der
Abfrage, jeder mit einem Wert seines Typs (`0`, `""`, heute…), und behält die schon vorhandenen. Sie ist eine
Schaltfläche des Tabs (nicht bei einem Skript) und braucht nur `read`.

## Optionen {#options}

Die Optionen, mit denen die Abfrage läuft, nach ihrem Zweck gruppiert, als **Formular** oder als **JSON**:

| Option | Was sie ist |
| --- | --- |
| **Stage** | wo sie läuft: ein Stage des Schemas. Anfangs der des Schemas (`default (Standard)`); einen anderen zu wählen wählt ihn auch im [Schema](Administration.md#the-schema-tab) |
| **View** | was sie von der Domäne sieht: eine der Views deiner Rollen |
| **Rolle** | was sie in dieser View lesen und schreiben kann: eine deiner Rollen darin |
| **max. Zeilen** | ein Lesen gibt höchstens diese Zeilen, und eine mehr ist ein Fehler; leer, das Limit deiner Rolle |
| **null behalten** / **Leere behalten** | ein Lesen behält die Eigenschaften, deren Wert null ist / `""` oder `[]` ist (ein include ohne Zeilen); leer, sie werden weggelassen |
| **Include-Cache** | wie viele Kinder von Includes zu einem ein Lesen behält, um sie nicht erneut zu lesen (0, keine); leer, 200 000 |
| **Trace** | **run** gibt auch ihren Trace: dasselbe wie das Häkchen daneben |
| **Blockgröße** | Zeilen pro Block einer Massenoperation; leer, alle auf einmal |
| **so viel wie möglich versuchen** | weitermachen, wenn eine Anweisung fehlschlägt; leer, sie stoppt |
| **transaktional** | in einer Transaktion, oder ohne eine (jede Anweisung committet für sich); leer, λORM entscheidet: ein Schreiben eines Aggregats und ein Skript, ja; ein Lesen, nein |
| **max. Verbindungen** | wie viele Verbindungen sie gleichzeitig nimmt, von allen ihren Sources (mehr lesen die Includes parallel); leer, die, die die Pools frei haben |
| **max. Verbindungen pro Quelle** | dasselbe, von jeder Source (1: ihre Includes nacheinander) |
| **Zeitlimit (ms)** | eines Skripts: es stoppt nach dieser Zeit |
| **max. Iterationen** | eines Skripts: seine Schleifen, alle zusammen |
| **Rollback** | eines Skripts: was es getan hat, wird rückgängig gemacht, wenn es seinen Wert gibt, um es zu testen |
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
| **herunterladen .jsonl** | [speichert in eine Datei](#save-to-file): führt die Abfrage in eine oder mehrere JSON-Lines-Dateien aus; eine Abfrage, kein Skript | wie **run** |
| **trace** | ein Häkchen, standardmäßig aus: **run** fragt auch nach dem Trace der Abfrage, und der Tab **trace** erscheint ([Trace](Trace.md)) | wie **run** |
| **execute script** | führt das Skript aus (dort die einzige) | `script`, und Skripte im Schema aktiviert |

Eine Schaltfläche, die die Zugangsdaten nicht nutzen können, ist deaktiviert, und ihr Tooltip sagt warum
(`„reader“ hat die Berechtigung queue nicht`). Was λORM mit der Abfrage tut, ohne sie auszuführen, steht im Tab
[plan](Plan.md).

## Plan {#plan}

**plan** ist ein Tab der Abfrage, zwischen **ausführen** und **Verlauf** (nicht bei einem Skript): was λORM mit der
Abfrage tut, ohne sie auszuführen. Er hat eine eigene Seite: [Plan](Plan.md).

## Trace {#trace}

**trace** ist ein Tab der Abfrage, der erscheint, wenn das Häkchen **trace** von **ausführen** gesetzt ist: was λORM für
die Abfrage getan hat, als Spans mit ihren Zeiten. Er hat eine eigene Seite: [Trace](Trace.md).

## Das Ergebnis {#the-result}

Was **ausführen** unter seiner Leiste zeigt: der Status, die Operation, ihre Zeit (in ms, s oder min; bei einem Lesen im
Streaming auch die Zeit bis zu den ersten Zeilen, `erste Zeilen 120 ms`), die Zeilen und die Größe; dann vier Ansichten:

| Ansicht | Zeigt |
| --- | --- |
| **Baum** | das Ergebnis, zwei Ebenen aufgeklappt, jede Liste und jedes Objekt mit seiner Größe |
| **Tabelle** | die Zeilen als Tabelle, wenn das Ergebnis eine Liste von Zeilen ist; ein Objekt in einer Zelle als JSON |
| **json** / **yaml** | der Text, schreibgeschützt, mit Farben, Einklappen und Suche |

### Wie viele Zeilen es zeigt {#rows-to-show}

Die Ansichten zeigen **die ersten 20 Zeilen** einer längeren Liste. Die Auswahl über dem Ergebnis, neben Kopieren,
zeigt mehr: **20**, **50**, **100**, **500**, **1.000**, **5.000** oder **alle**. Das Ergebnis behält alle
gelesenen Zeilen: Die Auswahl ändert nur, was die Ansichten zeichnen.

Zeigen die Ansichten weniger Zeilen, als das Ergebnis hat, sagt es ein Hinweis darüber, mit dem, was dir alle gibt:

| Im Hinweis | Was es tut |
| --- | --- |
| `Erste 20 Zeilen von 5.000` | wie viele Zeilen die Ansichten zeigen, von wie vielen im Ergebnis |
| **alles herunterladen** | lädt alle Zeilen des Ergebnisses als **JSON**, **YAML** oder **TXT (tabulatorgetrennt)** herunter |
| **in Datei(en) speichern** | führt die Abfrage erneut in eine oder mehrere JSON-Lines-Dateien aus ([unten](#save-to-file)), nicht während des Lesens |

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
- **Exportieren**, in der Leiste, lädt das ganze Ergebnis als **JSON**, **YAML** oder **TXT (tabulatorgetrennt)**
  herunter.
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

**herunterladen .jsonl**, neben **run** (**speichern .jsonl**, wenn es nach der Datei fragt; oder **in Datei(en)
speichern** im Hinweis eines Ergebnisses), führt die Abfrage im Streaming in [JSON-Lines](https://jsonlines.org/)-Dateien
aus: eine Zeile pro Datensatz, so wie das Gateway sie sendet, ohne sie in der IDE zu behalten. Es läuft sofort, mit dem,
was in den **Optionen** gewählt ist, in ihrer Gruppe **In Datei speichern** (der Browser merkt es sich; die Schaltfläche
sagt es kurz: `herunterladen .jsonl.gz · Zeilen pro Datei: 100000`):

| Option | Was sie tut |
| --- | --- |
| **komprimieren (gzip)** | komprimiert jede Datei beim Schreiben (`.jsonl.gz`) |
| **auf mehrere Dateien aufteilen** | eine neue Datei alle **Zeilen pro Datei** (anfangs 100 000) oder alle **MB pro Datei** (anfangs 100; die Größe vor gzip) |
| **direkt in die Downloads des Browsers** | die Vorgabe: Es fragt nicht |
| **jedes Mal nach der Datei (oder dem Ordner) fragen** | ein Dialog des Browsers, wo es ihn gibt (Chrome, Edge) |
| **in einem Storage des Gateways** | das Gateway schreibt die Dateien in einen seiner [Storages](../data-gateway/Configuration.md#storages): [unten](#save-to-storage) |
| **Dateinamen** | die Namen, die die Dateien haben werden |

Die Dateien heißen nach der Entität, von der die Abfrage ausgeht, und der Uhrzeit: `Orders_20261213-093005.jsonl`, oder
`Orders_20261213-093005_1.jsonl`, `_2`… beim Aufteilen (eine Abfrage, die von keiner Entität ausgeht: der Name des
Schemas).

| Wo | Wie die Dateien geschrieben werden | Grenze |
| --- | --- | --- |
| in die Downloads | die Zeilen gehen auf den privaten Speicherplatz der Seite auf der Festplatte, sobald sie kommen, und jede Datei an ihrem Ende in die Downloads | keine |
| in einem Storage des Gateways | das Gateway schreibt sie, und nichts kommt in den Browser | keine; eine Datei mit mehr als 128 MB vor der Komprimierung geht in einer weiteren weiter |
| mit Frage nach der Datei; die Desktop-IDE | die Zeilen gehen in die Datei, sobald sie kommen | keine |
| in die Downloads, in einem Browser, der keinen Speicherplatz auf der Festplatte bereitstellt (manche privaten Fenster) | jede Datei bleibt bis zu ihrem Ende im Speicher | eine Datei: 100 000 Zeilen, dort hält es an und sagt es; mehrere Dateien: keine Gesamtgrenze, höchstens 100 000 Zeilen pro Datei |

100 000 Mitarbeiter mit 4 Includes ergeben eine Datei von 146 MB (15 MB mit gzip), in etwa 5 s.

- Während des Speicherns zählt das Ergebnis die Zeilen (`speichere… 35000 Zeilen`), und **stoppen** beendet es: Die
  Dateien behalten die geschriebenen Zeilen.
- Am Ende: `100000 Zeilen gespeichert in` der Datei, oder `100000 Zeilen in 4 Dateien gespeichert in` dem Ordner.
- Eine Abfrage, die mittendrin fehlschlägt, lässt ihre Datei mit den bis dahin geschriebenen Zeilen, und das Ergebnis
  sagt, dass sie unvollständig ist (`Unvollständig: 35000 Zeilen vor dem Fehler gespeichert in` der Datei). Eine, die
  vor ihrer ersten Zeile fehlschlägt, hinterlässt keine Datei.

### In einem Storage des Gateways {#save-to-storage}

Es wird angeboten, wenn das Gateway einen Storage hat und deine Rolle die Aktion `export` (Gateway 9.48.0). Du wählst den
**Storage**, einen seiner **Pfade** und einen Ordner darin und, wenn es nicht so sein soll, wie der Storage es vorgibt, die
**Komprimierung** und ob sie **verschlüsselt** werden. Bei einem, der Verschlüsselung verlangt, lässt sie sich nicht abwählen.

Die Dateien gehen in den Ordner `exports` des Schemas an diesem Ort, und das Ergebnis nennt ihn vollständig, mit seiner
Kopier-Schaltfläche (`archive/daily/northwind/v1/exports/Orders_20261213-093005-1a2b3c4d_[1-3].jsonl.zst`). **stoppen** behält
die geschriebenen Zeilen. Die Seite muss offen bleiben, bis es fertig ist.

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
