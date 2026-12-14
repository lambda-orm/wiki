# Administration {#admin}

`AdminClient` ist der Client des `management`-Ports eines Gateways (`http(s)://host:port[/basePath]`): die API, die
`dgw` und die IDE nutzen ([Administration](../../data-gateway/Admin.md)). Eine mit Anmeldedaten geöffnete Sitzung,
dann die Workspaces und ihre `lambdaORM.yaml`, die Befehle von λORM auf einem Stage als Jobs (von der Vorschau bis zum
Ergebnis), der Code eines Schemas (`build`) und was seine Datenbanken enthalten (`structure`). Ein Fehler ist eine
`GatewayException`, wie im Daten-Client ([Fehler](Errors.md)).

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

## Erzeugen {#create}

| Konstruktor | |
| --- | --- |
| `new AdminClient(url)` | über REST, ohne Sitzung |
| `new AdminClient(url, AdminTransport.MCP)` | über das MCP von management (`AdminTransport.REST` oder null: REST) |
| `new AdminClient(url, session, timeout, http)` | mit dem Token einer bereits geöffneten Sitzung (oder null), wie lange eine Anfrage wartet, einem `HttpClient` (oder null) |
| `new AdminClient(url, session, timeout, http, transport)` | alles zusammen |

`admin.transport()` sagt, welcher; `admin.session()` gibt das Token der Sitzung (geheim), um es aufzubewahren und
einen weiteren Client damit zu bauen.

## Die Sitzung {#session}

| | |
| --- | --- |
| `AdminClient.basic(user, password)` | Anmeldedaten: ein Benutzer und sein Passwort (`Authorization: Basic`) |
| `AdminClient.apiKey(key)` | ein API-Schlüssel (`X-Api-Key`) |
| `AdminClient.bearer(token)` | ein Token eines Identitätsanbieters (`Authorization: Bearer`) |
| `admin.login(credential)` → `Login` | öffnet eine Sitzung (`POST /sessions`): `id`, `token`, `credential`, `permissions`, `expiresAt`; der Client sendet ihr Token (`X-Data-Gateway-Session`) mit jeder folgenden Anfrage |
| `admin.logout()` | schließt sie (`DELETE /sessions/current`) |
| `admin.me()` | wer die Sitzung ist: ihre Anmeldedaten, ihre Rollen und Berechtigungen, je Schema |

