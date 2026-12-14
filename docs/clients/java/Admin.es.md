# Administración {#admin}

`AdminClient` es el cliente del puerto `management` de un gateway (`http(s)://host:port[/basePath]`): la API que usan
`dgw` y el IDE ([Administración](../../data-gateway/Admin.md)). Una sesión abierta con una credencial, y luego los
workspaces y su `lambdaORM.yaml`, los comandos de λORM sobre un stage como jobs (de la vista previa al resultado), el
código de un esquema (`build`) y lo que tienen sus bases de datos (`structure`). Un fallo es una `GatewayException`,
como en el cliente de datos ([Errores](Errors.md)).

```java
AdminClient admin = new AdminClient("http://localhost:9292");
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));
try {
	JsonNode workspaces = admin.workspaces();
	AdminClient.Job push = admin.command("lab", "push", Map.of("stage", "default"));
	System.out.println(push.status() + " " + push.result());
} finally {
	admin.logout();
}
```

## Crearlo {#create}

| Constructor | |
| --- | --- |
| `new AdminClient(url)` | por REST, sin sesión |
| `new AdminClient(url, AdminTransport.MCP)` | por el MCP de management (`AdminTransport.REST` o null: REST) |
| `new AdminClient(url, session, timeout, http)` | con el token de una sesión ya abierta (o null), cuánto espera una petición, un `HttpClient` (o null) |
| `new AdminClient(url, session, timeout, http, transport)` | todos ellos |

`admin.transport()` dice cuál; `admin.session()` da el token de la sesión (secreto), para guardarlo y crear otro
cliente con él.

## La sesión {#session}

| | |
| --- | --- |
| `AdminClient.basic(user, password)` | una credencial: un usuario y su contraseña (`Authorization: Basic`) |
| `AdminClient.apiKey(key)` | una API key (`X-Api-Key`) |
| `AdminClient.bearer(token)` | un token de un proveedor de identidad (`Authorization: Bearer`) |
| `admin.login(credential)` → `Login` | abre una sesión (`POST /sessions`): `id`, `token`, `credential`, `permissions`, `expiresAt`; el cliente envía su token (`X-Data-Gateway-Session`) en cada petición siguiente |
| `admin.logout()` | la cierra (`DELETE /sessions/current`) |
| `admin.me()` | quién es la sesión: su credencial, sus roles y permisos, por esquema |

