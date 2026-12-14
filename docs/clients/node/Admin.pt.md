# Administração {#admin}

`createAdmin(url, options?)` dá um `AdminClient`, o cliente da porta `management` de um gateway: suas sessões, os
workspaces dos seus esquemas e seu `lambdaORM.yaml`, os comandos de λORM sobre um stage como jobs, o código de um
esquema e a estrutura dos seus bancos de dados. É a API que `dgw` e o IDE usam
([Administração](../../data-gateway/Admin.md)).

```ts
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

const admin = createAdmin('http://localhost:9292')   // os exemplos abaixo usam este admin
await admin.login(apiKey(process.env.LAB_API_KEY!))
try {
	const job = await admin.command('lab', 'push', { stage: 'default' })
	console.log(job.status, job.result)
} finally {
	await admin.logout()
}
```

## createAdmin {#create}

`createAdmin(url, options?)`: a URL de management, `http(s)://host:port[/basePath]`, sem credencial nem parâmetros
(`invalid` caso contrário). `AdminOptions`:

| Opção | Padrão | |
| --- | --- | --- |
| `transport` | `'rest'` | `'rest'`: a API REST de `/admin`; `'mcp'`: os métodos que têm uma ferramenta vão pelo MCP de management ([sobre MCP](#mcp)) |
| `session` | | o token de uma sessão já aberta |
| `timeoutMs` | 30000 | os milissegundos que cada requisição pode levar |
| `headers` | | outros cabeçalhos de cada requisição |

`admin.token` é o token da sessão aberta (para guardá-lo e passá-lo depois como `session`), e `admin.transport` o
transporte (`'rest'` ou `'mcp'`).

## Sessões {#sessions}

`login(credential, client?)` abre uma sessão com uma credencial, que nunca é guardada: só o token da sessão é, e as
chamadas seguintes vão com ele (o cabeçalho `X-Data-Gateway-Session`, exportado como `SESSION_HEADER`). A credencial é
uma de:

| Função | Envia |
| --- | --- |
| `apiKey(key, header = 'X-Api-Key')` | uma API key |
| `basic(user, password)` | `Authorization: Basic` |
| `bearer(token)` | `Authorization: Bearer <token>` (um JWT de um provedor de identidade) |

```ts
import { basic } from '@lambdaorm/data-gateway-client-node'

const login = await admin.login(basic('modeler', process.env.MODELER_PASSWORD!), { app: 'my-tool', version: '1.0' })
console.log(login.credential, login.permissions, login.expiresAt)
```

| Método | |
| --- | --- |
| `login(credential, client?)` | abre a sessão: `{ id, token, credential, permissions, createdAt, expiresAt, idleTimeoutMs }`; `client` (`{ app?, version?, kind? }`) nomeia quem a abre na lista de sessões |
| `logout()` | a fecha |
| `current()` | a sessão aberta |
| `sessions(all = false)` | as sessões desta credencial; `true`: todas (um administrador) |
| `revoke(id)` | fecha uma sessão pelo seu id |
| `revokeCredential(credential, exceptCurrent = false)` | fecha todas as sessões de uma credencial; responde quantas |
| `me()` | quem é a sessão: seus papéis da administração e, por esquema, seus papéis, stages e ações |

As sessões são sempre abertas sobre REST (`POST /sessions`), também com `transport: 'mcp'`.

## Workspaces e o lambdaORM.yaml {#workspaces}

Um workspace é a pasta de um esquema, nomeada pela sua rota (`lab`, `iot/v1`); `''` é o esquema na raiz do gateway
(`~` na URL).

| Método | |
| --- | --- |
| `workspaces()` | os workspaces que esta sessão vê |
| `createWorkspace({ path, template?, copyOf?, name?, description? })` | um esquema novo, vazio ou cópia de outro: `{ path, version, status }` |
| `removeWorkspace(schema, confirm)` | o remove (`confirm` é de novo sua rota): responde para onde foi (a lixeira) |
| `readSchema(schema)` | seu `lambdaORM.yaml`: `{ text, version }` |
| `writeSchema(schema, text, ifVersion)` | o escreve, se ainda for a versão lida: responde a nova versão |
| `validate(text)` | verifica um `lambdaORM.yaml` sem escrevê-lo |
| `patchSchema(schema, patch)` | muda um elemento: `{ op: 'set' \| 'add' \| 'remove' \| 'rename', at, value?, to?, expected? }` |
| `references(schema, at)` | onde um elemento é usado (`at = ['domain', 'entities', 'Products']`) |
| `variables(schema)`, `setVariables(schema, set?, remove?)` | as variáveis do seu `.env`: lê-las, definir algumas e remover outras |

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'

const { text, version } = await admin.readSchema('lab')
try {
	await admin.writeSchema('lab', text.replace('length: 3', 'length: 4'), version)
} catch (error) {
	// outro o escreveu antes: o código conflict (412), e details tem a versão e o texto que há
	if (error instanceof GatewayError && error.code === 'conflict') console.log(error.details)
}
await admin.patchSchema('lab', { op: 'set', at: ['domain', 'entities', 'Countries', 'properties', 'name', 'length'], value: 80 })
await admin.setVariables('lab', { CNN_POSTGRES: '{"host":"postgres"}' }, ['OLD_VARIABLE'])
```

Uma escrita através da administração recarrega o esquema no gateway.

## Comandos como jobs {#commands}

Os [comandos de λORM](../../schema/SchemaSynchronization.md) rodam no gateway, sobre um stage, como jobs: um por vez
por esquema. Os que mudam os bancos de dados ou o esquema (`push`, `drop`, `import`, `migrate`, `seed`, `pull`,
`introspect`, `incorporate`) executam exatamente um preview feito antes; os demais (`fetch`, `export`, `version`,
`migrations`, `test`…) rodam na hora.

**`command(schema, command, request?)`** faz tudo: o preview quando o comando tem um, a execução, e a espera do job.
Responde o job quando termina bem, e lança um `GatewayError` quando falha. É o que `dgw` faz com `--yes`.

```ts
import fs from 'fs'

const fetch = await admin.command('lab', 'fetch')                              // os bancos de dados contra o esquema
const push = await admin.command('lab', 'push', { stage: 'default', allowDestructive: false })
const data = JSON.parse(fs.readFileSync('countries.json', 'utf-8'))
const incorporated = await admin.command('lab', 'incorporate', { data, name: 'Countries' })
```

Passo a passo, para mostrar o preview antes de executá-lo:

| Método | |
| --- | --- |
| `commands(schema)` | os stages, o que esta sessão pode executar e o job em curso |
| `preview(schema, command, request?)` | o que faria (sentenças, o diff do `lambdaORM.yaml`, as linhas), e `previewId` para executar exatamente isso |
| `run(schema, command, request?)` | o inicia: o job (`version` responde na hora, seu resultado em `result`) |
| `jobs(schema)`, `job(schema, id)` | os jobs, ou um: `{ id, command, status: 'running' \| 'done' \| 'failed', result?, error?, … }` |
| `waitJob(schema, id, intervalMs = 500)` | pergunta pelo job até que termine |

```ts
const preview = await admin.preview('lab', 'pull')
console.log(preview.diff)                                  // o que pull escreveria no lambdaORM.yaml
let job = await admin.run('lab', 'pull', { previewId: preview.previewId })
job = await admin.waitJob('lab', job.id)
```

`CommandRequest` (de `preview` e `command`): `stage`, `source`, `entities`, `data` e `name` (os dados de
`introspect`, `incorporate` ou `import`, e o nome da sua entidade), `version` (de `migrate`), `columns`, `names`,
`tablePrefix`, `keep`. `RunRequest` (de `run` e `command`): `previewId`, `stage`, `source`, `entities`,
`allowDestructive` (as mudanças que podem perder dados), `save` (guardar o resultado de `export` no workspace),
`functions` (de `test`). Um preview expira em 10 minutos e vale só enquanto o `lambdaORM.yaml` for aquele com que foi
feito; outro comando enquanto um roda é um `conflict`.

## O código e a estrutura {#build}

`build(schema, request?)` é o código do domínio para um cliente ([dgw build](Repositories.md#build)); `BuildRequest`:
`language` (`node` por padrão, ou `go`, `csharp`, `java`, `kotlin`, `rust`, `python`), `model`, `repositories`,
`view`, `allRoles`, `write` (também no workspace), `content` (o texto de cada arquivo na resposta). Responde
`{ language, base, files: [{ path, bytes, written?, content? }] }`.

```ts
import fs from 'fs'
import path from 'path'

const built = await admin.build('lab', { language: 'node', content: true })
for (const file of built.files) fs.writeFileSync(path.join('src/domain', path.basename(file.path)), file.content!)
```

`structure(schema, source?, stage?)` é o que λORM lê dos bancos de dados de uma fonte (nenhuma: todas as fontes do
stage) em um stage (nenhum: o primeiro): suas tabelas, colunas e tipos, chaves e relações, como os mappings de λORM.

## Sobre MCP {#mcp}

Com `{ transport: 'mcp' }`, cada método que tem uma ferramenta a chama no MCP de management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6) e responde o mesmo que sobre REST; um erro de uma ferramenta tem o mesmo
`code`, `errorName`, `status` e `details`.

```ts
const admin = createAdmin('http://localhost:9292', { transport: 'mcp' })
await admin.login(apiKey(process.env.LAB_API_KEY!))      // a sessão: sempre REST
const { text, version } = await admin.readSchema('lab')   // a ferramenta admin_schema_get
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
| `jobs`, `job` (e `waitJob`, `command` sobre eles) | `admin_jobs`, `admin_job` |
| `build`, `structure` | `admin_build` (\* com `write: true`), `admin_structure` |
| `request(method, path, body?)` | não no mcp: `unsupported` (`callTool` chama qualquer ferramenta) |
| `tools()`, `callTool(name, args?)` | sempre o MCP de management, nos dois transportes |

(\*) As ferramentas que escrevem existem só quando o gateway tem `mcp.adminWrites: true` (desligado por padrão: um
agente propõe uma mudança e uma pessoa a aplica). Sem ele falham com o código `forbidden`, e a mensagem nomeia
`mcp.adminWrites`.

`request(method, path, body?)` chama qualquer outra rota de `/admin` sobre REST
([a API](../../data-gateway/Rest.md#administration)).

Os labs [Fetch and read](Labs.md#fetch-and-read), [Pull](Labs.md#pull), [Introspect](Labs.md#introspect) e
[Incorporate](Labs.md#incorporate) usam o cliente de administração.
