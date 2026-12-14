# Administration {#admin}

`lambdaorm_gateway.admin.AdminClient` is the client of the `management` port of a gateway
(`http(s)://host:port[/basePath]`): the API that `dgw` and the IDE use ([Administration](../../data-gateway/Admin.md)).
With it a program opens a session and then reads and writes the workspaces and their `lambdaORM.yaml`, runs the
commands of λORM on a stage as jobs (`push`, `pull`, `fetch`, `import`, `introspect`…), generates the code of a schema
and reads the structure of its databases. Its answers are the JSON of the gateway (`dict`, `list`).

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

## Creating it {#create}

```python
AdminClient(base_url: str, *, session="", timeout=30.0, headers=None, transport="rest")
```

| Argument | |
| --- | --- |
| `base_url` | `http(s)://host:port[/basePath]`, without a credential (a user in it, or a query, is the code `INVALID`) |
| `session` | the token of a session already opened (instead of `login`) |
| `timeout` | the seconds of each request |
| `headers` | headers sent in every request |
| `transport` | `"rest"` (`REST`, the default) or `"mcp"` (`MCP`): the [MCP of management](#mcp) |

## The session {#session}

| Method | |
| --- | --- |
| `login(credential, client)` | opens a session; the client keeps its token (`admin.session`) for the requests that follow; answers `{ id, token, credential, permissions, createdAt, expiresAt, idleTimeoutMs }` |
| `logout()` | closes the session |
| `current()` | the session of the client as the gateway lists it (id, credential, dates, ip, client…) |
| `sessions(all=False)` | the sessions of the credential of the client; `all=True`, those of every credential (the action `session.admin`) |
| `revoke(id)` | ends a session by its id: one of its own credential, or any with `session.admin` |
| `revoke_credential(credential, except_current=False)` | ends every session of a credential (but the client's own with `except_current`): how many |
| `me()` | who the session is: its user, how it came in, its roles of the administration and, by schema, its role, its stages and its actions |

The credential of `login` is one of:

| | Sent as |
| --- | --- |
| `Credential.basic(user, password)` | `Authorization: Basic` |
| `Credential.api_key(key, header="")` | `X-Api-Key`, or the header given |
| `Credential.bearer(token)` | `Authorization: Bearer` (a JWT of an identity provider) |

`ClientInfo(app=, version=, kind=)` says who opens it (`kind`: `cli`, `ide`, `app`); the IDE lists it. The token of
the session goes in the header `X-Data-Gateway-Session` (`SESSION_HEADER`); the gateway keeps only its hash, so keep
it secret. A program that runs several times can save `login["token"]` and pass it as `session=`.

## Workspaces and the lambdaORM.yaml {#workspaces}

| Method | Answers |
| --- | --- |
| `workspaces()` | the workspaces of the schemas the session reads: their route, state and the version of their file |
| `create_workspace(path, *, template="", copy_of="", name="", description="")` | `{ path, version, status }`: a new workspace under `orm.workspacePath`, empty, from a template or a copy of another schema, served at once (`schema.admin`) |
| `remove_workspace(schema, confirm)` | moves a workspace to `.trash` and stops serving its schema; `confirm` repeats its route; where it went |
| `read_schema(schema)` | `{ text, version }`: the `lambdaORM.yaml` (all of it with `config.read`, else the sections the session reads) |
| `write_schema(schema, text, if_version)` | the new version: writes the `lambdaORM.yaml` if it is still `if_version`; a 412 is the code `CONFLICT`, with the version and the text there are now in `details` |
| `patch_schema(schema, op, at, *, value=, to=, expected=)` | one change of one element, keeping the rest of the file: `op` `set`, `add`, `remove` or `rename`; `at` names it (`["domain", "entities", "Products"]`); `expected` the element as it was read (another value now and nothing changes: 412) |
| `validate(text)` | the issues of a `lambdaORM.yaml`, with their line, without writing it |
| `references(schema, at)` | the elements that use one: what a remove would leave pointing to nothing |
| `variables(schema)` | the variables the schema names and its `.env` defines, never a value |
| `set_variables(schema, set=, remove=)` | sets and removes variables of the `.env`; the schema reloads with them (`infrastructure.write`) |

```python
file = admin.read_schema("lab")
version = admin.write_schema("lab", file["text"].replace("length: 3", "length: 4"), file["version"])

admin.patch_schema("lab", "set", ["domain", "entities", "Countries", "properties", "name"],
                   value={"name": "name", "required": True, "length": 80})
print(admin.references("lab", ["domain", "entities", "States"]))
```

`schema` is the route of the schema (`"lab"`, `"iot/v1"`).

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
| `commands(schema)` | what the session may run in the schema: its stages, by command whether it may, and the job running |
| `preview(schema, command, request)` | `{ previewId, command, stage, expiresAt, … }`: what the command would do |
| `run(schema, command, request)` | the job started (`version` answers at once: its `result` is the answer) |
| `jobs(schema)` | the jobs of the schema, the newest first, without their result |
| `job(schema, id)` | one job, with its result: `{ id, schema, command, status, result, error, … }` |
| `wait_job(schema, id, interval=0.5, timeout=None)` | asks for a job every `interval` seconds until it finishes; past `timeout`, the code `TIMEOUT` |
| `command(schema, command, request, run)` | from the preview to the result: the preview when the command has one, the run and the wait; a job that failed raises `GatewayError` with its status and message (and the job in `details`) |

`request` is a `dict` with the names of the gateway: `stage` (empty: the default of the role of the session),
`source`, `entities`, `data` and `name` (the export to `import`; the data `introspect` and `incorporate` read, and its
root entity), `version` (the one `migrate` goes back to), and for `pull` `columns`, `names`, `tablePrefix`, `keep`.
`run` gives `previewId`, `allowDestructive` (lets `push` and `migrate` run what can lose data), `save` (keeps an
`export` in the workspace) and `functions` (those `test` runs).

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

A preview is valid for 10 minutes and only while the `lambdaORM.yaml` is the one it was made with; another command of
the same schema while one runs answers `409`. The jobs are kept in memory: a restart of the gateway forgets them (their
records stay in `orm_state/jobs/`).

## The code and the structure {#build}

| Method | Answers |
| --- | --- |
| `build(schema, *, language=, model=, repositories=, view=, namespace=, jpa=, all_roles=, write=, content=)` | `{ language, base, files: [{ path, bytes, written, content }] }`: the code of the domain for a language, as [`dgw build`](Repositories.md#build) (`sourceCode.write`) |
| `structure(schema, source="", stage="")` | what λORM reads of the databases of a source (empty: every source of the stage) in a stage (empty: the first): tables, columns, keys, relations (`infrastructure.read`) |

`language` is `node`, `go`, `csharp`, `java`, `kotlin`, `python` or `rust`; `jpa` the annotations of JPA for `java`
and `kotlin`; `write` also writes it in the workspace; `content` answers the text of each file.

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

`do(method, path, body)` sends any other request of the management port with the session (REST only): for the routes
this client has no method for. A route the gateway doesn't have yet (501) is the code `UNSUPPORTED`.

## Over the MCP of management {#mcp}

`AdminClient(url, transport="mcp")` sends the methods that have a tool through `tools/call` of the MCP of management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6; stateless: no `initialize`), with the same session or headers, and answers
what they answer over REST. The sessions stay on REST.

```python
from lambdaorm_gateway.admin import MCP, AdminClient, Credential

admin = AdminClient("http://localhost:9292", transport=MCP)
admin.login(Credential.api_key(key))
schema = admin.read_schema("northwind")                                     # admin_schema_get
files = admin.call_tool("admin_files", {"schema": "northwind", "dir": "src"})
```

| Method | Over MCP |
| --- | --- |
| `login`, `logout`, `current`, `sessions`, `revoke`, `revoke_credential` | REST (`/sessions`) |
| `me`, `workspaces` | `admin_me`, `admin_workspaces` |
| `create_workspace`, `remove_workspace` | `admin_workspace_create`, `admin_workspace_remove` |
| `read_schema`, `write_schema`, `patch_schema` | `admin_schema_get`, `admin_schema_put`, `admin_schema_patch` |
| `validate`, `references` | `admin_validate`, `admin_references` |
| `variables`, `set_variables` | `admin_variables`, `admin_variables_set` |
| `build`, `structure` | `admin_build` (without `content`, the files without their text, as REST), `admin_structure` |
| `commands`, `preview`, `run`, `jobs`, `job` (and `wait_job`, `command` on them) | `admin_commands`, `admin_command_preview`, `admin_command_run`, `admin_jobs`, `admin_job` |
| `do` | none: the code `UNSUPPORTED` (`call_tool` is the way to the other tools) |

On either transport, `tools()` lists the tools of that server (`name`, `title`, `description`, `inputSchema`,
`annotations`) and `call_tool(name, arguments)` calls one by its name and answers the JSON of its result. The tools
without a method of their own: `admin_files`, `admin_file_content`, `admin_sources_check`, `admin_connection_test`,
`admin_expressions`, `admin_expression_check`.

### mcp.adminWrites {#admin-writes}

The tools that write (`admin_workspace_create`, `admin_workspace_remove`, `admin_schema_put`, `admin_schema_patch`,
`admin_variables_set`, `admin_command_run`, `admin_connection_test`, and `admin_build` with `write`) exist only when the
gateway has `mcp.adminWrites: true` (false by default): an agent proposes a change and a person applies it. Without
it they raise the code `FORBIDDEN`, and the message names `mcp.adminWrites`. Over REST the same methods only need the
permissions of the session.

```yaml
# data-gateway.config.yaml
mcp:
  adminWrites: true
```
