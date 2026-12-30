# KI

Fragen Sie Ihre Daten in Ihren eigenen Worten, und lassen Sie einen KI-Agenten die Antwort finden, **ohne ihm die Datenbank
zu geben**. Der Agent verbindet sich mit einem Schlüssel mit dem Data Gateway, und das Gateway entscheidet, welche Daten er
erreicht.

> **Sie:** Welche deaktivierten Benutzer haben noch die Rolle billing-admin?
>
> **Der Agent:** Einer: `bruno` (`b****@example.com`).

![Der Weg einer Frage: Ein Mensch fragt, der Agent schreibt eine Abfrage, das Gateway prüft View und Rolle und maskiert, die Datenbank antwortet, und nur die erlaubten Zeilen kommen zurück](images/ai-journey.svg)

Es ist ein echter Fall, mit seinen Dateien zum Ausprobieren: [ein Agent auf Keycloak](Keycloak.md).

## Warum den Agenten nicht mit der Datenbank verbinden {#why}

| | Der Agent mit SQL auf der Datenbank | Der Agent mit dem Data Gateway |
| --- | --- | --- |
| **Was er hat** | Benutzer und Passwort der Datenbank | einen Schlüssel des Gateways, den Sie abschalten können |
| **Was er kennt** | Tabellen und Spalten mit ihren technischen Namen | Ihre Domäne: Kunden, Bestellungen, ihre Beziehungen und Beschreibungen |
| **Wer die Grenzen setzt** | die Rechte jeder einzelnen Datenbank | eine View und eine Rolle, dieselben für alle Datenbanken |
| **Personenbezogene Daten** | so, wie sie sind, außer jede Datenbank maskiert sie | in der Antwort maskiert, durch die View oder die Rolle |
| **Mehrere Datenbanken** | eine Verbindung für jede | eine Abfrage, über Datenbanken mehrerer Engines |

Die Grenzen sind die, die Ihre Anwendungen schon haben: dieselben Rollen, über MCP und über REST.

## Was Sie begrenzen können {#limits}

**Sowohl die View als auch die Rolle** können Entitäten wegnehmen, Eigenschaften wegnehmen, Zeilen filtern und Werte
maskieren:

| | Die View: was es gibt | Die Rolle: was sie damit tun darf |
| --- | --- | --- |
| **Entitäten** | die, die sie nennt | welche sie liest und welche sie schreibt |
| **Eigenschaften** | die, die sie nennt, oder alle außer einigen (`exclude`) | die, die sie nennt, jede zum Lesen, zum Schreiben oder für beides |
| **Zeilen** | ein Filter für alle ihre Rollen | ein Filter zum Lesen und einer zum Schreiben |
| **Masken** | je Eigenschaft, oder alle personenbezogenen Daten auf einmal | je Eigenschaft, nur für diese Rolle |

