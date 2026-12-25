# Línea de comandos: dgw {#dgw}

`dgw` (0.7.0) es la línea de comandos del Data Gateway: las consultas de λORM y las operaciones de un gateway desde una
terminal, un script o un pipeline, y el trabajo sobre un schema (push, pull, import,
export, build…), ejecutado por el gateway. Es un único binario estático para Linux, macOS y Windows, sin
nada que instalar junto a él. Está construido sobre el [cliente de Go](../go/index.md): los mismos
transportes, operaciones y códigos de error, y pasa la misma suite de conformidad, cada operación ejecutada como su
comando.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/northwind
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

| Página | |
| --- | --- |
| Resumen (esta página) | instalación, versiones, la conexión, los flags globales, perfiles, sesiones |
| [Comandos de datos](Data.md) | `execute`, `stream`, `query`, `script`, `plan`, `metadata`…, el schema tal como lo cargó el gateway, `stage exists\|export\|import`, el gateway |
| [Schema y stages](Schema.md) | los workspaces, el `lambdaORM.yaml` y sus variables, y los comandos de λORM sobre un stage: `push`, `pull`, `fetch`, `read`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`, `seed`, `test`, `jobs` |
| [Build](Build.md) | `dgw build`: el código del dominio para cada cliente |
| [Scripting](Scripting.md) | formatos de salida, errores y códigos de salida, pipelines y CI, viniendo del comando `lambdaorm` |
| [Labs](Labs.md) | los 13 labs de dgw |

## Cómo funciona {#how}

El Data Gateway, escrito en Rust como λORM, su motor, sirve los schemas, y `dgw` le pregunta por la red con la
credencial de un usuario. Las consultas van al puerto de datos; los comandos que cambian un stage se ejecutan en el
gateway como jobs, con una vista previa primero. Viniendo del comando `lambdaorm`: [Scripting](Scripting.md#lambdaorm).

## Instalación {#install}

| Cómo | |
| --- | --- |
| Un binario | Linux, macOS y Windows, amd64 y arm64: [Descargas](../../Downloads.md#dgw), o los releases `packages/cli/v<version>` de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, con `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` (queda en `$(go env GOPATH)/bin`: agrégalo al `PATH`) |
| Desde el código | `cd packages/cli && go build -o dgw ./cmd/dgw` en un checkout de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway) |

```sh
tar -xzf dgw_0.7.0_linux_amd64.tar.gz
sudo install dgw_0.7.0_linux_amd64/dgw /usr/local/bin/
dgw version --client
```

```sh
go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
export PATH="$PATH:$(go env GOPATH)/bin"
dgw --version
```

Los binarios todavía no están firmados: macOS dice que no puede verificar al desarrollador
(`xattr -d com.apple.quarantine dgw`), y Windows SmartScreen puede advertir.

Autocompletado del shell (los comandos, los flags, los perfiles y los formatos): `dgw completion
bash|zsh|fish|powershell --help` dice cómo cargarlo en cada shell.

```sh
source <(dgw completion bash)                # this shell
dgw completion zsh > "${fpath[1]}/_dgw"      # every zsh
```

### Versiones {#versions}

| dgw | Gateway | Qué trajo |
| --- | --- | --- |
| 0.7.0 | ≥ 9.6 | `TRACEPARENT`: el contexto de la traza de quien ejecuta `dgw`, enviado con cada petición |
| 0.6.0 | ≥ 9.6 | `build -l python`, `build -l rust`; un usuario y su contraseña (`DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD`) |
| 0.5.0 | ≥ 9.3 | `build -l go\|csharp\|java\|kotlin`, `--namespace`, `--jpa` |
| 0.4.1 | ≥ 9.1 | los comandos de un stage dicen en palabras lo que hicieron |
| 0.4.0 | ≥ 9.1 | sesiones de management (`login`, `logout`, `session`), los workspaces (`schema create\|file\|set…`), los comandos de un stage, `build`, `read` |
| 0.3.0 | | el módulo pasó a `github.com/lambda-orm/data-gateway/packages/cli` |
| 0.2.0 | ≥ 8.2 | `dgw stream` |
| 0.1.0 | | la primera: las consultas, el schema, los perfiles, los cinco transportes |

`dgw version` da las versiones de dgw, de su cliente de Go y del gateway; `--client` solo las dos primeras, sin
conectarse.

```sh
dgw version
{
  "dgw": "0.7.0",
  "client": "0.12.0",
  "gateway": "9.39.0"
}
```

## La conexión {#connection}

Un gateway tiene dos clases de puertos: los datos (`http`, `webSocket`, `mcpHttp`: las consultas y el schema tal como
se cargó) y `management` (las sesiones y la administración: los workspaces, los comandos de un stage, el código).
`dgw` necesita la URL del primero para los [comandos de datos](Data.md), y la URL del segundo para
[Schema y stages](Schema.md) y [Build](Build.md). Los puertos de un gateway: [Transportes](../../data-gateway/Transports.md).

### La URL de los datos {#url}

`--url` (`-u`) o `DATA_GATEWAY_URL` es la URL de un schema: su esquema elige el transporte, su path nombra el schema.

| Esquema | Transporte |
| --- | --- |
| `http://`, `https://` | REST |
| `ws://`, `wss://` | JSON-RPC sobre WebSocket |
| `mcp+http://`, `mcp+https://` | MCP Streamable HTTP |
| `mcp+sse://`, `mcp+sses://` | MCP HTTP+SSE (el antiguo) |
| `mcp+ws://`, `mcp+wss://` | MCP sobre WebSocket |

