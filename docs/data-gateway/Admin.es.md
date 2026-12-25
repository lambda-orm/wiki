# Administración {#administration}

Con su puerto `management`, la gateway y su [UI](../ide/index.md) dejan de ser solo de lectura: los esquemas se **crean, editan y
eliminan** desde ellas, como YAML o elemento por elemento, lo guardado (consultas, scripts, diagramas) se comparte en
los workspaces, y los **comandos de la [CLI](../clients/cli/index.md)** corren desde la UI. Todo está en el volumen de la
gateway, un workspace por esquema; la gateway ve lo que cambia y lo sirve sin reiniciar.

Actívala donde las personas modelan los esquemas (desarrollo, un entorno compartido de modelado). En producción, cuando
los esquemas llegan listos en el volumen, deja `management` fuera: los transportes de datos funcionan igual, y nada
puede cambiar los esquemas ni la estructura de las bases a través de la gateway.

## Activarla {#turning-it-on}

```yaml
transports:
  management:
    port: 9090               # without a port, no administration (and no IDE)
admin:
  commandTimeoutMs: 600000   # how long a command may take
  maxFileBytes: 2MB          # the largest file that can be written
orm:
  schemas:
    - path: shop
      authorization:
        roles:                 # lo que el gateway agrega a los roles de λORM de shop
          shop.analyst: { actions: [ workbench.write ] }
          shop.modeler: { stages: [ '*' ], actions: [ config.*, domain.*, infrastructure.*, application.*, ddl, sourceCode.write, workbench.write ] }
authorization:
  roles:                       # los roles de la administración: lo que no es de un esquema
    admin: { actions: [ roles, observability, persist, schema.admin, session.admin ] }
  users:
    modeler: { roles: [ shop.shop.modeler ], keys: [ { name: modeler, value: $MODELER_KEY } ] }
    analyst: { roles: [ shop.shop.analyst ], keys: [ { name: analyst, value: $ANALYST_KEY } ] }
    ops:     { roles: [ admin, shop.default ], keys: [ { name: ops, value: $OPS_KEY } ] }
authentication:
  adapter: local
  type: apikey
```

