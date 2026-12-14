# Línea de comandos: dgw {#dgw}

`dgw` (0.6.0) es la línea de comandos del Data Gateway: las consultas de λORM y las operaciones de un gateway desde una
terminal, un script o un pipeline, y el trabajo sobre un schema que hacía el viejo CLI `lambdaorm` (push, pull,
import, export, build…), ahora ejecutado por el gateway. Es un único binario estático para Linux, macOS y Windows, sin
nada que instalar junto a él. Está construido sobre el [cliente de Go](../go/index.md): los mismos transportes, operaciones y
códigos de error, y pasa la misma suite de conformidad, cada operación ejecutada como su comando.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

## Reemplaza al CLI lambdaorm {#lambdaorm}

El comando `lambdaorm` (`@lambdaorm/cli`) ejecutaba λORM en Node sobre un workspace local. Está obsoleto: el schema lo
sirve el Data Gateway, y `dgw` le pregunta al gateway, por la red y con la credencial de un usuario. Los comandos que
cambian un stage se ejecutan en el gateway como jobs, con una vista previa primero.

| `lambdaorm` | `dgw` |
| --- | --- |
| `lambdaorm init` | `dgw schema create <route> [--dialect … --connection-var …]` |
| `lambdaorm version` | `dgw version` |
| `lambdaorm schema` | `dgw schema get\|domain\|entities\|mappings\|stages\|views…`; el `lambdaORM.yaml`: `dgw schema file get\|put\|validate` |
| `lambdaorm build -l <language>` | `dgw build -l node\|java\|kotlin\|csharp\|python\|go\|rust --out <folder>` |
| `lambdaorm push` | `dgw push [--allow-destructive]` |
| `lambdaorm pull` | `dgw pull [--keep]` |
| `lambdaorm fetch` | `dgw fetch` (sale con 1 cuando las bases de datos y el schema difieren) |
| `lambdaorm read` | `dgw read [--source …]` |
| `lambdaorm introspect` | `dgw introspect -d @data.json -n <entity>` |
| `lambdaorm incorporate` | `dgw incorporate -d @data.json -n <entity>` |
| `lambdaorm drop` | `dgw drop --confirm <stage>` |
| `lambdaorm import` | `dgw import -d @data.json` |
| `lambdaorm export` | `dgw export [--save]` |
| `lambdaorm migrate` | `dgw migrate --list\|--to <version>` |
| `lambdaorm seed` | `dgw seed` |
| `lambdaorm test` | `dgw test [-f <functions>]` |
| `lambdaorm execute` | `dgw execute <query>` (`x`) |
| `lambdaorm script` | `dgw script <script>` |
| `lambdaorm plan`, `metadata`, `parameters`, `model`, `constraints` | `dgw plan`, `metadata`, `parameters`, `model`, `constraints` |
| `-w <workspace>`, `-s <stage>`, `-e <envfile>` | la ruta del schema en la URL (`--url`, `--schema`), `--stage`, las variables del workspace (`dgw schema variables set`) |

## Instalación {#install}

