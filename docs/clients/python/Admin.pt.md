# Administração {#admin}

`lambdaorm_gateway.admin.AdminClient` é o cliente da porta `management` de um gateway
(`http(s)://host:port[/basePath]`): a API que o `dgw` e a IDE usam ([Administração](../../data-gateway/Admin.md)). Com
ele um programa abre uma sessão e então lê e escreve os workspaces e seu `lambdaORM.yaml`, executa os comandos de λORM
sobre um stage como jobs (`push`, `pull`, `fetch`, `import`, `introspect`…), gera o código de um schema e lê a
estrutura dos seus bancos de dados. Suas respostas são o JSON do gateway (`dict`, `list`).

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

## Criá-lo {#create}

```python
AdminClient(base_url: str, *, session="", timeout=30.0, headers=None, transport="rest")
```

| Argumento | |
| --- | --- |
| `base_url` | `http(s)://host:port[/basePath]`, sem credencial (um usuário nela, ou uma query, é o código `INVALID`) |
| `session` | o token de uma sessão já aberta (em vez de `login`) |
| `timeout` | os segundos de cada requisição |
| `headers` | cabeçalhos enviados em cada requisição |
| `transport` | `"rest"` (`REST`, o padrão) ou `"mcp"` (`MCP`): o [MCP de management](#mcp) |

## A sessão {#session}

| Método | |
| --- | --- |
| `login(credential, client)` | abre uma sessão; o cliente guarda seu token (`admin.session`) para as requisições seguintes; responde `{ id, token, credential, permissions, createdAt, expiresAt, idleTimeoutMs }` |
| `logout()` | fecha a sessão |
| `current()` | a sessão do cliente como o gateway a lista (id, credencial, datas, ip, cliente…) |
| `sessions(all=False)` | as sessões da credencial do cliente; `all=True`, as de todas as credenciais (a ação `session.admin`) |
| `revoke(id)` | encerra uma sessão pelo id: uma da sua própria credencial, ou qualquer uma com `session.admin` |
| `revoke_credential(credential, except_current=False)` | encerra todas as sessões de uma credencial (menos a do cliente com `except_current`): quantas |
| `me()` | quem é a sessão: seu usuário, como entrou, seus papéis da administração e, por schema, seu papel, seus stages e suas ações |

A credencial de `login` é uma de:

| | Enviada como |
| --- | --- |
| `Credential.basic(user, password)` | `Authorization: Basic` |
| `Credential.api_key(key, header="")` | `X-Api-Key`, ou o cabeçalho dado |
| `Credential.bearer(token)` | `Authorization: Bearer` (um JWT de um provedor de identidade) |

`ClientInfo(app=, version=, kind=)` diz quem a abre (`kind`: `cli`, `ide`, `app`); a IDE o lista. O token da sessão
vai no cabeçalho `X-Data-Gateway-Session` (`SESSION_HEADER`); o gateway guarda só seu hash, então mantenha-o em
segredo. Um programa que roda várias vezes pode guardar `login["token"]` e passá-lo como `session=`.

## Workspaces e o lambdaORM.yaml {#workspaces}

| Método | Responde |
| --- | --- |
| `workspaces()` | os workspaces dos schemas que a sessão lê: sua rota, estado e a versão do seu arquivo |
| `create_workspace(path, *, template="", copy_of="", name="", description="")` | `{ path, version, status }`: um workspace novo sob `orm.workspacePath`, vazio, de um modelo ou cópia de outro schema, servido na hora (`schema.admin`) |
| `remove_workspace(schema, confirm)` | move um workspace para `.trash` e deixa de servir seu schema; `confirm` repete sua rota; para onde foi |
| `read_schema(schema)` | `{ text, version }`: o `lambdaORM.yaml` (inteiro com `config.read`, senão as seções que a sessão lê) |
| `write_schema(schema, text, if_version)` | a nova versão: escreve o `lambdaORM.yaml` se ainda for `if_version`; um 412 é o código `CONFLICT`, com a versão e o texto que há agora em `details` |
| `patch_schema(schema, op, at, *, value=, to=, expected=)` | uma mudança de um elemento, mantendo o resto do arquivo: `op` `set`, `add`, `remove` ou `rename`; `at` o nomeia (`["domain", "entities", "Products"]`); `expected` o elemento como foi lido (outro valor agora e nada muda: 412) |
| `validate(text)` | os problemas de um `lambdaORM.yaml`, com sua linha, sem escrevê-lo |
| `references(schema, at)` | os elementos que usam um: o que um remove deixaria apontando para nada |
| `variables(schema)` | as variáveis que o schema nomeia e seu `.env` define, nunca um valor |
| `set_variables(schema, set=, remove=)` | põe e tira variáveis do `.env`; o schema recarrega com elas (`infrastructure.write`) |

```python
file = admin.read_schema("lab")
version = admin.write_schema("lab", file["text"].replace("length: 3", "length: 4"), file["version"])

admin.patch_schema("lab", "set", ["domain", "entities", "Countries", "properties", "name"],
                   value={"name": "name", "required": True, "length": 80})
print(admin.references("lab", ["domain", "entities", "States"]))
```

`schema` é a rota do schema (`"lab"`, `"iot/v1"`).

## Comandos e jobs {#commands}

Um comando de λORM roda no gateway como um **job**, um por vez por schema. Os que mudam os bancos de dados ou o schema
têm uma **prévia**: o que executariam (as sentenças, as linhas, o diff do `lambdaORM.yaml`) e um `previewId`; a
execução faz exatamente essa prévia.

| Comando | Prévia | O que faz |
| --- | --- | --- |
| `version`, `fetch`, `export`, `migrations`, `test` | não | as versões; as diferenças entre os bancos de dados e o schema; os dados do stage; o histórico das migrações; os testes dos projetos |
| `push`, `drop`, `migrate` | sim | a estrutura dos bancos de dados do stage |
| `import`, `seed` | sim | dados no stage |
| `pull`, `introspect`, `incorporate` | sim | o schema a partir dos bancos de dados, ou de uns dados |

Os comandos e suas permissões: [Administração](../../data-gateway/Admin.md#administration) e
[Sincronização do schema](../../schema/SchemaSynchronization.md).

| Método | Responde |
| --- | --- |
| `commands(schema)` | o que a sessão pode executar no schema: seus stages, por comando se pode, e o job em curso |
| `preview(schema, command, request)` | `{ previewId, command, stage, expiresAt, … }`: o que o comando faria |
| `run(schema, command, request)` | o job iniciado (`version` responde na hora: seu `result` é a resposta) |
| `jobs(schema)` | os jobs do schema, o mais novo primeiro, sem seu resultado |
| `job(schema, id)` | um job, com seu resultado: `{ id, schema, command, status, result, error, … }` |
| `wait_job(schema, id, interval=0.5, timeout=None)` | pergunta por um job a cada `interval` segundos até que termine; passado `timeout`, o código `TIMEOUT` |
| `command(schema, command, request, run)` | da prévia ao resultado: a prévia quando o comando tem uma, a execução e a espera; um job que falhou lança `GatewayError` com seu status e sua mensagem (e o job em `details`) |

`request` é um `dict` com os nomes do gateway: `stage` (vazio: o padrão do papel da sessão), `source`, `entities`,
`data` e `name` (o export para `import`; os dados que `introspect` e `incorporate` leem, e sua entidade raiz),
`version` (para a qual `migrate` volta), e para `pull` `columns`, `names`, `tablePrefix`, `keep`. `run` dá
`previewId`, `allowDestructive` (deixa `push` e `migrate` executarem o que pode perder dados), `save` (guarda um
`export` no workspace) e `functions` (as que `test` executa).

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

Uma prévia vale 10 minutos e só enquanto o `lambdaORM.yaml` for aquele com que foi feita; outro comando do mesmo schema
enquanto um roda responde `409`. Os jobs ficam em memória: um reinício do gateway os esquece (seus registros ficam em
`orm_state/jobs/`).

## O código e a estrutura {#build}

| Método | Responde |
| --- | --- |
| `build(schema, *, language=, model=, repositories=, view=, namespace=, jpa=, all_roles=, write=, content=)` | `{ language, base, files: [{ path, bytes, written, content }] }`: o código do domínio para uma linguagem, como [`dgw build`](Repositories.md#build) (`sourceCode.write`) |
| `structure(schema, source="", stage="")` | o que λORM lê dos bancos de dados de um source (vazio: todos os sources do stage) num stage (vazio: o primeiro): tabelas, colunas, chaves, relações (`infrastructure.read`) |

`language` é `node`, `go`, `csharp`, `java`, `kotlin`, `python` ou `rust`; `jpa` as anotações de JPA para `java` e
`kotlin`; `write` também o escreve no workspace; `content` responde o texto de cada arquivo.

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

`do(method, path, body)` envia qualquer outra requisição da porta de management com a sessão (só REST): para as rotas
para as quais este cliente não tem método. Uma rota que o gateway ainda não tem (501) é o código `UNSUPPORTED`.

## Sobre o MCP de management {#mcp}

`AdminClient(url, transport="mcp")` envia os métodos que têm uma ferramenta por `tools/call` do MCP de management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6; sem estado: sem `initialize`), com a mesma sessão ou cabeçalhos, e
responde o que eles respondem sobre REST. As sessões ficam no REST.

```python
from lambdaorm_gateway.admin import MCP, AdminClient, Credential

admin = AdminClient("http://localhost:9292", transport=MCP)
admin.login(Credential.api_key(key))
schema = admin.read_schema("northwind")                                     # admin_schema_get
files = admin.call_tool("admin_files", {"schema": "northwind", "dir": "src"})
```

| Método | Sobre MCP |
| --- | --- |
| `login`, `logout`, `current`, `sessions`, `revoke`, `revoke_credential` | REST (`/sessions`) |
| `me`, `workspaces` | `admin_me`, `admin_workspaces` |
| `create_workspace`, `remove_workspace` | `admin_workspace_create`, `admin_workspace_remove` |
| `read_schema`, `write_schema`, `patch_schema` | `admin_schema_get`, `admin_schema_put`, `admin_schema_patch` |
| `validate`, `references` | `admin_validate`, `admin_references` |
| `variables`, `set_variables` | `admin_variables`, `admin_variables_set` |
| `build`, `structure` | `admin_build` (sem `content`, os arquivos sem seu texto, como no REST), `admin_structure` |
| `commands`, `preview`, `run`, `jobs`, `job` (e `wait_job`, `command` sobre eles) | `admin_commands`, `admin_command_preview`, `admin_command_run`, `admin_jobs`, `admin_job` |
| `do` | nenhuma: o código `UNSUPPORTED` (`call_tool` é o caminho para as outras ferramentas) |

Nos dois transportes, `tools()` lista as ferramentas desse servidor (`name`, `title`, `description`, `inputSchema`,
`annotations`) e `call_tool(name, arguments)` chama uma pelo nome e responde o JSON do seu resultado. As ferramentas
sem método próprio: `admin_files`, `admin_file_content`, `admin_sources_check`, `admin_connection_test`,
`admin_expressions`, `admin_expression_check`.

### mcp.adminWrites {#admin-writes}

As ferramentas que escrevem (`admin_workspace_create`, `admin_workspace_remove`, `admin_schema_put`,
`admin_schema_patch`, `admin_variables_set`, `admin_command_run`, `admin_connection_test`, e `admin_build` com `write`)
existem só quando o gateway tem `mcp.adminWrites: true` (false por padrão): um agente propõe uma mudança e uma pessoa a
aplica. Sem isso lançam o código `FORBIDDEN`, e a mensagem cita `mcp.adminWrites`. Sobre REST os mesmos métodos só
precisam das permissões da sessão.

```yaml
# data-gateway.config.yaml
mcp:
  adminWrites: true
```
