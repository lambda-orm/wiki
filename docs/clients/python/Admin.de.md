# Administration {#admin}

`lambdaorm_gateway.admin.AdminClient` ist der Client des Ports `management` eines Gateways
(`http(s)://host:port[/basePath]`): die API, die `dgw` und die IDE nutzen ([Administration](../../data-gateway/Admin.md)).
Damit öffnet ein Programm eine Sitzung und liest und schreibt dann die Workspaces und ihre `lambdaORM.yaml`, führt die
Befehle von λORM auf einem Stage als Jobs aus (`push`, `pull`, `fetch`, `import`, `introspect`…), erzeugt den Code
eines Schemas und liest die Struktur seiner Datenbanken. Seine Antworten sind das JSON des Gateways (`dict`, `list`).

```python
import os
from lambdaorm_gateway.admin import AdminClient, ClientInfo, Credential

admin = AdminClient("http://localhost:9292")
admin.login(Credential.api_key(os.environ["LAB_API_KEY"]), ClientInfo(app="lab"))
try:
    job = admin.command("lab", "push", {"stage": "default"})
    print(job["command"], job["status"])
finally:
    admin.logout()
```

## Erzeugen {#create}

```python
AdminClient(base_url: str, *, session="", timeout=30.0, headers=None, transport="rest")
```

