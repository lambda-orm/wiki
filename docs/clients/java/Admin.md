# Administration {#admin}

`AdminClient` is the client of the `management` port of a gateway (`http(s)://host:port[/basePath]`): the API that
`dgw` and the IDE use ([Administration](../../data-gateway/Admin.md)). A session opened with a credential, then the
workspaces and their `lambdaORM.yaml`, the commands of λORM on a stage as jobs (from the preview to the result), the
code of a schema (`build`) and what its databases have (`structure`). A failure is a `GatewayException`, as in the
data client ([Errors](Errors.md)).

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

## Creating it {#create}

| Constructor | |
| --- | --- |
| `new AdminClient(url)` | over REST, without a session |
| `new AdminClient(url, AdminTransport.MCP)` | over the MCP of management (`AdminTransport.REST` or null: REST) |
| `new AdminClient(url, session, timeout, http)` | with the token of a session already opened (or null), how long a request waits, an `HttpClient` (or null) |
| `new AdminClient(url, session, timeout, http, transport)` | all of them |

`admin.transport()` says which one; `admin.session()` gives the token of the session (secret), to keep it and build
another client with it.

## The session {#session}

| | |
| --- | --- |
| `AdminClient.basic(user, password)` | a credential: a user and its password (`Authorization: Basic`) |
| `AdminClient.apiKey(key)` | an API key (`X-Api-Key`) |
| `AdminClient.bearer(token)` | a token of an identity provider (`Authorization: Bearer`) |
| `admin.login(credential)` → `Login` | opens a session (`POST /sessions`): `id`, `token`, `credential`, `permissions`, `expiresAt`; the client sends its token (`X-Data-Gateway-Session`) with each request that follows |
| `admin.logout()` | closes it (`DELETE /sessions/current`) |
| `admin.me()` | who the session is: its credential, its roles and permissions, by schema |

