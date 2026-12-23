# Administración {#admin}

El módulo `admin` (`lambdaorm_gateway::admin`) es el cliente del puerto `management` del gateway: sus sesiones y su
administración (`/admin`), la API que usan [`dgw`](../cli/index.md) y el IDE
([Administración](../../data-gateway/Admin.md)). Con él un programa puede crear workspaces, leer y escribir el
`lambdaORM.yaml`, ejecutar los comandos de λORM (`push`, `pull`, `fetch`, `import`…) como jobs y generar el código de
un esquema.

```rust
use lambdaorm_gateway::admin::{AdminClient, ClientInfo, Credential};

let mut admin = AdminClient::new("http://localhost:9292")?;
admin.login(Credential::api_key(&std::env::var("LAB_API_KEY")?, None), ClientInfo { app: Some("my-tool".into()), ..Default::default() }).await?;
let file = admin.read_schema("lab").await?;
admin.logout().await?;
```

## El cliente {#client}

`AdminClient::new(base_url)`: la URL base del puerto de management, `http(s)://host:port[/basePath]`, sin credencial
(una credencial o una query en la URL es `ErrorCode::Invalid`). El resto es un builder:

| | |
| --- | --- |
| `.with_transport(AdminTransport::Rest \| AdminTransport::Mcp)` | cómo va la administración: la API REST de `/admin` (predeterminado) o el [MCP de management](#mcp); `.transport()` dice cuál |
| `.with_session(token)` | una sesión ya abierta, por su token |
| `.with_timeout(Duration)` | el tiempo de cada petición (predeterminado `DEFAULT_TIMEOUT`, 30 s) |
| `.with_header(name, value)` | una cabecera en cada petición |

## Sesiones {#sessions}

`login` abre una sesión con una credencial y guarda su token, que cada petición siguiente envía en
`X-Data-Gateway-Session`. `login` y `logout` reciben `&mut self`.

| Credencial | |
| --- | --- |
| `Credential::basic(user, password)` | un usuario y su contraseña (`Authorization: Basic`) |
| `Credential::api_key(key, header)` | una API key, en `X-Api-Key` o la cabecera dada (`None`: `X-Api-Key`) |
| `Credential::bearer(token)` | un token (un JWT, o una clave que el gateway acepta como Bearer) |

| Método | |
| --- | --- |
| `login(credential, ClientInfo { app, version, kind })` | `Login { id, token, credential, permissions, created_at, expires_at, idle_timeout_ms }`; `ClientInfo` es lo que el IDE lista de quién la abrió |
| `logout()` | cierra la sesión |
| `session()` | su token (`None` antes de `login`) |
| `current()` | la sesión tal como la lista el gateway (id, credencial, fechas, ip, cliente…) |
| `sessions(all)` | las sesiones de la credencial; `all`, las de todas las credenciales (la acción `session.admin`) |
| `revoke(id)` | termina una sesión: una de su propia credencial, o cualquiera con `session.admin` |
| `revoke_credential(credential, except_current)` | termina todas las sesiones de una credencial (menos la propia con `except_current`): cuántas |
| `me()` | quién es la sesión: su usuario, cómo entró, sus roles de la administración y, por esquema, su rol, stages y acciones |

El token es secreto: el gateway guarda solo su hash. Un programa que se ejecuta a menudo puede guardarlo y volver con
`.with_session(token)` hasta que expire. Las respuestas sin un tipo propio son `serde_json::Value`.

## Workspaces {#workspaces}

| Método | |
| --- | --- |
| `workspaces()` | los workspaces que lee la sesión: su ruta, estado y la versión de su archivo |
| `create_workspace(&NewWorkspace { path, template, copy_of, name, description })` | crea un workspace bajo `orm.workspacePath` (vacío, o una copia de otro esquema) y sirve su esquema (la acción `schema.admin`): `Created { path, version, status }` |
| `remove_workspace(schema, confirm)` | lo mueve a `.trash` y deja de servirlo; `confirm` repite su ruta. Responde a dónde fue |
| `variables(schema)` | las variables del workspace: las que nombra su esquema y las que define su `.env`, nunca un valor |
| `set_variables(schema, &[(name, value)], &[remove])` | asigna y quita variables de su `.env`; su esquema se recarga con ellas |

## The lambdaORM.yaml {#schema}

| Método | |
| --- | --- |
| `read_schema(schema)` | `SchemaFile { text, version }`: entero con `config.read`, si no las secciones que lee la sesión |
| `write_schema(schema, text, if_version)` | lo escribe si sigue siendo la versión leída; responde la nueva versión. Si cambió, su código es `Conflict` (412), con la versión y el texto que hay ahora en `details` |
| `patch_schema(schema, &Patch { op, at, value, to, expected })` | un cambio de un elemento, conservando el resto del archivo (`op`: `set`, `add`, `remove`, `rename`; `at`: sus nombres, `["domain","entities","Products"]`; `expected`: el elemento tal como se leyó) |
| `references(schema, &[…])` | los elementos que usan uno: lo que un `remove` dejaría apuntando a nada |
| `validate(text)` | los problemas de un `lambdaORM.yaml`, con su línea |

```rust
use lambdaorm_gateway::admin::Patch;

let file = admin.read_schema("lab").await?;
let text = file.text.replacen("length: 3", "length: 4", 1);
match admin.write_schema("lab", &text, &file.version).await {
    Err(e) if e.status == 412 => { /* otro lo escribió: volver a leerlo */ }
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

Los comandos de λORM sobre un stage se ejecutan en el gateway como jobs: `push`, `pull`, `fetch`, `drop`, `import`, `export`,
`introspect`, `incorporate`, `migrate`, `seed`, `test`, `version`… ([Sincronización del esquema](../../schema/SchemaSynchronization.md)).
Los que cambian algo tienen primero una **vista previa**: lo que harían (las sentencias por fuente, y las que pueden
perder datos; las filas por entidad; el diff del `lambdaORM.yaml`; los archivos de seed o las migraciones a deshacer) y
el id para ejecutar exactamente eso.

| Método | |
| --- | --- |
| `commands(schema)` | lo que la sesión puede ejecutar: sus stages, por comando si puede, y el job en curso |
| `preview(schema, command, &CommandRequest)` | `Preview { preview_id, command, stage, expires_at, raw }`; `raw` es la respuesta entera |
| `run(schema, command, &RunRequest)` | lo inicia: el `Job` iniciado (`version` responde en el acto, su `result` es la respuesta) |
| `jobs(schema)`, `job(schema, id)` | los jobs que guarda el gateway, los más nuevos primero (sin su resultado); uno, con su resultado |
| `wait_job(schema, id, interval)` | pregunta por el job hasta que termina (cada `interval`: `Option<Duration>`) |
| `command(schema, command, &CommandRequest, RunRequest)` | todo: la vista previa (para los comandos que la tienen: `push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), la ejecución y la espera. Un job que falló es un `Error` con su status y su mensaje |

