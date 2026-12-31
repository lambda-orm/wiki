# Data Gateway IDE

Die IDE des Data Gateway: verbinde dich mit deinen Gateways, durchsuche ihre Schemas, lies jede Entität als Formular,
schreibe Abfragen mit Autovervollständigung oder mit dem [Abfrage-Assistenten](QueryWizard.md), zeichne Diagramme und
verwalte die Schemas. Wie eine Datenbank-IDE verbindet sie sich mit Gateways, einem oder mehreren, jedes mit seinen
Zugangsdaten; ihre Schemas, Workspaces und das, was darin gespeichert ist, bleiben in den Gateways.

Nutze sie, um ein Schema zu erkunden, das du nicht kennst, um eine Abfrage auszuprobieren, bevor sie in deinen Code
kommt, um die Domäne als Diagramm zu zeigen und, mit Zugangsdaten zur Verwaltung, um das Schema zu ändern und auf die
Datenbanken anzuwenden.

Es gibt sie auf zwei Arten, dieselbe App und dieselbe Version:

- **Die Desktop-App** für Linux, Windows und macOS, [heruntergeladen](Download.md) und auf deinem Rechner ausgeführt:
  Sie verbindet sich von dort.
- **Die Web-IDE**, das Image [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide),
  neben den Gateways bereitgestellt und im Browser genutzt ([In einem Container](#in-a-container)).

Die aktuelle Version ist **1.51.0** ([Download](Download.md), [was neu
ist](https://github.com/lambda-orm/data-gateway/blob/main/packages/ide/CHANGELOG.md)). Sie arbeitet mit dem Data
Gateway (Image `flaviorita/data-gateway`); der [Assistent einer neuen Source](SourceWizard.md) und das Diagramm
eines Stage brauchen data-gateway ≥ 9.38.0.

![Der Abfrage-Assistent](images/ide-wizard.png)

## Die Seiten dieses Abschnitts {#the-pages-of-this-section}

| Seite | Was sie erklärt |
| --- | --- |
| [Herunterladen](Download.md) | die Desktop-App für jedes System und wie man sie installiert |
| [Erste Schritte](GettingStarted.md) | von der ersten Verbindung zu einer Abfrage, einer Abfrage des Assistenten und einem Diagramm, mit Northwind |
| [Verbindungen](Connections.md) | eine Verbindung zu einem Gateway, ihre Zugangsdaten und ihre Administration: Benutzer, Rollen, Sitzungen, wo der Zustand liegt, die Tools ihres MCP und ihre Endpoints |
| [Explorer](Explorer.md) | der Baum der Verbindungen und ihrer Schemas, sein Filter, die Tabs |
| [Dashboards](Dashboards.md) | die Verbindungen in einem Diagramm: ihre Schemas, Stages und Sources, und wer was darf: ihre Views, Rollen und Benutzer |
| [Entitäten](Entities.md) | die Ansicht einer Entität: Eigenschaften, Beziehungen, Schlüssel, Einschränkungen, ihre Zeilen, ihr Diagramm und ihr Verlauf |
| [Sources](Sources.md) | die Ansicht einer Source: ihre Verbindung (ein Formular je Dialekt, eine Variable oder JSON) und **Testen**, ihre Tabellen, das Diagramm ihrer Datenbank mit dem Modell verglichen, push, pull und drop nur auf ihr |
| [Neue Source](SourceWizard.md) | der Assistent, der eine Source hinzufügt: aus einem bekannten Produkt, jeder anderen Datenbank oder einer REST-API, mit der Wahl ihrer Entitäten und Eigenschaften |
| [Abfragen](Queries.md) | der Abfrage-Editor, seine Vorschläge, Daten und Optionen, seine Aktionen, das Ergebnis und wie viele Zeilen es zeigt, sein Plan, sein Trace, große Ergebnisse, in Datei(en) speichern, der Verlauf |
| [Abfrage-Assistent](QueryWizard.md) | eine Abfrage, aus einem Diagramm geschrieben, Tabelle für Tabelle: Felder und Bezeichnungen, Spalten, Filter und Reihenfolge jeder Tabelle, die Seite |
| [Diagramme](Diagrams.md) | die Diagramme der Domäne: gespeichert, bearbeitet, rückgängig gemacht, gefiltert, die Felder und Beziehungen jeder Box, die Beschreibungen, exportiert |
| [Anwendung](Application.md) | die Projekte der application: ihre Abfragen, Scripts, Listener, Tasks und Funktionen, ihre Formulare, Tests und Namen, die Hilfe der Editoren |
| [Workbench](Projects.md) | Projekte, Ordner, gespeicherte Abfragen, Skripte, Diagramme und Panels; wo sie aufbewahrt werden, Export und Import |
| [Leistungstests](PerformanceTests.md) | Tests, die gespeicherte Abfragen und Skripte ausführen, viele gleichzeitig, mit ihren Grenzwerten, live und mit ihren Berichten |
| [Verwaltung](Administration.md) | die Schemas, aus der IDE bearbeitet: ihre Tabs, YAML und Formulare, Stages und ihre Befehle, Mappings, Views und Rollen, Variablen, Code, Verlauf, neue Schemas |
| [Bereitstellen](Deploying.md) | die Web-IDE in einem Container, ihre Ziele, wo sie läuft und wie sie ein Gateway erreicht |
| [In deiner eigenen Anwendung](Embedding.md) | die Komponenten von `@lambdaorm/ui` in einer React-Anwendung |

## Das Fenster {#the-window}

| Teil | Wo | Was er enthält |
| --- | --- | --- |
| [**Die Leiste**](#the-bar) | oben, über allem | das Menü der App, was erstellt, was mit dem aktiven Tab getan wird, die Suche und die Hilfe |
| **Der Explorer** | links | die Verbindungen und für jede ihre Administration und ihre Schemas: application, domain, infrastructure und workbench ([Explorer](Explorer.md)) |
| **Die Tabs** | rechts | Abfragen, Entitäten, Diagramme, Schemas, Verbindungen und Einstellungen nebeneinander; mehrere Verbindungen gleichzeitig |

**Informationen ist der erste Tab von allem**, was sich öffnet: der Name, die Beschreibung und was man über ein Schema,
eine Entität, eine Source, eine Abfrage, ein Diagramm… wissen sollte. Die Tabs danach sind das, was es ist (seine
**Abfrage**, sein **Diagramm**, seine **Eigenschaften**), und **Aktionen**, wo es welche gibt, ist das, was darauf
ausgeführt werden kann.

### Die Leiste {#the-bar}

Eine Leiste für das ganze Fenster. Ihre Schaltflächen sind immer an derselben Stelle und wirken auf den **aktiven Tab**;
die, die für ihn nicht gelten, sind deaktiviert. Passen sie nicht, nimmt sie eine zweite Zeile.

![Das + der Leiste](images/ide-create-menu.png)

| Von links nach rechts | Was es tut |
| --- | --- |
| **λORM Data Gateway ▾** | das Menü der App: **Einstellungen**, **Wiki** (diese Dokumentation, in der Sprache der IDE), **Aktualisieren** und **Über** |
| ◫ | zeigt oder verbirgt den Explorer |
| **+** | erstellt: eine Verbindung, ein Schema und, im Schema des aktiven Tabs, alles aus seiner Administration, application, domain, infrastructure und workbench. Es ist nur da, was die Zugangsdaten schreiben dürfen |
| **Dashboards** | die [Dashboards](Dashboards.md) der Verbindungen: **Übersicht** und **Rollen** |
| bearbeiten, speichern (Strg+S), speichern unter…, alles speichern, abbrechen, umbenennen, löschen | von dem, was der Tab zeigt: eine Abfrage, ein Diagramm, ein Element des Schemas, ein Benutzer… |
| rückgängig, wiederholen | von dem, was bearbeitet wird |
| kopieren, formatieren, Assistent | bei einer Abfrage |
| **Ansicht** (das Auge) | wie das, was der Tab zeigt, zu sehen ist: eine Liste als Raster oder als Karten, die Details und die Anordnung eines Diagramms, die Form eines Ergebnisses |
| **Importieren**, **Exportieren** | was der Tab aufnehmen kann oder als was er gespeichert werden kann: das YAML eines Elements, ein Text, ein Diagramm als Bild, ein Ergebnis, die Zeilen einer Entität, die workbench der Schemas |
| die Werkzeuge eines Diagramms | auswählen, verschieben, Zoom, filtern… ([Diagramme](Diagrams.md#in-a-diagram)) |
| **das Suchfeld** | sucht in dem, was der Tab zeigt: in den Entitäten eines Diagramms, den Zeilen einer Liste oder dem Text einer Abfrage, eines Skripts oder eines YAML (Enter und Umschalt+Enter gehen durch die Treffer) |
| **Hilfe** (?) | die Seiten dieses Wikis über das, was der Tab zeigt: wie es in der IDE geht, und was es in λORM ist |

**Alles speichern** speichert die Tabs mit Änderungen, einen nach dem anderen. Einer, der fehlschlägt, behält seine
Änderungen und wird genannt; bei einem, der noch keinen Namen hat, wird am Ende danach gefragt.

![Das Menü der App](images/ide-app-menu.png)

**Einstellungen** öffnet sich in einem Tab:

- **Sprache:** English, Español, Português, Français, Italiano, Deutsch, Nederlands, Català, Galego, Euskara. Beim
  ersten Mal die Sprache des Browsers.
- **Regionales Format:** die Kultur der Zahlen und Daten der Ergebnisse (en-US, es-AR, pt-BR, de-DE…), mit einem
  Beispiel.
- **Design:** System (hell oder dunkel wie das System), Hell, Dunkel, Dracula, Night, Nord, Solarized Light, Solarized
  Dark, Monokai, High Contrast, jedes mit einer Vorschau seiner Farben.

Der Browser (oder die Desktop-App) merkt sie sich.

![Einstellungen](images/ide-preferences.png)

![Dunkel, auf Spanisch](images/ide-dark-es.png)

**Aktualisieren** sagt, ob eine neuere Version erschienen ist. Die Desktop-App sucht sie wie **Help → Check for
updates** ([Herunterladen](Download.md#installing-it)); die Web-IDE kann sich nicht selbst aktualisieren, also zeigt
sie die neue Version und den Befehl, der ihr Image holt (`docker pull flaviorita/data-gateway-ide:<version>`), mit dem,
was neu ist. **Über** zeigt die Version, wie sie läuft (Web, oder Desktop und ihr System), die Version von
`@lambdaorm/ui`, die Lizenz und die Links zu ihrem Quellcode und zu diesem Wiki.

Wird die Web-IDE aktualisiert, während eine Seite offen ist, meldet die Seite, dass eine neue Version da ist, mit
**Neu laden**: Was gespeichert ist, bleibt.

## Wohin sie sich verbindet {#where-it-connects}

Die IDE verbindet sich mit dem Port `management` jedes Gateways ([Transporte](../data-gateway/Transports.md#management)),
mit einer [Sitzung](Connections.md#sessions), die mit deinen Zugangsdaten geöffnet wird. Die Desktop-App verbindet sich
von deinem Rechner aus: Für ein Gateway, das nicht darauf läuft, erreichen ein VPN, ein SSH-Tunnel oder ein
`kubectl port-forward` sein `management`, ohne es zu veröffentlichen ([Wo die IDE läuft](Deploying.md#where-the-ide-runs)).

Was sie tun kann, hängt von den Berechtigungen der Zugangsdaten ab: Lesen braucht `read`; Speichern im Workspace
`workbench.write`; Verwalten die Berechtigungen jedes Abschnitts des Schemas (`config.read`, `domain.write`…) und die
anderen ([Verwaltung](Administration.md), [Verbindungen → Rollen](Connections.md#roles)). Was die Zugangsdaten nicht können, wird nicht angezeigt oder erscheint
deaktiviert, mit dem Grund.

## In einem Container {#in-a-container}

Für eine Web-IDE, die ein Team gemeinsam nutzt, neben den Gateways, mit `management` nur in ihrem internen Netzwerk:

```sh
docker run -p 127.0.0.1:8090:8080 -e DATA_GATEWAY_IDE_TARGETS='http://data-gateway:9090' flaviorita/data-gateway-ide
```

Siehe [Bereitstellen](Deploying.md).
