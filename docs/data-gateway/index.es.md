# Data Gateway {#data-gateway}

![Data Gateway](images/overview.svg)

## Objetivo {#objective}

Dar a aplicaciones, agentes de IA y personas **acceso gobernado a los datos de esquemas de λORM a través de la red**,
mediante configuración, sin escribir un backend para ello.

Un esquema de λORM ya describe un dominio (sus entidades, relaciones y reglas) y dónde residen sus datos (una o varias
bases de datos de distintos motores). El Data Gateway publica ese esquema para que:

- una **aplicación** lo consulte y escriba a través de una API REST (o una conexión WebSocket), con las mismas consultas
  lambda que usaría en Node;
- un **agente de IA** explore el dominio y lo consulte a través de MCP, conociendo las entidades y el lenguaje;
- una **persona** explore los esquemas, lea cada entidad como un formulario, pruebe consultas y dibuje diagramas en su IDE;

y para que **quién puede hacer qué** se decida en un único lugar, igual para todos ellos: cada usuario tiene, en cada esquema, un
rol de una vista de λORM, que dice lo que lee y escribe, el gateway le agrega sus stages y acciones, y cada
cambio se audita.

## Alcance {#scope}

**Qué hace:**

- Sirve **uno o varios esquemas de λORM** por instancia, cada uno en una ruta (`/iot/v1`, `/iot/v2`, `/accounts`).
- Los expone mediante cuatro **transportes** de datos, cada uno solo cuando tiene un puerto: REST (`http`), MCP
  (`mcpHttp`, `mcpWebSocket`) y una API JSON-RPC sobre WebSocket (`webSocket`); y un quinto, `management`, para el IDE y
  la administración, que se mantiene en una red interna.
- Todas las operaciones de λORM: consultas (`execute`, `plan`, `metadata`, `model`, `parameters`, `constraints`), scripts
  (varias consultas en una transacción), ejecuciones encoladas (Kafka), el esquema y su modelo, y los stages (exportación,
  importación).
