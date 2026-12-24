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

## El hexágono: el Data Gateway y λORM {#hexagon}

El gateway con un esquema de λORM es un hexágono: el dominio en el centro, la aplicación a su alrededor y la
infraestructura por fuera.
Todo lo que toca el exterior está en el borde, y las dependencias apuntan hacia dentro: el dominio no sabe quién
pregunta ni dónde están los datos.

![El Data Gateway como un hexágono: el dominio en el centro, la aplicación a su alrededor y, por fuera, la infraestructura: de entrada, los transportes, las vistas y los roles; de salida, los stages, los mapeos y las fuentes](images/position-hexagonal.svg)

- **Dominio.** Las [entidades](../schema/SchemaDefinition-Domain.md#domain), sus relaciones, enums y reglas. Una consulta solo
  nombra lo que hay aquí: `Orders`, `p.customer`, nunca una tabla ni una base de datos.
- **Aplicación.** Lo que se construye sobre el dominio, en [proyectos](../schema/SchemaDefinition-Application.md):
  consultas con nombre, scripts, listeners, tareas y funciones. Solo usa los nombres del dominio.
- **Infraestructura, de entrada.** Los transportes son los puertos del gateway. Detrás de ellos, toda petición cruza dos
  filtros del esquema: su [vista](../schema/Views.md) dice qué existe, y su [rol](../schema/Roles.md) qué puede hacer con
  ello y sobre qué filas.
- **Infraestructura, de salida.** El camino de cada entidad hacia sus datos: el
  [stage](../schema/SchemaDefinition-Infrastructure.md#stage) elige su fuente, el [mapeo](../schema/SchemaDefinition-Infrastructure.md#mapping) da su
  tabla y sus columnas, y la [fuente](../schema/SchemaDefinition-Infrastructure.md#source) es el puerto hacia una base de datos o una
  API, con su dialecto y su conexión.

Los transportes son del gateway (`data-gateway.config.yaml`); el resto, del esquema (`lambdaORM.yaml`). En ese archivo las
vistas, los roles, los stages, los mapeos y las fuentes están todos en `infrastructure`: *entrada* y *salida* son el
sentido en que los recorre una petición. Así, cada cambio queda en su lugar:

| Qué cambia | Qué se edita |
| --- | --- |
| Se renombra una tabla o una columna | el mapeo |
| Una entidad pasa a otra base de datos | la fuente y la regla del stage |
| Alguien debe ver menos, u otras filas | la vista o el rol |
| Los clientes usan otro protocolo | los transportes del gateway |

En ninguno de ellos cambia el dominio, y las consultas siguen igual. La excepción es una vista o un rol que oculta una
entidad o una propiedad: una consulta que la nombra falla.

## Una consulta, del cliente a las fuentes {#query}

El recorrido de una consulta por el hexágono. Un usuario con el rol `sales.clerk` pide los pedidos con su cliente, en un
stage que guarda los pedidos en SQL Server y los clientes en PostgreSQL:

```typescript
Orders.include(p => p.customer)
```

![Secuencia de una consulta: el cliente, el transporte, el gateway, λORM y las dos fuentes, en nueve pasos](images/query-sequence.svg)

1. El cliente envía la consulta y sus valores con su credencial. Por WebSocket o MCP el recorrido es el mismo.
2. El transporte encuentra el esquema de la ruta y autentica al usuario, cuyo rol allí es `sales.clerk`.
3. El gateway aplica lo que él agrega a ese rol: los [stages, las acciones y `maxRows`](Security.md#roles).
4. λORM compila la consulta **solo la primera vez**: parsea y tipa la lambda, la comprueba contra el dominio del rol,
   encuentra la fuente y la tabla de cada entidad, y escribe la sentencia de cada dialecto. Guarda el resultado
   [en una caché](../Performance.md#compiled-once).
5. Enlaza los valores, y el contexto de los filtros del rol, como parámetros: nunca dentro de la sentencia.
6. Lee los pedidos de su fuente.
7. Con las claves de esos pedidos lee sus clientes de la otra:
   [una sentencia por relación](../Performance.md#one-query-per-relation), nunca una por fila.
8. Pone cada cliente en su pedido, en memoria.
9. La respuesta vuelve por el mismo transporte: un árbol JSON, o NDJSON en streaming.

**Una escritura** (`insert`, `update`, `delete`…) hace el mismo recorrido, con estas diferencias:

- El rol necesita `write` sobre la entidad, y su [`writeExp`](../schema/Roles.md) dice qué filas puede escribir.
- Los [listeners](../schema/SchemaExample-Listener.md) de la escritura se ejecutan, por defecto, en su transacción: si
  uno falla, no se escribe nada.
- Varias escrituras van juntas en una [transacción](../usage/Transaction.md) o en un [script](../usage/Script.md). Con
  varias bases de datos el commit se hace fuente por fuente: no hay commit en dos fases.

Si el esquema tiene [listeners](../schema/SchemaDefinition-Application.md#listeners) para la entidad, se ejecutan antes y
después de la sentencia. Para ver los pasos de una consulta propia, pida su [plan](../queries/Metadata.md), que no la
ejecuta, o la [traza](Rest.md#trace) de su ejecución.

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
| `domain` | el modelo del negocio: entidades, sus propiedades, relaciones, claves, índices y restricciones; enums; entidades abstractas | [Domain](../schema/SchemaDefinition-Domain.md#domain) |
| `application` | los proyectos de la aplicación: consultas con nombre, scripts, listeners, tareas y funciones | [Application](../schema/SchemaDefinition-Application.md) |
| `infrastructure` | dónde y cómo se guardan los datos: mapeos, fuentes (con su dialecto y conexión), stages, vistas y sus roles, migraciones, outbox | [Infrastructure](../schema/SchemaDefinition-Infrastructure.md#infrastructure) |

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

## Conceptos {#concepts}

| Concepto | Qué es |
| --- | --- |
| **Esquema** | un workspace de λORM (una carpeta con `lambdaORM.yaml`): dominio, fuentes, mappings, stages, views; servido en una ruta |
| **Ruta** | dónde se llega a un esquema: `/iot/v1/execute`, `/iot/v1/mcp`, `ws://host/iot/v1`; un esquema único puede estar en la raíz |
| **Transporte** | una entrada, en su propio puerto: `http`, `mcpHttp`, `webSocket`, y `management` (la administración, para el IDE y `dgw`) |
| **Usuario** | un nombre con sus **roles** y sus claves o contraseña (o los claims de un token); el cliente envía su credencial en cada petición |
| **Rol** | en un esquema, un rol de una view de λORM (`shop.reader`): qué lee y qué escribe; el gateway le agrega sus acciones (`script`, `transaction`, `stage.import`, `ddl`, …) |
| **Stage** | un escenario de λORM de un esquema (qué fuentes guardan qué entidades); se elige con `options.stage` |

## Una petición, paso a paso {#a-request-step-by-step}

1. Un cliente envía `POST /iot/v1/execute` con `X-Api-Key: …` y `{ "query": "Orders.filter(…)", "data": {…} }`.
2. El transporte `http` encuentra al usuario (`agent`, cuyo rol en `iot/v1` es `iot.reader`) y el esquema `iot/v1`.
3. La consulta solo selecciona `Orders`, que su rol lee.
4. λORM la traduce para cada fuente del stage, la ejecuta y une los resultados.
5. La respuesta vuelve como JSON (o NDJSON, en streaming). Si hubiera escrito datos, su rol habría tenido que escribir
   `Orders`.

Lo que no hace: no acepta SQL, solo consultas de λORM, traducidas para cada fuente; y no reemplaza a tu proveedor de
identidad: un usuario es una clave o una contraseña de su configuración, o un token de tu proveedor
([JWT / OIDC](Security.md#jwt)).
