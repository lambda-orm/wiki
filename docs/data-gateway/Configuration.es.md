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
| `authorization` | `roles`: lo que el gateway agrega a sus [roles de λORM](Security.md#roles) (`stages`, `actions`, los límites, `approval`); `context`: las [claves del contexto](Security.md#context) que elige el cliente | ninguna acción, el stage del esquema; ninguna clave |
| `env` | las variables que recibe su worker (véase abajo) | su `.env` y las variables base |
| `scripts` | `enabled` y los límites de los scripts | `scripts` |
| `mcp.maxRows`, `mcp.tools` | límite de filas y herramientas de su servidor MCP | `mcp` |
| `server.timeout`, `server.maxConcurrent`, `server.maxStreams`, `server.maxResponseBytes` | timeout, operaciones simultáneas, lecturas en streaming a la vez y tamaño de respuesta | `server` |
| `cache`, `outbox` | el [caché](#cache) de sus lecturas; a dónde va su [outbox](Changes.md#the-outbox) | `cache`, `outbox` |
| `runtime.mode`, `runtime.maxMemoryMb`, `runtime.checkConnections`, `runtime.workers` | `thread` / `process`, memoria de su worker, si sus conexiones se comprueban al arrancar, cuántos workers tiene | **todavía no disponible**; `runtime` |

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

La sección `runtime` todavía no está disponible: el gateway avisa de ella y la ignora. El gateway es un proceso,
escrito en Rust, que sirve todos los esquemas; para separar esquemas (de equipos o clientes distintos, un esquema
crítico), ejecútelos en instancias separadas.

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
  maxConcurrent: 64                # not available yet: simultaneous operations per schema; above it, 429
  requestBodySize: 14MB
  maxResponseBytes: 256MB          # not available yet: 0 = no limit
  compression: { enabled: true, threshold: 8KB }   # br or gzip, as the client accepts (http, management)
  keepAliveTimeout: 65000          # ms an idle connection stays open: longer than the balancer's

logger: { level: info, format: text }   # format json: the log data model of OpenTelemetry on stdout
metrics: { enabled: true }
audit: { enabled: true, includeData: false }

authorization:                     # los usuarios y sus roles de λORM en cada esquema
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
  pageSize: 50                     # not available yet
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

El gateway exporta trazas, métricas y logs por OTLP en cuanto hay un endpoint: las variables estándar `OTEL_*`
bastan ([Operación](Operations.md#opentelemetry) las tiene todas), y la sección `observability` es opcional. Tiene la
forma de `infrastructure.observability` de un `lambdaORM.yaml` ([Observabilidad](../schema/Observability.md)); las
variables mandan sobre ella. Un solo SDK sirve al gateway y a sus esquemas, así que una petición y las sentencias de
λORM son una sola traza; un esquema con su propio `infrastructure.observability` mantiene sus reglas de trazas.

```yaml
observability:
  serviceName: data-gateway                              # the default; OTEL_SERVICE_NAME wins
  resource: { deployment.environment.name: production }  # OTEL_RESOURCE_ATTRIBUTES adds to it
  exporter: { type: otlp, endpoint: http://alloy:4318 }  # OTEL_EXPORTER_OTLP_ENDPOINT wins; http/protobuf (or http/json, grpc)
  traces:
    enabled: true                                        # the default
    sampler: { ratio: 1, parentBased: true }             # the default; OTEL_TRACES_SAMPLER wins
    queryText: sanitized                                 # db.query.text without values (none: without it)
  metrics: { enabled: true }                             # the default: by OTLP and at /metrics
  logs:
    adapters: [ { type: opentelemetry } ]                # the default: the log and the audit by OTLP
```

Sin un endpoint no se exporta nada (las métricas siguen en `/metrics`); `OTEL_SDK_DISABLED=true` lo desactiva todo. Las
cabeceras del exportador llevan tokens: van solo en `OTEL_EXPORTER_OTLP_HEADERS` (`exporter.headers` en el archivo
detiene el arranque).

**Dónde se ve** (`explore`): el Grafana de la instalación, para que el IDE abra ahí las trazas de una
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

Cambiar la observabilidad desde la [administración](Admin.md#observability) (`/admin/observability`) todavía no
está disponible en este gateway: se lee de esta sección y de las variables al arrancar.

## El caché de las lecturas {#cache}

**Todavía no disponible**: el gateway avisa de esta sección y la ignora.
Lo que sigue describe cómo está pensada.

Una lectura repetida mientras no cambió nada de lo que lee no vuelve a la base. Está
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
- Con varias réplicas, cada una tiene su caché; con [`cluster.valkey`](#cluster) una escritura en
  cualquier réplica borra los resultados de todas; sin él, cada una ve sus escrituras: usa un `ttl` corto ahí.
- `/metrics` tiene `data_gateway_cache_requests{result="hit|miss"}`, `data_gateway_cache_invalidations` y
  `data_gateway_cache_entries`; REST responde [`ETag` y `304`](Rest.md#execute).

## Réplicas juntas (Valkey) {#cluster}

**Todavía no disponible**: el gateway avisa de esta sección y la ignora.
Lo que sigue describe cómo está pensada.

Con un Valkey (o un Redis: el mismo protocolo) compartido, cada réplica avisa a las otras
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

Lo que la gateway guarda de sí misma (las sesiones de `management`, el estado de la UI de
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
  más) y vuelve a intentar; `required: true` (no arranca) todavía no está disponible.
- **`state.mapping`** (todavía no disponible) dice las tablas y columnas del esquema de sistema en una base, por entidad
  (`{ AccessItems: { table: gw_access, columns: { updatedBy: updated_by } } }`); sin él, `dg_` y sus nombres.
- **Desde la administración** (todavía no disponible; permiso `persist`): [otra base u otro mapping](Admin.md#persist), con el estado
  copiado ahí; se guarda en `.data-gateway/persist.yaml`, sobre `state.source` y `state.mapping`.

## Los secretos del despliegue {#secrets}

Desde la 9.47.0. Los archivos de la configuración tienen las variables (`$NAME`); el despliegue les da su valor. En el
entorno, un valor nuevo necesita un reinicio. En una **carpeta de secretos**, no: un archivo por cada variable, con el
nombre de la variable y su valor como contenido. Es lo que montan Docker y Kubernetes, y lo que escribe un agente de
OpenBao o de Vault.

| | |
| --- | --- |
| `DATA_GATEWAY_SECRETS_DIR` | la carpeta; sin ella, `/run/secrets` si existe. Una indicada que no se puede leer impide el arranque |

- **Una variable toma su valor** de la carpeta, después del entorno de la gateway, después del `.env` del esquema.
- **La carpeta se lee cada 2 segundos.** Cuando un secreto cambia, los esquemas que lo usan (en su `lambdaORM.yaml`, o en
  el storage de sus backups) se vuelven a cargar, y los demás no se tocan. El que estaba sirve hasta que el nuevo está
  listo.
- **Cuando una base de datos rechaza la contraseña,** o no se puede alcanzar, la carpeta se lee en ese momento. Una
  consulta se vuelve a ejecutar con la contraseña nueva; una escritura no, porque una parte puede haberse hecho en otro
  source: falla, y la siguiente funciona.
- Los storages y el repositorio toman el valor nuevo la próxima vez que se usan. Lo que se lee solo al arrancar la gateway
  (los usuarios y sus claves, `state`, los transportes) sigue con el anterior hasta entonces:
  **Seguridad → Variables** del IDE dice cuáles esperan.
- Un archivo que desaparece o queda vacío no cambia nada: sigue el valor que había.
- En el log quedan los nombres de los secretos que cambiaron, nunca sus valores.

Con el agente de [OpenBao](https://openbao.org), una plantilla por cada variable, en una carpeta que montan los dos
contenedores:

```hcl
template {
  destination = "/run/secrets/SHOP_DB_PASSWORD"
  contents    = "{{ with secret \"secret/data/shop\" }}{{ .Data.data.password }}{{ end }}"
}
```

Hay que montar la **carpeta**, no cada archivo: un agente reemplaza el archivo, y uno montado por separado sigue siendo el
viejo.

Para rotar la contraseña de una base de datos sin que falle ninguna petición, conviene tener dos usuarios y alternarlos:
la contraseña nueva se le da al que no está en uso, y la variable de la conexión pasa a él. Con un solo usuario, falla lo
que se pide entre el cambio en la base de datos y el de la carpeta.

## Los storages {#storages}

Desde la 9.47.0. Dónde guarda archivos la gateway, dicho una sola vez: lo que los usa solo nombra un storage y uno de sus
paths. Son los backups y las [consultas que van a archivos](Rest.md#exports).

```yaml
storages:
  - name: archive
    type: s3                      # file | ftp | s3
    bucket: acme-backups
    region: eu-west-1
    accessKeyId: $S3_KEY
    secretAccessKey: $S3_SECRET
    paths:
      - { name: daily, path: backups/daily }
  - name: disk
    type: file                    # una carpeta de la gateway: en un contenedor, un volumen montado
    path: /backups
    paths:
      - { name: daily, path: daily }
```

En el `lambdaORM.yaml`, `backup: { storage: archive, path: daily, folder: erp/night }` de un source. `path` es el nombre
de uno de sus paths (sin él, el storage mismo) y `folder`, opcional, una carpeta adentro. Cada esquema tiene ahí su propia
carpeta (`backups/daily/erp/night/<ruta>`). Los paths son relativos al storage y nunca salen de él. Las claves de cada tipo
están abajo; sus credenciales, siempre variables.

| `type` | Necesarias | Opcionales |
| --- | --- | --- |
| `file` | `path` | |
| `ftp` | `host` | `port`, `user` (`anonymous`), `password`, `path`, `tls` (`true`: FTPS) |
| `s3` | `bucket` | `region` (`us-east-1`), `accessKeyId`, `secretAccessKey`, `path`; de otro S3 (MinIO, R2…), `endpoint` y `pathStyle` (`true` con `endpoint`) |

(9.48.0) Con `encryption`, lo que guarda un storage va cifrado y firmado:

```yaml
    encryption:
      recipients: [age1pq1…, age1pq1…]     # claves públicas: operación y recuperación
      signingKey: ${BACKUP_SIGNING_KEY}    # con la que firma la gateway
      trustedKeys: [ed25519:…]             # otras firmas que acepta, para restaurar lo que hizo otra
      required: true                       # no se guarda nada sin cifrar
```

`lambdaorm backup-keys` crea las claves. Las privadas, que abren los backups, no son para la gateway: se dan
[al restaurar](Rest.md#backup-encryption). Sin ninguna de ellas nadie puede abrir los backups: hay que guardar una fuera
de línea.

Se dice en tres lugares, de lo general a lo particular:

| Dónde | Qué dice |
| --- | --- |
| el storage | `encryption`: las claves y la regla de todo lo que se guarda en él |
| un path suyo | nada: como el storage. `encryption: { … }`: sus propias claves o su propia regla, y lo que no dice es del storage. `encryption: false`: no cifra, y sigue firmando |
| `backup` de un source | `encrypt: true` o `false` para sus backups; sin él, como digan el storage y el path. Cada backup lo puede [cambiar](Rest.md#backup-encryption) |

```yaml
    paths:
      - { name: daily, path: daily }
      - { name: legal, path: legal, encryption: { recipients: [age1pq1…], required: true } }
      - { name: public, path: public, encryption: false }
```

La compresión se dice en los mismos tres lugares, con `compression`: el algoritmo solo (`zstd`) o con su nivel
(`{ algorithm: zstd, level: 9 }`). La del source prevalece sobre la del path, y esa sobre la del storage. Cada backup
también puede elegir otra.

| `algorithm` | `level` | |
| --- | --- | --- |
| `gzip` | 1 a 9, por defecto 1 | el que se usa cuando nada lo dice |
| `zstd` | 1 a 19, por defecto 3 | suele ocupar menos y tardar menos |
| `none` | | para un storage que ya comprime |

Lo que arriba es `required` no se puede aflojar abajo: con `required` en el storage, se rechaza un path con
`encryption: false`, y también `encrypt: false`.

## El repositorio {#repository}

Desde la 9.47.0. Un repositorio git con la configuración, para `pull` y `push` ([Settings](Admin.md#settings)):

```yaml
repository:
  url: https://github.com/acme/gateways.git
  branch: main                    # por defecto
  folder: production              # por defecto, su raíz
  username: git                   # por defecto
  password: $GIT_TOKEN
```

### Otros lugares donde guardarla {#repository-types}

!!! note "Todavía no disponible"
    Lo que sigue, hasta el arranque desde el repositorio, y el [vault](#vault) necesitan un gateway posterior al 9.52.2, que todavía no está publicado.

`type` dice dónde se guarda la configuración; sin él, `git`:

| `type` | Sus campos | |
| --- | --- | --- |
| `git` | `url`, `branch`, `username`, `password` | cada `push` es un commit |
| `spring-cloud-config` | `url`, `application`, `profile` (`default`), `label` (`main`), `username`, `password` | solo lectura: los cambios van al repositorio que sirve ese servidor |
| `s3` | `bucket`, `region`, `accessKeyId`, `secretAccessKey`, `sessionToken`, `endpoint`, `pathStyle` | S3, o lo que habla su API |
| `azure-blob` | `account`, `container`, `accountKey` o `sasToken`, `endpoint` | el token (SAS) necesita leer, escribir, borrar y listar |
| `google-cloud-storage` | `bucket`, `serviceAccountKey`, `endpoint` | la clave es el JSON completo que da Google |
| `ftp` | `host`, `port`, `user`, `password`, `tls` | |
| `sftp` | `host`, `port`, `user`, `password` o `privateKey` (`passphrase`), `hostKey` | sin el `hostKey`, la prueba dice cuál tiene el servidor, y no se le envía nada |
| `directory` | `path` | una carpeta donde corre el gateway: un volumen. Tiene que existir |

Todos los tipos tienen además:

- `folder`: la ruta de la configuración en él. Ahí están `data-gateway.config.yaml` y `schemas/<ruta>/`, y todo se lee de ahí.
- `compress: true`: cada archivo se guarda comprimido (zstd).
- `encrypt: true`: cada archivo se guarda cifrado (age) con la clave de `encryptionKey`, una variable. **Generar clave**, en el IDE, crea una: guarda una copia,
  porque sin ella nadie abre la configuración. Los nombres de los archivos no se cifran.

Una credencial es siempre una variable: una escrita en el archivo detiene `push`.

### Arrancar desde el repositorio {#start-from-the-repository}

Un gateway puede traer su configuración antes de leerla, de dos maneras:

- **`repository.loadOnStart: true`**, en el archivo que tiene. El repositorio también tiene que decirlo, porque su archivo reemplaza a este.
- **Desde su despliegue**, para un gateway sin archivos: las variables `DATA_GATEWAY_REPOSITORY_*`, una por cada campo (`DATA_GATEWAY_REPOSITORY_SECRET_ACCESS_KEY`).
  Tienen prioridad sobre `repository` del archivo, y el IDE las muestra sin cambiarlas.

```sh
DATA_GATEWAY_REPOSITORY_TYPE=git
DATA_GATEWAY_REPOSITORY_URL=https://github.com/acme/gateways.git
DATA_GATEWAY_REPOSITORY_FOLDER=production
DATA_GATEWAY_REPOSITORY_PASSWORD='$GIT_TOKEN'       # su valor, o el nombre de la variable que lo tiene
```

Los archivos van donde están siempre, así que el archivo de la configuración y `orm.workspacePath` tienen que poder escribirse. En un volumen son la
última copia buena:

- Si el repositorio no responde en 30 s, o tiene algo con lo que el gateway no arrancaría, arranca con esa copia, y el log y el IDE lo
  dicen. Sin una copia, no arranca.
- Lo que se cambió aquí y no se subió no se reemplaza.
- Lo que se reemplaza queda en `.data-gateway/settings`. Un cambio en el repositorio se usa en el próximo arranque, o con `pull`.

## El vault {#vault}

El gateway puede buscar los valores de sus variables en un vault. Sus valores van primero; lo que no tiene se busca en la
[carpeta de secretos](#secrets), en el entorno y en el `.env` del esquema. Solo están en memoria.

```yaml
vault:
  type: hashicorp            # HashiCorp Vault u OpenBao
  url: https://vault.acme.com:8200
  path: data-gateway/production
  auth: approle              # token (por defecto), approle o kubernetes
  roleId: data-gateway
  secretId: $VAULT_SECRET_ID
```

| `type` | Sus campos | Las variables |
| --- | --- | --- |
| `hashicorp` | `url`, `path`; `mount`, `kvVersion`, `namespace` | las claves del secreto `path` |
| `aws-secrets-manager` | `region`, `path`; `endpoint` | las que están dentro del secreto `path` |
| `azure-key-vault` | `url`; `path` o `prefix` | las que están dentro del secreto `path` o, sin él, un secreto por cada una |
| `google-secret-manager` | `project`; `path` o `prefix`, `endpoint` | lo mismo |

- Un secreto con las variables dentro las tiene en JSON, o en líneas `NOMBRE=valor`. Con un secreto por cada una, `-` se lee como `_`: con `prefix: gw-`,
  `gw-LAB-GIT-TOKEN` es `LAB_GIT_TOKEN`.
- **En una nube**, `auth` es `identity`, la que la nube le da a la máquina o al pod, que no necesita credencial; o `credential`, con sus claves.
- **`refresh`** dice cada cuánto se vuelve a leer: `30s`, o `5m` en una nube, donde cada lectura se paga. Los esquemas cuya variable cambió se vuelven a
  cargar, sin reiniciar. Si el vault deja de responder, siguen los valores que había.
- **Lo que abre el vault no puede estar en él:** su credencial es una variable del despliegue. Un gateway sin archivos toma de ahí el vault completo, en `DATA_GATEWAY_VAULT_TYPE`,
  `_URL`, `_PATH`, `_AUTH`, `_TOKEN`…, y entonces la credencial del repositorio puede estar en el vault.
- A uno que no responde se lo espera 15 s, y después el gateway no arranca; una credencial rechazada lo detiene enseguida.

**Repositorio de configuración** y **Vault**, en los [settings del IDE](../ide/Administration.md#settings), completan todo esto y lo prueban.

## Archivos de propiedades {#files}

Una propiedad puede guardar la clave de un archivo en un almacenamiento (S3 — AWS u otro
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
| `orm.watch` | `true` | **todavía no disponible**; recarga en caliente de los workspaces; `false`, o `{ enabled, intervalMs, debounceMs }` |
| `orm.watch.intervalMs` / `debounceMs` | `5000` / `300` | **todavía no disponible**; el recorrido de los workspaces; cuánto se juntan los cambios |
| `admin.enabled` | — | **eliminada en 4.0.0** (se avisa y se ignora): la [administración](Admin.md) está activa cuando `transports.management` tiene un puerto |
| `admin.allowAnonymous` | `false` | con `authentication: none`, cualquiera administra (solo desarrollo local) |
| `admin.maxFileBytes` | `2MB` | el archivo más grande que se escribe |
| `admin.commandTimeoutMs` | `1800000` | **todavía no disponible**; cuánto puede tardar un comando: hoy, siempre 30 minutos |
| `admin.model` | `update` | **todavía no disponible**; 8.1.0: el `model.ts` de cada workspace (`src/node/domain`, el de `dgw build`) mantenido al día con su dominio, escrito cada vez que arranca una versión del esquema: `update` reescribe el que hay, `create` también lo escribe cuando no hay ninguno, `off` nunca. Los repositorios no se tocan |
| `runtime.transports` | `shared` | **todavía no disponible**; todos los transportes en un worker edge; `thread` y `process` se avisan y corren como `shared` |
| `runtime.schemas` | `thread` | **todavía no disponible**; `thread` / `process` |
| `runtime.maxMemoryMb` | `512` | **todavía no disponible**; por worker |
| `runtime.workers` | `1` | **todavía no disponible**; workers de cada esquema, de 1 a 64; también `orm.schemas[].runtime.workers` — [varios workers](#runtime) |
| `runtime.checkConnections` | `true` | **todavía no disponible**; una base de datos caída deja el esquema en `error`, con reintentos, en lugar de fallar en la primera consulta |
| `runtime.threadpoolSize` | `auto` | **todavía no disponible**; `max(4, 2 × schemas in thread mode)`, como máximo 64 |
| `runtime.heartbeat.intervalMs` / `timeoutMs` | `5000` / `30000` | **todavía no disponible** |
| `runtime.restart.initialDelayMs` / `maxDelayMs` | `1000` / `300000` | **todavía no disponible**; espera creciente entre reinicios |
| `runtime.env.isolate` / `passthrough` | `true` / `[]` | **todavía no disponible** |
| `server.timeout` | `120000` | por petición HTTP, mensaje WebSocket y llamada a herramienta MCP; por encima, `504` |
| `server.maxConcurrent` | `64` | **todavía no disponible**; operaciones simultáneas por esquema; por encima, `429`; `0` = sin límite |
| `server.maxStreams` | `0` | **todavía no disponible**; lecturas en streaming abiertas a la vez en cada worker de un esquema; por encima, `429 TooManyRequestsError` con `Retry-After` enseguida, contadas en `data_gateway_throttled_total`; `0` = sin límite. Cada stream ocupa una conexión del pool mientras dura: conviene que quede por debajo del `max` del pool. También por esquema |
| `server.requestBodySize` | `14MB` | |
| `server.maxResponseBytes` | `256MB` | **todavía no disponible**; por encima, `413`; `0` = sin límite. Se comprueba mientras se serializa el resultado, fila a fila |
| `server.compression.enabled` / `threshold` | `true` / `8KB` | **todavía no disponible**; las respuestas de `http` y `management` desde ese tamaño van comprimidas cuando el cliente envía `Accept-Encoding`: `br`, si no `gzip`, en su nivel más rápido |
| `server.keepAliveTimeout` / `headersTimeout` | `65000` / `keepAliveTimeout + 1000` | **todavía no disponible**; ms que una conexión inactiva sigue abierta (más que la de un balanceador); ms que pueden tardar las cabeceras de una petición (más que `keepAliveTimeout`); para los servidores de todos los transportes |
| `logger.level` | `info` | `error`, `warn`, `info`, `debug` |
| `logger.format` | `text` | `text` (una línea en stderr) o `json` (el modelo de datos de logs de OpenTelemetry en stdout): [Logs](Operations.md#logs) |
| `metrics.enabled` | `true` | **todavía no disponible** |
| `audit.enabled` | `true` | la auditoría de escrituras ([Seguridad](Security.md#audit)); `false` la desactiva |
| `audit.includeData` | `false` | `true` añade los parámetros (`data`), que pueden contener datos personales |
| `authentication` | `{ adapter: none }` | [Seguridad](Security.md) |
| `authentication.header` | `X-Api-Key` | el header de `type: apikey` |
| `authentication.adapter: jwt` | — | los tokens de un proveedor de identidad: `issuer`, `audience`, `jwksUri`, `jwksHost` (9.44.0), `secret`, `algorithms`, `clockTolerance`, `principal.name`, `principal.roles.claim` (por defecto `roles`), `principal.roles.map` (9.44.0), `context` ([Seguridad](Security.md#jwt)) |
| `authentication.type` / `header` | — | `local`: `apikey`, `bearer` o `basic`; las claves y passwords son de `authorization.users` (`keys`, `tokens`, `users` en un método detienen el gateway) |
| `authorization.users.<name>` | — | `roles` (`<schema>.<view>.<role>`, `<schema>.<view>.*`, `<schema>.*`, un rol de la administración), `context` (variable → un texto, un número o un booleano), `password`, `keys` (`{ name, value }`) — [usuarios](Security.md#users) |
| `authentication.methods` | — | varias autenticaciones en orden: `jwt` y `local` ([Seguridad](Security.md#jwt)) |
| `orm.schemas[].view` | `default` | el rol de λORM (`view.role`) de quien llama sin roles (`adapter: none`) |
| `orm.schemas[].queries.<name>` | — | **todavía no disponible**; `maxRows`, `timeout` de una [consulta con nombre](Rest.md#named-queries), por su nombre `[namespace.]name` |
| `cluster.valkey.url` / `prefix` | — / `data-gateway` | **todavía no disponible**; el Valkey de las [réplicas](#cluster) |
| `files.storages.<nombre>` | — | `type: s3` (`bucket`, `region`, `endpoint`, `accessKeyId`, `secretAccessKey`) o `type: azureBlob` (`account`, `container`, `accountKey`, `endpoint`); `prefix`, `maxBytes` (10MB), `types`, `expires` (5m) — [archivos](#files) |
| `files.properties.<Entidad.propiedad>` | — | el almacenamiento de sus archivos; también `orm.schemas[].files` |
| `authorization.agents` | `true` | `false`: sin los [usuarios de los agentes](../ai/Roles.md) ni el rol `agent_admin`; `orm.schemas[].authorization.agents`, sin sus roles en un esquema |
| `authorization.roles.<nombre>` | — | un rol de la administración: `actions` (`roles`, `observability`, `persist`, `schema.admin`, `session.admin`, `settings`; `'*'`) — [roles](Security.md#roles) |
| `orm.schemas[].authorization.roles.<view.role>` | — | por `view.role` o por vista: `stages` (`'*'` todos), `actions` (`'*'`, `<prefix>.*`), `maxRows`, `maxTotalRows`, `maxBytes`, `maxQueriesPerMinute`, `timeout`, `approval` — [roles de un esquema](Security.md#roles) |
| `orm.schemas[].authorization.context.<key>` | — | `query`, `ttl` (`60`): una clave del contexto que elige el cliente, verificada — [el contexto](Security.md#context) |
| `orm.schemas[].stage` | — | el stage de un rol sin `stages` |
| `state.source` | el SQLite del volumen | `dialect` (`SQLite`, `PostgreSQL`, `MySQL`, `MariaDB`, `SqlServer`, `Oracle`) y `connection` — [el estado](#state) |
| `state.refresh` | `30s` | cada cuánto una réplica vuelve a leer los usuarios y roles de la administración |
| `state.required` | `false` | **todavía no disponible**; si la gateway arranca sin su base |
| `state.mapping.<Entity>` | `dg_…` | **todavía no disponible**; `table`, `columns`: las tablas del esquema de sistema en una base |
| `observability.explore` | — | `grafana`, `tempo`, `prometheus`, `loki`, `orgId`: [dónde se ve](#observability) |
| `mcp.approval` / `mcp.approvalExpires` | `none` / `1h` | **todavía no disponible**; `writes`: toda escritura por MCP [espera a una persona](Security.md#approvals); también por schema |
| `orm.schemas[].authorization.roles.<view.role>.approval` | — | **todavía no disponible**; `writes`: las escrituras de ese rol esperan, en todo transporte |
| `cache.enabled` | `false` | **todavía no disponible**; el [caché de las lecturas](#cache); también por schema |
| `cache.ttl` / `maxEntries` / `maxRowBytes` | `60s` / `10000` / `1MB` | **todavía no disponible**; |
| `cache.entities.<entity>` | — | **todavía no disponible**; `{ ttl }` o `{ enabled: false }` para lo que la lee |
| `outbox.destinations[]` | `[]` | **todavía no disponible**; a dónde va el [outbox](Changes.md#the-outbox): `type: webhook` (`url`, `secret`, `timeout`, `entities`) o `type: kafka` (`topic`, `entities`); también por schema |
| `outbox.interval` / `batch` | `1s` / `100` | **todavía no disponible**; cada cuánto busca eventos pendientes; cuántos por vuelta |
| `outbox.dispatch` | `true` | **todavía no disponible**; esta réplica despacha; `false` (o `DATA_GATEWAY_OUTBOX_DISPATCH=false`) en todas las réplicas menos una |
| `transports.<t>.authentication` | `authentication` | reemplaza la global para ese transporte |
| `rateLimit.windowMs` / `rateLimit.max` | `30000` / `600` | **todavía no disponible**; `http` y `mcpHttp`, por dirección del cliente; `max: 0` lo desactiva. Antes de 8.2.0 `max` era `30` |
| `scripts.enabled` | `false` | `POST /script` y su herramienta y su método |
| `scripts.maxLength` / `timeoutMs` / `maxIterations` | `20000` / `30000` / `100000` | una petición puede pedir menos, nunca más |
| `transactions.enabled` | `false` | las [transacciones interactivas](../usage/Transaction.md); el rol necesita además la acción `transaction` |
| `transactions.idleTimeout` / `maxLifetime` | `30s` / `5m` | sin pedidos, y en total: después se deshace |
| `transactions.maxPerCredential` / `maxTotal` | `5` / `100` | abiertas a la vez por un usuario, y en un esquema |
| `mcp.name` | `lambdaorm-data-gateway` | el nombre de los servidores MCP de los esquemas; el de management es siempre `data-gateway-management` |
| `mcp.tools.include` / `exclude` | `[]` / `[]` | nombres de [herramientas](Mcp.md#tools) |
| `mcp.pageSize` | `50` | **todavía no disponible**; página de `tools/list` y `resources/list`: hoy cada lista llega entera |
| `mcp.maxRows` | `500` | filas de `orm_execute` / `orm_execute_script`; `0` = sin límite. `orm_execute` lee como mucho `maxRows + 1` ([MCP](Mcp.md#results-and-errors)) |
| `mcp.freeQueries` | `true` | `false`: un agente solo con las [consultas con nombre](Mcp.md#named-queries); también por esquema |
| `mcp.workWrites` | `false` | `true`: el MCP de un esquema tiene además las [tools que escriben](Mcp.md#tools) (modelo, proyectos, workbench, comandos, backups, exportaciones) |
| `mcp.adminWrites` | `false` | `true`: el MCP de management tiene además sus tools que escriben |
| `transports.http.trustedProxies` / `transports.mcpHttp.trustedProxies` | `[]` | **todavía no disponible**; direcciones o redes (CIDR) cuyo `X-Forwarded-For` se cree: el balanceador, para que el límite de tasa vaya por la dirección de cada cliente |
| `transports.<t>.port` | **ninguno** | sin un puerto, el transporte no se expone |
| `transports.<t>.host` | `0.0.0.0` | |
| `transports.<t>.basePath` | `''` | un prefijo antes de la ruta del esquema (`/data-gateway`), detrás de un ingress con una ruta |
| `transports.<t>.publicUrl` | — | dónde llega al transporte quien está afuera, con su base path (`https://api.example.com/data`): lo que el IDE muestra y abre (9.52.0). Sin él, el host de la conexión del IDE y el puerto |
| `transports.<t>.maxConnections` | `1000` | las conexiones a la vez de `webSocket` y `mcpWebSocket`, y en `management` las del WebSocket y el HTTP+SSE de su MCP; una más es `503` |
| `transports.http.swagger.enabled` | `true` | **todavía no disponible**; `/doc` y `/api-docs`; hoy se sirven siempre |
| `transports.http.ui` | — | **eliminada en 4.0.0** (se avisa y se ignora): la [UI](../ide/index.md) es el data-gateway-ide |
| `transports.management.port` | **ninguno** | la API del [IDE](../ide/index.md) y la [administración](Admin.md) ([Transportes](Transports.md#management)) |
| `transports.management.sessions.idleTimeout` / `maxLifetime` | `30m` / `12h` | cuándo termina una [sesión](Transports.md#sessions): sin peticiones, y tras el login; `30s`, `30m`, `12h`, `7d` o milisegundos |
| `transports.management.sessions.maxPerCredential` | `0` | sesiones a la vez por usuario; `0` = sin límite; por encima, un login cierra la más antigua |
| `transports.management.sessions.store` | `auto` | `auto`: `<orm.workspacePath>/.data-gateway/state.sqlite` (compartido por las réplicas); `memory`: solo esta réplica |
| `transports.management.trustedProxies` | `[]` | **todavía no disponible**; direcciones o redes (CIDR) cuyo `X-Forwarded-For` se cree: el IDE, para que se vea la dirección del navegador |
| `transports.mcpHttp.legacySse` | `false` | además de Streamable HTTP, el antiguo HTTP+SSE para clientes antiguos |
| `transports.mcpHttp.stateful` | `false` | Streamable HTTP sin estado: cualquier réplica responde cualquier petición; `true` (MCP con estado) **todavía no está disponible** |
| `transports.<ws>.asyncapi.enabled` | `true` | **todavía no disponible**; `GET /asyncapi` y `/asyncapi.json` de `webSocket` y `mcpWebSocket`; hoy se sirven siempre |
| `observability` | — | OpenTelemetry, [arriba](#observability); las variables `OTEL_*` mandan sobre ella |
