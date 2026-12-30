# MCP {#mcp}

!!! tip "Agentes de IA"
    Cómo conectar un agente, todas las tools, los roles y usuarios de los agentes y las sesiones: [IA](../ai/index.md).

El gateway es un servidor [Model Context Protocol](https://modelcontextprotocol.io), de modo que los agentes de IA (Claude Code y cualquier
cliente MCP) pueden explorar el dominio y consultar los datos con el lenguaje de λORM. Hay **un servidor MCP por esquema**
(`/iot/v1/mcp`): sus herramientas describen el dominio de ese esquema, y cada versión se registra como un servidor distinto en el
cliente (`iot-v1`, `iot-v2`).

```sh
claude mcp add --transport http iot-v1 http://localhost:8081/iot/v1/mcp --header "X-Api-Key: $KEY"
```

Con un único esquema en la raíz: `http://localhost:8081/mcp`.

## Herramientas {#tools}

Una herramienta por cada operación del esquema, **escrituras incluidas**: un agente puede hacer lo mismo que una aplicación, **si su
credencial lo permite**. Las descripciones y los esquemas de entrada se generan al arrancar el esquema y contienen su dominio
(entidades, propiedades, relaciones, enums), de modo que el modelo sabe qué consultar sin una llamada previa.

| Herramienta | Qué hace | Argumentos | Equivalente REST | Permiso | Indicación |
| --- | --- | --- | --- | --- | --- |
| `orm_execute` | corre una consulta (un select, o un insert/update/delete si su rol escribe) | `query`, `data?`, `options?` | `POST /execute` | `read` (selects) o `write`, por entidad | solo lectura con `read`; destructiva con `write` |
| `orm_execute_script` | corre un script 3xpr (varias consultas, lógica) | `script`, `data?`, `options?` | `POST /script` | `script` | destructiva |
| `orm_call` | llama a un procedimiento o función que el esquema declara | `name`, `parameters?`, `options?` | `POST /call/{name}` | `call` | destructiva |
| `transaction_begin` | abre una transacción interactiva (su id va en el argumento `transaction`) | `stage?`, `view?` | `POST /transactions` | `transaction` | escribe (`transactions.enabled`) |
| `transaction_commit` | confirma una transacción interactiva | `id` | `POST /transactions/{id}/commit` | `transaction` | destructiva (`transactions.enabled`) |
| `transaction_rollback` | deshace una transacción interactiva | `id` | `POST /transactions/{id}/rollback` | `transaction` | escribe (`transactions.enabled`) |
| `orm_execute_queued` | ejecuta una consulta en segundo plano y envía su resultado a un topic (todavía no disponible) | `topic`, `query`, `data?`, `chunk?`, `options?` | `POST /execute-queued` | `queue` | destructiva |
| `orm_plan` | las sentencias que correría una consulta, por source | `query`, `options?` | `POST /plan` | `read` | solo lectura |
| `orm_metadata` | dónde se lee y se escribe cada campo de una consulta | `query` | `POST /metadata` | `metadata.read` | solo lectura |
| `orm_model` | la forma del resultado de una consulta: sus campos y sus tipos | `query` | `POST /model` | `read` | solo lectura |
| `orm_parameters` | los parámetros que toma una consulta, con sus tipos | `query` | `POST /parameters` | `read` | solo lectura |
| `orm_constraints` | las restricciones que una consulta revisa antes de escribir | `query` | `POST /constraints` | `read` | solo lectura |
| `queries_list` | las consultas con nombre de los proyectos | — | `GET /queries` | `read` | solo lectura |
| `query_[<namespace>__]<query>` | una tool por consulta con nombre, sus parámetros como argumentos | los parámetros de la consulta | `POST /queries/{name}` | `read` (o `write` si escribe) | solo lectura, o destructiva |
| `schema_get` | el esquema entero | — | `GET /schema` | `read` | solo lectura |
| `schema_version` | la versión del esquema | — | `GET /schema/version` | `read` | solo lectura |
| `schema_domain` | el dominio entero (grande) | — | `GET /domain` | `read` | solo lectura |
| `schema_entities` | las entidades del dominio, o una de ellas | `entity?` | `GET /entities[/{entity}]` | `read` | solo lectura |
| `schema_enums` | los enums del dominio, o uno de ellos | `enum?` | `GET /enums[/{enum}]` | `read` | solo lectura |
| `schema_sources` | los sources del esquema, con su nombre y su dialecto | `source?` | `GET /sources[/{source}]` | `read` | solo lectura |
| `schema_mappings` | los mappings: de entidades a tablas y columnas | `mapping?`, `entity?` | `GET /mappings…` | `read` | solo lectura |
| `schema_views` | las vistas del esquema | — | `GET /views` | `read` | solo lectura |
| `schema_stages` | los stages del esquema, con sus sources | `stage?` | `GET /stages[/{stage}]` | `read` | solo lectura |
| `schema_typings` | los tipos TypeScript del dominio | — | `GET /typings` | `read` | solo lectura |
| `schema_search` | entidades, propiedades y relaciones por parte de su nombre | `text` | `GET /search?q=` | `read` | solo lectura |
| `schema_describe` | hasta 30 entidades en forma compacta: sus propiedades y sus relaciones | `entities` | `GET /describe?entities=` | `read` | solo lectura |
| `export_storages` | los storages en los que se pueden dejar las filas de una consulta | — | `GET /exports` | `export` | solo lectura |
| `export_query` | corre una consulta y deja sus filas en archivos de un storage; responde cuando termina | `query`, `to`, `data?`, `options?`, `name?`, `split?`, `encrypt?`, `compression?` | `POST /exports` (responde cuando termina) | `export`, `read` | escribe (`mcp.workWrites`) |
| `backup_list` | los backups de un source y a dónde van | `source` | `GET /sources/{source}/backups` | `backup` | solo lectura |
| `backup_get` | cómo va un backup o una restauración | `source`, `id`, `kind?` | `GET /sources/{source}/backups/{id}` | `backup` | solo lectura |
| `backup_start` | empieza el backup de un source, y responde enseguida con su id | `source`, `objects?`, `encrypt?`, `compression?` | `POST /sources/{source}/backups` | `backup` | escribe (`mcp.workWrites`) |
| `backup_stop` | detiene un backup, conservando lo que terminó | `source`, `id` | `POST /sources/{source}/backups/{id}/stop` | `backup` | escribe (`mcp.workWrites`) |
| `backup_resume` | sigue con un backup detenido | `source`, `id` | `POST /sources/{source}/backups/{id}/resume` | `backup` | escribe (`mcp.workWrites`) |
| `backup_cancel` | detiene un backup y borra lo que escribió, o cancela una restauración | `source`, `id`, `kind?` | `POST /sources/{source}/backups/{id}/cancel` | `backup` | escribe (`mcp.workWrites`) |
| `backup_restore` | restaura un backup en su source, o en otro del mismo dialecto | `source`, `id`, `target?`, `replace?`, `objects?` | `POST /sources/{source}/backups/{id}/restore` | `restore` | destructiva (`mcp.workWrites`) |
| `backup_delete` | borra un backup de un source | `source`, `id` | `DELETE /sources/{source}/backups/{id}` | `backup`, `destructive` | destructiva (`mcp.workWrites`) |
| `stage_backup_list` | los backups de un stage entero | `stage` | `GET /stages/{stage}/backups` | `backup` | solo lectura |
| `stage_backup_get` | cómo va el backup de un stage, con cada uno de sus sources | `stage`, `id` | `GET /stages/{stage}/backups/{id}` | `backup` | solo lectura |
| `stage_backup_start` | empieza el backup de todos los sources de un stage en paralelo, con el mismo id | `stage`, `encrypt?`, `compression?` | `POST /stages/{stage}/backups` | `backup` | escribe (`mcp.workWrites`) |
| `stage_backup_stop` | detiene el backup de un stage, conservando lo que terminó cada source | `stage`, `id` | `POST /stages/{stage}/backups/{id}/stop` | `backup` | escribe (`mcp.workWrites`) |
| `stage_backup_resume` | sigue con los sources del backup de un stage que no están completos | `stage`, `id` | `POST /stages/{stage}/backups/{id}/resume` | `backup` | escribe (`mcp.workWrites`) |
| `stage_backup_cancel` | cancela el backup de un stage; no se conserva nada | `stage`, `id` | `POST /stages/{stage}/backups/{id}/cancel` | `backup` | escribe (`mcp.workWrites`) |
| `stage_backup_delete` | borra el backup de un stage, de todos sus sources | `stage`, `id` | `DELETE /stages/{stage}/backups/{id}` | `backup`, `destructive` | destructiva (`mcp.workWrites`) |
| `stage_exists` | si existen las bases de un stage | `stage` | `GET /stages/{stage}/exists` | `read` | solo lectura |
| `stage_export` | todas las filas de un stage | `stage` | `GET /stages/{stage}/export` | `stage.export` | solo lectura |
| `stage_import` | carga filas en un stage | `stage`, `data` | `POST /stages/{stage}/import` | `stage.import` | destructiva |
| `gateway_version` | la versión del gateway | — | `GET /version` | `read` | solo lectura |
| `gateway_health` | el estado de salud del gateway | — | `GET /health` | `read` | solo lectura |
| `gateway_ping` | comprueba que el gateway responde | — | `GET /ping` | `read` | solo lectura |
| `gateway_whoami` | quién es la credencial: su usuario, roles, permisos, vista y stage | — | `GET /whoami` | `read` | solo lectura |
| `admin_schema_get` | el `lambdaORM.yaml` de un esquema, y su versión | — | `GET /admin/workspaces/{ruta}/schema` | `config.read` | solo lectura |
| `admin_validate` | valida el texto de un `lambdaORM.yaml` sin escribirlo: sus errores y avisos | `text` | `POST /admin/validate` | `config.read` | solo lectura |

