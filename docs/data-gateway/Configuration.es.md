# Configuración {#configuration}

Todo lo que hace el gateway lo decide **un único archivo YAML**, montado en el contenedor y nunca incluido en la imagen:
qué esquemas sirve y en qué rutas, qué transportes abre, quién puede usarlos y con qué límites. Esta página explica cada
parte y termina con la [referencia](#reference) de cada clave; la guía [Primeros pasos](GettingStarted.md) tiene un archivo
pequeño completo.

- Ruta: `DATA_GATEWAY_CONFIG_PATH` (por defecto `/config/data-gateway.config.yaml`). Es **obligatorio**: sin él el
  gateway registra el error y termina con código 1. Un valor inválido (un puerto que no es un número, una acción o una
  herramienta desconocidas) también detiene el arranque, con la lista de problemas; una sección o clave desconocida se
  avisa y se ignora.
- `$VAR` y `${VAR}` se reemplazan por variables de entorno en cualquier parte del archivo, también dentro de un texto
  (`"${HOST}:${PORT}"`). Una variable que no está definida cuenta como **no establecida**: un transporte cuyo `port: $VAR` no está
  definido no se expone; una clave o un password de un usuario cuyo valor no está definido detiene el arranque.
- Los esquemas de λORM (`lambdaORM.yaml`, fuentes, mappings, stages, cola) permanecen en sus workspaces. El archivo del gateway
  indica dónde están, cómo se accede a cada uno y cómo se expone.

## Transportes y puertos {#transports-and-ports}

Un transporte se expone **solo cuando tiene un puerto**. No hay puertos por defecto, ni en el código ni en la imagen:

| `transports.<name>` | Resultado |
| --- | --- |
| ausente | no se expone |
| presente sin `port`, o `port: $VAR` con la variable no definida | no se expone (se registra: `mcpHttp not exposed: no port configured`) |
| `port` que no es un entero entre 1 y 65535 | error de configuración: el gateway no arranca |
| dos transportes en el mismo `host:port` | error de configuración |
| ningún transporte expuesto | error de configuración |

Así, el mismo archivo puede exponer MCP solo donde `DATA_GATEWAY_MCP_PORT` está definida. Los transportes se describen en
[Transportes](Transports.md).

## Esquemas {#schemas}

Un **esquema** es un workspace de λORM (una carpeta con `lambdaORM.yaml`) servido en una **ruta** (`iot/v1`). Se declaran
de dos formas, que se pueden combinar.

**Descubiertos (`orm.workspacePath`).** La carpeta se recorre al arrancar: cada carpeta con un `lambdaORM.yaml` es un esquema
y su ruta relativa es su ruta. Por debajo de un esquema el recorrido se detiene (un workspace tiene sus propias carpetas).

```
/workspace                          (orm.workspacePath)
├── iot/
│   ├── v1/lambdaORM.yaml    →  schema "iot/v1"       →  /iot/v1/...
│   └── v2/lambdaORM.yaml    →  schema "iot/v2"       →  /iot/v2/...
└── accounts/
    └── v1/lambdaORM.yaml    →  schema "accounts/v1"  →  /accounts/v1/...
```

**Declarados (`orm.schemas[]` con `workspace`).** La ruta no depende de dónde está la carpeta: un volumen por
esquema, o una instancia que sirve solo algunos esquemas.

```yaml
orm:
  workspacePath: /workspace
  schemas:
    - path: accounts/v1
      workspace: /mnt/accounts          # a folder with lambdaORM.yaml, or the file itself
```

**Ajustados.** Una entrada de `orm.schemas[]` sin `workspace` ajusta un esquema descubierto (su `path` debe coincidir con uno).
Lo que un esquema puede ajustar:

| Clave de un esquema | Efecto | Si no se establece |
| --- | --- | --- |
| `transports` | los transportes que lo exponen; en los demás sus rutas no existen (`404`) | todos los transportes expuestos |
| `authentication` | reemplaza la autenticación (cómo entra un usuario) para este esquema, en todos sus transportes | la del transporte, si no la global |
| `authorization` (6.0.0) | `roles`: lo que el gateway agrega a sus [roles de λORM](Security.md#roles) (`stages`, `actions`, `maxRows`, `approval`); `context`: las [claves del contexto](Security.md#context) que elige el cliente | ninguna acción, el stage del esquema; ninguna clave |
| `env` | las variables que recibe su worker (véase abajo) | su `.env` y las variables base |
| `scripts` | `enabled` y los límites de los scripts | `scripts` |
| `mcp.maxRows`, `mcp.tools` | límite de filas y herramientas de su servidor MCP | `mcp` |
| `server.timeout`, `server.maxConcurrent`, `server.maxStreams`, `server.maxResponseBytes` | timeout, operaciones simultáneas, lecturas en streaming a la vez y tamaño de respuesta | `server` |
| `cache`, `outbox` (4.2.0) | el [caché](#cache) de sus lecturas; a dónde va su [outbox](Changes.md#the-outbox) | `cache`, `outbox` |
| `runtime.mode`, `runtime.maxMemoryMb`, `runtime.checkConnections`, `runtime.workers` (8.2.0) | `thread` / `process`, memoria de su worker, si sus conexiones se comprueban al arrancar, cuántos workers tiene | `runtime` |

Siempre gana el más específico, que **reemplaza** a los demás: esquema → transporte → global.

**Reglas:**

- Al menos uno de `orm.workspacePath` o un `orm.schemas[]` con `workspace`. Con `orm.watch` (por defecto) un volumen
  vacío arranca y espera su primer esquema, y un ajuste de un esquema que todavía no está se avisa y se aplica cuando
  aparece; sin él, tiene que encontrarse al menos un esquema.
- Dos esquemas con la misma ruta, o una ruta que es prefijo de otra (`iot` e `iot/v1`), son un error.
- Cada segmento de una ruta: `[a-zA-Z0-9_.-]`, y ninguno de los nombres reservados: `health`, `ping`, `metrics`, `version`,
  `schemas`, `mcp`, `sse`, `messages`, `status`, `doc`, `api-docs`, `swagger`, `asyncapi`, `ui`, `whoami`, `typings`, `admin`.
- **Un esquema en la raíz:** si el propio `workspacePath` tiene un `lambdaORM.yaml` (o un esquema declarado usa `path: ""`),
  se sirve en la raíz (`/execute`). Solo cuando es el único esquema.
- **Recarga en caliente** (`orm.watch`, activo por defecto): una carpeta nueva con un `lambdaORM.yaml` es un esquema
  nuevo, un `lambdaORM.yaml` o `.env` cambiado recarga su esquema blue-green (sigue la última versión que arrancó si la
  nueva no arranca), una carpeta que se va se lleva su esquema. Ver [Administración](Admin.md#workspaces-in-the-volume).
- Cada esquema usa la `infrastructure.queue` (Kafka) de su propio `lambdaORM.yaml`, si la tiene.

## Entorno de cada esquema {#environment-of-each-schema}

λORM reemplaza las `$VAR` de un `lambdaORM.yaml` con el entorno. Para que un esquema no pueda leer las
credenciales de otro ni los secretos del gateway, **cada worker de esquema recibe solo sus propias variables**, de mayor a
menor prioridad:

| Origen | Ejemplo |
| --- | --- |
| `schemas[].env` en el archivo del gateway (los valores pueden usar las variables del gateway) | `DB_CONNECTION: $IOT_V1_DB` |
| un archivo `.env` en el workspace del esquema (opcional) | `/workspace/iot/v1/.env` |
| las variables base: `PATH`, `HOME`, `TZ`, `LANG`, `NODE_*`, `LD_LIBRARY_PATH`, `ORACLE_*`, y `runtime.env.passthrough` | `TZ=UTC` |

Todos los `lambdaORM.yaml` pueden usar los mismos nombres, y el gateway asigna a cada uno su secreto real:

```yaml
orm:
  workspacePath: /workspace
  schemas:
    - path: iot/v1
      env: { DB_CONNECTION: $IOT_V1_DB }
    - path: iot/v2
      env: { DB_CONNECTION: $IOT_V2_DB }      # iot/v2 can be an exact copy of iot/v1
runtime:
  env:
    isolate: true                           # false: every schema gets the whole environment (local development)
    passthrough: [ KAFKA_BROKER ]           # variables every schema receives
```

Una variable usada en `schemas[].env` que no está definida queda sin definir: ese esquema no logra conectarse y se muestra en
`error` con el motivo; los demás arrancan.

## Runtime {#runtime}

```yaml
runtime:
  transports: shared        # every transport in one edge worker (thread and process: not in this version)
  schemas: thread           # thread | process: one worker per schema (runtime.mode adjusts one schema)
  workers: 1                # (8.2.0) workers of each schema, 1 to 64 (runtime.workers of a schema adjusts one)
  maxMemoryMb: 512          # JavaScript heap of each worker; above it, only that worker is restarted
  checkConnections: true    # at start each schema opens a connection of each source: a database down → error, retried
  threadpoolSize: auto      # UV_THREADPOOL_SIZE; auto = max(4, 2 × schemas in thread mode), at most 64
  heartbeat:
    intervalMs: 5000
    timeoutMs: 30000        # a worker that doesn't answer is ended and restarted
  restart:
    initialDelayMs: 1000    # first wait before retrying a fallen worker or a schema that didn't start
    maxDelayMs: 300000      # the wait grows up to this
  env: { isolate: true, passthrough: [] }
```

Lo que aísla cada modo:

| | `thread` | `process` | otra instancia |
| --- | --- | --- | --- |
| CPU y event loop | sí | sí | sí |
| Heap de JavaScript (`maxMemoryMb`) | sí | sí | sí |
| Un worker colgado (heartbeat) | sí | sí | sí |
| Variables de entorno | sí | sí | sí |
| Pool de hilos de libuv (DNS, `fs`, drivers nativos) | compartido (`threadpoolSize`) | sí | sí |
| Memoria nativa, OOM del contenedor | no | mismo contenedor | sí |
| Un fallo de código nativo | no: todo el proceso | sí | sí |

`thread` es adecuado para desarrollo y esquemas pequeños; `runtime.mode: process`, para un esquema crítico en producción (Oracle en modo thick
usa código nativo); una instancia separada, para esquemas de distintos equipos o clientes.

**Varios workers por esquema (8.2.0).** Con `runtime.workers: n` (u `orm.schemas[].runtime.workers` para un esquema)
un esquema corre en `n` workers, todos en su modo. El edge worker envía cada petición al que tiene menos en curso: una
consulta pesada ya no retiene a las ligeras del mismo esquema, y el esquema usa más de un núcleo.

- El primer worker hace lo que solo uno puede hacer: el [outbox](Changes.md#the-outbox), los consumidores de la cola,
  los cambios de las otras réplicas.
- Una escritura a través de un worker descarta los resultados [en caché](#cache) de los demás; `/metrics` los suma.
- El supervisor los ve como uno: si uno cae o se cuelga, arrancan todos de nuevo.
- `maxMemoryMb` y los pools de las fuentes son **por worker**: `n` workers son `n` veces la memoria y las conexiones.
  Las tareas `on: start` / `end` de λORM corren en cada uno.

## Ejemplo completo {#complete-example}

```yaml
# data-gateway.config.yaml
orm:
  workspacePath: /workspace
  schemas:
    - path: iot/v1                      # discovered: only adjustments
      transports: [ http ]              # not exposed by MCP
      env: { DB_CONNECTION: $IOT_V1_DB }
      scripts: { enabled: false }
    - path: iot/v2
      env: { DB_CONNECTION: $IOT_V2_DB }
      mcp: { maxRows: 100 }
      runtime: { maxMemoryMb: 1024, workers: 2 }   # two workers: a heavy query doesn't hold back the others
    - path: accounts/v1                 # declared: defines and adjusts
      workspace: /mnt/accounts
      env: { DB_CONNECTION: $ACCOUNTS_DB }
      runtime: { mode: process }
      authorization:                    # lo que el gateway agrega a los roles de λORM de su lambdaORM.yaml
        roles:
          shop.backend: { stages: [ '*' ], actions: [ script, queue, stage.import ] }

runtime:
  schemas: thread
  maxMemoryMb: 512

server:
  timeout: 120000                  # ms per request, message or tool call
  maxConcurrent: 64                # simultaneous operations per schema; above it, 429
  requestBodySize: 14MB
  maxResponseBytes: 256MB          # 0 = no limit
  compression: { enabled: true, threshold: 8KB }   # br or gzip, as the client accepts (http, management)
  keepAliveTimeout: 65000          # ms an idle connection stays open: longer than the balancer's

logger: { adapter: console, level: info }
metrics: { enabled: true }
audit: { enabled: true, includeData: false }

authorization:                     # los usuarios y sus roles de λORM en cada esquema (desde 6.0.0)
  roles:                           # los roles de la administración
    admin: { actions: [ roles, observability, persist, schema.admin, session.admin ] }
  users:
    agent:
      roles: [ iot/v1.iot.reader, iot/v2.iot.reader ]
      keys: [ { name: agent, value: $AGENT_KEY } ]
    backend:
      roles: [ accounts/v1.shop.backend ]
      context: { username: backend }
      keys: [ { name: backend, value: $BACKEND_KEY } ]

authentication:                    # for every schema and transport that doesn't set its own
  adapter: local
  type: apikey
  header: X-Api-Key

rateLimit: { windowMs: 30000, max: 600 } # http and mcpHttp, per client address; max: 0 = no rate limit

scripts: { enabled: true, maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }

mcp:
  name: data-gateway
  tools: { include: [], exclude: [] }
  pageSize: 50
  maxRows: 500

transports:
  http:
    port: $DATA_GATEWAY_HTTP_PORT
    trustedProxies: [ 10.0.0.0/8 ] # the balancer: its X-Forwarded-For gives the client's address (rate limit)
  mcpHttp:
    port: $DATA_GATEWAY_MCP_HTTP_PORT
    trustedProxies: [ 10.0.0.0/8 ]
  mcpWebSocket:
    port: $DATA_GATEWAY_MCP_WS_PORT
  webSocket:
    port: $DATA_GATEWAY_WS_PORT
  management:                      # the API of the IDE; without the variable, not exposed (production)
    port: $DATA_GATEWAY_MANAGEMENT_PORT
    trustedProxies: [ 10.0.0.0/8 ] # the network of the IDE: its X-Forwarded-For gives the browser's address
    sessions: { idleTimeout: 30m, maxLifetime: 12h }
```

## Observabilidad (OpenTelemetry) {#observability}

**Desde data-gateway 4.1.0.** La sección `observability` tiene la forma de
`infrastructure.observability` de un `lambdaORM.yaml` ([Observabilidad](../schema/Observability.md)), y las variables
estándar `OTEL_*` mandan sobre ella. El gateway inicia el SDK de OpenTelemetry en cada worker antes que λORM, así que una
petición, su worker y las sentencias de λORM son una sola traza.

```yaml
observability:
  serviceName: data-gateway                              # the default; OTEL_SERVICE_NAME overrides it
  exporter: { type: otlp, endpoint: http://alloy:4318 }  # http/protobuf (or http/json); no gRPC
  traces:
    enabled: true
    sampler: { ratio: 1, parentBased: true }
  metrics: { enabled: true }                             # also by OTLP; /metrics has them anyway
  logs:
    adapters: [ { type: opentelemetry } ]                # the audit and the history of the schemas
```

Las cabeceras del exportador llevan tokens: van solo en `OTEL_EXPORTER_OTLP_HEADERS` (`exporter.headers` en el archivo
detiene el arranque). Lo que da está en [Operación](Operations.md#opentelemetry).

**Dónde se ve** (`explore`, desde 5.0.0): el Grafana de la instalación, para que el IDE abra ahí las trazas de una
entidad, sus métricas y sus logs. `management` lo dice en `GET /observability` (sin credencial); no llega al SDK de
λORM.

```yaml
observability:
  explore:
    grafana: https://grafana.example.com   # the URL of Grafana
    tempo: tempo                           # the uids of its datasources (these by default)
    prometheus: prometheus
    loki: loki
    orgId: 1
```

Desde 5.0.0 la observabilidad también se puede cambiar desde la [administración](Admin.md#observability) (permiso
`observability`): lo que se guarda ahí queda en el estado, sobre esta sección, y se aplica enseguida.

## El caché de las lecturas {#cache}

**Desde data-gateway 4.2.0.** Una lectura repetida mientras no cambió nada de lo que lee no vuelve a la base. Está
apagado hasta `cache.enabled: true` (global o por schema): un cliente puede ver un resultado de hasta `ttl` de
antigüedad cuando otra aplicación escribe en la base.

```yaml
cache:                      # también orm.schemas[].cache
  enabled: true
  ttl: 60s                  # cuánto vive un resultado
  maxEntries: 10000         # en memoria; los menos usados se van primero
  maxRowBytes: 1MB          # un resultado más grande no se guarda
  entities:
    Prices: { ttl: 5s }               # otro ttl para lo que la lee
    AuditLogs: { enabled: false }     # lo que la lee nunca se guarda
```

- **Qué se guarda:** el resultado de un `execute` que solo lee y de una [consulta con nombre](Rest.md#named-queries)
  que solo lee; nunca una escritura, un script ni un `execute-queued`.
- **De quién:** un resultado es de su consulta, sus `data`, su stage, y **el rol y el contexto de quien preguntó**: dos
  identidades con otro rol u otro tenant nunca comparten uno; y `includeNull` / `includeEmpty`.
- **Hasta cuándo:** una escritura que pasa por λORM borra al instante todos los resultados que leen su entidad (también
  por un `include` o una relación); lo que escribe otra aplicación se ve después de `ttl`, como mucho.
- Con varias réplicas, cada una tiene su caché; desde 4.3.0, con [`cluster.valkey`](#cluster) una escritura en
  cualquier réplica borra los resultados de todas; sin él, cada una ve sus escrituras: usa un `ttl` corto ahí.
- `/metrics` tiene `data_gateway_cache_requests{result="hit|miss"}`, `data_gateway_cache_invalidations` y
  `data_gateway_cache_entries`; REST responde [`ETag` y `304`](Rest.md#execute).

## Réplicas juntas (Valkey) {#cluster}

**Desde data-gateway 4.3.0.** Con un Valkey (o un Redis: el mismo protocolo) compartido, cada réplica avisa a las otras
de las escrituras hechas a través de ella: el [caché](#cache) de todas borra lo que cambian, las
[suscripciones](Changes.md#subscriptions) de todas se enteran, y el [outbox](Changes.md#the-outbox) lo despacha una
sola réplica, la que tiene un lease (otra lo toma si se va).

```yaml
cluster:
  valkey:
    url: $VALKEY_URL           # valkey://[user:password@]host:6379[/db], valkeys:// (TLS); redis://, rediss://
    prefix: data-gateway
```

Solo viajan la entidad, la acción, las claves y cuántas filas, nunca los datos. Si el Valkey se cae, cada réplica sigue
con sus escrituras (dicho en el log y en `data_gateway_cluster_connected`) y nadie despacha el outbox hasta que vuelve.

## El estado de la gateway {#state}

**Desde data-gateway 4.4.0.** Lo que la gateway guarda de sí misma (las sesiones de `management`, el estado de la UI de
cada credencial, las [escrituras que esperan](Security.md#approvals), los [usuarios y roles](Security.md#roles) cambiados desde la
administración) vive en un solo lugar:

```yaml
state:
  source:
    dialect: SQLite                       # una instancia: un archivo
    connection: /data/.data-gateway/state.sqlite
  # varias réplicas: una base de datos
  # source:
  #   dialect: PostgreSQL                 # también MySQL, MariaDB, SqlServer, Oracle
  #   connection: $DATA_GATEWAY_STATE_URL # postgres://usuario:contraseña@host:5432/gateway
  refresh: 30s                            # cada cuánto una réplica mira si cambiaron los usuarios y roles
  required: false                         # true: sin su base la gateway no arranca
```

- **Sin `state`,** un SQLite del volumen (`<orm.workspacePath>/.data-gateway/state.sqlite`), como antes de 4.4.0; sin
  `orm.workspacePath`, memoria.
- **Una base de datos** se usa a través de λORM: sus tablas (`dg_sessions`, `dg_approvals`, `dg_access_items`…) se crean al
  arrancar la gateway, y una versión nueva agrega lo que necesita (nunca borra).
- **Varias réplicas** (`cluster.valkey`) con el estado en SQLite son un error: perderían datos.
- **Sin su base al arrancar,** la gateway arranca con los usuarios y roles de la configuración solos (nunca una acción de
  más) y vuelve a intentar; con `required: true`, no arranca.
- **`state.mapping`** (5.0.0) dice las tablas y columnas del esquema de sistema en una base, por entidad
  (`{ AccessItems: { table: gw_access, columns: { updatedBy: updated_by } } }`); sin él, `dg_` y sus nombres.
- **Desde la administración** (5.0.0, permiso `persist`): [otra base u otro mapping](Admin.md#persist), con el estado
  copiado ahí; se guarda en `.data-gateway/persist.yaml`, sobre `state.source` y `state.mapping`.

## Archivos de propiedades {#files}

**Desde data-gateway 4.3.0.** Una propiedad puede guardar la clave de un archivo en un almacenamiento (S3 — AWS u otro
con su `endpoint` — o Azure Blob): la gateway firma URLs de vida corta para subirlo y para leerlo, y los bytes van
directo entre el cliente y el almacenamiento, nunca por la gateway. Global o por schema:

```yaml
files:
  storages:
    images:
      type: s3
      bucket: shop-images
      region: eu-west-1
      # endpoint: https://minio.example.com
      accessKeyId: $S3_KEY
      secretAccessKey: $S3_SECRET
      prefix: products/
      maxBytes: 10MB
      types: [ image/png, image/jpeg ]
      expires: 5m
    invoices:
      type: azureBlob
      account: shopfiles
      container: invoices
      accountKey: $AZURE_KEY
  properties:
    Products.photo: images
    Orders.invoice: invoices
```

Las rutas están en la [API REST](Rest.md#files). Una URL para leer se firma solo para una clave que guarda una fila de
el [rol](Security.md#views) de quien pide. S3 firma el tipo y el tamaño de una subida; Azure no puede, así que la
gateway los controla al firmar. El almacenamiento debe permitir el origen del IDE (CORS) para que el
[IDE](../ide/Entities.md#data) suba y lea.

## Referencia {#reference}

| Clave | Por defecto | Notas |
| --- | --- | --- |
| `orm.workspacePath` | — | la carpeta donde se descubren los esquemas |
| `orm.schemas[]` | `[]` | `path` (obligatorio), `workspace` (define un esquema) y ajustes |
| `orm.watch` | `true` | recarga en caliente de los workspaces; `false`, o `{ enabled, intervalMs, debounceMs }` |
| `orm.watch.intervalMs` / `debounceMs` | `5000` / `300` | el recorrido de los workspaces; cuánto se juntan los cambios |
| `admin.enabled` | — | **eliminada en 4.0.0** (se avisa y se ignora): la [administración](Admin.md) está activa cuando `transports.management` tiene un puerto |
| `admin.allowAnonymous` | `false` | con `authentication: none`, cualquiera administra (solo desarrollo local) |
| `admin.commandTimeoutMs` / `maxFileBytes` | `600000` / `2MB` | cuánto puede tardar un comando; el archivo más grande que se escribe |
| `admin.model` | `update` | 8.1.0: el `model.ts` de cada workspace (`src/node/domain`, el de `lambdaorm build`) mantenido al día con su dominio, escrito cada vez que arranca una versión del esquema: `update` reescribe el que hay, `create` también lo escribe cuando no hay ninguno, `off` nunca. Los repositorios no se tocan |
| `runtime.transports` | `shared` | todos los transportes en un worker edge; `thread` y `process` se avisan y corren como `shared` |
| `runtime.schemas` | `thread` | `thread` / `process` |
| `runtime.maxMemoryMb` | `512` | por worker |
| `runtime.workers` | `1` | (8.2.0) workers de cada esquema, de 1 a 64; también `orm.schemas[].runtime.workers` — [varios workers](#runtime) |
| `runtime.checkConnections` | `true` | una base de datos caída deja el esquema en `error`, con reintentos, en lugar de fallar en la primera consulta |
| `runtime.threadpoolSize` | `auto` | `max(4, 2 × schemas in thread mode)`, como máximo 64 |
| `runtime.heartbeat.intervalMs` / `timeoutMs` | `5000` / `30000` | |
| `runtime.restart.initialDelayMs` / `maxDelayMs` | `1000` / `300000` | espera creciente entre reinicios |
| `runtime.env.isolate` / `passthrough` | `true` / `[]` | |
| `server.timeout` | `120000` | por petición HTTP, mensaje WebSocket y llamada a herramienta MCP; por encima, `504` |
| `server.maxConcurrent` | `64` | operaciones simultáneas por esquema; por encima, `429`; `0` = sin límite |
| `server.maxStreams` | `0` | (próxima versión, después de 8.2.1) lecturas en streaming abiertas a la vez en cada worker de un esquema; por encima, `429 TooManyRequestsError` con `Retry-After` enseguida, contadas en `data_gateway_throttled_total`; `0` = sin límite. Cada stream ocupa una conexión del pool mientras dura: conviene que quede por debajo del `max` del pool. También por esquema |
| `server.requestBodySize` | `14MB` | |
| `server.maxResponseBytes` | `256MB` | por encima, `413`; `0` = sin límite. Desde 8.2.0 se comprueba mientras se serializa el resultado, fila a fila |
| `server.compression.enabled` / `threshold` | `true` / `8KB` | (8.2.0) las respuestas de `http` y `management` desde ese tamaño van comprimidas cuando el cliente envía `Accept-Encoding`: `br`, si no `gzip`, en su nivel más rápido |
| `server.keepAliveTimeout` / `headersTimeout` | `65000` / `keepAliveTimeout + 1000` | (8.2.0) ms que una conexión inactiva sigue abierta (más que la de un balanceador); ms que pueden tardar las cabeceras de una petición (más que `keepAliveTimeout`); para los servidores de todos los transportes |
| `logger.adapter` / `logger.level` | `console` / `info` | `console` o `winston`; `error`, `warn`, `info`, `debug` |
| `metrics.enabled` | `true` | |
| `audit.enabled` | `true` | la auditoría de escrituras ([Seguridad](Security.md#audit)) |
| `audit.includeData` | `false` | `true` añade los parámetros (`data`), que pueden contener datos personales |
| `authentication` | `{ adapter: none }` | [Seguridad](Security.md) |
| `authentication.header` | `X-Api-Key` | el header de `type: apikey` |
| `authentication.adapter: jwt` | — | (4.1.0) los tokens de un proveedor de identidad: `issuer`, `audience`, `jwksUri`, `secret`, `algorithms`, `clockTolerance`, `principal.name`, `principal.roles.claim` (6.0.0, por defecto `roles`), `context` ([Seguridad](Security.md#jwt)) |
| `authentication.type` / `header` | — | `local`: `apikey`, `bearer` o `basic`; las claves y passwords son de `authorization.users` (6.0.0: `keys`, `tokens`, `users` en un método detienen el gateway) |
| `authorization.users.<name>` | — | (6.0.0) `roles` (`<schema>.<view>.<role>`, `<schema>.<view>.*`, `<schema>.*`, un rol de la administración), `context` (variable → un texto, un número o un booleano), `password`, `keys` (`{ name, value }`) — [usuarios](Security.md#users) |
| `authentication.methods` | — | (4.1.0) varias autenticaciones en orden: `jwt` y `local` ([Seguridad](Security.md#jwt)) |
| `orm.schemas[].view` | `default` | (4.1.0) el rol de λORM (`view.role`) de quien llama sin roles (`adapter: none`) |
| `orm.schemas[].queries.<name>` | — | (4.1.0) `maxRows`, `timeout` de una [consulta con nombre](Rest.md#named-queries), por su nombre `[namespace.]name` (8.0.0) |
| `cluster.valkey.url` / `prefix` | — / `data-gateway` | (4.3.0) el Valkey de las [réplicas](#cluster) |
| `files.storages.<nombre>` | — | (4.3.0) `type: s3` (`bucket`, `region`, `endpoint`, `accessKeyId`, `secretAccessKey`) o `type: azureBlob` (`account`, `container`, `accountKey`, `endpoint`); `prefix`, `maxBytes` (10MB), `types`, `expires` (5m) — [archivos](#files) |
| `files.properties.<Entidad.propiedad>` | — | (4.3.0) el almacenamiento de sus archivos |
| `authorization.roles.<nombre>` | — | (6.0.0) un rol de la administración: `actions` (`roles`, `observability`, `persist`, `schema.admin`, `session.admin`; `'*'`) — [roles](Security.md#roles) |
| `orm.schemas[].authorization.roles.<view.role>` | — | (6.0.0) por `view.role` o por vista: `stages` (`'*'` todos), `actions` (`'*'`, `<prefix>.*`), `maxRows`, `approval` — [roles de un esquema](Security.md#roles) |
| `orm.schemas[].authorization.context.<key>` | — | (6.0.0) `query`, `ttl` (`60`): una clave del contexto que elige el cliente, verificada — [el contexto](Security.md#context) |
| `orm.schemas[].stage` | — | (4.4.0) el stage de un rol sin `stages` |
| `state.source` | el SQLite del volumen | (4.4.0) `dialect` (`SQLite`, `PostgreSQL`, `MySQL`, `MariaDB`, `SqlServer`, `Oracle`) y `connection` — [el estado](#state) |
| `state.refresh` / `required` | `30s` / `false` | (4.4.0) cada cuánto se vuelven a leer los usuarios y roles; si la gateway arranca sin su base |
| `state.mapping.<Entity>` | `dg_…` | (5.0.0) `table`, `columns`: las tablas del esquema de sistema en una base |
| `observability.explore` | — | (5.0.0) `grafana`, `tempo`, `prometheus`, `loki`, `orgId`: [dónde se ve](#observability) |
| `mcp.approval` / `mcp.approvalExpires` | `none` / `1h` | (4.3.0) `writes`: toda escritura por MCP [espera a una persona](Security.md#approvals); también por schema |
| `orm.schemas[].authorization.roles.<view.role>.approval` | — | (4.3.0) `writes`: las escrituras de ese rol esperan, en todo transporte (desde 6.0.0 en el rol de un esquema) |
| `cache.enabled` | `false` | (4.2.0) el [caché de las lecturas](#cache); también por schema |
| `cache.ttl` / `maxEntries` / `maxRowBytes` | `60s` / `10000` / `1MB` | (4.2.0) |
| `cache.entities.<entity>` | — | (4.2.0) `{ ttl }` o `{ enabled: false }` para lo que la lee |
| `outbox.destinations[]` | `[]` | (4.2.0) a dónde va el [outbox](Changes.md#the-outbox): `type: webhook` (`url`, `secret`, `timeout`, `entities`) o `type: kafka` (`topic`, `entities`); también por schema |
| `outbox.interval` / `batch` | `1s` / `100` | (4.2.0) cada cuánto busca eventos pendientes; cuántos por vuelta |
| `outbox.dispatch` | `true` | (4.2.0) esta réplica despacha; `false` (o `DATA_GATEWAY_OUTBOX_DISPATCH=false`) en todas las réplicas menos una |
| `transports.<t>.authentication` | `authentication` | reemplaza la global para ese transporte |
| `rateLimit.windowMs` / `rateLimit.max` | `30000` / `600` | `http` y `mcpHttp`, por dirección del cliente; `max: 0` lo desactiva. Antes de 8.2.0 `max` era `30` |
| `scripts.enabled` | `false` | `POST /script` y su herramienta y su método |
| `scripts.maxLength` / `timeoutMs` / `maxIterations` | `20000` / `30000` / `100000` | una petición puede pedir menos, nunca más |
| `mcp.name` | `data-gateway` | el nombre de los servidores MCP; cada uno añade su ruta |
| `mcp.tools.include` / `exclude` | `[]` / `[]` | nombres de [herramientas](Mcp.md#tools) |
| `mcp.pageSize` | `50` | página de `tools/list` y `resources/list` |
| `mcp.maxRows` | `500` | filas de `orm_execute` / `orm_execute_script`; `0` = sin límite. Desde 8.2.0 `orm_execute` lee como mucho `maxRows + 1` ([MCP](Mcp.md#results-and-errors)) |
| `mcp.freeQueries` | `true` | (4.1.0) `false`: un agente solo con las [consultas con nombre](Mcp.md#named-queries); también por esquema |
| `transports.http.trustedProxies` / `transports.mcpHttp.trustedProxies` | `[]` | (8.2.0) direcciones o redes (CIDR) cuyo `X-Forwarded-For` se cree: el balanceador, para que el límite de tasa vaya por la dirección de cada cliente |
| `transports.<t>.port` | **ninguno** | sin un puerto, el transporte no se expone |
| `transports.<t>.host` | `0.0.0.0` | |
| `transports.<t>.basePath` | `''` | un prefijo antes de la ruta del esquema (`/data-gateway`), detrás de un ingress con una ruta |
| `transports.<t>.maxConnections` | `100` | `webSocket`, `mcpWebSocket`, y los streams SSE y las sesiones con estado de `mcpHttp` |
| `transports.http.swagger.enabled` | `true` | `/doc` y `/api-docs` |
| `transports.http.ui` | — | **eliminada en 4.0.0** (se avisa y se ignora): la [UI](../ide/index.md) es el data-gateway-ide |
| `transports.management.port` | **ninguno** | la API del [IDE](../ide/index.md) y la [administración](Admin.md) ([Transportes](Transports.md#management)) |
| `transports.management.sessions.idleTimeout` / `maxLifetime` | `30m` / `12h` | cuándo termina una [sesión](Transports.md#sessions): sin peticiones, y tras el login; `30s`, `30m`, `12h`, `7d` o milisegundos |
| `transports.management.sessions.maxPerCredential` | `0` | sesiones a la vez por usuario; `0` = sin límite; por encima, un login cierra la más antigua |
| `transports.management.sessions.store` | `auto` | `auto`: `<orm.workspacePath>/.data-gateway/state.sqlite` (compartido por las réplicas); `memory`: solo esta réplica |
| `transports.management.trustedProxies` | `[]` | direcciones o redes (CIDR) cuyo `X-Forwarded-For` se cree: el IDE, para que se vea la dirección del navegador |
| `transports.mcpHttp.legacySse` | `true` | además de Streamable HTTP, el antiguo HTTP+SSE para clientes antiguos |
| `transports.mcpHttp.stateful` | `false` | Streamable HTTP sin estado: cualquier réplica responde cualquier petición |
| `transports.<ws>.asyncapi.enabled` | `true` | `GET /asyncapi` y `/asyncapi.json` de `webSocket` y `mcpWebSocket` |
| `observability` | — | OpenTelemetry, [arriba](#observability); desde 4.1.0 |