The session is always opened over REST, also on a client of `AdminTransport.MCP`
([Sessions](../../data-gateway/Transports.md#sessions)).

## Workspaces and schemas {#workspaces}

`schema` is the route of a schema (`lab`, `iot/v1`; `""` or `~` is the one at the root).

| | |
| --- | --- |
| `admin.workspaces()` | the workspaces of the schemas the session reads |
| `admin.readSchema(schema)` | its `lambdaORM.yaml` and its version: `{ text, version }` |
| `admin.variables(schema)` | its variables: their names, whether they have a value, where it comes from |
| `admin.request(method, path, body)` | any other route of the management port, with the session (REST only) |

```java
JsonNode yaml = admin.readSchema("lab");
System.out.println(yaml.get("version").asText());
System.out.println(yaml.get("text").asText());
JsonNode result = admin.request("GET", "/admin/workspaces/lab/schema", null);
```

`request` reaches the routes without a method of their own (writing the `lambdaORM.yaml`, validating it…: the
[API of management](../../data-gateway/Admin.md#the-api)).

## Commands as jobs {#commands}

The commands of λORM (`push`, `pull`, `fetch`, `drop`, `import`, `export`, `migrate`, `seed`, `introspect`,
`incorporate`, `version`…) run in the gateway as **jobs**. Those that change something have a **preview** first: what
they would do (the sentences, the rows, the diff of the `lambdaORM.yaml`) and a `previewId` to run exactly that.

| | |
| --- | --- |
| `admin.preview(schema, command, request)` → `ObjectNode` | what a command would do, and its `previewId`; `request`: `stage`, `source`, `entities`, `data`, `name`… |
| `admin.run(schema, command, request)` → `Job` | starts it: `previewId`, `allowDestructive`, `save`, `functions`; `stage`, `source`, `entities` for those without a preview |
| `admin.job(schema, id)` → `Job` | one job, with its result |
| `admin.waitJob(schema, id)` → `Job` | asks for the job every 500 ms until it finishes |
| `admin.command(schema, command, request)` | from the preview to the result: the preview (`push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), the run and the wait |
| `admin.command(schema, command, request, run)` | the same with the options of the run: `allowDestructive`, `save`, `functions` |

A `Job` has `id`, `schema`, `command`, `stage`, `status` (`running`, `done`, `failed`), `startedAt`, `finishedAt`,
`result` and `error` (`JobError`: `name`, `message`, `status`); `running()` says whether it has not finished. A job of
`command` that failed is a `GatewayException` with the status and message of its error.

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

The commands are those of [schema synchronization](../../schema/SchemaSynchronization.md).

## build {#build}

`admin.build(schema, request)` answers the code of the domain of a schema for a language (what
[`dgw build`](../cli/index.md#build) writes): `{ language, base, files }`, each file with its path and its content.

| `request` | |
| --- | --- |
| `language` | `node`, `go`, `csharp`, `java`, `kotlin`, `rust`, `python` |
| `namespace` | the package (by default the one of `paths.domain`) |
| `model`, `repositories` | only the model, only the repositories |
| `jpa` | Java and Kotlin: the classes with the annotations of JPA ([JPA](Jpa.md)) |
| `view` | the domain of a `view.role` |
| `write` | also writes it in the workspace (the model rewritten, a repository only when it is not there) |
| `content` | the files with their content |

```java
JsonNode built = admin.build("lab", Map.of("language", "java", "namespace", "countries.domain", "content", true));
for (JsonNode f : built.get("files")) System.out.println(f.get("path").asText());
```

## structure {#structure}

`admin.structure(schema, source, stage)` is what λORM reads of the databases of a source in a stage: by table, its
columns (with their types), keys and relations. `source` null is every source of the stage; `stage` null, the first.

```java
JsonNode structure = admin.structure("lab", null, null);
for (JsonNode entity : structure.path("mappings").path(0).path("entities")) System.out.println(entity.path("name").asText());
```

## Over MCP {#mcp}

With `AdminTransport.MCP` (gateway ≥ 9.6), each method calls the tool of its endpoint on the MCP of management
(`POST {basePath}/admin/mcp`) and answers the same as over REST:

| Method | REST | MCP |
| --- | --- | --- |
| `login`, `logout` | `POST /sessions`, `DELETE /sessions/current` | the same REST routes |
| `me()` | `GET /admin/me` | `admin_me` |
| `workspaces()` | `GET /admin/workspaces` | `admin_workspaces` |
| `readSchema(schema)` | `GET …/schema` | `admin_schema_get` |
| `variables(schema)` | `GET …/variables` | `admin_variables` |
| `preview(schema, command, request)` | `POST …/commands/{command}/preview` | `admin_command_preview` |
| `run(schema, command, request)` | `POST …/commands/{command}` | `admin_command_run` (needs `mcp.adminWrites`) |
| `job(schema, id)`, `waitJob` | `GET …/jobs/{id}` | `admin_job` |
| `command(schema, command, request, run)` | preview, run and job | the same, by their tools |
| `build(schema, request)` | `POST …/build` | `admin_build` (`write: true` needs `mcp.adminWrites`) |
| `structure(schema, source, stage)` | `GET …/structure` | `admin_structure` |
| `request(method, path, body)` | any route | `UNSUPPORTED`: use `callTool` |
| `tools()`, `callTool(name, arguments)` | the MCP of management | the MCP of management |

`tools()` lists the tools the gateway offers (`Tool`: `name`, `title`, `description`, `inputSchema`, `annotations`)
and `callTool(name, arguments)` calls one by its name, on both transports. The tools that write (`admin_command_run`,
`admin_schema_put`, `admin_variables_set`, …) exist only when the gateway has `mcp.adminWrites: true` (false by
default): without it, calling one is `FORBIDDEN`, with a message that names `mcp.adminWrites`. A tool the gateway
doesn't offer is `NOT_FOUND`.

```java
AdminClient admin = new AdminClient("http://localhost:9292", AdminTransport.MCP);
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));     // the session: always REST
admin.tools().forEach(t -> System.out.println(t.name() + ": " + t.title()));
JsonNode workspaces = admin.callTool("admin_workspaces", null);
```

## Errors of management {#errors}

Besides the codes of the data client, management answers some statuses of its own:

| Status | Code | |
| --- | --- | --- |
| 412 | `CONFLICT` | the version of the `lambdaORM.yaml` changed since it was read |
| 428 | `INVALID` | the write needs the version it changes |
| 501 | `UNSUPPORTED` | not available in this gateway |

## Labs {#labs}

[10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) (`structure`, `fetch`),
[11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) (`preview`, `pull`),
[12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) and
[13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) administer the
gateway from the application ([Labs](Labs.md)).