| Argument | |
| --- | --- |
| `base_url` | `http(s)://host:port[/basePath]`, ohne Anmeldedaten (ein Benutzer darin oder eine Query ist der Code `INVALID`) |
| `session` | das Token einer schon geöffneten Sitzung (statt `login`) |
| `timeout` | die Sekunden jeder Anfrage |
| `headers` | Header, die bei jeder Anfrage gesendet werden |
| `transport` | `"rest"` (`REST`, der Standard) oder `"mcp"` (`MCP`): das [MCP von management](#mcp) |

## Die Sitzung {#session}

| Methode | |
| --- | --- |
| `login(credential, client)` | öffnet eine Sitzung; der Client behält ihr Token (`admin.session`) für die folgenden Anfragen; antwortet `{ id, token, credential, permissions, createdAt, expiresAt, idleTimeoutMs }` |
| `logout()` | schließt die Sitzung |
| `current()` | die Sitzung des Clients, wie das Gateway sie listet (ID, Anmeldedaten, Daten, IP, Client…) |
| `sessions(all=False)` | die Sitzungen der Anmeldedaten des Clients; `all=True` die aller Anmeldedaten (die Aktion `session.admin`) |
| `revoke(id)` | beendet eine Sitzung über ihre ID: eine der eigenen Anmeldedaten, oder jede mit `session.admin` |
| `revoke_credential(credential, except_current=False)` | beendet alle Sitzungen von Anmeldedaten (außer der eigenen mit `except_current`): wie viele |
| `me()` | wer die Sitzung ist: ihr Benutzer, wie er hereinkam, seine Rollen der Administration und pro Schema seine Rolle, seine Stages und seine Aktionen |

Die Anmeldedaten von `login` sind eines von:

| | Gesendet als |
| --- | --- |
| `Credential.basic(user, password)` | `Authorization: Basic` |
| `Credential.api_key(key, header="")` | `X-Api-Key`, oder der angegebene Header |
| `Credential.bearer(token)` | `Authorization: Bearer` (ein JWT eines Identity Providers) |

`ClientInfo(app=, version=, kind=)` sagt, wer sie öffnet (`kind`: `cli`, `ide`, `app`); die IDE listet es. Das Token
der Sitzung geht im Header `X-Data-Gateway-Session` (`SESSION_HEADER`); das Gateway speichert nur seinen Hash, halten
Sie es also geheim. Ein Programm, das mehrmals läuft, kann `login["token"]` speichern und als `session=` übergeben.

## Workspaces und die lambdaORM.yaml {#workspaces}

| Methode | Antwortet |
| --- | --- |
| `workspaces()` | die Workspaces der Schemas, die die Sitzung liest: ihre Route, ihr Zustand und die Version ihrer Datei |
| `create_workspace(path, *, template="", copy_of="", name="", description="")` | `{ path, version, status }`: ein neuer Workspace unter `orm.workspacePath`, leer, aus einer Vorlage oder als Kopie eines anderen Schemas, sofort angeboten (`schema.admin`) |
| `remove_workspace(schema, confirm)` | verschiebt einen Workspace nach `.trash` und bietet sein Schema nicht mehr an; `confirm` wiederholt seine Route; wohin er ging |
| `read_schema(schema)` | `{ text, version }`: die `lambdaORM.yaml` (ganz mit `config.read`, sonst die Abschnitte, die die Sitzung liest) |
| `write_schema(schema, text, if_version)` | die neue Version: schreibt die `lambdaORM.yaml`, wenn sie noch `if_version` ist; ein 412 ist der Code `CONFLICT`, mit der aktuellen Version und dem Text in `details` |
| `patch_schema(schema, op, at, *, value=, to=, expected=)` | eine Änderung eines Elements, der Rest der Datei bleibt: `op` `set`, `add`, `remove` oder `rename`; `at` benennt es (`["domain", "entities", "Products"]`); `expected` das Element, wie es gelesen wurde (jetzt ein anderer Wert, und nichts ändert sich: 412) |
| `validate(text)` | die Probleme einer `lambdaORM.yaml`, mit ihrer Zeile, ohne sie zu schreiben |
| `references(schema, at)` | die Elemente, die eines nutzen: was ein Entfernen ins Leere zeigen ließe |
| `variables(schema)` | die Variablen, die das Schema nennt und seine `.env` definiert, nie ein Wert |
| `set_variables(schema, set=, remove=)` | setzt und entfernt Variablen der `.env`; das Schema lädt mit ihnen neu (`infrastructure.write`) |

```python
file = admin.read_schema("lab")
version = admin.write_schema("lab", file["text"].replace("length: 3", "length: 4"), file["version"])

admin.patch_schema("lab", "set", ["domain", "entities", "Countries", "properties", "name"],
                   value={"name": "name", "required": True, "length": 80})
print(admin.references("lab", ["domain", "entities", "States"]))
```

`schema` ist die Route des Schemas (`"lab"`, `"iot/v1"`).

## Befehle und Jobs {#commands}

Ein Befehl von λORM läuft im Gateway als **Job**, einer zur Zeit pro Schema. Die, die die Datenbanken oder das Schema
ändern, haben eine **Vorschau**: was sie ausführen würden (die Anweisungen, die Zeilen, den Diff der `lambdaORM.yaml`)
und eine `previewId`; die Ausführung tut genau diese Vorschau.

| Befehl | Vorschau | Was er tut |
| --- | --- | --- |
| `version`, `fetch`, `export`, `migrations`, `test` | nein | die Versionen; die Unterschiede zwischen den Datenbanken und dem Schema; die Daten des Stages; die Historie der Migrationen; die Tests der Projekte |
| `push`, `drop`, `migrate` | ja | die Struktur der Datenbanken des Stages |
| `import`, `seed` | ja | Daten in den Stage |
| `pull`, `introspect`, `incorporate` | ja | das Schema aus den Datenbanken oder aus Daten |

Die Befehle und ihre Berechtigungen: [Administration](../../data-gateway/Admin.md#administration) und
[Schema-Synchronisierung](../../schema/SchemaSynchronization.md).

| Methode | Antwortet |
| --- | --- |
| `commands(schema)` | was die Sitzung im Schema ausführen darf: seine Stages, pro Befehl ob sie darf, und der laufende Job |
| `preview(schema, command, request)` | `{ previewId, command, stage, expiresAt, … }`: was der Befehl tun würde |
| `run(schema, command, request)` | der gestartete Job (`version` antwortet sofort: sein `result` ist die Antwort) |
| `jobs(schema)` | die Jobs des Schemas, der neueste zuerst, ohne ihr Ergebnis |
| `job(schema, id)` | ein Job, mit seinem Ergebnis: `{ id, schema, command, status, result, error, … }` |
| `wait_job(schema, id, interval=0.5, timeout=None)` | fragt alle `interval` Sekunden nach einem Job, bis er fertig ist; nach `timeout` der Code `TIMEOUT` |
| `command(schema, command, request, run)` | von der Vorschau bis zum Ergebnis: die Vorschau, wenn der Befehl eine hat, die Ausführung und das Warten; ein gescheiterter Job wirft `GatewayError` mit seinem Status und seiner Meldung (und den Job in `details`) |

`request` ist ein `dict` mit den Namen des Gateways: `stage` (leer: der Standard der Rolle der Sitzung), `source`,
`entities`, `data` und `name` (der Export für `import`; die Daten, die `introspect` und `incorporate` lesen, und ihre
Wurzelentität), `version` (zu der `migrate` zurückgeht) und für `pull` `columns`, `names`, `tablePrefix`, `keep`. `run`
gibt `previewId`, `allowDestructive` (lässt `push` und `migrate` ausführen, was Daten verlieren kann), `save` (behält
einen `export` im Workspace) und `functions` (die, die `test` ausführt).

```python
import json

# pull: its preview (the diff of the lambdaORM.yaml), then the run
preview = admin.preview("lab", "pull")
diff = preview.get("diff") or {}
print(f"+{diff.get('added', 0)} -{diff.get('removed', 0)} lines")
pulled = admin.command("lab", "pull")

# introspect: the entities of some data in the schema, and their tables
with open("countries.json") as file:
    job = admin.command("lab", "introspect", {"data": json.load(file), "name": "Countries"})

# a push that can lose data
admin.command("lab", "push", {"stage": "default"}, {"allowDestructive": True})
```

Eine Vorschau gilt 10 Minuten und nur, solange die `lambdaORM.yaml` die ist, mit der sie erstellt wurde; ein anderer
Befehl desselben Schemas, während einer läuft, antwortet `409`. Die Jobs liegen im Speicher: Ein Neustart des Gateways
vergisst sie (ihre Einträge bleiben in `orm_state/jobs/`).

## Der Code und die Struktur {#build}

| Methode | Antwortet |
| --- | --- |
| `build(schema, *, language=, model=, repositories=, view=, namespace=, jpa=, all_roles=, write=, content=)` | `{ language, base, files: [{ path, bytes, written, content }] }`: der Code der Domäne für eine Sprache, wie [`dgw build`](Repositories.md#build) (`sourceCode.write`) |
| `structure(schema, source="", stage="")` | was λORM von den Datenbanken einer Source (leer: alle Sources des Stages) in einem Stage (leer: der erste) liest: Tabellen, Spalten, Schlüssel, Relationen (`infrastructure.read`) |

`language` ist `node`, `go`, `csharp`, `java`, `kotlin`, `python` oder `rust`; `jpa` die Annotationen von JPA für
`java` und `kotlin`; `write` schreibt es auch in den Workspace; `content` antwortet den Text jeder Datei.

```python
import pathlib

built = admin.build("lab", language="python", content=True)
for f in built["files"]:
    path = pathlib.Path("domain", f["path"])
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(f["content"])

structure = admin.structure("lab")
print([entity["name"] for entity in structure["mappings"][0]["entities"]])
```

`do(method, path, body)` sendet jede andere Anfrage des management-Ports mit der Sitzung (nur REST): für die Routen,
für die dieser Client keine Methode hat. Eine Route, die das Gateway noch nicht hat (501), ist der Code `UNSUPPORTED`.

## Über das MCP von management {#mcp}

`AdminClient(url, transport="mcp")` schickt die Methoden, die ein Tool haben, über `tools/call` des MCP von management
(`POST {basePath}/admin/mcp`, Gateway ≥ 9.6; zustandslos: ohne `initialize`), mit derselben Sitzung oder denselben
Headern, und antwortet, was sie über REST antworten. Die Sitzungen bleiben bei REST.

```python
from lambdaorm_gateway.admin import MCP, AdminClient, Credential

admin = AdminClient("http://localhost:9292", transport=MCP)
admin.login(Credential.api_key(key))
schema = admin.read_schema("northwind")                                     # admin_schema_get
files = admin.call_tool("admin_files", {"schema": "northwind", "dir": "src"})
```

| Methode | Über MCP |
| --- | --- |
| `login`, `logout`, `current`, `sessions`, `revoke`, `revoke_credential` | REST (`/sessions`) |
| `me`, `workspaces` | `admin_me`, `admin_workspaces` |
| `create_workspace`, `remove_workspace` | `admin_workspace_create`, `admin_workspace_remove` |
| `read_schema`, `write_schema`, `patch_schema` | `admin_schema_get`, `admin_schema_put`, `admin_schema_patch` |
| `validate`, `references` | `admin_validate`, `admin_references` |
| `variables`, `set_variables` | `admin_variables`, `admin_variables_set` |
| `build`, `structure` | `admin_build` (ohne `content` die Dateien ohne ihren Text, wie bei REST), `admin_structure` |
| `commands`, `preview`, `run`, `jobs`, `job` (und `wait_job`, `command` darauf) | `admin_commands`, `admin_command_preview`, `admin_command_run`, `admin_jobs`, `admin_job` |
| `do` | keines: der Code `UNSUPPORTED` (`call_tool` ist der Weg zu den anderen Tools) |

Auf beiden Transporten listet `tools()` die Tools dieses Servers (`name`, `title`, `description`, `inputSchema`,
`annotations`), und `call_tool(name, arguments)` ruft eines über seinen Namen auf und antwortet das JSON seines
Ergebnisses. Die Tools ohne eigene Methode: `admin_files`, `admin_file_content`, `admin_sources_check`,
`admin_connection_test`, `admin_expressions`, `admin_expression_check`.

### mcp.adminWrites {#admin-writes}

Die Tools, die schreiben (`admin_workspace_create`, `admin_workspace_remove`, `admin_schema_put`,
`admin_schema_patch`, `admin_variables_set`, `admin_command_run`, `admin_connection_test`, und `admin_build` mit
`write`), gibt es nur, wenn das Gateway `mcp.adminWrites: true` hat (standardmäßig false): Ein Agent schlägt eine
Änderung vor, und eine Person wendet sie an. Ohne das werfen sie den Code `FORBIDDEN`, und die Meldung nennt
`mcp.adminWrites`. Über REST brauchen dieselben Methoden nur die Berechtigungen der Sitzung.

```yaml
# data-gateway.config.yaml
mcp:
  adminWrites: true
```
