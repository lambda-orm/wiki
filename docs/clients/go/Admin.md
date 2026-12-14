# Administration {#admin}

The package `admin` (`github.com/lambda-orm/data-gateway/packages/client-go/admin`) is the client of the `management`
port of the gateway: its sessions and its administration (`/admin`), the API that [`dgw`](../cli/index.md) and the IDE
use ([Administration](../../data-gateway/Admin.md)). With it a program can create workspaces, read and write the
`lambdaORM.yaml`, run the commands of λORM (`push`, `pull`, `fetch`, `import`…) as jobs and generate the code of a
schema.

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

## The client {#client}

`admin.New(baseURL, options...)`: the base URL of the management port, `http(s)://host:port[/basePath]`, without a
credential.

| Option | |
| --- | --- |
| `WithTransport(admin.REST \| admin.MCP)` | how the administration goes: the REST API of `/admin` (default) or the [MCP of management](#mcp) |
| `WithSession(token)` | a session already open, by its token |
| `WithTimeout(d)` | the time of each request (default `gateway.DefaultTimeout`, 30 s) |
| `WithHeader(name, value)` | a header on every request |
| `WithHTTPClient(client)` | an `*http.Client` of your own: its transport, its proxy, its certificates |

## Sessions {#sessions}

`Login` opens a session with a credential and keeps its token, sent in `X-Data-Gateway-Session`
(`admin.SessionHeader`) by every request that follows.

| Credential | |
| --- | --- |
| `admin.Basic(user, password)` | a user and its password (`Authorization: Basic`) |
| `admin.APIKey(key, header)` | an API key, in `X-Api-Key` or the header given (`""`: `X-Api-Key`) |
| `admin.Bearer(token)` | a token (a JWT, or a key the gateway takes as Bearer) |

| Method | |
| --- | --- |
| `Login(ctx, credential, ClientInfo{App, Version, Kind})` | `*Login{ID, Token, Credential, Permissions, CreatedAt, ExpiresAt, IdleTimeoutMs}`; `ClientInfo` is what the IDE lists of who opened it |
| `Logout(ctx)` | closes the session |
| `Session()` | its token (`""` before `Login`) |
| `Current(ctx)` | the session as the gateway lists it (id, credential, dates, ip, client…) |
| `Sessions(ctx, all)` | the sessions of the credential; `all`, every credential's (the action `session.admin`) |
| `Revoke(ctx, id)` | ends a session: one of its own credential, or any with `session.admin` |
| `RevokeCredential(ctx, credential, exceptCurrent)` | ends every session of a credential (but its own with `exceptCurrent`): how many |
| `Me(ctx)` | who the session is: its user, how it came in, its roles of the administration and, by schema, its role, stages and actions |

The token is secret: the gateway keeps only its hash. A program that runs often can keep it and come back with
`WithSession(token)` until it expires.

## Workspaces {#workspaces}

| Method | |
| --- | --- |
| `Workspaces(ctx)` | the workspaces the session reads: their route, state and the version of their file |
| `CreateWorkspace(ctx, NewWorkspace{Path, Template, CopyOf, Name, Description})` | creates a workspace under `orm.workspacePath` (empty, or a copy of another schema) and serves its schema (the action `schema.admin`): `*Created{Path, Version, Status}` |
| `RemoveWorkspace(ctx, schema, confirm)` | moves it to `.trash` and stops serving it; `confirm` repeats its route. Answers where it went |
| `Variables(ctx, schema)` | the variables of the workspace: those its schema names and those its `.env` defines, never a value |
| `SetVariables(ctx, schema, set, remove)` | sets and removes variables of its `.env`; its schema reloads with them |

## The lambdaORM.yaml {#schema}

| Method | |
| --- | --- |
| `ReadSchema(ctx, schema)` | `*SchemaFile{Text, Version}`: all of it with `config.read`, else the sections the session reads |
| `WriteSchema(ctx, schema, text, ifVersion)` | writes it if it is still the version read; answers the new version. If it changed, the code `conflict` (412), with the version and text there are now in `Error.Details` |
| `PatchSchema(ctx, schema, Patch{Op, At, Value, To, Expected})` | one change of one element, keeping the rest of the file (`Op`: `set`, `add`, `remove`, `rename`; `At`: its names, `["domain","entities","Products"]`; `Expected`: the element as it was read) |
| `References(ctx, schema, at)` | the elements that use one: what a `remove` would leave pointing to nothing |
| `Validate(ctx, text)` | the issues of a `lambdaORM.yaml`, with their line |

```go
file, err := c.ReadSchema(ctx, "lab")
text := strings.Replace(file.Text, "length: 3", "length: 4", 1)
version, err := c.WriteSchema(ctx, "lab", text, file.Version)
if gateway.IsCode(err, gateway.CodeConflict) {
	// someone else wrote it: read it again
}

_, err = c.PatchSchema(ctx, "lab", admin.Patch{Op: "rename", At: []string{"domain", "entities", "Countries"}, To: "Nations"})
```

## Commands as jobs {#commands}

The commands of λORM on a stage run in the gateway as jobs: `push`, `pull`, `fetch`, `drop`, `import`, `export`,
`introspect`, `incorporate`, `migrate`, `seed`, `test`, `version`… ([Schema synchronization](../../schema/SchemaSynchronization.md)).
Those that change something have a **preview** first: what they would do (the sentences by source, and those that can
lose data; the rows by entity; the diff of the `lambdaORM.yaml`; the seed files or the migrations to undo) and the id to
run exactly that.

| Method | |
| --- | --- |
| `Commands(ctx, schema)` | what the session may run: its stages, by command whether it may, and the job running |
| `Preview(ctx, schema, command, CommandRequest)` | `*Preview{PreviewID, Command, Stage, ExpiresAt, Raw}`; `Raw` is the whole answer |
| `Run(ctx, schema, command, RunRequest)` | starts it: the `*Job` started (`version` answers at once, its `Result` is the answer) |
| `Jobs(ctx, schema)`, `Job(ctx, schema, id)` | the jobs the gateway keeps, newest first (without their result); one, with its result |
| `WaitJob(ctx, schema, id, interval)` | asks for the job until it finishes, or `ctx` ends (every `interval`; 500 ms if 0) |
| `Command(ctx, schema, command, CommandRequest, RunRequest)` | all of it: the preview (for the commands with one: `push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), the run and the wait. A job that failed is a `*gateway.Error` with its status and message |

`CommandRequest`: `Stage` (empty: the default of the role), `Source` and `Entities` (of `fetch`, `push`, `drop`,
`pull`, `introspect`, `incorporate`), `Data` (the export to import, or the data `introspect` and `incorporate` read,
with `Name` its root entity), `Version` (the one `migrate` goes back to), `Columns`, `Names`, `TablePrefix` and `Keep`
(of `pull`). `RunRequest`: `PreviewID`, `AllowDestructive` (lets `push` and `migrate` run what can lose data: the
action `destructive`), `Save` (keeps an export in the workspace), `Functions` (of `test`), and `Stage`, `Source`,
`Entities` for those without a preview.

`Job`: `ID`, `Schema`, `Command`, `Stage`, `Source`, `Entities`, `Status` (`running`, `done`, `failed`; `Running()`),
`Credential`, `StartedAt`, `FinishedAt`, `Result` (JSON), `Error` (`JobError{Name, Message, Status}`), `File`.

```go
preview, err := c.Preview(ctx, "lab", "pull", admin.CommandRequest{})
fmt.Println(string(preview.Raw))                      // the diff of the lambdaORM.yaml
job, err := c.Command(ctx, "lab", "push", admin.CommandRequest{Stage: "default"}, admin.RunRequest{AllowDestructive: true})
fmt.Println(job.Status, string(job.Result))
```

## Code and structure {#build}

`Build(ctx, schema, BuildRequest)` generates the code of the domain of a schema (the action `sourceCode.write`), as
`dgw build` does: `*Built{Language, Base, Files}`, each file `BuiltFile{Path, Bytes, Written, Content}`.

| `BuildRequest` | |
| --- | --- |
| `Language` | `node` (default), `go`, `csharp`, `java`, `kotlin`, `python`, `rust` |
| `Model`, `Repositories` | `*bool`: only the model, only the repositories (both when neither is set) |
| `View`, `AllRoles` | a `view.role` whose domain the code has; each role of the view in its folder |
| `Namespace` | the package (Go, Java, Kotlin) or the namespace (C#); by default, the one of `paths.domain` |
| `Jpa` | the classes of Java and Kotlin with the annotations of JPA |
| `Write` | also write it in the workspace (the model rewritten, a repository only when it isn't there) |
| `Content` | the text of each file in the answer |

`Structure(ctx, schema, source, stage)` is what λORM reads of the databases of a source (empty: every source of the
stage) in a stage (empty: the first one): tables, columns with their types, keys, relations (the action
`infrastructure.read`).

```go
built, err := c.Build(ctx, "lab", admin.BuildRequest{Language: "go", Content: true})
for _, f := range built.Files {
	os.WriteFile(filepath.Join("domain", f.Path), []byte(f.Content), 0o644)
}
structure, err := c.Structure(ctx, "lab", "", "")
```

## Over the MCP of management {#mcp}

`admin.WithTransport(admin.MCP)` sends the administration through the MCP of management (`POST {basePath}/admin/mcp`,
gateway ≥ 9.6, stateless: no `initialize` first) with the same session. Each method with a tool calls it and answers
the same type as over REST:

| Method | Tool |
| --- | --- |
| `Me` | `admin_me` |
| `Workspaces`, `CreateWorkspace`, `RemoveWorkspace` | `admin_workspaces`, `admin_workspace_create`¹, `admin_workspace_remove`¹ |
| `ReadSchema`, `WriteSchema`, `PatchSchema`, `References`, `Validate` | `admin_schema_get`, `admin_schema_put`¹, `admin_schema_patch`¹, `admin_references`, `admin_validate` |
| `Variables`, `SetVariables` | `admin_variables`, `admin_variables_set`¹ |
| `Commands`, `Preview`, `Run`, `Jobs`, `Job`, `WaitJob`, `Command` | `admin_commands`, `admin_command_preview`, `admin_command_run`¹, `admin_jobs`, `admin_job` |
| `Build` | `admin_build` (with `Write`¹); the text of the files only with `Content`, as over REST |
| `Structure` | `admin_structure` |
| `Login`, `Logout`, `Current`, `Sessions`, `Revoke`, `RevokeCredential`, `Do` | always REST (`POST /sessions` opens the session) |

¹ A tool that writes: the gateway has it only with `mcp.adminWrites: true` (off by default). Without it the method
answers the code `forbidden`, its message naming `mcp.adminWrites`. A method with no tool answers `unsupported`.

`Tools(ctx)` lists the tools of that MCP (`[]Tool{Name, Title, Description, InputSchema, Annotations}`) and
`CallTool(ctx, name, args)` calls any of them, on either transport: the JSON of its result, or a `*gateway.Error`.

```go
c, err := admin.New("http://localhost:9292", admin.WithTransport(admin.MCP))
_, err = c.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "my-tool"}) // REST
file, err := c.ReadSchema(ctx, "lab")                                                              // admin_schema_get
tools, err := c.Tools(ctx)
raw, err := c.CallTool(ctx, "admin_jobs", map[string]any{"schema": "lab"})
```

## Other routes {#do}

`Do(ctx, method, path, body, out)` sends any request of management with the session (a path under the base,
`/admin/…`) and decodes its JSON into `out` (`nil`: ignored): for the routes the package has no method for yet. Always
REST. A route the gateway doesn't have yet answers 501: the code `unsupported`.

## Errors {#errors}

A failure is a `*gateway.Error`, the same as in the operations of the data ([Errors](Errors.md)): a session that
expired is `unauthorized`; a missing action, `forbidden`; a file that changed since it was read, `conflict` (412) with
`Details`; a schema that is not valid, `invalid` with its issues in `Details`.
