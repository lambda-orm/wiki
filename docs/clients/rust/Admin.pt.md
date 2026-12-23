# Administração {#admin}

O módulo `admin` (`lambdaorm_gateway::admin`) é o cliente da porta `management` do gateway: suas sessões e sua
administração (`/admin`), a API que o [`dgw`](../cli/index.md) e o IDE usam
([Administração](../../data-gateway/Admin.md)). Com ele um programa pode criar workspaces, ler e escrever o
`lambdaORM.yaml`, executar os comandos do λORM (`push`, `pull`, `fetch`, `import`…) como jobs e gerar o código de um
schema.

```rust
use lambdaorm_gateway::admin::{AdminClient, ClientInfo, Credential};

let mut admin = AdminClient::new("http://localhost:9292")?;
admin.login(Credential::api_key(&std::env::var("LAB_API_KEY")?, None), ClientInfo { app: Some("my-tool".into()), ..Default::default() }).await?;
let file = admin.read_schema("lab").await?;
admin.logout().await?;
```

## O cliente {#client}

`AdminClient::new(base_url)`: a URL base da porta de management, `http(s)://host:port[/basePath]`, sem credencial (uma
credencial ou uma query na URL é `ErrorCode::Invalid`). O resto é um builder:

| | |
| --- | --- |
| `.with_transport(AdminTransport::Rest \| AdminTransport::Mcp)` | como vai a administração: a API REST de `/admin` (padrão) ou o [MCP de management](#mcp); `.transport()` diz qual |
| `.with_session(token)` | uma sessão já aberta, pelo seu token |
| `.with_timeout(Duration)` | o tempo de cada requisição (padrão `DEFAULT_TIMEOUT`, 30 s) |
| `.with_header(name, value)` | um cabeçalho em cada requisição |

## Sessões {#sessions}

`login` abre uma sessão com uma credencial e guarda seu token, que cada requisição seguinte envia em
`X-Data-Gateway-Session`. `login` e `logout` recebem `&mut self`.

| Credencial | |
| --- | --- |
| `Credential::basic(user, password)` | um usuário e sua senha (`Authorization: Basic`) |
| `Credential::api_key(key, header)` | uma API key, em `X-Api-Key` ou no cabeçalho dado (`None`: `X-Api-Key`) |
| `Credential::bearer(token)` | um token (um JWT, ou uma chave que o gateway aceita como Bearer) |

| Método | |
| --- | --- |
| `login(credential, ClientInfo { app, version, kind })` | `Login { id, token, credential, permissions, created_at, expires_at, idle_timeout_ms }`; `ClientInfo` é o que o IDE lista de quem a abriu |
| `logout()` | fecha a sessão |
| `session()` | seu token (`None` antes de `login`) |
| `current()` | a sessão como o gateway a lista (id, credencial, datas, ip, cliente…) |
| `sessions(all)` | as sessões da credencial; `all`, as de todas as credenciais (a ação `session.admin`) |
| `revoke(id)` | termina uma sessão: uma da própria credencial, ou qualquer uma com `session.admin` |
| `revoke_credential(credential, except_current)` | termina todas as sessões de uma credencial (menos a própria com `except_current`): quantas |
| `me()` | quem é a sessão: seu usuário, como entrou, seus papéis da administração e, por schema, seu papel, stages e ações |

O token é secreto: o gateway guarda só seu hash. Um programa que roda com frequência pode guardá-lo e voltar com
`.with_session(token)` até ele expirar. As respostas sem um tipo próprio são `serde_json::Value`.

## Workspaces {#workspaces}

| Método | |
| --- | --- |
| `workspaces()` | os workspaces que a sessão lê: sua rota, estado e a versão do seu arquivo |
| `create_workspace(&NewWorkspace { path, template, copy_of, name, description })` | cria um workspace sob `orm.workspacePath` (vazio, ou uma cópia de outro schema) e serve seu schema (a ação `schema.admin`): `Created { path, version, status }` |
| `remove_workspace(schema, confirm)` | o move para `.trash` e deixa de servi-lo; `confirm` repete sua rota. Responde para onde foi |
| `variables(schema)` | as variáveis do workspace: as que seu schema nomeia e as que seu `.env` define, nunca um valor |
| `set_variables(schema, &[(name, value)], &[remove])` | atribui e remove variáveis do seu `.env`; seu schema recarrega com elas |

## The lambdaORM.yaml {#schema}

| Método | |
| --- | --- |
| `read_schema(schema)` | `SchemaFile { text, version }`: inteiro com `config.read`, senão as seções que a sessão lê |
| `write_schema(schema, text, if_version)` | o escreve se ainda for a versão lida; responde a nova versão. Se mudou, seu código é `Conflict` (412), com a versão e o texto que há agora em `details` |
| `patch_schema(schema, &Patch { op, at, value, to, expected })` | uma mudança de um elemento, mantendo o resto do arquivo (`op`: `set`, `add`, `remove`, `rename`; `at`: seus nomes, `["domain","entities","Products"]`; `expected`: o elemento como foi lido) |
| `references(schema, &[…])` | os elementos que usam um: o que um `remove` deixaria apontando para nada |
| `validate(text)` | os problemas de um `lambdaORM.yaml`, com sua linha |

```rust
use lambdaorm_gateway::admin::Patch;

let file = admin.read_schema("lab").await?;
let text = file.text.replacen("length: 3", "length: 4", 1);
match admin.write_schema("lab", &text, &file.version).await {
    Err(e) if e.status == 412 => { /* outro o escreveu: ler de novo */ }
    other => { other?; }
}
admin.patch_schema("lab", &Patch {
    op: "rename".into(),
    at: vec!["domain".into(), "entities".into(), "Countries".into()],
    to: Some("Nations".into()),
    ..Default::default()
}).await?;
```

## Comandos como jobs {#commands}

Os comandos do λORM sobre um stage rodam no gateway como jobs: `push`, `pull`, `fetch`, `drop`, `import`, `export`,
`introspect`, `incorporate`, `migrate`, `seed`, `test`, `version`… ([Sincronização do schema](../../schema/SchemaSynchronization.md)).
Os que mudam algo têm antes uma **prévia**: o que fariam (as sentenças por fonte, e as que podem perder dados; as
linhas por entidade; o diff do `lambdaORM.yaml`; os arquivos de seed ou as migrações a desfazer) e o id para executar
exatamente isso.

| Método | |
| --- | --- |
| `commands(schema)` | o que a sessão pode executar: seus stages, por comando se pode, e o job em curso |
| `preview(schema, command, &CommandRequest)` | `Preview { preview_id, command, stage, expires_at, raw }`; `raw` é a resposta inteira |
| `run(schema, command, &RunRequest)` | o inicia: o `Job` iniciado (`version` responde na hora, seu `result` é a resposta) |
| `jobs(schema)`, `job(schema, id)` | os jobs que o gateway guarda, os mais novos primeiro (sem seu resultado); um, com seu resultado |
| `wait_job(schema, id, interval)` | pergunta pelo job até ele terminar (a cada `interval`: `Option<Duration>`) |
| `command(schema, command, &CommandRequest, RunRequest)` | tudo: a prévia (para os comandos que a têm: `push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), a execução e a espera. Um job que falhou é um `Error` com seu status e sua mensagem |

`CommandRequest`: `stage` (`None`: o padrão do papel), `source` e `entities` (de `fetch`, `push`, `drop`, `pull`,
`introspect`, `incorporate`), `data` (o export a importar, ou os dados que `introspect` e `incorporate` leem, com
`name` sua entidade raiz), `version` (a que `migrate` volta), `columns`, `names`, `table_prefix` e `keep` (de `pull`).
`RunRequest`: `preview_id`, `allow_destructive` (deixa `push` e `migrate` executarem o que pode perder dados: a ação
`destructive`), `save` (guarda um export no workspace), `functions` (de `test`), e `stage`, `source`, `entities` para
os que não têm prévia. Ambos são `Default`.

`Job`: `id`, `schema`, `command`, `stage`, `source`, `entities`, `status` (`running`, `done`, `failed`; `running()`),
`credential`, `started_at`, `finished_at`, `result` (`Option<Value>`), `error` (`JobError { name, message, status }`),
`file`.

```rust
use lambdaorm_gateway::admin::{CommandRequest, RunRequest};

let preview = admin.preview("lab", "pull", &CommandRequest::default()).await?;
println!("{}", preview.raw["diff"]);                  // o diff do lambdaORM.yaml
let job = admin
    .command("lab", "push", &CommandRequest { stage: Some("default".into()), ..Default::default() },
        RunRequest { allow_destructive: true, ..Default::default() })
    .await?;
println!("{} {:?}", job.status, job.result);
```

## Código e estrutura {#build}

`build(schema, &BuildRequest)` gera o código do domínio de um schema (a ação `sourceCode.write`), como o
`dgw build`: `Built { language, base, files }`, each file `BuiltFile { path, bytes, written, content }`.

| `BuildRequest` | |
| --- | --- |
| `language` | `node` (padrão), `go`, `csharp`, `java`, `kotlin`, `python`, `rust` |
| `model`, `repositories` | `Option<bool>`: só o modelo, só os repositórios (ambos quando nenhum é dado) |
| `view`, `all_roles` | uma `view.role` cujo domínio o código tem; cada papel da view na sua pasta |
| `namespace` | o pacote (Go, Java, Kotlin) ou o namespace (C#); por padrão, o de `paths.domain` |
| `jpa` | as classes de Java e Kotlin com as anotações de JPA |
| `write` | também o escreve no workspace (o modelo reescrito, um repositório só quando não está lá) |
| `content` | o texto de cada arquivo na resposta |

`structure(schema, source, stage)` (`Option<&str>` ambos) é o que o λORM lê dos bancos de dados de uma fonte (`None`:
todas as fontes do stage) num stage (`None`: o primeiro): tabelas, colunas com seus tipos, chaves, relações (a ação
`infrastructure.read`).

```rust
use lambdaorm_gateway::admin::BuildRequest;

let built = admin.build("lab", &BuildRequest { language: Some("rust".into()), content: true, ..Default::default() }).await?;
for f in &built.files {
    std::fs::write(format!("src/domain/{}", f.path), f.content.as_deref().unwrap_or_default())?;
}
let structure = admin.structure("lab", None, None).await?;
```

## Pelo MCP de management {#mcp}

`.with_transport(AdminTransport::Mcp)` envia os métodos que têm uma ferramenta ao MCP de management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6, com a sessão) e responde o que respondem por REST:

| Método | Ferramenta |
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
| `login`, `logout`, `current`, `sessions`, `revoke`, `revoke_credential` | ficam no REST: a sessão é `POST /sessions` |
| `send` | `ErrorCode::Unsupported`: use `call_tool` |

¹ Uma ferramenta que escreve: o gateway a tem só com `mcp.adminWrites: true` (desligado por padrão). Sem isso o método
falha com `ErrorCode::Forbidden` e uma mensagem que nomeia `mcp.adminWrites`.

`tools()` lista as ferramentas desse MCP (`Vec<AdminTool { name, title, description, input_schema, annotations }>`) e
`call_tool(name, args)` chama qualquer uma, com os dois transportes. As ferramentas sem método próprio (`admin_files`,
`admin_file_content`, `admin_sources_check`, `admin_connection_test`, `admin_expressions`, `admin_expression_check`)
são alcançadas com `call_tool`. `initialize()` responde o que é o servidor (não é preciso antes das outras chamadas:
ele não tem estado).

```rust
use lambdaorm_gateway::admin::AdminTransport;

let mut admin = AdminClient::new("http://localhost:9292")?.with_transport(AdminTransport::Mcp);
admin.login(Credential::basic("modeler", &password), ClientInfo::default()).await?; // REST
let file = admin.read_schema("lab").await?; // admin_schema_get
let check = admin.call_tool("admin_sources_check", json!({ "schema": "lab" })).await?;
```

## Outras rotas {#send}

`send::<T>(method, path, body)` envia qualquer requisição de management com a sessão (um caminho sob a base, `/admin/…`)
e lê seu JSON em `T`: para as rotas que o cliente ainda não tem como método. Só REST. `method` é um `reqwest::Method`,
então o crate precisa de `reqwest` como dependência para usá-lo. Uma rota que o gateway ainda não tem responde 501:
`ErrorCode::Unsupported`.

## Erros {#errors}

Uma falha é um `lambdaorm_gateway::Error`, igual às operações dos dados ([Erros](Errors.md)), com o `status` da
resposta e o `name` do erro do seu corpo: uma sessão que expirou é `Unauthorized`; uma ação que falta, `Forbidden`; um
schema que não é válido, `Invalid`. Um arquivo que mudou desde que foi lido responde 412: seu código é `Conflict`,
com a versão e o texto que há agora em seus `details`.
