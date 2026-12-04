# Anwendung {#application}

Die [application](../schema/SchemaDefinition-Application.md) eines Schemas hat Projekte, und jedes Projekt seine Ordner
und seine Elemente: Abfragen, Scripts, Listener, Tasks und Funktionen. Im [Explorer](Explorer.md) klappt
**application** in ihre Projekte auf, jedes in seine Ordner und Elemente; jedes Element öffnet sich in einem eigenen
Formular, in einem Tab, wo es geschrieben, getestet, umbenannt und gelöscht wird.

Seit IDE 1.8.0 (data-gateway 7, λORM 6) sind die Projekte im Baum; seit IDE 1.9.0 (data-gateway 8.0, λORM 7) haben
ihre Elemente Formulare, die Scripts sind auch Elemente, und eine Abfrage, ein Script oder eine Funktion wird unter dem
Namen aufgerufen, den ihre Signatur sagt. Lesen braucht `application.read`; Erstellen, Speichern, Umbenennen und
Löschen `application.write`.

## Im Explorer {#in-the-explorer}

```text
application  +                    ihr YAML; ihre Projekte
└─ crm  +                         ein Projekt: seine Datei, seine Ordner und Elemente
   ├─ geo  +                      ein Ordner
   │  ├─ ƒ geo.distance           eine Ausdrucksfunktion, unter dem Namen, mit dem sie aufgerufen wird
   │  └─ geo.near                 ein Script
   ├─ customersOf                 eine Abfrage ohne Namespace
   ├─ onOrder                     ein Listener
   └─ seed                        ein Task
```

