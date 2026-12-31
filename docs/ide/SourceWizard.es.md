# Source nuevo, paso a paso {#new-source}

Un source de un esquema se agrega con un asistente: toma las entidades de la base de datos de un **producto que λORM
conoce** (Keycloak, Grafana, Odoo…), de **cualquier otra base de datos**, o de una **API REST** con su documento
OpenAPI. Eliges las entidades y sus propiedades, y ves lo que cambia en el `lambdaORM.yaml` antes de que se escriba nada.

El asistente **solo agrega**: lo que el esquema ya tiene queda como está. La base de datos solo se lee, y no se guarda
nada hasta **Aplicar**, en el último paso. Trabaja sobre un esquema que existe: para uno nuevo, créalo vacío
([Nuevo esquema](Administration.md#new-schema-remove-a-schema)) y agrégale sus sources.

Necesita data-gateway ≥ 9.38.0 y una credencial con `infrastructure.write` y `config.write`
([permisos](Administration.md)); el paso **Proyecto**, también `application.write` (sin él, el paso no se muestra).

## Abrirlo {#opening}

- Un source nuevo: el **+** de la [barra](index.md#the-bar) → **source**, o el **+** de **infrastructure → out →
  sources** en el [explorador](Explorer.md).
- Más entidades para un source que el esquema ya tiene: **Entidades desde una base de datos**, en la pestaña
  **Acciones** del [source](Sources.md#actions). Empieza en las entidades: el origen y la conexión son los del source.

Se abre en una pestaña, **Source nuevo**. Sus pasos son la línea de arriba: los hechos tienen un tilde, y un clic en uno
vuelve a él, conservando lo elegido. **Cancelar**, **Atrás** y **Siguiente** (**Aplicar** en el último) están a la
derecha. La pestaña no se guarda con el workspace: cerrarla, o recargar la página, descarta lo elegido.

![El origen de un source](images/ide-source-wizard-origin.png)

| Origen | Para | Sus pasos |
| --- | --- | --- |
| **Conocido** | la base de datos, la API o el servidor MCP de un producto que λORM conoce: sus entidades están listas, y no hay que conectar nada | Origen → Versión y base → Entidades y propiedades → Proyecto → Conexión → Revisión |
| **Desconocido** | cualquier otra base de datos, o una API REST con su documento OpenAPI (Swagger): sus entidades se leen de ahí | Origen → Motor → Conexión → Entidades → Propiedades → Revisión |

El enlace **completar su formulario**, debajo de ellos, abre el [formulario de un source](Sources.md) para lo demás: una
API sin ese documento (`Http`, `Grpc`, `Mcp`), o un source vacío.

## Un producto conocido {#known}

### 1. El producto {#known-product}

El catálogo tiene los 411 productos de [Productos conocidos](../schema/KnownSchemas.md), como **Tarjetas** o como
**Lista**, en páginas de 24, 48 o 96 (se recuerdan las dos elecciones). La búsqueda mira el nombre, la categoría y la
descripción de todos.

![El catálogo de productos conocidos](images/ide-source-wizard-catalog.png)

Cada uno dice su categoría, qué es, sus bases de datos, su versión, su licencia, su sitio y su repositorio. Un producto
puede estar más de una vez: `Keycloak` se lee de su base de datos, `Keycloak API` por su API REST, y uno con `MCP` en su
nombre por las tools de su servidor MCP. Sus entidades son distintas. **Mock** marca los que tienen datos de ejemplo, y
**Public**, [los que puede usar cualquiera](#known-public).

### 2. Versión y base {#known-version}

![La versión y la base de datos](images/ide-source-wizard-version.png)

| Campo | Qué es |
| --- | --- |
| **Versión** | la que tienes instalada: las tablas de un producto pueden cambiar de una versión a otra. Al principio, la más nueva |
| **Conectar a** | **Su base de datos** (o su API), o [**Mock**](#known-mock), sus datos de ejemplo |
| **Base de datos** | el motor en el que está instalado, con cuántas entidades tiene ahí |
| **Nombre del source** | el nombre que tendrá en el esquema |
| **Prefijo de sus entidades** | opcional: con qué empieza el nombre de cada entidad de este source (`Keycloak` → `KeycloakUsers`), para que ninguna se llame como una de otro source. **Usar Keycloak, el sugerido** lo completa. Las tablas conservan sus nombres |

#### Mock: sus datos de ejemplo {#known-mock}

Con **Mock (datos de ejemplo)**, el source no necesita ni el producto ni una conexión: es un SQLite con datos ficticios,
con las mismas entidades y las consultas de su proyecto. No hay paso de Conexión; **Aplicar** crea el archivo en la carpeta
de datos del esquema (`data/mock/keycloak-26.8.4.sqlite`) y el source queda listo para consultar. Es un archivo como
cualquier otro SQLite: lo que se escribe en él queda, y otro source del mismo producto y versión usa el mismo.

Se ofrece desde el gateway 9.39.0 y el IDE 1.39.0.

#### Public: con su conexión {#known-public}

Algunos son bases de datos, APIs o servidores MCP públicos que puede usar cualquiera, con sus propios datos: genomas
(Ensembl, UCSC), proteínas (UniProt), terremotos (USGS), indicadores de los países (World Bank), tipos de cambio
(Frankfurter)… **Fuentes públicas** muestra solo esos. Su paso **Conexión** ya viene completo con la que publica quien los
mantiene, así que el source se puede consultar apenas se aplica. Son servidores compartidos que solo se leen, algunos con
un límite de llamadas: acota cada consulta, y lee sus condiciones en su sitio.

### 3. Entidades y propiedades {#known-entities}

![Elegir las entidades](images/ide-source-wizard-entities.png)

- Marca las tablas que quieres tomar, o **Todas**. El filtro las encuentra por la tabla o por la entidad (`*` y `+` como
  en un [diagrama](Diagrams.md#in-a-diagram)), y **Solo las elegidas** muestra lo marcado.
- A la entidad se le puede dar otro nombre, en su caja. Desplegada (**▸**), una tabla muestra sus columnas: cada una se
  puede dejar fuera o recibir otro nombre. La clave primaria siempre va.
- **Se relacionan con tablas no elegidas**: una relación con una tabla que no se toma queda fuera. **Agregarlas** marca
  también esas tablas.
- Un nombre que el esquema ya tiene no se puede usar ([abajo](#names)).

### 4. Proyecto {#known-project}

Cada producto conocido trae un proyecto con consultas de ejemplo, todas de lectura. El gateway planifica cada una sobre
lo que elegiste: la que usa una entidad, una propiedad o una relación que quedó fuera no se puede marcar, y dice por qué.

![Las consultas del proyecto](images/ide-source-wizard-project.png)

Las marcadas se guardan como un proyecto de la [application](Application.md), en un archivo propio
(`projects/Keycloak.yaml`), y se llaman por su nombre (`keycloak.realms()`). Al principio no hay ninguna marcada: sin
ninguna, no se crea el proyecto.

### 5. Conexión {#known-connection}

**Dejar la conexión para después** está marcado al principio: el source se guarda **desconectado**, y el esquema se puede
modelar, planificar y revisar sin su base de datos. Así se muestra en el explorador y en su vista; ningún comando se
ejecuta sobre su base, ni ninguna consulta sobre sus entidades, hasta que se complete su pestaña **Conexión**
([Sources](Sources.md#the-connection)).

![Un source sin conexión](images/ide-source-disconnected.png)

Desmarcado, es el mismo formulario que [el de una base de datos desconocida](#unknown-connection).

!!! warning "Sobre la base de datos de un producto"
    Usa un usuario de la base de datos que **solo lea**, y no ejecutes `push`, `drop` ni `migrate` sobre ella: sus
    tablas son del producto. Da a los [roles](../schema/Roles.md) del esquema solo las entidades que necesitan: un
    producto también guarda contraseñas y tokens en sus tablas.

### 6. Revisión {#known-review}

![La revisión de lo que cambia](images/ide-source-wizard-review.png)

Lo que se va a escribir: las entidades, con cuántas propiedades tiene cada una; lo que queda fuera; las consultas del
proyecto; y el diff del `lambdaORM.yaml` (el resto del archivo, y sus comentarios, quedan). **Aplicar** lo escribe y
cierra la pestaña; el esquema se recarga con el source nuevo. Si el proyecto no se puede escribir, el source ya lo está, y
**Aplicar** vuelve a intentar solo el proyecto.

## Cualquier otra base de datos {#unknown}

### Motor {#unknown-engine}

![Los motores](images/ide-source-wizard-engine.png)

Los motores con los que se probó λORM, en tarjetas, en páginas de 20, 40 o 60. Cada uno dice qué es (relacional,
documentos, clave-valor, búsqueda, series temporales, observabilidad…), su **licencia** y de qué tipo es (código abierto;
código visible, con límites; comercial; un estándar abierto), y qué se toma de él. La búsqueda mira en todo eso.

| Dice | Qué hace el asistente |
| --- | --- |
| **Lee sus tablas** | los pasos de abajo: `PostgreSQL`, `MySQL`, `MariaDB`, `SqlServer`, `Oracle`, `SQLite`, `MongoDB`, `LibSQL`, `H2`, `CrateDB`, `Greenplum`, `TimescaleDB`, `GreptimeDB`, `FerretDB` |
| **Desde su documento** | [una API REST](#rest-api) |
| **Solo su source** | el motor no tiene tablas que se puedan leer (`Redis`, `Cassandra`, `Elasticsearch`, `Prometheus`…): de su conexión pasa a la revisión, y agrega el source con su mapping y su lugar en el stage. Sus entidades se escriben después, en el [esquema](Administration.md#forms) |

Un clic en una tarjeta la elige y sigue; **Elegir otro**, en el paso siguiente, vuelve. Se ofrece desde el gateway 9.42.0.

### Conexión {#unknown-connection}

![La conexión de un source nuevo](images/ide-source-wizard-connection.png)

El nombre del source, el **Prefijo de sus entidades**, opcional, y su conexión, con el
[formulario de su motor](Sources.md#the-connection): cada motor pide lo que necesita. **Probar** conecta y dice en
cuántos ms (en un motor sin tablas, que se llega a su servidor).

**La contraseña** (o el token, o la clave) nunca va al `lambdaORM.yaml`: se guarda en una variable del `.env` del
workspace, cuyo nombre dice el asistente (`ORM_BILLING_PASSWORD`). Cuando no se puede separar del resto (está dentro de
una URL, o en una cabecera), la conexión entera va a una variable (`ORM_BILLING_CNX`). Un campo también se puede tomar
de una variable que ya está, con su botón **${ }**.

### Entidades {#unknown-entities}

![Sus tablas](images/ide-source-wizard-tables.png)

Las tablas de la base de datos, para marcar, con la entidad que será cada una. **Prefijo de las tablas** se quita del
nombre de sus entidades (`cmn_regions` → `Regions`); **Prefijo de sus entidades** se le antepone. Cuando el esquema tiene
varios stages, se pide también el stage en el que va el source.

**Un nombre ya usado.** <span id="names"></span>Cuando el esquema ya tiene una entidad con ese nombre, el asistente dice
cuál y no sigue: dale un prefijo al source, u otro nombre a esa entidad.

![Un nombre que el esquema ya tiene](images/ide-source-wizard-collision.png)

### Propiedades {#unknown-properties}

![Sus columnas](images/ide-source-wizard-properties.png)

Las tablas elegidas están a la izquierda, y las columnas de una, a la derecha: cada columna se puede dejar fuera o recibir otro nombre, salvo la clave
primaria, que siempre va.

### Revisión {#unknown-review}

![Lo que cambia en el esquema](images/ide-source-wizard-changes.png)

Como [la de un producto conocido](#known-review). Una vez aplicado, las entidades se pueden consultar: la base de datos ya
tiene sus tablas, así que no hay que hacer push de nada.

## Una API REST {#rest-api}

Con el motor **REST API (OpenAPI)** (`Http`), las entidades vienen del documento OpenAPI de la API (OpenAPI 3.x, o
Swagger 2.0; JSON o YAML, hasta 10 MB): su URL, o un archivo con **Elegir un archivo**. A la API no se la llama.

![El documento OpenAPI de una API](images/ide-source-wizard-openapi.png)

- **Entidades:** cada `GET` que responde una lista (o una página con la lista adentro), con el `GET` de una por su clave.
  Un `GET` de un objeto sin clave es una entidad de una fila.
- **Propiedades:** los campos de la respuesta y los parámetros de la lista. Los objetos y listas de adentro son `json`.
- **Relaciones:** deducidas de los nombres (`customerId` → `Customers`), porque el documento no las dice. Revísalas.
- **Lo que la API no tiene** (escribir, leer por clave…) se anota en el mapping: una consulta que lo necesita falla con un
  error claro.
- El asistente avisa de las listas que vienen en páginas: una consulta lee una página, así que un `count` es de esa
  página.

La conexión tiene la **URL** de la API (puede quedar vacía cuando el documento la dice) y sus **cabeceras**. Las cabeceras
van con la URL del documento solo cuando está en el mismo servidor. Cómo se leen y se escriben las entidades de una API
está en [Una API REST como fuente](../schema/HttpSource.md).

## La regla del stage {#stage}

Los sources de un [stage](Administration.md#stages) deciden a dónde va cada entidad. Un source solo en su stage toma todo.
Con otros, el asistente escribe la regla del nuevo, `entity.in([...])` con sus entidades, antes del que toma el resto.
Cuando la regla de un source tiene otra forma, lo dice y te la deja a ti.

## Después {#afterwards}

- Las entidades y el mapping son elementos del esquema como cualquier otro: [edítalos](Administration.md#forms).
- Para quitar, o para traer más adelante lo que cambió en la base de datos, usa **pull** ([Sources](Sources.md#pull)).
- Las consultas nuevas están en el proyecto, en la [application](Application.md).
