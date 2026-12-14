# Administration {#admin}

`createAdmin(url, options?)` gibt einen `AdminClient`, den Client des Ports `management` eines Gateways: seine
Sitzungen, die Workspaces seiner Schemas und ihre `lambdaORM.yaml`, die Befehle von λORM auf einer Stage als Jobs, den
Code eines Schemas und die Struktur seiner Datenbanken. Es ist die API, die `dgw` und die IDE nutzen
([Administration](../../data-gateway/Admin.md)).

```ts
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

const admin = createAdmin('http://localhost:9292')   // die Beispiele unten nutzen diesen admin
await admin.login(apiKey(process.env.LAB_API_KEY!))
try {
	const job = await admin.command('lab', 'push', { stage: 'default' })
	console.log(job.status, job.result)
} finally {
	await admin.logout()
}
```

## createAdmin {#create}

`createAdmin(url, options?)`: die URL von management, `http(s)://host:port[/basePath]`, ohne Anmeldedaten und ohne
Parameter (sonst `invalid`). `AdminOptions`:

| Option | Standard | |
| --- | --- | --- |
| `transport` | `'rest'` | `'rest'`: die REST-API von `/admin`; `'mcp'`: die Methoden, die ein Tool haben, gehen über das MCP von management ([über MCP](#mcp)) |
| `session` | | das Token einer schon offenen Sitzung |
| `timeoutMs` | 30000 | die Millisekunden, die jede Anfrage dauern darf |
| `headers` | | weitere Header jeder Anfrage |

`admin.token` ist das Token der offenen Sitzung (um es zu behalten und später als `session` zu übergeben), und
`admin.transport` der Transport (`'rest'` oder `'mcp'`).

## Sitzungen {#sessions}

`login(credential, client?)` öffnet eine Sitzung mit Anmeldedaten, die nie behalten werden: Nur das Token der Sitzung
wird behalten, und die folgenden Aufrufe gehen damit (der Header `X-Data-Gateway-Session`, exportiert als
`SESSION_HEADER`). Die Anmeldedaten sind eines von:

| Funktion | Sendet |
| --- | --- |
| `apiKey(key, header = 'X-Api-Key')` | einen API-Schlüssel |
| `basic(user, password)` | `Authorization: Basic` |
| `bearer(token)` | `Authorization: Bearer <token>` (ein JWT eines Identitätsanbieters) |

```ts
import { basic } from '@lambdaorm/data-gateway-client-node'

const login = await admin.login(basic('modeler', process.env.MODELER_PASSWORD!), { app: 'my-tool', version: '1.0' })
console.log(login.credential, login.permissions, login.expiresAt)
```

| Methode | |
| --- | --- |
| `login(credential, client?)` | öffnet die Sitzung: `{ id, token, credential, permissions, createdAt, expiresAt, idleTimeoutMs }`; `client` (`{ app?, version?, kind? }`) nennt in der Liste der Sitzungen, wer sie öffnet |
| `logout()` | schließt sie |
| `current()` | die offene Sitzung |
| `sessions(all = false)` | die Sitzungen dieser Anmeldedaten; `true`: alle (ein Administrator) |
| `revoke(id)` | schließt eine Sitzung über ihre ID |
| `revokeCredential(credential, exceptCurrent = false)` | schließt alle Sitzungen von Anmeldedaten; antwortet, wie viele |
| `me()` | wer die Sitzung ist: ihre Rollen der Administration und, pro Schema, ihre Rollen, Stages und Aktionen |

Die Sitzungen werden immer über REST geöffnet (`POST /sessions`), auch mit `transport: 'mcp'`.

## Workspaces und die lambdaORM.yaml {#workspaces}

Ein Workspace ist der Ordner eines Schemas, benannt nach seiner Route (`lab`, `iot/v1`); `''` ist das Schema an der
Wurzel des Gateways (`~` in der URL).

| Methode | |
| --- | --- |
| `workspaces()` | die Workspaces, die diese Sitzung sieht |
| `createWorkspace({ path, template?, copyOf?, name?, description? })` | ein neues Schema, leer oder Kopie eines anderen: `{ path, version, status }` |
| `removeWorkspace(schema, confirm)` | entfernt es (`confirm` ist noch einmal sein Pfad): antwortet, wohin es ging (der Papierkorb) |
| `readSchema(schema)` | seine `lambdaORM.yaml`: `{ text, version }` |
| `writeSchema(schema, text, ifVersion)` | schreibt sie, wenn sie noch die gelesene Version ist: antwortet die neue Version |
| `validate(text)` | prüft eine `lambdaORM.yaml`, ohne sie zu schreiben |
| `patchSchema(schema, patch)` | ändert ein Element: `{ op: 'set' \| 'add' \| 'remove' \| 'rename', at, value?, to?, expected? }` |
| `references(schema, at)` | wo ein Element benutzt wird (`at = ['domain', 'entities', 'Products']`) |
| `variables(schema)`, `setVariables(schema, set?, remove?)` | die Variablen seiner `.env`: lesen, einige setzen und andere entfernen |

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'

const { text, version } = await admin.readSchema('lab')
try {
	await admin.writeSchema('lab', text.replace('length: 3', 'length: 4'), version)
} catch (error) {
	// jemand anders hat sie zuerst geschrieben: der Code conflict (412), und details hat die Version und den Text dort
	if (error instanceof GatewayError && error.code === 'conflict') console.log(error.details)
}
await admin.patchSchema('lab', { op: 'set', at: ['domain', 'entities', 'Countries', 'properties', 'name', 'length'], value: 80 })
await admin.setVariables('lab', { CNN_POSTGRES: '{"host":"postgres"}' }, ['OLD_VARIABLE'])
```

Ein Schreiben über die Administration lädt das Schema im Gateway neu.

## Befehle als Jobs {#commands}

Die [Befehle von λORM](../../schema/SchemaSynchronization.md) laufen im Gateway, auf einer Stage, als Jobs: einer nach
dem anderen pro Schema. Die, die die Datenbanken oder das Schema ändern (`push`, `drop`, `import`, `migrate`, `seed`,
`pull`, `introspect`, `incorporate`), führen genau eine vorher erstellte Vorschau aus; die übrigen (`fetch`, `export`,
`version`, `migrations`, `test`…) laufen sofort.

**`command(schema, command, request?)`** erledigt alles: die Vorschau, wenn der Befehl eine hat, die Ausführung und das
Warten auf den Job. Es antwortet mit dem Job, wenn er gut endet, und wirft einen `GatewayError`, wenn er fehlschlägt.
Es ist, was `dgw` mit `--yes` tut.

```ts
import fs from 'fs'

const fetch = await admin.command('lab', 'fetch')                              // die Datenbanken gegen das Schema
const push = await admin.command('lab', 'push', { stage: 'default', allowDestructive: false })
const data = JSON.parse(fs.readFileSync('countries.json', 'utf-8'))
const incorporated = await admin.command('lab', 'incorporate', { data, name: 'Countries' })
```

Schritt für Schritt, um die Vorschau vor der Ausführung zu zeigen:

| Methode | |
| --- | --- |
| `commands(schema)` | die Stages, was diese Sitzung ausführen darf, und der laufende Job |
| `preview(schema, command, request?)` | was er täte (Sätze, das Diff der `lambdaORM.yaml`, die Zeilen), und `previewId`, um genau das auszuführen |
| `run(schema, command, request?)` | startet ihn: der Job (`version` antwortet sofort, sein Ergebnis in `result`) |
| `jobs(schema)`, `job(schema, id)` | die Jobs, oder einer: `{ id, command, status: 'running' \| 'done' \| 'failed', result?, error?, … }` |
| `waitJob(schema, id, intervalMs = 500)` | fragt nach dem Job, bis er endet |

```ts
const preview = await admin.preview('lab', 'pull')
console.log(preview.diff)                                  // was pull in die lambdaORM.yaml schreiben würde
let job = await admin.run('lab', 'pull', { previewId: preview.previewId })
job = await admin.waitJob('lab', job.id)
```

`CommandRequest` (von `preview` und `command`): `stage`, `source`, `entities`, `data` und `name` (die Daten von
`introspect`, `incorporate` oder `import` und der Name ihrer Entität), `version` (von `migrate`), `columns`, `names`,
`tablePrefix`, `keep`. `RunRequest` (von `run` und `command`): `previewId`, `stage`, `source`, `entities`,
`allowDestructive` (die Änderungen, die Daten verlieren können), `save` (das Ergebnis von `export` im Workspace
behalten), `functions` (von `test`). Eine Vorschau läuft nach 10 Minuten ab und gilt nur, solange die `lambdaORM.yaml`
die ist, mit der sie gemacht wurde; ein weiterer Befehl, während einer läuft, ist ein `conflict`.

## Der Code und die Struktur {#build}

`build(schema, request?)` ist der Code der Domäne für einen Client ([dgw build](Repositories.md#build));
`BuildRequest`: `language` (standardmäßig `node`, oder `go`, `csharp`, `java`, `kotlin`, `rust`, `python`), `model`,
`repositories`, `view`, `allRoles`, `write` (auch im Workspace), `content` (der Text jeder Datei in der Antwort). Es
antwortet `{ language, base, files: [{ path, bytes, written?, content? }] }`.

```ts
import fs from 'fs'
import path from 'path'

const built = await admin.build('lab', { language: 'node', content: true })
for (const file of built.files) fs.writeFileSync(path.join('src/domain', path.basename(file.path)), file.content!)
```

`structure(schema, source?, stage?)` ist, was λORM von den Datenbanken einer Quelle (keine: jede Quelle der Stage) in
einer Stage (keine: die erste) liest: ihre Tabellen, Spalten und Typen, Schlüssel und Beziehungen, als die Mappings
von λORM.

## Über MCP {#mcp}

Mit `{ transport: 'mcp' }` ruft jede Methode, die ein Tool hat, es auf dem MCP von management auf
(`POST {basePath}/admin/mcp`, Gateway ≥ 9.6) und antwortet dasselbe wie über REST; ein Fehler eines Tools hat
denselben `code`, `errorName`, `status` und dieselben `details`.

```ts
const admin = createAdmin('http://localhost:9292', { transport: 'mcp' })
await admin.login(apiKey(process.env.LAB_API_KEY!))      // die Sitzung: immer REST
const { text, version } = await admin.readSchema('lab')   // das Tool admin_schema_get
console.log((await admin.tools()).map(t => t.name))
await admin.callTool('admin_expression_check', { expression: 'a > 1', context: 'stageSource' })
```

| Methode | Über `mcp` |
| --- | --- |
| `login`, `logout`, `current`, `sessions`, `revoke`, `revokeCredential` | REST |
| `me`, `workspaces` | `admin_me`, `admin_workspaces` |
| `createWorkspace`, `removeWorkspace` | `admin_workspace_create`, `admin_workspace_remove` (\*) |
| `readSchema`, `writeSchema`, `patchSchema` | `admin_schema_get`, `admin_schema_put` (\*), `admin_schema_patch` (\*) |
| `validate`, `references` | `admin_validate`, `admin_references` |
| `variables`, `setVariables` | `admin_variables`, `admin_variables_set` (\*) |
| `commands`, `preview`, `run` | `admin_commands`, `admin_command_preview`, `admin_command_run` (\*) |
| `jobs`, `job` (und `waitJob`, `command` darauf) | `admin_jobs`, `admin_job` |
| `build`, `structure` | `admin_build` (\* mit `write: true`), `admin_structure` |
| `request(method, path, body?)` | nicht auf mcp: `unsupported` (`callTool` ruft jedes Tool auf) |
| `tools()`, `callTool(name, args?)` | immer das MCP von management, auf beiden Transporten |

(\*) Die Tools, die schreiben, gibt es nur, wenn das Gateway `mcp.adminWrites: true` hat (standardmäßig aus: Ein Agent
schlägt eine Änderung vor und eine Person wendet sie an). Ohne es schlagen sie mit dem Code `forbidden` fehl, und die
Meldung nennt `mcp.adminWrites`.

`request(method, path, body?)` ruft jede andere Route von `/admin` über REST auf
([die API](../../data-gateway/Rest.md#administration)).

Die Labs [Fetch and read](Labs.md#fetch-and-read), [Pull](Labs.md#pull), [Introspect](Labs.md#introspect) und
[Incorporate](Labs.md#incorporate) nutzen den Admin-Client.