| Zeile | Ein Klick | Ihr **+** |
| --- | --- | --- |
| **application** | öffnet die application als YAML, schreibgeschützt bis **Bearbeiten**: Mit data-gateway 8.0 vervollständigt es die Projekte (`projects`, ihre Elemente nach Typ), und seine **Hilfe** öffnet die [Seite der application](../schema/SchemaDefinition-Application.md) in diesem Wiki | **Neues Projekt**: sein **Name**, seine **Datei** (`projects/<name>.yaml` wenn leer) und seine **Beschreibung**; es wird in seiner eigenen Datei angelegt |
| ein Projekt | öffnet seine Datei, in YAML, bearbeitet wie die `lambdaORM.yaml` (mit der gelesenen Version; braucht data-gateway 8.0); ein Projekt, das in der `lambdaORM.yaml` steht, öffnet die application | ein Ordner oder ein Element |
| ein Ordner | klappt ihn auf | ein Ordner oder ein Element |
| ein Element | öffnet sein [Formular](#forms) | |

Das **+** eines Projekts oder eines Ordners listet **folder**, **query**, **script**, **listener**, **task** und die
drei Arten von Funktion, jede mit ihrem Symbol: **expressionFunction** (ƒ), **dialectFunction** (eine Datenbank) und
**transformationFunction**. Es fragt nach einem **Namen** und einer **Beschreibung** (`Neu: query in crm / geo`): Ein
Ordner wird sofort angelegt; jedes andere Element öffnet sein Formular in einem Tab, mit dem, was seine Art braucht, und
wird mit seinem **Erstellen** angelegt.

Eine Abfrage, ein Script und eine Funktion erscheinen im Baum unter dem Namen, mit dem sie aufgerufen werden
([unten](#names)), eine Funktion mit dem Symbol ihrer Art. Die Datei jedes Projekts steht auch unter **infrastructure →
out → config** ([Verwaltung](Administration.md#the-yaml)).

## Namen {#names}

Mit data-gateway 8.0 (λORM 7) sagt die **Signatur** einer Abfrage, eines Scripts oder einer Funktion den Namen, unter
dem sie aufgerufen wird: mit einem Namespace wird `geo.distance(a:number, b:number):number` als `geo.distance`
aufgerufen; ohne ihn ist `distance(a:number, b:number):number` global, `distance`. Eine Abfrage ohne Signatur ist
global, unter ihrem Namen. Die Tests laufen unter diesem Namen, und der Platzhalter eines Tests nennt ihn
(`geo.distance(a, b)`). Vor λORM 7 hieß jedes Element `<Projekt>.<Name>`.

## Formulare {#forms}

Der Kopf eines Formulars hat das Projekt und den Namen des Elements (`crm.customersOf`), seine Art und, in Ordnern, wo
es steht (`In crm / geo`). Es öffnet sich schreibgeschützt; **Bearbeiten** macht es bearbeitbar, dann **Speichern** oder
**Abbrechen** (ein neues hat **Erstellen**). Neben **Bearbeiten** **Umbenennen** und **Löschen**
([unten](#rename-and-delete)). Die Beschreibung hat ein größeres Feld.

| Art | Sein Formular |
| --- | --- |
| **query** | **Signatur (optional)** (`[namespace.]name(param:typ, …)`) und **Rumpf**, die Abfrage von λORM, der das Fenster bis unten füllt |
| **script** | **Definition**: seine **Signatur** und sein **Rumpf**, ein Script von 3xpr mit `orm.execute`. **Tests**: jeder mit seinem **Namen**, seinen **Daten** (seine Parameter, als JSON; der Platzhalter listet sie) und dem, was **Erwartet** wird, mit einer **Toleranz** |
| **listener** | **On** (die Arten von Anweisungen, durch Kommas getrennt: insert, update, delete), **Bedingung** (`entity == "Customers"`), **Vorher**, **Nachher** und **Fehler** (3xpr), und **In der Transaktion der Anweisung** |
| **task** | **On** (start oder end), **Bedingung** und **Ausdruck** (3xpr) |
| **expressionFunction**, **transformationFunction** | **Definition**: ihre **Signatur**, **Deterministisch** rechts daneben, und ihr **Rumpf** (3xpr), der das Fenster bis unten füllt. **Tests**: jeder mit seinem **Namen**, dem, was er **Führt aus** (`geo.distance(1, 2)`), dem, was **Erwartet** wird, und einer **Toleranz** |
| **dialectFunction** | **Definition**: ihre **Signatur** und **Deterministisch**; ihre **Basis** (3xpr aus vorhandenen Funktionen, geprüft, ihre Parameter als Variablen: was sie in jedem Dialekt tut) und eine Karte für jeden **Dialekt** mit seiner **Vorlage**, die `{param}` und `{param.eigenschaft}` vorschlägt; **Dialekt hinzufügen**, und × entfernt einen. **Tests**, wie die einer Ausdrucksfunktion |

**Eine Abfrage** (IDE 1.10.0, data-gateway 8.1): Ihr **Rumpf** vervollständigt wie der [Abfrage-Editor](Queries.md#the-editor)
(die Entitäten, ihre Eigenschaften und Beziehungen, die Klauseln und die Funktionen) und auch die Parameter ihrer
Signatur. Ihr Formular hat zwei Tabs, **Definition** (die Signatur und der Rumpf) und **Ausführen**: ihre **Daten** (ihre
Parameter, als JSON), die **Sicht** (View), mit der sie läuft (die der Sitzung oder eine andere der Anmeldedaten), und **Ausführen**,
das sie über den Namen aufruft, den ihre Signatur nennt (`POST /{schema}/queries/{name}`, eine
[benannte Abfrage](../data-gateway/Rest.md#named-queries)), und das Ergebnis zeigt, wie es der Abfrage-Editor tut. Sie
läuft so, wie sie gespeichert ist: Eine neue oder geänderte Abfrage sagt `Speichern, um sie auszuführen`. Bevor sie gespeichert
wird, warnt ihre Signatur vor dem, was λORM 7 ablehnt: ein Ergebnistyp, der keine Entität der Domäne ist, ein
Namespace, der der Name einer Entität, eines Enums oder `orm` ist, und Typen, die weder die von λORM noch die der
Entitäten noch die der Enums sind.

![Der Tab Ausführen einer Abfrage eines Projekts](images/ide-app-query-run.png)

Die **Signatur** schlägt die Typen von λORM, die Entitäten, die abstrakten Entitäten und die Enums der Domäne vor; eine,
die nicht gelesen werden kann, sagt `Keine Signatur: [namespace.]name(param:typ, …):typ`.

**Ein Schema mit einem Fehler** (IDE 1.9.0): Wenn das Schema wegen eines Elements nicht gestartet ist, werden das
Element und die Knoten darüber im Baum mit ⚠ markiert, und sein Formular sagt `Das Schema ist wegen dieses Elements
nicht gestartet`, mit dem, was λORM gefunden hat, unter dem Teil, wo es ist (seine Signatur, sein Rumpf, ein Dialekt,
seine Tests), um es dort zu korrigieren.

## Tests {#tests}

Eine Funktion oder ein Script wird nur gespeichert, wenn ihre Tests bestehen. Wenn einer fehlschlägt, oder das Schema
damit nicht startet, zeigt der Tab **Tests**, was fehlgeschlagen ist, und das Element bleibt, wie es war. Die Tests
eines Scripts laufen in einer Transaktion, die zurückgerollt wird: Ihre Daten ändern nichts.

**Tests ausführen** führt sie so aus, wie sie gespeichert sind (ein neues oder geändertes Element sagt, dass es erst
gespeichert werden muss). Das Ergebnis ist nach Test gruppiert: sein Name, dann eine Zeile für jede Engine (Dialekt)
mit ✓ oder ✗ und ihrem Ergebnis oder ihrem Fehler. Der Befehl **test** im [Tab des Schemas](Administration.md#the-schema-tab)
führt die Tests aller Funktionen der Projekte aus.

## Umbenennen und löschen {#rename-and-delete}

Seit IDE 1.9.0, mit data-gateway 8.0, neben **Bearbeiten**:

- **Umbenennen** fragt in einem Dialog nach dem neuen Namen. Der Name seiner Signatur ändert sich mit (sein Namespace
  bleibt), ebenso die Aufrufe seiner eigenen Tests; der Tab nimmt den neuen Namen.
- **Löschen** fragt vorher: Das Element verlässt sein Projekt (ein Ordner mit seinem Inhalt), und sein Tab schließt
  sich.

Das Schema wird mit der Änderung neu geladen. Wenn es nicht startet (etwas verwendet das Gelöschte, eine umbenannte
Funktion besteht ihre Tests nicht), wird das Projekt wieder so, wie es war, und das Formular sagt, warum.

## Die Hilfe des Editors {#the-help-of-the-editor}

Seit IDE 1.9.0 helfen die Editoren wie VSCode: über einem Namen ein Tooltip mit seiner Signatur und dem, was er tut;
während die Argumente eines Aufrufs geschrieben werden, seine Parameter, der gerade geschriebene markiert. Das tun sie in
jedem Editor mit Vorschlägen: den Rümpfen von 3xpr, den Ausdrücken der Formulare, dem YAML des Schemas und den
Signaturen.

In einem Rumpf von 3xpr (eine Funktion, ein Script, ein Task, ein Listener) die Vorschläge (auch mit Strg+Leertaste):

| Nach | Schlägt vor |
| --- | --- |
| nichts | die Parameter der Signatur, die Funktionen der application unter dem Namen, mit dem sie aufgerufen werden, und die Funktionen, Variablen und Konstanten von 3xpr |
| einem Namespace, `geo.` | die Funktionen der application darin |
| einem Parameter, der eine Entität oder eine abstrakte Entität ist, `person.` | ihre Eigenschaften, mit ihrem Typ, und ihre Beziehungen, mit der Entität, die sie erreichen; auch über eine Beziehung: `person.firstName`, `order.customer.name` |
| einem anderen Wert, `name.` | die Funktionen von 3xpr, als Methoden |
