# Administration {#admin}

The module `admin` (`lambdaorm_gateway::admin`) is the client of the `management` port of the gateway: its sessions
and its administration (`/admin`), the API that [`dgw`](../cli/index.md) and the IDE use
([Administration](../../data-gateway/Admin.md)). With it a program can create workspaces, read and write the
`lambdaORM.yaml`, run the commands of λORM (`push`, `pull`, `fetch`, `import`…) as jobs and generate the code of a
schema.

```rust
use lambdaorm_gateway::admin::{AdminClient, ClientInfo, Credential};

let mut admin = AdminClient::new("http://localhost:9292")?;
admin.login(Credential::api_key(&std::env::var("LAB_API_KEY")?, None), ClientInfo { app: Some("my-tool".into()), ..Default::default() }).await?;
let file = admin.read_schema("lab").await?;
admin.logout().await?;
```

## The client {#client}

`AdminClient::new(base_url)`: the base URL of the management port, `http(s)://host:port[/basePath]`, without a
credential (a credential or a query in the URL is `ErrorCode::Invalid`). The rest is a builder:

| | |
| --- | --- |
| `.with_transport(AdminTransport::Rest \| AdminTransport::Mcp)` | how the administration goes: the REST API of `/admin` (default) or the [MCP of management](#mcp); `.transport()` tells which |
| `.with_session(token)` | a session already open, by its token |
| `.with_timeout(Duration)` | the time of each request (default `DEFAULT_TIMEOUT`, 30 s) |
| `.with_header(name, value)` | a header on every request |

## Sessions {#sessions}

`login` opens a session with a credential and keeps its token, sent in `X-Data-Gateway-Session` by every request that
follows. `login` and `logout` take `&mut self`.

| Credential | |
| --- | --- |
| `Credential::basic(user, password)` | a user and its password (`Authorization: Basic`) |
| `Credential::api_key(key, header)` | an API key, in `X-Api-Key` or the header given (`None`: `X-Api-Key`) |
| `Credential::bearer(token)` | a token (a JWT, or a key the gateway takes as Bearer) |

| Method | |
| --- | --- |
| `login(credential, ClientInfo { app, version, kind })` | `Login { id, token, credential, permissions, created_at, expires_at, idle_timeout_ms }`; `ClientInfo` is what the IDE lists of who opened it |
| `logout()` | closes the session |
| `session()` | its token (`None` before `login`) |
| `current()` | the session as the gateway lists it (id, credential, dates, ip, client…) |
| `sessions(all)` | the sessions of the credential; `all`, every credential's (the action `session.admin`) |
| `revoke(id)` | ends a session: one of its own credential, or any with `session.admin` |
| `revoke_credential(credential, except_current)` | ends every session of a credential (but its own with `except_current`): how many |
| `me()` | who the session is: its user, how it came in, its roles of the administration and, by schema, its role, stages and actions |

The token is secret: the gateway keeps only its hash. A program that runs often can keep it and come back with
`.with_session(token)` until it expires. The answers without a type of their own are `serde_json::Value`.

## Workspaces {#workspaces}

| Method | |
| --- | --- |
| `workspaces()` | the workspaces the session reads: their route, state and the version of their file |
| `create_workspace(&NewWorkspace { path, template, copy_of, name, description })` | creates a workspace under `orm.workspacePath` (empty, or a copy of another schema) and serves its schema (the action `schema.admin`): `Created { path, version, status }` |
| `remove_workspace(schema, confirm)` | moves it to `.trash` and stops serving it; `confirm` repeats its route. Answers where it went |
| `variables(schema)` | the variables of the workspace: those its schema names and those its `.env` defines, never a value |
| `set_variables(schema, &[(name, value)], &[remove])` | sets and removes variables of its `.env`; its schema reloads with them |

## The lambdaORM.yaml {#schema}

| Method | |
| --- | --- |
| `read_schema(schema)` | `SchemaFile { text, version }`: all of it with `config.read`, else the sections the session reads |
| `write_schema(schema, text, if_version)` | writes it if it is still the version read; answers the new version. If it changed, its code is `Conflict` (412), with the version and the text there are now in `details` |
| `patch_schema(schema, &Patch { op, at, value, to, expected })` | one change of one element, keeping the rest of the file (`op`: `set`, `add`, `remove`, `rename`; `at`: its names, `["domain","entities","Products"]`; `expected`: the element as it was read) |
| `references(schema, &[…])` | the elements that use one: what a `remove` would leave pointing to nothing |
| `validate(text)` | the issues of a `lambdaORM.yaml`, with their line |

```rust
use lambdaorm_gateway::admin::Patch;

let file = admin.read_schema("lab").await?;
let text = file.text.replacen("length: 3", "length: 4", 1);
match admin.write_schema("lab", &text, &file.version).await {
    Err(e) if e.status == 412 => { /* someone else wrote it: read it again */ }
    other => { other?; }
}
admin.patch_schema("lab", &Patch {
    op: "rename".into(),
    at: vec!["domain".into(), "entities".into(), "Countries".into()],
    to: Some("Nations".into()),
    ..Default::default()
}).await?;
```

## Commands as jobs {#commands}

The commands of λORM on a stage run in the gateway as jobs: `push`, `pull`, `fetch`, `drop`, `import`, `export`,
`introspect`, `incorporate`, `migrate`, `seed`, `test`, `version`… ([Schema synchronization](../../schema/SchemaSynchronization.md)).
Those that change something have a **preview** first: what they would do (the sentences by source, and those that can
lose data; the rows by entity; the diff of the `lambdaORM.yaml`; the seed files or the migrations to undo) and the id to
run exactly that.

| Method | |
| --- | --- |
| `commands(schema)` | what the session may run: its stages, by command whether it may, and the job running |
| `preview(schema, command, &CommandRequest)` | `Preview { preview_id, command, stage, expires_at, raw }`; `raw` is the whole answer |
| `run(schema, command, &RunRequest)` | starts it: the `Job` started (`version` answers at once, its `result` is the answer) |
| `jobs(schema)`, `job(schema, id)` | the jobs the gateway keeps, newest first (without their result); one, with its result |
| `wait_job(schema, id, interval)` | asks for the job until it finishes (every `interval`: `Option<Duration>`) |
| `command(schema, command, &CommandRequest, RunRequest)` | all of it: the preview (for the commands with one: `push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), the run and the wait. A job that failed is an `Error` with its status and message |

`CommandRequest`: `stage` (`None`: the default of the role), `source` and `entities` (of `fetch`, `push`, `drop`,
`pull`, `introspect`, `incorporate`), `data` (the export to import, or the data `introspect` and `incorporate` read,
with `name` its root entity), `version` (the one `migrate` goes back to), `columns`, `names`, `table_prefix` and `keep`
(of `pull`). `RunRequest`: `preview_id`, `allow_destructive` (lets `push` and `migrate` run what can lose data: the
action `destructive`), `save` (keeps an export in the workspace), `functions` (of `test`), and `stage`, `source`,
`entities` for those without a preview. Both are `Default`.

`Job`: `id`, `schema`, `command`, `stage`, `source`, `entities`, `status` (`running`, `done`, `failed`; `running()`),
`credential`, `started_at`, `finished_at`, `result` (`Option<Value>`), `error` (`JobError { name, message, status }`),
`file`.

```rust
use lambdaorm_gateway::admin::{CommandRequest, RunRequest};

let preview = admin.preview("lab", "pull", &CommandRequest::default()).await?;
println!("{}", preview.raw["diff"]);                  // the diff of the lambdaORM.yaml
let job = admin
    .command("lab", "push", &CommandRequest { stage: Some("default".into()), ..Default::default() },
        RunRequest { allow_destructive: true, ..Default::default() })
    .await?;
println!("{} {:?}", job.status, job.result);
```

## Code and structure {#build}

`build(schema, &BuildRequest)` generates the code of the domain of a schema (the action `sourceCode.write`), as
`dgw build` does: `Built { language, base, files }`, each file `BuiltFile { path, bytes, written, content }`.

| `BuildRequest` | |
| --- | --- |
| `language` | `node` (default), `go`, `csharp`, `java`, `kotlin`, `python`, `rust` |
| `model`, `repositories` | `Option<bool>`: only the model, only the repositories (both when neither is set) |
| `view`, `all_roles` | a `view.role` whose domain the code has; each role of the view in its folder |
| `namespace` | the package (Go, Java, Kotlin) or the namespace (C#); by default, the one of `paths.domain` |
| `jpa` | the classes of Java and Kotlin with the annotations of JPA |
| `write` | also write it in the workspace (the model rewritten, a repository only when it isn't there) |
| `content` | the text of each file in the answer |

`structure(schema, source, stage)` (`Option<&str>` both) is what λORM reads of the databases of a source (`None`: every
source of the stage) in a stage (`None`: the first one): tables, columns with their types, keys, relations (the action
`infrastructure.read`).

```rust
use lambdaorm_gateway::admin::BuildRequest;

let built = admin.build("lab", &BuildRequest { language: Some("rust".into()), content: true, ..Default::default() }).await?;
for f in &built.files {
    std::fs::write(format!("src/domain/{}", f.path), f.content.as_deref().unwrap_or_default())?;
}
let structure = admin.structure("lab", None, None).await?;
```

## Over the MCP of management {#mcp}

`.with_transport(AdminTransport::Mcp)` sends the methods that have a tool to the MCP of management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6, with the session) and answers what they answer over REST:

| Method | Tool |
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
| `login`, `logout`, `current`, `sessions`, `revoke`, `revoke_credential` | stay on REST: the session is `POST /sessions` |
| `send` | `ErrorCode::Unsupported`: use `call_tool` |

¹ A tool that writes: the gateway has it only with `mcp.adminWrites: true` (off by default). Without it the method
fails with `ErrorCode::Forbidden` and a message that names `mcp.adminWrites`.

`tools()` lists the tools of that MCP (`Vec<AdminTool { name, title, description, input_schema, annotations }>`) and
`call_tool(name, args)` calls any of them, with either transport. The tools with no method of their own
(`admin_files`, `admin_file_content`, `admin_sources_check`, `admin_connection_test`, `admin_expressions`,
`admin_expression_check`) are reached with `call_tool`. `initialize()` answers what the server is (not needed before
the other calls: it is stateless).

```rust
use lambdaorm_gateway::admin::AdminTransport;

let mut admin = AdminClient::new("http://localhost:9292")?.with_transport(AdminTransport::Mcp);
admin.login(Credential::basic("modeler", &password), ClientInfo::default()).await?; // REST
let file = admin.read_schema("lab").await?; // admin_schema_get
let check = admin.call_tool("admin_sources_check", json!({ "schema": "lab" })).await?;
```

## Other routes {#send}

`send::<T>(method, path, body)` sends any request of management with the session (a path under the base, `/admin/…`)
and reads its JSON into `T`: for the routes the client has no method for yet. Only REST. `method` is a
`reqwest::Method`, so the crate needs `reqwest` as a dependency to use it. A route the gateway doesn't have yet answers
501: `ErrorCode::Unsupported`.

## Errors {#errors}

A failure is a `lambdaorm_gateway::Error`, the same as in the operations of the data ([Errors](Errors.md)), with the
`status` of the answer and the `name` of the error of its body: a session that expired is `Unauthorized`; a missing
action, `Forbidden`; a schema that is not valid, `Invalid`. A file that changed since it was read answers 412: its code
is `Conflict`, with the version and the text there are now in its `details`.
