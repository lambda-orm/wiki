# Línea de comandos: dgw {#dgw}

`dgw` ejecuta las consultas de λORM y las operaciones de un Data Gateway desde una terminal, un script o un pipeline. Es
un único binario estático, sin nada que instalar junto a él (ni Node, ni runtime), para Linux, macOS y Windows. Está
construido sobre el [cliente de Go](ClientGo.md), así que tiene los mismos cinco transportes (el esquema de la URL elige
REST, WebSocket o MCP), las mismas operaciones y los mismos códigos de error, y pasa la misma suite de conformidad, cada
operación ejecutada como su comando.

No es la [CLI de λORM](../cli/index.md) (`lambdaorm`), que trabaja sobre un esquema y sus bases de datos desde un
proyecto; `dgw` trabaja sobre un gateway, por la red, con la credencial de un usuario.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

## Instalar {#install}

| Cómo | |
| --- | --- |
| Un binario | Linux, macOS y Windows, amd64 y arm64: [Descargas](../Downloads.md#dgw), o los releases de [`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, con `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest` |

En Linux y macOS, descomprímelo y pon `dgw` en el `PATH` (en Windows, el `dgw.exe` del `.zip` en una carpeta del `PATH`):

```sh
tar -xzf dgw_0.2.0_linux_amd64.tar.gz          # una carpeta dgw_0.2.0_linux_amd64/ con dgw, README.md y LICENSE
sudo install dgw_0.2.0_linux_amd64/dgw /usr/local/bin/
dgw version --client
```

Los binarios todavía no están firmados: macOS dice que no puede verificar al desarrollador
(`xattr -d com.apple.quarantine dgw`), y Windows SmartScreen puede avisar (**Más información** → **Ejecutar de todas
formas**). `checksums.txt` tiene el SHA-256 de cada archivo (`sha256sum -c checksums.txt --ignore-missing`).

Autocompletado del shell: `dgw completion bash|zsh|fish|powershell --help`.

## La conexión {#connection}

| Flag | Entorno | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | la URL del esquema: `http(s)://` REST, `ws(s)://` JSON-RPC sobre WebSocket, `mcp+http(s)://` MCP Streamable HTTP, `mcp+sse(s)://` MCP HTTP+SSE, `mcp+ws(s)://` MCP sobre WebSocket. Sin el esquema (`http://host:8080`), la raíz del gateway (`schemas`) |
| `--api-key` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` (o `--api-key-header`) |
| `--token` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer` |
| `--profile`, `-p` | `DGW_PROFILE` | un gateway conocido por un nombre (abajo) |
| `--stage`, `--timeout`, `--header "Name: value"` | | el stage de las consultas, cuánto puede tardar una operación (por defecto 30s), otra cabecera |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (por defecto), `yaml`, `table`, `ndjson` o `raw` |

Una credencial nunca es parte de la URL (`?apiKey=` o `user:pass@` es un error). Un flag queda en el historial del
shell, así que prefiere el entorno: en un pipeline, los secretos del CI como `DATA_GATEWAY_API_KEY` o
`DATA_GATEWAY_TOKEN`.

### Perfiles {#profiles}

Un perfil nombra un gateway: su URL y los **nombres** de las variables que tienen sus credenciales, nunca las
credenciales mismas. Se guardan en `~/.config/dgw/config.yaml` (`DGW_CONFIG` o `--config` para otro archivo), que solo
su usuario puede leer.

```sh
dgw profile set local --url http://localhost:8080/ --api-key-env NORTHWIND_KEY
dgw profile set prod  --url https://api.example.com/data/northwind --token-env PROD_TOKEN --output table
dgw profile use local          # el actual
dgw profile list
dgw -p prod schema entities    # otro, para un comando
```

Cada ajuste viene de la primera fuente que lo tiene: los flags, después el perfil elegido con `--profile` o
`DGW_PROFILE`, después el entorno, después el perfil actual.

## Comandos {#commands}

| Comando | |
| --- | --- |
| `execute <query>` (`exec`, `x`) | ejecuta una consulta de λORM: sus filas, o lo que responde una escritura |
| `stream <query>` (`st`) | lee una consulta en streaming: sus filas a medida que el gateway las lee, una por línea (gateway ≥ 8.2) |
| `query <name>` (`q`), `queries` | una consulta de los proyectos del esquema por su nombre (`Northwind.customersOf`); las que la credencial puede usar |
| `script <script>` | un script de λORM en una transacción (`scripts.enabled`) |
| `queued <query> --topic <topic>` | encola una consulta: el gateway la ejecuta en segundo plano |
| `plan`, `metadata`, `model`, `parameters`, `constraints <query>` | lo que una consulta ejecutaría, leería, devolvería, necesitaría y verificaría, sin ejecutarla |
| `approval <id> [--wait]` | el estado de una escritura que espera a que una persona la apruebe |
| `subscribe --entity <e> \| --query <q> \| --name <n>` | las escrituras de una entidad, o el resultado de una consulta cada vez que cambia, como NDJSON (`ws://`) |
| `listen <event>…` | las notificaciones del gateway (`schema.statusChanged`, `queue.completed`, `queue.failed`) como NDJSON (`ws://`) |
| `schema get\|version\|domain\|views` | el esquema tal como lo cargó el gateway |
| `schema entities\|enums\|sources\|stages [name]`, `schema mappings [mapping [entity]]` | todos, o uno |
| `schema search <text>`, `schema describe <entity>…` | los nombres que contienen un texto; algunas entidades, dos líneas cada una |
| `schema typings` | las declaraciones TypeScript del dominio (`> model.d.ts`) |
| `stage exists\|export\|import <stage>` | los datos de un stage (`exists` sale con 1 cuando el stage no existe) |
| `files list`, `files upload <entity> <property> <file>`, `files url <entity> <property> <key>` | los archivos de una propiedad: subir uno (dgw envía sus bytes al almacenamiento e imprime su clave), una URL para leer uno |
| `version [--client]`, `health`, `ping`, `schemas`, `whoami` | el gateway: su versión, si está bien, si responde, sus esquemas (en su raíz), la credencial |
| `profile list\|show\|set\|use\|remove`, `completion` | la configuración |

`dgw <command> --help` tiene los flags y los ejemplos de cada uno.

### La consulta y sus datos {#data}

La consulta, o el script, es el texto del argumento, el contenido de un archivo (`@query.txt`) o stdin (`-`). Sus datos
son `--data` (`-d`): JSON, `@data.json` o `-`. Puedes agregar `--var name=value` (`-v`), repetido cuantas veces haga
falta: el valor se lee como JSON cuando es JSON válido (`50`, `true`, `null`, `[1,2]`, `"50"`), y como texto si no. Las
opciones de la consulta: `--view`, `--context name=value`, `--include-null`, `--include-empty`, `--stage`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw query Northwind.customersOf -v country=Germany -o ndjson | jq -r .name
```

Una escritura que espera aprobación (`approval.required` en el gateway) responde `{ approval, status: "pending" }`. Con
`--wait`, dgw pregunta hasta que una persona decide, imprime el resultado, y sale con 1 cuando la escritura se rechaza o
vence.

### Salida para scripts {#output}

| `-o` | |
| --- | --- |
| `json` | con sangría (`--compact` para una línea); las claves en el orden en que las da el gateway |
| `yaml` | |
| `table` | una lista de objetos en columnas; un objeto como clave y valor |
| `ndjson` | un elemento de una lista por línea (para `jq`, `split`, una cola) |
| `raw` | para el shell: un elemento de una lista por línea, sus valores separados por tabulaciones (`while IFS=$'\t' read -r name price`); un objeto solo, un valor por línea |

```sh
dgw x 'Products.filter(p => p.price > 100).map(p => [p.name, p.price])' -o raw |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

Los errores van a stderr, con su código primero (`dgw: forbidden (ForbiddenError, 403): …`). Los códigos son los mismos
que los de los errores de los clientes (`invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`,
`conflict`, `timeout`, …).

| Código de salida | |
| --- | --- |
| `0` | hecho |
| `1` | el gateway respondió un error, o una comprobación es falsa (`stage exists`, una aprobación rechazada) |
| `2` | uso: un comando, un flag, datos que no son JSON, un perfil que no existe |
| `3` | sin conexión: no se puede llegar al gateway |

### Leer en streaming {#stream}

Desde 0.2.0, `dgw stream` (`st`) lee una consulta en streaming, de un gateway 8.2 o posterior por `http(s)://` o
`ws(s)://`: escribe las filas a medida que el gateway las lee, una por línea con `-o ndjson` (su valor por defecto) o
`raw`, sin el resultado entero en memoria; `json`, `yaml` y `table` esperan a todas. `--batch-size` son las filas de
cada lote (de 1 a 10 000), `--max-rows` las filas que la consulta puede dar como máximo (más es un error), y `--limit`
detiene la lectura en el gateway después de esa cantidad de filas. Un error después de las primeras filas llega
después de ellas, con su código de salida.

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
dgw st 'Products.map(p => [p.name, p.price])' -o raw --limit 10 |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

### En un pipeline {#pipeline}

```yaml
# GitHub Actions
- name: Wait for the gateway
  run: timeout 60 bash -c 'until dgw ping > /dev/null 2>&1; do sleep 2; done'
- name: Seed the stage if empty
  run: dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
- name: Check the data
  run: |
    count=$(dgw x 'Orders.filter(p => p.customerId == id).map(p => count(p.id))' -v id=ALFKI -o raw)
    test "$count" -gt 0
  env:
    DATA_GATEWAY_URL: ${{ vars.GATEWAY_URL }}
    DATA_GATEWAY_TOKEN: ${{ secrets.GATEWAY_TOKEN }}
```

La suite de los clientes, el código fuente y el registro de cambios de `dgw` están en
[`packages/cli`](https://github.com/lambda-orm/data-gateway/tree/main/packages/cli) del repositorio del gateway;
[`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli) es su espejo, con los releases.