Las tools `admin_*` son las del MCP de `management` ([Tools](../ai/Tools.md#management)), y las tools de trabajo de un esquema (el workbench, el modelo, los proyectos, los comandos) están en [Tools](../ai/Tools.md).

- **`tools/list` muestra a cada usuario solo las herramientas que puede usar.** Sin `script`, `orm_execute_script` no
  aparece; cuando su rol no escribe nada, `orm_execute` se describe como "read-only queries with this credential".
- Las indicaciones (`readOnlyHint`, `destructiveHint`) no bloquean nada: le dicen al cliente qué herramientas modifican datos,
  para que pueda pedir confirmación. Lo que bloquea es el [rol y sus acciones](Security.md#permissions).
- Las mismas reglas que en REST: `orm_execute_script` falla si los scripts están deshabilitados; `orm_execute_queued`, si el esquema no tiene
  cola.
- `mcp.tools.include` / `exclude` (globales o por esquema) restringen aún más la lista, por ejemplo
  `exclude: [ orm_execute_script, stage_import ]` (o `query_[<namespace>__]<query>`).
- Las descripciones y los recursos llevan el dominio **del [rol](Security.md#views) de quien llama** (su rol de λORM): a un agente no se le habla de lo que no puede ver.
- Las `options` de `orm_execute` y `orm_plan` son las de REST: `includeNull` e `includeEmpty` conservan las
  propiedades que son `null`, `""` o `[]` ([REST](Rest.md#execute)); `view` y `context` como en
  [Seguridad](Security.md#choice).

### Consultas con nombre y herramientas curadas {#named-queries}

Cada [consulta con nombre](Rest.md#named-queries) del esquema es una herramienta
`query_[<namespace>__]<query>`: su descripción, sus parámetros como argumentos tipados y lo que devuelve. Un agente
llama a una consulta curada en lugar de escribir una.

- **El nombre de la herramienta** es el que dice la firma de la consulta, su punto como `__` (el nombre de una
  herramienta no tiene punto): `Northwind.customersOf` es `query_Northwind__customersOf`, y una global `customersOf` es
  `query_customersOf` (λORM 7; en 7.x, `query_<project>__<query>`).
- Los scripts de los proyectos (`type: script`) todavía no son herramientas.

```yaml
mcp:
  freeQueries: false      # without orm_execute, orm_execute_script, orm_execute_queued nor orm_plan
orm:
  schemas:
    - path: shop
      mcp: { freeQueries: false }                         # or per schema
      queries:
        Northwind.customersOf: { maxRows: 100, timeout: 5s }  # the limits of a query
```

Con `freeQueries: false` un agente tiene solo las consultas con nombre y las herramientas del esquema (`schema_*`): lo
que puede ejecutar es lo que el esquema declara. Las herramientas se listan en el rol de quien llama, y una consulta
que escribe solo a un rol que escribe.

### Esquemas grandes {#large-schemas}

Cuando el dominio no entra en la descripción de `orm_execute` (el Cloud de Ilusor: 192 entidades, 389 KB en JSON), la
descripción da los nombres de las entidades y apunta a dos herramientas, para que el modelo lea solo lo que necesita:

- `schema_search { text }`: las entidades, propiedades y relaciones cuyo nombre contiene el texto, una línea cada una
  (`Products.cat` → `Products.categoryId: integer`, `Products.category → Categories`); sin coincidencias, los nombres
  más cercanos (`Prodcts` → `products`, `Products`, `product`).
- `schema_describe { entities }`: hasta 30 entidades en dos líneas cada una, sus propiedades y sus relaciones; un
  nombre que no conoce viene en `notFound` con los más cercanos.

## Resultados y errores {#results-and-errors}

- Un resultado es `{ content: [{ type: "text", text: <JSON> }] }`, con `structuredContent` también cuando es pequeño.
- **Límite de filas (`mcp.maxRows`, por defecto 500).** Cuando `orm_execute` u `orm_execute_script` responden una lista más larga, se
  corta y se le indica al modelo cómo pedir menos:

  ```json
  { "rows": [ "…500 rows…" ], "truncated": true, "returned": 500, "total": 18234,
    "hint": "The result was cut to 500 rows. Use .page(1, 500) (or a smaller page), aggregate with map/count, or filter the query more." }
  ```

  `orm_execute` lee una lectura en streaming y se detiene en `mcp.maxRows + 1` filas, sin leer el
  resto: `total` es entonces lo que leyó, con `atLeast: true` (el resultado tiene al menos esas).

  ```json
  { "rows": [ "…500 rows…" ], "truncated": true, "returned": 500, "total": 501, "atLeast": true,
    "hint": "The result has more than 500 rows and was cut to 500. Use .page(1, 500) (or a smaller page), aggregate with map/count, or filter the query more." }
  ```

  Una escritura, una consulta entre fuentes y `orm_execute_script` se cortan después de ejecutarse, con su `total`
  entero. Se aplica solo a MCP: protege el contexto del modelo. La base de datos está protegida por el `maxRows` del
  [rol](Security.md#roles), su `maxBytes` y `server.timeout`.
- Una lectura por encima del `maxRows` del rol es `TooManyRowsError` (`isError: true`, con
  `details: { entity, maxRows }` y cómo pedir menos).
- Un error de λORM (sintaxis, una entidad desconocida, una restricción, un script deshabilitado) o una acción o un acceso que falta responde
  `isError: true` con el mensaje, para que el modelo pueda leerlo y corregir la consulta.
- El error viene también en `structuredContent`: `{ error, status, code?, message, suggestions?, details? }`, el status y el código
  de la base de datos que respondería REST, y para un nombre que no existe los más cercanos.

## Recursos {#resources}

| URI | Contenido |
| --- | --- |
| `lambdaorm://guide/expressions` | una guía breve del lenguaje de consultas (Markdown), para dar contexto al modelo |
| `lambdaorm://schema/domain` | el dominio completo del esquema, en JSON |
| `lambdaorm://entities/{entity}` | una entidad (plantilla) |

## Qué puede hacer un agente {#what-an-agent-can-do}

Las escrituras de un agente pueden [esperar a una persona](Security.md#approvals) (`mcp.approval: writes`):
la herramienta responde al instante que la escritura está pendiente, y `approval_status` dice después si se aprobó y
su resultado.

No hay un modo de solo lectura del transporte: lo que un agente puede hacer lo deciden **los roles de su usuario**. Un
agente que solo consulta recibe un usuario cuyo rol de λORM solo lee, sin acciones: puede ejecutar selects pero no escribir, ejecutar scripts, encolar ni
importar, por ningún transporte. Además: `schemas[].transports` para dejar un esquema fuera de MCP, `mcp.tools.exclude`, las indicaciones
y los permisos del usuario de la base de datos (la garantía de fondo). Cada escritura que hace un agente queda
[auditada](Security.md#audit) con el nombre de su usuario y `"transport": "mcpHttp"`.

## Transportes {#transports}

### mcpHttp {#mcphttp}

| Ruta | Protocolo |
| --- | --- |
| `POST/GET/DELETE {basePath}/{schema}/mcp` | Streamable HTTP: Claude Code `--transport http` y los clientes actuales |
| `GET {basePath}/{schema}/sse` + `POST {basePath}/{schema}/messages?sessionId=<id>` | HTTP+SSE (obsoleto), con `legacySse: true` |
| `GET {basePath}/status` | el estado del transporte, los esquemas y las sesiones SSE abiertas |

Streamable HTTP no tiene estado por defecto (`stateful: false`): cada `POST` es independiente y cualquier réplica lo responde.
Con `stateful: true` el servidor está pensado para mantener una sesión por cliente (`Mcp-Session-Id`, hasta
`maxConnections`), lo que necesita afinidad de sesión con varias réplicas, como HTTP+SSE: todavía no está disponible.
La credencial va en cada petición.

### mcpWebSocket {#mcpwebsocket}

Un upgrade en `{basePath}/{schema}/mcp` con el subprotocolo `mcp`, autenticado en el handshake (un navegador envía la
credencial en los subprotocolos, como en la [API WebSocket](Transports.md#websocket)); mensajes JSON-RPC 2.0 con los
métodos de MCP (`initialize`, `ping`, `tools/list`, `tools/call`, `resources/list`, `resources/read`, …). No es un
transporte MCP estándar: se ofrece para clientes y gateways que lo soportan por su cuenta. Su documento AsyncAPI está en
`GET {basePath}/asyncapi` (y `/asyncapi.json`).

```json
→ { "jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": { "name": "orm_execute", "arguments": { "query": "Products.filter(p => p.price > 50).map(p => p.name)" } } }
← { "jsonrpc": "2.0", "id": 1, "result": { "content": [ { "type": "text", "text": "[\"Côte de Blaye\", \"Thüringer Rostbratwurst\"]" } ] } }
```
