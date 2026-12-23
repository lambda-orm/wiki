# Sesiones {#sessions}

<span id="sesiones"></span>Todo lo que se conecta al gateway con su credencial aparece en el IDE, en
**Administración › Actividad › Sesiones** (data-gateway ≥ 9.23.0, IDE ≥ 1.27.0): las personas en el IDE y cada agente, con su usuario y sus
roles.

## Qué muestra una sesión de un agente {#what-a-session-of-an-agent-shows}

<span id="que-muestra-una-sesion-de-un-agente"></span>

| Columna | Ejemplo |
| --- | --- |
| **Conexiones de clientes** (su cliente) | `claude-code 2.1.0 · MCP (HTTP) · key agent-analyst`, un ● verde mientras un WebSocket está abierto |
| **Roles** (una vez, sobre sus conexiones) | `northwind.agents.analyst` |
| **IP** | de dónde viene |
| *llamó a* | su esquema y lo último que llamó: `northwind · tools/call model_review`, `GET /whoami`, `mcp socket` |
| **Última actividad** / **Vence** | cuándo se lo vio por última vez, y cuándo termina si no dice nada más |

- **Mis sesiones** tiene las de la misma credencial; **Por usuario** (con `session.admin`), todas las sesiones del
  gateway. En las dos, las sesiones del IDE están aparte de las **Conexiones de clientes**, donde están los agentes.
- El cliente es el `clientInfo` que el agente manda al conectarse (`initialize`); un cliente REST se reconoce por su
  `User-Agent`. El transporte: `REST`, `WebSocket`, `MCP (HTTP)`, `MCP (WebSocket)`.

## Cómo una conexión se vuelve una sesión {#how-a-connection-becomes-a-session}

<span id="como-una-conexion-se-vuelve-una-sesion"></span>Un agente no inicia sesión: trae su clave en cada petición. El gateway agrupa sus peticiones en una sesión:

- **Una sesión** = el mismo usuario, clave, transporte, cliente y dirección. Dos agentes con la misma clave en dos
  máquinas son dos sesiones; el mismo agente llamando muchas tools es una.
- Se escribe a lo sumo una vez por minuto (o cuando cambia lo que llama), así no carga el estado del gateway.
- Tras la inactividad de `transports.management.sessions.idleTimeout` (30 minutos por defecto) termina; su petición
  siguiente abre otra. Un WebSocket sigue *conectado* mientras está abierto, aunque no diga nada.
- No cuenta para nada más: no es una de las sesiones `maxPerCredential` de un usuario, y su token (aleatorio, nunca
  entregado) no abre el IDE.
- El HTTP+SSE anterior de MCP (`legacySse`) no se lista.

## Cortar un agente {#cutting-an-agent}

<span id="cortar-un-agente"></span>Una sesión de un agente no tiene **Cerrar**: cerrarla no frenaría la petición siguiente, que trae su clave otra vez.
Para cortar un agente:

- **deshabilitar su clave** (*Administración › Usuarios*, el usuario, sus claves de API) o **su usuario**: la petición
  siguiente responde `401`;
- **quitarle un permiso a su rol**: el `tools/list` siguiente no muestra la tool, y una llamada responde `403`.

## Qué queda de lo que hizo un agente {#what-stays-of-what-an-agent-did}

<span id="que-queda-de-lo-que-hizo-un-agente"></span>

- **Los cambios del modelo** (`model_patch`, `model_agents_view`) están en el historial del esquema:
  [Historial](../ide/Administration.md#history) en el IDE, o `model_history`: quién, cuándo y el diff.
- **El workbench**: lo que un agente guarda se ve enseguida en el IDE de todos los que tienen ese esquema abierto, como
  cuando guarda otra persona.
- **Trazas**: sus peticiones se trazan como cualquier otra ([Observabilidad](../data-gateway/Admin.md#observability)).
- **Los comandos** que corrió sobre las bases son jobs: `job_list`, `job_get`, con su resultado.

- **La auditoría:** cada escritura de un agente deja una línea con su usuario y `"transport": "mcpHttp"`
  ([la auditoría](../data-gateway/Security.md#audit)).

## Escrituras que esperan a una persona {#writes-that-wait-for-a-person}

<span id="escrituras-que-esperan-a-una-persona"></span>

!!! warning "Todavía no disponible"
    `mcp.approval: writes` está pensado para que toda escritura de un agente espere hasta que una persona con `approve`
    la acepte ([Seguridad](../data-gateway/Security.md#approvals)); el gateway todavía no tiene aprobaciones. Hoy los
    resguardos son los roles, `mcp.workWrites` y la vista previa de los comandos.
