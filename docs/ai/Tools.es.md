# Tools

El MCP de un esquema tiene **73 tools** (una más por cada consulta con nombre), en familias. **Un agente ve solo las que
su credencial puede usar**: la lista que recibe de `tools/list` depende de sus roles y de la configuración del gateway.
Cada tool tiene un esquema de entrada, uno de salida y ejemplos, así el modelo sabe qué mandar y qué recibe.

La lista está también en el IDE, *Administración › Seguridad › Permisos*: cada permiso con las tools que
muestra. Sirve para decidir qué darle a un rol.

## Quién ve una tool {#who-sees-a-tool}

Una tool se lista cuando se cumple **todo** esto:

1. **Su credencial tiene uno de sus permisos** (*Permiso*) en el esquema: `read` y `write` salen de la vista de
   su rol (lee o escribe alguna entidad), el resto son las `actions` de su rol
   ([Acciones](../data-gateway/Security.md#permissions)). *Toda credencial*: `docs_search`, `docs_read`.
2. **La configuración la ofrece** (*Necesita*):
    - `mcp.workWrites: true` para las tools de trabajo que escriben (workbench, modelo, proyectos, `command_run`);
    - `freeQueries` (por defecto `true`): con `false` el agente no tiene consultas libres, solo las con nombre y el esquema;
    - `scripts.enabled`, `transactions.enabled` para scripts y transacciones;
    - `mcp.tools.include` / `exclude` (global o por esquema) achican la lista por nombre.
3. Después, al llamarla, **la petición se autoriza** como cualquier otra: la acción en ese stage, el acceso de su vista a
   cada entidad, su `maxRows`. Una tool listada puede igual responder `403` por una entidad o un stage que su rol no tiene.

Las pistas `readOnlyHint` y `destructiveHint` le dicen al cliente qué tools cambian datos, para que pueda preguntar
antes; no bloquean nada.

## Las tools de un esquema

Si tu agente solo consulta, te bastan las tres primeras familias: consultar, mirar una consulta y leer el esquema.

### Consultar los datos {#query}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `orm_execute` | corre una consulta (un select, o un insert/update/delete si su rol escribe) | `read`, `write` | sí | `freeQueries` |
| `orm_execute_script` | corre un script 3xpr (varias consultas, lógica) | `script` | sí | `freeQueries`, `scripts.enabled` |
| `orm_call` | llama a un procedimiento o función que el esquema declara | `call` | sí |  |
| `transaction_begin` | abre una transacción interactiva (su id va en el argumento `transaction`) | `transaction` | sí | `freeQueries`, `transactions.enabled` |
| `transaction_commit` | confirma una transacción interactiva | `transaction` | sí | `freeQueries`, `transactions.enabled` |
| `transaction_rollback` | deshace una transacción interactiva | `transaction` | sí | `freeQueries`, `transactions.enabled` |
| `queries_list` | las consultas con nombre de los proyectos | `read` |  |  |
| `query_[<namespace>__]<name>` | una tool por consulta con nombre, sus parámetros como argumentos | `read`, `write` |  | una consulta con nombre |

### Mirar una consulta sin correrla {#review}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `orm_plan` | las sentencias que correría una consulta, por source | `read` |  | `freeQueries` |
| `orm_metadata` | dónde se lee y se escribe cada campo de una consulta | `metadata.read` |  |  |
| `orm_model` | la forma del resultado de una consulta: sus campos y sus tipos | `read` |  |  |
| `orm_parameters` | los parámetros que toma una consulta, con sus tipos | `read` |  |  |
| `orm_constraints` | las restricciones que una consulta revisa antes de escribir | `read` |  |  |

### Leer el esquema {#schema}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `schema_search` | entidades, propiedades y relaciones por parte de su nombre | `read` |  |  |
| `schema_describe` | hasta 30 entidades en forma compacta: sus propiedades y sus relaciones | `read` |  |  |
| `schema_entities` | las entidades del dominio, o una de ellas | `read` |  |  |
| `schema_domain` | el dominio entero (grande) | `read` |  |  |
| `schema_get` | el esquema entero | `read` |  |  |
| `schema_typings` | los tipos TypeScript del dominio | `read` |  |  |
| `schema_enums` | los enums del dominio, o uno de ellos | `read` |  |  |
| `schema_sources` | los sources del esquema, con su nombre y su dialecto | `read` |  |  |
| `schema_mappings` | los mappings: de entidades a tablas y columnas | `read` |  |  |
| `schema_views` | las vistas del esquema | `read` |  |  |
| `schema_stages` | los stages del esquema, con sus sources | `read` |  |  |
| `schema_version` | la versión del esquema | `read` |  |  |

### Stages {#stages}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `stage_exists` | si existen las bases de un stage | `read` |  |  |
| `stage_export` | todas las filas de un stage | `stage.export` |  |  |
| `stage_import` | carga filas en un stage | `stage.import` | sí |  |

### Las filas de una consulta a archivos {#exports}

| Tool | Qué hace | Permiso | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `export_storages` | los storages en los que se pueden dejar las filas de una consulta | `export` |  |  |
| `export_query` | corre una consulta y deja sus filas en archivos de un storage; responde cuando termina | `export` y `read` | sí | `mcp.workWrites` |

### Backups {#backups}

De un source que dice a dónde van ([Backups](../data-gateway/Rest.md#backups)). Corren en el gateway: la tool
responde enseguida, y `backup_get` dice cómo va. Un backup [cifrado](../data-gateway/Rest.md#backup-encryption) lo
restaura una persona, en el IDE o por REST: ninguna tool recibe una clave privada.

| Tool | Qué hace | Permiso | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `backup_list` | los backups de un source y a dónde van | `backup` |  |  |
| `backup_get` | cómo va un backup o una restauración | `backup` |  |  |
| `backup_start` | empieza el backup de un source, y responde enseguida con su id | `backup` | sí | `mcp.workWrites` |
| `backup_stop` | detiene un backup, conservando lo que terminó | `backup` | sí | `mcp.workWrites` |
| `backup_resume` | sigue con un backup detenido | `backup` | sí | `mcp.workWrites` |
| `backup_cancel` | detiene un backup y borra lo que escribió, o cancela una restauración | `backup` (de una restauración, `restore`) | sí | `mcp.workWrites` |
| `backup_restore` | restaura un backup en su source, o en otro del mismo dialecto | `restore`; con `replace`, también `destructive` | sí | `mcp.workWrites` |
| `backup_delete` | borra un backup de un source | `backup` y `destructive` | sí | `mcp.workWrites` |
| `stage_backup_list` | los backups de un stage entero | `backup` |  |  |
| `stage_backup_get` | cómo va el backup de un stage, con cada uno de sus sources | `backup` |  |  |
| `stage_backup_start` | empieza el backup de todos los sources de un stage en paralelo, con el mismo id | `backup` | sí | `mcp.workWrites` |
| `stage_backup_stop` | detiene el backup de un stage, conservando lo que terminó cada source | `backup` | sí | `mcp.workWrites` |
| `stage_backup_resume` | sigue con los sources del backup de un stage que no están completos | `backup` | sí | `mcp.workWrites` |
| `stage_backup_cancel` | cancela el backup de un stage; no se conserva nada | `backup` | sí | `mcp.workWrites` |
| `stage_backup_delete` | borra el backup de un stage, de todos sus sources | `backup` y `destructive` | sí | `mcp.workWrites` |

### El gateway {#gateway}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `gateway_whoami` | quién es la credencial: su usuario, roles, permisos, vista y stage | `read` |  |  |
| `gateway_ping` | comprueba que el gateway responde | `read` |  |  |
| `gateway_version` | la versión del gateway | `read` |  |  |
| `gateway_health` | el estado de salud del gateway | `read` |  |  |

### La documentación {#docs}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `docs_search` | busca en las guías y la documentación | toda credencial |  |  |
| `docs_read` | lee una página de las guías o de la documentación | toda credencial |  |  |

### El workbench {#workbench}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `workbench_list` | los ítems del workbench: consultas, scripts, diagramas, paneles, carpetas | `read`, `workbench.write` |  |  |
| `workbench_get` | un ítem del workbench, por id o ruta (`CRM/Presales/Orders`) | `read`, `workbench.write` |  |  |
| `workbench_save` | crea o cambia ítems; el IDE los muestra enseguida | `workbench.write` | sí | `mcp.workWrites` |
| `workbench_remove` | borra ítems (una carpeta con lo que tiene) | `workbench.write` | sí | `mcp.workWrites` |

### El modelo (lambdaORM.yaml) {#model}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `model_get` | el `lambdaORM.yaml` como está escrito, y su versión | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |  |
| `model_references` | dónde se nombra un elemento (antes de renombrar o borrar) | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |  |
| `model_review` | hallazgos del dominio, cada uno con su lugar y su gravedad | `read`, `config.read`, `domain.read` |  |  |
| `model_validate` | valida un `lambdaORM.yaml` sin guardarlo | `config.read` |  |  |
| `model_history` | quién cambió qué en el esquema, y cuándo | `config.read` |  |  |
| `model_patch` | un cambio de un elemento (`set`, `add`, `remove`, `rename`); no se guarda si no queda válido | `domain.write`, `infrastructure.write`, `application.write`, `config.write` | sí | `mcp.workWrites` |
| `model_agents_view` | agrega la vista `agents` ([Roles](Roles.md#the-view-agents)) | `infrastructure.write` | sí | `mcp.workWrites` |

### Proyectos {#projects}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `project_list` | los proyectos del esquema | `config.read`, `application.read` |  |  |
| `project_get` | un proyecto y sus elementos | `config.read`, `application.read` |  |  |
| `project_create` | crea un proyecto | `application.write` | sí | `mcp.workWrites` |
| `project_element_save` | crea o cambia una consulta con nombre, un script o una función, con sus pruebas | `application.write` | sí | `mcp.workWrites` |
| `project_element_rename` | renombra un elemento de un proyecto, y lo que lo nombra | `application.write` | sí | `mcp.workWrites` |
| `project_element_remove` | quita un elemento de un proyecto | `application.write` | sí | `mcp.workWrites` |
| `project_function_test` | corre los tests de las funciones | `application.write` | sí | `mcp.workWrites` |

### Comandos sobre las bases {#commands}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `command_list` | los comandos y cuáles puede correr la credencial | `ddl`, `config.read` |  |  |
| `command_preview` | lo que correrían `push`, `pull`, `migrate`, `seed`, `import`, `drop`…, y un `previewId` | `ddl`, `config.read` |  |  |
| `command_run` | corre exactamente lo que mostró una vista previa | `ddl`, `destructive`, `write` | sí | `mcp.workWrites` |
| `job_list` | los jobs de los comandos | `ddl`, `config.read` |  |  |
| `job_get` | el estado y el resultado de un job | `ddl`, `config.read` |  |  |

- **Consultas libres.** `orm_execute` lee con `read` y escribe con `write`; a un rol que solo lee se le describe como
  "consultas de solo lectura con esta credencial".
- **Las consultas con nombre** son la forma más segura de darle datos a un agente: cada una es una tool con argumentos
  tipados y sus propios límites; con `freeQueries: false` son lo único que puede correr
  ([MCP](../data-gateway/Mcp.md#named-queries)).
- **Los comandos**: `command_preview` → leer las sentencias y lo destructivo → `command_run` con el comando y su
  `previewId` corre exactamente eso; perder datos necesita `allowDestructive` y la acción `destructive`. `job_get` lo
  sigue. Ningún [rol de agente](Roles.md) tiene `destructive`: un `drop`, o un `push` que borra columnas, lo corre una
  persona.

## Resultados y errores

- Un resultado llega como texto (JSON) y, si es chico, como `structuredContent`, según el esquema de salida de la tool.
- **Las filas se limitan** por el contexto del modelo: `mcp.maxRows` (500 por defecto). Un resultado más largo se corta
  con `truncated: true`, `returned`, `total` y una pista (`.page(1, 500)`, agregar, filtrar más). El `maxRows` del rol
  protege la base: una lectura que lo supera es `TooManyRowsError`.
- Un error (sintaxis, una entidad desconocida, una restricción, un permiso que falta) responde `isError: true` con el
  mensaje, su status, el código de la base y, para un nombre que no existe, los más parecidos, así el modelo se corrige.
- Escribir sobre una versión que otro cambió responde `412` con lo que cambió: el agente vuelve a leer y reintenta.

## Configuración {#configuration}

```yaml
mcp:
  name: data-gateway
  maxRows: 500              # filas que una tool le devuelve al modelo
  freeQueries: true         # false: solo consultas con nombre y el esquema
  workWrites: false         # true: el workbench, el modelo, los proyectos y command_run
  adminWrites: false        # true: las tools admin_* que escriben (MCP de management)
  tools: { include: [], exclude: [ stage_import ] }
orm:
  schemas:
    - path: northwind
      mcp: { maxRows: 100, freeQueries: false }   # por esquema
transports:
  mcpHttp: { port: $DATA_GATEWAY_MCP_HTTP_PORT }
  mcpWebSocket: { port: $DATA_GATEWAY_MCP_WS_PORT }
```

`workWrites` y `adminWrites` están **apagados por defecto**: sin ellos un agente lee, evalúa y propone, y una persona
aplica. Encender `workWrites` cuando los agentes deben trabajar como una persona en el IDE, y dejar que los roles
decidan cuáles pueden escribir.

## El MCP de management {#management}

Además del MCP de cada esquema, el transporte `management` (la API del IDE) tiene el suyo, `POST /admin/mcp`, con las
tools `admin_*` sobre todos los workspaces. Necesita **una sesión** de management (`POST /sessions` con la clave, después
el header `X-Data-Gateway-Session`), que un cliente configurado con un header fijo no puede abrir: para un agente, las
tools de trabajo del esquema hacen lo mismo con la clave. Las que escriben necesitan `mcp.adminWrites: true`.

Se llega por tres transportes, todos en el puerto de `management` y siempre activos (los dos últimos desde la 9.52.0):

| Transporte | Ruta |
| --- | --- |
| Streamable HTTP | `POST /admin/mcp` |
| HTTP+SSE (MCP 2024-11-05) | `GET /admin/sse`, cuyo primer evento dice a dónde enviar los mensajes por POST (`/admin/messages?sessionId=…`) |
| WebSocket | `ws://…/admin/mcp`; un navegador envía su sesión en el subprotocolo `lambdaorm.session.<token>` |

Una conexión que queda abierta vive lo que su sesión: cada mensaje la renueva, y cuando termina (su cierre, su
revocación, su inactividad) termina el stream y el WebSocket se cierra con el código 4401. Las abiertas a la vez están limitadas por
`maxConnections` de `management`.

| Tool | Qué hace | Permiso (alguno) | Escribe |
| --- | --- | --- | --- |
| `admin_me` | quién es la credencial en la administración: sus roles y lo que le permiten, por esquema | toda credencial |  |
| `admin_workspaces` | los workspaces que la credencial puede ver, con su estado | toda credencial |  |
| `admin_workspace_create` | crea un workspace, vacío o como copia de otro, y lo sirve enseguida | `schema.admin` | sí (`mcp.adminWrites`) |
| `admin_workspace_remove` | detiene un esquema y mueve su workspace a `.trash` | `schema.admin` | sí (`mcp.adminWrites`) |
| `admin_schema_get` | el `lambdaORM.yaml` de un esquema, y su versión | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |
| `admin_schema_put` | escribe el `lambdaORM.yaml` entero, si nadie lo cambió desde que se leyó y es válido | `config.write` | sí (`mcp.adminWrites`) |
| `admin_schema_patch` | cambia un elemento del `lambdaORM.yaml` (`set`, `add`, `remove`, `rename`), conservando el resto | `domain.write`, `infrastructure.write`, `application.write`, `config.write` | sí (`mcp.adminWrites`) |
| `admin_references` | dónde se nombra un elemento del esquema (antes de renombrarlo o quitarlo) | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |
| `admin_variables` | las variables de un esquema y si tienen valor, nunca sus valores | `infrastructure.read` |  |
| `admin_variables_set` | define y quita variables de un esquema, y lo recarga | `infrastructure.write` | sí (`mcp.adminWrites`) |
| `admin_files` | los archivos del workspace de un esquema, en una carpeta | `state.read`, `sourceCode.read` |  |
| `admin_file_content` | el texto de un archivo del workspace | `state.read`, `sourceCode.read` |  |
| `admin_commands` | los comandos de un esquema (`fetch`, `push`, `migrate`, `seed`…) y cuáles puede correr la credencial | `ddl`, `config.read` |  |
| `admin_command_preview` | lo que un comando correría en las bases: sus sentencias, y un `previewId` para correr exactamente eso | `ddl`, `config.read` |  |
| `admin_command_run` | corre un comando; uno que cambia las bases corre solo lo que mostró su vista previa | `ddl`, `destructive`, `config.write`, `write` | sí (`mcp.adminWrites`) |
| `admin_jobs` | los jobs de los comandos de un esquema | `ddl`, `config.read` |  |
| `admin_job` | el estado y el resultado de un job | `ddl`, `config.read` |  |
| `admin_build` | genera el código del dominio para un lenguaje: su modelo y sus repositorios | `sourceCode.read` |  |
| `admin_structure` | las tablas o colecciones de los sources, como están en las bases | `infrastructure.read` |  |
| `admin_sources_check` | abre una conexión de cada source: cuáles abrieron, en cuántos ms, y por qué no | `infrastructure.read` |  |
| `admin_connection_test` | prueba una conexión que todavía no está guardada: la abre una vez y la cierra | `infrastructure.write` | sí (`mcp.adminWrites`) |
| `admin_validate` | valida el texto de un `lambdaORM.yaml` sin escribirlo: sus errores y avisos | `config.read` |  |
| `admin_expressions` | el lenguaje de las expresiones: sus funciones, operadores y tipos | toda credencial |  |
| `admin_expression_check` | revisa que una expresión sea válida y use solo las variables de su contexto | toda credencial |  |
