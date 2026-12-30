# IA

Pregunta a tus datos con tus palabras y deja que un agente de IA encuentre la respuesta **sin darle la base de datos**.
El agente se conecta al Data Gateway con una clave, y el gateway decide a qué datos llega.

> **Tú:** ¿Qué usuarios deshabilitados siguen teniendo el rol billing-admin?
>
> **El agente:** Uno: `bruno` (`b****@example.com`).

![El recorrido de una pregunta: una persona pregunta, el agente escribe una consulta, el gateway revisa la vista y el rol y enmascara, la base responde y vuelven solo las filas permitidas](images/ai-journey.svg)

Es un caso real, con sus archivos para probarlo: [un agente sobre Keycloak](Keycloak.md).

## Por qué no conectar el agente a la base de datos {#why}

| | El agente con SQL sobre la base | El agente con el Data Gateway |
| --- | --- | --- |
| **Qué tiene** | un usuario y una contraseña de la base | una clave del gateway, que puedes desactivar |
| **Qué conoce** | tablas y columnas, con sus nombres técnicos | tu dominio: clientes, pedidos, sus relaciones y descripciones |
| **Quién pone los límites** | los permisos de cada base, una por una | una vista y un rol, los mismos para todas las bases |
| **Los datos personales** | tal cual, salvo que cada base los enmascare | enmascarados en la respuesta, por la vista o por el rol |
| **Varias bases** | una conexión para cada una | una sola consulta, entre bases de varios motores |

Los límites son los que ya tienen tus aplicaciones: los mismos roles, por MCP y por REST.

## Qué puedes limitar {#limits}

**Tanto la vista como el rol** pueden quitar entidades, quitar propiedades, filtrar filas y enmascarar valores:

| | La vista: lo que existe | El rol: lo que puede hacer con ello |
| --- | --- | --- |
| **Entidades** | las que nombra | cuáles lee y cuáles escribe |
| **Propiedades** | las que nombra, o todas menos algunas (`exclude`) | las que nombra, cada una para leer, para escribir o ambas |
| **Filas** | un filtro para todos sus roles | un filtro para leer y otro para escribir |
| **Máscaras** | por propiedad, o todos los datos personales a la vez | por propiedad, solo para ese rol |

Cómo se escribe cada uno, con un ejemplo: [Roles y usuarios](Roles.md#view-or-role).

## Dos formas de usarlo {#two-ways}

| | Consultar los datos | Trabajar en el modelo |
| --- | --- | --- |
| **Para** | quien necesita respuestas: soporte, operaciones, dirección | quien desarrolla |
| **Qué hace** | lee, agrega, explica | revisa el modelo, guarda consultas y diagramas, prepara cambios en las bases |
| **Rol** | `agent-analyst`, o uno propio | `agent-developer`, `agent-modeler`, … |
| **Escribe** | nada | con `mcp.workWrites: true`, y una vista previa antes de tocar una base |
| **Empieza por** | [Ejemplo: Keycloak](Keycloak.md) | [Trabajar con un agente](Workflows.md) |

Si solo quieres consultar, no necesitas lo demás: basta un rol que lee.

Y si programas: [tu propio agente](OwnAgent.md) en Python o Node.js, y la
[búsqueda en documentos](Rag.md) (RAG) con permisos por fila.

## En cinco pasos {#in-five-steps}

1. **Elige un rol** para el agente según lo que tiene que hacer ([Roles y usuarios](Roles.md#which-role)):
   `agent-analyst` para consultar, `agent-developer` para escribir consultas y scripts, `agent-modeler` para cambiar el
   modelo, …
2. **Dale una clave a su usuario**: la variable `DATA_GATEWAY_AGENT_<ROL>_KEY` del gateway, o *Administración ›
   Seguridad › Usuarios* en el IDE ([Claves](Roles.md#keys)).
3. **Revisa la vista `agents`** del esquema: un workspace nuevo la trae; uno anterior la recibe con un botón o una tool
   ([La vista agents](Roles.md#the-view-agents)). **Marca los datos personales con `pii`**: lo que no está marcado no se
   enmascara.
4. **Conecta el agente** al MCP del esquema con esa clave ([Conectar un agente](Connect.md)) y pídele
   `gateway_whoami`: responde su usuario, sus roles y sus permisos.
5. **Míralo** en *Administración › Seguridad › Sesiones* ([Sesiones](Sessions.md)).

```sh
claude mcp add --transport http northwind http://localhost:8081/northwind/mcp --header "X-Api-Key: $AGENT_KEY"
```

## Qué lo hace seguro {#what-keeps-it-safe}

- **Deciden los roles, no el cliente ni el modelo de IA.** Una consulta sobre una entidad que su vista o su rol no da
  falla, por MCP como por REST.
- **Lo que escribe en el modelo y el workbench está apagado por defecto** (`mcp.workWrites`), y nada corre en las bases
  sin vista previa. Lo que pierde datos necesita la acción `destructive`, que ningún rol de agente tiene salvo
  `agent-admin`.
- **Los datos personales se enmascaran** en la vista `agents`, si el dominio los marca con `pii`.
- **Lo que escribe en los datos queda auditado**, y su conexión se ve en *Sesiones*.

Qué sale hacia el proveedor del modelo, las instrucciones escondidas en los datos y una configuración recomendada:
[Seguridad con IA](Security.md).

## Cómo encajan las piezas {#how-the-pieces-fit}

El gateway es un servidor [Model Context Protocol](https://modelcontextprotocol.io) (MCP): sirve cualquier cliente MCP
(Claude Code, Claude Desktop, Cursor o uno propio).

| Pieza | Qué es | Página |
| --- | --- | --- |
| **El MCP de un esquema** | un servidor MCP por esquema, `{basePath}/{schema}/mcp`, por Streamable HTTP (`mcpHttp`) o WebSocket (`mcpWebSocket`); la clave va en un header | [Conectar un agente](Connect.md) |
| **Los roles de los agentes** | todo gateway trae seis usuarios para agentes (analyst, developer, modeler, performance, security, admin) y sus roles; un workspace nuevo trae la vista `agents` | [Roles y usuarios](Roles.md) |
| **Sesiones** | cada agente conectado, con su usuario, sus roles, su cliente y lo último que llamó | [Sesiones](Sessions.md) |
| **La documentación** | las guías y las páginas de esta wiki, servidas por el propio gateway, con `docs_search` | [Documentación para el agente](Documentation.md) |
| **Las tools** | 73: consultar, leer el modelo, el workbench, los proyectos, los comandos; cada una se muestra solo a una credencial que la puede usar | [Tools](Tools.md) |

!!! tip "Un servidor por esquema"
    Cada esquema (y cada versión) es un servidor MCP distinto en el cliente: `northwind`, `iot-v1`, `iot-v2`. Las tools
    describen solo el dominio de ese esquema.
