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
| **Schema** | das Schema, auf dem die Abfrage läuft (nur die bereiten; `/` ist das an der Wurzel) |
| **Abfrage** / **Skript** | der Modus: eine Abfrage oder ein [Skript](../data-gateway/Rest.md#script), mehrere Abfragen in einer Transaktion (sie läuft dort, wo das Schema Skripte aktiviert hat). Jeder Modus behält seinen eigenen Text |
| kopieren | kopiert die Abfrage (oder das Skript) |
| formatieren | setzt jede Klausel der Abfrage in eine eigene Zeile ([unten](#format)) |
| **Assistent** | öffnet den [Abfrage-Assistenten](QueryWizard.md) auf dieser Abfrage |
| **Speichern** (Strg+S) / **Speichern unter…** | bewahrt die Abfrage in der [Workbench](Projects.md) auf; **gespeichert** sagt, dass sie keine Änderungen hat |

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

## Daten, Optionen und ausführen {#the-tabs}

Unter der Abfrage vier Tabs in einem Panel: **Daten**, **Optionen**, **ausführen** (der, mit dem es sich öffnet) und,
seit der IDE 1.12.0, **Verlauf** ([unten](#history)). Das Panel lässt sich auf seine Tabs einklappen (▾), und seine
Höhe wird gezogen (oder mit den Pfeiltasten eingestellt); der Browser merkt sich beides. Ein • auf Daten oder Optionen zeigt, dass dort etwas steht.

## Daten {#data}

Die Werte der Parameter der Abfrage, als JSON-Objekt: in `Orders.filter(p => p.customerId == customer)` ist `customer`
ein Parameter, und **Daten** gibt ihn an, `{ "customer": "ALFKI" }`. Solange es leer ist, ist es zugeklappt, mit seinem
Text in einer Zeile; es öffnet sich, wenn etwas es füllt. Die Aktion **parameters** füllt es mit den Parametern der
Abfrage, jeder mit einem Wert seines Typs (`0`, `""`, heute…), und behält die schon vorhandenen.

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

Seit der IDE 1.10.0 hat der Tab **ausführen** (er war **Ergebnis**) die Aktionen der Abfrage in einer Leiste:
**run** | **result** **plan** **metadata** **model** **parameters** **constraints**. Links vom Strich, was die Abfrage
ausführt; rechts davon die Ansichten des Tabs, jede das, was λORM über die Abfrage sagt, wenn sie gewählt wird.

![Der Tab Ausführen](images/ide-query-execute.png)

| Schaltfläche | Was sie tut | Braucht |
| --- | --- | --- |
| **run** (Strg+Enter) | führt die Abfrage aus und zeigt ihre Zeilen in **result** (sie war **execute**) | `read`, oder `write` für eine Abfrage, die schreibt |
| **in Datei speichern…** (**gzip**) | führt die Abfrage in eine JSON-Lines-Datei aus ([unten](#save-to-file)); eine Abfrage, kein Skript | wie **run** |
| **execute queued** | stellt sie in die Warteschlange von **Topic**, um sie später auszuführen | `queue` |
| **execute script** | führt das Skript aus (Skriptmodus; dort die einzige) | `script`, und Skripte im Schema aktiviert |
| **result** | die Zeilen der letzten Ausführung erneut, ohne sie auszuführen | |
| **plan** | die Anweisungen, die sie auf jeder Quelle ausführen würde, ohne sie auszuführen | `read` |
| **metadata** | was die Abfrage liest und liefert: ihre Felder, Typen und Parameter | `read` |
| **model** | die Form ihres Ergebnisses | `read` |
| **parameters** | die Parameter, nach denen sie laut λORM fragt; ergänzt damit auch **Daten** (ohne diesen Tab zu verlassen) | `read` |
| **constraints** | die Einschränkungen, die sie prüft | `read` |

Eine Schaltfläche, die die Zugangsdaten nicht nutzen können, ist deaktiviert, und ihr Tooltip sagt warum
(`„reader“ hat die Berechtigung queue nicht`). **plan**, **metadata**, **model**, **parameters** und **constraints**
lesen nur den Text der Abfrage: Sie senden keine Daten und keine Optionen. Eine davon zu wählen verliert die Zeilen der
Ausführung nicht: **result** zeigt sie wieder.

## Das Ergebnis {#the-result}

Was **result** (oder eine Ansicht) zeigt: der Status, die Operation, ihre Zeit (in ms, s oder min; bei einem Lesen im
Streaming auch die Zeit bis zu den ersten Zeilen, `erste Zeilen 120 ms`), die Zeilen und die Größe; dann vier Ansichten:

| Ansicht | Zeigt |
| --- | --- |
| **Baum** | das Ergebnis, zwei Ebenen aufgeklappt, jede Liste und jedes Objekt mit seiner Größe |
| **Tabelle** | die Zeilen als Tabelle, wenn das Ergebnis eine Liste von Zeilen ist; ein Objekt in einer Zelle als JSON |
| **json** / **yaml** | der Text, schreibgeschützt, mit Farben, Einklappen und Suche |

- Der Baum zeigt bis zu 200 Zeilen (`200 von N Zeilen angezeigt: die Downloads enthalten alle.`). Seit der IDE 1.11.0
  hat die Tabelle alle und zeichnet nur die sichtbaren Zeilen, sodass sie durch 100 000 Zeilen scrollt wie durch 50.
  Zahlen und Daten folgen dem regionalen Format der [Einstellungen](index.md#the-window) (der Wert, wie er kam, in
  seinem Tooltip).
- **json** und **yaml** werden erst gebaut, wenn sie gewählt werden. Ein Ergebnis über 10 MB wird nicht als Text
  gezeigt (`Das Ergebnis hat 24.3 MB: zu groß, um es hier als Text anzuzeigen. Baum oder Tabelle verwenden oder
  exportieren.`): es wird exportiert.
- Seit der nächsten Version der IDE (`@lambdaorm/ui` nach 0.10.0) zeichnet der Baum die Kinder eines Knotens nur, solange er offen ist, jeweils 100 (**N weitere anzeigen**): ein Ergebnis verschachtelter Includes legt nicht mehr Hunderttausende Elemente in die Seite.
- **freigeben**, neben der Größe (nicht während des Lesens), gibt die im Browser gehaltenen Ergebnisse des Tabs frei: ein großer Abruf belegt Hunderte MB, bis ein anderer ihn ersetzt. Eine neue Ausführung gibt beim Start das vorige Ergebnis frei.
- **kopieren** kopiert, was angezeigt wird; die Tabelle als tabulatorgetrennter Text, bereit zum Einfügen in eine
  Tabellenkalkulation.
- **exportieren** lädt das ganze Ergebnis als **JSON**, **YAML** oder **TXT (tabulatorgetrennt)** herunter.
- **Ein Fehler** zeigt seinen Namen, Code und seine Meldung. Wenn das Gateway einen Namen vorschlägt (`entity Area not
  found; did you mean Areas?`), ersetzt **Areas verwenden** ihn in der Abfrage.

## Große Ergebnisse {#large-results}

Seit der IDE 1.11.0 liest **run** mit einem data-gateway ≥ 8.2 eine Abfrage im Streaming
([NDJSON](../data-gateway/Rest.md#streaming)): Die Zeilen erscheinen, sobald sie kommen (`lese… 35000 Zeilen`), und das Ergebnis
wartet nicht auf die letzte.

- **stoppen**, neben der Anzahl, beendet das Lesen: Die bis dahin gelesenen Zeilen bleiben (`Gestoppt: die 35000 bis
  dahin gelesenen Zeilen.`).
- Der Arbeitsbereich behält höchstens **100 000 Zeilen**. Dort hält er an und sagt es (`Bei 100000 Zeilen gestoppt,
  dem Maximum des Arbeitsbereichs: die Abfrage seitenweise lesen (.page(1, n)) oder stärker filtern.`). Für mehr Zeilen
  [in eine Datei speichern](#save-to-file).
- Mit einem älteren Gateway, einer Abfrage, die schreibt, oder einer, die nicht im Streaming gelesen werden kann, läuft
  **run** wie bisher: Das Ergebnis kommt ganz, am Ende.

## In Datei speichern {#save-to-file}

Seit der IDE 1.12.0 führt **in Datei speichern…**, neben **run**, die Abfrage im Streaming in eine
[JSON-Lines](https://jsonlines.org/)-Datei aus: eine Zeile pro Datensatz, so wie das Gateway sie sendet, ohne sie in
der IDE zu behalten. Mit **gzip** angehakt wird sie beim Schreiben komprimiert (`.jsonl.gz`). Der vorgeschlagene Name
ist das Schema und die Uhrzeit (`northwind-20261207-003801.jsonl`).

| Wo | Wie die Datei geschrieben wird | Grenze |
| --- | --- | --- |
| Chrome, Edge, die Desktop-IDE | ein Dialog fragt wohin, und die Zeilen gehen auf die Festplatte, sobald sie kommen | keine |
| Firefox, Safari | bis zum Ende im Speicher, dann heruntergeladen | 100 000 Zeilen: dort hält es an und sagt es |

100 000 Mitarbeiter mit 4 Includes ergeben eine Datei von 146 MB (15 MB mit gzip), in etwa 5 s.

- Während des Speicherns zählt das Ergebnis die Zeilen (`speichere… 35000 Zeilen`), und **stoppen** beendet es: Die
  Datei behält die geschriebenen Zeilen.
- Am Ende: `100000 Zeilen gespeichert in` der Datei.
- Eine Abfrage, die mittendrin fehlschlägt, lässt ihre Datei mit den bis dahin geschriebenen Zeilen, und das Ergebnis
  sagt, dass sie unvollständig ist (`Unvollständig: 35000 Zeilen vor dem Fehler gespeichert in` der Datei). Eine, die
  vor ihrer ersten Zeile fehlschlägt, hinterlässt keine Datei.
- Mit einem Gateway vor 8.2 wird die Datei geschrieben, wenn die ganze Antwort kommt.

### Der Pfad der Datei {#the-path-of-the-file}

Seit der IDE 1.13.0 zeigen das Ergebnis und der [Verlauf](#history) die Datei mit einer Schaltfläche, die sie kopiert:

- **Die Desktop-IDE** speichert mit dem nativen Dialog und schreibt die Datei selbst: Sie zeigt den ganzen Pfad
  (`/data/exports/northwind-20261207-003801.jsonl`) und **Pfad kopieren**.
- **Ein Browser** gibt der Seite nur den Namen der Datei, nicht ihren Ordner: Die IDE zeigt den Namen, **Namen
  kopieren**, und ihr Tooltip sagt, dass die Datei dort liegt, wo Sie sie gespeichert haben.

## Verlauf {#history}

Seit der IDE 1.12.0 ist **Verlauf (N)** ein Tab neben **ausführen** (er war eine Liste unter dem Ergebnis). Er hat jede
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
