# Administração {#admin}

`AdminClient` é o cliente da porta `management` de um gateway (`http(s)://host:port[/basePath]`): a API que o `dgw` e
a IDE usam ([Administração](../../data-gateway/Admin.md)). Uma sessão aberta com uma credencial, e depois os
workspaces e seu `lambdaORM.yaml`, os comandos do λORM sobre um stage como jobs (da prévia ao resultado), o código de
um schema (`build`) e o que seus bancos de dados têm (`structure`). Uma falha é uma `GatewayException`, como no cliente
de dados ([Erros](Errors.md)).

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

## Criá-lo {#create}

| Construtor | |
| --- | --- |
| `new AdminClient(url)` | por REST, sem sessão |
| `new AdminClient(url, AdminTransport.MCP)` | pelo MCP do management (`AdminTransport.REST` ou null: REST) |
| `new AdminClient(url, session, timeout, http)` | com o token de uma sessão já aberta (ou null), quanto uma requisição espera, um `HttpClient` (ou null) |
| `new AdminClient(url, session, timeout, http, transport)` | todos eles |

`admin.transport()` diz qual; `admin.session()` dá o token da sessão (secreto), para guardá-lo e criar outro cliente
com ele.

## A sessão {#session}

| | |
| --- | --- |
| `AdminClient.basic(user, password)` | uma credencial: um usuário e sua senha (`Authorization: Basic`) |
| `AdminClient.apiKey(key)` | uma API key (`X-Api-Key`) |
| `AdminClient.bearer(token)` | um token de um provedor de identidade (`Authorization: Bearer`) |
| `admin.login(credential)` → `Login` | abre uma sessão (`POST /sessions`): `id`, `token`, `credential`, `permissions`, `expiresAt`; o cliente envia seu token (`X-Data-Gateway-Session`) em cada requisição seguinte |
| `admin.logout()` | a fecha (`DELETE /sessions/current`) |
| `admin.me()` | quem é a sessão: sua credencial, seus papéis e permissões, por schema |