Wie man jede schreibt, mit einem Beispiel: [Rollen und Benutzer](Roles.md#view-or-role).

## Zwei Arten, es zu nutzen {#two-ways}

| | Die Daten abfragen | Am Modell arbeiten |
| --- | --- | --- |
| **Für** | alle, die Antworten brauchen: Support, Betrieb, Leitung | alle, die entwickeln |
| **Was er tut** | liest, aggregiert, erklärt | prüft das Modell, speichert Abfragen und Diagramme, bereitet Änderungen an den Datenbanken vor |
| **Rolle** | `agent-analyst` oder eine eigene | `agent-developer`, `agent-modeler`, … |
| **Schreibt** | nichts | mit `mcp.workWrites: true`, und mit Vorschau, bevor er eine Datenbank anfasst |
| **Beginnen Sie mit** | [Beispiel: Keycloak](Keycloak.md) | [Mit einem Agenten arbeiten](Workflows.md) |

Wenn Sie nur abfragen wollen, brauchen Sie den Rest nicht: Eine Rolle, die liest, genügt.

Und wenn Sie programmieren: [Ihr eigener Agent](OwnAgent.md) in Python oder Node.js und die
[Suche in Dokumenten](Rag.md) (RAG) mit Rechten je Zeile.

## In fünf Schritten {#in-five-steps}

1. **Wählen Sie eine Rolle** für den Agenten nach dem, was er tun soll ([Rollen und Benutzer](Roles.md#which-role)):
   `agent-analyst` zum Abfragen, `agent-developer` zum Schreiben von Abfragen und Skripten, `agent-modeler` zum Ändern des
   Modells, …
2. **Geben Sie seinem Benutzer einen Schlüssel**: die Variable `DATA_GATEWAY_AGENT_<ROLE>_KEY` des Gateways oder
   *Administration › Sicherheit › Benutzer* in der IDE ([Schlüssel](Roles.md#keys)).
3. **Prüfen Sie die View `agents`** des Schemas: Ein neuer Workspace hat sie; ein älterer bekommt sie mit einem Knopf oder
   einem Tool ([Die View agents](Roles.md#the-view-agents)). **Markieren Sie die personenbezogenen Daten mit `pii`**: Was
   nicht markiert ist, wird nicht maskiert.
4. **Verbinden Sie den Agenten** mit diesem Schlüssel mit dem MCP des Schemas ([Einen Agenten verbinden](Connect.md)) und
   bitten Sie ihn um `gateway_whoami`: Es antwortet mit seinem Benutzer, seinen Rollen und seinen Rechten.
5. **Beobachten Sie ihn** unter *Administration › Sicherheit › Sitzungen* ([Sitzungen](Sessions.md)).

```sh
claude mcp add --transport http northwind http://localhost:8081/northwind/mcp --header "X-Api-Key: $AGENT_KEY"
```

## Was es sicher macht {#what-keeps-it-safe}

- **Die Rollen entscheiden, nicht der Client und nicht das KI-Modell.** Eine Abfrage auf eine Entität, die seine View oder
  seine Rolle nicht gibt, schlägt fehl, über MCP wie über REST.
- **Was am Modell und in der Workbench schreibt, ist standardmäßig aus** (`mcp.workWrites`), und nichts läuft ohne Vorschau
  auf den Datenbanken. Was Daten verliert, braucht die Aktion `destructive`, die keine Agentenrolle hat, außer
  `agent-admin`.
- **Personenbezogene Daten werden maskiert** in der View `agents`, wenn die Domäne sie mit `pii` markiert.
- **Was er in die Daten schreibt, wird auditiert**, und seine Verbindung steht unter *Sitzungen*.

Was zum Anbieter des Modells geht, in den Daten versteckte Anweisungen und eine empfohlene Konfiguration:
[Sicherheit mit KI](Security.md).

## Wie die Teile zusammenpassen {#how-the-pieces-fit}

Das Gateway ist ein [Model Context Protocol](https://modelcontextprotocol.io)-Server (MCP): Jeder MCP-Client funktioniert
(Claude Code, Claude Desktop, Cursor oder ein eigener).

| Teil | Was es ist | Seite |
| --- | --- | --- |
| **Das MCP eines Schemas** | ein MCP-Server je Schema, `{basePath}/{schema}/mcp`, über Streamable HTTP (`mcpHttp`) oder WebSocket (`mcpWebSocket`); der Schlüssel steht in einem Header | [Einen Agenten verbinden](Connect.md) |
| **Die Rollen der Agenten** | jedes Gateway bringt sechs Benutzer für Agenten mit (analyst, developer, modeler, performance, security, admin) und ihre Rollen; ein neuer Workspace hat die View `agents` | [Rollen und Benutzer](Roles.md) |
| **Sitzungen** | jeder verbundene Agent, mit Benutzer, Rollen, Client und dem, was er zuletzt aufgerufen hat | [Sitzungen](Sessions.md) |
| **Die Dokumentation** | die Anleitungen und die Seiten dieses Wikis, vom Gateway selbst ausgeliefert, mit `docs_search` | [Dokumentation für den Agenten](Documentation.md) |
| **Die Tools** | 73: abfragen, das Modell lesen, die Workbench, die Projekte, die Befehle; jedes erscheint nur für Zugangsdaten, die es nutzen dürfen | [Tools](Tools.md) |

!!! tip "Ein Server je Schema"
    Jedes Schema (und jede Version) ist im Client ein eigener MCP-Server: `northwind`, `iot-v1`, `iot-v2`. Die Tools
    beschreiben nur die Domäne dieses Schemas.