| Cómo | |
| --- | --- |
| Un binario | Linux, macOS y Windows, amd64 y arm64: [Descargas](../../Downloads.md#dgw), o los releases `packages/cli/v<version>` de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, con `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` (queda en `$(go env GOPATH)/bin`) |

```sh
tar -xzf dgw_0.6.0_linux_amd64.tar.gz
sudo install dgw_0.6.0_linux_amd64/dgw /usr/local/bin/
dgw version --client
```

Los binarios aún no están firmados: macOS dice que no puede verificar al desarrollador
(`xattr -d com.apple.quarantine dgw`), y Windows SmartScreen puede advertir. Autocompletado del shell:
`dgw completion bash|zsh|fish|powershell --help`.

## La conexión {#connection}

Un gateway tiene dos puertos: los datos (`http`, `webSocket`, `mcpHttp`: las consultas) y `management` (las sesiones y
la administración: los workspaces y los comandos de un stage).

| Flag | Entorno | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | la URL del schema: `http(s)://` REST, `ws(s)://` WebSocket, `mcp+http(s)://` MCP. Sin el schema (`http://host:8080`), la raíz del gateway (`schemas`) |
| `--api-key` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `--token` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer` |
| | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | un usuario y su contraseña, como `Authorization: Basic` (la contraseña solo desde el entorno) |
| `--admin-url` | `DATA_GATEWAY_ADMIN_URL` | la URL de `management` |
| `--schema` | `DATA_GATEWAY_SCHEMA` | el schema de los comandos de management (por defecto, el path de `--url`) |
| `--profile`, `-p` | `DGW_PROFILE` | un gateway conocido por un nombre (abajo) |
| `--stage`, `--timeout`, `--header "Name: value"` | | el stage, cuánto puede tardar una operación (30s), otra cabecera |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (por defecto), `yaml`, `table`, `ndjson` o `raw` |

Una credencial nunca es parte de la URL. Un flag queda en el historial del shell, así que es mejor el entorno: en un
pipeline, los secretos del CI como `DATA_GATEWAY_API_KEY` o `DATA_GATEWAY_TOKEN`.

### Perfiles y sesiones {#profiles}

Un perfil nombra un gateway: sus URLs y los **nombres** de las variables que tienen sus credenciales, nunca las
credenciales. Se guardan en `~/.config/dgw/config.yaml` (`DGW_CONFIG` o `--config` para otro archivo). Cada ajuste
viene de la primera fuente que lo tiene: los flags, el perfil elegido con `--profile` o `DGW_PROFILE`, el entorno, el
perfil actual.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab       # the current one
dgw login                 # a session of management: only its token is kept (sessions.yaml, 0600)
dgw whoami                # the credential, its roles, stages and actions
dgw logout
```

`dgw login` toma la credencial del perfil, o `--user` (su contraseña pedida sin eco, o `--password-stdin`),
`--api-key-env`, `--token-env`. En un pipeline sin sesión, la API key o el token abre una para el comando y la cierra
al terminar. `dgw session current|list|revoke` muestran y terminan sesiones.

## Comandos {#commands}

### Datos {#data-commands}

| Comando | |
| --- | --- |
| `execute <query>` (`exec`, `x`) | ejecuta una consulta de λORM: sus filas, o lo que responde una escritura |
| `stream <query>` (`st`) | lee una consulta en streaming, sus filas a medida que el gateway las lee ([abajo](#stream)) |
| `query <name>` (`q`), `queries` | una consulta con nombre (`Northwind.customersOf`); las que la credencial puede usar |
| `script <script>` | un script de λORM en una transacción (`scripts.enabled`) |
| `plan`, `metadata`, `model`, `parameters`, `constraints <query>` | lo que una consulta ejecutaría, leería, devolvería, necesitaría y comprobaría, sin ejecutarla |
| `schema get\|version\|domain\|views`, `schema entities\|enums\|sources\|stages [name]`, `schema mappings [mapping [entity]]` | el schema tal como lo cargó el gateway |
| `schema search <text>`, `schema describe <entity>…`, `schema typings` | nombres que contienen un texto; algunas entidades, dos líneas cada una; las declaraciones de TypeScript |
| `stage exists\|export\|import <stage>` | los datos de un stage por el puerto de datos (`exists` sale con 1 cuando el stage no existe) |
| `version [--client]`, `health`, `ping`, `schemas`, `whoami` | el gateway |
| `profile list\|show\|set\|use\|remove`, `completion` | la configuración |

`queued`, `approval`, `subscribe`, `listen` y `files` son comandos del gateway de Node: el gateway en Rust los
responde con 501 (aún no): la cola de `execute`, las aprobaciones, las suscripciones (SSE) y los archivos.

### Management {#management}

Con una sesión (`dgw login`) o una credencial, en el puerto `management`:

| Comando | |
| --- | --- |
| `schema list`, `schema create <route>`, `schema delete <route> --confirm <route>` | los workspaces del gateway |
| `schema file get\|put\|validate` | el `lambdaORM.yaml`, entero (`put` con la versión del último `get`; un conflicto muestra el diff) |
| `schema set\|add\|remove\|rename <at> …`, `schema references <at>` | un elemento del `lambdaORM.yaml` por su path, y lo que lo usa |
| `schema variables [set NAME[=value]…] [remove NAME…]` | las variables del workspace (nunca se muestra un valor) |
| `push`, `pull`, `fetch`, `read`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`, `seed`, `test`, `jobs [id]` | los comandos de λORM sobre un stage, ejecutados por el gateway como jobs |
| `build` | el código del dominio para un lenguaje ([abajo](#build)) |

Los comandos que cambian las bases de datos muestran su vista previa (en stderr) y preguntan; `--yes` ejecuta sin
preguntar, `--dry-run` solo la muestra. Sin una terminal ni `--yes` salen con 2. `--source` y `--entities` los
limitan, `--wait` espera a un comando que el schema ya está ejecutando. Sin `-o` dicen en palabras lo que hicieron;
con `-o json` dan el resultado del gateway. `--stage` elige el stage (por defecto, el stage `default` del schema). Lo que hace cada uno:
[Sincronización del schema](../../schema/SchemaSynchronization.md).

```sh
dgw push                                       # the tables of the stage, as the schema says
dgw execute 'Countries.bulkInsert().include(p => p.states)' -d @data.json > /dev/null
dgw export > default-export.json
dgw import -d @default-export.json
dgw drop --confirm default
```

### Build {#build}

`dgw build` escribe el código del dominio del schema, generado por el gateway, solo dentro de `--out`: el modelo y un
repositorio por entidad, y los metamodelos de las [consultas tipadas](../index.md#typed).

| `-l` | Lo que escribe | Para |
| --- | --- | --- |
| `node` (por defecto) | `model.ts`, un repositorio por entidad | [Node.js](../node/index.md) |
| `java`, `kotlin` | una clase por entidad, su repositorio y su metamodelo; `--jpa`: las clases con las anotaciones de JPA | [Java](../java/index.md) |
| `csharp` | `Model.cs`, `Metamodel.cs`, un repositorio por entidad | [C#](../csharp/index.md) |
| `python` | `model.py`, un repositorio por entidad, `__init__.py` | [Python](../python/index.md) |
| `go` | `model.go`, `metamodel.go`, un repositorio por entidad | [Go](../go/index.md) |
| `rust` | `model.rs`, un repositorio por entidad, `mod.rs` | [Rust](../rust/index.md) |

`--namespace` es el paquete o namespace (Go, C#, Java, Kotlin), `--view` el dominio de un `view.role`, `-m` solo el
modelo, `-r` solo los repositorios. El modelo se reescribe en cada build; un repositorio es tuyo una vez escrito.

```sh
dgw build -l java --out src/main/java/countries/domain
```

## La consulta y sus datos {#data}

La consulta, o el script, es el texto del argumento, un archivo (`@query.txt`) o stdin (`-`). Sus datos son `--data`
(`-d`): JSON, `@data.json` o `-`; y `--var name=value` (`-v`), repetido las veces necesarias, leído como JSON cuando es
JSON válido y como texto si no. Las opciones de la consulta: `--view`, `--context name=value`, `--include-null`,
`--include-empty`, `--stage`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw query Northwind.customersOf -v country=Germany -o ndjson | jq -r .name
```

## Salida y códigos de salida {#output}

| `-o` | |
| --- | --- |
| `json` | indentado (`--compact` para una línea) |
| `yaml` | |
| `table` | una lista de objetos en columnas; un objeto como clave y valor |
| `ndjson` | un elemento de una lista por línea (para `jq`, `split`, una cola) |
| `raw` | para el shell: un elemento por línea, sus valores separados por tabuladores |

```sh
dgw x 'Products.filter(p => p.price > 100).map(p => [p.name, p.price])' -o raw |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

Los errores van a stderr, con su código primero (`dgw: forbidden (ForbiddenError, 403): …`): los [códigos de los
clientes](../index.md#errors).

| Código de salida | |
| --- | --- |
| `0` | hecho |
| `1` | el gateway respondió un error, o una comprobación es falsa (`stage exists`, `fetch` con diferencias) |
| `2` | uso: un comando, un flag, datos que no son JSON, un perfil que no existe, falta una confirmación |
| `3` | sin conexión: no se llega al gateway |

## Lectura en streaming {#stream}

`dgw stream` (`st`) lee una consulta en streaming por `http(s)://` o `ws(s)://`: escribe las filas a medida que el
gateway las lee, una por línea con `-o ndjson` (su valor por defecto) o `raw`, sin el resultado entero en memoria.
`--batch-size` son las filas de cada lote (1 a 10 000), `--max-rows` el máximo de filas que puede dar la consulta, y
`--limit` detiene la lectura en el gateway después de esa cantidad de filas.

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
```

## En un pipeline {#pipeline}

```yaml
# GitHub Actions
- name: Wait for the gateway
  run: timeout 60 bash -c 'until dgw ping > /dev/null 2>&1; do sleep 2; done'
- name: Bring the databases to the schema
  run: dgw push --yes
- name: Check the data
  run: |
    count=$(dgw x 'Orders.filter(p => p.customerId == id).map(p => count(p.id))' -v id=ALFKI -o raw)
    test "$count" -gt 0
  env:
    DATA_GATEWAY_URL: ${{ vars.GATEWAY_URL }}
    DATA_GATEWAY_ADMIN_URL: ${{ vars.GATEWAY_ADMIN_URL }}
    DATA_GATEWAY_TOKEN: ${{ secrets.GATEWAY_TOKEN }}
```

## Labs {#labs}

Los [labs del CLI](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli), cada uno un gateway en docker
compose y `dgw`:

| Lab | |
| --- | --- |
| [Simple](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple) | servir un schema, push, bulkInsert desde un archivo, export e import |
| [Extend Model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) | entidades abstractas; filtros, includes, proyecciones y agrupaciones |
| [Two stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages) | dos sources con mappings distintos, `--stage` |
| [Two data sources, the same query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) | un stage sobre dos bases de datos, `dgw plan` |
| [Northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind) | la base de datos Northwind, consultas con `--var` y `-o table` |
| [Northwind, multiple data sources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) | MariaDB, PostgreSQL y MongoDB en una consulta |
| [Northwind, multiple stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages) | varios sources y stages, export e import entre ellos |
| [Northwind, CQRS](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) | tres stages y un listener que mantiene uno al día |
| [Client](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/09-client) | el gateway como servicio: `dgw` y `curl` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) | `dgw read` y `dgw fetch` |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) | `dgw pull` |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) | `dgw introspect` |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) | `dgw incorporate` |