`CommandRequest`: `stage` (`None`: el predeterminado del rol), `source` y `entities` (de `fetch`, `push`, `drop`,
`pull`, `introspect`, `incorporate`), `data` (el export a importar, o los datos que leen `introspect` e `incorporate`,
con `name` su entidad raíz), `version` (a la que vuelve `migrate`), `columns`, `names`, `table_prefix` y `keep` (de
`pull`). `RunRequest`: `preview_id`, `allow_destructive` (deja que `push` y `migrate` ejecuten lo que puede perder
datos: la acción `destructive`), `save` (guarda un export en el workspace), `functions` (de `test`), y `stage`,
`source`, `entities` para los que no tienen vista previa. Ambos son `Default`.

`Job`: `id`, `schema`, `command`, `stage`, `source`, `entities`, `status` (`running`, `done`, `failed`; `running()`),
`credential`, `started_at`, `finished_at`, `result` (`Option<Value>`), `error` (`JobError { name, message, status }`),
`file`.

```rust
use lambdaorm_gateway::admin::{CommandRequest, RunRequest};

let preview = admin.preview("lab", "pull", &CommandRequest::default()).await?;
println!("{}", preview.raw["diff"]);                  // el diff del lambdaORM.yaml
let job = admin
    .command("lab", "push", &CommandRequest { stage: Some("default".into()), ..Default::default() },
        RunRequest { allow_destructive: true, ..Default::default() })
    .await?;
println!("{} {:?}", job.status, job.result);
```

## Código y estructura {#build}

