# Administration {#admin}

`AdminClient` ist der Client des Ports `management` eines Gateways (`http(s)://host:port[/basePath]`): die API, die
`dgw` und die IDE nutzen ([Administration](../../data-gateway/Admin.md)). Damit öffnet ein Programm eine Sitzung und
liest und schreibt dann die Workspaces und ihre `lambdaORM.yaml`, führt die Befehle von λORM auf einem Stage als Jobs
aus (`push`, `pull`, `fetch`, `import`, `introspect`…), erzeugt den Code eines Schemas und liest die Struktur seiner
Datenbanken.

```csharp
using LambdaOrm.DataGateway;

using var admin = new AdminClient("http://localhost:9292");
await admin.LoginAsync(AdminClient.ApiKey(Environment.GetEnvironmentVariable("LAB_API_KEY")!));
try
{
    var job = await admin.CommandAsync("lab", "push", new CommandRequest { Stage = "default" });
    Console.WriteLine($"{job.Command}: {job.Status}");
}
finally
{
    await admin.LogoutAsync();
}
```

## Erzeugen {#create}

```csharp
public AdminClient(string url, AdminOptions? options = null)
```

| `AdminOptions` | Standard | |
| --- | --- | --- |
| `Session` | | das Token einer schon geöffneten Sitzung (statt `LoginAsync`) |
| `Timeout` | 30 s | wie lange eine Anfrage wartet |
| `Headers` | | Header, die bei jeder Anfrage gesendet werden |
| `Handler` | | der `HttpMessageHandler` seines `HttpClient` (ein Proxy, ein Zertifikat, die Tests) |
| `Transport` | `AdminTransport.Rest` | REST (`/admin`) oder `AdminTransport.Mcp`, das [MCP von management](#mcp) |

`AdminClient` ist `IDisposable`: `using` gibt seinen `HttpClient` frei.

## Die Sitzung {#session}

| Methode | |
| --- | --- |
| `LoginAsync(credential, client)` | öffnet eine Sitzung; der Client behält ihr Token (`Session`) für die folgenden Anfragen; antwortet `Login` (`Id`, `Token`, `Credential`, `Permissions`, `CreatedAt`, `ExpiresAt`, `IdleTimeoutMs`) |
| `LogoutAsync()` | schließt die Sitzung |
| `CurrentAsync()` | die Sitzung des Clients |
| `MeAsync()` | wer die Sitzung ist: ihre Anmeldedaten, ihre Rollen und was sie erlauben, pro Schema |

Die Anmeldedaten von `LoginAsync` sind eines von:

| | Gesendet als |
| --- | --- |
| `AdminClient.Basic(user, password)` | `Authorization: Basic` |
| `AdminClient.ApiKey(key, header)` | `X-Api-Key`, oder der angegebene Header |
| `AdminClient.Bearer(token)` | `Authorization: Bearer` (ein Token eines Identity Providers) |

`ClientInfo(App, Version, Kind)` sagt, wer sie öffnet (`kind`: `cli`, `ide`, `app`), für das Log des Gateways. Das
Token der Sitzung geht im Header `X-Data-Gateway-Session` (`AdminClient.SessionHeader`); das Gateway speichert nur
seinen Hash, halten Sie es also geheim. Ein Programm, das mehrmals läuft, kann `Login.Token` speichern und als
`AdminOptions.Session` übergeben.

## Workspaces und die lambdaORM.yaml {#workspaces}

| Methode | Antwortet |
| --- | --- |
| `WorkspacesAsync()` | die Schemas (ihre Workspaces), die die Sitzung sieht, mit ihrem Zustand |
| `CreateWorkspaceAsync(new NewWorkspace(path, template, copyOf, name, description))` | `Created(Path, Version, Status)`: ein neuer Workspace, leer, aus einer Vorlage oder als Kopie eines anderen Schemas, sofort angeboten |
| `ReadSchemaAsync(schema)` | `SchemaFile(Text, Version)`: die `lambdaORM.yaml` und ihre Version |
| `WriteSchemaAsync(schema, text, ifVersion)` | die neue Version: schreibt die `lambdaORM.yaml`, wenn sie noch `ifVersion` ist und gültig bleibt; das Schema lädt neu |
| `VariablesAsync(schema)` | die Variablen des Schemas: ihre Namen, ob sie einen Wert haben, woher er kommt (nie ihre Werte) |

```csharp
var file = await admin.ReadSchemaAsync("lab");
var text = file.Text.Replace("length: 3", "length: 4");
var version = await admin.WriteSchemaAsync("lab", text, file.Version);   // a conflict if someone wrote it meanwhile
```

`schema` ist die Route des Schemas (`"lab"`, `"iot/v1"`; `""` für das an der Wurzel).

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
| `PreviewAsync(schema, command, request)` | `JsonObject`: was der Befehl tun würde, und seine `previewId` |
| `RunAsync(schema, command, run)` | `Job`: der gestartete Job (`version` antwortet sofort: sein `Result` ist die Antwort) |
| `JobsAsync(schema)` | `List<Job>`: die Jobs des Schemas, der neueste zuerst, ohne ihr Ergebnis |
| `JobAsync(schema, id)` | `Job`: ein Job, mit seinem Ergebnis |
| `WaitJobAsync(schema, id, interval)` | fragt alle `interval` (standardmäßig 500 ms) nach einem Job, bis er fertig ist |
| `CommandAsync(schema, command, request, run)` | von der Vorschau bis zum Ergebnis: die Vorschau, wenn der Befehl eine hat, die Ausführung und das Warten; ein gescheiterter Job ist eine `GatewayException` mit seinem Status und seiner Meldung |

`CommandRequest` ist, worauf ein Befehl läuft:

| `CommandRequest` | |
| --- | --- |
| `Stage` | der Stage (null: der Standard der Rolle der Sitzung) |
| `Source`, `Entities` | nur diese Source, nur diese Entitäten (`fetch`, `push`, `drop`, `pull`, `introspect`, `incorporate`) |
| `Data`, `Name` | der Export für `import`; die Daten, die `introspect` und `incorporate` lesen, und `Name`, ihre Wurzelentität |
| `Version` | die Version, zu der `migrate` zurückgeht |
| `Columns`, `Names`, `TablePrefix`, `Keep` | `pull`: die Spalten jeder Tabelle, die Namen der Entitäten, das Präfix der Tabellen, behalten, was die Datenbanken nicht haben |

`RunRequest` ist, wie er läuft: `PreviewId` (die Vorschau, die er ausführt), `AllowDestructive` (lässt `push` und
`migrate` ausführen, was Daten verlieren kann), `Save` (behält einen `export` im Workspace), `Functions` (die, die
`test` ausführt), und `Stage`, `Source`, `Entities` für die Befehle ohne Vorschau.

`Job` hat `Id`, `Schema`, `Command`, `Stage`, `Status` (`running`, `done`, `failed`; `Running`), `Credential`,
`StartedAt`, `FinishedAt`, `Result`, `Error` (`JobError(Name, Message, Status)`) und `File` (die Datei, die er schrieb).

```csharp
// pull: its preview (the diff of the lambdaORM.yaml), then the run
var preview = await admin.PreviewAsync("lab", "pull");
Console.WriteLine($"+{preview["diff"]?["added"]} -{preview["diff"]?["removed"]} lines");
var pulled = await admin.CommandAsync("lab", "pull");

// introspect: the entities of some data in the schema, and their tables
var request = new CommandRequest { Data = JsonNode.Parse(File.ReadAllText("countries.json")), Name = "Countries" };
var job = await admin.CommandAsync("lab", "introspect", request);

// a push that can lose data
var push = await admin.CommandAsync("lab", "push", new CommandRequest { Stage = "default" },
    new RunRequest { AllowDestructive = true });
```

Eine Vorschau gilt 10 Minuten und nur, solange die `lambdaORM.yaml` die ist, mit der sie erstellt wurde; ein anderer
Befehl desselben Schemas, während einer läuft, antwortet `409`. Die Jobs liegen im Speicher: Ein Neustart des Gateways
vergisst sie (ihre Einträge bleiben in `orm_state/jobs/`).

## Der Code und die Struktur {#build}

| Methode | Antwortet |
| --- | --- |
| `BuildAsync(schema, request)` | `Built(Language, Base, Files)`: der Code der Domäne für eine Sprache, wie [`dgw build`](Repositories.md#build); jede `BuiltFile(Path, Bytes, Written, Content)` |
| `StructureAsync(schema, source, stage)` | was λORM von den Datenbanken einer Source (null: alle Sources des Stages) in einem Stage (null: der erste) liest: Tabellen, Spalten, Typen, Schlüssel, Relationen |

`BuildRequest`: `Language` (`node`, `go`, `csharp`, `java`, `kotlin`, `python`, `rust`), `Model`, `Repositories`,
`View`, `Namespace`, `AllRoles`, `Write` (auch in den Workspace) und `Content` (den Text jeder Datei antworten).

```csharp
var built = await admin.BuildAsync("lab", new BuildRequest { Language = "csharp", Content = true });
foreach (var f in built.Files)
    File.WriteAllText(Path.Combine("Domain", f.Path), f.Content);

var structure = await admin.StructureAsync("lab");
var tables = structure!["mappings"]![0]!["entities"]!.AsArray().Select(e => e!["name"]!.GetValue<string>());
```

`RequestAsync(method, path, body)` ruft jede andere Route des management-Ports mit der Sitzung auf (nur REST).

## Über das MCP von management {#mcp}

Mit `new AdminOptions { Transport = AdminTransport.Mcp }` gehen die Methoden über die Tools des MCP von management
(`POST {basePath}/admin/mcp`, Gateway ≥ 9.6) und antworten dieselben Typen wie über REST. Die Sitzung wird immer über
REST geöffnet.

```csharp
using var admin = new AdminClient("http://localhost:9292", new AdminOptions { Transport = AdminTransport.Mcp });
await admin.LoginAsync(AdminClient.Basic("admin", password));   // the session: always REST
var schema = await admin.ReadSchemaAsync("northwind");           // admin_schema_get
var tools = await admin.ToolsAsync();                            // the tools the session can call
var valid = await admin.CallToolAsync("admin_validate", new { text = schema.Text });
```

| Methode | Über MCP |
| --- | --- |
| `MeAsync` | `admin_me` |
| `WorkspacesAsync`, `CreateWorkspaceAsync` | `admin_workspaces`, `admin_workspace_create` |
| `ReadSchemaAsync`, `WriteSchemaAsync` | `admin_schema_get`, `admin_schema_put` |
| `VariablesAsync` | `admin_variables` |
| `PreviewAsync`, `RunAsync` | `admin_command_preview`, `admin_command_run` |
| `JobsAsync`, `JobAsync` (und `WaitJobAsync`, `CommandAsync` darauf) | `admin_jobs`, `admin_job` |
| `BuildAsync` | `admin_build` (der Text der Dateien nur mit `Content`, wie bei REST) |
| `StructureAsync` | `admin_structure` |
| `LoginAsync`, `LogoutAsync`, `CurrentAsync` | REST (`/sessions`): die Sitzung, mit der die Tools laufen |
| `RequestAsync` | `ErrorCode.Unsupported`: eine Route von REST; über MCP `CallToolAsync` |
| `ToolsAsync()`, `CallToolAsync(name, args)` | `tools/list` und `tools/call` eines beliebigen Tools, auf beiden Transporten |

`ToolsAsync()` antwortet `List<AdminTool>` (`Name`, `Title`, `Description`, `InputSchema`, `Annotations`).
`CallToolAsync` erreicht die Tools ohne Methode: `admin_schema_patch` (eine Änderung eines Elements der
`lambdaORM.yaml`), `admin_references`, `admin_variables_set`, `admin_files`, `admin_file_content`, `admin_commands`,
`admin_sources_check`, `admin_connection_test`, `admin_validate`, `admin_expressions`, `admin_expression_check`,
`admin_workspace_remove`.

### mcp.adminWrites {#admin-writes}

Die Tools, die schreiben (`admin_workspace_create`, `admin_workspace_remove`, `admin_schema_put`,
`admin_schema_patch`, `admin_variables_set`, `admin_command_run`, `admin_connection_test`, und `admin_build` mit
`Write`), gibt es nur, wenn das Gateway `mcp.adminWrites: true` hat (standardmäßig false): Ein Agent schlägt eine
Änderung vor, und eine Person wendet sie an. Ohne das scheitern sie mit `ErrorCode.Forbidden`, und die Meldung nennt
`mcp.adminWrites`. Über REST brauchen dieselben Methoden nur die Berechtigungen der Sitzung.

```yaml
# data-gateway.config.yaml
mcp:
  adminWrites: true
```
