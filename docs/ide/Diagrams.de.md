# Diagramme

Ein Diagramm der Domäne zeichnet die gewählten Entitäten als Boxen, mit ihren Eigenschaften, Typen, **PK** und **FK**
(die erforderlichen fett, eine abstrakte Entität kursiv), und ihre Beziehungen als Linien mit ihrer Kardinalität
(**1 — N**, **1 — 1**); eine Vererbung ist eine gestrichelte Linie mit einem hohlen Dreieck. Nutze eines, um einen Teil
der Domäne zu erklären, um zu sehen, was eine Entität erreicht, bevor du eine Abfrage schreibst, oder um es für ein
Dokument zu exportieren. Diagramme werden wie die Abfragen in der [Workbench](Projects.md) gespeichert.

![Ein Diagramm](images/ide-diagram.png)

## Ein neues Diagramm {#a-new-diagram}

1. Das **+** eines Ordners (oder von **workbench**) → **Neues Diagramm**.
2. Ein **Name**, eine **Beschreibung** und sein **Ordner**.
3. **Die Entitäten**: gesucht, einzeln angehakt oder mit **Nachbarn hinzufügen** ergänzt (die Entitäten, die mit den
   angehakten verwandt sind); **Leeren** hakt sie alle ab.
4. **Erstellen** speichert es und öffnet es.

![Neues Diagramm](images/ide-new-diagram.png)

## In einem Diagramm {#in-a-diagram}

