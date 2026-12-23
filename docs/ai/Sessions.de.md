# Sitzungen

Alles, was sich mit seinen Anmeldedaten mit dem Gateway verbindet, erscheint in der IDE unter
**Administration › Aktivität › Sitzungen** (data-gateway ≥ 9.23.0, IDE ≥ 1.27.0): die Personen in der IDE und jeder
Agent, mit seinem Benutzer und seinen Rollen.

## Was eine Sitzung eines Agenten zeigt

| Spalte | Beispiel |
| --- | --- |
| **Client-Verbindungen** (sein Client) | `claude-code 2.1.0 · MCP (HTTP) · key agent-analyst`, ein grüner ●, solange ein WebSocket offen ist |
| **Rollen** (einmal, über seinen Verbindungen) | `northwind.agents.analyst` |
| **IP** | woher er kommt |
| *rief auf* | sein Schema und das, was er zuletzt aufgerufen hat: `northwind · tools/call model_review`, `GET /whoami`, `mcp socket` |
| **Letzte Aktivität** / **Endet** | wann er zuletzt gesehen wurde, und wann die Sitzung endet, wenn er nichts mehr sagt |

- **Meine Sitzungen** enthält die derselben Anmeldedaten; **Nach Benutzer** (mit `session.admin`) alle Sitzungen des
  Gateways. In beiden stehen die Sitzungen der IDE getrennt von den **Client-Verbindungen**, wo die Agenten sind.
- Der Client ist die `clientInfo`, die der Agent beim Verbinden sendet (`initialize`); ein REST-Client wird an seinem
  `User-Agent` erkannt. Der Transport: `REST`, `WebSocket`, `MCP (HTTP)`, `MCP (WebSocket)`.

## Wie aus einer Verbindung eine Sitzung wird

Ein Agent meldet sich nicht an: Er bringt seinen Schlüssel bei jeder Anfrage mit. Das Gateway fasst seine Anfragen zu
einer Sitzung zusammen:

- **Eine Sitzung** = derselbe Benutzer, Schlüssel, Transport, Client und dieselbe Adresse. Zwei Agenten mit demselben
  Schlüssel auf zwei Rechnern sind zwei Sitzungen; derselbe Agent, der viele Tools aufruft, ist eine.
- Sie wird höchstens einmal pro Minute geschrieben (oder wenn sich ändert, was er aufruft), damit sie den Zustand des
  Gateways nicht belastet.
- Nach der Inaktivität von `transports.management.sessions.idleTimeout` (standardmäßig 30 Minuten) endet sie; seine
  nächste Anfrage öffnet eine neue. Ein WebSocket bleibt *verbunden*, solange er offen ist, auch wenn er nichts sagt.
- Sie zählt für nichts anderes: Sie ist keine der `maxPerCredential`-Sitzungen eines Benutzers, und ihr Token (zufällig,
  nie herausgegeben) öffnet die IDE nicht.
- Das ältere HTTP+SSE von MCP (`legacySse`) wird nicht gelistet.

## Einen Agenten trennen

Eine Sitzung eines Agenten hat kein **Schließen**: Sie zu schließen hielte die nächste Anfrage nicht auf, die seinen
Schlüssel wieder mitbringt. Um einen Agenten zu trennen:

- **seinen Schlüssel deaktivieren** (*Administration › Benutzer*, der Benutzer, seine API-Schlüssel) oder **seinen
  Benutzer**: Die nächste Anfrage antwortet `401`;
- **seiner Rolle ein Recht nehmen**: Das nächste `tools/list` zeigt das Tool nicht mehr, und ein Aufruf antwortet `403`.

## Was von dem bleibt, was ein Agent getan hat

- **Die Änderungen am Modell** (`model_patch`, `model_agents_view`) stehen im Verlauf des Schemas:
  [Verlauf](../ide/Administration.md#history) in der IDE, oder `model_history`: wer, wann und der Diff.
- **Die Workbench**: Was ein Agent speichert, erscheint sofort in der IDE aller, die dieses Schema offen haben, wie wenn
  eine andere Person speichert.
- **Traces**: Seine Anfragen werden wie jede andere getraced ([Observability](../data-gateway/Admin.md#observability)).
- **Die Befehle**, die er auf den Datenbanken ausgeführt hat, sind Jobs: `job_list`, `job_get`, mit ihrem Ergebnis.
- **Das Audit:** Jeder Schreibvorgang eines Agenten hinterlässt eine Zeile mit seinem Benutzer und
  `"transport": "mcpHttp"` ([das Audit](../data-gateway/Security.md#audit)).

## Schreibvorgänge, die auf eine Person warten

!!! warning "Noch nicht verfügbar"
    `mcp.approval: writes` soll jeden Schreibvorgang eines Agenten warten lassen, bis eine Person mit `approve` ihn
    annimmt ([Sicherheit](../data-gateway/Security.md#approvals)); das Gateway hat noch keine Genehmigungen. Heute
    schützen die Rollen, `mcp.workWrites` und die Vorschau der Befehle.
