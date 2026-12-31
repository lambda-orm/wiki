# Conexiones {#connections}

Una conexión es un gateway con el que trabaja el IDE: la dirección de su puerto `management` y una credencial. El IDE no
tiene login ni página de inicio: guarda sus conexiones, y la primera vez se abre en una **Nueva conexión**. Puede haber
varias conexiones abiertas a la vez, cada una un árbol del [explorador](Explorer.md): su **Administración** (lo que su credencial
puede administrar del gateway) y sus **Esquemas**, con sus pestañas una al lado de la otra.

Agrega una conexión por cada gateway y credencial que uses: uno local, el de un entorno de pruebas, el mismo gateway
con una credencial que solo lee y otra que administra.

## Una conexión nueva {#a-new-connection}

El **+** de la [barra](index.md#the-bar) → **Nueva conexión** abre una pestaña con sus pasos. Se puede volver a cualquiera, y la conexión se guarda en el último:

| Paso | Qué pide |
| --- | --- |
| **Gateway** | su nombre y la dirección de su `management` |
| **Acceso** | la credencial. **Probar** dice quién es: `Conectado como admin · data-gateway 9.52.2`, o por qué no pudo entrar |
| **Vault** | dónde [busca el gateway los valores de sus variables](../data-gateway/Configuration.md#vault) |
| **Repositorio de configuración** | dónde se [guarda su configuración](../data-gateway/Configuration.md#repository) |
| **Variables** | las que usan la configuración y los esquemas, dónde tiene su valor cada una, y las que no lo tienen |
| **Resumen** | todo lo anterior, con el estado de sus esquemas. **Agregar la conexión** la guarda y abre su página |

**Vault**, **Repositorio de configuración** y **Variables** son la configuración del gateway, no de la conexión: lo que se guarda en ellos queda en él.
Son para una credencial con la acción [`settings`](Administration.md#settings); sin ella, el asistente pasa del acceso al resumen y lo dice.

!!! note "Todavía no disponible"
    El vault y los tipos de repositorio distintos de git necesitan un gateway posterior al 9.52.2, que todavía no está publicado.

Los dos primeros pasos piden:

| Campo | Qué es |
| --- | --- |
| **Nombre** | cómo se muestra la conexión (`local`, `production`…) |
| **Protocolo** | `REST · http` o `REST · https` |
| **Dirección del management** | `host:puerto/ruta base` del `management` del gateway, **como lo alcanza el servidor del IDE**: `data-gateway:9090` para un IDE web en el mismo compose, `localhost:9090` para la aplicación de escritorio en la máquina del gateway |
| **Autenticación** | **API key** (su **Header**, por defecto `X-Api-Key`, y su **Clave**), **Token Bearer (JWT)** (su **Token**: una clave del gateway o el [token de un proveedor de identidad](../data-gateway/Security.md#jwt); cuando vence la conexión lo dice y pide uno nuevo), **Basic (usuario y contraseña)**, **OpenID Connect (iniciar sesión)** (su **Emisor**, **Client ID** y **Scopes**; ver abajo) o **Ninguna** |
| **Recordar la clave en este navegador** | se guarda con la conexión; si no, solo en esa pestaña del navegador, y se vuelve a pedir después de cerrarla |
| **Otras URLs de sus transportes** (plegado) | la **URL de REST**, la **URL del WebSocket** y la **URL del MCP**, solo cuando el IDE no los alcanza en los puertos que dice el gateway (un proxy adelante, otra red) |

**OpenID Connect (iniciar sesión)**: la página de la connection tiene **Iniciar sesión**, que abre el login del
proveedor de identidad (en el navegador, una ventana propia; en la app de escritorio, el navegador del sistema, que
vuelve a la app); el token queda en esa pestaña y se renueva antes de vencer; **Cerrar sesión** termina también la
sesión del proveedor. El proveedor necesita un cliente público con PKCE cuyas redirect URIs acepten el IDE
(`…/oidc-callback.html` del IDE, y `http://127.0.0.1:*` para la app de escritorio); el servidor del IDE lo alcanza, así
que su origen va en `DATA_GATEWAY_IDE_TARGETS` ([Despliegue](Deploying.md)).

**Mostrar** muestra la clave que se escribió. Una credencial que no puede entrar se puede agregar igual (**Agregarla sin probarla**), para un gateway que todavía no está levantado.

![Nueva conexión](images/ide-new-connection.png)

![El acceso de una conexión nueva](images/ide-connection-access.png)

![El vault de un gateway](images/ide-connection-vault.png)

![Las variables](images/ide-connection-variables.png)

![El resumen](images/ide-connection-summary.png)

La conexión queda en el navegador (en la aplicación de escritorio, en sus datos); sus esquemas, workspaces y lo que se
guarda en ellos están en el gateway.

## Su fila en el explorador {#its-row-in-the-explorer}

| Elemento | Qué hace |
| --- | --- |
| ▸ | pliega y despliega sus esquemas |
| su nombre y su dirección | abren su página |
| ⟳ **Actualizar** | vuelve a leer lo que cambió en otro lado: sus esquemas, sus dominios y lo guardado |
| ⚠ en lugar de su icono | algo para ver: el puntero encima dice qué |

Los problemas que indica, en rojo debajo de su nombre:

- **Falta su clave: abrí la conexión para ingresarla** — la clave no se recordó y se cerró la pestaña del navegador.
- **La credencial no es válida.**
- **El servidor del IDE no llega a la data-gateway** — su dirección, o su `management` no está expuesto; sigue el
  motivo (un destino no permitido: [Despliegue](Deploying.md#its-targets)).
- **La sesión terminó: …** — revocada ([abajo](#sessions)).
- **La sesión vence en 2 minutos: guardá lo que estés editando.**

## Su página {#its-page}

Un clic en su nombre abre **Conexión: nombre**:

- **El formulario** arriba, con **Guardar** (guardarla sin cambios la conecta de nuevo, después de una revocación) y
  **Quitar**, que pregunta antes y la quita solo del IDE: no se quita nada del gateway, y sus pestañas se cierran.
- **Quién soy acá** (`GET /admin/me`): el usuario de la credencial (y cómo entró), su contexto y sus **Roles de
  administración**; luego, por esquema, la **Vista.rol** con que trabaja (`crm.company`, *vista crm, rol company*, y sus
  otros roles ahí), el **Stage en uso**, sus **Stages** y sus **Acciones**. La vista.rol y el stage son los elegidos en
  la [pestaña del esquema](Administration.md#the-schema-tab) (si no, su primer rol, por nombre, y el primer stage de ese
  rol). Un rol que el gateway no tiene dice *desconocido: no da nada*.

## Su administración {#administration}

En el explorador, cada conexión tiene el nodo **Administración** sobre sus **Esquemas**, con lo que su credencial puede
administrar; lo que necesita un permiso que no tiene no se muestra:

```text
northwind  http://data-gateway:9090
├─ Administración
│  ├─ Settings                 sus pestañas, según sus permisos: Información · Config · Repositorio · Persistencia · Acciones
│  ├─ Seguridad                quién entra y qué puede hacer
│  │  ├─ Usuarios              (roles)        cada usuario un nodo
│  │  ├─ Roles                 (roles)        los roles de administración, cada uno un nodo
│  │  ├─ Roles por schema      (roles)        cada esquema: sus roles de λORM, con lo que el gateway les agrega
│  │  ├─ Permisos              (roles)        las acciones que hay, quién las tiene y las tools que muestran
│  │  ├─ Autenticación         (roles)        cómo se entra
│  │  ├─ Sesiones              quién está conectado
│  │  └─ Variables             (settings)     de dónde sale el valor de cada una
│  ├─ Storages                 (settings)     dónde guarda archivos, cada storage un nodo
│  ├─ Interfaces               cómo se usa desde afuera
│  │  ├─ Endpoints             HTTP · HTTP SSE · WebSocket · MCP HTTP
│  │  └─ IA
│  │     └─ MCP                Tools · Resources · Prompts
│  ├─ Observabilidad           (observability)   Métricas · Logs · Trazas (si el gateway lo tiene)
│  └─ Escrituras que esperan   (si el gateway lo tiene)
└─ Esquemas
   └─ northwind
```

Un clic en el nombre de un nodo con página la abre; su chevron lo despliega. Sus páginas trabajan con la
[barra](index.md#the-bar) como todo lo demás: **Editar**, **Guardar**, **Cancelar**, **Eliminar**, **Volver a la
configuración**, recargar, y la caja de búsqueda para filtrar una lista. **Nuevo usuario**, **Nueva API key**, **Nuevo rol
de administración** y **Nuevo rol en** un esquema están en el **+**.

Los usuarios, la autenticación y la autorización necesitan `roles` (y data-gateway ≥ 9.14); un cambio vale enseguida, y
nadie da un rol o una acción que no tiene. Lo que viene de la configuración del gateway y se cambia acá se guarda en su
estado y prevalece sobre la configuración; **Volver a la configuración** lo deshace. Cada página tiene **Sus cambios**:
quién cambió qué y cuándo. Ver [Seguridad](../data-gateway/Security.md).

### Usuarios {#users}

**Seguridad › Usuarios** lista los usuarios del gateway: **Usuario**, **Roles**, **Contraseña** y cuántas **API keys**,
y si cada uno es *de la configuración* o *de la administración*. Los marcados **De los agentes de IA (la gateway)**
(`agent-analyst`, `agent-developer`…) vienen con el gateway para los [agentes de IA](../ai/Roles.md), sin clave hasta
que se crea una. Cada usuario es un nodo propio:

![Los usuarios](images/ide-users.png)

- **Sus roles en cada schema**: por esquema, sus roles de λORM (`view.role`), o *sin rol: nada en este schema*. Al
  editar, cada esquema tiene una casilla por cada uno de sus roles de λORM, y por los comodines: `*` (todas las vistas y
  todos los roles del esquema, `default.owner` también) y `<view>.*` (todos los roles de esa vista). Con varios,
  trabaja con el primero por nombre salvo que elija otro en la pestaña del esquema.
- **Roles de administración**: una casilla por cada uno.
- **Contexto**: uno por línea, `variable: valor` (lo que leen los `readExp` y `writeExp` de sus roles).
- **Nueva contraseña** (o **Sin contraseña**), las **API keys** que conserva, y **Por qué (opcional)**.
- **Crear una key** (o **+** → **Nueva API key**, que pide el usuario): un nombre, y su valor, que se muestra una sola
  vez: cópialo.

Un token de un proveedor de identidad trae su usuario y sus roles en sus claims: su usuario no tiene que estar acá. Ver
[usuarios](../data-gateway/Security.md#users).

### Roles {#roles}

Lo que puede hacer cada uno está en tres nodos de **Seguridad**:

- **Roles**: los **Roles de administración**, un rol por fila y una acción del gateway por columna (`roles`,
  `observability`, `persist`, `schema.admin`, `session.admin`, `settings`). Cada rol es un nodo, con una casilla por
  acción. No dan nada en los datos de un esquema.
- **Roles por schema**: un nodo por esquema, con sus roles. Su página lista, por rol de λORM
  (`view.role`, o una vista para cada uno de sus roles sin entrada), lo que el gateway le agrega: sus **Stages**, sus
  **Acciones** y su **Máximo de filas**; `default` (`default.owner`) tiene todo y no se puede cambiar. Los **Roles de
  λORM sin entrada** trabajan en el stage del esquema, sin acciones; un clic en uno lo abre, y su **Editar** le da una
  entrada. La página de un rol: sus **Stages** (casillas; `todos los stages (*)`; ninguno: el stage del esquema), sus
  **Acciones** (una casilla cada una; el puntero encima de una dice qué permite:
  [los permisos de administración](Administration.md)), **Máximo de filas**, *Sus escrituras esperan que una persona
  las apruebe* y **Por qué (opcional)**. Lo que el rol lee y escribe está en el `lambdaORM.yaml` del esquema
  ([Roles](../schema/Roles.md)), y se edita en su view. Entre las acciones, `metadata.read` (data-gateway ≥ 9.11) deja
  al rol ver la metadata completa de una consulta en su [plan](Plan.md): las sources y los mappings que toca,
  las expresiones que leen y escriben cada campo y los filtros y máscaras de su view.
- **Permisos**: las acciones que hay, **De la gateway (roles de administración)**, cada una con lo que hace y los
  **Roles que la tienen**, y **De un schema (roles de un schema)**; al lado de cada una, las tools del MCP que muestra.
  Luego una tabla con todas las tools: su servidor, los permisos que la muestran, y qué más tiene que decir la
  configuración (✎ marca las que escriben).

### Autenticación {#access}

**Seguridad › Autenticación**: cómo se entra, como lo dice la configuración (`GET /admin/access`): por **Dónde** (*en
todo*, un transporte, un esquema) cada **Método** y su **Credencial** (los usuarios, o para `jwt` su emisor y los claims
de su usuario y sus roles) con su **Contexto**. Nunca un secreto: las keys y las contraseñas son de los usuarios.

### Persistencia {#persist}

La pestaña **Persistencia** de **Settings** (con `roles` o `persist`): dónde guarda el gateway su administración (las
sesiones, los roles, su observabilidad, las escrituras que esperan y los cambios de cada uno): su base o archivo, quién lo
lee y escribe, quién lo dice (*state.source de la configuración*, *por defecto: el SQLite del volumen*, *la
administración*), cada cuánto lo releen las réplicas, si es obligatorio y si se puede leer ahora.

- **Mapping:** el `lambdaORM.yaml` de la administración, en Monaco: las entidades, el mapping y el source del estado como
  los usa λORM. Con `persist` se puede editar su mapping (la tabla de cada entidad y sus columnas): **Guardar el
  mapping** copia el estado a las tablas nuevas y el gateway se reinicia.
- **Conexión** (con `persist`): **Ahora**, la base del momento, y **Otra base**: **Copiar el estado y mover** lo copia
  ahí con λORM y el gateway se reinicia con ella (las conexiones abiertas se reconectan); **Volver a la configuración**
  lo deshace. Ver [dónde se guarda el estado](../data-gateway/Admin.md#persist).

### Las tools de su MCP {#mcp}

**Interfaces › IA › MCP** muestra lo que un [agente de IA](../ai/index.md) recibe del gateway. Tiene un nodo por cada MCP: **Administración**, el del
`management`, y uno por esquema. Cada uno se despliega en su **Conexión** (sus URLs y la configuración de un cliente), **Tools**, **Resources** y **Prompts**. Son listas, como
grilla o como tarjetas (**Visualización**), que filtra la caja de búsqueda.

![Las tools de un MCP](images/ide-mcp-tools.png)

- **Tools:** cada una dice si lee, cambia o puede destruir. Abierta, tiene su **Definición** (sus esquemas de entrada y de
  salida), su **Request** (los argumentos, en YAML o JSON, con sus **Ejemplos** para partir de ellos) y su **Response**.
  **Ejecutar** la ejecuta, con tu credencial, cuando el request es lo que la tool espera.
- **Resources:** lo que un agente puede leer: el dominio, cada entidad, las guías y las páginas de la documentación.
  Abierto, su contenido; uno con parámetros los pide primero.
- **Prompts:** los del MCP de un esquema (`start`, `ask`, `from-sql`…). Con sus argumentos completos, **Obtener** muestra
  los mensajes como los recibe el agente.

![Una tool, ejecutada](images/ide-mcp-tool.png)

### Los endpoints {#tools}

**Interfaces › Endpoints**: dónde llega un cliente al gateway, una página por cada transporte (**HTTP**, **HTTP SSE**,
**WebSocket**, **MCP HTTP**, **MCP HTTP SSE**). El IDE los conoce por el gateway (`GET /transports` de su `management`), o por **Otras
URLs de sus transportes**; uno que no está expuesto lo dice.

![El endpoint de HTTP](images/ide-endpoint-http.png)

![El WebSocket, abierto en una pestaña](images/ide-endpoint-websocket.png)

![El MCP de un esquema, abierto en una pestaña](images/ide-endpoint-mcp.png)

- **Conexión:** su URL, cómo se autentica, los esquemas que puede usar esta credencial, y un ejemplo para copiar. En MCP,
  la configuración de un cliente.
- **Definición:** el documento OpenAPI de **HTTP** y de **HTTP SSE**, cada método con **Try it out**; el documento AsyncAPI de
  **WebSocket**: sus servidores, sus operaciones y los mensajes de cada una.
- **Abrir en el IDE** lo abre en una pestaña para probarlo, con la credencial de la conexión: Swagger de **HTTP** y de **HTTP SSE**, los métodos del
  **WebSocket**, y las tools, resources y prompts de **MCP HTTP** y de **MCP HTTP SSE**, cada uno por su propio transporte. El filtro, **Visualización**, **Ejecutar** y
  **Limpiar** son los de la barra.
- **Abrir en el navegador** abre la misma página [que sirve el gateway](../data-gateway/Transports.md#pages) en una pestaña del navegador. Necesita un gateway ≥ 9.52.0, y
  su [`publicUrl`](../data-gateway/Transports.md#pages) cuando el navegador no lo alcanza en el host de la conexión.

### Observabilidad {#observability}

!!! note "Todavía no disponible"
    El gateway todavía no deja leer ni cambiar la observabilidad desde la administración, así que sus páginas no están
    en el árbol (IDE ≥ 1.38.1; uno anterior las muestra y dicen `not implemented`). Las métricas, los logs y las trazas
    en sí funcionan: se configuran en el gateway, con las variables `OTEL_*` o su sección `observability`
    ([Operación](../data-gateway/Operations.md#opentelemetry)).

Con `observability`, tres páginas están pensadas para mostrar y cambiar lo que envía el gateway y a dónde: **Métricas**,
**Logs** y **Trazas**.

### Escrituras que esperan {#approvals}

!!! note "Todavía no disponible"
    El gateway todavía no tiene aprobaciones, así que esta página no está en el árbol (IDE ≥ 1.38.1).

Con `approve`, esta página está pensada para listar las [escrituras de agentes que esperan a una
persona](../data-gateway/Security.md#approvals), para **Aprobar** o **Rechazar** cada una.

### Sesiones {#sessions}

Conectarse inicia sesión en el `management` del gateway ([sesiones](../data-gateway/Transports.md#sessions)): el IDE
guarda el token en esa pestaña del navegador, y cada petición lo lleva, nunca la clave.

- Cuando la sesión **vence** (30 minutos sin actividad, o 12 horas) y la clave está a mano, el IDE abre otra por sí
  solo; sin ella, pide la clave.
- Cuando se **revoca**, el IDE dice quién la revocó y no vuelve por sí solo, aunque la clave esté recordada: guardar la
  conexión de nuevo la conecta.
- El IDE mantiene abierto el WebSocket de eventos del gateway: la sesión se muestra como *conectado* (un ● verde), y un
  esquema que cambia, o algo que guardó otra persona, se ve enseguida. Un cambio hecho por otra sesión (otra persona,
  otro IDE, la CLI a través del gateway) se anuncia debajo de la conexión, `modeler cambió Orders en /`, con
  **Actualizar**.

**Seguridad › Sesiones** muestra quién está conectado, en dos pestañas. Un interruptor deja solo las **Conectadas** o
**Todas**, y la caja de búsqueda filtra por usuario, cliente, dirección o actividad.

- **Mis sesiones (n):** las de tu credencial, con esta marcada (**esta**).
- **Por usuario (n)** (`session.admin`): las de todos, cada usuario con sus roles.

Para cada usuario, dos listas:

- **Sesiones:** las del IDE, cada una con su cliente, lo que está mirando (su esquema y su pestaña activa), su dirección,
  su última actividad y cuándo termina. **×** cierra una; el icono de la barra cierra todas las demás, y pregunta antes.
  Cerrar una de otro usuario la revoca.
- **Conexiones de clientes:** cada cliente que se conecta con su credencial (REST, WebSocket, MCP: también los
  [agentes de IA](../ai/Sessions.md)), con su transporte, su clave y lo último que llamó. No se pueden cerrar: traen su
  clave en cada petición; quita la clave para cortar uno.

![Sesiones](images/ide-connection-sessions.png)
