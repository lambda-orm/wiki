# Sources {#sources}

Jede Source des Schemas hat eine Ansicht, wie eine Verbindung in einer Datenbank-IDE: ihre Verbindung, ihre
Tabellen, das Diagramm ihrer Datenbank, mit dem Modell verglichen, und die Aktionen, die ihre Tabellen erstellen,
ins Schema übernehmen oder löschen. Ein Klick auf eine Source im [Explorer](Explorer.md) öffnet sie in einem
eigenen Tab.

Eine neue wird mit einem [Assistenten](SourceWizard.md) hinzugefügt: aus einem Produkt, das λORM kennt, jeder anderen
Datenbank oder einer REST-API.

| Tab | Was er hat |
| --- | --- |
| [**Informationen**](#information) | was sie ist, und wo sie ist |
| [**Verbindung**](#the-connection) | wie sie sich verbindet, und **Testen** |
| [**Liste (n)**](#list) | ihre Entitäten, mit ihren Tabellen und Spalten |
| [**Diagramm**](#diagram) | dasselbe, gezeichnet und mit der Datenbank verglichen |
| [**Aktionen**](#actions) | was auf ihrer Datenbank ausgeführt wird |

**Bearbeiten** der Leiste bearbeitet den Tab, auf dem es steht. Der Tab, der Stage und **Physisch**/**Logisch** werden
aufbewahrt.

## Informationen {#information}

<span id="informationen"></span>

Ihr **Name**, ihr Dialekt, ihr **mapping** und ihre **Beschreibung**, und **Wo er ist**: jeder Stage, der die
Source hat, die Bedingung ihrer Regel dort (leer: Sie nimmt den Rest) und wie viele Entitäten sie erhält. Eine
Source in keinem Stage sagt es: Keine Regel schickt ihr Entitäten.

![Eine Source](images/ide-source-information.png)

## Verbindung {#the-connection}

Sie wird wie in einer Datenbank-IDE bearbeitet, auf eine von drei Arten:

| Modus | Was er hat |
| --- | --- |
| **Formular** | die Felder ihres Dialekts: Host, Port (der Standard des Dialekts: 5432, 3306, 1433, 1521, 27017), Datenbank, Benutzer, Passwort und ihre Optionen; bei MongoDB bilden ihre Teile die URL (auch `mongodb+srv`); bei SQLjs die Datei; bei Http, Grpc und Mcp die URL, und was jeder braucht. Die Schaltfläche **${ }** eines Feldes nimmt es aus einer Variablen. Was das Formular nicht kennt, bleibt in **Zusätzliche Parameter (JSON)** |
| **Variable** | eine Variable der `.env` des Workspace (`${ORM_TPCH_CNX}`): ihr Name, ob sie definiert ist, und **Wert setzen** mit dem Formular des Dialekts (**In der .env speichern**) |
| **JSON** | die Verbindung, wie sie ist: ein Objekt oder `${VARIABLE}` |

![Die Verbindung einer Source](images/ide-source-connection.png)

- **Ein im Formular geschriebenes Passwort** wird bemerkt: Es käme unverändert in `lambdaORM.yaml`. **In einer Variable
  ablegen** schreibt die Verbindung in die `.env` (ein Name wie `ORM_MAIN_CNX` wird vorgeschlagen) und lässt `${NAME}` in
  der Source.
- **Testen** bittet das Gateway, die Verbindung zu öffnen, und sagt, in wie vielen ms (`Verbunden in 12 ms`), oder
  warum nicht (`Fehlgeschlagen nach 30 ms: …`). Bei einer Source, die so gespeichert ist, wie das Schema sie
  bedient, öffnet es diese; bei einer Verbindung in Bearbeitung öffnet es sie einmal, ohne sie zu speichern. Es
  braucht `infrastructure.write`.
- **Eine Variable, die nicht in der `.env` ist**, ist eine Warnung (`nicht in der .env definiert`), außer Testen
  verbindet: Dann hat das Gateway sie aus seiner Umgebung, wie in einem Container, und die IDE sagt es
  (`ORM_TPCH_CNX nicht in der .env: das Gateway hat sie aus seiner Umgebung`).

**Eine Source ohne Verbindung** <span id="disconnected"></span>ist *getrennt*: Der Assistent kann sie so lassen, um
sie später zu ergänzen. Ihre Entitäten können modelliert, geplant und gezeichnet werden; kein Befehl läuft auf
ihrer Datenbank, noch eine Abfrage auf ihren Entitäten. Der Explorer markiert sie, und ihre Ansicht sagt es, bis
ihre Verbindung hier ergänzt ist.

![Eine getrennte Source](images/ide-source-disconnected.png)

## Liste {#list}

Die Entitäten, die der gewählte Stage an die Source schickt (nach **Stage** wird gefragt, wenn sie in mehreren
ist), jede mit ihrer Tabelle und, aufgeklappt, ihren Spalten: dasselbe Raster wie ein
[Mapping](Administration.md#mappings). Beim Bearbeiten werden auch Entitäten und Eigenschaften aus dem Schema
genommen und Eigenschaften hinzugefügt. **Liste** und **Diagramm** bearbeiten denselben Entwurf, und ein einziges
**Speichern** schreibt ihn.

## Diagramm {#diagram}

<span id="diagramm"></span>

Dieselben Entitäten, gezeichnet wie in den [Diagrammen](Diagrams.md), mit seinen Werkzeugen in der
[Leiste](index.md#the-bar):

- **Physisch**: jede Box ist eine Tabelle, mit ihren Spalten und ihrem nativen Typ (`varchar(80)`, `numeric(10,2)`,
  `timestamptz(3)`), wenn das Mapping ihn hat; die Suche findet eine Tabelle über ihren Namen oder den ihrer Entität.
- **Logisch**: die Entitäten, mit ihren Eigenschaften und den Typen von λORM.

Bearbeitet wird sein Modell auf der Zeichnung geändert: Entitäten und Eigenschaften werden herausgenommen, und eine
Eigenschaft wird aus einer Spalte hinzugefügt, die die Tabelle hat, oder von Hand; das Gewählte steht rechts.

![Das Diagramm einer Source](images/ide-source-diagram.png)

Ein Doppelklick auf eine Box öffnet ihre Entität. Eine Source mit dem Dialekt `Http`, `Grpc` oder `Mcp` ist eine
API, ohne Tabellen: ihr Diagramm zeigt ihre Entitäten, und **Vergleichen**, **push**, **pull**, **drop** und **incorporate** (ihr Tab **Aktionen**) gibt es dort nicht.

### Vergleichen {#compare}

**Vergleichen** (`read`) fragt das Gateway nach dem `fetch` von λORM nur auf dieser Source (die anderen Sources der
Stage werden nicht gelesen) und markiert, was vom Modell abweicht:

| Markierung | Wo | Bedeutet |
| --- | --- | --- |
| **⊖** (gestrichelte Box) | eine Entität | ihre Tabelle ist nicht in der Datenbank |
| **△** | eine Entität | ihre Tabelle weicht ab: Spalten, Schlüssel, Fremdschlüssel oder Indizes; was abweicht, beim Darüberfahren |
| **⊖** | eine Eigenschaft | ihre Spalte ist nicht in der Datenbank |
| **△** | eine Eigenschaft | ihre Spalte weicht ab; beim Darüberfahren beide Werte (`string(80) in the database, string(60) in the model`) |

Die Zusammenfassung neben der Schaltfläche zählt sie, **⊖ fehlen in der Datenbank · ⊕ nur in der Datenbank · △ unterscheiden sich**, mit der
Uhrzeit des Vergleichs (**✓ synchron**, wenn nichts abweicht). Die Tabellen der Datenbank, die das Modell nicht hat,
stehen unter dem Diagramm (**Nur in der Datenbank**); die Spalten, die eine Tabelle hat und das Modell nicht, beim
Darüberfahren über ihre Box. Ändert sich das Schema, sagt der Vergleich, dass er veraltet ist: **Erneut vergleichen**.

## Aktionen {#actions}

Was nur auf der Datenbank dieser Source ausgeführt wird (auf allen eines Stage stehen sie im
[Stage](Administration.md#stages)). Jede Aktion ist eine Schaltfläche mit dem, was sie tut; was sie fragt und was sie
antwortet, erscheint darunter.

| Aktion | Was sie tut |
| --- | --- |
| **Entitäten aus einer Datenbank** | der [Assistent](SourceWizard.md) auf dieser Source: wählt Tabellen ihrer Datenbank und fügt ihre Entitäten dem Schema hinzu |
| [**Vergleichen**](#compare) | was sich zwischen dem Modell und der Datenbank unterscheidet |
| [**push…**](#push) | erstellt und ändert ihre Tabellen |
| [**pull…**](#pull) | übernimmt ihre Tabellen ins Schema und nimmt heraus, was nicht mehr da ist |
| [**drop…**](#drop) | löscht ihre Tabellen |
| [**introspect…**, **incorporate…**](#drop) | eine Entität aus einer Datendatei |
| **backup** | startet ein Backup und zeigt, wie es vorangeht; wohin sie gehen, wird im Tab Backups gesagt |
| **restore…** | listet ihre vollständigen Backups: Eines wird gewählt, und die Source, in der es wiederhergestellt wird |

### push {#push}

**push…** (`ddl`) erstellt oder ändert in der Datenbank dieser Source, was das Modell hat. Seine Vorschau hat die
Anweisungen nach Entität: jede Entität kann weggelassen werden, und die Vorschau wird für die gewählten neu
angefordert, sodass ausgeführt wird, was sie zeigt. Eine Anweisung, die Daten verlieren kann, ist mit ⚠ markiert und
muss erlaubt werden (`destructive`). push löscht nicht, was nur in der Datenbank ist.

### pull {#pull}

**pull…** (`config.write`) übernimmt die Datenbank ins Schema, in drei Schritten (vorher wird verglichen, falls noch
nicht geschehen), und nennt das Schema der Datenbank, die es liest (`Schema der Datenbank: public`):

1. **Entitäten**: die Tabellen der Datenbank und die Entitäten der Source nach ihrem Zustand: **neu** (nur in der
   Datenbank), **unterscheidet sich**, **nur im Schema** und, mit **Auch Übereinstimmendes zeigen**, **gleich**; ein Filter nach
   Namen. Die neuen und die abweichenden sind gewählt; eine nur im Schema, gewählt, wird aus dem Modell entfernt.
2. **Eigenschaften**: von jeder gewählten Entität ihre Spalten: **neu**, **abweichend** oder **nicht mehr in der
   Datenbank** (ihre Eigenschaft). Jede kann weggelassen werden; eine neue Entität und eine neue Spalte können einen
   anderen Namen als den von λORM bekommen (`legacy_notes` → `Notes`, `tax_id` → `vat`), und **Präfix der Tabellen**
   wird aus dem Namen einer neuen Entität entfernt (`cmn_regions` → `Regions`). Eine Spalte, die nicht mehr in
   der Datenbank ist, entfernt gewählt ihre Eigenschaft aus dem Modell; weggelassen bleibt die Eigenschaft. Ohne
   Spalten zur Auswahl wird dieser Schritt übersprungen.
3. **Prüfung**: der Diff der `lambdaORM.yaml`, die geschrieben wird (mit ihren Kommentaren). Ist die Regel der
   Source in der Stage `entity.in([...])`, fügt **Die neuen Entitäten zur Regel hinzufügen** sie dort ein; eine andere
   Bedingung wird von Hand geändert ([Verwaltung](Administration.md#stages)).

### drop, introspect und incorporate {#drop}

**drop…** (`ddl`) löscht die Tabellen dieser Source, mit den Fremdschlüsseln, die die Datenbank hat: ihre Vorschau, und
der Name der Source zur Bestätigung eingetippt.

**introspect…** (`config.write`) erstellt eine Entität aus einer Datendatei (JSON): Es fragt nach der Datei und der
Entität und zeigt dann, wie sich die `lambdaORM.yaml` ändert. **incorporate…** (`config.write`, `ddl`,
`stage.import`) liest eine JSON-Datei mit Daten: ihre Entitäten ins Schema dieser Source, ihre Tabellen erstellt
und ihre Zeilen importiert, mit ihrer Vorschau.

Jeder Befehl zeigt seinen Job unter seiner Schaltfläche (läuft, fertig, fehlgeschlagen) und vergleicht am Ende erneut,
wenn es einen Vergleich gab.

## Backups {#backups}

Die Kopien dieser Source, bei den Engines, die λORM kopieren kann, dort, wo die Source es sagt. **Ziel…** legt es fest
(Gateway und IDE 9.47.0 und 1.47.0): einer der [Storages des Gateways](Administration.md#storages), einer seiner Pfade
(oder der Storage selbst) und, optional, ein Ordner darin. Wie der Storage erreicht wird, steht nur in der Administration.
Es wird in die Source geschrieben, neben ihre Verbindung, und braucht `infrastructure.write`. Eine Source, die schon ein
eigenes Ziel hatte, behält es, bis ein Storage gewählt wird. **Jetzt sichern** startet ein Backup, und seine Zeile sagt,
wie es vorangeht: seine Tabellen, Zeilen und Größe.

(Gateway 9.48.0) **Ziel…** legt auch fest, ob die Backups dieser Source verschlüsselt werden: wie der Storage und sein Pfad
es tun, oder immer oder nie für diese Source. **Verschlüsseln** beginnt so, wie es dort steht, und lässt sich bei jedem
Backup ändern, außer der Storage bewahrt nur verschlüsselte auf. **Komprimierung** funktioniert genauso. Die Liste sagt von
jedem Backup, wer es angefordert hat, wie lange es ohne seine Pausen gedauert hat, seine Komprimierung, seine
Verschlüsselung und die Referenz der Schlüssel, die es öffnen. Ein verschlüsseltes wiederherzustellen fragt nach seinem
privaten Schlüssel, der nur dafür verwendet wird. Eines, das jemand verändert hat, sagt es und wird nicht
wiederhergestellt.

| Schaltfläche | Was sie tut |
| --- | --- |
| **Anhalten** | hält es an und behält die Tabellen, die es fertiggestellt hat; **Fortsetzen** macht weiter. Was es dann kopiert, ist nicht mehr vom selben Zeitpunkt, und es sagt es |
| **Abbrechen** | hält es an und löscht, was es geschrieben hat |
| **Wiederherstellen…** | in dieser Source, oder in einer anderen desselben Dialekts. Hat sie schon eine der Tabellen, startet es nicht, außer mit **Vorhandene Tabellen ersetzen** (`destructive`) |
| **Löschen…** | löscht es dort, wo es aufbewahrt wird (`destructive`) |

Der Tab **Backups** eines [Stage](Administration.md#stages) macht es für alle seine Sources auf einmal: Sie starten zusammen
mit derselben id und werden zusammen angehalten, fortgesetzt, abgebrochen und gelöscht. Jede Source wird aus ihrem eigenen
Tab wiederhergestellt.

Es braucht die Aktion `backup`, und `restore` zum Wiederherstellen. Sie laufen im Gateway: Die Seite kann geschlossen
werden.

## Eine Source entfernen {#remove-a-source}

**Löschen** fragt, was mit ihr geht, mit einem Haken für jeden Teil und dem, was er hat: ihre **Views und Rollen**, ihre
**Projekte** (auch deren Dateien), ihre **Entitäten** und ihr **Mapping**. Nur was sonst nichts verwendet, wird angeboten:
Ein Mapping von zwei Sources, oder ein Projekt, das auch mit anderen Entitäten arbeitet, bleibt, und es wird gesagt. Die
Entitäten nehmen ihre Views mit: Eine View kann keine Entität nennen, die es nicht gibt. Die Regeln der Source in den
Stages gehen immer; die Datenbank bleibt unberührt. Es gibt sie ab dem Gateway 9.40.0 und der IDE 1.40.0.