- **Autenticación** (API key, bearer token, basic, el JWT de un proveedor de identidad), de forma global, por transporte
  o por esquema, y **autorización** por usuario: sus [roles de las vistas de λORM](Security.md#roles) deciden
  entidades, filas y propiedades; el gateway agrega stages y acciones (`script`, `queue`, `stage.import`, …).
- **Administración** de los workspaces mediante `management`: esquemas creados, editados (como YAML o elemento por
  elemento) y eliminados, las variables de sus conexiones y los comandos de la CLI (`push`, `pull`, `import`, …) con una
  vista previa, con permisos propios; los esquemas se recargan sin reiniciar el gateway.
- **Aislamiento**: cada esquema se ejecuta en su propio worker, con su propio entorno y sus propias conexiones; si uno falla, no
  afecta a los demás.
- **Auditoría** de escrituras, **métricas** (Prometheus), **salud** (probes de Kubernetes), límites (tasa, concurrencia, tamaños,
  tiempo).
- Un **IDE** (una imagen propia, que llega al puerto `management` del gateway): explorador, formularios de entidades,
  pestañas de consultas con autocompletado, consultas guardadas y diagramas del dominio.

**Qué no hace:**

- No define el dominio ni migra las bases de datos: de eso se encargan el [esquema](../schema/SchemaDefinition.md) y la
  [CLI](../clients/Cli.md) (`push`, `pull`, …).
- No acepta SQL: solo consultas de λORM, traducidas para cada fuente.
- No reemplaza a tu proveedor de identidad: quien entra es un [usuario](Security.md#users) de su configuración (una
  clave, un password) o un token de tu proveedor de identidad ([JWT / OIDC](Security.md#jwt)), y lo que cada uno puede
  hacer, sus [roles](Security.md#roles).
- Sin la acción `workbench.write`, el IDE guarda lo que se guarda en cada navegador.

## Descripción {#description}

El Data Gateway es una aplicación Node publicada como la imagen Docker
[`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node). Lee **un único archivo de configuración**
(`data-gateway.config.yaml`) que indica dónde están los esquemas, cómo se exponen y quién puede usarlos; los esquemas
en sí permanecen en sus workspaces de λORM (`lambdaORM.yaml`).

![Arquitectura](images/architecture.svg)

Internamente, un **supervisor** arranca y vigila los workers. El **edge worker** escucha en los puertos de los transportes,
autentica cada petición y la envía, por un canal directo, al **worker del esquema**, que comprueba el
rol y sus acciones, ejecuta la operación con λORM contra sus bases de datos y la audita. Una consulta pesada en un esquema no
ralentiza a otro; un esquema cuya base de datos está caída responde `503` y se reintenta, mientras los demás siguen funcionando.

### Conceptos {#concepts}

| Concepto | Qué es |
| --- | --- |
| **Esquema** | un workspace de λORM (una carpeta con `lambdaORM.yaml`): dominio, fuentes, mappings, stages; servido en una ruta |
| **Ruta** | dónde se accede a un esquema: `/iot/v1/execute`, `/iot/v1/mcp`, `ws://host/iot/v1`; un único esquema puede estar en la raíz |
| **Transporte** | una vía de entrada, en su propio puerto: `http`, `mcpHttp`, `mcpWebSocket`, `webSocket`, y `management` (el del IDE) |
| **Usuario** | un nombre con sus **roles**, su contexto y sus claves o su password (o los claims de un token); el cliente envía su credencial en cada petición |
| **Rol** | en un esquema, un rol de una vista de λORM (`crm.company`): lo que lee y escribe; el gateway agrega sus stages y sus acciones (`script`, `queue`, `stage.import`, `domain.write`, …); la administración tiene roles propios (`roles`, `persist`, …) |
| **Stage** | un escenario de λORM de un esquema (qué fuentes contienen qué entidades); se elige con `options.stage` |
| **Worker** | donde se ejecuta un esquema: un hilo o un proceso propio; desde 8.2.0 varios (`runtime.workers`), cada petición al que tiene menos en curso |

### Una petición, paso a paso {#a-request-step-by-step}

1. Un cliente envía `POST /iot/v1/execute` con `X-Api-Key: …` y `{ "query": "Orders.filter(…)", "data": {…} }`.
2. El transporte `http` encuentra el usuario (`agent`, cuyo rol en `iot/v1` es `iot.reader`) y el esquema `iot/v1`.
3. El worker del esquema analiza la consulta: solo selecciona `Orders`, que su rol lee.
4. λORM la traduce para cada fuente del stage, la ejecuta y une los resultados.
5. La respuesta vuelve como JSON. Si hubiera escrito datos, su rol habría necesitado escribir `Orders`, y la operación
   habría dejado una línea de auditoría.

## En esta sección {#in-this-section}

- [Primeros pasos](GettingStarted.md): paso a paso, desde una carpeta vacía hasta la API REST, el IDE, MCP y WebSocket.
- [Configuración](Configuration.md): el archivo de configuración, los esquemas, el entorno, el runtime y todas las claves.
- [Transportes](Transports.md): los cinco transportes (cuatro de datos y `management`, el del IDE), sus rutas y opciones.
- [API REST](Rest.md): todos los métodos del transporte `http`, con ejemplos.
- [MCP](Mcp.md): las herramientas, los recursos y los transportes para agentes de IA.
- [API WebSocket](WebSocket.md): los métodos JSON-RPC y las notificaciones.
- [Seguridad](Security.md): autenticación, usuarios, roles y acciones, auditoría, límites y errores.
- [Administración](Admin.md): los workspaces editados desde el IDE, los comandos, la concurrencia.
- [UI](../ide/index.md): el IDE: conexiones, explorador, formularios de entidades, consultas, consultas guardadas y diagramas.
- [Clientes](../clients/index.md): Node, Go, Rust, C# y Java, [`dgw`](../clients/Cli.md) (la línea de comandos), y el documento OpenAPI.
- [Operaciones](Operations.md): Docker, Kubernetes, salud, métricas y logs.
- [Gateway en Rust](Rust.md): el mismo gateway sobre λORM escrito en Rust (experimental): qué sirve y qué todavía no.
- [Registro de cambios](CHANGELOG.md)
