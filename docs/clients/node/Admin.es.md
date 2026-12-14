# Administración {#admin}

`createAdmin(url, options?)` da un `AdminClient`, el cliente del puerto `management` de un gateway: sus sesiones, los
workspaces de sus esquemas y su `lambdaORM.yaml`, los comandos de λORM sobre un stage como jobs, el código de un esquema
y la estructura de sus bases de datos. Es la API que usan `dgw` y el IDE
([Administración](../../data-gateway/Admin.md)).

```ts
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

const admin = createAdmin('http://localhost:9292')   // los ejemplos de abajo usan este admin
await admin.login(apiKey(process.env.LAB_API_KEY!))
try {
	const job = await admin.command('lab', 'push', { stage: 'default' })
	console.log(job.status, job.result)
} finally {
	await admin.logout()
}
```

## createAdmin {#create}

`createAdmin(url, options?)`: la URL de management, `http(s)://host:port[/basePath]`, sin credencial ni parámetros
(`invalid` si no). `AdminOptions`:

| Opción | Por defecto | |
| --- | --- | --- |
| `transport` | `'rest'` | `'rest'`: la API REST de `/admin`; `'mcp'`: los métodos que tienen una herramienta van por el MCP de management ([sobre MCP](#mcp)) |
| `session` | | el token de una sesión ya abierta |
| `timeoutMs` | 30000 | los milisegundos que puede tardar cada petición |
| `headers` | | otras cabeceras de cada petición |

`admin.token` es el token de la sesión abierta (para guardarlo y pasarlo luego como `session`), y `admin.transport` el
transporte (`'rest'` o `'mcp'`).

## Sesiones {#sessions}

`login(credential, client?)` abre una sesión con una credencial, que nunca se guarda: solo se guarda el token de la
sesión, y las siguientes llamadas van con él (la cabecera `X-Data-Gateway-Session`, exportada como `SESSION_HEADER`).
La credencial es una de:

| Función | Envía |
| --- | --- |
| `apiKey(key, header = 'X-Api-Key')` | una API key |
| `basic(user, password)` | `Authorization: Basic` |
| `bearer(token)` | `Authorization: Bearer <token>` (un JWT de un proveedor de identidad) |

```ts
import { basic } from '@lambdaorm/data-gateway-client-node'

const login = await admin.login(basic('modeler', process.env.MODELER_PASSWORD!), { app: 'my-tool', version: '1.0' })
console.log(login.credential, login.permissions, login.expiresAt)
```

| Método | |
| --- | --- |
| `login(credential, client?)` | abre la sesión: `{ id, token, credential, permissions, createdAt, expiresAt, idleTimeoutMs }`; `client` (`{ app?, version?, kind? }`) nombra quién la abre en la lista de sesiones |
| `logout()` | la cierra |
| `current()` | la sesión abierta |
| `sessions(all = false)` | las sesiones de esta credencial; `true`: todas (un administrador) |
| `revoke(id)` | cierra una sesión por su id |
| `revokeCredential(credential, exceptCurrent = false)` | cierra todas las sesiones de una credencial; responde cuántas |
| `me()` | quién es la sesión: sus roles de la administración y, por esquema, sus roles, stages y acciones |

Las sesiones se abren siempre sobre REST (`POST /sessions`), también con `transport: 'mcp'`.

## Workspaces y el lambdaORM.yaml {#workspaces}

Un workspace es la carpeta de un esquema, nombrada por su ruta (`lab`, `iot/v1`); `''` es el esquema en la raíz del
gateway (`~` en la URL).

| Método | |
| --- | --- |
| `workspaces()` | los workspaces que ve esta sesión |
| `createWorkspace({ path, template?, copyOf?, name?, description? })` | un esquema nuevo, vacío o copia de otro: `{ path, version, status }` |
| `removeWorkspace(schema, confirm)` | lo quita (`confirm` es de nuevo su ruta): responde adónde fue (la papelera) |
| `readSchema(schema)` | su `lambdaORM.yaml`: `{ text, version }` |
| `writeSchema(schema, text, ifVersion)` | lo escribe, si sigue siendo la versión leída: responde la nueva versión |
| `validate(text)` | comprueba un `lambdaORM.yaml` sin escribirlo |
| `patchSchema(schema, patch)` | cambia un elemento: `{ op: 'set' \| 'add' \| 'remove' \| 'rename', at, value?, to?, expected? }` |
| `references(schema, at)` | dónde se usa un elemento (`at = ['domain', 'entities', 'Products']`) |
| `variables(schema)`, `setVariables(schema, set?, remove?)` | las variables de su `.env`: leerlas, fijar algunas y quitar otras |

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'

const { text, version } = await admin.readSchema('lab')
try {
	await admin.writeSchema('lab', text.replace('length: 3', 'length: 4'), version)
} catch (error) {
	// otro lo escribió antes: el código conflict (412), y details tiene la versión y el texto que hay
	if (error instanceof GatewayError && error.code === 'conflict') console.log(error.details)
}
await admin.patchSchema('lab', { op: 'set', at: ['domain', 'entities', 'Countries', 'properties', 'name', 'length'], value: 80 })
await admin.setVariables('lab', { CNN_POSTGRES: '{"host":"postgres"}' }, ['OLD_VARIABLE'])
```

Una escritura a través de la administración recarga el esquema en el gateway.

## Comandos como jobs {#commands}

Los [comandos de λORM](../../schema/SchemaSynchronization.md) corren en el gateway, sobre un stage, como jobs: uno a la
vez por esquema. Los que cambian las bases de datos o el esquema (`push`, `drop`, `import`, `migrate`, `seed`, `pull`,
`introspect`, `incorporate`) ejecutan exactamente un preview hecho antes; los demás (`fetch`, `export`, `version`,
`migrations`, `test`…) corren enseguida.

**`command(schema, command, request?)`** lo hace todo: el preview cuando el comando tiene uno, la ejecución, y la
espera del job. Responde el job cuando termina bien, y lanza un `GatewayError` cuando falla. Es lo que hace `dgw` con
`--yes`.

```ts
import fs from 'fs'

const fetch = await admin.command('lab', 'fetch')                              // las bases de datos contra el esquema
const push = await admin.command('lab', 'push', { stage: 'default', allowDestructive: false })
const data = JSON.parse(fs.readFileSync('countries.json', 'utf-8'))
const incorporated = await admin.command('lab', 'incorporate', { data, name: 'Countries' })
```

Paso a paso, para mostrar el preview antes de ejecutarlo:

| Método | |
| --- | --- |
| `commands(schema)` | los stages, lo que esta sesión puede ejecutar y el job en curso |
| `preview(schema, command, request?)` | lo que haría (sentencias, el diff del `lambdaORM.yaml`, las filas), y `previewId` para ejecutar exactamente eso |
| `run(schema, command, request?)` | lo inicia: el job (`version` responde enseguida, su resultado en `result`) |
| `jobs(schema)`, `job(schema, id)` | los jobs, o uno: `{ id, command, status: 'running' \| 'done' \| 'failed', result?, error?, … }` |
| `waitJob(schema, id, intervalMs = 500)` | pregunta por el job hasta que termina |

```ts
const preview = await admin.preview('lab', 'pull')
console.log(preview.diff)                                  // lo que pull escribiría en el lambdaORM.yaml
let job = await admin.run('lab', 'pull', { previewId: preview.previewId })
job = await admin.waitJob('lab', job.id)
```

`CommandRequest` (de `preview` y `command`): `stage`, `source`, `entities`, `data` y `name` (los datos de
`introspect`, `incorporate` o `import`, y el nombre de su entidad), `version` (de `migrate`), `columns`, `names`,
`tablePrefix`, `keep`. `RunRequest` (de `run` y `command`): `previewId`, `stage`, `source`, `entities`,
`allowDestructive` (los cambios que pueden perder datos), `save` (guardar el resultado de `export` en el workspace),
`functions` (de `test`). Un preview vence en 10 minutos y vale solo mientras el `lambdaORM.yaml` sea aquel con el que
se hizo; otro comando mientras uno corre es un `conflict`.

## El código y la estructura {#build}

`build(schema, request?)` es el código del dominio para un cliente ([dgw build](Repositories.md#build));
`BuildRequest`: `language` (`node` por defecto, o `go`, `csharp`, `java`, `kotlin`, `rust`, `python`), `model`,
`repositories`, `view`, `allRoles`, `write` (también en el workspace), `content` (el texto de cada archivo en la
respuesta). Responde `{ language, base, files: [{ path, bytes, written?, content? }] }`.

```ts
import fs from 'fs'
import path from 'path'

const built = await admin.build('lab', { language: 'node', content: true })
for (const file of built.files) fs.writeFileSync(path.join('src/domain', path.basename(file.path)), file.content!)
```

`structure(schema, source?, stage?)` es lo que λORM lee de las bases de datos de una fuente (ninguna: todas las fuentes
del stage) en un stage (ninguno: el primero): sus tablas, columnas y tipos, claves y relaciones, como los mappings de
λORM.

## Sobre MCP {#mcp}

Con `{ transport: 'mcp' }`, cada método que tiene una herramienta la llama en el MCP de management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6) y responde lo mismo que sobre REST; un error de una herramienta tiene el
mismo `code`, `errorName`, `status` y `details`.

```ts
const admin = createAdmin('http://localhost:9292', { transport: 'mcp' })
await admin.login(apiKey(process.env.LAB_API_KEY!))      // la sesión: siempre REST
const { text, version } = await admin.readSchema('lab')   // la herramienta admin_schema_get
console.log((await admin.tools()).map(t => t.name))
await admin.callTool('admin_expression_check', { expression: 'a > 1', context: 'stageSource' })
```

| Método | Sobre `mcp` |
| --- | --- |
| `login`, `logout`, `current`, `sessions`, `revoke`, `revokeCredential` | REST |
| `me`, `workspaces` | `admin_me`, `admin_workspaces` |
| `createWorkspace`, `removeWorkspace` | `admin_workspace_create`, `admin_workspace_remove` (\*) |
| `readSchema`, `writeSchema`, `patchSchema` | `admin_schema_get`, `admin_schema_put` (\*), `admin_schema_patch` (\*) |
| `validate`, `references` | `admin_validate`, `admin_references` |
| `variables`, `setVariables` | `admin_variables`, `admin_variables_set` (\*) |
| `commands`, `preview`, `run` | `admin_commands`, `admin_command_preview`, `admin_command_run` (\*) |
| `jobs`, `job` (y `waitJob`, `command` sobre ellos) | `admin_jobs`, `admin_job` |
| `build`, `structure` | `admin_build` (\* con `write: true`), `admin_structure` |
| `request(method, path, body?)` | no en mcp: `unsupported` (`callTool` llama a cualquier herramienta) |
| `tools()`, `callTool(name, args?)` | siempre el MCP de management, en ambos transportes |

(\*) Las herramientas que escriben existen solo cuando el gateway tiene `mcp.adminWrites: true` (apagado por defecto:
un agente propone un cambio y una persona lo aplica). Sin él fallan con el código `forbidden`, y el mensaje nombra
`mcp.adminWrites`.

`request(method, path, body?)` llama a cualquier otra ruta de `/admin` sobre REST
([la API](../../data-gateway/Rest.md#administration)).

Los labs [Fetch and read](Labs.md#fetch-and-read), [Pull](Labs.md#pull), [Introspect](Labs.md#introspect) e
[Incorporate](Labs.md#incorporate) usan el cliente de administración.
