# Administración {#admin}

`AdminClient` es el cliente del puerto `management` de un gateway (`http(s)://host:port[/basePath]`): la API que usan
`dgw` y el IDE ([Administración](../../data-gateway/Admin.md)). Con él un programa abre una sesión y luego lee y
escribe los workspaces y su `lambdaORM.yaml`, ejecuta los comandos de λORM sobre un stage como jobs (`push`, `pull`,
`fetch`, `import`, `introspect`…), genera el código de un schema y lee la estructura de sus bases de datos.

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

## Crearlo {#create}

```csharp
public AdminClient(string url, AdminOptions? options = null)
```

| `AdminOptions` | Por defecto | |
| --- | --- | --- |
| `Session` | | el token de una sesión ya abierta (en vez de `LoginAsync`) |
| `Timeout` | 30 s | cuánto espera una petición |
| `Headers` | | headers enviados en cada petición |
| `Handler` | | el `HttpMessageHandler` de su `HttpClient` (un proxy, un certificado, las pruebas) |
| `Transport` | `AdminTransport.Rest` | REST (`/admin`) o `AdminTransport.Mcp`, el [MCP de management](#mcp) |

`AdminClient` es `IDisposable`: `using` libera su `HttpClient`.

## La sesión {#session}

| Método | |
| --- | --- |
| `LoginAsync(credential, client)` | abre una sesión; el cliente guarda su token (`Session`) para las peticiones que siguen; responde `Login` (`Id`, `Token`, `Credential`, `Permissions`, `CreatedAt`, `ExpiresAt`, `IdleTimeoutMs`) |
| `LogoutAsync()` | cierra la sesión |
| `CurrentAsync()` | la sesión del cliente |
| `MeAsync()` | quién es la sesión: su credencial, sus roles y lo que le permiten, por schema |

La credencial de `LoginAsync` es una de:

| | Se envía como |
| --- | --- |
| `AdminClient.Basic(user, password)` | `Authorization: Basic` |
| `AdminClient.ApiKey(key, header)` | `X-Api-Key`, o el header dado |
| `AdminClient.Bearer(token)` | `Authorization: Bearer` (un token de un proveedor de identidad) |

`ClientInfo(App, Version, Kind)` dice quién la abre (`kind`: `cli`, `ide`, `app`), para el log del gateway. El token de
la sesión va en el header `X-Data-Gateway-Session` (`AdminClient.SessionHeader`); el gateway guarda solo su hash, así
que mantenlo en secreto. Un programa que corre varias veces puede guardar `Login.Token` y pasarlo como
`AdminOptions.Session`.

## Workspaces y el lambdaORM.yaml {#workspaces}

| Método | Responde |
| --- | --- |
| `WorkspacesAsync()` | los schemas (sus workspaces) que ve la sesión, con su estado |
| `CreateWorkspaceAsync(new NewWorkspace(path, template, copyOf, name, description))` | `Created(Path, Version, Status)`: un workspace nuevo, vacío, de una plantilla o copia de otro schema, servido enseguida |
| `ReadSchemaAsync(schema)` | `SchemaFile(Text, Version)`: el `lambdaORM.yaml` y su versión |
| `WriteSchemaAsync(schema, text, ifVersion)` | la nueva versión: escribe el `lambdaORM.yaml` si sigue siendo `ifVersion` y queda válido; el schema se recarga |
| `VariablesAsync(schema)` | las variables del schema: sus nombres, si tienen valor, de dónde viene (nunca sus valores) |

```csharp
var file = await admin.ReadSchemaAsync("lab");
var text = file.Text.Replace("length: 3", "length: 4");
var version = await admin.WriteSchemaAsync("lab", text, file.Version);   // a conflict if someone wrote it meanwhile
```

`schema` es la ruta del schema (`"lab"`, `"iot/v1"`; `""` para el de la raíz).

## Comandos y jobs {#commands}

Un comando de λORM corre en el gateway como un **job**, uno a la vez por schema. Los que cambian las bases de datos o
el schema tienen una **vista previa**: lo que ejecutarían (las sentencias, las filas, el diff del `lambdaORM.yaml`) y
un `previewId`; la ejecución hace exactamente esa vista previa.

| Comando | Vista previa | Qué hace |
| --- | --- | --- |
| `version`, `fetch`, `export`, `migrations`, `test` | no | las versiones; las diferencias entre las bases de datos y el schema; los datos del stage; la historia de las migraciones; las pruebas de los proyectos |
| `push`, `drop`, `migrate` | sí | la estructura de las bases de datos del stage |
| `import`, `seed` | sí | datos en el stage |
| `pull`, `introspect`, `incorporate` | sí | el schema desde las bases de datos, o desde unos datos |

Los comandos y sus permisos: [Administración](../../data-gateway/Admin.md#administration) y
[Sincronización del schema](../../schema/SchemaSynchronization.md).

| Método | Responde |
| --- | --- |
| `PreviewAsync(schema, command, request)` | `JsonObject`: lo que haría el comando, y su `previewId` |
| `RunAsync(schema, command, run)` | `Job`: el job iniciado (`version` responde enseguida: su `Result` es la respuesta) |
| `JobsAsync(schema)` | `List<Job>`: los jobs del schema, el más nuevo primero, sin su resultado |
| `JobAsync(schema, id)` | `Job`: un job, con su resultado |
| `WaitJobAsync(schema, id, interval)` | pregunta por un job cada `interval` (500 ms por defecto) hasta que termina |
| `CommandAsync(schema, command, request, run)` | de la vista previa al resultado: la vista previa cuando el comando la tiene, la ejecución y la espera; un job que falló es una `GatewayException` con su status y su mensaje |

`CommandRequest` es sobre qué corre un comando:

| `CommandRequest` | |
| --- | --- |
| `Stage` | el stage (null: el por defecto del rol de la sesión) |
| `Source`, `Entities` | solo este source, solo estas entidades (`fetch`, `push`, `drop`, `pull`, `introspect`, `incorporate`) |
| `Data`, `Name` | el export a `import`; los datos que leen `introspect` e `incorporate`, y `Name`, su entidad raíz |
| `Version` | la versión a la que vuelve `migrate` |
| `Columns`, `Names`, `TablePrefix`, `Keep` | `pull`: las columnas de cada tabla, los nombres de las entidades, el prefijo de las tablas, conservar lo que las bases de datos no tienen |

`RunRequest` es cómo corre: `PreviewId` (la vista previa que hace), `AllowDestructive` (deja a `push` y `migrate`
ejecutar lo que puede perder datos), `Save` (guarda un `export` en el workspace), `Functions` (las que ejecuta `test`),
y `Stage`, `Source`, `Entities` para los comandos sin vista previa.

`Job` tiene `Id`, `Schema`, `Command`, `Stage`, `Status` (`running`, `done`, `failed`; `Running`), `Credential`,
`StartedAt`, `FinishedAt`, `Result`, `Error` (`JobError(Name, Message, Status)`) y `File` (el archivo que escribió).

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

Una vista previa vale 10 minutos y solo mientras el `lambdaORM.yaml` sea aquel con el que se hizo; otro comando del
mismo schema mientras uno corre responde `409`. Los jobs se guardan en memoria: un reinicio del gateway los olvida
(sus registros quedan en `orm_state/jobs/`).

## El código y la estructura {#build}

| Método | Responde |
| --- | --- |
| `BuildAsync(schema, request)` | `Built(Language, Base, Files)`: el código del dominio para un lenguaje, como [`dgw build`](Repositories.md#build); cada `BuiltFile(Path, Bytes, Written, Content)` |
| `StructureAsync(schema, source, stage)` | lo que λORM lee de las bases de datos de un source (null: todos los sources del stage) en un stage (null: el primero): tablas, columnas, tipos, claves, relaciones |

`BuildRequest`: `Language` (`node`, `go`, `csharp`, `java`, `kotlin`, `python`, `rust`), `Model`, `Repositories`,
`View`, `Namespace`, `AllRoles`, `Write` (también en el workspace) y `Content` (responder el texto de cada archivo).

```csharp
var built = await admin.BuildAsync("lab", new BuildRequest { Language = "csharp", Content = true });
foreach (var f in built.Files)
    File.WriteAllText(Path.Combine("Domain", f.Path), f.Content);

var structure = await admin.StructureAsync("lab");
var tables = structure!["mappings"]![0]!["entities"]!.AsArray().Select(e => e!["name"]!.GetValue<string>());
```

`RequestAsync(method, path, body)` llama a cualquier otra ruta del puerto de management con la sesión (solo REST).

## Sobre el MCP de management {#mcp}

Con `new AdminOptions { Transport = AdminTransport.Mcp }` los métodos van por las herramientas del MCP de management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6) y responden los mismos tipos que sobre REST. La sesión siempre se abre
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
| `JobsAsync`, `JobAsync` (y `WaitJobAsync`, `CommandAsync` sobre ellos) | `admin_jobs`, `admin_job` |
| `BuildAsync` | `admin_build` (el texto de los archivos solo con `Content`, como en REST) |
| `StructureAsync` | `admin_structure` |
| `LoginAsync`, `LogoutAsync`, `CurrentAsync` | REST (`/sessions`): la sesión con la que corren las herramientas |
| `RequestAsync` | `ErrorCode.Unsupported`: una ruta de REST; sobre MCP, `CallToolAsync` |
| `ToolsAsync()`, `CallToolAsync(name, args)` | `tools/list` y `tools/call` de cualquier herramienta, en ambos transportes |

`ToolsAsync()` responde `List<AdminTool>` (`Name`, `Title`, `Description`, `InputSchema`, `Annotations`).
`CallToolAsync` llega a las herramientas que no tienen método: `admin_schema_patch` (un cambio de un elemento del
`lambdaORM.yaml`), `admin_references`, `admin_variables_set`, `admin_files`, `admin_file_content`, `admin_commands`,
`admin_sources_check`, `admin_connection_test`, `admin_validate`, `admin_expressions`, `admin_expression_check`,
`admin_workspace_remove`.

### mcp.adminWrites {#admin-writes}

Las herramientas que escriben (`admin_workspace_create`, `admin_workspace_remove`, `admin_schema_put`,
`admin_schema_patch`, `admin_variables_set`, `admin_command_run`, `admin_connection_test`, y `admin_build` con `Write`)
existen solo cuando el gateway tiene `mcp.adminWrites: true` (false por defecto): un agente propone un cambio y una
persona lo aplica. Sin él fallan con `ErrorCode.Forbidden`, y el mensaje nombra `mcp.adminWrites`. Sobre REST los
mismos métodos solo necesitan los permisos de la sesión.

```yaml
# data-gateway.config.yaml
mcp:
  adminWrites: true
```
