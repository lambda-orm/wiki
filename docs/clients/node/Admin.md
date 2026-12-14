# Administration {#admin}

`createAdmin(url, options?)` gives an `AdminClient`, the client of the `management` port of a gateway: its sessions,
the workspaces of its schemas and their `lambdaORM.yaml`, the commands of λORM on a stage as jobs, the code of a schema
and the structure of its databases. It is the API that `dgw` and the IDE use ([Administration](../../data-gateway/Admin.md)).

```ts
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

const admin = createAdmin('http://localhost:9292')   // the examples below use this admin
await admin.login(apiKey(process.env.LAB_API_KEY!))
try {
	const job = await admin.command('lab', 'push', { stage: 'default' })
	console.log(job.status, job.result)
} finally {
	await admin.logout()
}
```

## createAdmin {#create}

`createAdmin(url, options?)`: the URL of management, `http(s)://host:port[/basePath]`, without a credential nor
parameters (`invalid` otherwise). `AdminOptions`:

| Option | Default | |
| --- | --- | --- |
| `transport` | `'rest'` | `'rest'`: the REST API of `/admin`; `'mcp'`: the methods that have a tool go through the MCP of management ([over MCP](#mcp)) |
| `session` | | the token of a session already open |
| `timeoutMs` | 30000 | the milliseconds each request may take |
| `headers` | | other headers of every request |

`admin.token` is the token of the open session (to keep it and pass it as `session` later), and `admin.transport` the
transport (`'rest'` or `'mcp'`).

## Sessions {#sessions}

`login(credential, client?)` opens a session with a credential, never kept: only the token of the session is, and the
next calls go with it (the header `X-Data-Gateway-Session`, exported as `SESSION_HEADER`). The credential is one of:

| Function | Sends |
| --- | --- |
| `apiKey(key, header = 'X-Api-Key')` | an API key |
| `basic(user, password)` | `Authorization: Basic` |
| `bearer(token)` | `Authorization: Bearer <token>` (a JWT of an identity provider) |

```ts
import { basic } from '@lambdaorm/data-gateway-client-node'

const login = await admin.login(basic('modeler', process.env.MODELER_PASSWORD!), { app: 'my-tool', version: '1.0' })
console.log(login.credential, login.permissions, login.expiresAt)
```

| Method | |
| --- | --- |
| `login(credential, client?)` | opens the session: `{ id, token, credential, permissions, createdAt, expiresAt, idleTimeoutMs }`; `client` (`{ app?, version?, kind? }`) names who opens it in the list of sessions |
| `logout()` | closes it |
| `current()` | the session open |
| `sessions(all = false)` | the sessions of this credential; `true`: all of them (an administrator) |
| `revoke(id)` | closes a session by its id |
| `revokeCredential(credential, exceptCurrent = false)` | closes every session of a credential; answers how many |
| `me()` | who the session is: its roles of the administration and, by schema, its roles, stages and actions |

The sessions are always opened over REST (`POST /sessions`), also with `transport: 'mcp'`.

## Workspaces and the lambdaORM.yaml {#workspaces}

A workspace is the folder of a schema, named by its route (`lab`, `iot/v1`); `''` is the schema at the root of the
gateway (`~` in the URL).

| Method | |
| --- | --- |
| `workspaces()` | the workspaces this session sees |
| `createWorkspace({ path, template?, copyOf?, name?, description? })` | a new schema, empty or a copy of another: `{ path, version, status }` |
| `removeWorkspace(schema, confirm)` | removes it (`confirm` is its path again): answers where it went (the trash) |
| `readSchema(schema)` | its `lambdaORM.yaml`: `{ text, version }` |
| `writeSchema(schema, text, ifVersion)` | writes it, if it is still the version read: answers the new version |
| `validate(text)` | checks a `lambdaORM.yaml` without writing it |
| `patchSchema(schema, patch)` | changes one element: `{ op: 'set' \| 'add' \| 'remove' \| 'rename', at, value?, to?, expected? }` |
| `references(schema, at)` | where an element is used (`at = ['domain', 'entities', 'Products']`) |
| `variables(schema)`, `setVariables(schema, set?, remove?)` | the variables of its `.env`: read, set some and remove others |

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'

const { text, version } = await admin.readSchema('lab')
try {
	await admin.writeSchema('lab', text.replace('length: 3', 'length: 4'), version)
} catch (error) {
	// another one wrote it first: the code conflict (412), and details has the version and the text there
	if (error instanceof GatewayError && error.code === 'conflict') console.log(error.details)
}
await admin.patchSchema('lab', { op: 'set', at: ['domain', 'entities', 'Countries', 'properties', 'name', 'length'], value: 80 })
await admin.setVariables('lab', { CNN_POSTGRES: '{"host":"postgres"}' }, ['OLD_VARIABLE'])
```

A write through the administration reloads the schema in the gateway.

## Commands as jobs {#commands}

The [commands of λORM](../../schema/SchemaSynchronization.md) run in the gateway, on a stage, as jobs: one at a time
per schema. Those that change the databases or the schema (`push`, `drop`, `import`, `migrate`, `seed`, `pull`,
`introspect`, `incorporate`) run exactly a preview made before; the others (`fetch`, `export`, `version`, `migrations`,
`test`…) run at once.

**`command(schema, command, request?)`** does it all: the preview when the command has one, the run, and the wait for
the job. It answers the job when it ends well, and throws a `GatewayError` when it fails. It is what `dgw` does with
`--yes`.

```ts
import fs from 'fs'

const fetch = await admin.command('lab', 'fetch')                              // the databases against the schema
const push = await admin.command('lab', 'push', { stage: 'default', allowDestructive: false })
const data = JSON.parse(fs.readFileSync('countries.json', 'utf-8'))
const incorporated = await admin.command('lab', 'incorporate', { data, name: 'Countries' })
```

Step by step, to show the preview before running it:

| Method | |
| --- | --- |
| `commands(schema)` | the stages, what this session may run and the job running |
| `preview(schema, command, request?)` | what it would do (sentences, the diff of the `lambdaORM.yaml`, the rows), and `previewId` to run exactly that |
| `run(schema, command, request?)` | starts it: the job (`version` answers at once, its result in `result`) |
| `jobs(schema)`, `job(schema, id)` | the jobs, or one: `{ id, command, status: 'running' \| 'done' \| 'failed', result?, error?, … }` |
| `waitJob(schema, id, intervalMs = 500)` | asks for the job until it ends |

```ts
const preview = await admin.preview('lab', 'pull')
console.log(preview.diff)                                  // what pull would write in the lambdaORM.yaml
let job = await admin.run('lab', 'pull', { previewId: preview.previewId })
job = await admin.waitJob('lab', job.id)
```

`CommandRequest` (of `preview` and `command`): `stage`, `source`, `entities`, `data` and `name` (the data of
`introspect`, `incorporate` or `import`, and the name of its entity), `version` (of `migrate`), `columns`, `names`,
`tablePrefix`, `keep`. `RunRequest` (of `run` and `command`): `previewId`, `stage`, `source`, `entities`,
`allowDestructive` (the changes that can lose data), `save` (keep the result of `export` in the workspace), `functions`
(of `test`). A preview expires in 10 minutes and holds only while the `lambdaORM.yaml` is the one it was made with;
another command while one runs is a `conflict`.

## The code and the structure {#build}

`build(schema, request?)` is the code of the domain for a client ([dgw build](Repositories.md#build)); `BuildRequest`:
`language` (`node` by default, or `go`, `csharp`, `java`, `kotlin`, `rust`, `python`), `model`, `repositories`, `view`,
`allRoles`, `write` (also in the workspace), `content` (the text of each file in the answer). It answers
`{ language, base, files: [{ path, bytes, written?, content? }] }`.

```ts
import fs from 'fs'
import path from 'path'

const built = await admin.build('lab', { language: 'node', content: true })
for (const file of built.files) fs.writeFileSync(path.join('src/domain', path.basename(file.path)), file.content!)
```

`structure(schema, source?, stage?)` is what λORM reads of the databases of a source (none: every source of the
stage) in a stage (none: the first): their tables, columns and types, keys and relations, as the mappings of λORM.

## Over MCP {#mcp}

With `{ transport: 'mcp' }`, each method that has a tool calls it on the MCP of management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6) and answers the same as over REST; an error of a tool has the same `code`,
`errorName`, `status` and `details`.

```ts
const admin = createAdmin('http://localhost:9292', { transport: 'mcp' })
await admin.login(apiKey(process.env.LAB_API_KEY!))      // the session: always REST
const { text, version } = await admin.readSchema('lab')   // the tool admin_schema_get
console.log((await admin.tools()).map(t => t.name))
await admin.callTool('admin_expression_check', { expression: 'a > 1', context: 'stageSource' })
```

| Method | Over `mcp` |
| --- | --- |
| `login`, `logout`, `current`, `sessions`, `revoke`, `revokeCredential` | REST |
| `me`, `workspaces` | `admin_me`, `admin_workspaces` |
| `createWorkspace`, `removeWorkspace` | `admin_workspace_create`, `admin_workspace_remove` (\*) |
| `readSchema`, `writeSchema`, `patchSchema` | `admin_schema_get`, `admin_schema_put` (\*), `admin_schema_patch` (\*) |
| `validate`, `references` | `admin_validate`, `admin_references` |
| `variables`, `setVariables` | `admin_variables`, `admin_variables_set` (\*) |
| `commands`, `preview`, `run` | `admin_commands`, `admin_command_preview`, `admin_command_run` (\*) |
| `jobs`, `job` (and `waitJob`, `command` on them) | `admin_jobs`, `admin_job` |
| `build`, `structure` | `admin_build` (\* with `write: true`), `admin_structure` |
| `request(method, path, body?)` | not on mcp: `unsupported` (`callTool` calls any tool) |
| `tools()`, `callTool(name, args?)` | always the MCP of management, on both transports |

(\*) The tools that write exist only when the gateway has `mcp.adminWrites: true` (off by default: an agent proposes a
change and a person applies it). Without it they fail with the code `forbidden`, and the message names
`mcp.adminWrites`.

`request(method, path, body?)` calls any other route of `/admin` over REST
([the API](../../data-gateway/Rest.md#administration)).

The labs [Fetch and read](Labs.md#fetch-and-read), [Pull](Labs.md#pull), [Introspect](Labs.md#introspect) and
[Incorporate](Labs.md#incorporate) use the admin client.
