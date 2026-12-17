# Agentes de IA

El Data Gateway es un servidor [Model Context Protocol](https://modelcontextprotocol.io) (MCP): un agente de IA (Claude
Code, Claude Desktop, Cursor o cualquier cliente MCP) se conecta a un esquema con una clave y lo trabaja como una persona
en el [IDE](../ide/index.md): lee el dominio, consulta los datos con el lenguaje de λORM, guarda consultas, scripts y
diagramas en el workbench, cambia el modelo y prepara los comandos sobre las bases. Lo que puede hacer lo deciden **los
roles de su usuario**, igual que para una persona, y todo lo que hace se ve.

```sh
claude mcp add --transport http northwind http://localhost:8081/northwind/mcp --header "X-Api-Key: $AGENT_KEY"
```

## Cómo encajan las piezas

| Pieza | Qué es | Página |
| --- | --- | --- |
| **El MCP de un esquema** | un servidor MCP por esquema, `{basePath}/{schema}/mcp`, por Streamable HTTP (`mcpHttp`) o WebSocket (`mcpWebSocket`); la clave va en un header | [Conectar un agente](Connect.md) |
| **Las tools** | unas 60: consultar, leer el modelo, el workbench, el modelo, los proyectos, los comandos, la documentación; cada una se muestra solo a una credencial que la puede usar | [Tools](Tools.md) |
| **Los roles de los agentes** | todo gateway trae cinco roles y seis usuarios para agentes (security, modeler, developer, performance, analyst, admin) y una vista `agents` que enmascara los datos personales | [Roles y usuarios](Roles.md) |
| **Sesiones** | cada agente conectado aparece en el IDE, *Administración › Actividad › Sesiones*, con su usuario, sus roles, su cliente y lo último que llamó | [Sesiones](Sessions.md) |
| **La documentación** | las guías y las páginas de esta wiki, servidas por el propio gateway como resources MCP, con `docs_search` | [Documentación para el agente](Documentation.md) |
| **Cómo se trabaja** | evaluar un modelo, dibujar un diagrama, guardar un script, agregar una consulta con nombre, cambiar las bases con vista previa | [Trabajar con un agente](Workflows.md) |

## En cinco pasos

1. **Elegir un rol** para el agente según lo que tiene que hacer ([Roles y usuarios](Roles.md#which-role)):
   `agent-analyst` para consultar, `agent-developer` para escribir consultas y scripts, `agent-modeler` para cambiar el
   modelo, …
2. **Darle una clave a su usuario**: la variable `DATA_GATEWAY_AGENT_<ROL>_KEY` del gateway, o *Administración ›
   Usuarios* en el IDE ([Claves](Roles.md#keys)).
3. **Revisar la vista `agents`** del esquema: un workspace nuevo la trae; uno anterior la recibe con un botón o una tool
   ([La vista agents](Roles.md#the-view-agents)), con sus datos personales marcados con `pii`.
4. **Conectar el agente** al MCP del esquema con esa clave ([Conectar un agente](Connect.md)) y pedirle
   `gateway_whoami`: responde su usuario, sus roles y sus permisos.
5. **Verlo** en *Administración › Actividad › Sesiones* ([Sesiones](Sessions.md)).

## Qué lo hace seguro

- **Deciden los roles, no el cliente.** Una tool que un rol no puede usar no se le lista; una consulta sobre una entidad
  que su vista no da falla, por MCP como por REST ([Seguridad](../data-gateway/Security.md)).
- **Lo que escribe está apagado por defecto**: las tools que cambian el workbench, el modelo y las bases existen solo con
  `mcp.workWrites: true` ([Tools](Tools.md#configuration)).
- **Nada corre en las bases sin vista previa**: `command_preview` muestra las sentencias, `command_run` corre
  exactamente esa vista previa, y lo que pierde datos necesita la acción `destructive`, que ningún rol de agente tiene.
- **Los datos personales se enmascaran** para los agentes por su vista (`pii: mask`), salvo para `agent-admin`.
- **Todo se ve**: su conexión en *Sesiones*, con su usuario y sus roles; sus cambios al modelo en el historial del
  esquema; lo que guarda en el workbench, enseguida en el IDE.

!!! tip "Un servidor por esquema"
    Cada esquema (y cada versión) es un servidor MCP distinto en el cliente: `northwind`, `iot-v1`, `iot-v2`. Las tools
    describen solo el dominio de ese esquema.
