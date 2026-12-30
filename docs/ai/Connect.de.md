# Einen Agenten verbinden

Ein Agent verbindet sich mit dem Schlüssel seines Benutzers mit **dem MCP eines Schemas**. Es gibt einen MCP-Server pro
Schema, das auf dem Transport bereitgestellt wird, unter `{basePath}/{schema}/mcp`; mit einem einzigen Schema an der
Wurzel unter `{basePath}/mcp`.

## Was man braucht

| | Woher es kommt |
| --- | --- |
| **Die URL** | der Port von `transports.mcpHttp` (oder `mcpWebSocket`) des Gateways, sein `basePath` und die Route des Schemas: `http://localhost:8081/northwind/mcp`. Die IDE zeigt sie unter *Administration › Schnittstellen › Endpoints › MCP HTTP* |
| **Einen Schlüssel** | den Schlüssel eines Benutzers, am besten eines der [Agenten](Roles.md) (`agent-analyst`, `agent-developer`, …): aus einer Variable des Gateways oder in der IDE erstellt ([Schlüssel](Roles.md#keys)) |
| **Den Header** | `X-Api-Key: <Schlüssel>`. Mit einem Gateway, das Tokens eines Identitätsanbieters annimmt: `Authorization: Bearer <JWT>` ([Sicherheit](../data-gateway/Security.md#authentication)) |

Der Schlüssel geht **in jede Anfrage**: Streamable HTTP ist zustandslos, also beantwortet jede Replik des Gateways jede
Anfrage, und es gibt nichts, wo man sich anmelden müsste.

## Claude Code

```sh
claude mcp add --transport http northwind http://localhost:8081/northwind/mcp \
  --header "X-Api-Key: $NORTHWIND_AGENT_KEY"
```

Oder in der `.mcp.json` eines Projekts (Claude Code expandiert die Variablen, so bleibt der Schlüssel aus der Datei):

```json
{
  "mcpServers": {
    "northwind": {
      "type": "http",
      "url": "http://localhost:8081/northwind/mcp",
      "headers": { "X-Api-Key": "${NORTHWIND_AGENT_KEY}" }
    }
  }
}
```

- `/mcp` zeigt den Server, seinen Zustand und seine Tools; **Reconnect**, nachdem sich Schlüssel, Rolle oder Gateway
  geändert haben: Die Liste der Tools wird gelesen, wenn sich der Client verbindet.
- Die Tools erscheinen als `mcp__northwind__orm_execute`, `mcp__northwind__schema_describe`, …

## Andere Clients {#other-clients}

- **Jeder Client mit Streamable HTTP** (Claude Desktop, Cursor, VS Code, ein eigener mit einem MCP-SDK): dieselbe URL
  und derselbe Header.
- **Ein Client, der nur lokale Server (stdio) ausführt**: eine Brücke, die für ihn Streamable HTTP spricht, etwa
  `npx mcp-remote http://localhost:8081/northwind/mcp --header "X-Api-Key: ${KEY}"`.
- **WebSocket** (`mcpWebSocket`, ein Upgrade an demselben `/{schema}/mcp` mit dem Subprotokoll `mcp`): JSON-RPC 2.0 mit
  den MCP-Methoden, für Clients und Gateways, die es unterstützen; es ist kein Standard-Transport von MCP, und die
  meisten Clients (auch Claude Code) bieten es nicht an. Sein AsyncAPI liegt unter `GET {basePath}/asyncapi`
  ([MCP](../data-gateway/Mcp.md#mcpwebsocket)).
- **Das ältere HTTP+SSE**, für Clients, die es noch brauchen: `transports.mcpHttp.legacySse: true`,
  `GET {basePath}/{schema}/sse`.

## Die Verbindung prüfen

Den Agenten **`gateway_whoami`** aufrufen lassen: Er antwortet mit seinem Benutzer, seinen Rollen, seinen Rechten,
seiner View und seiner Stage.

```json
{ "name": "agent-analyst", "roles": ["northwind.agents.analyst"], "view": "agents.analyst", "stage": "default",
  "permissions": ["read", "script"] }
```

Ab dann erscheint die Verbindung in der IDE unter *Administration › Sicherheit › Sitzungen* ([Sitzungen](Sessions.md)).
Um die Tools ohne Agenten auszuprobieren: *Administration › Schnittstellen › KI › MCP › Tools* in der IDE: ein
Schema, ein Tool, seine **Request** und **Ausführen** ([IDE](../ide/Connections.md#mcp)).

## Was der Agent beim Verbinden bekommt

- **Anweisungen** (`initialize`): vor allem anderen `lambdaorm://guide/start` lesen, mit den Lambda-Ausdrücken von λORM
  abfragen und nicht mit SQL, und die Namen mit `schema_search` und `schema_describe` suchen, statt sie zu raten.
- **Die Tools, die seine Anmeldedaten benutzen dürfen** ([Tools](Tools.md)), jedes mit Ein- und Ausgabeschema und
  Beispielen. Die Beschreibung von `orm_execute` enthält die Domäne seiner View (Entitäten, Eigenschaften, Relationen,
  Enums); in einem großen Schema nur die Namen, mit `schema_search` und `schema_describe` für den Rest.
- **Die Ressourcen**: die Leitfäden und die Dokumentation ([Dokumentation](Documentation.md)), die Domäne
  (`lambdaorm://schema/domain`) und jede Entität (`lambdaorm://entities/{entity}`).

## Wenn es nicht funktioniert

| Was man sieht | Warum | Was tun |
| --- | --- | --- |
| `401` / der Client verbindet sich nicht | kein Schlüssel, ein falscher oder ein deaktivierter | den Header prüfen; in der IDE *Administration › Sicherheit › Benutzer*, der Benutzer und seine Schlüssel |
| Er verbindet sich, aber ein Tool fehlt | seiner Rolle fehlt das Recht, die Konfiguration verbirgt es (`mcp.workWrites`, `freeQueries`, `tools.exclude`) oder der Client hat eine alte Liste | [Tools](Tools.md#who-sees-a-tool); den Client neu verbinden |
| `the credential "…" does not have the "…" permission` | das Tool wird gelistet, aber die Aktion fehlt für diese Stage oder Entität | der Rolle die Aktion geben oder eine andere Rolle benutzen |
| `"…" may not read Customers` | seine View gibt diese Entität nicht (die View eines Agenten: `agents`) | [Die View agents](Roles.md#the-view-agents) |
| Jede Abfrage abgelehnt (`may not read`) mit den Agentenrollen | das Schema hat keine View `agents`: seine Rollen geben keinen Zugriff | sie hinzufügen ([Die View agents](Roles.md#the-view-agents)) |
| Personenbezogene Daten kommen als `null` | eine `pii`-Eigenschaft, die über `readValue` gelesen wird (verschlüsselt): die Maske wird auf die Spalte angewandt | bekannte Grenze; dass es einen Wert gibt, sieht der Agent nur mit `agent-admin` |