La administración responde en `/admin` del [transporte `management`](Transports.md#management), con su
autenticación; `http` no la tiene. Sus acciones **nunca se dan por defecto**: un usuario las tiene solo cuando uno de
sus [roles](Security.md#roles) las da (`<schema>.default` tiene todas las de su esquema). Cada sección del
esquema tiene las suyas:

| Acción | Permite |
| --- | --- |
| `config.read` / `config.write` | el `lambdaORM.yaml` entero del workspace, su validación y su historial / reemplazarlo, `pull`, `introspect`, `incorporate`, el nombre y la descripción del esquema |
| `domain.read` / `domain.write` | sus entidades, abstracts y enums / cambiarlos |
| `infrastructure.read` / `infrastructure.write` | sus mappings, sources, stages, vistas y sus roles, las variables de sus conexiones, el outbox / cambiarlos |
| `application.read` / `application.write` | su sección `application` / cambiarla: sus [proyectos](#projects), sus elementos, los tests de sus funciones |
| `state.read` | los archivos de `data/` |
| `sourceCode.read` / `sourceCode.write` | los archivos de `src/` / generar ahí el código del dominio y eliminarlo |
| `workbench.write` | guardar consultas, scripts, diagramas y paneles en los workspaces, sin tocar el esquema |
| `ddl` | cambiar la estructura de las bases de un stage (`push`, `drop`, `migrate`) |
| `schema.admin` | crear y eliminar workspaces (un rol de la administración) |
| `session.admin` | ver todas las [sesiones](Transports.md#sessions) de `management` (quién está conectado) y revocarlas (un rol de la administración) |
| `roles` | los [usuarios y roles](#roles), y quién puede entrar (`/admin/access`, `/admin/scopes`) (un rol de la administración) |
| `observability` | la [observabilidad](#observability) del gateway (un rol de la administración) |
| `persist` | [dónde se guarda el estado](#persist) (un rol de la administración) |

Un `.write` da su `.read`; con algún `.read` se ve el esquema, y el `lambdaORM.yaml` entero solo con `config.read` (sin
él, las secciones que puede leer). Los nombres de la 5.0 (`schemaRead`, `schemaWrite`, `schemaAdmin`,
`workbenchWrite`, `build`, `sessionAdmin`) detienen el gateway, diciendo el nuevo ([Desde la 5.0](Security.md#from-5-0)).

Con `authentication: none` nadie administra, salvo con `admin.allowAnonymous: true` (solo desarrollo local).

## Workspaces en el volumen {#workspaces-in-the-volume}

Cada carpeta bajo `orm.workspacePath` con un `lambdaORM.yaml` es un esquema, y su ruta es su camino (`iot/v1`):

```text
/workspaces/iot/v1/
  lambdaORM.yaml     el esquema
  .env               las variables de sus conexiones
  workbench/         lo guardado: carpetas, *.query.yaml, *.script.yaml, *.diagram.yaml
  data/              exports
  src/domain/        el código de build (después de 4.0.0: src/<language>/domain/)
  orm_state/         el estado de λORM y el registro de cada comando
```

!!! note "Nota"
    Todavía no disponible: vigilar los workspaces. Un cambio hecho por la administración recarga su esquema enseguida;
    un archivo editado fuera del gateway se lee cuando el gateway arranca. Lo que sigue describe cómo está pensado.

Mientras la gateway corre (`orm.watch`, activo por defecto), los vigila:

- una carpeta con un `lambdaORM.yaml` que aparece es un **esquema nuevo**, servido en todos los transportes;
- un `lambdaORM.yaml` o `.env` cuyo contenido cambió **recarga su esquema blue-green**: la versión nueva arranca al
  lado de la actual, que sigue atendiendo hasta que la nueva está lista. Si la nueva no arranca (un YAML inválido),
  **sigue la última que arrancó**, y el estado del esquema dice por qué (`pending`);
- una carpeta que se va se lleva su esquema;
- los demás archivos (`workbench/`, `data/`) solo se notifican ([`workspace.changed`](WebSocket.md#notifications)).

Los eventos del sistema de archivos son el camino rápido; un recorrido cada `orm.watch.intervalMs` (5 s) ve lo que no
llega en algunos volúmenes montados. Lo que cambió se decide por el contenido, no por el evento. Un archivo también
se puede editar fuera de la gateway (un editor, `git pull`): pasa lo mismo.

## Concurrencia {#concurrency}

Dos personas, o una persona y un agente, no se pisan:

- cada lectura devuelve la **versión** de lo que leyó y cada escritura dice cuál cambia; otra versión es un `412` con
  lo que hay ahora, y la UI muestra las dos para elegir;
- un formulario cambia **un elemento** (una entidad, una propiedad, una source…): el cambio de otro a otro elemento no
  choca; al mismo elemento, el formulario muestra lo que tiene ahora;
- las escrituras a un workspace van de a una (un archivo de candado, también entre réplicas sobre el mismo volumen) y
  cada archivo se escribe atómico;
- los comandos corren de a uno por esquema.

## El esquema {#the-schema}

- **Como YAML:** el `lambdaORM.yaml` entero en un editor, validado mientras se escribe (cada error en su línea), con el
  autocompletado de las claves de cada lugar y de los valores conocidos (tipos, dialectos, entidades, enums,
  mappings), guardado con Ctrl+S.
- **Como formularios:** cada sección (entidades, enums, sources, mappings, stages) y cada elemento en un formulario;
  las propiedades, relaciones, índices y valores en tablas. **Renombrar** renombra también lo que nombra al elemento
  (relaciones, claves, índices, mappings, stages, views y sus roles); **Eliminar** primero muestra quién lo usa.
- **Una view con su archivo propio** ([`file`](../schema/Views.md#file)) se cambia como las demás: la gateway la escribe
  donde está. Su texto se lee y se escribe con `GET` / `PUT …/view-file?file=`.
- Lo que escribe la gateway conserva **los comentarios, el orden y el estilo** del archivo: solo es nuevo lo que cambió.
- Un esquema inválido no se escribe: la validación revisa el YAML, la forma, un nombre repetido en una lista, los
  tipos (uno que λORM no conoce es una advertencia) y λORM completando el esquema, sin conectar y sin ejecutar nada
  de él.

## Las conexiones {#the-connections}

Las variables que nombra un esquema (`connection: ${SHOP_CNX}`) se definen en el `.env` de su workspace desde la UI
(o la API), que muestra cuáles nombra el esquema, cuáles define el `.env` y las sources que las usan. **Un valor nunca
se muestra** una vez definido. Cambiarlas recarga el esquema. Una variable también puede venir de la configuración de
la gateway (`orm.schemas[].env`) o de su entorno, que prevalece sobre el `.env`.

## Un source desde una base de datos {#schema-wizard}

El [asistente de un source nuevo](../ide/SourceWizard.md) del IDE funciona sobre estas rutas. Cada una responde lo que
haría, y no escribe nada: el esquema se escribe después, como cualquier otro cambio.

| Método | Ruta | | Permiso |
| --- | --- | --- | --- |
| `GET` | `/admin/known-schemas` | los [productos conocidos](../schema/KnownSchemas.md), cada versión de uno por separado (`name`, `version`, `category`, `description`, `license`…; `dialects`, con `Mock` cuando tiene datos de ejemplo) | una sesión de `management` |
| `GET` | `/admin/known-schemas/{name}?version=` | uno: sus bases de datos, cada una con sus entidades, y `mock`, cuando tiene datos de ejemplo; sin `version`, la más nueva | una sesión de `management` |
| `POST` | `/admin/schema-wizard/structure` | las tablas de un source, con sus columnas: de su conexión, o de `known: { name, version?, dialect? }`, o de `openapi: { url }` o `{ text }` | `infrastructure.write` (un esquema nuevo, `schema.admin`) |
| `POST` | `/admin/schema-wizard/preview` | el `lambdaORM.yaml` con las tablas y columnas elegidas, su diff y sus advertencias | `config.write`, e `infrastructure.write` con una conexión nueva (un esquema nuevo, `schema.admin`) |
| `POST` | `/admin/schema-wizard/project` | las consultas de un producto conocido, cada una planificada sobre lo elegido, con por qué una no puede estar | como `preview` |
| `POST` | `/admin/workspaces/{schema}/known-mock` | crea los datos de ejemplo de `known: { name, version? }`: una SQLite en `data/mock` del workspace. Responde su `connection`, y `created: false` cuando ya estaba | `infrastructure.write` |

`structure` y `preview` toman el `schema` al que van y el `source` (`{ name, dialect?, connection? }`, con las
`variables` que usa), o `known` u `openapi`; `preview` también `stage`, `entities`, `columns`, `names`, `tablePrefix`
(se quita del nombre de las entidades) y `entityPrefix` (se antepone a ellos).

Con `known.dialect: "Mock"` son los datos de ejemplo del producto: `preview` escribe el source con la SQLite que crea
`known-mock`. Es la única de estas rutas que escribe algo, y se llama antes de escribir el esquema.

## Los comandos {#the-commands}

Los comandos de la [CLI](../clients/cli/index.md) corren en el worker del esquema, con sus conexiones, como **jobs** (de a uno
por esquema), desde las **Acciones** de un [esquema, un stage](../ide/Administration.md#the-schema-tab) o un
[source](../ide/Sources.md#actions) en el IDE:

| Comando | Antes de ejecutarlo, la UI muestra | Permiso |
| --- | --- | --- |
| `version` | — (las versiones de la gateway y del esquema) | `read` |
| `fetch` | — (compara las bases con el modelo) | `read` |
| `export` | — (se descarga, o se guarda en `data/`, lo que necesita `workbench.write`) | `stage.export` |
| `push` | las sentencias por source, y las que pueden perder datos (se ejecutan solo con `allowDestructive`) | `ddl` |
| `drop` | las sentencias; se vuelve a escribir el stage | `ddl` |
| `import` | las filas de cada entidad | `stage.import` |
| `pull` | el diff del `lambdaORM.yaml` | `config.write` |
| `introspect` | el diff y las filas de los datos | `config.write` |
| `incorporate` | el diff y las filas; después el esquema se recarga, `push` crea sus tablas y se importan las filas | `config.write`, `ddl`, `stage.import` |
| `build` | — (se escribe en `src/`, o se descarga como `.zip`) | `sourceCode.write` |
| `migrations` | — (el [historial de las migraciones](../schema/SchemaSynchronization-Migrations.md) del stage) | `read` |
| `migrate` | el deshacer de cada migración posterior a la `version`, y lo que de él puede perder datos | `ddl` |
| `seed` | los archivos del [seed](../schema/SchemaSynchronization-Seed.md) del stage | `stage.import` |
| `test` | — (los tests de las funciones y los scripts de los [proyectos](#projects); `{ functions? }`; con `queries: true`, también que cada consulta de los proyectos se pueda planificar en el stage, y responde `{ functions, queries }`) | `config.write` |

Un comando que cambia las bases o el esquema ejecuta **exactamente la vista previa que se mostró**, una vez, dentro de
10 minutos, y solo mientras el `lambdaORM.yaml` sea el mismo con que se hizo (si no, `409 PreviewRequiredError`); otro
comando del mismo esquema mientras uno corre responde `409 BusyError`. Cada job deja su registro en
`orm_state/jobs/`; `push`, `drop`, `import`, `migrate` y `seed` se [auditan](Security.md#audit). Un `push` o un
`migrate` cuya vista previa lista cambios que pueden perder datos (un tipo más estrecho, una longitud más corta) los
ejecuta solo con `"allowDestructive": true`; sin él el job falla con `DestructiveChangeError`. `admin.commandTimeoutMs`
(10 minutos) limita cuánto puede tardar uno.

Por la API, un comando es una vista previa y después un job:

```sh
S="X-Data-Gateway-Session: $TOKEN"
curl -X POST http://data-gateway:9090/admin/workspaces/~/commands/push/preview -H "$S" -H "Content-Type: application/json" -d '{"stage": "default"}'
# {"previewId":"…","stage":"default","sentences":[…],"expiresAt":"…"}
curl -X POST http://data-gateway:9090/admin/workspaces/~/commands/push -H "$S" -H "Content-Type: application/json" -d '{"stage": "default", "previewId": "…"}'
# 202 {"id":"…","command":"push","status":"running",…}
curl http://data-gateway:9090/admin/workspaces/~/jobs/<id> -H "$S"
```

## Los proyectos de la aplicación {#projects}

La [aplicación](../schema/SchemaDefinition-Application.md) de un esquema está hecha de proyectos, cada uno en su propio
archivo junto al `lambdaORM.yaml` (`projects/northwind.yaml`). Un cambio en el archivo de un proyecto hecho por la
administración recarga su esquema.

- **Su archivo:** `GET` / `PUT /admin/workspaces/{route}/projects/{name}`, por el nombre del proyecto, y
  `…/project-file?file=projects/northwind.yaml`, por su ruta como la dice `application.projects[].file` (solo un
  archivo que el `lambdaORM.yaml` declara): su texto y su versión (`If-Match`; `412` con el texto actual, `428` sin
  él), revisado como λORM revisa un proyecto (`422` con sus problemas). `GET …/projects` los lista. Con `config.read` /
  `config.write`.
- **Un proyecto nuevo:** `POST …/projects` `{ name, file?, description? }` escribe su archivo (`projects/<name>.yaml`
  por defecto) y su referencia en `application.projects`; `409` si el proyecto o el archivo ya están.
- **Un elemento:** `POST …/project-elements` `{ project, folders?, element }` agrega una carpeta, una consulta, un
  script, un listener, una tarea o una función a un proyecto o a una carpeta suya (`409` si su nombre está en el
  proyecto); `PUT` `{ project, folders?, element, expected? }` reemplaza uno si sigue siendo el leído (`412` con el
  actual si no), con su nombre y su tipo. Los comentarios del archivo se conservan.
- **Renombrado**: `POST …/project-elements/rename` `{ project, folders?, name, to, expected? }`. Una
  consulta, un script o una función cambia también el nombre de su firma (su namespace queda) y las llamadas de sus
  propios tests; lo que otros elementos llaman por el nombre anterior no cambia. `412` si cambió desde que se leyó,
  `409` si `to` ya está en el proyecto. Responde `{ project, file, version, element, called?, tests? }`.
- **Eliminado**: `DELETE …/project-elements` `{ project, folders?, name, expected? }` (una carpeta con lo que
  tiene; `412` como arriba).
- Agregar, cambiar, renombrar y eliminar necesitan `application.write`.

**Una función o un script se guarda solo si pasan sus tests.** El archivo se escribe, el esquema recarga con él y sus
tests corren por el nombre que dice su firma, `[namespace.]name` (una función en 3xpr y en un source de cada dialecto
del primer stage; un script en una transacción que se deshace); la respuesta trae sus resultados en `tests`. Si el
esquema no inicia o un test falla, el archivo vuelve a como estaba y la respuesta es `422`: `FunctionTestsError` con
`details.tests`, o `SchemaStartError`. Un renombrado se revisa igual (los tests por el nombre nuevo), una eliminación
solo por si el esquema inicia.

**Los tests:** `POST …/function-tests` `{ functions?, stage? }` corre los tests de las funciones y los scripts de los
proyectos (por nombre, `Crm.fullName`, por namespace o por proyecto; todos si no se dice ninguno) con `executeTests`
de λORM en el worker del esquema, y responde sus resultados por dialecto. λORM los guarda: una función o un script
queda bloqueado hasta que pasan sus tests (`application.write`). El comando `test` los corre como un job.

```sh
S="X-Data-Gateway-Session: $TOKEN"
curl -X POST http://data-gateway:9090/admin/workspaces/~/project-elements/rename -H "$S" -H "Content-Type: application/json" \
  -d '{"project": "Northwind", "name": "customersOf", "to": "customersByCountry"}'
# {"project":"Northwind","file":"projects/northwind.yaml","version":"…","element":"customersByCountry","called":"Northwind.customersByCountry"}
curl -X POST http://data-gateway:9090/admin/workspaces/~/function-tests -H "$S" -H "Content-Type: application/json" \
  -d '{"functions": ["Crm.fullName"]}'
```

Los scripts de los proyectos se guardan y se prueban, pero REST, WebSocket y MCP todavía no los sirven; las consultas
son las [consultas con nombre](Rest.md#named-queries).

## Lo guardado {#workbench}

Con `workbench.write`, las carpetas, consultas, scripts, diagramas y paneles del explorador se guardan en `workbench/`
de cada workspace, un archivo por elemento, y los ve todo el que tiene acceso al esquema (se pueden versionar con git
junto al esquema). Sin él, quedan en el navegador. Un archivo escrito a mano también es un elemento; uno que no es
YAML válido se muestra como tal y nunca se pisa. Un workspace nuevo tiene su `workbench/`.

| Método | Ruta | |
| --- | --- | --- |
| `GET` | `/admin/workbench` | lo guardado en cada workspace que ve la credencial, cada elemento con su versión |
| `PUT` | `/admin/workbench` | elementos guardados, movidos o renombrados, cada uno con la versión con que se leyó (`412` si cambió desde entonces) |
| `POST` | `/admin/workbench/remove` | elementos eliminados, con sus versiones |

Las escrituras toman el lock del workspace (`.lambdaorm.lock`), así que dos escrituras a un mismo workspace van de a
una.

## Los stages y sus sources {#stages-and-their-sources}

En un stage, cada source tiene una `condition`, una expresión que decide qué sentencias van a ella (el primer source
cuya condición es verdadera; uno último sin condición toma el resto). El IDE la escribe con sugerencias y la gateway la
verifica mientras se escribe (`/admin/expressions/check`): una condición que no parsea es un error del esquema, una
variable que no es de una sentencia (`entity`, `action`, `category`, `type`, `read`, `write`, `dml`, `ddl`), una
advertencia.

## Los archivos y dónde estaba cada uno {#files-and-where-each-one-was}

- Los archivos de `data/` y `src/` se pueden listar y leer (`/admin/workspaces/{route}/files`), nunca el `.env`,
  `orm_state/` ni un archivo oculto.
- Dónde estaba el IDE de cada credencial (sus pestañas y sus borradores, lo desplegado) lo guarda la gateway en su
  [estado](Configuration.md#state) (`GET` / `PUT /admin/session`; `{ "state": null }` lo olvida): el SQLite del
  volumen, o el `state.source` que comparten todas las réplicas. Sobrevive a un reinicio, y un refresco u otro
  navegador empieza ahí. Sin un estado, se guarda en memoria.
- Escribir archivos de `data/` y `src/` desde la administración, y descargarlos como zip (`files.zip`), todavía no está
  disponible.

## El historial de un esquema {#history}

Cada cambio hecho por la administración (el `lambdaORM.yaml` entero, un elemento de él, el `.env`, el archivo de un
proyecto, un proyecto nuevo, un elemento de un proyecto) es un evento `schema.change` en `<paths.logs>/changes.jsonl`
del workspace: quién lo hizo, el destino, el elemento antes y después, su JSON Patch y las versiones. Un valor del
`.env` nunca se escribe.

```sh
curl "http://data-gateway:9090/admin/workspaces/~/history?target=domain/entities&limit=20" -H "X-Data-Gateway-Session: $TOKEN"
```

`GET /admin/workspaces/{route}/history` lo lee, lo más nuevo primero: `since` (una hora ISO), `target` (con qué
empieza, `domain/entities/Orders`), `kind`, `limit` (50 por defecto, 500 como máximo) y `cursor` (la página
siguiente). Necesita `config.read`.

## Migraciones, seed y ruteo {#since-4-1-0}

También desde la administración: los comandos `migrations`, `migrate` y `seed`, y los cambios que pueden perder datos en
`push` (arriba); el [historial de un esquema](#history); el **ruteo de un stage** (`…/stages/{stage}/routing`: cada
source con su condición y las entidades que toma, y las que ningún source toma), y `build` por lenguaje
(`src/<language>/domain/`), con solo el modelo o solo los repositorios, y un código generado descargado como zip o
eliminado.

## Eventos del outbox {#since-4-2-0}

!!! note "Nota"
    Todavía no disponible: estas rutas responden `501`.

Los eventos del [outbox](Changes.md#retries-and-dead-events) de un schema: `GET /admin/workspaces/{route}/outbox?status=dead`
lista los que fallaron demasiadas veces, con su error (`infrastructure.read`), y
`POST …/outbox/{id}/retry` devuelve uno a pendiente (`infrastructure.read` y `ddl`).

## Escrituras que esperan a una persona {#since-4-3-0}

!!! note "Nota"
    Todavía no disponible: estas rutas responden `501`.

Las [escrituras que esperan a una persona](Security.md#approvals): `GET /admin/workspaces/{route}/approvals?status=pending`
las lista, cada una con quién la pidió, su consulta o script, sus datos y las sentencias que correría; `POST
…/approvals/{id}/approve` la corre como quien la pidió, `…/reject { reason }` la descarta. Las dos necesitan `approve`,
y nunca por quien la pidió.

## Usuarios y roles {#roles}

<span id="since-4-4-0"></span>Con la acción `roles`, todo lo de la [autorización](Security.md#users) se cambia desde la administración: los
usuarios, los roles de la administración y lo que el gateway agrega a los roles de λORM de cada esquema, también los del
YAML. Los roles de λORM mismos se cambian en el `lambdaORM.yaml` (`infrastructure.write`).

| Método | Ruta | |
| --- | --- | --- |
| `GET` / `PUT` / `DELETE` | `/admin/users[/{name}]` | los usuarios / uno agregado o cambiado (`{ config: { roles, context, password, keys }, reason? }`) / eliminado |
| `POST` | `/admin/users/{name}/keys` | `{ name }`: una clave nueva del usuario, mostrada una vez |
| `GET` / `PUT` / `DELETE` | `/admin/roles[/{name}]` | los roles de la administración (`{ config: { actions } }`) |
| `GET` / `PUT` / `DELETE` | `/admin/schemas/{path}/roles[/{name}]` | lo que el gateway agrega a un rol de λORM de un esquema (`{ config: { stages, actions, maxRows, approval } }`); el nombre es el `view.role` o la vista (`crm.company`), el path en un segmento (`iot%2Fv1`, `~` la raíz) |
| `POST` | `…/{name}/revert` | un usuario o un rol de vuelta a lo que dice el YAML |
| `GET` | `/admin/changes` | quién cambió qué, cuándo, antes y después |
| `GET` | `/admin/scopes` | los roles de λORM (`view.role`), los stages y las entidades de cada esquema servido |
| `GET` | `/admin/state` | dónde guarda el gateway su [estado](#persist) (`roles` o `persist`) |

- Un `PUT` de un usuario: un `password` nuevo (se guarda su hash; sin él, el que tenía), `keys` los nombres de las que
  conserva. Los passwords y las claves se guardan como hashes; una clave se muestra solo una vez, al crearse
  (`dgk_…`).
- Lo que viene del YAML y se cambia desde la administración se guarda en el
  [estado del gateway](Configuration.md#state) (la tabla `dg_access_items`) y prevalece sobre el YAML, también al
  reiniciar; lo eliminado sigue eliminado aunque el YAML lo tenga. `revert` vuelve al YAML.
- Nadie se da un rol o una acción que no tiene (`403`), y algún rol de la administración conserva siempre la acción
  `roles`.
- Cada cambio va a `/admin/changes` con quién, cuándo, antes, después y su motivo (nunca un password ni una clave), y
  llega a las réplicas: cada una los vuelve a leer cuando cambian (dentro de `state.refresh`, 30 s por defecto). Una sesión de `management` toma los roles de su usuario en
  cada petición: un cambio vale enseguida, y un usuario eliminado pierde sus sesiones.
- Quien crea un workspace conserva su `<schema>.default`.

## Quién entra {#access}

- **`GET /admin/me`** (cualquier credencial, sobre sí misma): su usuario, cómo entró, sus roles de la administración y,
  por esquema, su rol de λORM con sus stages, lo que lee y escribe por entidad y sus acciones. La página de una
  conexión del [IDE](../ide/Connections.md) lo muestra.
- **`GET /admin/access`** (acción `roles`): cómo se puede entrar, como lo dice la configuración: los métodos de
  autenticación de cada nivel (global, transporte, esquema), el emisor y los claims de un método `jwt`, y las acciones
  de cada tipo de rol. **Nunca un secreto.**

## La observabilidad {#observability}

!!! note "Nota"
    Todavía no disponible: estas rutas responden `501`.

Con el permiso `observability`: `GET /admin/observability` da la
[observabilidad](Configuration.md#observability) vigente y de dónde viene; `PUT /admin/observability` `{ config,
reason }` reemplaza secciones enteras (`exporter`, `traces`, `metrics`, `logs`, `explore`), revisadas como el YAML (el
exporter nunca lleva headers: van en `OTEL_EXPORTER_OTLP_HEADERS`); `DELETE` vuelve al YAML.

- Se guarda en el estado del gateway, sobre el YAML, con quién la cambió y por qué.
- **Se aplica enseguida:** el edge se reinicia y los workers de los esquemas cuyo SDK cambia se recargan blue-green (las
  peticiones en curso terminan en el viejo), en todas las réplicas.

## Dónde se guarda el estado {#persist}

!!! note "Nota"
    `GET /admin/state` funciona. Cambiar dónde se guarda el estado (`/admin/persist`) todavía no está disponible: esas
    rutas responden `501`.

`GET /admin/state` (permiso `roles` o `persist`) dice dónde guarda el gateway su
[estado](Configuration.md#state) (el SQLite del volumen, una base por λORM, memoria), cómo se lee, cada cuánto lo releen
las réplicas, si se puede leer ahora, y el `lambdaORM.yaml` de su esquema de sistema; la conexión sin sus secretos. Con
el permiso `persist` se cambia:

- `PUT /admin/persist/connection` `{ dialect, connection, reason }`: otra base (`SQLite`, `PostgreSQL`, `MySQL`,
  `MariaDB`, `SqlServer`, `Oracle`; la conexión puede nombrar variables, `$STATE_DB`).
- `PUT /admin/persist/schema` `{ text, reason }`: el `lambdaORM.yaml` del estado editado, del que solo cambia el mapping
  (la tabla de cada entidad y sus columnas).
- `DELETE /admin/persist`: volver a `state` del YAML.
- Se guarda en `.data-gateway/persist.yaml` del volumen (necesita `orm.workspacePath`), que reemplaza `state.source` y
  `state.mapping` del YAML al arrancar.
- **El estado se copia con λORM:** `push` de las tablas en el lugar nuevo, `export` del actual e `import` en el nuevo.
  Una base nueva que ya tiene estado se rechaza (`409`); un SQLite que tenía uno se guarda aparte (`.bak-<hora>`); si la
  copia falla, nada cambia. Después el gateway reinicia su edge y recarga los esquemas con la fuente nueva; las sesiones
  siguen (se copiaron) y las tablas viejas no se borran.

## Por MCP {#over-mcp}

Un agente trabaja un esquema con las tools de su MCP: lee y evalúa el modelo, lo cambia (`model_patch`), guarda en
el workbench y corre los comandos con vista previa (`command_preview`, `command_run`), con los permisos de su rol; las
tools que escriben solo con `mcp.workWrites: true`. Management tiene su propio MCP, `POST /admin/mcp`, con las tools
`admin_*` (las que escriben con `mcp.adminWrites: true`). Ver [Agentes de IA](../ai/Tools.md).

## La API {#the-api}

Las rutas REST están en la [API REST](Rest.md#administration); un workspace se nombra por su ruta en un segmento de la
URL (`iot%2Fv1`).
