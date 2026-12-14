# Administração {#admin}

`AdminClient` é o cliente da porta `management` de um gateway (`http(s)://host:port[/basePath]`): a API que o `dgw` e
a IDE usam ([Administração](../../data-gateway/Admin.md)). Com ele um programa abre uma sessão e então lê e escreve os
workspaces e seu `lambdaORM.yaml`, executa os comandos de λORM sobre um stage como jobs (`push`, `pull`, `fetch`,
`import`, `introspect`…), gera o código de um schema e lê a estrutura dos seus bancos de dados.

```csharp
using LambdaOrm.DataGateway;

using var admin = new AdminClient("http://localhost:9292");
await admin.LoginAsync(AdminClient.ApiKey(Environment.GetEnvironmentVariable("LAB_API_KEY")!));
try
{
    var job = await admin.CommandAsync("lab", "push", new CommandRequest { Stage = "default" });
    Console.WriteLine($"{job.Command}: {job.Status}");
}
finally
{
    await admin.LogoutAsync();
}
```

## Criá-lo {#create}

```csharp
public AdminClient(string url, AdminOptions? options = null)
```

| `AdminOptions` | Padrão | |
| --- | --- | --- |
| `Session` | | o token de uma sessão já aberta (em vez de `LoginAsync`) |
| `Timeout` | 30 s | quanto uma requisição espera |
| `Headers` | | cabeçalhos enviados em cada requisição |
| `Handler` | | o `HttpMessageHandler` do seu `HttpClient` (um proxy, um certificado, os testes) |
| `Transport` | `AdminTransport.Rest` | REST (`/admin`) ou `AdminTransport.Mcp`, o [MCP de management](#mcp) |

`AdminClient` é `IDisposable`: `using` libera seu `HttpClient`.

## A sessão {#session}

| Método | |
| --- | --- |
| `LoginAsync(credential, client)` | abre uma sessão; o cliente guarda seu token (`Session`) para as requisições seguintes; responde `Login` (`Id`, `Token`, `Credential`, `Permissions`, `CreatedAt`, `ExpiresAt`, `IdleTimeoutMs`) |
| `LogoutAsync()` | fecha a sessão |
| `CurrentAsync()` | a sessão do cliente |
| `MeAsync()` | quem é a sessão: sua credencial, seus papéis e o que eles permitem, por schema |

A credencial de `LoginAsync` é uma de:

| | Enviada como |
| --- | --- |
| `AdminClient.Basic(user, password)` | `Authorization: Basic` |
| `AdminClient.ApiKey(key, header)` | `X-Api-Key`, ou o cabeçalho dado |
| `AdminClient.Bearer(token)` | `Authorization: Bearer` (um token de um provedor de identidade) |

`ClientInfo(App, Version, Kind)` diz quem a abre (`kind`: `cli`, `ide`, `app`), para o log do gateway. O token da
sessão vai no cabeçalho `X-Data-Gateway-Session` (`AdminClient.SessionHeader`); o gateway guarda só seu hash, então
mantenha-o em segredo. Um programa que roda várias vezes pode guardar `Login.Token` e passá-lo como
`AdminOptions.Session`.

## Workspaces e o lambdaORM.yaml {#workspaces}

| Método | Responde |
| --- | --- |
| `WorkspacesAsync()` | os schemas (seus workspaces) que a sessão vê, com seu estado |
| `CreateWorkspaceAsync(new NewWorkspace(path, template, copyOf, name, description))` | `Created(Path, Version, Status)`: um workspace novo, vazio, de um modelo ou cópia de outro schema, servido na hora |
| `ReadSchemaAsync(schema)` | `SchemaFile(Text, Version)`: o `lambdaORM.yaml` e sua versão |
| `WriteSchemaAsync(schema, text, ifVersion)` | a nova versão: escreve o `lambdaORM.yaml` se ainda for `ifVersion` e continuar válido; o schema recarrega |
| `VariablesAsync(schema)` | as variáveis do schema: seus nomes, se têm valor, de onde ele vem (nunca seus valores) |

```csharp
var file = await admin.ReadSchemaAsync("lab");
var text = file.Text.Replace("length: 3", "length: 4");
var version = await admin.WriteSchemaAsync("lab", text, file.Version);   // a conflict if someone wrote it meanwhile
```

`schema` é a rota do schema (`"lab"`, `"iot/v1"`; `""` para o da raiz).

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
| `PreviewAsync(schema, command, request)` | `JsonObject`: o que o comando faria, e seu `previewId` |
| `RunAsync(schema, command, run)` | `Job`: o job iniciado (`version` responde na hora: seu `Result` é a resposta) |
| `JobsAsync(schema)` | `List<Job>`: os jobs do schema, o mais novo primeiro, sem seu resultado |
| `JobAsync(schema, id)` | `Job`: um job, com seu resultado |
| `WaitJobAsync(schema, id, interval)` | pergunta por um job a cada `interval` (500 ms por padrão) até que termine |
| `CommandAsync(schema, command, request, run)` | da prévia ao resultado: a prévia quando o comando tem uma, a execução e a espera; um job que falhou é uma `GatewayException` com seu status e sua mensagem |

`CommandRequest` é sobre o que um comando roda:

| `CommandRequest` | |
| --- | --- |
| `Stage` | o stage (null: o padrão do papel da sessão) |
| `Source`, `Entities` | só este source, só estas entidades (`fetch`, `push`, `drop`, `pull`, `introspect`, `incorporate`) |
| `Data`, `Name` | o export para `import`; os dados que `introspect` e `incorporate` leem, e `Name`, sua entidade raiz |
| `Version` | a versão para a qual `migrate` volta |
| `Columns`, `Names`, `TablePrefix`, `Keep` | `pull`: as colunas de cada tabela, os nomes das entidades, o prefixo das tabelas, manter o que os bancos de dados não têm |

`RunRequest` é como roda: `PreviewId` (a prévia que faz), `AllowDestructive` (deixa `push` e `migrate` executarem o
que pode perder dados), `Save` (guarda um `export` no workspace), `Functions` (as que `test` executa), e `Stage`,
`Source`, `Entities` para os comandos sem prévia.

`Job` tem `Id`, `Schema`, `Command`, `Stage`, `Status` (`running`, `done`, `failed`; `Running`), `Credential`,
`StartedAt`, `FinishedAt`, `Result`, `Error` (`JobError(Name, Message, Status)`) e `File` (o arquivo que escreveu).

```csharp
// pull: its preview (the diff of the lambdaORM.yaml), then the run
var preview = await admin.PreviewAsync("lab", "pull");
Console.WriteLine($"+{preview["diff"]?["added"]} -{preview["diff"]?["removed"]} lines");
var pulled = await admin.CommandAsync("lab", "pull");

// introspect: the entities of some data in the schema, and their tables
var request = new CommandRequest { Data = JsonNode.Parse(File.ReadAllText("countries.json")), Name = "Countries" };
var job = await admin.CommandAsync("lab", "introspect", request);

// a push that can lose data
var push = await admin.CommandAsync("lab", "push", new CommandRequest { Stage = "default" },
    new RunRequest { AllowDestructive = true });
```

Uma prévia vale 10 minutos e só enquanto o `lambdaORM.yaml` for aquele com que foi feita; outro comando do mesmo schema
enquanto um roda responde `409`. Os jobs ficam em memória: um reinício do gateway os esquece (seus registros ficam em
`orm_state/jobs/`).

## O código e a estrutura {#build}

| Método | Responde |
| --- | --- |
| `BuildAsync(schema, request)` | `Built(Language, Base, Files)`: o código do domínio para uma linguagem, como [`dgw build`](Repositories.md#build); cada `BuiltFile(Path, Bytes, Written, Content)` |
| `StructureAsync(schema, source, stage)` | o que λORM lê dos bancos de dados de um source (null: todos os sources do stage) num stage (null: o primeiro): tabelas, colunas, tipos, chaves, relações |

`BuildRequest`: `Language` (`node`, `go`, `csharp`, `java`, `kotlin`, `python`, `rust`), `Model`, `Repositories`,
`View`, `Namespace`, `AllRoles`, `Write` (também no workspace) e `Content` (responder o texto de cada arquivo).

```csharp
var built = await admin.BuildAsync("lab", new BuildRequest { Language = "csharp", Content = true });
foreach (var f in built.Files)
    File.WriteAllText(Path.Combine("Domain", f.Path), f.Content);

var structure = await admin.StructureAsync("lab");
var tables = structure!["mappings"]![0]!["entities"]!.AsArray().Select(e => e!["name"]!.GetValue<string>());
```

`RequestAsync(method, path, body)` chama qualquer outra rota da porta de management com a sessão (só REST).

## Sobre o MCP de management {#mcp}

Com `new AdminOptions { Transport = AdminTransport.Mcp }` os métodos vão pelas ferramentas do MCP de management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6) e respondem os mesmos tipos que sobre REST. A sessão sempre é aberta
sobre REST.

```csharp
using var admin = new AdminClient("http://localhost:9292", new AdminOptions { Transport = AdminTransport.Mcp });
await admin.LoginAsync(AdminClient.Basic("admin", password));   // the session: always REST
var schema = await admin.ReadSchemaAsync("northwind");           // admin_schema_get
var tools = await admin.ToolsAsync();                            // the tools the session can call
var valid = await admin.CallToolAsync("admin_validate", new { text = schema.Text });
```

| Método | Sobre MCP |
| --- | --- |
| `MeAsync` | `admin_me` |
| `WorkspacesAsync`, `CreateWorkspaceAsync` | `admin_workspaces`, `admin_workspace_create` |
| `ReadSchemaAsync`, `WriteSchemaAsync` | `admin_schema_get`, `admin_schema_put` |
| `VariablesAsync` | `admin_variables` |
| `PreviewAsync`, `RunAsync` | `admin_command_preview`, `admin_command_run` |
| `JobsAsync`, `JobAsync` (e `WaitJobAsync`, `CommandAsync` sobre eles) | `admin_jobs`, `admin_job` |
| `BuildAsync` | `admin_build` (o texto dos arquivos só com `Content`, como no REST) |
| `StructureAsync` | `admin_structure` |
| `LoginAsync`, `LogoutAsync`, `CurrentAsync` | REST (`/sessions`): a sessão com que as ferramentas rodam |
| `RequestAsync` | `ErrorCode.Unsupported`: uma rota de REST; sobre MCP, `CallToolAsync` |
| `ToolsAsync()`, `CallToolAsync(name, args)` | `tools/list` e `tools/call` de qualquer ferramenta, nos dois transportes |

`ToolsAsync()` responde `List<AdminTool>` (`Name`, `Title`, `Description`, `InputSchema`, `Annotations`).
`CallToolAsync` alcança as ferramentas que não têm método: `admin_schema_patch` (uma mudança de um elemento do
`lambdaORM.yaml`), `admin_references`, `admin_variables_set`, `admin_files`, `admin_file_content`, `admin_commands`,
`admin_sources_check`, `admin_connection_test`, `admin_validate`, `admin_expressions`, `admin_expression_check`,
`admin_workspace_remove`.

### mcp.adminWrites {#admin-writes}

As ferramentas que escrevem (`admin_workspace_create`, `admin_workspace_remove`, `admin_schema_put`,
`admin_schema_patch`, `admin_variables_set`, `admin_command_run`, `admin_connection_test`, e `admin_build` com `Write`)
existem só quando o gateway tem `mcp.adminWrites: true` (false por padrão): um agente propõe uma mudança e uma pessoa a
aplica. Sem isso falham com `ErrorCode.Forbidden`, e a mensagem cita `mcp.adminWrites`. Sobre REST os mesmos métodos
só precisam das permissões da sessão.

```yaml
# data-gateway.config.yaml
mcp:
  adminWrites: true
```