A sessão é sempre aberta por REST, também num cliente de `AdminTransport.MCP`
([Sessões](../../data-gateway/Transports.md#sessions)).

## Workspaces e schemas {#workspaces}

`schema` é a rota de um schema (`lab`, `iot/v1`; `""` ou `~` é o da raiz).

| | |
| --- | --- |
| `admin.workspaces()` | os workspaces dos schemas que a sessão lê |
| `admin.readSchema(schema)` | seu `lambdaORM.yaml` e sua versão: `{ text, version }` |
| `admin.variables(schema)` | suas variáveis: seus nomes, se têm valor, de onde ele vem |
| `admin.request(method, path, body)` | qualquer outra rota da porta management, com a sessão (só REST) |

```java
JsonNode yaml = admin.readSchema("lab");
System.out.println(yaml.get("version").asText());
System.out.println(yaml.get("text").asText());
JsonNode result = admin.request("GET", "/admin/workspaces/lab/schema", null);
```

`request` alcança as rotas sem método próprio (escrever o `lambdaORM.yaml`, validá-lo…: a
[API do management](../../data-gateway/Admin.md#the-api)).

## Comandos como jobs {#commands}

Os comandos do λORM (`push`, `pull`, `fetch`, `drop`, `import`, `export`, `migrate`, `seed`, `introspect`,
`incorporate`, `version`…) rodam no gateway como **jobs**. Os que mudam algo têm antes uma **prévia**: o que fariam
(as sentenças, as linhas, o diff do `lambdaORM.yaml`) e um `previewId` para executar exatamente isso.

| | |
| --- | --- |
| `admin.preview(schema, command, request)` → `ObjectNode` | o que um comando faria, e seu `previewId`; `request`: `stage`, `source`, `entities`, `data`, `name`… |
| `admin.run(schema, command, request)` → `Job` | o inicia: `previewId`, `allowDestructive`, `save`, `functions`; `stage`, `source`, `entities` para os que não têm prévia |
| `admin.job(schema, id)` → `Job` | um job, com seu resultado |
| `admin.waitJob(schema, id)` → `Job` | pede o job a cada 500 ms até ele terminar |
| `admin.command(schema, command, request)` | da prévia ao resultado: a prévia (`push`, `drop`, `import`, `migrate`, `seed`, `pull`, `introspect`, `incorporate`), a execução e a espera |
| `admin.command(schema, command, request, run)` | o mesmo com as opções da execução: `allowDestructive`, `save`, `functions` |

Um `Job` tem `id`, `schema`, `command`, `stage`, `status` (`running`, `done`, `failed`), `startedAt`, `finishedAt`,
`result` e `error` (`JobError`: `name`, `message`, `status`); `running()` diz se ainda não terminou. Um job de
`command` que falhou é uma `GatewayException` com o status e a mensagem do seu erro.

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

Os comandos são os da [sincronização do schema](../../schema/SchemaSynchronization.md).

## build {#build}

`admin.build(schema, request)` responde o código do domínio de um schema para uma linguagem (o que
[`dgw build`](../cli/index.md#build) escreve): `{ language, base, files }`, cada arquivo com seu caminho e seu
conteúdo.

| `request` | |
| --- | --- |
| `language` | `node`, `go`, `csharp`, `java`, `kotlin`, `rust`, `python` |
| `namespace` | o pacote (por padrão o de `paths.domain`) |
| `model`, `repositories` | só o modelo, só os repositórios |
| `jpa` | Java e Kotlin: as classes com as anotações de JPA ([JPA](Jpa.md)) |
| `view` | o domínio de um `view.role` |
| `write` | também o escreve no workspace (o modelo reescrito, um repositório só quando não existe) |
| `content` | os arquivos com seu conteúdo |

```java
JsonNode built = admin.build("lab", Map.of("language", "java", "namespace", "countries.domain", "content", true));
for (JsonNode f : built.get("files")) System.out.println(f.get("path").asText());
```

## structure {#structure}

`admin.structure(schema, source, stage)` é o que o λORM lê dos bancos de dados de uma fonte num stage: por tabela,
suas colunas (com seus tipos), chaves e relações. `source` null são todas as fontes do stage; `stage` null, o
primeiro.

```java
JsonNode structure = admin.structure("lab", null, null);
for (JsonNode entity : structure.path("mappings").path(0).path("entities")) System.out.println(entity.path("name").asText());
```

## Por MCP {#mcp}

Com `AdminTransport.MCP` (gateway ≥ 9.6), cada método chama a ferramenta do seu endpoint no MCP do management
(`POST {basePath}/admin/mcp`) e responde o mesmo que por REST:

| Método | REST | MCP |
| --- | --- | --- |
| `login`, `logout` | `POST /sessions`, `DELETE /sessions/current` | as mesmas rotas REST |
| `me()` | `GET /admin/me` | `admin_me` |
| `workspaces()` | `GET /admin/workspaces` | `admin_workspaces` |
| `readSchema(schema)` | `GET …/schema` | `admin_schema_get` |
| `variables(schema)` | `GET …/variables` | `admin_variables` |
| `preview(schema, command, request)` | `POST …/commands/{command}/preview` | `admin_command_preview` |
| `run(schema, command, request)` | `POST …/commands/{command}` | `admin_command_run` (precisa de `mcp.adminWrites`) |
| `job(schema, id)`, `waitJob` | `GET …/jobs/{id}` | `admin_job` |
| `command(schema, command, request, run)` | prévia, execução e job | o mesmo, pelas suas ferramentas |
| `build(schema, request)` | `POST …/build` | `admin_build` (`write: true` precisa de `mcp.adminWrites`) |
| `structure(schema, source, stage)` | `GET …/structure` | `admin_structure` |
| `request(method, path, body)` | qualquer rota | `UNSUPPORTED`: use `callTool` |
| `tools()`, `callTool(name, arguments)` | o MCP do management | o MCP do management |

`tools()` lista as ferramentas que o gateway oferece (`Tool`: `name`, `title`, `description`, `inputSchema`,
`annotations`) e `callTool(name, arguments)` chama uma pelo nome, nos dois transportes. As ferramentas que escrevem
(`admin_command_run`, `admin_schema_put`, `admin_variables_set`, …) só existem quando o gateway tem
`mcp.adminWrites: true` (false por padrão): sem isso, chamar uma é `FORBIDDEN`, com uma mensagem que cita
`mcp.adminWrites`. Uma ferramenta que o gateway não oferece é `NOT_FOUND`.

```java
AdminClient admin = new AdminClient("http://localhost:9292", AdminTransport.MCP);
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")));     // the session: always REST
admin.tools().forEach(t -> System.out.println(t.name() + ": " + t.title()));
JsonNode workspaces = admin.callTool("admin_workspaces", null);
```

## Erros do management {#errors}

Além dos códigos do cliente de dados, o management responde alguns status próprios:

| Status | Código | |
| --- | --- | --- |
| 412 | `CONFLICT` | a versão do `lambdaORM.yaml` mudou desde que foi lida |
| 428 | `INVALID` | a escrita precisa da versão que muda |
| 501 | `UNSUPPORTED` | não disponível neste gateway |

## Labs {#labs}

[10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/10-fetch) (`structure`, `fetch`),
[11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/11-pull) (`preview`, `pull`),
[12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/12-introspect) e
[13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/13-incorporate) administram o
gateway a partir da aplicação ([Labs](Labs.md)).
