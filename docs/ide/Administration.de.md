# Verwaltung

Über den Port `management` bearbeiten Zugangsdaten mit den Berechtigungen der Verwaltung die Schemas aus der IDE:
ihre `lambdaORM.yaml` als YAML oder als Formulare, die Sources, die Variablen ihrer Verbindungen, die Befehle auf
ihren Stages (push, pull, import…), den Code ihrer Domäne und neue Schemas. So modellierst du ein Schema und
wendest es auf die Datenbanken an, ohne Terminal und ohne Deploy. Was das Gateway mit jeder Änderung macht, erklärt
die [Verwaltung](../data-gateway/Admin.md).

Die Berechtigungen der Verwaltung gehen nach Abschnitt des Schemas, jeweils zum Lesen und zum Schreiben; ein
`.write` gibt auch sein `.read`. Zugangsdaten mit irgendeinem `.read` sehen das Schema in der Verwaltung. Es sind
Aktionen der Rollen eines Schemas; `schema.admin` gehört zu den Rollen der Administration
([Verbindungen](Connections.md#roles), [Sicherheit](../data-gateway/Security.md#roles)):

| Berechtigung | Erlaubt, in der IDE |
| --- | --- |
| `config.read` | die Zeile **config** von **infrastructure → out** (die ganze `lambdaORM.yaml`, ohne Geheimnisse, und die Datei jedes Projekts und jeder View); die **Informationen** und den **Verlauf** eines Schemas |
| `config.write` | das YAML (die `lambdaORM.yaml`, die Datei eines Projekts) und die **Informationen** eines Schemas bearbeiten; **pull**, **introspect**, **incorporate** und der Befehl **test**; mit `infrastructure.write` der [Assistent einer neuen Source](SourceWizard.md) |
| `domain.read` / `domain.write` | die Formulare der Entitäten, Abstrakten und Enums; mit write sie erstellen, bearbeiten, umbenennen und löschen |
| `infrastructure.read` / `infrastructure.write` | in **infrastructure** die **views** und ihre Rollen (in **in**), die **mappings**, **sources**, **stages** und **variablen (.env)** (in **out**); mit write sie erstellen, bearbeiten, umbenennen und löschen, **Testen** einer Verbindung, und die Werte der Variablen |
| `application.read` / `application.write` | die Zeile **application**, ihre Projekte und deren Elemente ([Anwendung](Application.md)); mit write sie erstellen, bearbeiten, umbenennen und löschen |
| `state.read` | die Zeile **state** von **infrastructure → in** (die Dateien von `data/`) |
| `sourceCode.read` / `sourceCode.write` | die Zeile **source code** von **infrastructure → in**; mit write **build**, und einen Code neu erzeugen oder löschen |
| `ddl` | **push**, **drop**, **migrate** (und **incorporate**, mit `config.write` und `stage.import`) |
| `stage.import` | **import**, **seed**, **incorporate** |
| `workbench.write` | **export → data/**; in der [Workbench](Projects.md) des Gateways speichern |
| `schema.admin` | **Neues Schema**, **Entfernen** eines Schemas |
| `settings` | die [Einstellungen](#settings) des Gateways, seine [Storages](#storages) und seine [Variablen](#gateway-variables); mit `roles` auch seine Konfiguration |

Die Schemas werden alle 5 Sekunden neu gelesen (alle 60, solange die Ereignisse des Gateways ankommen): Ein
hinzugefügtes, entferntes oder neu geladenes erscheint, ohne die Seite neu zu laden, und eine neue Version, die nicht
gestartet ist, zeigt ⚠ mit ihrem Grund, während die vorherige antwortet. Eine Änderung von jemand anderem wird
angekündigt, mit dem, der sie gemacht hat, und **Aktualisieren** ([Sitzungen](Connections.md#sessions)).

## Die Schemas {#the-schemas}

Ein Klick auf **Schemas** im Explorer öffnet die Liste der Schemas der Verbindung, in zwei Tabs:

- **Informationen:** jedes mit seinem Namen, seiner Beschreibung, seiner Version, wie viele Entitäten und Sources es hat
  und seinem Zustand, als Raster oder als Karten (**Ansicht** der Leiste). Ein Klick öffnet das Schema.
- **Aktionen:** **Importieren** und **Exportieren** dessen, was in der [Workbench](Projects.md) von allen
  gespeichert ist, als JSON. Es enthält weder die Definition der Schemas noch ihre Daten. Beim Importieren wird
  gefragt, ob es zum Vorhandenen hinzugefügt oder dieses ersetzt werden soll.

![Die Schemas](images/ide-schemas.png)

## Der Tab des Schemas {#the-schema-tab}

Ein Klick auf ein Schema öffnet **Schema Name**, in zwei Tabs: **Informationen** und **Aktionen**.

![Die Informationen eines Schemas](images/ide-schema-information.png)

**Informationen** hat:

- seinen **Namen**, seine **Beschreibung** und seine **Version** (die Schlüssel ganz oben in seiner
  `lambdaORM.yaml`), mit **Bearbeiten** in der Leiste geändert; **Löschen**, mit `schema.admin`, entfernt das
  Schema ([unten](#new-schema-remove-a-schema));
- die **View**, die **Rolle** dieser View und den **Stage**, mit denen diese Sitzung arbeitet, unter denen, die die
  Zugangsdaten haben (die erste Rolle nach Name und ihr erster Stage, wenn nichts gewählt ist). Die Wahl bleibt in
  der Sitzung der IDE und gilt für alles, was sie vom Schema verlangt: die Abfragen, die Domäne, die Befehle. Eine
  Wahl liest den Baum des Schemas neu, so wie diese Rolle ihn sieht, und der Explorer zeigt sie neben dem Schema
  (`crm.company · default`). Siehe [die View und die Rolle wählen](../schema/Roles.md) und
  [Rollen](../data-gateway/Security.md#roles);
- was es hat: seine Entitäten, Enums, Mappings, Sources, Stages, Views und Projekte;
- seinen [**Verlauf**](#history), eingeklappt.

**Aktionen** hat, was auf dem Schema als Ganzem ausgeführt wird. Jede Aktion ist eine Schaltfläche mit dem, was sie tut;
ihre Antwort erscheint darunter, und **Letzte Befehle**, am Ende, listet auf, was ausgeführt wurde, mit dem Stage, den
Zugangsdaten und dem Zeitpunkt (ein Klick zeigt einen erneut).

![Die Aktionen eines Schemas](images/ide-schema-actions.png)

| Aktion | Was sie tut |
| --- | --- |
| **test** | führt die Tests der Funktionen und Skripte der Projekte aus, jede Funktion auf jedem Dialekt, und prüft, dass jede Abfrage der Projekte auf dem Stage geplant werden kann, ohne sie auszuführen. Was fehlschlägt, wird zuerst gezeigt, mit dem Grund ([Anwendung](Application.md#tests)) |
| **build…** | erzeugt den Code der Domäne ([unten](#source-code)): fragt nach der Sprache und danach, was erzeugt wird |
| **version** | die λORM-Versionen im Gateway |

Die Aktionen auf den Datenbanken stehen im [Stage](#stages), für alle seine Sources, und in der
[Source](Sources.md#actions), nur für ihre Datenbank. Eine Aktion, die die Zugangsdaten nicht ausführen können, ist
deaktiviert.

## Verlauf {#history}

Der **Verlauf** in den **Informationen** des Schemas (eingeklappt) listet seine Änderungen, die neuesten zuerst:
**Wann**, **Wer** (die Zugangsdaten und ihr Client: die IDE, die CLI, das Gateway) und **Was** (`schema set`, `ddl
push`…). Ein Klick auf eine Änderung zeigt ihre **Änderungen** (`+` hinzugefügt, `-` entfernt, `~` ersetzt), das
Element **Vorher** und **Nachher** und die DDL-Dateien, die ein push geschrieben hat. **Ältere Änderungen** liest
weitere. Jede Entität hat ihren eigenen in ihrem Tab **Verlauf** ([Entitäten](Entities.md#history)).

![Der Verlauf eines Schemas](images/ide-schema-history.png)

## Das YAML {#the-yaml}

**infrastructure → out → config** hat die `lambdaORM.yaml` des Schemas, die Datei jedes Projekts seiner application
(`projects/crm.yaml`) und die jeder View, die eine eigene hat (`views/crm.yaml`). Jede öffnet sich auf ihren
**Informationen**; ihr Text ist in **Config**. Die `lambdaORM.yaml` öffnet sich in einem Editor, der sie beim
Tippen prüft (`3 Fehler`, `2 Warnungen`, `Gültig`), mit den Vorschlägen ihres Schemas und, über einem Namen, seiner
Hilfe ([Die Hilfe des Editors](Application.md#the-help-of-the-editor)); die anderen Dateien werden genauso
bearbeitet. **Bearbeiten**, dann **Speichern** (Strg+S): `Gespeichert: das Gateway lädt das Schema neu`;
**Abbrechen** verwirft die Änderungen. Ein Schema mit Fehlern wird nicht gespeichert. Die Geheimnisse werden nie
angezeigt: Die Verbindungen stehen in den Variablen ([unten](#variables)).

Wenn jemand anderes eine neue Version gespeichert hat, während du bearbeitet hast, werden beide nebeneinander
angezeigt, **Im Gateway** und **Deine**, mit dem, der sie geändert hat, und wann: **Meine darüber speichern**, oder
**Die des Gateways übernehmen**.

![Das YAML des Schemas](images/ide-schema-yaml.png)

Ein YAML-Editor füllt den Tab bis zum unteren Rand des Fensters (ein einziges Scrollen, das des Editors), mit einer
Werkzeugleiste darüber (rückgängig, wiederholen und die Suche sind in der [Leiste](index.md#the-bar)):

| Schaltfläche | Tut |
| --- | --- |
| **Alles aufklappen**, **Alles zuklappen** | klappt alle Blöcke auf oder zu |
| **1** bis **5** | klappt bis zu dieser Ebene zu |
| **Suchen / ersetzen** (Strg+F) | nur suchen, wenn er schreibgeschützt ist |
| **Alles kopieren** | kopiert den ganzen Text |
| **Zeilennummern** | zeigt oder verbirgt sie |
| **Übersicht** | der ganze Text verkleinert rechts, wie die Übersicht eines Diagramms |
| **Zeilenumbruch** | bricht lange Zeilen um, oder nicht |
| **Formatieren** (Umschalt+Alt+F) | während er bearbeitet wird: schreibt ihn sauber, mit seinen Kommentaren |

## Formulare {#forms}

Jedes Element des Schemas hat sein eigenes Formular, in einem eigenen Tab: eine Entität, ein Enum, eine Source, ein
Mapping, ein Stage, eine View, eine Rolle. **Informationen** ist sein erster Tab: sein Name, seine Beschreibung und
was man darüber wissen sollte. Es öffnet sich schreibgeschützt; die [Leiste](index.md#the-bar) hat, was damit getan
wird: **Bearbeiten** → **Speichern** oder **Abbrechen**, **Umbenennen**, **Löschen** (es sagt vorher, was es
verwendet: `Customers wird verwendet von: …`), rückgängig und wiederholen, **Exportieren** (sein YAML) und
**Hilfe**, das die Seiten dieses Wikis über dieses Element öffnet, in der Sprache der IDE.

Ein neues wird mit dem **+** der Leiste erstellt, oder mit dem **+** seines Knotens im Explorer. Speichern ändert
nur dieses Element und behält die Kommentare der Datei. Hat jemand anderes das Element inzwischen geändert, sagt
das Formular wer und zeigt, was es jetzt enthält.

| Formular | Seine Tabs |
| --- | --- |
| **Entität** | **Informationen** (description, extends, abstract, view, primaryKey, uniqueKey), **Eigenschaften** (name, type, length, required, autoIncrement, default, enum, expressions), **Beziehungen** (name, type, from, entity, to, target, weak), **Schlüssel und Indizes** und **Einschränkungen** (message, condition), jeder mit seiner Anzahl |
| **Enum** | **Informationen**, **Config** (sein YAML) und **Liste (n)**, seine Werte (name, value, description) |
| **Source** | **Informationen**, **Verbindung**, **Liste (n)**, **Diagramm** und **Aktionen** ([Sources](Sources.md)) |
| **Mapping** | **Informationen**, **Config**, **Liste (n)** und **Diagramm** ([unten](#mappings)) |
| **Stage** | **Informationen**, **Regeln**, **Config** und **Aktionen** ([unten](#stages)) |
| **View**, **Rolle** | **Informationen**, **Config**, **Liste (n)** und **Diagramm** ([unten](#views-and-roles)) |

![Das Formular einer Entität](images/ide-schema-entity.png)

Die **Ausdrücke** einer Eigenschaft (`readExp`, `writeExp`, `readValue`, `writeValue`) und die **Bedingung** einer
Einschränkung werden unter ihrer Tabelle bearbeitet, jeweils in einem Editor mit den Eigenschaften der Entität und den
Funktionen als Vorschlägen ([Entitäten](Entities.md#properties)).

Eine umbenannte Entität wird in allem umbenannt, was sie nennt: den Beziehungen, den Mappings, den Stages, den Views und
ihren Rollen.

**application** öffnet sich mit ihren **Informationen** und ihrer **Config**, dem YAML; ihre Projekte und deren
Elemente, jedes mit einem Formular, stehen im Baum ([Anwendung](Application.md)).

## Stages {#stages}

Ein Klick auf einen Stage öffnet **Stage Name**. Er wird als Ganzes bearbeitet: Was in einem Tab geändert wird, ist
auch in den anderen, und ein einziges **Speichern** schreibt ihn; ein anderer Name benennt ihn um.

- **Informationen:** sein Name, seine Beschreibung und seine Sources.
- **Regeln:** seine Sources der Reihe nach, jede mit einer Bedingung: Die erste, deren Bedingung wahr ist, nimmt
  die Anweisung; eine letzte ohne Bedingung nimmt den Rest. ✎ bearbeitet die Bedingung in einem eigenen Dialog: ein
  Ausdruck (`entity.in(["Products","Orders"]) && read`) mit Vorschlägen (Strg+Leertaste), beim Tippen vom Gateway
  geprüft, und die **Variablen des Satzes** zum Einfügen per Klick; **Übernehmen** behält ihn. ↑ und ↓ ändern die
  Reihenfolge der Sources, × entfernt eine, **Source hinzufügen** fügt eine hinzu.
- **Config:** der Stage, wie die `lambdaORM.yaml` ihn hat, in YAML.
- **Aktionen:** die Befehle auf allen Datenbanken des Stage.
- **Backups:** (Gateway 9.45.0) die Backups aller seiner Sources auf einmal, mit dem Stand jedes einzelnen: **Ziel…** (wohin die
  jeder Source gehen), **Jetzt sichern**, **Anhalten**, **Fortsetzen**, **Abbrechen…** und **Löschen…**. Jede Source wird aus
  [ihrem eigenen Tab](Sources.md) wiederhergestellt. Es braucht die Aktion `backup`; eines zu löschen auch `destructive`.

![Die Regeln eines Stage](images/ide-schema-stage.png)

| Aktion | Was sie tut | Vor dem Ausführen |
| --- | --- | --- |
| **fetch** | vergleicht das Modell mit den Datenbanken des Stage | läuft sofort: `Keine Unterschiede: die Datenbanken entsprechen dem Modell` |
| **push…** | wendet das Modell auf die Datenbanken an (legt Tabellen an und ändert sie) | zeigt die Anweisungen, nach Source, und die, die Daten verlieren können |
| **pull…** | übernimmt die Datenbanken ins Modell | zeigt, wie sich `lambdaORM.yaml` ändert |
| **drop…** | löscht die Tabellen des Stage | zeigt die Anweisungen; du gibst den Namen des Stage zur Bestätigung ein |
| **export** | die Daten des Stage, zum Herunterladen (`northwind-default.json`) | läuft sofort |
| **export → data/** | die Daten des Stage, nach `data/` des Workspace | läuft sofort |
| **import…** | eine Exportdatei in den Stage | fragt nach der Datei, dann zeigt sie die Zeilen, die sie schreibt |
| **seed…** | fügt die Zeilen der Seed-Dateien des Stage ein, die noch nicht vorhanden sind | zeigt seine Dateien |
| **backup** | ein [Backup](Sources.md) aller seiner Sources | zeigt, wie jedes vorangeht |
| **restore…** | stellt eines seiner Backups wieder her | listet sie auf; dann, welche seiner Sources |
| **migrations** | der Verlauf der Migrationen des Stage: Version, Source, angewendet oder rückgängig gemacht, wann und von wem; **hierher zurück** bei einer angewendeten Version führt **migrate** aus, das die späteren rückgängig macht | läuft sofort; **migrate** zeigt die Anweisungen des Rückgängigmachens |

Um eine auszuführen, die vorher zeigt, was sie tun wird:

1. Klicke sie an (und wähle bei import die Datei und **Ansehen, was er tut**).
2. Lies die Vorschau, darunter: die Anweisungen nach Source, die Änderung der `lambdaORM.yaml` (`+3 −0 Zeilen`)
   oder die Zeilen jeder Entität. Push und drop haben **weitermachen, wenn ein Befehl fehlschlägt (tryAllCan)**;
   drop fragt nach dem Namen des Stage. Wenn push oder migrate etwas ändern würde, das Daten verlieren kann, listet
   die Vorschau es auf und führt es erst aus, wenn **auch die Änderungen anwenden, die Daten verlieren können**
   angehakt ist.
3. **push ausführen** (rot) führt genau das aus; **Abbrechen** nicht.

![Die Vorschau von push](images/ide-schema-push.png)

Jeder Befehl läuft als Job: Sein Zustand (**läuft**, **fertig**, **fehlgeschlagen**) und sein Ergebnis erscheinen
darunter und in **Letzte Befehle**. **introspect** und **incorporate**, die eine Entität aus einer Datendatei
machen, stehen in der [Source](Sources.md#drop), in die sie kommt.

## Mappings {#mappings}

Ein Klick auf ein Mapping in **infrastructure → out → mappings** öffnet seine Ansicht, in der es gelesen und
bearbeitet wird:

- **Informationen:** sein Name, seine Beschreibung, die Mappings, die es erweitert, und wie viele Tabellen und
  Spalten es hat.
- **Config:** das Mapping, wie die `lambdaORM.yaml` es hat, in YAML.
- **Liste (n):** seine Entitäten, jede mit ihrer Tabelle und, aufgeklappt, dem Raster ihrer Spalten:
  **Eigenschaft**, **Typ**, **Spalte**, **Typ in der Datenbank**, **Länge**, **Genauigkeit**, **Nachkommastellen**
  und **Leseausdruck**, in ihren Zellen bearbeitet. ↑ ↓, oder der Griff links, verschieben eine Spalte (bei manchen
  Engines zählt ihre Reihenfolge für die Leistung); eine zweimal verwendete Spalte wird markiert. Das Suchfeld
  filtert nach Entität, Tabelle, Eigenschaft oder Spalte.
- **Diagramm:** seine Tabellen; jede Box nennt die Entität und ihre Tabelle, jede Zeile die Eigenschaft und ihre Spalte.
  Die gewählte Tabelle wird rechts davon bearbeitet.

![Die Liste eines Mappings](images/ide-mapping-list.png)

## Views und Rollen {#views-and-roles}

**infrastructure → in → views** listet die [Views](../schema/Views.md) des Schemas, jede mit ihren **Entitäten** (so wie die
View sie aufführt: ein Name, ein Muster mit `*`, `+ childs`, `· filter`) und ihren **Roles**
([Rollen](../schema/Roles.md)). Ein Klick auf den Namen einer View oder einer Rolle öffnet ihr Formular; ihr Chevron
klappt sie aus.

Das Formular einer View und das einer Rolle haben vier Tabs: **Informationen**, **Config**, **Liste (n)** und
**Diagramm**. **Bearbeiten** bearbeitet auf dem Tab, auf dem es steht: das Formular, das YAML, die Liste oder das
Diagramm.

- **Informationen**: ihr Name, ihre Beschreibung und, bei einer View, was sie mit den personenbezogenen Daten macht
  (**pii**: mask, hash, exclude), und ihre **Eigene Datei** (`views/crm.yaml`): Mit ihr stehen die View und ihre
  Rollen in dieser Datei; leer kehren sie in die `lambdaORM.yaml` zurück ([Views](../schema/Views.md#file)). Bei
  einer Rolle die, die sie erweitert (**extends**).
- **Config**: die View oder die Rolle in YAML, so wie sie bearbeitet wird; ihr Name bleibt (er wird im Baum
  umbenannt).
- **Liste (n)**: ihre Entitäten: **name**, dann bei einer View **childs** und **filter**, bei einer Rolle **read**,
  **write**, **readExp** und **writeExp**, und **Felder** (`alle ihre Felder`, oder die, die sie hat). **Entität
  hinzufügen** nimmt einen Namen der Domäne oder ein Muster (`Customer*`).
- **Diagramm**: die Entitäten der View oder der Rolle als Boxen, mit einem Haken an jeder Eigenschaft (denen, die sie
  hat); das **+** einer Box fügt ihre verbundenen Entitäten hinzu (in einer View ihre childs auf einmal), ihr **×**
  nimmt sie heraus; **Entität hinzufügen** fügt eine der Domäne hinzu. Es füllt den Tab bis unten. Die Entitäten, die
  ein Muster (`Case*`) oder die `childs` einer anderen mitbringen, werden auch gezeichnet, mit gestricheltem Rand und
  in ihrem Kopf, was sie mitbringt; nur ein Muster, das keine Entität findet, wird gesondert aufgeführt. Die Zeilen
  zeigen keine Typen: Eine Eigenschaft hat `readExp` daneben, wenn sie eines hat, und der Kopf jeder Entität sagt, was
  die View oder die Rolle über sie sagt: eine Rolle `write`, `readExp`, `writeExp`; eine View `filter`.

Ein Klick auf eine Entität (ihren Kopf, ihre Zeile) oder auf eine Eigenschaft zeigt sie rechts, in einem
Eigenschaftsraster (**Die Auswahl**): **»** klappt es ein, **«** öffnet es wieder, und sein linker Rand wird gezogen,
um die Breite zu ändern (oder die Pfeile, auf dem Rand). Was es hat:

| | Eine Entität | Eine Eigenschaft |
| --- | --- | --- |
| **View** | **childs**, **filter** (ein Ausdruck auf `p`); ihre **Felder**; **+ childs (n)**; **Aus der Sicht nehmen** | **enthalten**; wenn enthalten, **readExp** (eine Maske); wenn nicht, **default** (was ein Insert schreibt); eine Eigenschaft, die nicht aus der Domäne ist, ist **neu**: ihr **type**, **length**, **description** und **readExp** (aus den anderen berechnet), mit **Entfernen** |
| **Rolle** | **read**, **write**, **readExp**, **writeExp** (die Zeilen, die sie liest und schreibt); ihre **Felder**; **+ childs (n)**; **Aus der Rolle nehmen** | **sie sieht es**, **read**, **write**, **readExp** (die Maske dieser Rolle, impliziert read), **writeExp** (die Zeilen, in denen sie sie schreibt, impliziert write) |

Die **Felder** einer Entität haben je einen Haken, und **alle ihre Felder**; ein Klick auf ein Feld zeigt es. In einer
View fügt **Neue Eigenschaft** darunter eine hinzu, die nicht aus der Domäne ist. Alles ist schreibgeschützt bis
**Bearbeiten**; **Speichern** ändert nur diese View oder Rolle.

![Das Diagramm einer Rolle](images/ide-role-diagram.png)

## Das Diagramm eines Stage {#the-diagram-of-a-stage}

Das ◇ eines Stage im Explorer (**infrastructure → out → stages**) öffnet **Stage Name**: das **Data Gateway** und darunter jede Source des Stage in ihrer
Reihenfolge, mit ihrem Dialekt, ihrem Mapping und den Tabellen, die in ihr liegen (benannt nach ihrem Mapping), sowie
den Tabellen, deren Lesen oder Schreiben sie übernimmt, während sie in einer anderen Source liegen (ein Replikat zum
Lesen). Ein Klick auf den Pfeil einer Source zeigt darunter ihre Bedingung, in den Farben des Editors; eine Entität,
die keine Source nimmt, wird über der Zeichnung gemeldet.

Seine Werkzeuge sind in der [Leiste](index.md#the-bar): **auswählen** und **verschieben**, der Zoom und
**einpassen**, die **Übersicht**, **Entität suchen** (`*` und `+` filtern, wie in
[Diagramme](Diagrams.md#in-a-diagram)), und in **Ansicht** die Tabellen jeder Source oder nur ihr Name, und das
Gateway oben oder links; und **neu anordnen**. Die Boxen werden dorthin gezogen, wo du sie haben willst (mehrere
auf einmal ausgewählt). **Speichern** bewahrt es so, wie es gelassen wurde, in der [Workbench](Projects.md) auf
(beim ersten Mal fragt es nach einem Namen, einer Beschreibung und einem Ordner; **Speichern unter…** macht eine
Kopie); das ◇ seines Stage öffnet dann das gespeicherte. **Exportieren** speichert es als Bild.

![Das Diagramm eines Stage](images/ide-stage-diagram.png)

## Variablen (.env) {#variables}

**infrastructure → out → variablen (.env)**: ihre **Informationen** und ihre **Liste (n)**, die Variablen der
`.env` des Workspace, jede **definiert** oder **nicht in .env**, und wo sie verwendet wird. Ihre Werte werden nie
angezeigt. Mit `infrastructure.write` **Neuer Wert** und **Setzen**, **Entfernen**, und **Hinzufügen** einer neuen;
eine Änderung lädt das Schema neu, ohne das Gateway neu zu starten. Eine Variable kann auch aus der Konfiguration
oder der Umgebung des Gateways kommen, die Vorrang vor der `.env` hat, oder aus
[einer Datei des Deployments](../data-gateway/Configuration.md#secrets), die Vorrang vor allem hat und hier nicht geändert wird.

![Variablen](images/ide-schema-variables.png)

## Zustand {#state}

**infrastructure → in → state → data** listet die Dateien von `data/` des Workspace (die dort gespeicherten Exporte, die Daten der
Stages): Jede öffnet sich schreibgeschützt, mit den Farben ihres Typs.

## Einstellungen des Gateways {#settings}

**Administration → Einstellungen**, mit der Aktion `settings` (das Gateway 9.47.0), in sechs Tabs:

- **Informationen:** seine Version, wo seine Konfiguration liegt, seine Schemas und was auf den nächsten Start wartet.
- **Config:** die `data-gateway.config.yaml`, mit dem Ordner jedes Schemas. Sie wird vor dem Schreiben geprüft. Sie braucht
  auch `roles`.
- **Konfigurations-Repository:** wo die [Konfiguration aufbewahrt wird](../data-gateway/Configuration.md#repository): seine Art, wie es erreicht wird und ob jede Datei
  komprimiert und verschlüsselt abgelegt wird. **Testen** sagt, ob es antwortet und ob die Konfiguration dort ist.
- **Vault:** wo die [Werte der Variablen](../data-gateway/Configuration.md#vault) zuerst gesucht werden: seine Art, seine Adresse und wie sich das Gateway anmeldet. **Testen** nennt die Namen
  seiner Variablen, nie ihre Werte.
- **Persistenz:** [wo die Administration aufbewahrt wird](Connections.md#persist); sie braucht `roles` oder `persist`, nicht
  `settings`.
- **Aktionen**, auf allen Dateien, denen der Administration und denen jedes Schemas. Sie brauchen auch `roles`:

| Aktion | Was sie tut |
| --- | --- |
| **Pull** | holt die Konfiguration aus dem Repository |
| **Push** | lädt sie in das Repository hoch, in einem Commit |
| **Download** | ein `.zip` mit allen Dateien |
| **Upload** | ersetzt die Konfiguration durch ein solches `.zip` oder durch eine `data-gateway.config.yaml` |

Pull, Push und Upload zeigen zuerst, welche Dateien sich ändern; nichts wird geschrieben, bis es bestätigt ist. Was in diesen
Dateien steht und was nicht, steht in [den Einstellungen des Gateways](../data-gateway/Admin.md#settings).

Die Zugangsdaten des Repositorys und des Vaults werden als Variable geschrieben (`$GIT_TOKEN`), nie ihr Wert. Was das Deployment vorgibt (`DATA_GATEWAY_REPOSITORY_*`,
`DATA_GATEWAY_VAULT_*`), ist hier nur zu sehen: Jeder Tab sagt, welcher der beiden Fälle vorliegt. **Erster Start eines Gateways**, am Ende von beiden, schreibt diese Variablen
aus dem Ausgefüllten, um sie in das Deployment eines [Gateways ohne Dateien](../data-gateway/Configuration.md#start-from-the-repository) zu kopieren.

!!! note "Noch nicht verfügbar"
    Der Tab **Vault**, die anderen Arten von Repository als Git, ihre Komprimierung und Verschlüsselung und der Start aus dem Repository brauchen ein Gateway nach
    9.52.2, das noch nicht veröffentlicht ist.

![Das Repository der Konfiguration](images/ide-settings-repository.png)

![Der Vault](images/ide-settings-vault.png)

## Storages {#storages}

**Administration → Storages** zeigt, wo das Gateway Dateien ablegt: ein Ordner seines Hosts, ein FTP oder ein S3. Jeder hat seine
Tabs:

| Tab | Was er hat |
| --- | --- |
| **Informationen** | seinen Namen, seinen Speicherort, ob er verschlüsselt, und die Sources, die ihn verwenden |
| **Verbindung** | wie er erreicht wird. **Testen** schreibt eine kleine Datei, liest und löscht sie, mit den Werten auf dem Bildschirm: auch bevor er gespeichert ist |
| **Pfade** | seine Pfade, jeder mit seinem Speicherort, seiner Komprimierung und seiner Verschlüsselung: wie der Storage, eigene oder keine |
| **Komprimierung / Verschlüsselung** | (Gateway 9.48.0) der Algorithmus, der komprimiert, mit seiner Stufe; die öffentlichen Schlüssel, die Variable des Signaturschlüssels und ob nur Verschlüsseltes aufbewahrt wird; `lambdaorm backup-keys` erzeugt die Schlüssel |

In **Backups** einer Source bietet **Ziel…** nur diese Storages an, mit ihren Pfaden und einem Ordner darin, ohne zu fragen, wie
sie erreicht werden, und ob die Backups dieser Source verschlüsselt und wie sie komprimiert werden.

## Variablen des Gateways {#gateway-variables}

**Administration → Sicherheit → Variablen**, mit der Aktion `settings`, listet die Variablen der Konfiguration und die jedes
Schemas: woher jede ihren Wert hat (eine Datei des Deployments, die Umgebung, die `.env` des Schemas, oder nirgendwoher) und wann
er sich zuletzt geändert hat. Der Wert wird nie gezeigt.

Eine, die aus einer Datei des Deployments kommt, wird dort geändert: Die Schemas, die sie verwenden, werden von selbst neu
geladen. Wenn das, was sie verwendet, nur beim Start des Gateways gelesen wird, sagt die Seite, dass sie wartet. Siehe
[die Geheimnisse des Deployments](../data-gateway/Configuration.md#secrets).

## Quellcode {#source-code}

**infrastructure → in → source code** listet den aus der Domäne erzeugten Code, einen Knoten für jeden Code in `src/`,
benannt nach seiner Sprache und, bei einem Build des Gateways, seinem Ordner (`TypeScript · node`); seine
Dateien öffnen sich schreibgeschützt. Jeder Knoten hat ⤓ **als .zip herunterladen**, ↻ **neu erzeugen** und 🗑
**löschen** (vorher gefragt: seine Dateien gehen, auch die von Hand geschriebenen Repositories).

**build** (das </> von **source code**, oder **build…** in den **Aktionen** des Schemas; mit `sourceCode.write`) fragt:

- die Sprache: `node`, der Code für den [Node.js-Client](../clients/node/index.md) (die anderen Sprachen: `dgw
  build -l`);
- **Was erzeugt wird**: das **Modell** (`-m`, neu geschrieben) und die **Repositories** (`-r`; ein vorhandenes bleibt),
  mindestens eines;
- dann **.zip herunterladen**, oder **In src/ des Workspace schreiben**, das die erstellten und aktualisierten Dateien
  auflistet.

## Neues Schema, ein Schema entfernen {#new-schema-remove-a-schema}

Mit `schema.admin` öffnet das **+** der Leiste → **Neues Schema** einen Tab mit seinen Schritten:

| Schritt | Was er abfragt |
| --- | --- |
| **Schema** | seine **Route** (`sales/v1`), seinen **Namen** und seine **Beschreibung** |
| **Ausgangspunkt** | **Eine Datenbank oder ein bekanntes Produkt**, **Eine Kopie eines anderen Schemas** oder **Leer** |
| **Source** | nur beim ersten: die Schritte des [Assistenten einer neuen Source](SourceWizard.md), bis zu seiner Prüfung |
| **Zusammenfassung** | was erstellt wurde: sein Zustand, seine Entitäten, Sources, Stages, Views und Variablen. **Schema öffnen** öffnet seinen Tab |

Das Schema wird mit **Erstellen und fortfahren** erstellt, vor seiner Source: **Später** verschiebt die Source, und die Zusammenfassung bietet an, sie hinzuzufügen.
Ein Gateway, dessen Schema an der Wurzel (`/`) liegt, bedient nur dieses eine.

![Ein neues Schema: womit es beginnt](images/ide-schema-wizard.png)

![Die Zusammenfassung des neuen Schemas](images/ide-schema-wizard-summary.png)

**Löschen**, in der Leiste, eines Schemas (oder das 🗑 eines Schemas, das nicht gestartet ist) entfernt es,
nachdem seine Route eingegeben wurde: Sein Workspace kommt nach `.trash` des Volumes, nichts wird gelöscht, und seine
Tabs schließen sich.