Die Sitzung wird immer über REST geöffnet, auch bei einem Client mit `AdminTransport.MCP`
([Sitzungen](../../data-gateway/Transports.md#sessions)).

## Workspaces und Schemas {#workspaces}

`schema` ist die Route eines Schemas (`lab`, `iot/v1`; `""` oder `~` ist das an der Wurzel).

| | |
| --- | --- |
| `admin.workspaces()` | die Workspaces der Schemas, die die Sitzung liest |
| `admin.readSchema(schema)` | seine `lambdaORM.yaml` und ihre Version: `{ text, version }` |
| `admin.variables(schema)` | seine Variablen: ihre Namen, ob sie einen Wert haben, woher er kommt |
| `admin.request(method, path, body)` | jede andere Route des management-Ports, mit der Sitzung (nur REST) |

```java
JsonNode yaml = admin.readSchema("lab");
System.out.println(yaml.get("version").asText());
System.out.println(yaml.get("text").asText());
JsonNode result = admin.request("GET", "/admin/workspaces/lab/schema", null);
```

`request` erreicht die Routen ohne eigene Methode (die `lambdaORM.yaml` schreiben, sie validieren…: die
[API von management](../../data-gateway/Admin.md#the-api)).

## Befehle als Jobs {#commands}

Die Befehle von λORM (`push`, `pull`, `fetch`, `drop`, `import`, `export`, `migrate`, `seed`, `introspect`,
`incorporate`, `version`…) laufen im Gateway als **Jobs**. Die, die etwas ändern, haben zuerst eine **Vorschau**: was
sie tun würden (die Sätze, die Zeilen, das Diff der `lambdaORM.yaml`) und eine `previewId`, um genau das auszuführen.

| | |
| --- | --- |
| `admin.preview(schema, command, request)` → `ObjectNode` | was ein Befehl tun würde, und seine `previewId`; `request`: `stage`, `source`, `entities`, `data`, `name`… |
| `admin.run(schema, command, request)` → `Job` | startet ihn: `previewId`, `allowDestructive`, `save`, `functions`; `stage`, `source`, `entities` für die ohne Vorschau |
| `admin.job(schema, id)` → `Job` | ein Job, mit seinem Ergebnis |
| `admin.waitJob(schema, id)` → `Job` | fragt alle 500 ms nach dem Job, bis er fertig ist |
| `admin.command(schema, command, request)` | von der Vorschau bis zum Ergebnis: die Vorschau (`push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), der Lauf und das Warten |
| `admin.command(schema, command, request, run)` | dasselbe mit den Optionen des Laufs: `allowDestructive`, `save`, `functions` |

Ein `Job` hat `id`, `schema`, `command`, `stage`, `status` (`running`, `done`, `failed`), `startedAt`, `finishedAt`,
`result` und `error` (`JobError`: `name`, `message`, `status`); `running()` sagt, ob er noch nicht fertig ist. Ein
gescheiterter Job von `command` ist eine `GatewayException` mit Status und Meldung seines Fehlers.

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

Die Befehle sind die der [Schemasynchronisierung](../../schema/SchemaSynchronization.md).

## build {#build}

`admin.build(schema, request)` antwortet den Code der Domäne eines Schemas für eine Sprache (was
[`dgw build`](../cli/index.md#build) schreibt): `{ language, base, files }`, jede Datei mit Pfad und Inhalt.

| `request` | |
| --- | --- |
| `language` | `node`, `go`, `csharp`, `java`, `kotlin`, `rust`, `python` |
| `namespace` | das Paket (standardmäßig das von `paths.domain`) |
| `model`, `repositories` | nur das Modell, nur die Repositories |
| `jpa` | Java und Kotlin: die Klassen mit den Annotationen von JPA ([JPA](Jpa.md)) |
| `view` | die Domäne einer `view.role` |
| `write` | schreibt es auch in den Workspace (das Modell neu, ein Repository nur, wenn es noch nicht da ist) |
| `content` | die Dateien mit ihrem Inhalt |

```java
JsonNode built = admin.build("lab", Map.of("language", "java", "namespace", "countries.domain", "content", true));
for (JsonNode f : built.get("files")) System.out.println(f.get("path").asText());
```

## structure {#structure}

`admin.structure(schema, source, stage)` ist, was λORM aus den Datenbanken einer Quelle in einem Stage liest: je
Tabelle ihre Spalten (mit ihren Typen), Schlüssel und Relationen. `source` null sind alle Quellen des Stages; `stage`
null, der erste.

```java
JsonNode structure = admin.structure("lab", null, null);
for (JsonNode entity : structure.path("mappings").path(0).path("entities")) System.out.println(entity.path("name").asText());
```

## Über MCP {#mcp}

Mit `AdminTransport.MCP` (Gateway ≥ 9.6) ruft jede Methode das Tool ihres Endpunkts im MCP von management auf
(`POST {basePath}/admin/mcp`) und antwortet dasselbe wie über REST:

| Methode | REST | MCP |
| --- | --- | --- |
| `login`, `logout` | `POST /sessions`, `DELETE /sessions/current` | dieselben REST-Routen |
| `me()` | `GET /admin/me` | `admin_me` |
| `workspaces()` | `GET /admin/workspaces` | `admin_workspaces` |
| `readSchema(schema)` | `GET …/schema` | `admin_schema_get` |
| `variables(schema)` | `GET …/variables` | `admin_variables` |
| `preview(schema, command, request)` | `POST …/commands/{command}/preview` | `admin_command_preview` |
| `run(schema, command, request)` | `POST …/commands/{command}` | `admin_command_run` (braucht `mcp.adminWrites`) |
| `job(schema, id)`, `waitJob` | `GET …/jobs/{id}` | `admin_job` |
| `command(schema, command, request, run)` | Vorschau, Lauf und Job | dasselbe, über ihre Tools |
| `build(schema, request)` | `POST …/build` | `admin_build` (`write: true` braucht `mcp.adminWrites`) |
| `structure(schema, source, stage)` | `GET …/structure` | `admin_structure` |
| `request(method, path, body)` | jede Route | `UNSUPPORTED`: nutzen Sie `callTool` |
| `tools()`, `callTool(name, arguments)` | das MCP von management | das MCP von management |

`tools()` listet die Tools, die das Gateway anbietet (`Tool`: `name`, `title`, `description`, `inputSchema`,
`annotations`), und `callTool(name, arguments)` ruft eines nach seinem Namen auf, auf beiden Transporten. Die
schreibenden Tools (`admin_command_run`, `admin_schema_put`, `admin_variables_set`, …) gibt es nur, wenn das Gateway
`mcp.adminWrites: true` hat (standardmäßig false): ohne das ist ihr Aufruf `FORBIDDEN`, mit einer Meldung, die
`mcp.adminWrites` nennt. Ein Tool, das das Gateway nicht anbietet, ist `NOT_FOUND`.

```java
AdminClient admin = new AdminClient("http://localhost:9292", AdminTransport.MCP);
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));     // the session: always REST
admin.tools().forEach(t -> System.out.println(t.name() + ": " + t.title()));
JsonNode workspaces = admin.callTool("admin_workspaces", null);
```

## Fehler von management {#errors}

Neben den Codes des Daten-Clients antwortet management einige eigene Status:

| Status | Code | |
| --- | --- | --- |
| 412 | `CONFLICT` | die Version der `lambdaORM.yaml` hat sich seit dem Lesen geändert |
| 428 | `INVALID` | das Schreiben braucht die Version, die es ändert |
| 501 | `UNSUPPORTED` | in diesem Gateway nicht verfügbar |

## Labs {#labs}

[10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) (`structure`, `fetch`),
[11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) (`preview`, `pull`),
[12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) und
[13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) verwalten das
Gateway aus der Anwendung ([Labs](Labs.md)).
