# Workbench

Was du von einem Schema aufbewahrst, unter **workbench** im [Explorer](Explorer.md): Projekte, Ordner, Abfragen,
Skripte, Diagramme, Panels und [Leistungstests](PerformanceTests.md). Ein Projekt ist ein Ordner auf oberster Ebene, in einer eigenen Datei
aufbewahrt; Ordner lassen sich verschachteln, um das Gespeicherte zu ordnen. Bewahre dort die Abfragen auf, die du wieder ausführst, die Diagramme, die die Domäne
erklären, und die [Diagramme der Stages](Administration.md#the-diagram-of-a-stage), jedes mit einem Namen und einer
Beschreibung.

## Hinzufügen {#adding}

Das **+** der [Leiste](index.md#the-bar), unter **workbench**, oder das **+** von **workbench** oder eines Ordners im
Explorer:

| Element | Was es abfragt |
| --- | --- |
| **Neues Projekt** (in **workbench**) / **Neuer Ordner** (in einem Ordner): beide öffnen den Dialog **Neuer Ordner** | einen Namen, eine Beschreibung und den Ordner, in den es kommt |
| **Neue Abfrage**, **Neues Skript** | einen Namen, eine Beschreibung und den Ordner; **Erstellen** öffnet es ([Abfragen](Queries.md#new)) |
| **Neues Diagramm** | einen Namen, eine Beschreibung, den Ordner und die Entitäten ([Diagramme](Diagrams.md#a-new-diagram)) |
| **Neues Panel** | nichts: ein Panel namens **Neues Panel** öffnet sich sofort, um es umzubenennen |

Alles Gespeicherte hat **Informationen** als ersten Tab: seinen Namen, seine Beschreibung, sein Schema und seine
Datumsangaben.

## Panels {#panels}

Ein **Panel** ist ein Raster von Karten, jede eine Abfrage und wie ihr Ergebnis gezeigt wird: eine
**Zahl** (ihr erster Wert), eine **Tabelle**, **Balken** oder **Linien** (eine Spalte mit Beschriftungen und die der
Werte: keine, alle numerischen) oder ein **Kreis**. **+ Karte** fügt eine hinzu und öffnet ihr Formular (**Titel**,
**Abfrage**, **Daten**, **Angezeigt als**, ihre Spalten und **Breit**, zwei Spalten des Rasters); **✎** öffnet sie
wieder. **Aktualisieren** führt alle aus, **Automatisch aktualisieren** alle 30 s bis 15 min; **Speichern** legt das
Panel im Workbench ab. Die Karten laufen mit den Anmeldedaten der Connection: ihre View und ihre
Berechtigungen.

![Ein Panel](images/ide-panel.png)

## Eine Abfrage speichern {#saving-a-query}

**speichern** (Strg+S) speichert sie an Ort und Stelle; eine, die noch keinen Namen hat (aus einer Entität oder vom
Assistenten geöffnet), wird nach einem **Namen**, einer **Beschreibung** und einem **Ordner** gefragt. **speichern
unter…** speichert eine Kopie mit einem anderen Namen, und **alles speichern** jeden Tab mit Änderungen. Was
gespeichert wird: die Abfrage oder das Skript, die Daten, die Optionen und, wenn der [Assistent](QueryWizard.md)
sie geschrieben hat, der Assistent.

![Die Abfrage speichern](images/ide-save-query.png)

- Ein **•** im Tab markiert ungespeicherte Änderungen.
- Eine gespeicherte Abfrage zu öffnen, die schon offen ist, wechselt zu ihrem Tab.

Ein Diagramm wird genauso gespeichert, und **speichern unter…** bewahrt eine Kopie als anderes Diagramm auf
([Diagramme](Diagrams.md#in-a-diagram)); ein Diagramm eines Stage fragt beim ersten Mal nach seinem Namen, seiner
Beschreibung und seinem Ordner und hat auch **Speichern unter…**.

## Bearbeiten, verschieben, löschen {#editing-moving-deleting}

Jede Zeile hat ✎ **Bearbeiten** (ihr Name, ihre Beschreibung und ihr Ordner) und 🗑 **Löschen** (vorher gefragt; ein
Ordner nimmt mit, was er enthält). Elemente werden **durch Ziehen verschoben**, auf einen Ordner oder ein Projekt
desselben Schemas: Abfragen, Diagramme, Panels und Ordner. Ein Projekt wird nicht gezogen, und nichts verlässt die
Projekte. Zwei Elemente derselben Art können in einem Ordner nicht denselben Namen haben (`Hier gibt es schon eines
mit diesem Namen.`). Die Beschreibung erscheint, wenn der Mauszeiger über dem Element ist.

## Wo es gespeichert wird {#where-it-is-saved}

| Die Zugangsdaten haben | Das Gespeicherte geht in | Gesehen von |
| --- | --- | --- |
| `workbench.write` | den Ordner `workbench/` des Workspace des Schemas, im Gateway: `workbench.yaml`, mit dem, was außerhalb jedes Projekts liegt, und den Namen der Projekte, und eine Datei für jedes (`projects/Sales.yaml`) | allen, die dieses Schema nutzen, aus jedem Browser oder der Desktop-App |
| kein `workbench.write` | **diesen Browser**, in seinen Speicher, getrennt nach Gateway und Zugangsdaten | nur diesem Browser auf diesem Gerät, mit diesen Zugangsdaten |

**Die Leistungstests und ihre Berichte** (die letzten 50 von jedem) gehen auch dorthin, mit dem Gateway 9.41.0 oder
neuer; die, die du in diesem Browser hattest, werden beim ersten Mal von selbst hochgeladen. Mit einem älteren bleiben
sie im Browser.

Zwei Personen können gleichzeitig im selben Projekt arbeiten. Speichern beide dasselbe Element, wird der zweiten gesagt, dass
jemand anderes es inzwischen geändert hat, und das Element wird neu gelesen. Was jemand anderes speichert, erscheint
sofort. Dateien von `workbench/`, die nicht gelesen werden können, werden unter der Verbindung aufgelistet, um sie von
Hand zu korrigieren.

Im Browser:

- was die einen Zugangsdaten speichern, ist mit anderen nicht zu sehen (dafür wird nur der Name der Zugangsdaten
  verwendet, nie ihr Geheimnis);
- es verschwindet, wenn die Daten der Website gelöscht werden; in einem Browser, der kein Speichern erlaubt (manche
  privaten Fenster), sagt der Explorer es, und es bleibt, bis die Seite geschlossen wird;
- wird `workbench.write` später erteilt, bietet der Explorer einmal an: **In den Workspace kopieren**.

## Export und Import {#export-and-import}

**Exportieren**, im Tab **Aktionen** von [**Schemas**](Administration.md#the-schemas) oder in seiner Leiste, lädt
alles, was in den Schemas dieser Verbindung gespeichert ist, als JSON-Datei herunter
(`lambdaorm-workspace-2026-11-23.json`): eine Sicherung, oder ein Weg, es in einen anderen Browser oder zu jemand
anderem zu bringen. Es enthält weder die Definition der Schemas noch ihre Daten. **Importieren** liest eine solche
Datei: **Zum Vorhandenen hinzufügen** (ein Element mit derselben id wird ersetzt) oder **Alles ersetzen** (nur im
Browser: im Workspace fügt ein Import immer hinzu, da er geteilt ist).