`build(schema, &BuildRequest)` genera el código del dominio de un esquema (la acción `sourceCode.write`), como
hace `dgw build`: `Built { language, base, files }`, each file `BuiltFile { path, bytes, written, content }`.

| `BuildRequest` | |
| --- | --- |
| `language` | `node` (predeterminado), `go`, `csharp`, `java`, `kotlin`, `python`, `rust` |
| `model`, `repositories` | `Option<bool>`: solo el modelo, solo los repositorios (ambos si no se da ninguno) |
| `view`, `all_roles` | una `view.role` cuyo dominio tiene el código; cada rol de la vista en su carpeta |
| `namespace` | el paquete (Go, Java, Kotlin) o el namespace (C#); por defecto, el de `paths.domain` |
| `jpa` | las clases de Java y Kotlin con las anotaciones de JPA |
| `write` | también lo escribe en el workspace (el modelo reescrito, un repositorio solo si no está) |
| `content` | el texto de cada archivo en la respuesta |

`structure(schema, source, stage)` (`Option<&str>` ambos) es lo que λORM lee de las bases de datos de una fuente (`None`:
todas las fuentes del stage) en un stage (`None`: el primero): tablas, columnas con sus tipos, claves, relaciones (la
acción `infrastructure.read`).

```rust
use lambdaorm_gateway::admin::BuildRequest;

let built = admin.build("lab", &BuildRequest { language: Some("rust".into()), content: true, ..Default::default() }).await?;
for f in &built.files {
    std::fs::write(format!("src/domain/{}", f.path), f.content.as_deref().unwrap_or_default())?;
}
let structure = admin.structure("lab", None, None).await?;
```

## Por el MCP de management {#mcp}

`.with_transport(AdminTransport::Mcp)` envía los métodos que tienen una herramienta al MCP de management
(`POST {basePath}/admin/mcp`, gateway ≥ 9.6, con la sesión) y responde lo que responden por REST:

| Método | Herramienta |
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
| `login`, `logout`, `current`, `sessions`, `revoke`, `revoke_credential` | se quedan en REST: la sesión es `POST /sessions` |
| `send` | `ErrorCode::Unsupported`: use `call_tool` |

¹ Una herramienta que escribe: el gateway la tiene solo con `mcp.adminWrites: true` (desactivado por defecto). Sin eso
el método falla con `ErrorCode::Forbidden` y un mensaje que nombra `mcp.adminWrites`.

`tools()` lista las herramientas de ese MCP (`Vec<AdminTool { name, title, description, input_schema, annotations }>`) y
`call_tool(name, args)` llama a cualquiera, con ambos transportes. Las herramientas sin método propio (`admin_files`,
`admin_file_content`, `admin_sources_check`, `admin_connection_test`, `admin_expressions`, `admin_expression_check`) se
alcanzan con `call_tool`. `initialize()` responde qué es el servidor (no hace falta antes de las otras llamadas: no
tiene estado).

```rust
use lambdaorm_gateway::admin::AdminTransport;

let mut admin = AdminClient::new("http://localhost:9292")?.with_transport(AdminTransport::Mcp);
admin.login(Credential::basic("modeler", &password), ClientInfo::default()).await?; // REST
let file = admin.read_schema("lab").await?; // admin_schema_get
let check = admin.call_tool("admin_sources_check", json!({ "schema": "lab" })).await?;
```

## Otras rutas {#send}

`send::<T>(method, path, body)` envía cualquier petición de management con la sesión (una ruta bajo la base, `/admin/…`)
y lee su JSON en `T`: para las rutas que el cliente todavía no tiene como método. Solo REST. `method` es un
`reqwest::Method`, así que el crate necesita `reqwest` como dependencia para usarlo. Una ruta que el gateway todavía no
tiene responde 501: `ErrorCode::Unsupported`.

## Errores {#errors}

Un fallo es un `lambdaorm_gateway::Error`, igual que en las operaciones de los datos ([Errores](Errors.md)), con el
`status` de la respuesta y el `name` del error de su cuerpo: una sesión que expiró es `Unauthorized`; una acción que
falta, `Forbidden`; un esquema que no es válido, `Invalid`. Un archivo que cambió desde que se leyó responde 412: su
código es `Conflict`, con la versión y el texto que hay ahora en sus `details`.