```sh
dgw schema entities --url http://localhost:8080/northwind       # REST
dgw schema entities --url ws://localhost:8083/northwind         # WebSocket
dgw schema entities --url mcp+http://localhost:8081/northwind   # MCP
dgw schemas --url http://localhost:8080 -o table                # the root of the gateway: its schemas
```

Sin el schema en el path (`http://host:8080`), la URL es la raíz del gateway: ahí funcionan `schemas`, `version`,
`health` y `ping`. Algunas operaciones no están en todos los transportes: `schemas`, `queries`, `schema typings` y
`stream` necesitan REST o WebSocket, y en otro fallan con el código `unsupported`. Por MCP, una lista más larga que
`mcp.maxRows` es un error (`truncated`), salvo que `--truncated` pida las filas cortadas.

### Credenciales {#credentials}

| Flag | Entorno | |
| --- | --- | --- |
| `--api-key` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` (otro header con `--api-key-header`) |
| `--token` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer` (un JWT del gateway o de un proveedor de identidad) |
| | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | un usuario del gateway y su contraseña, enviados como `Authorization: Basic`; la contraseña solo desde el entorno, nunca desde un perfil; un token va antes que ellos |
| `--session` | `DATA_GATEWAY_SESSION` | el token de una sesión de management ya abierta ([abajo](#sessions)) |

Una credencial nunca es parte de la URL: `?apiKey=` o `user:pass@` es un error. Un flag queda en el historial del
shell, así que conviene el entorno: en un pipeline, los secretos del CI como `DATA_GATEWAY_API_KEY` o
`DATA_GATEWAY_TOKEN`. Qué es cada credencial en el gateway: [Seguridad](../../data-gateway/Security.md#authentication).

### Flags globales {#flags}

Todos los comandos los aceptan:

| Flag | Entorno | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | la URL del schema, o de la raíz del gateway |
| `--admin-url` | `DATA_GATEWAY_ADMIN_URL` | la URL de `management` (sesiones, administración) |
| `--schema` | `DATA_GATEWAY_SCHEMA` | la ruta del schema de un comando de management; por defecto, el path de `--url` |
| `--session` | `DATA_GATEWAY_SESSION` | el token de una sesión de management |
| `--api-key`, `--api-key-header` | `DATA_GATEWAY_API_KEY` | la API key, y su header (por defecto `X-Api-Key`) |
| `--token` | `DATA_GATEWAY_TOKEN` | el token, como `Authorization: Bearer` |
| `--profile`, `-p` | `DGW_PROFILE` | un gateway conocido por un nombre ([abajo](#profiles)) |
| `--config` | `DGW_CONFIG` | el archivo de los perfiles |
| `--stage` | | el stage de las consultas, o del comando de un stage (por defecto, el stage `default` del schema) |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (por defecto), `yaml`, `table`, `ndjson` o `raw` ([Scripting](Scripting.md#output)) |
| `--timeout` | | cuánto puede tardar una operación (por defecto `30s`; `2m`, `500ms`…) |
| `--header`, `-H` | | otro header de las peticiones, `"Name: value"` (repetible) |
| `--truncated` | | MCP: las filas de una lista cortadas en `mcp.maxRows` en lugar de fallar |
| | `TRACEPARENT` | el contexto W3C de la traza de quien ejecuta dgw (un pipeline, un script: el carrier de OpenTelemetry en el entorno), enviado con cada petición para que el gateway la continúe |
| `--compact` | | JSON en una línea |
| `--help`, `-h`; `--version` | | la ayuda de un comando, con sus flags y ejemplos; la versión de dgw |

Cada valor viene de la primera fuente que lo tiene: los flags, luego el perfil elegido con `--profile` o
`DGW_PROFILE`, luego el entorno, luego el perfil actual. Un perfil elegido por nombre gana sobre el entorno; el entorno
gana sobre el perfil actual.

## Perfiles {#profiles}

Un perfil nombra un gateway: sus URLs y los **nombres** de las variables que tienen sus credenciales, nunca las
credenciales mismas. Se guardan en `config.yaml`, en la carpeta de configuración del usuario (`~/.config/dgw` en
Linux, `~/Library/Application Support/dgw` en macOS, `%AppData%\dgw` en Windows), legible solo por su usuario;
`DGW_CONFIG` o `--config` eligen otro archivo.

```sh
dgw profile set local --url http://localhost:8080/northwind --api-key-env NORTHWIND_KEY
dgw profile set prod  --url https://api.example.com/data/northwind --admin-url https://admin.example.com \
  --token-env PROD_TOKEN --output table --timeout 1m
dgw profile use local          # the current one
dgw profile list -o table      # the current one marked
dgw profile show prod
dgw -p prod schema entities    # another one, for one command
dgw profile remove prod        # (rm)
```

| `dgw profile set <name>` | En el archivo | |
| --- | --- | --- |
| `--url` | `url` | la URL del schema, o de la raíz del gateway (obligatoria) |
| `--admin-url` | `adminUrl` | la URL de management |
| `--user` | `user` | el usuario de `dgw login`, y de `DATA_GATEWAY_PASSWORD` |
| `--api-key-env` | `apiKeyEnv` | la variable del entorno que tiene la API key |
| `--api-key-header` | `apiKeyHeader` | el header de la API key, cuando no es `X-Api-Key` |
| `--token-env` | `tokenEnv` | la variable del entorno que tiene el token |
| `--stage` | `stage` | el stage de las consultas |
| `--timeout` | `timeout` | cuánto puede tardar una operación (`30s`, `2m`) |
| `--output` | `output` | el formato de los resultados |

`set` cambia solo los flags dados; el primer perfil creado queda como el actual. Cuando la variable de
`--api-key-env` está vacía al ejecutar un comando, dgw avisa.

```yaml
# ~/.config/dgw/config.yaml
current: lab
profiles:
  lab:
    url: http://localhost:9291/lab
    adminUrl: http://localhost:9292
    apiKeyEnv: LAB_API_KEY
```

## Sesiones de management {#sessions}

Los comandos de management (los workspaces, los comandos de un stage, `build`, `read`, `jobs`) van a `--admin-url` con
una sesión del gateway. `dgw login` abre una y guarda solo su token, en `sessions.yaml` junto a los perfiles (legible
solo por su usuario; `DGW_SESSIONS` para otro archivo), por la URL de management. La sesión es del gateway: la guarda
en su estado, el IDE la lista y puede revocarla, y expira (`sessions.idleTimeout`, `maxLifetime` del gateway):
entonces `dgw login` de nuevo. Una sesión que el gateway dice terminada se olvida.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login                 # with the API key of the profile
dgw whoami                # the credential, its roles and, by schema, its roles, stages and actions
dgw session current
dgw logout
```

| Comando | |
| --- | --- |
| `login` | abre una sesión; la credencial es la primera dada: `--user` (su contraseña pedida sin eco, o `--password-stdin`), `--api-key-env`, `--token-env`; si no, la API key o el token del perfil o del entorno; si no, el `user` del perfil |
| `logout [--all]` | cierra la sesión en el gateway y olvida su token; `--all`, todas las sesiones de la credencial, en cualquier máquina |
| `session current` | esta sesión tal como la lista el gateway |
| `session list [--all]` | las sesiones de la credencial; `--all`, las de todas las credenciales (la acción `session.admin`) |
| `session revoke <id>…` | termina sesiones por su id (de la credencial, o cualquiera con `session.admin`) |
| `whoami` | con una URL de management, `/admin/me`: sus roles de la administración y, por schema, sus roles, stages y acciones; sin ella, el puerto de datos dice quién es la credencial |

```sh
dgw login --user modeler                                    # its password asked
echo "$MODELER_PASSWORD" | dgw login --user modeler --password-stdin
dgw login --api-key-env NORTHWIND_ADMIN_KEY
dgw -p prod login
dgw session list --all -o table
dgw session revoke 7f3c…
```

En un pipeline no hace falta hacer login: sin una sesión, la API key o el token abre una para el comando y la cierra al
terminar; `DATA_GATEWAY_SESSION` usa una ya abierta. Las sesiones en el gateway:
[Transportes](../../data-gateway/Transports.md#sessions).

## Lectura en streaming {#stream}

`dgw stream` escribe las filas de una lectura a medida que el gateway las lee, una por línea, sin el resultado entero
en memoria: [Comandos de datos](Data.md#stream).

## Build {#build}

`dgw build` escribe el código del dominio de un schema (el modelo, un repositorio por entidad, los metamodelos de las
consultas tipadas) para los clientes de Node.js, Java, Kotlin, C#, Python, Go y Rust: [Build](Build.md).

## Todavía no disponible {#not-yet}

Algunos comandos de dgw todavía no están disponibles en el Data Gateway, que los responde con 501: `queued` (la cola),
`approval` y el `--wait` de una aprobación, y `listen` de `queue.completed` / `queue.failed`. Los detalles:
[Comandos de datos](Data.md#not-yet). `subscribe`, `listen schema.statusChanged` ([por WebSocket](Data.md#subscribe))
y [`files`](Data.md#files) funcionan.
