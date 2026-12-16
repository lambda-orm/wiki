# Verwaltung

Über den Port `management` bearbeiten Zugangsdaten mit den Berechtigungen der Verwaltung die Schemas aus der IDE: ihre
`lambdaORM.yaml` als YAML oder als Formulare, die Variablen ihrer Verbindungen, die Befehle der CLI auf ihren Stages
(push, pull, import…), den Code ihrer Domäne und neue Schemas. So modellierst du ein Schema und wendest es auf die
Datenbanken an, ohne Terminal und ohne Deploy. Was das Gateway mit jeder Änderung macht, erklärt die
[Verwaltung](../data-gateway/Admin.md).

Seit IDE 1.6.0 (data-gateway 6.0) gehen die Berechtigungen der Verwaltung nach Abschnitt des Schemas, jeweils zum
Lesen und zum Schreiben; ein `.write` gibt auch sein `.read`. Zugangsdaten mit irgendeinem `.read` sehen das Schema in
der Verwaltung. Es sind Aktionen der Rollen eines Schemas; `schema.admin` gehört zu den Rollen der Administration
([Verbindungen](Connections.md#roles), [Sicherheit](../data-gateway/Security.md#roles)):

| Berechtigung | Erlaubt, in der IDE |
| --- | --- |
| `config.read` | die Zeile **config** von **infrastructure → out** (die ganze `lambdaORM.yaml`, ohne Geheimnisse, und die Datei jedes Projekts der application); die **Informationen** und den **Verlauf** eines Schemas |
| `config.write` | **Bearbeiten** im YAML (die `lambdaORM.yaml`, die Datei eines Projekts) und in den **Informationen**; **pull**, **introspect**, **incorporate** und der Befehl **test** |
| `domain.read` / `domain.write` | die Formulare der Entitäten, Abstrakten und Enums; mit write ihr **+**, **Bearbeiten**, **Umbenennen** und **Entfernen** |
| `infrastructure.read` / `infrastructure.write` | in **infrastructure** die **views** und ihre Rollen (in **in**), die **mappings**, **sources**, **stages** und **variablen (.env)** (in **out**); mit write ihr **+**, **Bearbeiten**, **Umbenennen** und **Entfernen**, und die Werte der Variablen |
| `application.read` / `application.write` | die Zeile **application**, ihre Projekte und deren Elemente ([Anwendung](Application.md)); mit write ihr **Bearbeiten**, ihr **+**, die Formulare der Elemente (**Bearbeiten**, **Umbenennen**, **Löschen**) |
| `state.read` | die Zeile **state** von **infrastructure → in** (die Dateien von `data/`) |
| `sourceCode.read` / `sourceCode.write` | die Zeile **source code** von **infrastructure → in**; mit write **build**, und einen Code neu erzeugen oder löschen |
| `ddl` | **push**, **drop**, **migrate** (und **incorporate**, mit `config.write` und `stage.import`) |
| `stage.import` | **import**, **seed**, **incorporate** |
| `workbench.write` | **export → data/**; in der [Workbench](Projects.md) des Gateways speichern |
| `schema.admin` | **Neues Schema**, **Entfernen** eines Schemas |

Vor IDE 1.6.0 hießen sie `schemaRead`, `schemaWrite`, `schemaAdmin`, `build`, `stageImport`, `stageExport`,
`workbenchWrite` und `sessionAdmin` (jetzt `stage.export`, `session.admin`…); ein Gateway 6.0 startet nicht mit den
alten Namen in seiner Konfiguration.

Die Schemas werden alle 5 Sekunden neu gelesen (alle 60, solange die Ereignisse des Gateways ankommen): Ein
hinzugefügtes, entferntes oder neu geladenes erscheint, ohne die Seite neu zu laden, und eine neue Version, die nicht
gestartet ist, zeigt ⚠ mit ihrem Grund, während die vorherige antwortet. Eine Änderung von jemand anderem wird
angekündigt, mit dem, der sie gemacht hat, und **Aktualisieren** ([Sitzungen](Connections.md#sessions)).

## Der Tab des Schemas {#the-schema-tab}

Ein Klick auf ein Schema öffnet **Schema Name**: eine Werkzeugleiste mit der **View**, dem **Stage** und den
Befehlen, dann seine **Informationen**, seinen **Verlauf** und die **Letzten Befehle**.

**View** und **Stage** (data-gateway 6.0) wählen, womit diese Sitzung im Schema arbeitet: eine der Rollen von λORM der
Zugangsdaten dort (`view.role`, nach Name; die erste, wenn keine gewählt ist) und ein Stage dieser Rolle (standardmäßig
ihr erster). Die Wahl bleibt in der Sitzung der IDE und gilt für alles, was sie vom Schema verlangt: die Abfragen, die
Domäne, die Befehle. Eine Wahl liest den Baum des Schemas neu, so wie diese Rolle ihn sieht, und der Explorer zeigt sie
neben dem Schema (`crm.company · default`). Siehe [die View und die Rolle wählen](../schema/Roles.md) und
[Rollen](../data-gateway/Security.md#roles).

Die Befehle sind Symbole; der Mauszeiger darüber sagt, was jeder tut. Ein Befehl, den die Zugangsdaten nicht ausführen
können, ist deaktiviert.

| Befehl | Was er tut | Vor dem Ausführen |
| --- | --- | --- |
| **fetch** | vergleicht das Modell mit den Datenbanken des Stage | läuft sofort: `Keine Unterschiede: die Datenbanken entsprechen dem Modell` |
| **export** | die Daten des Stage, zum Herunterladen (`northwind-default.json`, **Herunterladen**) | läuft sofort |
| **export → data/** | die Daten des Stage, nach `data/` des Workspace | läuft sofort |
| **import…** | eine Exportdatei in den Stage | fragt nach der Datei, dann zeigt er die Zeilen, die er schreibt |
| **push…** | wendet das Modell auf die Datenbanken an (legt Tabellen an und ändert sie) | zeigt die Anweisungen, nach Quelle, und die, die Daten verlieren können (data-gateway 4.1.0) |
| **pull…** | übernimmt die Datenbanken ins Modell | zeigt, wie sich `lambdaORM.yaml` ändert |
| **drop…** | löscht die Tabellen des Stage | zeigt die Anweisungen; du gibst den Namen des Stage zur Bestätigung ein |
| **introspect…** | erstellt eine Entität aus einer Datendatei | fragt nach der Datei und der Entität, dann zeigt er, wie sich `lambdaORM.yaml` ändert |
| **incorporate…** | erstellt eine Entität aus einer Datendatei und importiert ihre Zeilen | fragt nach der Datei und der Entität, dann zeigt er die Änderung und die Zeilen |
| **build…** | erzeugt den Code der Domäne ([unten](#source-code)) | die Sprache und was erzeugt wird |
| **migrations** | die Historie der Migrations des Stage (data-gateway 4.1.0): Version, Quelle, angewendet oder rückgängig gemacht, wann und von wem; **hierher zurück** bei einer angewendeten Version führt **migrate** aus | läuft sofort |
| **migrate…** | kehrt zu einer Version zurück: das Rückgängigmachen jeder späteren Migration | zeigt die Anweisungen des Rückgängigmachens, nach Migration |
| **seed…** | fügt die Zeilen der Seed-Dateien des Stage ein, die noch nicht vorhanden sind (data-gateway 4.1.0) | zeigt seine Dateien |
| **test** | führt die Tests der Funktionen der Projekte der application aus (IDE 1.8.0): jede Funktion auf jedem Dialekt, **bestanden** oder **fehlgeschlagen** mit ihrem Fehler ([Anwendung](Application.md#tests)) | läuft sofort |
| **version** | die λORM-Versionen im Gateway | läuft sofort |

Um einen Befehl auszuführen, der vorher zeigt, was er tun wird:

1. Wähle den **Stage** (und die **View**, wenn die Zugangsdaten dort mehrere Rollen haben).
2. Klicke auf den Befehl (und wähle bei import, introspect und incorporate die Datei und **Ansehen, was er tut**).
3. Lies die Vorschau: die Anweisungen nach Quelle, die Änderung der `lambdaORM.yaml` (`+3 −0 Zeilen`) oder die Zeilen
   jeder Entität. Push und drop haben **weitermachen, wenn ein Befehl fehlschlägt (tryAllCan)**; drop fragt nach dem
   Namen des Stage. Wenn push oder migrate etwas ändern würde, das Daten verlieren kann, listet die Vorschau es auf und
   führt es erst aus, wenn **auch die Änderungen anwenden, die Daten verlieren können** angehakt ist.
4. **push ausführen** (rot) führt genau das aus; **Abbrechen** nicht.

Jeder Befehl läuft als Job: Sein Zustand (**läuft**, **fertig**, **fehlgeschlagen**) und sein Ergebnis erscheinen
darunter, und **Letzte Befehle** listet sie mit dem Stage, den Zugangsdaten und dem Zeitpunkt auf (ein Klick zeigt
einen erneut).

![Die Vorschau von push](images/ide-schema-push.png)

**Informationen** enthält **Name**, **Beschreibung** und **Version** des Schemas (die Schlüssel ganz oben in seiner
`lambdaORM.yaml`), mit **Bearbeiten** und, mit `schema.admin`, **Entfernen** ([unten](#new-schema-remove-a-schema)).

## Verlauf {#history}

Der **Verlauf** des Schema-Tabs (eingeklappt) listet seine Änderungen, die neuesten zuerst: **Wann**, **Wer** (die
Zugangsdaten und ihr Client: die IDE, die CLI, das Gateway) und **Was** (`schema set`, `ddl push`…). Ein Klick auf eine
Änderung zeigt ihre **Änderungen** (`+` hinzugefügt, `-` entfernt, `~` ersetzt), das Element **Vorher** und **Nachher**
und die DDL-Dateien, die ein push geschrieben hat. **Ältere Änderungen** liest weitere. Jede Entität hat ihren eigenen
in ihrem Tab **Verlauf** ([Entitäten](Entities.md#history)). Das Gateway speichert ihn seit data-gateway 4.1.0.

![Der Verlauf eines Schemas](images/ide-schema-history.png)

## Das YAML {#the-yaml}

**infrastructure → out → config** hat die `lambdaORM.yaml` des Schemas und die Datei jedes Projekts seiner application
(`projects/crm.yaml`, data-gateway 8.0). Die `lambdaORM.yaml` öffnet sich in einem Editor, der sie beim Tippen prüft
(`3 Fehler`, `2 Warnungen`, `Gültig`), mit den Vorschlägen ihres Schemas und, über einem Namen, seiner Hilfe
([Die Hilfe des Editors](Application.md#the-help-of-the-editor)); die Datei eines Projekts wird genauso bearbeitet. **Bearbeiten**, dann **Speichern** (Strg+S): `Gespeichert:
das Gateway lädt das Schema neu`; **Abbrechen** verwirft die Änderungen. Ein Schema mit Fehlern wird nicht gespeichert.
Die Geheimnisse werden nie angezeigt: Die Verbindungen stehen in den Variablen ([unten](#variables)).

Wenn jemand anderes eine neue Version gespeichert hat, während du bearbeitet hast, werden beide nebeneinander
angezeigt, **Im Gateway** und **Deine**, mit dem, der sie geändert hat, und wann: **Meine darüber speichern**, oder
**Die des Gateways übernehmen**.

![Das YAML des Schemas](images/ide-schema-yaml.png)

Seit IDE 1.9.0 füllt ein YAML-Editor den Tab bis zum unteren Rand des Fensters (ein einziges Scrollen, das des
Editors), mit einer Werkzeugleiste darüber:

| Schaltfläche | Tut |
| --- | --- |
| **Alles aufklappen**, **Alles zuklappen** | klappt alle Blöcke auf oder zu |
| **1** bis **5** | klappt bis zu dieser Ebene zu |
| **Rückgängig**, **Wiederholen** (Strg+Z, Strg+Y) | während er bearbeitet wird |
| **Suchen / ersetzen** (Strg+F) | nur suchen, wenn er schreibgeschützt ist |
| **Alles kopieren** | kopiert den ganzen Text |
| **Zeilennummern** | zeigt oder verbirgt sie |
| **Übersicht** | der ganze Text verkleinert rechts, wie die Übersicht eines Diagramms |
| **Zeilenumbruch** | bricht lange Zeilen um, oder nicht |
| **Formatieren** (Umschalt+Alt+F) | während er bearbeitet wird: schreibt ihn sauber, mit seinen Kommentaren |

## Formulare {#forms}

Jedes Element des Schemas hat sein eigenes Formular, in einem eigenen Tab: eine Entität, ein Enum, eine Quelle, ein
Mapping, ein Stage, eine View, eine Rolle. Es öffnet sich schreibgeschützt, mit **Bearbeiten** → **Speichern** oder
**Abbrechen**; **Umbenennen**; **Entfernen** (es sagt vorher, was es verwendet: `Customers wird verwendet von: …`);
**Hilfe**, das die Seite dieses Wikis über dieses Element öffnet, in der Sprache der IDE. Das **+** von **Entitäten**,
**Enums**, **Quellen**, **Mappings**, **Stages**, **Views** und den **Roles** einer View im Explorer öffnet ein neues
(`Neu in Entitäten`).
Speichern ändert nur dieses Element und behält die Kommentare der Datei. Hat jemand anderes das Element inzwischen
geändert, sagt das Formular wer und zeigt, was es jetzt enthält.

| Formular | Felder |
| --- | --- |
| **Entität** | extends, abstract, view, primaryKey, uniqueKey; dann die Tabs **Eigenschaften** (name, type, length, required, autoIncrement, default, enum, expressions), **Beziehungen** (name, type, from, entity, to, target, weak), **Indizes** (name, fields) und **Einschränkungen** (message, condition), jeder mit seiner Anzahl |
| **Enum** | zwei Tabs: **Config** (zuerst), sein YAML mit seiner Beschreibung, und **Liste (n)**, seine Beschreibung (ein Feld so breit wie das Formular) und dann seine Werte (name, value, description) |
| **Quelle** | dialect (PostgreSQL, MySQL, MariaDB, SqlServer, Oracle, MongoDB, SQLjs, Http, Grpc), mapping, connection: ein Formular je Dialekt, eine Variable (`${NORTHWIND_DB}`) oder ihr JSON, und **Testen** ([Sources](Sources.md#the-connection)) |
| **Mapping** | extends (ein Mapping, oder mehrere durch Kommas getrennt); der Name jeder Entität in der Datenbank |
| **Stage** | seine Quellen der Reihe nach, jede mit einer Bedingung: die erste, deren Bedingung wahr ist, nimmt die Anweisung; eine letzte ohne Bedingung nimmt den Rest |
| **View** | pii (mask, hash, exclude); ihre Entitäten und Eigenschaften ([unten](#views-and-roles)) |
| **Rolle** | extends (eine andere Rolle der View); was sie von jeder Entität und Eigenschaft liest und schreibt ([unten](#views-and-roles)) |

![Das Formular einer Entität](images/ide-schema-entity.png)

Die **Ausdrücke** einer Eigenschaft (`readExp`, `writeExp`, `readValue`, `writeValue`) und die **Bedingung** einer
Einschränkung werden unter ihrer Tabelle bearbeitet, jeweils in einem Editor mit den Eigenschaften der Entität und den
Funktionen als Vorschlägen ([Entitäten](Entities.md#properties)).

In einem Stage bearbeitet ✎ die Bedingung einer Quelle in einem eigenen Dialog: ein Ausdruck
(`entity.in(["Products","Orders"]) && read`) mit Vorschlägen (Strg+Leertaste), beim Tippen vom Gateway geprüft, und die
**Variablen des Satzes** zum Einfügen per Klick; **Übernehmen** behält ihn. ↑ und ↓ ändern die Reihenfolge der
Quellen, × entfernt eine, **Source hinzufügen** fügt eine hinzu.

![Ein Stage](images/ide-schema-stage.png)

**application** öffnet sich als YAML, schreibgeschützt bis **Bearbeiten**; ihre Projekte und deren Elemente, jedes mit
einem Formular, stehen im Baum ([Anwendung](Application.md)).

## Mappings {#mappings}

Ein Klick auf ein Mapping in **infrastructure → out → mappings** öffnet seine Ansicht, in drei Tabs, jeder mit seinem
Symbol:

- **Config** (der erste, und wo sie sich öffnet): das Mapping, wie die `lambdaORM.yaml` es hat, in YAML.
  **Bearbeiten** bearbeitet es direkt dort, und **Speichern** speichert es mit der gelesenen Version; sein Name bleibt
  (er wird im Baum umbenannt).
- **Liste (n)** (vor IDE 1.9.0 **Entitäten**): seine Entitäten, jede mit ihrer Tabelle und, aufgeklappt, ihre
  Eigenschaften mit ihren Spalten und ihrem Typ in der Datenbank; ein Filter (`Filtern: Entität, Tabelle,
  Eigenschaft, Spalte`).
- **Diagramm**: seine Tabellen; jede Box nennt die Entität und ihre Tabelle, jede Zeile die Eigenschaft und ihre Spalte.

Auf **Liste** und **Diagramm** öffnet **Bearbeiten** sein [Formular](#forms).

## Views und Rollen {#views-and-roles}

**infrastructure → in → views** listet die [Views](../schema/Views.md) des Schemas, jede mit ihren **Entitäten** (so wie die
View sie aufführt: ein Name, ein Muster mit `*`, `+ childs`, `· filter`) und ihren **Roles**
([Rollen](../schema/Roles.md)). Ein Klick auf den Namen einer View oder einer Rolle öffnet ihr Formular; ihr Chevron
klappt sie aus.

Seit IDE 1.9.0 haben das Formular einer View und das einer Rolle drei Tabs, jeder mit seinem Symbol, und öffnen
sich auf dem ersten: **Config**, **Liste (n)** (war **Entitäten (n)**) und **Diagramm**. **Bearbeiten** bearbeitet auf
dem Tab, auf dem es steht: das YAML, die Liste oder das Diagramm.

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
**Bearbeiten**; **Speichern** ändert nur diese View oder Rolle. Die `readExp` und `writeExp` einer Eigenschaft einer
Rolle brauchen λORM 5 (data-gateway 6.0).

## Das Diagramm eines Stage {#the-diagram-of-a-stage}

Das ◇ eines Stage im Explorer (**infrastructure → out → stages**) öffnet **Stage Name**: das **Data Gateway** und darunter jede Source des Stage in ihrer
Reihenfolge, mit ihrem Dialekt, ihrem Mapping und den Tabellen, die in ihr liegen (benannt nach ihrem Mapping), sowie
den Tabellen, deren Lesen oder Schreiben sie übernimmt, während sie in einer anderen Source liegen (ein Replikat zum
Lesen). Ein Klick auf den Pfeil einer Source zeigt darunter ihre Bedingung, in den Farben des Editors; eine Entität,
die keine Source nimmt, wird über der Zeichnung gemeldet.

Seine Leiste: die Werkzeuge **auswählen** und **verschieben**, der Zoom und **einpassen**, die **Übersicht**,
**Entität suchen** (mit Autovervollständigung; `*` und `+` filtern, wie in [Diagramme](Diagrams.md#in-a-diagram)),
**zeigen** (die Tabellen jeder Source oder nur den Namen jeder Source), das Gateway oben oder links, und **neu
anordnen**. Die Boxen werden dorthin gezogen, wo du sie haben willst (mehrere auf einmal ausgewählt). **Speichern**
bewahrt es so, wie es gelassen wurde, in der [Workbench](Projects.md) auf (beim ersten Mal fragt es nach einem Namen,
einer Beschreibung und einem Ordner; **Speichern unter…** macht eine Kopie); das ◇ seines Stage öffnet dann das
gespeicherte. Es braucht data-gateway 4.1.0 oder neuer.

![Das Diagramm eines Stage](images/ide-stage-diagram.png)

## Variablen (.env) {#variables}

**infrastructure → out → variablen (.env)**: die Variablen der `.env` des Workspace, jede **definiert** oder **nicht in
.env**, und wo sie verwendet wird. Ihre Werte werden nie angezeigt. Mit `infrastructure.write` **Neuer Wert** und **Setzen**,
**Entfernen**, und **Hinzufügen** einer neuen; eine Änderung lädt das Schema neu. Eine Variable kann auch aus der
Konfiguration oder der Umgebung des Gateways kommen.

![Variablen](images/ide-schema-variables.png)

## Zustand {#state}

**infrastructure → in → state → data** listet die Dateien von `data/` des Workspace (die dort gespeicherten Exporte, die Daten der
Stages): Jede öffnet sich schreibgeschützt, mit den Farben ihres Typs.

## Quellcode {#source-code}

**infrastructure → in → source code** listet den aus der Domäne erzeugten Code, einen Knoten für jeden Code in `src/`,
benannt nach seiner Sprache und, bei einem Build des Gateways, seinem Ordner (`TypeScript · node`); seine
Dateien öffnen sich schreibgeschützt. Jeder Knoten hat ⤓ **als .zip herunterladen**, ↻ **neu erzeugen** und 🗑
**löschen** (vorher gefragt: seine Dateien gehen, auch die von Hand geschriebenen Repositories).

**build** (das </> von **source code**, oder **build…** im Schema-Tab; mit `sourceCode.write`) fragt:

- die Sprache: `node`, der Code für den [Node.js-Client](../clients/node/index.md) (die anderen Sprachen: `dgw
  build -l`);
- **Was erzeugt wird**: das **Modell** (`-m`, neu geschrieben) und die **Repositories** (`-r`; ein vorhandenes bleibt),
  mindestens eines;
- dann **.zip herunterladen**, oder **In src/ des Workspace schreiben**, das die erstellten und aktualisierten Dateien
  auflistet.

## Neues Schema, ein Schema entfernen {#new-schema-remove-a-schema}

Mit `schema.admin` **Neues Schema** (im Kopf von **Schemas**): seine **Route** (`sales/v1`), **Name** und
**Beschreibung**, beginnend mit **einem leeren Schema** oder **einer Kopie von** einem anderen: `Schema sales/v1
erstellt: es startet gleich`. Ein Gateway, dessen Schema an der Wurzel (`/`) liegt, bedient nur dieses eine.

**Entfernen** in den **Informationen** eines Schemas (oder das 🗑 eines Schemas, das nicht gestartet ist) entfernt es,
nachdem seine Route eingegeben wurde: Sein Workspace kommt nach `.trash` des Volumes, nichts wird gelöscht, und seine
Tabs schließen sich.
