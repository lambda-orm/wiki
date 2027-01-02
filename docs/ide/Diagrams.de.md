# Diagramme

Ein Diagramm der Domäne zeichnet die gewählten Entitäten als Boxen, mit ihren Eigenschaften
(die erforderlichen fett, eine abstrakte Entität kursiv), und ihre Beziehungen als Linien mit ihrer Kardinalität
(**1 — N**, **1 — 1**); eine Vererbung ist eine gestrichelte Linie mit einem hohlen Dreieck. Nutze eines, um einen Teil
der Domäne zu erklären, um zu sehen, was eine Entität erreicht, bevor du eine Abfrage schreibst, oder um es für ein
Dokument zu exportieren. Diagramme werden wie die Abfragen in der [Workbench](Projects.md) gespeichert.

![Ein Diagramm](images/ide-diagram.png)

Jede Eigenschaft einer Box zeigt in dieser Reihenfolge **PK** oder **FK**, wenn sie ein Schlüssel
ist, das Symbol ihres Typs und ihren Namen. Das Symbol nennt die Art des Typs (Text, Zahl, Boolean, Datum, JSON, Enum,
Schlüssel); der ganze Typ (`string(80)`, `decimal`) ist sein Tooltip. Der [Explorer](Explorer.md) zeigt die
Eigenschaften einer Entität ebenso.

## Ein neues Diagramm {#a-new-diagram}

