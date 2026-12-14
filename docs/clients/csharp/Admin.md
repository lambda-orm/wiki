# Administration {#admin}

`AdminClient` is the client of the `management` port of a gateway (`http(s)://host:port[/basePath]`): the API that
`dgw` and the IDE use ([Administration](../../data-gateway/Admin.md)). With it a program opens a session and then
reads and writes the workspaces and their `lambdaORM.yaml`, runs the commands of λORM on a stage as jobs (`push`,
`pull`, `fetch`, `import`, `introspect`…), generates the code of a schema and reads the structure of its databases.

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

## Creating it {#create}

```csharp
public AdminClient(string url, AdminOptions? options = null)
```

| `AdminOptions` | Default | |
| --- | --- | --- |
| `Session` | | the token of a session already opened (instead of `LoginAsync`) |
| `Timeout` | 30 s | how long a request waits |
| `Headers` | | headers sent in every request |
| `Handler` | | the `HttpMessageHandler` of its `HttpClient` (a proxy, a certificate, the tests) |
| `Transport` | `AdminTransport.Rest` | REST (`/admin`) or `AdminTransport.Mcp`, the [MCP of management](#mcp) |

`AdminClient` is `IDisposable`: `using` lets go of its `HttpClient`.

## The session {#session}

| Method | |
| --- | --- |
| `LoginAsync(credential, client)` | opens a session; the client keeps its token (`Session`) for the requests that follow; answers `Login` (`Id`, `Token`, `Credential`, `Permissions`, `CreatedAt`, `ExpiresAt`, `IdleTimeoutMs`) |
| `LogoutAsync()` | closes the session |
| `CurrentAsync()` | the session of the client |
| `MeAsync()` | who the session is: its credential, its roles and what they let it do, by schema |

The credential of `LoginAsync` is one of:

| | Sent as |
| --- | --- |
| `AdminClient.Basic(user, password)` | `Authorization: Basic` |
| `AdminClient.ApiKey(key, header)` | `X-Api-Key`, or the header given |
| `AdminClient.Bearer(token)` | `Authorization: Bearer` (a token of an identity provider) |

`ClientInfo(App, Version, Kind)` says who opens it (`kind`: `cli`, `ide`, `app`), for the log of the gateway. The token
of the session goes in the header `X-Data-Gateway-Session` (`AdminClient.SessionHeader`); the gateway keeps only its
hash, so keep it secret. A program that runs several times can save `Login.Token` and pass it as
`AdminOptions.Session`.

## Workspaces and the lambdaORM.yaml {#workspaces}

| Method | Answers |
| --- | --- |
| `WorkspacesAsync()` | the schemas (their workspaces) the session sees, with their state |
| `CreateWorkspaceAsync(new NewWorkspace(path, template, copyOf, name, description))` | `Created(Path, Version, Status)`: a new workspace, empty, from a template or a copy of another schema, served at once |
| `ReadSchemaAsync(schema)` | `SchemaFile(Text, Version)`: the `lambdaORM.yaml` and its version |
| `WriteSchemaAsync(schema, text, ifVersion)` | the new version: writes the `lambdaORM.yaml` if it is still `ifVersion` and stays valid; the schema reloads |
| `VariablesAsync(schema)` | the variables of the schema: their names, whether they have a value, where it comes from (never their values) |

```csharp
var file = await admin.ReadSchemaAsync("lab");
var text = file.Text.Replace("length: 3", "length: 4");
var version = await admin.WriteSchemaAsync("lab", text, file.Version);   // a conflict if someone wrote it meanwhile
```

`schema` is the route of the schema (`"lab"`, `"iot/v1"`; `""` for the one at the root).

## Commands and jobs {#commands}

A command of λORM runs in the gateway as a **job**, one at a time per schema. Those that change the databases or the
schema have a **preview**: what they would run (the sentences, the rows, the diff of the `lambdaORM.yaml`) and a
`previewId`; the run does exactly that preview.

| Command | Preview | What it does |
| --- | --- | --- |
| `version`, `fetch`, `export`, `migrations`, `test` | no | the versions; the differences between the databases and the schema; the data of the stage; the history of the migrations; the tests of the projects |
| `push`, `drop`, `migrate` | yes | the structure of the databases of the stage |
| `import`, `seed` | yes | data into the stage |
| `pull`, `introspect`, `incorporate` | yes | the schema from the databases, or from some data |

The commands and their permissions: [Administration](../../data-gateway/Admin.md#administration) and
[Schema synchronization](../../schema/SchemaSynchronization.md).

| Method | Answers |
| --- | --- |
| `PreviewAsync(schema, command, request)` | `JsonObject`: what the command would do, and its `previewId` |
| `RunAsync(schema, command, run)` | `Job`: the job started (`version` answers at once: its `Result` is the answer) |
| `JobsAsync(schema)` | `List<Job>`: the jobs of the schema, the newest first, without their result |
| `JobAsync(schema, id)` | `Job`: one job, with its result |
| `WaitJobAsync(schema, id, interval)` | asks for a job every `interval` (500 ms by default) until it finishes |
| `CommandAsync(schema, command, request, run)` | from the preview to the result: the preview when the command has one, the run and the wait; a job that failed is a `GatewayException` with its status and message |

`CommandRequest` is what a command runs on:

| `CommandRequest` | |
| --- | --- |
| `Stage` | the stage (null: the default of the role of the session) |
| `Source`, `Entities` | only this source, only these entities (`fetch`, `push`, `drop`, `pull`, `introspect`, `incorporate`) |
| `Data`, `Name` | the export to `import`; the data `introspect` and `incorporate` read, and `Name`, its root entity |
| `Version` | the version `migrate` goes back to |
| `Columns`, `Names`, `TablePrefix`, `Keep` | `pull`: the columns of each table, the names of the entities, the prefix of the tables, keep what the databases don't have |

`RunRequest` is how it runs: `PreviewId` (the preview it does), `AllowDestructive` (lets `push` and `migrate` run what
can lose data), `Save` (keeps an `export` in the workspace), `Functions` (those `test` runs), and `Stage`, `Source`,
`Entities` for the commands without a preview.

`Job` has `Id`, `Schema`, `Command`, `Stage`, `Status` (`running`, `done`, `failed`; `Running`), `Credential`,
`StartedAt`, `FinishedAt`, `Result`, `Error` (`JobError(Name, Message, Status)`) and `File` (the file it wrote).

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

A preview is valid for 10 minutes and only while the `lambdaORM.yaml` is the one it was made with; another command of
the same schema while one runs answers `409`. The jobs are kept in memory: a restart of the gateway forgets them (their
records stay in `orm_state/jobs/`).

## The code and the structure {#build}

| Method | Answers |
| --- | --- |
| `BuildAsync(schema, request)` | `Built(Language, Base, Files)`: the code of the domain for a language, as [`dgw build`](Repositories.md#build); each `BuiltFile(Path, Bytes, Written, Content)` |
| `StructureAsync(schema, source, stage)` | what λORM reads of the databases of a source (null: every source of the stage) in a stage (null: the first): tables, columns, types, keys, relations |

`BuildRequest`: `Language` (`node`, `go`, `csharp`, `java`, `kotlin`, `python`, `rust`), `Model`, `Repositories`,
`View`, `Namespace`, `AllRoles`, `Write` (also in the workspace) and `Content` (answer the text of each file).

```csharp
var built = await admin.BuildAsync("lab", new BuildRequest { Language = "csharp", Content = true });
foreach (var f in built.Files)
    File.WriteAllText(Path.Combine("Domain", f.Path), f.Content);

var structure = await admin.StructureAsync("lab");
var tables = structure!["mappings"]![0]!["entities"]!.AsArray().Select(e => e!["name"]!.GetValue<string>());
```

`RequestAsync(method, path, body)` calls any other route of the management port with the session (REST only).

## Over the MCP of management {#mcp}

With `new AdminOptions { Transport = AdminTransport.Mcp }` the methods go through the tools of the MCP of management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6) and answer the same types as over REST. The session is always opened over
REST.

```csharp
using var admin = new AdminClient("http://localhost:9292", new AdminOptions { Transport = AdminTransport.Mcp });
await admin.LoginAsync(AdminClient.Basic("admin", password));   // the session: always REST
var schema = await admin.ReadSchemaAsync("northwind");           // admin_schema_get
var tools = await admin.ToolsAsync();                            // the tools the session can call
var valid = await admin.CallToolAsync("admin_validate", new { text = schema.Text });
```

| Method | Over MCP |
| --- | --- |
| `MeAsync` | `admin_me` |
| `WorkspacesAsync`, `CreateWorkspaceAsync` | `admin_workspaces`, `admin_workspace_create` |
| `ReadSchemaAsync`, `WriteSchemaAsync` | `admin_schema_get`, `admin_schema_put` |
| `VariablesAsync` | `admin_variables` |
| `PreviewAsync`, `RunAsync` | `admin_command_preview`, `admin_command_run` |
| `JobsAsync`, `JobAsync` (and `WaitJobAsync`, `CommandAsync` on them) | `admin_jobs`, `admin_job` |
| `BuildAsync` | `admin_build` (the text of the files only with `Content`, as REST) |
| `StructureAsync` | `admin_structure` |
| `LoginAsync`, `LogoutAsync`, `CurrentAsync` | REST (`/sessions`): the session the tools run with |
| `RequestAsync` | `ErrorCode.Unsupported`: a route of REST; over MCP, `CallToolAsync` |
| `ToolsAsync()`, `CallToolAsync(name, args)` | `tools/list` and `tools/call` of any tool, on either transport |

`ToolsAsync()` answers `List<AdminTool>` (`Name`, `Title`, `Description`, `InputSchema`, `Annotations`).
`CallToolAsync` reaches the tools that have no method: `admin_schema_patch` (one change of one element of the
`lambdaORM.yaml`), `admin_references`, `admin_variables_set`, `admin_files`, `admin_file_content`, `admin_commands`,
`admin_sources_check`, `admin_connection_test`, `admin_validate`, `admin_expressions`, `admin_expression_check`,
`admin_workspace_remove`.

### mcp.adminWrites {#admin-writes}

The tools that write (`admin_workspace_create`, `admin_workspace_remove`, `admin_schema_put`, `admin_schema_patch`,
`admin_variables_set`, `admin_command_run`, `admin_connection_test`, and `admin_build` with `Write`) exist only when the
gateway has `mcp.adminWrites: true` (false by default): an agent proposes a change and a person applies it. Without
it they fail with `ErrorCode.Forbidden`, and the message names `mcp.adminWrites`. Over REST the same methods only need
the permissions of the session.

```yaml
# data-gateway.config.yaml
mcp:
  adminWrites: true
```