La sesión se abre siempre por REST, también en un cliente de `AdminTransport.MCP`
([Sesiones](../../data-gateway/Transports.md#sessions)).

## Workspaces y esquemas {#workspaces}

`schema` es la ruta de un esquema (`lab`, `iot/v1`; `""` o `~` es el de la raíz).

| | |
| --- | --- |
| `admin.workspaces()` | los workspaces de los esquemas que lee la sesión |
| `admin.readSchema(schema)` | su `lambdaORM.yaml` y su versión: `{ text, version }` |
| `admin.variables(schema)` | sus variables: sus nombres, si tienen valor, de dónde viene |
| `admin.request(method, path, body)` | cualquier otra ruta del puerto management, con la sesión (solo REST) |

```java
JsonNode yaml = admin.readSchema("lab");
System.out.println(yaml.get("version").asText());
System.out.println(yaml.get("text").asText());
JsonNode result = admin.request("GET", "/admin/workspaces/lab/schema", null);
```

`request` llega a las rutas sin método propio (escribir el `lambdaORM.yaml`, validarlo…: la
[API de management](../../data-gateway/Admin.md#the-api)).

## Comandos como jobs {#commands}

Los comandos de λORM (`push`, `pull`, `fetch`, `drop`, `import`, `export`, `migrate`, `seed`, `introspect`,
`incorporate`, `version`…) corren en el gateway como **jobs**. Los que cambian algo tienen primero una **vista
previa**: lo que harían (las sentencias, las filas, el diff del `lambdaORM.yaml`) y un `previewId` para ejecutar
exactamente eso.

| | |
| --- | --- |
| `admin.preview(schema, command, request)` → `ObjectNode` | lo que haría un comando, y su `previewId`; `request`: `stage`, `source`, `entities`, `data`, `name`… |
| `admin.run(schema, command, request)` → `Job` | lo inicia: `previewId`, `allowDestructive`, `save`, `functions`; `stage`, `source`, `entities` para los que no tienen vista previa |
| `admin.job(schema, id)` → `Job` | un job, con su resultado |
| `admin.waitJob(schema, id)` → `Job` | pide el job cada 500 ms hasta que termina |
| `admin.command(schema, command, request)` | de la vista previa al resultado: la vista previa (`push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), la ejecución y la espera |
| `admin.command(schema, command, request, run)` | lo mismo con las opciones de la ejecución: `allowDestructive`, `save`, `functions` |

Un `Job` tiene `id`, `schema`, `command`, `stage`, `status` (`running`, `done`, `failed`), `startedAt`, `finishedAt`,
`result` y `error` (`JobError`: `name`, `message`, `status`); `running()` dice si no terminó. Un job de `command` que
falló es una `GatewayException` con el status y el mensaje de su error.

```java
// what pull would write in the lambdaORM.yaml: its diff
JsonNode preview = admin.preview("lab", "pull", null);
System.out.println("+" + preview.path("diff").path("added") + " -" + preview.path("diff").path("removed") + " lines");
// pull, and then fetch: the databases and the schema are the same
admin.command("lab", "pull", null);
AdminClient.Job fetch = admin.command("lab", "fetch", null);

// introspect: the entities of some data in the schema, and their tables
Map<String, Object> request = Map.of("data", json.readTree(new File("countries.json")), "name", "Countries");
AdminClient.Job job = admin.command("lab", "introspect", request);

// a push that drops something needs allowDestructive
admin.command("lab", "push", Map.of("stage", "default"), Map.of("allowDestructive", true));
```

Los comandos son los de la [sincronización del esquema](../../schema/SchemaSynchronization.md).

## build {#build}

`admin.build(schema, request)` responde el código del dominio de un esquema para un lenguaje (lo que escribe
[`dgw build`](../cli/index.md#build)): `{ language, base, files }`, cada archivo con su ruta y su contenido.

| `request` | |
| --- | --- |
| `language` | `node`, `go`, `csharp`, `java`, `kotlin`, `rust`, `python` |
| `namespace` | el paquete (por defecto el de `paths.domain`) |
| `model`, `repositories` | solo el modelo, solo los repositorios |
| `jpa` | Java y Kotlin: las clases con las anotaciones de JPA ([JPA](Jpa.md)) |
| `view` | el dominio de un `view.role` |
| `write` | también lo escribe en el workspace (el modelo reescrito, un repositorio solo cuando no está) |
| `content` | los archivos con su contenido |

```java
JsonNode built = admin.build("lab", Map.of("language", "java", "namespace", "countries.domain", "content", true));
for (JsonNode f : built.get("files")) System.out.println(f.get("path").asText());
```

## structure {#structure}

`admin.structure(schema, source, stage)` es lo que λORM lee de las bases de datos de una fuente en un stage: por
tabla, sus columnas (con sus tipos), claves y relaciones. `source` null son todas las fuentes del stage; `stage` null,
el primero.

```java
JsonNode structure = admin.structure("lab", null, null);
for (JsonNode entity : structure.path("mappings").path(0).path("entities")) System.out.println(entity.path("name").asText());
```

## Por MCP {#mcp}

Con `AdminTransport.MCP` (gateway ≥ 9.6), cada método llama a la herramienta de su endpoint en el MCP de management
(`POST {basePath}/admin/mcp`) y responde lo mismo que por REST:

| Método | REST | MCP |
| --- | --- | --- |
| `login`, `logout` | `POST /sessions`, `DELETE /sessions/current` | las mismas rutas REST |
| `me()` | `GET /admin/me` | `admin_me` |
| `workspaces()` | `GET /admin/workspaces` | `admin_workspaces` |
| `readSchema(schema)` | `GET …/schema` | `admin_schema_get` |
| `variables(schema)` | `GET …/variables` | `admin_variables` |
| `preview(schema, command, request)` | `POST …/commands/{command}/preview` | `admin_command_preview` |
| `run(schema, command, request)` | `POST …/commands/{command}` | `admin_command_run` (necesita `mcp.adminWrites`) |
| `job(schema, id)`, `waitJob` | `GET …/jobs/{id}` | `admin_job` |
| `command(schema, command, request, run)` | vista previa, ejecución y job | lo mismo, por sus herramientas |
| `build(schema, request)` | `POST …/build` | `admin_build` (`write: true` necesita `mcp.adminWrites`) |
| `structure(schema, source, stage)` | `GET …/structure` | `admin_structure` |
| `request(method, path, body)` | cualquier ruta | `UNSUPPORTED`: usa `callTool` |
| `tools()`, `callTool(name, arguments)` | el MCP de management | el MCP de management |

`tools()` lista las herramientas que ofrece el gateway (`Tool`: `name`, `title`, `description`, `inputSchema`,
`annotations`) y `callTool(name, arguments)` llama a una por su nombre, en ambos transportes. Las herramientas que
escriben (`admin_command_run`, `admin_schema_put`, `admin_variables_set`, …) existen solo cuando el gateway tiene
`mcp.adminWrites: true` (false por defecto): sin eso, llamar a una es `FORBIDDEN`, con un mensaje que nombra
`mcp.adminWrites`. Una herramienta que el gateway no ofrece es `NOT_FOUND`.

```java
AdminClient admin = new AdminClient("http://localhost:9292", AdminTransport.MCP);
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));     // the session: always REST
admin.tools().forEach(t -> System.out.println(t.name() + ": " + t.title()));
JsonNode workspaces = admin.callTool("admin_workspaces", null);
```

## Errores de management {#errors}

Además de los códigos del cliente de datos, management responde algunos status propios:

| Status | Código | |
| --- | --- | --- |
| 412 | `CONFLICT` | la versión del `lambdaORM.yaml` cambió desde que se leyó |
| 428 | `INVALID` | la escritura necesita la versión que cambia |
| 501 | `UNSUPPORTED` | no disponible en este gateway |

## Labs {#labs}

[10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) (`structure`, `fetch`),
[11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) (`preview`, `pull`),
[12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) y
[13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) administran el
gateway desde la aplicación ([Labs](Labs.md)).
