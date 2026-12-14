# Administración {#admin}

El paquete `admin` (`github.com/lambda-orm/data-gateway/packages/client-go/admin`) es el cliente del puerto
`management` del gateway: sus sesiones y su administración (`/admin`), la API que usan [`dgw`](../cli/index.md) y el
IDE ([Administración](../../data-gateway/Admin.md)). Con él un programa puede crear workspaces, leer y escribir el
`lambdaORM.yaml`, ejecutar los comandos de λORM (`push`, `pull`, `fetch`, `import`…) como jobs y generar el código de
un esquema.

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

## El cliente {#client}

`admin.New(baseURL, options...)`: la URL base del puerto de management, `http(s)://host:port[/basePath]`, sin
credencial.

| Opción | |
| --- | --- |
| `WithTransport(admin.REST \| admin.MCP)` | cómo va la administración: la API REST de `/admin` (predeterminado) o el [MCP de management](#mcp) |
| `WithSession(token)` | una sesión ya abierta, por su token |
| `WithTimeout(d)` | el tiempo de cada petición (predeterminado `gateway.DefaultTimeout`, 30 s) |
| `WithHeader(name, value)` | una cabecera en cada petición |
| `WithHTTPClient(client)` | un `*http.Client` propio: su transporte, su proxy, sus certificados |

## Sesiones {#sessions}

`Login` abre una sesión con una credencial y guarda su token, que cada petición siguiente envía en
`X-Data-Gateway-Session` (`admin.SessionHeader`).

| Credencial | |
| --- | --- |
| `admin.Basic(user, password)` | un usuario y su contraseña (`Authorization: Basic`) |
| `admin.APIKey(key, header)` | una API key, en `X-Api-Key` o la cabecera dada (`""`: `X-Api-Key`) |
| `admin.Bearer(token)` | un token (un JWT, o una clave que el gateway acepta como Bearer) |

| Método | |
| --- | --- |
| `Login(ctx, credential, ClientInfo{App, Version, Kind})` | `*Login{ID, Token, Credential, Permissions, CreatedAt, ExpiresAt, IdleTimeoutMs}`; `ClientInfo` es lo que el IDE lista de quién la abrió |
| `Logout(ctx)` | cierra la sesión |
| `Session()` | su token (`""` antes de `Login`) |
| `Current(ctx)` | la sesión tal como la lista el gateway (id, credencial, fechas, ip, cliente…) |
| `Sessions(ctx, all)` | las sesiones de la credencial; `all`, las de todas las credenciales (la acción `session.admin`) |
| `Revoke(ctx, id)` | termina una sesión: una de su propia credencial, o cualquiera con `session.admin` |
| `RevokeCredential(ctx, credential, exceptCurrent)` | termina todas las sesiones de una credencial (menos la propia con `exceptCurrent`): cuántas |
| `Me(ctx)` | quién es la sesión: su usuario, cómo entró, sus roles de la administración y, por esquema, su rol, stages y acciones |

El token es secreto: el gateway guarda solo su hash. Un programa que se ejecuta a menudo puede guardarlo y volver con
`WithSession(token)` hasta que expire.

## Workspaces {#workspaces}

| Método | |
| --- | --- |
| `Workspaces(ctx)` | los workspaces que lee la sesión: su ruta, estado y la versión de su archivo |
| `CreateWorkspace(ctx, NewWorkspace{Path, Template, CopyOf, Name, Description})` | crea un workspace bajo `orm.workspacePath` (vacío, o una copia de otro esquema) y sirve su esquema (la acción `schema.admin`): `*Created{Path, Version, Status}` |
| `RemoveWorkspace(ctx, schema, confirm)` | lo mueve a `.trash` y deja de servirlo; `confirm` repite su ruta. Responde a dónde fue |
| `Variables(ctx, schema)` | las variables del workspace: las que nombra su esquema y las que define su `.env`, nunca un valor |
| `SetVariables(ctx, schema, set, remove)` | asigna y quita variables de su `.env`; su esquema se recarga con ellas |

## El lambdaORM.yaml {#schema}

| Método | |
| --- | --- |
| `ReadSchema(ctx, schema)` | `*SchemaFile{Text, Version}`: entero con `config.read`, si no las secciones que lee la sesión |
| `WriteSchema(ctx, schema, text, ifVersion)` | lo escribe si sigue siendo la versión leída; responde la nueva versión. Si cambió, el código `conflict` (412), con la versión y el texto actuales en `Error.Details` |
| `PatchSchema(ctx, schema, Patch{Op, At, Value, To, Expected})` | un cambio de un elemento, conservando el resto del archivo (`Op`: `set`, `add`, `remove`, `rename`; `At`: sus nombres, `["domain","entities","Products"]`; `Expected`: el elemento tal como se leyó) |
| `References(ctx, schema, at)` | los elementos que usan uno: lo que un `remove` dejaría apuntando a nada |
| `Validate(ctx, text)` | los problemas de un `lambdaORM.yaml`, con su línea |

```go
file, err := c.ReadSchema(ctx, "lab")
text := strings.Replace(file.Text, "length: 3", "length: 4", 1)
version, err := c.WriteSchema(ctx, "lab", text, file.Version)
if gateway.IsCode(err, gateway.CodeConflict) {
	// otro lo escribió: volver a leerlo
}

_, err = c.PatchSchema(ctx, "lab", admin.Patch{Op: "rename", At: []string{"domain", "entities", "Countries"}, To: "Nations"})
```

## Comandos como jobs {#commands}

Los comandos de λORM sobre un stage se ejecutan en el gateway como jobs: `push`, `pull`, `fetch`, `drop`, `import`,
`export`, `introspect`, `incorporate`, `migrate`, `seed`, `test`, `version`…
([Sincronización del esquema](../../schema/SchemaSynchronization.md)). Los que cambian algo tienen primero una
**vista previa**: lo que harían (las sentencias por fuente, y las que pueden perder datos; las filas por entidad; el
diff del `lambdaORM.yaml`; los archivos de seed o las migraciones a deshacer) y el id para ejecutar exactamente eso.

| Método | |
| --- | --- |
| `Commands(ctx, schema)` | lo que la sesión puede ejecutar: sus stages, por comando si puede, y el job en curso |
| `Preview(ctx, schema, command, CommandRequest)` | `*Preview{PreviewID, Command, Stage, ExpiresAt, Raw}`; `Raw` es la respuesta entera |
| `Run(ctx, schema, command, RunRequest)` | lo inicia: el `*Job` iniciado (`version` responde en el acto, su `Result` es la respuesta) |
| `Jobs(ctx, schema)`, `Job(ctx, schema, id)` | los jobs que guarda el gateway, los más nuevos primero (sin su resultado); uno, con su resultado |
| `WaitJob(ctx, schema, id, interval)` | pregunta por el job hasta que termina, o termina `ctx` (cada `interval`; 500 ms si es 0) |
| `Command(ctx, schema, command, CommandRequest, RunRequest)` | todo: la vista previa (para los comandos que la tienen: `push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), la ejecución y la espera. Un job que falló es un `*gateway.Error` con su status y su mensaje |

`CommandRequest`: `Stage` (vacío: el predeterminado del rol), `Source` y `Entities` (de `fetch`, `push`, `drop`,
`pull`, `introspect`, `incorporate`), `Data` (el export a importar, o los datos que leen `introspect` e `incorporate`,
con `Name` su entidad raíz), `Version` (a la que vuelve `migrate`), `Columns`, `Names`, `TablePrefix` y `Keep` (de
`pull`). `RunRequest`: `PreviewID`, `AllowDestructive` (deja que `push` y `migrate` ejecuten lo que puede perder datos:
la acción `destructive`), `Save` (guarda un export en el workspace), `Functions` (de `test`), y `Stage`, `Source`,
`Entities` para los que no tienen vista previa.

`Job`: `ID`, `Schema`, `Command`, `Stage`, `Source`, `Entities`, `Status` (`running`, `done`, `failed`; `Running()`),
`Credential`, `StartedAt`, `FinishedAt`, `Result` (JSON), `Error` (`JobError{Name, Message, Status}`), `File`.

```go
preview, err := c.Preview(ctx, "lab", "pull", admin.CommandRequest{})
fmt.Println(string(preview.Raw))                      // el diff del lambdaORM.yaml
job, err := c.Command(ctx, "lab", "push", admin.CommandRequest{Stage: "default"}, admin.RunRequest{AllowDestructive: true})
fmt.Println(job.Status, string(job.Result))
```

## Código y estructura {#build}

`Build(ctx, schema, BuildRequest)` genera el código del dominio de un esquema (la acción `sourceCode.write`), como hace
`dgw build`: `*Built{Language, Base, Files}`, cada archivo `BuiltFile{Path, Bytes, Written, Content}`.

| `BuildRequest` | |
| --- | --- |
| `Language` | `node` (predeterminado), `go`, `csharp`, `java`, `kotlin`, `python`, `rust` |
| `Model`, `Repositories` | `*bool`: solo el modelo, solo los repositorios (ambos si no se da ninguno) |
| `View`, `AllRoles` | una `view.role` cuyo dominio tiene el código; cada rol de la vista en su carpeta |
| `Namespace` | el paquete (Go, Java, Kotlin) o el namespace (C#); por defecto, el de `paths.domain` |
| `Jpa` | las clases de Java y Kotlin con las anotaciones de JPA |
| `Write` | también lo escribe en el workspace (el modelo reescrito, un repositorio solo si no está) |
| `Content` | el texto de cada archivo en la respuesta |

`Structure(ctx, schema, source, stage)` es lo que λORM lee de las bases de datos de una fuente (vacío: todas las
fuentes del stage) en un stage (vacío: el primero): tablas, columnas con sus tipos, claves, relaciones (la acción
`infrastructure.read`).

```go
built, err := c.Build(ctx, "lab", admin.BuildRequest{Language: "go", Content: true})
for _, f := range built.Files {
	os.WriteFile(filepath.Join("domain", f.Path), []byte(f.Content), 0o644)
}
structure, err := c.Structure(ctx, "lab", "", "")
```

## Por el MCP de management {#mcp}

`admin.WithTransport(admin.MCP)` envía la administración por el MCP de management (`POST {basePath}/admin/mcp`,
gateway ≥ 9.6, sin estado: sin `initialize` previo) con la misma sesión. Cada método con una herramienta la llama y
responde el mismo tipo que por REST:

| Método | Herramienta |
| --- | --- |
| `Me` | `admin_me` |
| `Workspaces`, `CreateWorkspace`, `RemoveWorkspace` | `admin_workspaces`, `admin_workspace_create`¹, `admin_workspace_remove`¹ |
| `ReadSchema`, `WriteSchema`, `PatchSchema`, `References`, `Validate` | `admin_schema_get`, `admin_schema_put`¹, `admin_schema_patch`¹, `admin_references`, `admin_validate` |
| `Variables`, `SetVariables` | `admin_variables`, `admin_variables_set`¹ |
| `Commands`, `Preview`, `Run`, `Jobs`, `Job`, `WaitJob`, `Command` | `admin_commands`, `admin_command_preview`, `admin_command_run`¹, `admin_jobs`, `admin_job` |
| `Build` | `admin_build` (con `Write`¹); el texto de los archivos solo con `Content`, como por REST |
| `Structure` | `admin_structure` |
| `Login`, `Logout`, `Current`, `Sessions`, `Revoke`, `RevokeCredential`, `Do` | siempre REST (`POST /sessions` abre la sesión) |

¹ Una herramienta que escribe: el gateway la tiene solo con `mcp.adminWrites: true` (desactivado por defecto). Sin
eso el método responde el código `forbidden`, con un mensaje que nombra `mcp.adminWrites`. Un método sin herramienta
responde `unsupported`.

`Tools(ctx)` lista las herramientas de ese MCP (`[]Tool{Name, Title, Description, InputSchema, Annotations}`) y
`CallTool(ctx, name, args)` llama a cualquiera, en ambos transportes: el JSON de su resultado, o un `*gateway.Error`.

```go
c, err := admin.New("http://localhost:9292", admin.WithTransport(admin.MCP))
_, err = c.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "my-tool"}) // REST
file, err := c.ReadSchema(ctx, "lab")                                                              // admin_schema_get
tools, err := c.Tools(ctx)
raw, err := c.CallTool(ctx, "admin_jobs", map[string]any{"schema": "lab"})
```

## Otras rutas {#do}

`Do(ctx, method, path, body, out)` envía cualquier petición de management con la sesión (una ruta bajo la base,
`/admin/…`) y decodifica su JSON en `out` (`nil`: se ignora): para las rutas que el paquete todavía no tiene como
método. Siempre REST. Una ruta que el gateway todavía no tiene responde 501: el código `unsupported`.

## Errores {#errors}

Un fallo es un `*gateway.Error`, igual que en las operaciones de los datos ([Errores](Errors.md)): una sesión que
expiró es `unauthorized`; una acción que falta, `forbidden`; un archivo que cambió desde que se leyó, `conflict` (412)
con `Details`; un esquema que no es válido, `invalid` con sus problemas en `Details`.
