# Conectar un agente

Un agente se conecta **al MCP de un esquema** con la clave de su usuario. Hay un servidor MCP por esquema expuesto en el
transporte, en `{basePath}/{schema}/mcp`; con un solo esquema en la raíz, en `{basePath}/mcp`.

## Qué hace falta

| | De dónde sale |
| --- | --- |
| **La URL** | el puerto de `transports.mcpHttp` (o `mcpWebSocket`) del gateway, su `basePath` y la ruta del esquema: `http://localhost:8081/northwind/mcp`. El IDE la muestra en *Administración › Interfaces › Endpoints › MCP HTTP* |
| **Una clave** | la clave de un usuario, idealmente uno de los [agentes](Roles.md) (`agent-analyst`, `agent-developer`, …): de una variable del gateway o creada en el IDE ([Claves](Roles.md#keys)) |
| **El header** | `X-Api-Key: <clave>`. Con un gateway que acepta tokens de un proveedor de identidad: `Authorization: Bearer <JWT>` ([Seguridad](../data-gateway/Security.md#authentication)) |

La clave va **en cada petición**: Streamable HTTP no tiene estado, así que cualquier réplica del gateway responde
cualquier petición y no hay nada en lo que iniciar sesión.

## Claude Code

```sh
claude mcp add --transport http northwind http://localhost:8081/northwind/mcp \
  --header "X-Api-Key: $NORTHWIND_AGENT_KEY"
```

O en el `.mcp.json` de un proyecto (Claude Code expande las variables, así la clave queda fuera del archivo):

```json
{
  "mcpServers": {
    "northwind": {
      "type": "http",
      "url": "http://localhost:8081/northwind/mcp",
      "headers": { "X-Api-Key": "${NORTHWIND_AGENT_KEY}" }
    }
  }
}
```

- `/mcp` muestra el servidor, su estado y sus tools; **Reconnect** después de que cambió la clave, el rol o el gateway:
  la lista de tools se lee cuando el cliente se conecta.
- Las tools aparecen como `mcp__northwind__orm_execute`, `mcp__northwind__schema_describe`, …

## Otros clientes {#other-clients}

- **Cualquier cliente con Streamable HTTP** (Claude Desktop, Cursor, VS Code, uno propio con un SDK de MCP): la misma
  URL y el mismo header.
- **Un cliente que solo corre servidores locales (stdio)**: un puente que habla Streamable HTTP por él, como
  `npx mcp-remote http://localhost:8081/northwind/mcp --header "X-Api-Key: ${KEY}"`.
- **WebSocket** (`mcpWebSocket`, un upgrade en el mismo `/{schema}/mcp` con el subprotocolo `mcp`): JSON-RPC 2.0 con
  los métodos de MCP, para clientes y gateways que lo soportan; no es un transporte estándar de MCP y la mayoría de los
  clientes (Claude Code incluido) no lo ofrecen. Su AsyncAPI está en `GET {basePath}/asyncapi`
  ([MCP](../data-gateway/Mcp.md#mcpwebsocket)).
- **El HTTP+SSE anterior**, para clientes que todavía lo necesitan: `transports.mcpHttp.legacySse: true`,
  `GET {basePath}/{schema}/sse`.

## Comprobar la conexión

Pedirle al agente que llame a **`gateway_whoami`**: responde su usuario, sus roles, sus permisos, su vista y su stage.

```json
{ "name": "agent-analyst", "roles": ["northwind.agents.analyst"], "view": "agents.analyst", "stage": "default",
  "permissions": ["read", "script"] }
```

Desde ahí la conexión aparece en el IDE, *Administración › Seguridad › Sesiones* ([Sesiones](Sessions.md)). Para probar
las tools sin un agente: *Administración › Interfaces › IA › MCP › Tools* en el IDE: un esquema, una tool, su
**Request** y **Ejecutar** ([IDE](../ide/Connections.md#mcp)).

## Qué recibe el agente al conectarse

- **Instrucciones** (`initialize`): leer `lambdaorm://guide/start` antes que nada, consultar con las expresiones lambda de
  λORM y no con SQL, y buscar los nombres con `schema_search` y `schema_describe` en lugar de adivinarlos.
- **Las tools que su credencial puede usar** ([Tools](Tools.md)), cada una con sus esquemas de entrada y salida y
  ejemplos. La descripción de `orm_execute` lleva el dominio de su vista (entidades, propiedades, relaciones, enums); en
  un esquema grande solo los nombres, con `schema_search` y `schema_describe` para leer el resto.
- **Los resources**: las guías y la documentación ([Documentación](Documentation.md)), el dominio
  (`lambdaorm://schema/domain`) y cada entidad (`lambdaorm://entities/{entity}`).

## Cuando no funciona

| Qué se ve | Por qué | Qué hacer |
| --- | --- | --- |
| `401` / el cliente no se conecta | sin clave, una equivocada o una clave deshabilitada | revisar el header; en el IDE, *Administración › Seguridad › Usuarios*, el usuario y sus claves |
| Se conecta pero falta una tool | su rol no tiene el permiso, la configuración la oculta (`mcp.workWrites`, `freeQueries`, `tools.exclude`) o el cliente guardó una lista vieja | [Tools](Tools.md#who-sees-a-tool); reconectar el cliente |
| `the credential "…" does not have the "…" permission` | la tool se lista pero falta la acción para ese stage o entidad | darle la acción al rol, o usar otro rol |
| `"…" may not read Customers` | su vista no da esa entidad (la vista de un agente: `agents`) | [La vista agents](Roles.md#the-view-agents) |
| Toda consulta rechazada (`may not read`) con los roles de agentes | el esquema no tiene la vista `agents`: sus roles no dan acceso | agregarla ([La vista agents](Roles.md#the-view-agents)) |
| Los datos personales llegan como `null` | una propiedad `pii` leída con `readValue` (cifrada): la máscara se aplica a la columna | límite conocido; el agente ve que hay valor solo con `agent-admin` |
