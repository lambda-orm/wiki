# Sources {#sources}

**Seit IDE 1.8.0, mit data-gateway 6.1.0.** Jede Source des Schemas hat eine Ansicht, wie eine Verbindung in einer
Datenbank-IDE: ihr Formular, die Stages, die ihr Entitäten schicken, und das Diagramm ihrer Datenbank, mit dem Modell
verglichen, von dem aus ihre Tabellen erstellt, ins Schema übernommen oder gelöscht werden. Ein Klick auf eine Source im
[Explorer](Explorer.md) öffnet sie in einem eigenen Tab.

Ihr Kopf hat den Namen der Source und ihr Schema, und zwei Tabs: **Informationen** und **Diagramm**. Der Tab, die Stage
und **Physisch**/**Logisch** werden mit dem Tab gespeichert.

## Informationen

Ihr [Formular](Administration.md#forms), mit **Hilfe**, **Umbenennen**, **Entfernen** und **Bearbeiten**
(`infrastructure.write`), und **Wo er ist**: jede Stage, die die Source hat, die Bedingung ihrer Regel dort (leer: sie
nimmt den Rest) und wie viele Entitäten sie erhält. Eine Source in keiner Stage sagt es: keine Regel schickt ihr
Entitäten.

### Die Verbindung {#the-connection}

Seit der IDE 1.14.0 bearbeitet das Erstellen oder Bearbeiten einer Source (**Bearbeiten**, oder das **+** von
**sources**) ihre Verbindung wie eine Datenbank-IDE, auf eine von drei Arten:

| Modus | Was er hat |
| --- | --- |
| **Formular** | die Felder ihres Dialekts: Host, Port (der Standard des Dialekts: 5432, 3306, 1433, 1521, 27017), Datenbank, Benutzer, Passwort und ihre Optionen; bei MongoDB bilden ihre Teile die URL (auch `mongodb+srv`); bei SQLjs die Datei; bei Http und Grpc die URL, das Proto und der Service. Was das Formular nicht kennt, bleibt in **Zusätzliche Parameter (JSON)** |
| **Variable** | eine Variable der `.env` des Workspace (`${ORM_TPCH_CNX}`): ihr Name, ob sie definiert ist, und **Wert setzen** mit dem Formular des Dialekts (**In der .env speichern**) |
| **JSON** | die Verbindung, wie sie ist: ein Objekt oder `${VARIABLE}` |

![Die Verbindung einer Source](images/ide-source-connection.png)

- **Ein im Formular geschriebenes Passwort** wird bemerkt: Es käme unverändert in `lambdaORM.yaml`. **In einer Variable
  ablegen** schreibt die Verbindung in die `.env` (ein Name wie `ORM_MAIN_CNX` wird vorgeschlagen) und lässt `${NAME}` in
  der Source.
- **Testen** bittet das Gateway, die Verbindung zu öffnen, und sagt, in wie vielen ms (`Verbunden in 12 ms`), oder
  warum nicht (`Fehlgeschlagen nach 30 ms: …`). Bei einer gespeicherten Source öffnet es die, die das Schema bedient;
  bei einer Verbindung in Bearbeitung öffnet es sie einmal, ohne sie zu speichern. Es braucht data-gateway ≥ 9.7 und
  `infrastructure.write`; mit einem älteren Gateway ist es deaktiviert und sagt es.
- **Eine Variable, die nicht in der `.env` ist**, ist eine Warnung (`nicht in der .env definiert`), außer Testen
  verbindet: Dann hat das Gateway sie aus seiner Umgebung, wie in einem Container, und die IDE sagt es
  (`ORM_TPCH_CNX nicht in der .env: das Gateway hat sie aus seiner Umgebung`) (IDE 1.15.0).

## Diagramm

Die Entitäten, die die gewählte Stage an die Source schickt (**Stage**, wenn sie in mehreren ist), gezeichnet wie in
den [Diagrammen](Diagrams.md) und als `<source>-diagram` exportiert:

- **Physisch**: jede Box ist eine Tabelle, mit ihren Spalten und ihrem nativen Typ (`varchar(80)`, `numeric(10,2)`,
  `timestamptz(3)`), wenn das Mapping ihn hat; die Suche findet eine Tabelle über ihren Namen oder den ihrer Entität.
- **Logisch**: die Entitäten, mit ihren Eigenschaften und den Typen von λORM.

Ein Doppelklick auf eine Box öffnet ihre Entität. Eine Source mit dem Dialekt `Http` oder `Grpc` ist eine API, ohne
Tabellen: ihr Diagramm zeigt ihre Entitäten, und **Vergleichen**, **push**, **pull**, **drop** und **incorporate**
gibt es dort nicht.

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

### push {#push}

**push…** (`ddl`) erstellt oder ändert in der Datenbank dieser Source, was das Modell hat. Seine Vorschau hat die
Anweisungen nach Entität: jede Entität kann weggelassen werden, und die Vorschau wird für die gewählten neu
angefordert, sodass ausgeführt wird, was sie zeigt. Eine Anweisung, die Daten verlieren kann, ist mit ⚠ markiert und
muss erlaubt werden (`destructive`). push löscht nicht, was nur in der Datenbank ist.

### pull {#pull}

**pull…** (`config.write`) übernimmt die Datenbank ins Schema, in drei Schritten (vorher wird verglichen, falls noch
nicht geschehen); seit IDE 1.9.0 zeigt es das Schema der Datenbank, die es liest (`Schema der Datenbank: public`,
λORM 6.1.0):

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
   Bedingung wird von Hand geändert ([Administration](Administration.md#the-diagram-of-a-stage)).

### drop und incorporate {#drop}

**drop…** (`ddl`) löscht die Tabellen dieser Source, mit den Fremdschlüsseln, die die Datenbank hat: ihre Vorschau, und
der Name der Source zur Bestätigung eingetippt. **incorporate…** (`config.write`, `ddl`, `stage.import`) liest eine
JSON-Datei mit Daten: ihre Entitäten ins Schema dieser Source, ihre Tabellen erstellt und ihre Zeilen importiert, mit
ihrer Vorschau.

Jeder Befehl zeigt seinen Job unter der Werkzeugleiste (läuft, fertig, fehlgeschlagen) und vergleicht am Ende erneut,
wenn es einen Vergleich gab.