1. Das **+** der [Leiste](index.md#the-bar) → **Neues Diagramm**, oder das **+** eines Ordners von **workbench**.
2. Ein **Name**, eine **Beschreibung** und sein **Ordner**.
3. **Die Entitäten**: gesucht, einzeln angehakt oder mit **Nachbarn hinzufügen** ergänzt (die Entitäten, die mit den
   angehakten verwandt sind); **Leeren** hakt sie alle ab.
4. **Erstellen** speichert es und öffnet es.

![Neues Diagramm](images/ide-new-diagram.png)

## In einem Diagramm {#in-a-diagram}

Ein gespeichertes Diagramm hat zwei Tabs: **Informationen** (sein Name, seine Beschreibung, Art, Schema, Entitäten
und Datumsangaben) und **Diagramm**. Seine Werkzeuge sind Symbole in der [Leiste](index.md#the-bar) des Fensters,
jedes mit seinem Tooltip:

| Symbol | Was es tut |
| --- | --- |
| **speichern** (Strg+S), **speichern unter…**, **rückgängig** (Strg+Z), **wiederholen** (Strg+Y) | bewahren das Diagramm, oder eine Kopie als anderes Diagramm (sein Name und Ordner); machen seine Änderungen rückgängig und wiederholen sie: verschobene, hinzugefügte oder entfernte Boxen, seine Optionen |
| **auswählen** / **verschieben** | was das Ziehen des Hintergrunds tut |
| **verkleinern** / **vergrößern** | der Zoom, mit dem Zoomwert dazwischen (5 % bis 300 %); **einpassen** zeigt es ganz |
| **Übersicht** | die ganze Zeichnung klein rechts |
| **Filtern** | ein Formular mit **Entitäten filtern** und **Eigenschaften filtern**, angewendet mit seinem **Anwenden**; das Symbol ist markiert, solange ein Filter angewendet ist |
| **Entitäten…** | die Entitäten des Diagramms, zum An- oder Abhaken, wie beim Erstellen |
| **ausgewählte entfernen** | nimmt die ausgewählten Boxen heraus |
| **Abfrage des Diagramms** | ein Abfrage-Tab, der liest, was es zeigt |
| **Ansicht** | **anzeigen** (alle Eigenschaften, Schlüssel, Primärschlüssel oder nur der Tabellenname), die **Reihenfolge der Felder** (alphabetisch, oder wie in der Entität), die Optionen **Beziehungsnamen** und **Beschreibungen anzeigen**, und **Anordnen** |
| **Exportieren** | es als PDF, PNG oder SVG speichern |
| **Entität suchen** | das Suchfeld: geht zu einer Entität |

![Der Filter eines Diagramms](images/ide-diagram-filter.png)

![Die Optionen eines Diagramms](images/ide-diagram-options.png)

| Um | Tu |
| --- | --- |
| es anzuordnen | es wird beim Öffnen angeordnet ([ELK](https://eclipse.dev/elk/)); **Ansicht** → **Anordnen** ordnet es auf eine von sechs Arten neu an: **Ebenen, von links nach rechts**, **Ebenen, von oben nach unten**, **Kräfte**, **Verteilt**, **Baum** oder **Raster** (dieselbe noch einmal ordnet es neu an; die verwendete ist abgehakt). Ein Modell mit Hunderten Entitäten, das in Ebenen eine sehr hohe Spalte wäre, öffnet sich als **Raster**, lesbar, auf der Entität mit den meisten Beziehungen; die Schaltfläche, die es an das Fenster anpasst, zeigt es ganz |
| eine Box oder eine Linie zu verschieben | ziehe sie, überallhin (auch links von der Zeichnung oder darüber); eine Linie hält ihre Enden an den Zeilen der Felder, die sie verbindet; ein Doppelklick auf eine Linie setzt sie zurück |
| mehrere auszuwählen | Umschalt oder Strg und Klick, oder Umschalt und den Hintergrund ziehen (mit dem Werkzeug **auswählen** wählt das Ziehen des Hintergrunds aus); Strg+A alle, Esc keine; eine zu ziehen verschiebt sie alle |
| Entitäten hinzuzufügen | das **+** einer Box: ihre verwandten Tabellen, die nicht im Diagramm sind, zum Anhaken, dann **hinzufügen**; oder **Entitäten…** |
| eine Entität zu entfernen | ihr **×**, oder sie auswählen und Entf (oder **ausgewählte entfernen** in der Leiste) |
| zu zoomen und zu verschieben | das Mausrad; den Hintergrund ziehen (das Werkzeug **verschieben**); **verkleinern** und **vergrößern**; **einpassen** zeigt es ganz. Eine Box oder ein Feld zu wählen behält den Zoom: Das Diagramm wird nur neu eingepasst, wenn sich die gezeichneten Boxen ändern |
| eine Entität zu finden | **Entität suchen**: Tippen listet die Namen, die damit beginnen, dann die, die es enthalten; ↑ ↓ und Enter, oder ein Klick, wählen eine, und die Ansicht geht zu ihrer Box |
| die Entitäten zu filtern | **Filtern** → **Entitäten filtern**, mit `*`: `case*` zeichnet nur die Entitäten, die mit case beginnen, `*case*` die, die es enthalten; `+` fügt Fälle hinzu (`case*+order*`); **Anwenden** wendet es an, leer löscht es |
| die Eigenschaften zu filtern | **Filtern** → **Eigenschaften filtern** (auch mit `*` und `+`, `*key+name`) lässt in jeder Box nur die Eigenschaften, deren Namen es findet |
| die Felder einer Box zu wählen | die Box auswählen (eine): ein Panel rechts davon, **Felder von Orders**, hakt die Felder an, die die Box zeigt ([unten](#the-fields-of-a-box)) |
| zu sehen, wo du bist | **Übersicht**: die ganze Zeichnung klein auf der rechten Seite, mit einem Rahmen um das, was die Ansicht zeigt; ein Klick oder Ziehen darauf verschiebt die Ansicht dorthin |
| eine Entität zu öffnen | Doppelklick auf ihre Box: ihre [Ansicht](Entities.md) |
| seine Daten abzufragen | **Abfrage des Diagramms**: ein Abfrage-Tab, der liest, was es zeigt, ausgehend von der ausgewählten Box oder der mit den meisten Beziehungen |
| weniger zu sehen | **Ansicht** → **anzeigen**: alle Eigenschaften, Schlüssel (PK und FK), Primärschlüssel oder nur der Tabellenname; **Beziehungsnamen** auf den Linien |
| es zu exportieren | **Exportieren**: **PDF**, **PNG** oder **SVG**, das ganze Diagramm, mit den Farben des Designs |

Wie viele Entitäten und Beziehungen es zeigt, steht unten in der Zeichnung (`Entitäten: 6 · Beziehungen: 5`).

Ein Filter, den keine Entität erfüllt, sagt es (`keine Entität mit diesem Namen`), mit `Entitäten: 0`: Ändere den
Filter oder leere ihn.

**speichern** (Strg+S) bewahrt die Entitäten auf, den Platz jeder Box und Linie, was es zeigt, die Reihenfolge der
Felder, die Namen der Beziehungen, die gewählten Felder jeder Box und **Beschreibungen anzeigen** (nach
**Anordnen** die Plätze, die es hinterließ); ein **•** in seinem Tab sagt, dass es Änderungen hat. **Speichern
unter…** bewahrt es als anderes Diagramm auf, mit seinem Namen und Ordner. Ein noch nicht gespeichertes Diagramm
bleibt nach einem Neuladen in seinem Tab.

### Die Felder einer Box {#the-fields-of-a-box}

Eine ausgewählte Box (eine) in einem gespeicherten Diagramm öffnet rechts ein Panel, **Felder von
Orders** (die, die sein Kasten zeigt): ein Häkchen pro Feld, mit dem Symbol seines Typs, und **alle / keine**. Ein
abgehaktes Feld verlässt die Box; **Speichern** bewahrt diese Wahl mit dem Diagramm, pro Entität. Ein vorher
gespeichertes Diagramm zeigt alle Felder. × schließt das Panel (wie nichts auszuwählen).

Unter seinen Feldern listet **Beziehungen** die Beziehungen der Entität auf (`customer → Customers`, `details →
OrderDetails[]`), jede abgehakt, wenn die Entität, zu der sie geht, im Diagramm ist: Abhaken fügt diese Entität hinzu,
das Häkchen zu entfernen nimmt sie heraus.

**Beschreibungen anzeigen** (in **Ansicht**, anfangs aus, mit dem Diagramm gespeichert) zeigt die Beschreibungen der
Domäne: der Entität, ihrer Eigenschaften und ihrer Beziehungen in diesem Panel, und beim Überfahren der Boxen, ihrer
Zeilen und der Linien.

![Die Felder einer Box](images/ide-diagram-fields.png)

## Das Diagramm einer Entität {#the-diagram-of-an-entity}

Der Tab **Diagramm** einer [Entität](Entities.md#diagram) zeichnet sie in der Mitte, mit jeder Entität, mit der sie
verbunden ist, und den Namen der Beziehungen, schreibgeschützt. **Ansicht** geht zu **2 Ebenen** oder **ganzes
Modell** und wählt, was gezeichnet wird: die Namen der Beziehungen, ihre verbundenen Entitäten und die Entitäten,
die sie erweitert.

**Eine abstrakte Entität** wird in jedem Diagramm abgesetzt gezeichnet: ein gestrichelter Rand, eine
Kopfzeile in eigener Farbe, ihr Name kursiv mit «abstract»; die Entitäten, die sie erweitern, erreichen sie mit einer
gestrichelten Linie. So auch im exportierten SVG und PNG, im hellen und im dunklen Design.

## Das Diagramm der Domäne {#the-diagram-of-the-domain}

**domain** öffnet sich in drei Tabs: **Informationen**, **Config** (ihr YAML, schreibgeschützt) und **Diagramm**, alle
Entitäten der Domäne, auf dem ganzen Platz des Tabs gezeichnet und daran angepasst (erneut, wenn sich der Platz ändert,
solange weder gezoomt noch verschoben wurde). Ihre Boxen lassen sich verschieben, werden aber nicht gespeichert: Ein
[gespeichertes Diagramm](#a-new-diagram) behält sie. Ein Doppelklick auf eine Box öffnet ihre Entität. Der Rest
(suchen, Zoom, anzeigen, Übersicht, exportieren) ist wie in [einem Diagramm](#in-a-diagram).

## Das Diagramm einer View oder einer Rolle {#the-diagram-of-a-view-or-of-a-role}

**Diagramm** ist ein Tab des Formulars einer [View oder einer Rolle](Administration.md#views-and-roles) (der
letzte, nach **Informationen**, **Config** und **Liste**), so breit wie ihr Formular und bis zum unteren Rand des
Fensters. Es zeichnet die Entitäten der View oder der Rolle, mit einem Haken an jeder Eigenschaft, und auch die,
die ein Muster (`Case*`) oder die `childs` einer anderen Entität mitbringen: ein gestrichelter Rand und in ihrem
Kopf, was sie mitbringt. Ihre Zeilen zeigen keine Typen: nur `readExp` an einer Eigenschaft, die eines hat; der
Kopf jeder Entität sagt, was die View oder die Rolle über sie sagt (eine Rolle: `write`, `readExp`, `writeExp`;
eine View: `filter`). **Entität suchen** geht zu ihrer Box, mit behaltenem Zoom, und zeigt, was die
View oder die Rolle von ihr hat.

Das Diagramm hat den ganzen Tab. Ein Klick auf eine Entität oder auf eine Eigenschaft öffnet über seiner rechten Seite
das Eigenschaftsraster der Auswahl; sein × schließt es, und sein Rand wird gezogen, um die Breite zu ändern.
**Abfrage des Diagramms**, in der Leiste über den Tabs, öffnet eine neue Abfrage mit den Entitäten, die es zeigt.

## Das Diagramm eines Stage {#the-diagram-of-a-stage}

Jeder Stage eines Schemas hat ein Diagramm davon, wohin seine Sources jede Entität bringen: das Gateway, seine Sources
der Reihe nach und die Tabellen jeder einzelnen ([Verwaltung](Administration.md#the-diagram-of-a-stage)). Seine
Entitäten werden mit **Entität suchen** gefunden, auch mit `*` und `+`. Es wird wie die anderen in der Workbench
gespeichert und als Bild exportiert.

## Das Diagramm des Assistenten {#the-diagram-of-the-wizard}

Der [Abfrage-Assistent](QueryWizard.md) verwendet dasselbe Diagramm: Jede Box zeigt, was ihre Tabelle liest, ihren
Filter und ihre Reihenfolge; ein Klick auf eine Box öffnet das Formular dieser Tabelle.
