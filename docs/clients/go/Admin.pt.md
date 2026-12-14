# Administração {#admin}

O pacote `admin` (`github.com/lambda-orm/data-gateway/packages/client-go/admin`) é o cliente da porta `management` do
gateway: suas sessões e sua administração (`/admin`), a API que o [`dgw`](../cli/index.md) e o IDE usam
([Administração](../../data-gateway/Admin.md)). Com ele um programa pode criar workspaces, ler e escrever o
`lambdaORM.yaml`, executar os comandos do λORM (`push`, `pull`, `fetch`, `import`…) como jobs e gerar o código de um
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

## O cliente {#client}

`admin.New(baseURL, options...)`: a URL base da porta de management, `http(s)://host:port[/basePath]`, sem credencial.

| Opção | |
| --- | --- |
| `WithTransport(admin.REST \| admin.MCP)` | como vai a administração: a API REST de `/admin` (padrão) ou o [MCP de management](#mcp) |
| `WithSession(token)` | uma sessão já aberta, pelo seu token |
| `WithTimeout(d)` | o tempo de cada requisição (padrão `gateway.DefaultTimeout`, 30 s) |
| `WithHeader(name, value)` | um cabeçalho em cada requisição |
| `WithHTTPClient(client)` | um `*http.Client` próprio: seu transporte, seu proxy, seus certificados |

## Sessões {#sessions}

`Login` abre uma sessão com uma credencial e guarda seu token, que cada requisição seguinte envia em
`X-Data-Gateway-Session` (`admin.SessionHeader`).

| Credencial | |
| --- | --- |
| `admin.Basic(user, password)` | um usuário e sua senha (`Authorization: Basic`) |
| `admin.APIKey(key, header)` | uma API key, em `X-Api-Key` ou no cabeçalho dado (`""`: `X-Api-Key`) |
| `admin.Bearer(token)` | um token (um JWT, ou uma chave que o gateway aceita como Bearer) |

| Método | |
| --- | --- |
| `Login(ctx, credential, ClientInfo{App, Version, Kind})` | `*Login{ID, Token, Credential, Permissions, CreatedAt, ExpiresAt, IdleTimeoutMs}`; `ClientInfo` é o que o IDE lista de quem a abriu |
| `Logout(ctx)` | fecha a sessão |
| `Session()` | seu token (`""` antes de `Login`) |
| `Current(ctx)` | a sessão como o gateway a lista (id, credencial, datas, ip, cliente…) |
| `Sessions(ctx, all)` | as sessões da credencial; `all`, as de todas as credenciais (a ação `session.admin`) |
| `Revoke(ctx, id)` | termina uma sessão: uma da própria credencial, ou qualquer uma com `session.admin` |
| `RevokeCredential(ctx, credential, exceptCurrent)` | termina todas as sessões de uma credencial (menos a própria com `exceptCurrent`): quantas |
| `Me(ctx)` | quem é a sessão: seu usuário, como entrou, seus papéis da administração e, por schema, seu papel, stages e ações |

O token é secreto: o gateway guarda só seu hash. Um programa que roda com frequência pode guardá-lo e voltar com
`WithSession(token)` até ele expirar.

## Workspaces {#workspaces}

| Método | |
| --- | --- |
| `Workspaces(ctx)` | os workspaces que a sessão lê: sua rota, estado e a versão do seu arquivo |
| `CreateWorkspace(ctx, NewWorkspace{Path, Template, CopyOf, Name, Description})` | cria um workspace sob `orm.workspacePath` (vazio, ou uma cópia de outro schema) e serve seu schema (a ação `schema.admin`): `*Created{Path, Version, Status}` |
| `RemoveWorkspace(ctx, schema, confirm)` | o move para `.trash` e deixa de servi-lo; `confirm` repete sua rota. Responde para onde foi |
| `Variables(ctx, schema)` | as variáveis do workspace: as que seu schema nomeia e as que seu `.env` define, nunca um valor |
| `SetVariables(ctx, schema, set, remove)` | atribui e remove variáveis do seu `.env`; seu schema recarrega com elas |

## O lambdaORM.yaml {#schema}

| Método | |
| --- | --- |
| `ReadSchema(ctx, schema)` | `*SchemaFile{Text, Version}`: inteiro com `config.read`, senão as seções que a sessão lê |
| `WriteSchema(ctx, schema, text, ifVersion)` | o escreve se ainda for a versão lida; responde a nova versão. Se mudou, o código `conflict` (412), com a versão e o texto atuais em `Error.Details` |
| `PatchSchema(ctx, schema, Patch{Op, At, Value, To, Expected})` | uma mudança de um elemento, mantendo o resto do arquivo (`Op`: `set`, `add`, `remove`, `rename`; `At`: seus nomes, `["domain","entities","Products"]`; `Expected`: o elemento como foi lido) |
| `References(ctx, schema, at)` | os elementos que usam um: o que um `remove` deixaria apontando para nada |
| `Validate(ctx, text)` | os problemas de um `lambdaORM.yaml`, com sua linha |

```go
file, err := c.ReadSchema(ctx, "lab")
text := strings.Replace(file.Text, "length: 3", "length: 4", 1)
version, err := c.WriteSchema(ctx, "lab", text, file.Version)
if gateway.IsCode(err, gateway.CodeConflict) {
	// outro o escreveu: ler de novo
}

_, err = c.PatchSchema(ctx, "lab", admin.Patch{Op: "rename", At: []string{"domain", "entities", "Countries"}, To: "Nations"})
```

## Comandos como jobs {#commands}

Os comandos do λORM sobre um stage rodam no gateway como jobs: `push`, `pull`, `fetch`, `drop`, `import`, `export`,
`introspect`, `incorporate`, `migrate`, `seed`, `test`, `version`…
([Sincronização do schema](../../schema/SchemaSynchronization.md)). Os que mudam algo têm antes uma **prévia**: o que
fariam (as sentenças por fonte, e as que podem perder dados; as linhas por entidade; o diff do `lambdaORM.yaml`; os
arquivos de seed ou as migrações a desfazer) e o id para executar exatamente isso.

| Método | |
| --- | --- |
| `Commands(ctx, schema)` | o que a sessão pode executar: seus stages, por comando se pode, e o job em curso |
| `Preview(ctx, schema, command, CommandRequest)` | `*Preview{PreviewID, Command, Stage, ExpiresAt, Raw}`; `Raw` é a resposta inteira |
| `Run(ctx, schema, command, RunRequest)` | o inicia: o `*Job` iniciado (`version` responde na hora, seu `Result` é a resposta) |
| `Jobs(ctx, schema)`, `Job(ctx, schema, id)` | os jobs que o gateway guarda, os mais novos primeiro (sem seu resultado); um, com seu resultado |
| `WaitJob(ctx, schema, id, interval)` | pergunta pelo job até ele terminar, ou `ctx` terminar (a cada `interval`; 500 ms se 0) |
| `Command(ctx, schema, command, CommandRequest, RunRequest)` | tudo: a prévia (para os comandos que a têm: `push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), a execução e a espera. Um job que falhou é um `*gateway.Error` com seu status e sua mensagem |

`CommandRequest`: `Stage` (vazio: o padrão do papel), `Source` e `Entities` (de `fetch`, `push`, `drop`, `pull`,
`introspect`, `incorporate`), `Data` (o export a importar, ou os dados que `introspect` e `incorporate` leem, com
`Name` sua entidade raiz), `Version` (a que `migrate` volta), `Columns`, `Names`, `TablePrefix` e `Keep` (de `pull`).
`RunRequest`: `PreviewID`, `AllowDestructive` (deixa `push` e `migrate` executarem o que pode perder dados: a ação
`destructive`), `Save` (guarda um export no workspace), `Functions` (de `test`), e `Stage`, `Source`, `Entities` para
os que não têm prévia.

`Job`: `ID`, `Schema`, `Command`, `Stage`, `Source`, `Entities`, `Status` (`running`, `done`, `failed`; `Running()`),
`Credential`, `StartedAt`, `FinishedAt`, `Result` (JSON), `Error` (`JobError{Name, Message, Status}`), `File`.

```go
preview, err := c.Preview(ctx, "lab", "pull", admin.CommandRequest{})
fmt.Println(string(preview.Raw))                      // o diff do lambdaORM.yaml
job, err := c.Command(ctx, "lab", "push", admin.CommandRequest{Stage: "default"}, admin.RunRequest{AllowDestructive: true})
fmt.Println(job.Status, string(job.Result))
```

## Código e estrutura {#build}

`Build(ctx, schema, BuildRequest)` gera o código do domínio de um schema (a ação `sourceCode.write`), como o
`dgw build`: `*Built{Language, Base, Files}`, cada arquivo `BuiltFile{Path, Bytes, Written, Content}`.

| `BuildRequest` | |
| --- | --- |
| `Language` | `node` (padrão), `go`, `csharp`, `java`, `kotlin`, `python`, `rust` |
| `Model`, `Repositories` | `*bool`: só o modelo, só os repositórios (ambos quando nenhum é dado) |
| `View`, `AllRoles` | uma `view.role` cujo domínio o código tem; cada papel da view na sua pasta |
| `Namespace` | o pacote (Go, Java, Kotlin) ou o namespace (C#); por padrão, o de `paths.domain` |
| `Jpa` | as classes de Java e Kotlin com as anotações de JPA |
| `Write` | também o escreve no workspace (o modelo reescrito, um repositório só quando não está lá) |
| `Content` | o texto de cada arquivo na resposta |

`Structure(ctx, schema, source, stage)` é o que o λORM lê dos bancos de dados de uma fonte (vazio: todas as fontes do
stage) num stage (vazio: o primeiro): tabelas, colunas com seus tipos, chaves, relações (a ação `infrastructure.read`).

```go
built, err := c.Build(ctx, "lab", admin.BuildRequest{Language: "go", Content: true})
for _, f := range built.Files {
	os.WriteFile(filepath.Join("domain", f.Path), []byte(f.Content), 0o644)
}
structure, err := c.Structure(ctx, "lab", "", "")
```

## Pelo MCP de management {#mcp}

`admin.WithTransport(admin.MCP)` envia a administração pelo MCP de management (`POST {basePath}/admin/mcp`,
gateway ≥ 9.6, sem estado: sem `initialize` antes) com a mesma sessão. Cada método com uma ferramenta a chama e
responde o mesmo tipo que por REST:

| Método | Ferramenta |
| --- | --- |
| `Me` | `admin_me` |
| `Workspaces`, `CreateWorkspace`, `RemoveWorkspace` | `admin_workspaces`, `admin_workspace_create`¹, `admin_workspace_remove`¹ |
| `ReadSchema`, `WriteSchema`, `PatchSchema`, `References`, `Validate` | `admin_schema_get`, `admin_schema_put`¹, `admin_schema_patch`¹, `admin_references`, `admin_validate` |
| `Variables`, `SetVariables` | `admin_variables`, `admin_variables_set`¹ |
| `Commands`, `Preview`, `Run`, `Jobs`, `Job`, `WaitJob`, `Command` | `admin_commands`, `admin_command_preview`, `admin_command_run`¹, `admin_jobs`, `admin_job` |
| `Build` | `admin_build` (com `Write`¹); o texto dos arquivos só com `Content`, como por REST |
| `Structure` | `admin_structure` |
| `Login`, `Logout`, `Current`, `Sessions`, `Revoke`, `RevokeCredential`, `Do` | sempre REST (`POST /sessions` abre a sessão) |

¹ Uma ferramenta que escreve: o gateway a tem só com `mcp.adminWrites: true` (desligado por padrão). Sem isso o método
responde o código `forbidden`, com uma mensagem que nomeia `mcp.adminWrites`. Um método sem ferramenta responde
`unsupported`.

`Tools(ctx)` lista as ferramentas desse MCP (`[]Tool{Name, Title, Description, InputSchema, Annotations}`) e
`CallTool(ctx, name, args)` chama qualquer uma, nos dois transportes: o JSON do seu resultado, ou um `*gateway.Error`.

```go
c, err := admin.New("http://localhost:9292", admin.WithTransport(admin.MCP))
_, err = c.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "my-tool"}) // REST
file, err := c.ReadSchema(ctx, "lab")                                                              // admin_schema_get
tools, err := c.Tools(ctx)
raw, err := c.CallTool(ctx, "admin_jobs", map[string]any{"schema": "lab"})
```

## Outras rotas {#do}

`Do(ctx, method, path, body, out)` envia qualquer requisição de management com a sessão (um caminho sob a base,
`/admin/…`) e decodifica seu JSON em `out` (`nil`: ignorado): para as rotas que o pacote ainda não tem como método.
Sempre REST. Uma rota que o gateway ainda não tem responde 501: o código `unsupported`.

## Erros {#errors}

Uma falha é um `*gateway.Error`, igual às operações dos dados ([Erros](Errors.md)): uma sessão que expirou é
`unauthorized`; uma ação que falta, `forbidden`; um arquivo que mudou desde que foi lido, `conflict` (412) com
`Details`; um schema que não é válido, `invalid` com seus problemas em `Details`.
