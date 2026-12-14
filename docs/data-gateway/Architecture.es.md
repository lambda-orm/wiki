# Arquitectura

El Data Gateway es **un proceso escrito en Rust** que sirve varios esquemas. Cada esquema tiene su propio λORM; el
gateway pone a su alrededor los transportes, la seguridad y la administración.

![Dentro del Data Gateway: las capas del gateway (puertos y adaptadores), un λORM por esquema y sus componentes](images/internals.svg)

## Por dentro: Rust, puertos y adaptadores {#inside}

El Data Gateway y λORM están **escritos en Rust**: un binario (sobre `axum` y `tokio`), sin un runtime que instalar.

- **Arquitectura limpia, puertos y adaptadores.** El gateway y λORM se dividen igual: el **dominio** (la
  configuración, los usuarios y roles, el esquema, los tipos de consultas y sentencias), la **aplicación** (los casos
  de uso: ejecutar, stream, transacciones, scripts, la administración) y la **infraestructura** (los adaptadores: los
  transportes de entrada, las conexiones de salida). La aplicación solo habla con puertos: un transporte o una base de
  datos es un adaptador detrás de uno, y agregar uno no toca el resto.
- **SOLID.** Cada componente tiene una sola responsabilidad y depende de abstracciones, no de una base de datos ni de
  un transporte: un dialecto, un transporte o una credencial nuevos son una implementación nueva de un puerto, no un
  cambio de los que ya están.
- **Un λORM por esquema.** Cada esquema que sirve el gateway carga su propio λORM desde su workspace
  (`lambdaORM.yaml`), con sus propias variables y pools de conexiones: los esquemas están aislados entre sí y se
  recargan de a uno.
- **Los dialectos son configuración.** Cada dialecto es un archivo YAML que extiende el de su familia (SQL, NoSQL,
  Http): sus palabras reservadas, sus tipos, las plantillas de su DDL y DML, sus operadores y funciones. Una base nueva
  de una familia conocida es sobre todo un YAML nuevo; el adaptador de su conexión es el único código.
- **La consulta, paso a paso.** `expr3` parsea y tipa la lambda; λORM la planifica por fuente, escribe la sentencia de
  cada dialecto, las ejecuta (en paralelo cuando puede) y une los resultados en memoria.

## Los componentes {#components}

| Componente | Qué hace |
| --- | --- |
| `data-gateway` | el gateway: los transportes (REST, WebSocket, MCP, management), la seguridad, la administración, los esquemas que sirve |
| `lambdaorm` | el motor: el lenguaje de consultas, los planes, los dialectos, la ejecución y las conexiones a cada fuente |
| `lambdaorm-base` | el esquema (dominio, mapeo, fuentes, stages, vistas) y los tipos de consultas y sentencias |
| `expr3` | las expresiones: parsear, tipar y evaluar las lambdas |
| `typ3s` | los tipos de los datos: inferirlos, describirlos y validarlos |
| `h3lp` | valores dinámicos y utilidades que comparten los demás |

## Dos archivos de configuración {#configuration}

Lo que sirve el gateway lo dicen dos tipos de archivos YAML: **uno por esquema** (`lambdaORM.yaml`, qué son los datos y
dónde viven) y **uno del gateway** (`data-gateway.config.yaml`, cómo se exponen los esquemas y quién los usa). El
esquema no conoce al gateway: el mismo `lambdaORM.yaml` sirve en cualquier gateway.

### El esquema: `lambdaORM.yaml` {#schema-file}

Cada esquema es un workspace (una carpeta) con su `lambdaORM.yaml`, organizado como el código: **domain**,
**application** e **infrastructure**.

| Sección | Qué dice | Más |
| --- | --- | --- |
| `domain` | el modelo del negocio: entidades, sus propiedades, relaciones, claves, índices y restricciones; enums; entidades abstractas | [Domain](../schema/SchemaDefinition.md#domain) |
| `application` | los proyectos de la aplicación: consultas con nombre, scripts, listeners, tareas y funciones | [Application](../schema/SchemaDefinition-Application.md) |
| `infrastructure` | dónde y cómo se guardan los datos: mapeos, fuentes (con su dialecto y conexión), stages, vistas y sus roles, migraciones, outbox | [Infrastructure](../schema/SchemaDefinition.md#infrastructure) |

El dominio nunca nombra una base de datos: una consulta habla de `Orders`, y la infraestructura dice que, en este stage,
`Orders` es una tabla de PostgreSQL y `Customers` una colección de MongoDB.

### El gateway: `data-gateway.config.yaml` {#gateway-file}

Un archivo para todo el gateway: qué esquemas sirve y en qué ruta, por qué transportes, con qué usuarios y roles, y
sus límites.

| Sección | Qué dice |
| --- | --- |
| `orm` | los workspaces y los esquemas que sirve: `path` (su ruta), `workspace`, `env` (sus variables), los transportes y límites de cada uno |
| `transports` | los puertos: `http`, `webSocket`, `mcpHttp` y `management` (cada uno escucha solo si tiene puerto) |
| `authentication` | cómo prueba una petición quién es: API key, Bearer, Basic, JWT |
| `authorization` | los usuarios, sus claves o contraseñas y sus roles en cada esquema (roles de las vistas de λORM) |
| `scripts`, `transactions`, `mcp`, `server` | los límites de los scripts, las transacciones interactivas, MCP y las peticiones |
| `admin`, `state` | la administración (sesiones, qué puede escribir) y dónde guarda el gateway su estado |

El detalle y cada clave: [Configuración](Configuration.md) y [Seguridad](Security.md).
