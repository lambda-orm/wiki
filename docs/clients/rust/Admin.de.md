# Administration {#admin}

Das Modul `admin` (`lambdaorm_gateway::admin`) ist der Client des Ports `management` des Gateways: seine Sitzungen und
seine Administration (`/admin`), die API, die [`dgw`](../cli/index.md) und die IDE nutzen
([Administration](../../data-gateway/Admin.md)). Damit kann ein Programm Workspaces anlegen, die `lambdaORM.yaml` lesen
und schreiben, die λORM-Befehle (`push`, `pull`, `fetch`, `import`…) als Jobs ausführen und den Code eines Schemas
erzeugen.

```rust
use lambdaorm_gateway::admin::{AdminClient, ClientInfo, Credential};

let mut admin = AdminClient::new("http://localhost:9292")?;
admin.login(Credential::api_key(&std::env::var("LAB_API_KEY")?, None), ClientInfo { app: Some("my-tool".into()), ..Default::default() }).await?;
let file = admin.read_schema("lab").await?;
admin.logout().await?;
```

## Der Client {#client}

`AdminClient::new(base_url)`: die Basis-URL des management-Ports, `http(s)://host:port[/basePath]`, ohne Anmeldedaten
(Anmeldedaten oder eine Query in der URL ergeben `ErrorCode::Invalid`). Der Rest ist ein Builder:

| | |
| --- | --- |
| `.with_transport(AdminTransport::Rest \| AdminTransport::Mcp)` | wie die Administration läuft: die REST-API von `/admin` (Standard) oder das [MCP von management](#mcp); `.transport()` sagt welches |
| `.with_session(token)` | eine schon offene Sitzung, über ihr Token |
| `.with_timeout(Duration)` | die Zeit jeder Anfrage (Standard `DEFAULT_TIMEOUT`, 30 s) |
| `.with_header(name, value)` | ein Header bei jeder Anfrage |

## Sitzungen {#sessions}

`login` öffnet eine Sitzung mit Anmeldedaten und behält ihr Token, das jede folgende Anfrage in
`X-Data-Gateway-Session` sendet. `login` und `logout` nehmen `&mut self`.

| Anmeldedaten | |
| --- | --- |
| `Credential::basic(user, password)` | ein Benutzer und sein Passwort (`Authorization: Basic`) |
| `Credential::api_key(key, header)` | ein API-Schlüssel, in `X-Api-Key` oder dem angegebenen Header (`None`: `X-Api-Key`) |
| `Credential::bearer(token)` | ein Token (ein JWT oder ein Schlüssel, den das Gateway als Bearer annimmt) |

| Methode | |
| --- | --- |
| `login(credential, ClientInfo { app, version, kind })` | `Login { id, token, credential, permissions, created_at, expires_at, idle_timeout_ms }`; `ClientInfo` ist, was die IDE darüber anzeigt, wer sie geöffnet hat |
| `logout()` | schließt die Sitzung |
| `session()` | ihr Token (`None` vor `login`) |
| `current()` | die Sitzung, wie das Gateway sie auflistet (ID, Anmeldedaten, Zeitpunkte, IP, Client…) |
| `sessions(all)` | die Sitzungen der Anmeldedaten; `all`, die aller Anmeldedaten (die Aktion `session.admin`) |
| `revoke(id)` | beendet eine Sitzung: eine der eigenen Anmeldedaten, oder jede mit `session.admin` |
| `revoke_credential(credential, except_current)` | beendet alle Sitzungen von Anmeldedaten (außer der eigenen mit `except_current`): wie viele |
| `me()` | wer die Sitzung ist: ihr Benutzer, wie er hereinkam, seine Rollen der Administration und, pro Schema, seine Rolle, Stages und Aktionen |

Das Token ist geheim: Das Gateway speichert nur seinen Hash. Ein Programm, das oft läuft, kann es behalten und mit
`.with_session(token)` zurückkommen, bis es abläuft. Die Antworten ohne eigenen Typ sind `serde_json::Value`.

## Workspaces {#workspaces}

| Methode | |
| --- | --- |
| `workspaces()` | die Workspaces, die die Sitzung liest: ihre Route, ihr Zustand und die Version ihrer Datei |
| `create_workspace(&NewWorkspace { path, template, copy_of, name, description })` | legt einen Workspace unter `orm.workspacePath` an (leer oder als Kopie eines anderen Schemas) und bedient sein Schema (die Aktion `schema.admin`): `Created { path, version, status }` |
| `remove_workspace(schema, confirm)` | verschiebt ihn nach `.trash` und bedient ihn nicht mehr; `confirm` wiederholt seine Route. Liefert, wohin er ging |
| `variables(schema)` | die Variablen des Workspaces: die, die sein Schema nennt, und die, die seine `.env` definiert, nie ein Wert |
| `set_variables(schema, &[(name, value)], &[remove])` | setzt und entfernt Variablen seiner `.env`; sein Schema lädt mit ihnen neu |

## The lambdaORM.yaml {#schema}

| Methode | |
| --- | --- |
| `read_schema(schema)` | `SchemaFile { text, version }`: ganz mit `config.read`, sonst die Abschnitte, die die Sitzung liest |
| `write_schema(schema, text, if_version)` | schreibt sie, wenn sie noch die gelesene Version ist; liefert die neue Version. Hat sie sich geändert, ist ihr Code `Conflict` (412), mit der Version und dem Text, die es jetzt gibt, in `details` |
| `patch_schema(schema, &Patch { op, at, value, to, expected })` | eine Änderung eines Elements, der Rest der Datei bleibt (`op`: `set`, `add`, `remove`, `rename`; `at`: seine Namen, `["domain","entities","Products"]`; `expected`: das Element, wie es gelesen wurde) |
| `references(schema, &[…])` | die Elemente, die eines verwenden: was ein `remove` ins Leere zeigen ließe |
| `validate(text)` | die Probleme einer `lambdaORM.yaml`, mit ihrer Zeile |

```rust
use lambdaorm_gateway::admin::Patch;

let file = admin.read_schema("lab").await?;
let text = file.text.replacen("length: 3", "length: 4", 1);
match admin.write_schema("lab", &text, &file.version).await {
    Err(e) if e.status == 412 => { /* jemand anderes hat sie geschrieben: neu lesen */ }
    other => { other?; }
}
admin.patch_schema("lab", &Patch {
    op: "rename".into(),
    at: vec!["domain".into(), "entities".into(), "Countries".into()],
    to: Some("Nations".into()),
    ..Default::default()
}).await?;
```

## Befehle als Jobs {#commands}

Die λORM-Befehle auf einer Stage laufen im Gateway als Jobs: `push`, `pull`, `fetch`, `drop`, `import`, `export`,
`introspect`, `incorporate`, `migrate`, `seed`, `test`, `version`… ([Schema-Synchronisation](../../schema/SchemaSynchronization.md)).
Die, die etwas ändern, haben zuerst eine **Vorschau**: was sie tun würden (die Anweisungen pro Quelle, und die, die
Daten verlieren können; die Zeilen pro Entität; den Diff der `lambdaORM.yaml`; die Seed-Dateien oder die rückgängig zu
machenden Migrationen) und die ID, um genau das auszuführen.

| Methode | |
| --- | --- |
| `commands(schema)` | was die Sitzung ausführen darf: ihre Stages, pro Befehl ob sie darf, und der laufende Job |
| `preview(schema, command, &CommandRequest)` | `Preview { preview_id, command, stage, expires_at, raw }`; `raw` ist die ganze Antwort |
| `run(schema, command, &RunRequest)` | startet ihn: der gestartete `Job` (`version` antwortet sofort, sein `result` ist die Antwort) |
| `jobs(schema)`, `job(schema, id)` | die Jobs, die das Gateway behält, die neuesten zuerst (ohne Ergebnis); einer, mit Ergebnis |
| `wait_job(schema, id, interval)` | fragt den Job ab, bis er endet (alle `interval`: `Option<Duration>`) |
| `command(schema, command, &CommandRequest, RunRequest)` | alles: die Vorschau (für die Befehle mit Vorschau: `push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), das Ausführen und das Warten. Ein fehlgeschlagener Job ist ein `Error` mit seinem Status und seiner Meldung |

`CommandRequest`: `stage` (`None`: die Standard-Stage der Rolle), `source` und `entities` (von `fetch`, `push`, `drop`,
`pull`, `introspect`, `incorporate`), `data` (der zu importierende Export oder die Daten, die `introspect` und
`incorporate` lesen, mit `name` als Wurzelentität), `version` (zu der `migrate` zurückgeht), `columns`, `names`,
`table_prefix` und `keep` (von `pull`). `RunRequest`: `preview_id`, `allow_destructive` (lässt `push` und `migrate`
ausführen, was Daten verlieren kann: die Aktion `destructive`), `save` (behält einen Export im Workspace), `functions`
(von `test`) und `stage`, `source`, `entities` für die ohne Vorschau. Beide sind `Default`.

`Job`: `id`, `schema`, `command`, `stage`, `source`, `entities`, `status` (`running`, `done`, `failed`; `running()`),
`credential`, `started_at`, `finished_at`, `result` (`Option<Value>`), `error` (`JobError { name, message, status }`),
`file`.

```rust
use lambdaorm_gateway::admin::{CommandRequest, RunRequest};

let preview = admin.preview("lab", "pull", &CommandRequest::default()).await?;
println!("{}", preview.raw["diff"]);                  // der Diff der lambdaORM.yaml
let job = admin
    .command("lab", "push", &CommandRequest { stage: Some("default".into()), ..Default::default() },
        RunRequest { allow_destructive: true, ..Default::default() })
    .await?;
println!("{} {:?}", job.status, job.result);
```

## Code und Struktur {#build}

`build(schema, &BuildRequest)` erzeugt den Code der Domäne eines Schemas (die Aktion `sourceCode.write`), wie
`dgw build`: `Built { language, base, files }`, each file `BuiltFile { path, bytes, written, content }`.

| `BuildRequest` | |
| --- | --- |
| `language` | `node` (Standard), `go`, `csharp`, `java`, `kotlin`, `python`, `rust` |
| `model`, `repositories` | `Option<bool>`: nur das Modell, nur die Repositories (beides, wenn keines gesetzt ist) |
| `view`, `all_roles` | eine `view.role`, deren Domäne der Code hat; jede Rolle der View in ihrem Ordner |
| `namespace` | das Paket (Go, Java, Kotlin) oder der Namespace (C#); standardmäßig der von `paths.domain` |
| `jpa` | die Klassen von Java und Kotlin mit den JPA-Annotationen |
| `write` | schreibt ihn auch in den Workspace (das Modell neu, ein Repository nur, wenn es fehlt) |
| `content` | der Text jeder Datei in der Antwort |

`structure(schema, source, stage)` (beide `Option<&str>`) ist, was λORM aus den Datenbanken einer Quelle (`None`: alle
Quellen der Stage) in einer Stage (`None`: die erste) liest: Tabellen, Spalten mit ihren Typen, Schlüssel, Relationen
(die Aktion `infrastructure.read`).

```rust
use lambdaorm_gateway::admin::BuildRequest;

let built = admin.build("lab", &BuildRequest { language: Some("rust".into()), content: true, ..Default::default() }).await?;
for f in &built.files {
    std::fs::write(format!("src/domain/{}", f.path), f.content.as_deref().unwrap_or_default())?;
}
let structure = admin.structure("lab", None, None).await?;
```

## Über das MCP von management {#mcp}

`.with_transport(AdminTransport::Mcp)` schickt die Methoden, die ein Tool haben, an das MCP von management
(`POST {basePath}/admin/mcp`, Gateway ≥ 9.6, mit der Sitzung) und liefert, was sie über REST liefern:

| Methode | Tool |
| --- | --- |
| `me`, `workspaces` | `admin_me`, `admin_workspaces` |
| `create_workspace`, `remove_workspace` | `admin_workspace_create`¹, `admin_workspace_remove`¹ |
| `read_schema`, `write_schema`, `patch_schema` | `admin_schema_get`, `admin_schema_put`¹, `admin_schema_patch`¹ |
| `validate`, `references` | `admin_validate`, `admin_references` |
| `variables`, `set_variables` | `admin_variables`, `admin_variables_set`¹ |
| `build` | `admin_build` (`write: true`¹) |
| `structure` | `admin_structure` |
| `commands`, `preview`, `run` | `admin_commands`, `admin_command_preview`, `admin_command_run`¹ |
| `jobs`, `job` (and `wait_job`, `command`) | `admin_jobs`, `admin_job` |
| `login`, `logout`, `current`, `sessions`, `revoke`, `revoke_credential` | bleiben auf REST: die Sitzung ist `POST /sessions` |
| `send` | `ErrorCode::Unsupported`: `call_tool` verwenden |

¹ Ein Tool, das schreibt: Das Gateway hat es nur mit `mcp.adminWrites: true` (standardmäßig aus). Ohne das schlägt die
Methode mit `ErrorCode::Forbidden` und einer Meldung fehl, die `mcp.adminWrites` nennt.

`tools()` listet die Tools dieses MCP (`Vec<AdminTool { name, title, description, input_schema, annotations }>`) und
`call_tool(name, args)` ruft jedes davon auf, mit beiden Transporten. Die Tools ohne eigene Methode (`admin_files`,
`admin_file_content`, `admin_sources_check`, `admin_connection_test`, `admin_expressions`, `admin_expression_check`)
erreicht man mit `call_tool`. `initialize()` liefert, was der Server ist (vor den anderen Aufrufen nicht nötig: er ist
zustandslos).

```rust
use lambdaorm_gateway::admin::AdminTransport;

let mut admin = AdminClient::new("http://localhost:9292")?.with_transport(AdminTransport::Mcp);
admin.login(Credential::basic("modeler", &password), ClientInfo::default()).await?; // REST
let file = admin.read_schema("lab").await?; // admin_schema_get
let check = admin.call_tool("admin_sources_check", json!({ "schema": "lab" })).await?;
```

## Andere Routen {#send}

`send::<T>(method, path, body)` sendet jede Anfrage an management mit der Sitzung (ein Pfad unter der Basis, `/admin/…`)
und liest ihr JSON in `T`: für die Routen, für die der Client noch keine Methode hat. Nur REST. `method` ist eine
`reqwest::Method`, daher braucht das Crate `reqwest` als Abhängigkeit, um sie zu nutzen. Eine Route, die das Gateway
noch nicht hat, antwortet mit 501: `ErrorCode::Unsupported`.

## Fehler {#errors}

Ein Fehlschlag ist ein `lambdaorm_gateway::Error`, wie bei den Operationen der Daten ([Fehler](Errors.md)), mit dem
`status` der Antwort und dem `name` des Fehlers aus ihrem Body: Eine abgelaufene Sitzung ist `Unauthorized`; eine
fehlende Aktion `Forbidden`; ein ungültiges Schema `Invalid`. Eine seit dem Lesen geänderte Datei antwortet mit 412: Ihr
Code ist `Conflict`, mit der Version und dem Text, die es jetzt gibt, in ihren `details`.
