# Administration {#admin}

Das Paket `admin` (`github.com/lambda-orm/data-gateway/packages/client-go/admin`) ist der Client des Ports `management`
des Gateways: seine Sitzungen und seine Administration (`/admin`), die API, die [`dgw`](../cli/index.md) und die IDE
nutzen ([Administration](../../data-gateway/Admin.md)). Damit kann ein Programm Workspaces anlegen, die
`lambdaORM.yaml` lesen und schreiben, die λORM-Befehle (`push`, `pull`, `fetch`, `import`…) als Jobs ausführen und den
Code eines Schemas erzeugen.

```go
import "github.com/lambda-orm/data-gateway/packages/client-go/admin"

c, err := admin.New("http://localhost:9292")
if err != nil {
	return err
}
if _, err := c.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "my-tool"}); err != nil {
	return err
}
defer c.Logout(ctx)
file, err := c.ReadSchema(ctx, "lab")
```

## Der Client {#client}

`admin.New(baseURL, options...)`: die Basis-URL des management-Ports, `http(s)://host:port[/basePath]`, ohne
Anmeldedaten.

| Option | |
| --- | --- |
| `WithTransport(admin.REST \| admin.MCP)` | wie die Administration läuft: die REST-API von `/admin` (Standard) oder das [MCP von management](#mcp) |
| `WithSession(token)` | eine schon offene Sitzung, über ihr Token |
| `WithTimeout(d)` | die Zeit jeder Anfrage (Standard `gateway.DefaultTimeout`, 30 s) |
| `WithHeader(name, value)` | ein Header bei jeder Anfrage |
| `WithHTTPClient(client)` | ein eigener `*http.Client`: sein Transport, sein Proxy, seine Zertifikate |

## Sitzungen {#sessions}

`Login` öffnet eine Sitzung mit Anmeldedaten und behält ihr Token, das jede folgende Anfrage in
`X-Data-Gateway-Session` (`admin.SessionHeader`) sendet.

| Anmeldedaten | |
| --- | --- |
| `admin.Basic(user, password)` | ein Benutzer und sein Passwort (`Authorization: Basic`) |
| `admin.APIKey(key, header)` | ein API-Schlüssel, in `X-Api-Key` oder dem angegebenen Header (`""`: `X-Api-Key`) |
| `admin.Bearer(token)` | ein Token (ein JWT oder ein Schlüssel, den das Gateway als Bearer annimmt) |

| Methode | |
| --- | --- |
| `Login(ctx, credential, ClientInfo{App, Version, Kind})` | `*Login{ID, Token, Credential, Permissions, CreatedAt, ExpiresAt, IdleTimeoutMs}`; `ClientInfo` ist, was die IDE darüber anzeigt, wer sie geöffnet hat |
| `Logout(ctx)` | schließt die Sitzung |
| `Session()` | ihr Token (`""` vor `Login`) |
| `Current(ctx)` | die Sitzung, wie das Gateway sie auflistet (ID, Anmeldedaten, Zeitpunkte, IP, Client…) |
| `Sessions(ctx, all)` | die Sitzungen der Anmeldedaten; `all`, die aller Anmeldedaten (die Aktion `session.admin`) |
| `Revoke(ctx, id)` | beendet eine Sitzung: eine der eigenen Anmeldedaten, oder jede mit `session.admin` |
| `RevokeCredential(ctx, credential, exceptCurrent)` | beendet alle Sitzungen von Anmeldedaten (außer der eigenen mit `exceptCurrent`): wie viele |
| `Me(ctx)` | wer die Sitzung ist: ihr Benutzer, wie er hereinkam, seine Rollen der Administration und, pro Schema, seine Rolle, Stages und Aktionen |

Das Token ist geheim: Das Gateway speichert nur seinen Hash. Ein Programm, das oft läuft, kann es behalten und mit
`WithSession(token)` zurückkommen, bis es abläuft.

## Workspaces {#workspaces}

| Methode | |
| --- | --- |
| `Workspaces(ctx)` | die Workspaces, die die Sitzung liest: ihre Route, ihr Zustand und die Version ihrer Datei |
| `CreateWorkspace(ctx, NewWorkspace{Path, Template, CopyOf, Name, Description})` | legt einen Workspace unter `orm.workspacePath` an (leer oder als Kopie eines anderen Schemas) und bedient sein Schema (die Aktion `schema.admin`): `*Created{Path, Version, Status}` |
| `RemoveWorkspace(ctx, schema, confirm)` | verschiebt ihn nach `.trash` und bedient ihn nicht mehr; `confirm` wiederholt seine Route. Liefert, wohin er ging |
| `Variables(ctx, schema)` | die Variablen des Workspaces: die, die sein Schema nennt, und die, die seine `.env` definiert, nie ein Wert |
| `SetVariables(ctx, schema, set, remove)` | setzt und entfernt Variablen seiner `.env`; sein Schema lädt mit ihnen neu |

## Die lambdaORM.yaml {#schema}

| Methode | |
| --- | --- |
| `ReadSchema(ctx, schema)` | `*SchemaFile{Text, Version}`: ganz mit `config.read`, sonst die Abschnitte, die die Sitzung liest |
| `WriteSchema(ctx, schema, text, ifVersion)` | schreibt sie, wenn sie noch die gelesene Version ist; liefert die neue Version. Hat sie sich geändert, der Code `conflict` (412), mit der jetzigen Version und dem Text in `Error.Details` |
| `PatchSchema(ctx, schema, Patch{Op, At, Value, To, Expected})` | eine Änderung eines Elements, der Rest der Datei bleibt (`Op`: `set`, `add`, `remove`, `rename`; `At`: seine Namen, `["domain","entities","Products"]`; `Expected`: das Element, wie es gelesen wurde) |
| `References(ctx, schema, at)` | die Elemente, die eines verwenden: was ein `remove` ins Leere zeigen ließe |
| `Validate(ctx, text)` | die Probleme einer `lambdaORM.yaml`, mit ihrer Zeile |

```go
file, err := c.ReadSchema(ctx, "lab")
text := strings.Replace(file.Text, "length: 3", "length: 4", 1)
version, err := c.WriteSchema(ctx, "lab", text, file.Version)
if gateway.IsCode(err, gateway.CodeConflict) {
	// jemand anderes hat sie geschrieben: neu lesen
}

_, err = c.PatchSchema(ctx, "lab", admin.Patch{Op: "rename", At: []string{"domain", "entities", "Countries"}, To: "Nations"})
```

## Befehle als Jobs {#commands}

Die λORM-Befehle auf einer Stage laufen im Gateway als Jobs: `push`, `pull`, `fetch`, `drop`, `import`, `export`,
`introspect`, `incorporate`, `migrate`, `seed`, `test`, `version`…
([Schema-Synchronisation](../../schema/SchemaSynchronization.md)). Die, die etwas ändern, haben zuerst eine
**Vorschau**: was sie tun würden (die Anweisungen pro Quelle, und die, die Daten verlieren können; die Zeilen pro
Entität; den Diff der `lambdaORM.yaml`; die Seed-Dateien oder die rückgängig zu machenden Migrationen) und die ID, um
genau das auszuführen.

| Methode | |
| --- | --- |
| `Commands(ctx, schema)` | was die Sitzung ausführen darf: ihre Stages, pro Befehl ob sie darf, und der laufende Job |
| `Preview(ctx, schema, command, CommandRequest)` | `*Preview{PreviewID, Command, Stage, ExpiresAt, Raw}`; `Raw` ist die ganze Antwort |
| `Run(ctx, schema, command, RunRequest)` | startet ihn: der gestartete `*Job` (`version` antwortet sofort, sein `Result` ist die Antwort) |
| `Jobs(ctx, schema)`, `Job(ctx, schema, id)` | die Jobs, die das Gateway behält, die neuesten zuerst (ohne Ergebnis); einer, mit Ergebnis |
| `WaitJob(ctx, schema, id, interval)` | fragt den Job ab, bis er endet oder `ctx` endet (alle `interval`; 500 ms bei 0) |
| `Command(ctx, schema, command, CommandRequest, RunRequest)` | alles: die Vorschau (für die Befehle mit Vorschau: `push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), das Ausführen und das Warten. Ein fehlgeschlagener Job ist ein `*gateway.Error` mit seinem Status und seiner Meldung |

`CommandRequest`: `Stage` (leer: die Standard-Stage der Rolle), `Source` und `Entities` (von `fetch`, `push`, `drop`,
`pull`, `introspect`, `incorporate`), `Data` (der zu importierende Export oder die Daten, die `introspect` und
`incorporate` lesen, mit `Name` als Wurzelentität), `Version` (zu der `migrate` zurückgeht), `Columns`, `Names`,
`TablePrefix` und `Keep` (von `pull`). `RunRequest`: `PreviewID`, `AllowDestructive` (lässt `push` und `migrate`
ausführen, was Daten verlieren kann: die Aktion `destructive`), `Save` (behält einen Export im Workspace), `Functions`
(von `test`) und `Stage`, `Source`, `Entities` für die ohne Vorschau.

`Job`: `ID`, `Schema`, `Command`, `Stage`, `Source`, `Entities`, `Status` (`running`, `done`, `failed`; `Running()`),
`Credential`, `StartedAt`, `FinishedAt`, `Result` (JSON), `Error` (`JobError{Name, Message, Status}`), `File`.

```go
preview, err := c.Preview(ctx, "lab", "pull", admin.CommandRequest{})
fmt.Println(string(preview.Raw))                      // der Diff der lambdaORM.yaml
job, err := c.Command(ctx, "lab", "push", admin.CommandRequest{Stage: "default"}, admin.RunRequest{AllowDestructive: true})
fmt.Println(job.Status, string(job.Result))
```

## Code und Struktur {#build}

`Build(ctx, schema, BuildRequest)` erzeugt den Code der Domäne eines Schemas (die Aktion `sourceCode.write`), wie
`dgw build`: `*Built{Language, Base, Files}`, jede Datei `BuiltFile{Path, Bytes, Written, Content}`.

| `BuildRequest` | |
| --- | --- |
| `Language` | `node` (Standard), `go`, `csharp`, `java`, `kotlin`, `python`, `rust` |
| `Model`, `Repositories` | `*bool`: nur das Modell, nur die Repositories (beides, wenn keines gesetzt ist) |
| `View`, `AllRoles` | eine `view.role`, deren Domäne der Code hat; jede Rolle der View in ihrem Ordner |
| `Namespace` | das Paket (Go, Java, Kotlin) oder der Namespace (C#); standardmäßig der von `paths.domain` |
| `Jpa` | die Klassen von Java und Kotlin mit den JPA-Annotationen |
| `Write` | schreibt ihn auch in den Workspace (das Modell neu, ein Repository nur, wenn es fehlt) |
| `Content` | der Text jeder Datei in der Antwort |

`Structure(ctx, schema, source, stage)` ist, was λORM aus den Datenbanken einer Quelle (leer: alle Quellen der Stage)
in einer Stage (leer: die erste) liest: Tabellen, Spalten mit ihren Typen, Schlüssel, Relationen (die Aktion
`infrastructure.read`).

```go
built, err := c.Build(ctx, "lab", admin.BuildRequest{Language: "go", Content: true})
for _, f := range built.Files {
	os.WriteFile(filepath.Join("domain", f.Path), []byte(f.Content), 0o644)
}
structure, err := c.Structure(ctx, "lab", "", "")
```

## Über das MCP von management {#mcp}

`admin.WithTransport(admin.MCP)` schickt die Administration über das MCP von management (`POST {basePath}/admin/mcp`,
Gateway ≥ 9.6, zustandslos: kein vorheriges `initialize`) mit derselben Sitzung. Jede Methode mit einem Tool ruft es
auf und liefert denselben Typ wie über REST:

| Methode | Tool |
| --- | --- |
| `Me` | `admin_me` |
| `Workspaces`, `CreateWorkspace`, `RemoveWorkspace` | `admin_workspaces`, `admin_workspace_create`¹, `admin_workspace_remove`¹ |
| `ReadSchema`, `WriteSchema`, `PatchSchema`, `References`, `Validate` | `admin_schema_get`, `admin_schema_put`¹, `admin_schema_patch`¹, `admin_references`, `admin_validate` |
| `Variables`, `SetVariables` | `admin_variables`, `admin_variables_set`¹ |
| `Commands`, `Preview`, `Run`, `Jobs`, `Job`, `WaitJob`, `Command` | `admin_commands`, `admin_command_preview`, `admin_command_run`¹, `admin_jobs`, `admin_job` |
| `Build` | `admin_build` (mit `Write`¹); der Text der Dateien nur mit `Content`, wie über REST |
| `Structure` | `admin_structure` |
| `Login`, `Logout`, `Current`, `Sessions`, `Revoke`, `RevokeCredential`, `Do` | immer REST (`POST /sessions` öffnet die Sitzung) |

¹ Ein Tool, das schreibt: Das Gateway hat es nur mit `mcp.adminWrites: true` (standardmäßig aus). Ohne das liefert die
Methode den Code `forbidden`, ihre Meldung nennt `mcp.adminWrites`. Eine Methode ohne Tool liefert `unsupported`.

`Tools(ctx)` listet die Tools dieses MCP (`[]Tool{Name, Title, Description, InputSchema, Annotations}`) und
`CallTool(ctx, name, args)` ruft jedes davon auf, auf beiden Transporten: das JSON seines Ergebnisses oder ein
`*gateway.Error`.

```go
c, err := admin.New("http://localhost:9292", admin.WithTransport(admin.MCP))
_, err = c.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "my-tool"}) // REST
file, err := c.ReadSchema(ctx, "lab")                                                              // admin_schema_get
tools, err := c.Tools(ctx)
raw, err := c.CallTool(ctx, "admin_jobs", map[string]any{"schema": "lab"})
```

## Andere Routen {#do}

`Do(ctx, method, path, body, out)` sendet jede Anfrage an management mit der Sitzung (ein Pfad unter der Basis,
`/admin/…`) und dekodiert ihr JSON in `out` (`nil`: ignoriert): für die Routen, für die das Paket noch keine Methode
hat. Immer REST. Eine Route, die das Gateway noch nicht hat, antwortet mit 501: der Code `unsupported`.

## Fehler {#errors}

Ein Fehlschlag ist ein `*gateway.Error`, wie bei den Operationen der Daten ([Fehler](Errors.md)): Eine abgelaufene
Sitzung ist `unauthorized`; eine fehlende Aktion `forbidden`; eine seit dem Lesen geänderte Datei `conflict` (412) mit
`Details`; ein ungültiges Schema `invalid` mit seinen Problemen in `Details`.
