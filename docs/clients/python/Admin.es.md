# Administración {#admin}

`lambdaorm_gateway.admin.AdminClient` es el cliente del puerto `management` de un gateway
(`http(s)://host:port[/basePath]`): la API que usan `dgw` y el IDE ([Administración](../../data-gateway/Admin.md)).
Con él un programa abre una sesión y luego lee y escribe los workspaces y su `lambdaORM.yaml`, ejecuta los comandos de
λORM sobre un stage como jobs (`push`, `pull`, `fetch`, `import`, `introspect`…), genera el código de un schema y lee
la estructura de sus bases de datos. Sus respuestas son el JSON del gateway (`dict`, `list`).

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

## Crearlo {#create}

```python
AdminClient(base_url: str, *, session="", timeout=30.0, headers=None, transport="rest")
```

| Argumento | |
| --- | --- |
| `base_url` | `http(s)://host:port[/basePath]`, sin credencial (un usuario en ella, o una query, es el código `INVALID`) |
| `session` | el token de una sesión ya abierta (en vez de `login`) |
| `timeout` | los segundos de cada petición |
| `headers` | headers enviados en cada petición |
| `transport` | `"rest"` (`REST`, el por defecto) o `"mcp"` (`MCP`): el [MCP de management](#mcp) |

## La sesión {#session}

| Método | |
| --- | --- |
| `login(credential, client)` | abre una sesión; el cliente guarda su token (`admin.session`) para las peticiones que siguen; responde `{ id, token, credential, permissions, createdAt, expiresAt, idleTimeoutMs }` |
| `logout()` | cierra la sesión |
| `current()` | la sesión del cliente como la lista el gateway (id, credencial, fechas, ip, cliente…) |
| `sessions(all=False)` | las sesiones de la credencial del cliente; `all=True`, las de todas las credenciales (la acción `session.admin`) |
| `revoke(id)` | termina una sesión por su id: una de su propia credencial, o cualquiera con `session.admin` |
| `revoke_credential(credential, except_current=False)` | termina todas las sesiones de una credencial (salvo la del cliente con `except_current`): cuántas |
| `me()` | quién es la sesión: su usuario, cómo entró, sus roles de la administración y, por schema, su rol, sus stages y sus acciones |

La credencial de `login` es una de:

| | Se envía como |
| --- | --- |
| `Credential.basic(user, password)` | `Authorization: Basic` |
| `Credential.api_key(key, header="")` | `X-Api-Key`, o el header dado |
| `Credential.bearer(token)` | `Authorization: Bearer` (un JWT de un proveedor de identidad) |

`ClientInfo(app=, version=, kind=)` dice quién la abre (`kind`: `cli`, `ide`, `app`); el IDE lo lista. El token de la
sesión va en el header `X-Data-Gateway-Session` (`SESSION_HEADER`); el gateway guarda solo su hash, así que mantenlo en
secreto. Un programa que corre varias veces puede guardar `login["token"]` y pasarlo como `session=`.

## Workspaces y el lambdaORM.yaml {#workspaces}

| Método | Responde |
| --- | --- |
| `workspaces()` | los workspaces de los schemas que la sesión lee: su ruta, estado y la versión de su archivo |
| `create_workspace(path, *, template="", copy_of="", name="", description="")` | `{ path, version, status }`: un workspace nuevo bajo `orm.workspacePath`, vacío, de una plantilla o copia de otro schema, servido enseguida (`schema.admin`) |
| `remove_workspace(schema, confirm)` | mueve un workspace a `.trash` y deja de servir su schema; `confirm` repite su ruta; adónde fue |
| `read_schema(schema)` | `{ text, version }`: el `lambdaORM.yaml` (entero con `config.read`, si no las secciones que la sesión lee) |
| `write_schema(schema, text, if_version)` | la nueva versión: escribe el `lambdaORM.yaml` si sigue siendo `if_version`; un 412 es el código `CONFLICT`, con la versión y el texto que hay ahora en `details` |
| `patch_schema(schema, op, at, *, value=, to=, expected=)` | un cambio de un elemento, conservando el resto del archivo: `op` `set`, `add`, `remove` o `rename`; `at` lo nombra (`["domain", "entities", "Products"]`); `expected` el elemento como se leyó (otro valor ahora y nada cambia: 412) |
| `validate(text)` | los problemas de un `lambdaORM.yaml`, con su línea, sin escribirlo |
| `references(schema, at)` | los elementos que usan uno: lo que un remove dejaría apuntando a nada |
| `variables(schema)` | las variables que nombra el schema y define su `.env`, nunca un valor |
| `set_variables(schema, set=, remove=)` | pone y quita variables del `.env`; el schema se recarga con ellas (`infrastructure.write`) |

```python
file = admin.read_schema("lab")
version = admin.write_schema("lab", file["text"].replace("length: 3", "length: 4"), file["version"])

admin.patch_schema("lab", "set", ["domain", "entities", "Countries", "properties", "name"],
                   value={"name": "name", "required": True, "length": 80})
print(admin.references("lab", ["domain", "entities", "States"]))
```

`schema` es la ruta del schema (`"lab"`, `"iot/v1"`).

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
| `commands(schema)` | lo que la sesión puede ejecutar en el schema: sus stages, por comando si puede, y el job en curso |
| `preview(schema, command, request)` | `{ previewId, command, stage, expiresAt, … }`: lo que haría el comando |
| `run(schema, command, request)` | el job iniciado (`version` responde enseguida: su `result` es la respuesta) |
| `jobs(schema)` | los jobs del schema, el más nuevo primero, sin su resultado |
| `job(schema, id)` | un job, con su resultado: `{ id, schema, command, status, result, error, … }` |
| `wait_job(schema, id, interval=0.5, timeout=None)` | pregunta por un job cada `interval` segundos hasta que termina; pasado `timeout`, el código `TIMEOUT` |
| `command(schema, command, request, run)` | de la vista previa al resultado: la vista previa cuando el comando la tiene, la ejecución y la espera; un job que falló lanza `GatewayError` con su status y su mensaje (y el job en `details`) |

`request` es un `dict` con los nombres del gateway: `stage` (vacío: el por defecto del rol de la sesión), `source`,
`entities`, `data` y `name` (el export a `import`; los datos que leen `introspect` e `incorporate`, y su entidad raíz),
`version` (a la que vuelve `migrate`), y para `pull` `columns`, `names`, `tablePrefix`, `keep`. `run` da `previewId`,
`allowDestructive` (deja a `push` y `migrate` ejecutar lo que puede perder datos), `save` (guarda un `export` en el
workspace) y `functions` (las que ejecuta `test`).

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

Una vista previa vale 10 minutos y solo mientras el `lambdaORM.yaml` sea aquel con el que se hizo; otro comando del
mismo schema mientras uno corre responde `409`. Los jobs se guardan en memoria: un reinicio del gateway los olvida
(sus registros quedan en `orm_state/jobs/`).

## El código y la estructura {#build}

| Método | Responde |
| --- | --- |
| `build(schema, *, language=, model=, repositories=, view=, namespace=, jpa=, all_roles=, write=, content=)` | `{ language, base, files: [{ path, bytes, written, content }] }`: el código del dominio para un lenguaje, como [`dgw build`](Repositories.md#build) (`sourceCode.write`) |
| `structure(schema, source="", stage="")` | lo que λORM lee de las bases de datos de un source (vacío: todos los sources del stage) en un stage (vacío: el primero): tablas, columnas, claves, relaciones (`infrastructure.read`) |

`language` es `node`, `go`, `csharp`, `java`, `kotlin`, `python` o `rust`; `jpa` las anotaciones de JPA para `java` y
`kotlin`; `write` también lo escribe en el workspace; `content` responde el texto de cada archivo.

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

`do(method, path, body)` envía cualquier otra petición del puerto de management con la sesión (solo REST): para las
rutas que este cliente no tiene como método. Una ruta que el gateway todavía no tiene (501) es el código
`UNSUPPORTED`.

## Sobre el MCP de management {#mcp}

`AdminClient(url, transport="mcp")` envía los métodos que tienen una herramienta por `tools/call` del MCP de
management (`POST {basePath}/admin/mcp`, gateway ≥ 9.6; sin estado: sin `initialize`), con la misma sesión o headers,
y responde lo que responden sobre REST. Las sesiones quedan en REST.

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
| `build`, `structure` | `admin_build` (sin `content`, los archivos sin su texto, como en REST), `admin_structure` |
| `commands`, `preview`, `run`, `jobs`, `job` (y `wait_job`, `command` sobre ellos) | `admin_commands`, `admin_command_preview`, `admin_command_run`, `admin_jobs`, `admin_job` |
| `do` | ninguno: el código `UNSUPPORTED` (`call_tool` es el camino a las otras herramientas) |

En ambos transportes, `tools()` lista las herramientas de ese servidor (`name`, `title`, `description`, `inputSchema`,
`annotations`) y `call_tool(name, arguments)` llama a una por su nombre y responde el JSON de su resultado. Las
herramientas sin método propio: `admin_files`, `admin_file_content`, `admin_sources_check`, `admin_connection_test`,
`admin_expressions`, `admin_expression_check`.

### mcp.adminWrites {#admin-writes}

Las herramientas que escriben (`admin_workspace_create`, `admin_workspace_remove`, `admin_schema_put`,
`admin_schema_patch`, `admin_variables_set`, `admin_command_run`, `admin_connection_test`, y `admin_build` con `write`)
existen solo cuando el gateway tiene `mcp.adminWrites: true` (false por defecto): un agente propone un cambio y una
persona lo aplica. Sin él lanzan el código `FORBIDDEN`, y el mensaje nombra `mcp.adminWrites`. Sobre REST los mismos
métodos solo necesitan los permisos de la sesión.

```yaml
# data-gateway.config.yaml
mcp:
  adminWrites: true
```
