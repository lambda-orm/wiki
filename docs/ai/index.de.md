# KI-Agenten

Das Data Gateway ist ein [Model Context Protocol](https://modelcontextprotocol.io)-Server (MCP): Ein KI-Agent (Claude
Code, Claude Desktop, Cursor oder jeder MCP-Client) verbindet sich mit einem Schlüssel mit einem Schema und arbeitet
daran wie eine Person in der [IDE](../ide/index.md): Er liest die Domäne, fragt die Daten mit der Sprache von λORM ab,
speichert Abfragen, Skripte und Diagramme in der Workbench, ändert das Modell und bereitet die Befehle auf den
Datenbanken vor. Was er darf, entscheiden **die Rollen seines Benutzers**, wie bei einer Person, und alles, was er tut,
ist sichtbar.

```sh
claude mcp add --transport http northwind http://localhost:8081/northwind/mcp --header "X-Api-Key: $AGENT_KEY"
```

## Wie die Teile zusammenpassen

| Teil | Was es ist | Seite |
| --- | --- | --- |
| **Das MCP eines Schemas** | ein MCP-Server pro Schema, `{basePath}/{schema}/mcp`, über Streamable HTTP (`mcpHttp`) oder WebSocket (`mcpWebSocket`); der Schlüssel geht in einen Header | [Einen Agenten verbinden](Connect.md) |
| **Die Tools** | etwa 60: abfragen, das Modell lesen, die Workbench, das Modell, Projekte, Befehle, die Dokumentation; jedes wird nur Anmeldedaten gezeigt, die es benutzen dürfen | [Tools](Tools.md) |
| **Die Rollen der Agenten** | jedes Gateway bringt fünf Rollen und sechs Benutzer für Agenten mit (security, modeler, developer, performance, analyst, admin) und eine Sicht `agents`, die personenbezogene Daten maskiert | [Rollen und Benutzer](Roles.md) |
| **Sitzungen** | jeder verbundene Agent erscheint in der IDE unter *Administration › Aktivität › Sitzungen*, mit seinem Benutzer, seinen Rollen, seinem Client und dem, was er zuletzt aufgerufen hat | [Sitzungen](Sessions.md) |
| **Die Dokumentation** | die Leitfäden und die Seiten dieses Wikis, vom Gateway selbst als MCP-Ressourcen bereitgestellt, mit `docs_search` | [Dokumentation für den Agenten](Documentation.md) |
| **Wie man arbeitet** | ein Modell bewerten, ein Diagramm zeichnen, ein Skript speichern, eine benannte Abfrage hinzufügen, die Datenbanken mit Vorschau ändern | [Mit einem Agenten arbeiten](Workflows.md) |

## In fünf Schritten

1. **Eine Rolle wählen** nach dem, was der Agent tun soll ([Rollen und Benutzer](Roles.md#which-role)):
   `agent-analyst` zum Abfragen, `agent-developer` für Abfragen und Skripte, `agent-modeler` zum Ändern des Modells, …
2. **Seinem Benutzer einen Schlüssel geben**: die Variable `DATA_GATEWAY_AGENT_<ROLLE>_KEY` des Gateways oder
   *Administration › Benutzer* in der IDE ([Schlüssel](Roles.md#keys)).
3. **Die Sicht `agents`** des Schemas prüfen: ein neuer Workspace hat sie; ein älterer bekommt sie mit einer Schaltfläche
   oder einem Tool ([Die Sicht agents](Roles.md#the-view-agents)), mit seinen personenbezogenen Daten als `pii`
   markiert.
4. **Den Agenten** mit diesem Schlüssel mit dem MCP des Schemas **verbinden** ([Einen Agenten verbinden](Connect.md))
   und ihn `gateway_whoami` aufrufen lassen: Er antwortet mit seinem Benutzer, seinen Rollen und seinen Rechten.
5. **Ihn beobachten** unter *Administration › Aktivität › Sitzungen* ([Sitzungen](Sessions.md)).

## Was es sicher macht

- **Die Rollen entscheiden, nicht der Client.** Ein Tool, das eine Rolle nicht benutzen darf, wird ihr nicht gelistet;
  eine Abfrage auf eine Entität, die ihre Sicht nicht gibt, schlägt fehl, über MCP wie über REST
  ([Sicherheit](../data-gateway/Security.md)).
- **Was schreibt, ist standardmäßig aus**: die Tools, die Workbench, Modell und Datenbanken ändern, gibt es nur mit
  `mcp.workWrites: true` ([Tools](Tools.md#configuration)).
- **Nichts läuft ohne Vorschau auf den Datenbanken**: `command_preview` zeigt die Anweisungen, `command_run` führt genau
  diese Vorschau aus, und was Daten verliert, braucht die Aktion `destructive`, die keine Agentenrolle hat.
- **Personenbezogene Daten werden maskiert** für die Agenten durch ihre Sicht (`pii: mask`), außer für `agent-admin`.
- **Alles ist sichtbar**: seine Verbindung unter *Sitzungen*, mit seinem Benutzer und seinen Rollen; seine Änderungen
  am Modell im Verlauf des Schemas; was er in der Workbench speichert, sofort in der IDE.

!!! tip "Ein Server pro Schema"
    Jedes Schema (und jede Version davon) ist im Client ein eigener MCP-Server: `northwind`, `iot-v1`, `iot-v2`. Die
    Tools beschreiben nur die Domäne dieses Schemas.
