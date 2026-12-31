# Verbindungen

Eine Verbindung ist ein Gateway, mit dem die IDE arbeitet: die Adresse seines Ports `management` und Zugangsdaten. Die
IDE hat weder Login noch Startseite: Sie behält ihre Verbindungen und öffnet sich beim ersten Mal mit einer **Neuen
Verbindung**. Mehrere Verbindungen können gleichzeitig offen sein, jede ein Baum des [Explorers](Explorer.md): ihre **Administration** (was ihre Zugangsdaten vom Gateway
verwalten dürfen) und ihre **Schemas**, mit ihren Tabs nebeneinander.

Lege eine Verbindung pro Gateway und Zugangsdaten an, die du nutzt: eine lokale, die einer Testumgebung, dasselbe
Gateway mit Zugangsdaten, die nur lesen, und mit anderen, die verwalten.

## Eine neue Verbindung {#a-new-connection}

Das **+** der [Leiste](index.md#the-bar) → **Neue Verbindung** öffnet einen Tab mit seinen Schritten. Zu jedem kann man zurückgehen, und der letzte speichert die Verbindung:

| Schritt | Was er abfragt |
| --- | --- |
| **Gateway** | seinen Namen und die Adresse seines `management` |
| **Zugang** | die Zugangsdaten. **Testen** sagt, wer man ist: `Verbunden als admin · data-gateway 9.52.2`, oder warum es nicht ging |
| **Vault** | wo das Gateway [die Werte seiner Variablen sucht](../data-gateway/Configuration.md#vault) |
| **Konfigurations-Repository** | wo seine [Konfiguration aufbewahrt wird](../data-gateway/Configuration.md#repository) |
| **Variablen** | die der Konfiguration und der Schemas, wo jede ihren Wert hat, und die ohne Wert |
| **Zusammenfassung** | alles zusammen, mit dem Zustand seiner Schemas. **Verbindung hinzufügen** speichert sie und öffnet ihre Seite |

**Vault**, **Konfigurations-Repository** und **Variablen** sind Einstellungen des Gateways, nicht der Verbindung: Was dort gespeichert wird, bleibt in ihm. Sie sind für
Zugangsdaten mit der Aktion [`settings`](Administration.md#settings); ohne sie geht der Assistent vom Zugang zur Zusammenfassung und sagt es.

!!! note "Noch nicht verfügbar"
    Der Vault und die anderen Arten von Repository als Git brauchen ein Gateway nach 9.52.2, das noch nicht veröffentlicht ist.

Die ersten beiden Schritte fragen ab:

| Feld | Was es ist |
| --- | --- |
| **Name** | wie die Verbindung angezeigt wird (`local`, `production`…) |
| **Protokoll** | `REST · http` oder `REST · https` |
| **Management-Adresse** | `host:port/base path` des `management` des Gateways, **so wie der Server der IDE es erreicht**: `data-gateway:9090` für eine Web-IDE im selben Compose, `localhost:9090` für die Desktop-App auf dem Rechner des Gateways |
| **Authentifizierung** | **API-Schlüssel** (sein **Header**, standardmäßig `X-Api-Key`, und sein **Schlüssel**), **Bearer-Token (JWT)** (sein **Token**: ein Schlüssel des Gateways oder das [Token eines Identitätsanbieters](../data-gateway/Security.md#jwt); wenn es abläuft, sagt die Verbindung es und fragt nach einem neuen), **Basic (Benutzer und Passwort)**, **OpenID Connect (Anmeldung)** (sein **Aussteller**, **Client-ID** und **Scopes**; siehe unten) oder **Keine** |
| **Schlüssel in diesem Browser merken** | mit der Verbindung aufbewahrt; sonst nur in diesem Tab des Browsers, und nach dem Schließen erneut abgefragt |
| **Andere URLs seiner Transporte** (eingeklappt) | die **REST-URL**, **WebSocket-URL** und **MCP-URL**, nur wenn die IDE sie nicht an den Ports erreicht, die das Gateway nennt (ein Proxy davor, ein anderes Netzwerk) |

**OpenID Connect (Anmeldung)**: Die Seite der Connection hat **Anmelden**, das die Anmeldung des Identitätsanbieters
öffnet (im Browser ein eigenes Fenster; in der Desktop-App der Browser des Systems, der zur App zurückkehrt); das Token
bleibt in diesem Tab und wird vor Ablauf erneuert; **Abmelden** beendet auch die Sitzung des Anbieters. Der Anbieter
braucht einen öffentlichen Client mit PKCE, dessen Redirect-URIs die IDE annehmen (`…/oidc-callback.html` der IDE und
`http://127.0.0.1:*` für die Desktop-App); der Server der IDE erreicht ihn, daher gehört sein Origin in
`DATA_GATEWAY_IDE_TARGETS` ([Bereitstellung](Deploying.md)).

**Anzeigen** zeigt den eingegebenen Schlüssel. Zugangsdaten, die nicht hineinkommen, lassen sich trotzdem hinzufügen (**Ohne Test hinzufügen**), für ein Gateway, das noch nicht läuft.

![Neue Verbindung](images/ide-new-connection.png)

![Der Zugang einer neuen Verbindung](images/ide-connection-access.png)

![Der Vault eines Gateways](images/ide-connection-vault.png)

![Die Variablen](images/ide-connection-variables.png)

![Die Zusammenfassung](images/ide-connection-summary.png)

Die Verbindung bleibt im Browser (in der Desktop-App in deren Daten); ihre Schemas, Workspaces und das, was darin
gespeichert ist, liegen im Gateway.

## Ihre Zeile im Explorer {#its-row-in-the-explorer}

| Element | Was es tut |
| --- | --- |
| ▸ | klappt ihre Schemas ein und aus |
| ihr Name und ihre Adresse | öffnen ihre Seite |
| ⟳ **Aktualisieren** | liest neu, was sich anderswo geändert hat: ihre Schemas, deren Domänen und das Gespeicherte |
| ⚠ anstelle ihres Symbols | es gibt etwas zu sehen: der Mauszeiger darüber sagt was |

Die Probleme, die sie meldet, in Rot unter ihrem Namen:

- **Schlüssel fehlt: Verbindung öffnen, um ihn einzugeben** — der Schlüssel wurde nicht gemerkt und der Tab des
  Browsers wurde geschlossen.
- **Die Anmeldedaten sind nicht gültig.**
- **Der IDE-Server erreicht das data-gateway nicht** — seine Adresse, oder sein `management` ist nicht offen; der
  Grund folgt (ein nicht erlaubtes Ziel: [Bereitstellen](Deploying.md#its-targets)).
- **Die Sitzung ist beendet: …** — widerrufen ([unten](#sessions)).
- **Die Sitzung läuft in 2 Minuten ab: speichere, was du bearbeitest.**

## Ihre Seite {#its-page}

Ein Klick auf ihren Namen öffnet **Verbindung: Name**:

- **Das Formular** oben, mit **Speichern** (unverändert gespeichert verbindet es erneut, nach einem Widerruf) und
  **Entfernen**, das vorher fragt und sie nur aus der IDE entfernt: im Gateway wird nichts entfernt, und ihre Tabs
  schließen sich.
- **Wer ich hier bin** (`GET /admin/me`): der Benutzer der Zugangsdaten (und wie er hereinkam), sein Kontext und
  seine **Rollen der Administration**; dann, pro Schema, die **Sicht.Rolle**, mit der er arbeitet (`crm.company`,
  *Sicht crm, Rolle company*, und seine anderen Rollen dort), die **Stage in Verwendung**, seine **Stages** und
  seine **Aktionen**. Sicht.Rolle und Stage sind die im [Tab des Schemas](Administration.md#the-schema-tab)
  gewählten (sonst seine erste Rolle, nach Name, und der erste Stage dieser Rolle). Eine Rolle, die das Gateway
  nicht hat, sagt *unbekannt: gibt nichts*.

## Ihre Administration {#administration}

Im Explorer hat jede Verbindung den Knoten **Administration** über ihren **Schemas**, mit dem, was ihre
Zugangsdaten verwalten dürfen; was eine fehlende Berechtigung braucht, wird nicht gezeigt:

```text
northwind  http://data-gateway:9090
├─ Administration
│  ├─ Einstellungen            ihre Tabs, je nach Berechtigung: Informationen · Config · Repository · Persistenz · Aktionen
│  ├─ Sicherheit               wer hereinkommt und was er tun darf
│  │  ├─ Benutzer              (roles)        jeder Benutzer ein Knoten
│  │  ├─ Rollen                (roles)        die Rollen der Administration, jede ein Knoten
│  │  ├─ Rollen nach Schema    (roles)        jedes Schema: seine Rollen von λORM, mit dem, was das Gateway ihnen hinzufügt
│  │  ├─ Berechtigungen        (roles)        die vorhandenen Aktionen, wer sie hat und die Tools, die sie zeigen
│  │  ├─ Authentifizierung     (roles)        wie man hereinkommt
│  │  ├─ Sitzungen             wer verbunden ist
│  │  └─ Variablen             (settings)     woher jede ihren Wert hat
│  ├─ Storages                 (settings)     wo es Dateien ablegt, jeder Storage ein Knoten
│  ├─ Schnittstellen           wie es von außen verwendet wird
│  │  ├─ Endpoints             HTTP · HTTP SSE · WebSocket · MCP HTTP
│  │  └─ KI
│  │     └─ MCP                Tools · Resources · Prompts
│  ├─ Observability            (observability)   Metriken · Logs · Traces (wenn das Gateway es hat)
│  └─ Wartende Schreibvorgänge (wenn das Gateway es hat)
└─ Schemas
   └─ northwind
```

Ein Klick auf den Namen eines Knotens mit einer Seite öffnet sie; sein Chevron klappt ihn aus. Seine Seiten
funktionieren mit der [Leiste](index.md#the-bar) wie alles andere: **Bearbeiten**, **Speichern**, **Abbrechen**,
**Löschen**, **Zurück zur Konfiguration**, neu lesen, und das Suchfeld, um eine Liste zu filtern. **Neuer Benutzer**,
**Neuer API-Schlüssel**, **Neue Rolle der Administration** und **Neue Rolle in** einem Schema sind im **+**.

Die Benutzer, die Authentifizierung und die Autorisierung brauchen `roles` (und data-gateway ≥ 9.14); eine Änderung
gilt sofort, und niemand gibt eine Rolle oder Aktion, die er nicht hat. Was aus der Konfiguration des Gateways kommt und hier
geändert wird, bleibt in seinem Zustand und hat Vorrang vor der Konfiguration; **Zurück zur Konfiguration** macht
es rückgängig. Jede Seite hat **Seine Änderungen**: wer was wann geändert hat. Siehe
[Sicherheit](../data-gateway/Security.md).

### Benutzer {#users}

**Sicherheit › Benutzer** listet die Benutzer des Gateways: **Benutzer**, **Rollen**, **Passwort** und wie viele
**API-Schlüssel**, und ob jeder *der Konfiguration* oder *der Administration* ist. Die mit **Der KI-Agenten (das
Gateway)** markierten (`agent-analyst`, `agent-developer`…) kommen mit dem Gateway für die
[KI-Agenten](../ai/Roles.md), ohne Schlüssel, bis einer erstellt wird. Jeder Benutzer ist ein eigener Knoten:

![Die Benutzer](images/ide-users.png)

- **Seine Rollen in jedem Schema**: pro Schema seine Rollen von λORM (`view.role`), oder *keine Rolle: nichts in
  diesem Schema*. Beim Bearbeiten hat jedes Schema einen Haken für jede seiner Rollen von λORM und für die Platzhalter:
  `*` (jede View und jede Rolle des Schemas, auch `default.owner`) und `<view>.*` (jede Rolle dieser View). Mit
  mehreren arbeitet er mit der ersten nach Name, außer er wählt im Tab des Schemas eine andere.
- **Rollen der Administration**: ein Haken für jede.
- **Kontext**: eine pro Zeile, `variable: value` (was die `readExp` und `writeExp` seiner Rollen lesen).
- **Neues Passwort** (oder **Ohne Passwort**), die **API-Schlüssel**, die er behält, und **Warum (optional)**.
- **Schlüssel erstellen** (oder **+** → **Neuer API-Schlüssel**, das nach dem Benutzer fragt): ein Name, und sein
  Wert, nur einmal gezeigt: kopiere ihn.

Ein Token eines Identitätsanbieters bringt seinen Benutzer und seine Rollen in seinen Claims mit: Sein Benutzer muss
nicht hier sein. Siehe [Benutzer](../data-gateway/Security.md#users).

### Rollen {#roles}

Was jeder tun darf, steht in drei Knoten von **Sicherheit**:

- **Rollen**: die **Rollen der Administration**, eine Rolle pro Zeile und eine Aktion des Gateways pro Spalte
  (`roles`, `observability`, `persist`, `schema.admin`, `session.admin`, `settings`). Jede Rolle ist ein
  Knoten, mit einem Kästchen pro Aktion. Sie geben nichts in den Daten eines Schemas.
- **Rollen nach Schema**: ein Knoten pro Schema, mit seinen Rollen. Seine Seite listet pro Rolle von λORM
  (`view.role`, oder eine View für jede ihrer Rollen ohne Eintrag), was das Gateway ihr hinzufügt: ihre **Stages**,
  ihre **Aktionen** und ihre **Höchstens Zeilen**; `default` (`default.owner`) hat alles und kann nicht geändert
  werden. **Rollen von λORM ohne Eintrag** arbeiten im Stage des Schemas, ohne Aktionen; ein Klick auf eine öffnet
  sie, und ihr **Bearbeiten** gibt ihr einen Eintrag. Die Seite einer Rolle: ihre **Stages** (Haken; `alle Stages
  (*)`; keiner: der Stage des Schemas), ihre **Aktionen** (je ein Haken; der Mauszeiger darüber sagt, was sie
  erlaubt: [die Berechtigungen der Verwaltung](Administration.md)), **Höchstens Zeilen**, *Seine Schreibvorgänge
  warten, bis eine Person sie genehmigt* und **Warum (optional)**. Was die Rolle liest und schreibt, steht in der
  `lambdaORM.yaml` des Schemas ([Rollen](../schema/Roles.md)) und wird in ihrer View bearbeitet. Unter den Aktionen
  lässt `metadata.read` (data-gateway ≥ 9.11) die Rolle die ganzen Metadaten einer Abfrage in ihrem [Plan](Plan.md)
  sehen: die Quellen und Mappings, die sie berührt, die Ausdrücke, die jedes Feld lesen und schreiben, und die
  Filter und Masken ihrer View.
- **Berechtigungen**: die vorhandenen Aktionen, **Des Gateways (Rollen der Administration)**, jede mit dem, was sie
  tut, und den **Rollen, die sie haben**, und **Eines Schemas (Rollen eines Schemas)**; neben jeder die Tools des
  MCP, die sie zeigt. Dann eine Tabelle mit allen Tools: ihr Server, die Berechtigungen, die sie zeigen, und was
  die Konfiguration außerdem sagen muss (✎ markiert die, die schreiben).

### Authentifizierung {#access}

**Sicherheit › Authentifizierung**: wie man hereinkommt, wie die Konfiguration es sagt (`GET /admin/access`): nach
**Wo** (*überall*, ein Transport, ein Schema) jede **Methode** und ihre **Anmeldedaten** (die Benutzer, oder bei `jwt`
ihr Aussteller und die Claims ihres Benutzers und ihrer Rollen) mit ihrem **Kontext**. Nie ein Geheimnis: Die
Schlüssel und die Passwörter gehören den Benutzern.

### Persistenz {#persist}

Der Tab **Persistenz** von **Einstellungen** (mit `roles` oder `persist`): wo das Gateway seine Administration hält
(die Sitzungen, die Rollen, seine Observability, die wartenden Schreibvorgänge und die Änderungen von allem): seine Datenbank oder Datei, wer sie liest und schreibt, wer es sagt
(*state.source der Konfiguration*, *standardmäßig: das SQLite des Volumes*, *die Administration*), wie oft die Replikas
sie neu lesen, ob sie Pflicht ist und ob sie jetzt lesbar ist.

- **Mapping:** das `lambdaORM.yaml` der Administration, in Monaco: Entitäten, Mapping und Quelle des Zustands, wie λORM
  sie benutzt. Mit `persist` lässt sich sein Mapping bearbeiten (die Tabelle jeder Entität und ihre Spalten):
  **Mapping speichern** kopiert den Zustand in die neuen Tabellen, und das Gateway startet neu.
- **Verbindung** (mit `persist`): **Jetzt**, die aktuelle Datenbank, und **Eine andere Datenbank**: **Zustand kopieren
  und umziehen** kopiert ihn mit λORM dorthin, und das Gateway startet damit neu (offene Verbindungen verbinden sich
  neu); **Zurück zur Konfiguration** macht es rückgängig. Siehe [wo der Zustand liegt](../data-gateway/Admin.md#persist).

### Die Tools ihres MCP {#mcp}

**Schnittstellen › KI › MCP** zeigt, was ein [KI-Agent](../ai/index.md) vom Gateway bekommt. Es hat einen Knoten für jedes MCP: **Administration**, das des
`management`, und eines pro Schema. Jeder klappt auf in seine **Verbindung** (seine URLs und die Konfiguration eines Clients), **Tools**, **Resources** und **Prompts**. Das sind Listen,
als Raster oder als Karten (**Ansicht**), die das Suchfeld filtert.

![Die Tools eines MCP](images/ide-mcp-tools.png)

- **Tools:** jedes sagt, ob es liest, ändert oder zerstören kann. Geöffnet hat es seine **Definition** (seine
  Eingabe- und Ausgabeschemas), seinen **Request** (die Argumente, in YAML oder JSON, mit seinen **Beispielen** als
  Ausgangspunkt) und seine **Response**. **Ausführen** führt es mit deinen Zugangsdaten aus, sobald der Request dem
  entspricht, was das Tool erwartet.
- **Resources:** was ein Agent lesen kann: die Domäne, jede Entität, die Leitfäden und die Seiten der Dokumentation.
  Geöffnet ihr Inhalt; eine mit Parametern fragt zuerst danach.
- **Prompts:** die des MCP eines Schemas (`start`, `ask`, `from-sql`…). Mit ausgefüllten Argumenten zeigt **Holen** die
  Nachrichten so, wie der Agent sie bekommt.

![Ein Tool, ausgeführt](images/ide-mcp-tool.png)

### Die Endpoints {#tools}

**Schnittstellen › Endpoints**: wo ein Client das Gateway erreicht, eine Seite für jeden Transport (**HTTP**, **HTTP SSE**,
**WebSocket**, **MCP HTTP**, **MCP HTTP SSE**). Die IDE erfährt sie vom Gateway (`GET /transports` seines `management`) oder aus
**Andere URLs seiner Transporte**; einer, der nicht angeboten wird, sagt es.

![Der Endpoint von HTTP](images/ide-endpoint-http.png)

![Der WebSocket, in einem Tab geöffnet](images/ide-endpoint-websocket.png)

![Das MCP eines Schemas, in einem Tab geöffnet](images/ide-endpoint-mcp.png)

- **Verbindung:** seine URL, wie man sich authentifiziert, die Schemas, die diese Zugangsdaten nutzen dürfen, und ein
  Beispiel zum Kopieren. Bei MCP die Konfiguration eines Clients.
- **Definition:** das OpenAPI-Dokument von **HTTP** und **HTTP SSE**, jede Methode mit **Try it out**; das AsyncAPI-Dokument von
  **WebSocket**: seine Server, seine Operationen und deren Nachrichten.
- **In der IDE öffnen** öffnet ihn in einem Tab zum Ausprobieren, mit den Zugangsdaten der Verbindung: Swagger von **HTTP** und **HTTP SSE**, die Methoden des
  **WebSocket** und die Tools, Resources und Prompts von **MCP HTTP** und **MCP HTTP SSE**, jeder über seinen eigenen Transport. Der Filter, **Ansicht**, **Ausführen** und
  **Leeren** sind die der Leiste.
- **Im Browser öffnen** öffnet dieselbe Seite, [die das Gateway ausliefert](../data-gateway/Transports.md#pages), in einem Tab des Browsers. Sie braucht ein Gateway ≥ 9.52.0 und
  dessen [`publicUrl`](../data-gateway/Transports.md#pages), wenn der Browser es nicht unter dem Host der Verbindung erreicht.

### Observability {#observability}

!!! note "Noch nicht verfügbar"
    Das Gateway lässt die Observability noch nicht aus der Administration lesen oder ändern, deshalb stehen ihre Seiten
    nicht im Baum (IDE ≥ 1.38.1; eine frühere zeigt sie, und sie sagen `not implemented`). Die Metriken, die Logs und
    die Traces selbst funktionieren: Sie werden im Gateway konfiguriert, mit den Variablen `OTEL_*` oder seinem
    Abschnitt `observability` ([Betrieb](../data-gateway/Operations.md#opentelemetry)).

Mit `observability` sind drei Seiten dafür gedacht, zu zeigen und zu ändern, was das Gateway sendet und wohin:
**Metriken**, **Logs** und **Traces**.

### Wartende Schreibvorgänge {#approvals}

!!! note "Noch nicht verfügbar"
    Das Gateway hat noch keine Freigaben, deshalb steht diese Seite nicht im Baum (IDE ≥ 1.38.1).

Mit `approve` ist diese Seite dafür gedacht, die [Schreibvorgänge von Agenten, die auf eine Person
warten](../data-gateway/Security.md#approvals), aufzulisten, um jeden zu **Genehmigen** oder **Ablehnen**.

### Sitzungen {#sessions}

Verbinden meldet sich beim `management` des Gateways an ([Sitzungen](../data-gateway/Transports.md#sessions)): Die IDE
behält das Token in diesem Tab des Browsers, und jede Anfrage trägt es, nie den Schlüssel.

- Wenn die Sitzung **abläuft** (30 Minuten ohne Aktivität, oder 12 Stunden) und der Schlüssel zur Hand ist, öffnet die
  IDE von selbst eine neue; ohne ihn fragt sie nach dem Schlüssel.
- Wenn sie **widerrufen** wird, sagt die IDE, wer sie widerrufen hat, und verbindet sich nicht von selbst wieder, auch
  nicht mit gemerktem Schlüssel: Die Verbindung erneut zu speichern verbindet sie.
- Die IDE hält den WebSocket der Ereignisse des Gateways offen: Die Sitzung erscheint als *verbunden* (ein grüner ●),
  und ein Schema, das sich ändert, oder etwas, das jemand anderes gespeichert hat, erscheint sofort. Eine Änderung aus
  einer anderen Sitzung (eine andere Person, eine andere IDE, die CLI über das Gateway) wird unter der Verbindung
  angekündigt, `modeler hat Orders in / geändert`, mit **Aktualisieren**.

**Sicherheit › Sitzungen** zeigt, wer verbunden ist, in zwei Tabs. Ein Schalter behält nur die **Verbundenen** oder
**Alle**, und das Suchfeld filtert nach Benutzer, Client, Adresse oder Aktivität.

- **Meine Sitzungen (n):** die deiner Zugangsdaten, diese markiert (**diese**).
- **Nach Benutzer (n)** (`session.admin`): die von allen, jeder Benutzer mit seinen Rollen.

Für jeden Benutzer zwei Listen:

- **Sitzungen:** die der IDE, jede mit ihrem Client, was sie gerade ansieht (ihr Schema und ihr aktiver Tab), ihrer
  Adresse, ihrer letzten Aktivität und wann sie abläuft. **×** schließt eine; das Symbol der Leiste schließt alle
  anderen und fragt vorher. Eine eines anderen Benutzers zu schließen widerruft sie.
- **Client-Verbindungen:** jeder Client, der sich mit seinen Zugangsdaten verbindet (REST, WebSocket, MCP: auch die
  [KI-Agenten](../ai/Sessions.md)), mit seinem Transport, seinem Schlüssel und dem, was er zuletzt aufgerufen hat. Sie
  lassen sich nicht schließen: Sie bringen ihren Schlüssel bei jeder Anfrage mit; entferne den Schlüssel, um eine zu
  trennen.

![Sitzungen](images/ide-connection-sessions.png)