| Um | Tu |
| --- | --- |
| es anzuordnen | es wird beim Öffnen angeordnet ([ELK](https://eclipse.dev/elk/)); **Anordnen** ordnet es auf eine von sechs Arten neu an: **Ebenen, von links nach rechts**, **Ebenen, von oben nach unten**, **Kräfte**, **Verteilt**, **Baum** oder **Raster** (dieselbe noch einmal ordnet es neu an; die verwendete ist abgehakt) |
| eine Box oder eine Linie zu verschieben | ziehe sie, überallhin (auch links von der Zeichnung oder darüber); eine Linie hält ihre Enden an den Zeilen der Felder, die sie verbindet; ein Doppelklick auf eine Linie setzt sie zurück |
| mehrere auszuwählen | Umschalt oder Strg und Klick, oder Umschalt und den Hintergrund ziehen (mit dem Werkzeug **auswählen** wählt das Ziehen des Hintergrunds aus); Strg+A alle, Esc keine; eine zu ziehen verschiebt sie alle |
| Entitäten hinzuzufügen | das **+** einer Box: ihre verwandten Tabellen, die nicht im Diagramm sind, zum Anhaken, dann **hinzufügen**; oder **Entitäten…** |
| eine Entität zu entfernen | ihr **×**, oder sie auswählen und Entf; **ausgewählte entfernen (n)** |
| zu zoomen und zu verschieben | das Mausrad; den Hintergrund ziehen (das Werkzeug **verschieben**); **verkleinern** und **vergrößern**, mit dem Zoom dazwischen (5 % bis 300 %); **einpassen** zeigt es ganz. Eine Box oder ein Feld zu wählen behält den Zoom: Das Diagramm wird nur neu eingepasst, wenn sich die gezeichneten Boxen ändern |
| eine Entität zu finden | **Entität suchen**: Tippen listet die Namen, die damit beginnen, dann die, die es enthalten; ↑ ↓ und Enter, oder ein Klick, wählen eine, und die Ansicht geht zu ihrer Box |
| die Entitäten zu filtern | dasselbe Feld mit `*`: `case*` zeichnet nur die Entitäten, die mit case beginnen, `*case*` die, die es enthalten; `+` fügt Fälle hinzu (`case*+order*`). Enter behält es als Filter, Esc löscht es |
| die Eigenschaften zu filtern | **Eigenschaften filtern** (auch mit `*` und `+`) lässt in jeder Box nur die Eigenschaften, deren Namen es findet |
| zu sehen, wo du bist | **Übersicht**: die ganze Zeichnung klein auf der rechten Seite, mit einem Rahmen um das, was die Ansicht zeigt; ein Klick oder Ziehen darauf verschiebt die Ansicht dorthin |
| eine Entität zu öffnen | Doppelklick auf ihre Box: ihre [Ansicht](Entities.md) |
| seine Daten abzufragen | **Abfrage des Diagramms**: ein Abfrage-Tab, der liest, was es zeigt, ausgehend von der ausgewählten Box oder der mit den meisten Beziehungen |
| weniger zu sehen | **anzeigen**: alle Eigenschaften, Schlüssel (PK und FK), Primärschlüssel oder nur der Tabellenname; **Beziehungsnamen** auf den Linien |
| es zu exportieren | **exportieren**: **PDF**, **PNG** oder **SVG**, das ganze Diagramm, mit den Farben des Designs |

Die Leiste endet damit, wie viele Entitäten und Beziehungen es zeigt (`Entitäten: 6 · Beziehungen: 5`).

**Speichern** (Strg+S) bewahrt die Entitäten auf, den Platz jeder Box und Linie, was es zeigt und die Namen der
Beziehungen (nach **Anordnen** die Plätze, die es hinterließ); **gespeichert** sagt, dass es keine Änderungen hat. Ein noch nicht gespeichertes Diagramm bleibt nach einem
Neuladen in seinem Tab.

## Das Diagramm einer Entität {#the-diagram-of-an-entity}

Der Tab **Diagramm** einer [Entität](Entities.md#diagram) zeichnet sie mit ihren Nachbarn, nur lesen: **Entität**
zentriert es auf eine andere, und die Tiefe geht zu **2 Ebenen** oder **ganzes Modell**.

Ihre **Optionen** (IDE 1.5.0) wählen, was gezeichnet wird: die Namen der Beziehungen, ihre verbundenen Entitäten und
die Entitäten, die sie erweitert (anfangs angekreuzt).

**Eine abstrakte Entität** (IDE 1.5.0) wird in jedem Diagramm abgesetzt gezeichnet: ein gestrichelter Rand, eine
Kopfzeile in eigener Farbe, ihr Name kursiv mit «abstract»; die Entitäten, die sie erweitern, erreichen sie mit einer
gestrichelten Linie. So auch im exportierten SVG und PNG, im hellen und im dunklen Design.

## Das Diagramm der Domäne {#the-diagram-of-the-domain}

Seit IDE 1.9.0 öffnet sich **domain** in zwei Tabs: **Config** (ihr YAML, schreibgeschützt) und **Diagramm**, alle
Entitäten der Domäne, auf dem ganzen Platz des Tabs gezeichnet und daran angepasst (erneut, wenn sich der Platz ändert,
solange weder gezoomt noch verschoben wurde). Ihre Boxen lassen sich verschieben, werden aber nicht gespeichert: Ein
[gespeichertes Diagramm](#a-new-diagram) behält sie. Ein Doppelklick auf eine Box öffnet ihre Entität. Der Rest
(suchen, Zoom, anzeigen, Übersicht, exportieren) ist wie in [einem Diagramm](#in-a-diagram).

## Das Diagramm einer View oder einer Rolle {#the-diagram-of-a-view-or-of-a-role}

**Diagramm** ist ein Tab des Formulars einer [View oder einer Rolle](Administration.md#views-and-roles) (seit IDE 1.9.0
der dritte, nach **Config** und **Liste**; ab IDE 1.6.0 war es der erste), so breit wie ihr Formular und bis zum
unteren Rand des Fensters. Es zeichnet die Entitäten der View oder der
Rolle, mit einem Haken an jeder Eigenschaft, und auch die, die ein Muster (`Case*`) oder die `childs` einer anderen
Entität mitbringen: ein gestrichelter Rand und in ihrem Kopf, was sie mitbringt. Ihre Zeilen zeigen keine Typen: nur
`readExp` an einer Eigenschaft, die eines hat; der Kopf jeder Entität sagt, was die View oder die Rolle über sie sagt
(eine Rolle: `write`, `readExp`, `writeExp`; eine View: `filter`). **Entität suchen** geht zu ihrer Box, mit
behaltenem Zoom, und zeigt sie im Eigenschaftsraster des Formulars.

## Das Diagramm eines Stage {#the-diagram-of-a-stage}

Jeder Stage eines Schemas hat ein Diagramm davon, wohin seine Sources jede Entität bringen: das Gateway, seine Sources
der Reihe nach und die Tabellen jeder einzelnen ([Verwaltung](Administration.md#the-diagram-of-a-stage)). Seine
Entitäten werden mit **Entität suchen** gefunden, auch mit `*` und `+`. Es wird wie die anderen in der Workbench
gespeichert.

## Das Diagramm des Assistenten {#the-diagram-of-the-wizard}

Der [Abfrage-Assistent](QueryWizard.md) verwendet dasselbe Diagramm, mit einem Häkchen an jedem Feld seiner Tabellen.
