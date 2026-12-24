# Tools

El MCP de un esquema tiene **más de 50 tools** (una más por cada consulta con nombre), en familias. **Un agente ve solo las que
su credencial puede usar**: la lista que recibe de `tools/list` depende de sus roles y de la configuración del gateway.
Cada tool tiene un esquema de entrada, uno de salida y ejemplos, así el modelo sabe qué mandar y qué recibe.

La lista está también en el IDE, *Administración › Seguridad › Autorización › Permisos*: cada permiso con las tools que
muestra. Sirve para decidir qué darle a un rol.

## Quién ve una tool {#who-sees-a-tool}

Una tool se lista cuando se cumple **todo** esto:

1. **Su credencial tiene uno de sus permisos** (columna *Permiso*) en el esquema: `read` y `write` salen de la vista de
   su rol (lee o escribe alguna entidad), el resto son las `actions` de su rol
   ([Acciones](../data-gateway/Security.md#permissions)). *Toda credencial*: `docs_search`, `docs_read`.
2. **La configuración la ofrece** (columna *Necesita*):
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
| `transaction_begin` | abre una transacción interactiva (su id va en `options.transaction`) | `transaction` | sí | `freeQueries`, `transactions.enabled` |
| `transaction_commit` | la confirma | `transaction` | sí | `freeQueries`, `transactions.enabled` |
| `transaction_rollback` | la deshace | `transaction` | sí | `freeQueries`, `transactions.enabled` |
| `queries_list` | las consultas con nombre de los proyectos | `read` |  |  |
| `query_[<namespace>__]<name>` | una tool por consulta con nombre, sus parámetros como argumentos | `read`, `write` |  | una consulta con nombre |

### Mirar una consulta sin correrla {#review}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `orm_plan` | las sentencias que correría una consulta, por source | `read` |  | `freeQueries` |
| `orm_metadata` | dónde se lee y escribe cada campo | `metadata.read` |  |  |
| `orm_model` | la forma de su resultado | `read` |  |  |
| `orm_parameters` | los parámetros que toma | `read` |  |  |
| `orm_constraints` | las restricciones que revisa | `read` |  |  |

### Leer el esquema {#schema}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `schema_search` | entidades, propiedades y relaciones por parte de su nombre | `read` |  |  |
| `schema_describe` | hasta 30 entidades, compactas | `read` |  |  |
| `schema_entities` | las entidades, o una | `read` |  |  |
| `schema_domain` | el dominio entero (grande) | `read` |  |  |
| `schema_get` | el esquema entero | `read` |  |  |
| `schema_typings` | los tipos TypeScript del dominio | `read` |  |  |
| `schema_enums` | los enums | `read` |  |  |
| `schema_sources` | los sources | `read` |  |  |
| `schema_mappings` | los mappings | `read` |  |  |
| `schema_views` | las vistas | `read` |  |  |
| `schema_stages` | los stages | `read` |  |  |
| `schema_version` | su versión | `read` |  |  |

### Stages {#stages}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `stage_exists` | si existen las bases de un stage | `read` |  |  |
| `stage_export` | todas las filas de un stage | `read` |  |  |
| `stage_import` | carga filas en un stage | `stage.import` | sí |  |

### El gateway {#gateway}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `gateway_whoami` | su usuario, roles, permisos, vista y stage | `read` |  |  |
| `gateway_ping` | ping | `read` |  |  |
| `gateway_version` | la versión del gateway | `read` |  |  |
| `gateway_health` | su salud | `read` |  |  |

### La documentación {#docs}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `docs_search` | busca en las guías y la documentación | toda credencial |  |  |
| `docs_read` | lee una de sus páginas | toda credencial |  |  |

### El workbench {#workbench}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `workbench_list` | los ítems: consultas, scripts, diagramas, paneles, carpetas | `read`, `workbench.write` |  |  |
| `workbench_get` | un ítem, por id o por ruta (`CRM/Presales/Orders`) | `read`, `workbench.write` |  |  |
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
| `project_list` | los proyectos | `config.read`, `application.read` |  |  |
| `project_get` | un proyecto y sus elementos | `config.read`, `application.read` |  |  |
| `project_create` | crea un proyecto | `application.write` | sí | `mcp.workWrites` |
| `project_element_save` | una consulta con nombre, un script o una función, con sus tests | `application.write` | sí | `mcp.workWrites` |
| `project_element_rename` | renombra uno (y lo que lo nombra) | `application.write` | sí | `mcp.workWrites` |
| `project_element_remove` | borra uno | `application.write` | sí | `mcp.workWrites` |
| `project_function_test` | corre los tests de las funciones | `application.write` | sí | `mcp.workWrites` |

### Comandos sobre las bases {#commands}

| Tool | Qué hace | Permiso (alguno) | Escribe | Necesita |
| --- | --- | --- | --- | --- |
| `command_list` | los comandos y cuáles puede correr la credencial | `ddl`, `config.read` |  |  |
| `command_preview` | lo que correrían `push`, `pull`, `migrate`, `seed`, `import`, `drop`…, y un `previewId` | `ddl`, `config.read` |  |  |
| `command_run` | corre exactamente una vista previa | `ddl`, `destructive`, `write` | sí | `mcp.workWrites` |
| `job_list` | los jobs de los comandos | `ddl`, `config.read` |  |  |
| `job_get` | el estado y el resultado de uno | `ddl`, `config.read` |  |  |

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

| Tool | Título | Permiso (alguno) | Escribe |
| --- | --- | --- | --- |
| `admin_me` | Quién soy | toda credencial |  |
| `admin_workspaces` | Workspaces | toda credencial |  |
| `admin_workspace_create` | Crear un workspace | `schema.admin` | sí (`mcp.adminWrites`) |
| `admin_workspace_remove` | Borrar un workspace | `schema.admin` | sí (`mcp.adminWrites`) |
| `admin_schema_get` | El esquema | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |
| `admin_schema_put` | Escribir el esquema | `config.write` | sí (`mcp.adminWrites`) |
| `admin_schema_patch` | Cambiar el esquema | `domain.write`, `infrastructure.write`, `application.write`, `config.write` | sí (`mcp.adminWrites`) |
| `admin_references` | Referencias | `config.read`, `domain.read`, `infrastructure.read`, `application.read` |  |
| `admin_variables` | Variables | `infrastructure.read` |  |
| `admin_variables_set` | Cambiar variables | `infrastructure.write` | sí (`mcp.adminWrites`) |
| `admin_files` | Archivos | `state.read`, `sourceCode.read` |  |
| `admin_file_content` | Contenido de un archivo | `state.read`, `sourceCode.read` |  |
| `admin_commands` | Comandos | `ddl`, `config.read` |  |
| `admin_command_preview` | Vista previa de un comando | `ddl`, `config.read` |  |
| `admin_command_run` | Correr un comando | `ddl`, `destructive`, `config.write`, `write` | sí (`mcp.adminWrites`) |
| `admin_jobs` | Jobs | `ddl`, `config.read` |  |
| `admin_job` | Job | `ddl`, `config.read` |  |
| `admin_build` | Generar el código | `sourceCode.read` |  |
| `admin_structure` | Estructura de las bases | `infrastructure.read` |  |
| `admin_sources_check` | Revisar las conexiones | `infrastructure.read` |  |
| `admin_connection_test` | Probar una conexión | `infrastructure.write` | sí (`mcp.adminWrites`) |
| `admin_validate` | Validar un esquema | `config.read` |  |
| `admin_expressions` | Lenguaje de expresiones | toda credencial |  |
| `admin_expression_check` | Revisar una expresión | toda credencial |  |
