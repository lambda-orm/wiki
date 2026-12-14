# dgw en scripts y pipelines {#scripting}

dgw está hecho para llamarse desde un script de shell, un `Makefile` o un pipeline: los resultados van a stdout en el
formato pedido, los errores a stderr con su código primero, y el código de salida dice qué pasó.

## Formatos de salida {#output}

`-o` (`--output`), el `output` del perfil o `DGW_OUTPUT` eligen el formato; `json` por defecto.

| `-o` | |
| --- | --- |
| `json` | indentado, con las claves en el orden en que las da el gateway; `--compact` para una línea |
| `yaml` | YAML en bloques, las claves en el mismo orden |
| `table` | una lista de objetos en columnas (las claves de todos, en el orden en que aparecen); un objeto en dos columnas, clave y valor; un valor que es un objeto o una lista, como JSON |
| `ndjson` | un elemento de una lista por línea (para `jq`, `split`, una cola) |
| `raw` | para el shell: un elemento de una lista por línea, sus valores separados por tabs; un objeto solo, un valor por línea; `null` vacío |

```sh
dgw x 'Products.map(p => [p.name, p.price]).page(1,3)' -o table
NAME                          PRICE
Chai                          18
Chang                         19
Aniseed Syrup                 10

dgw x 'Products.map(p => [p.name, p.price]).page(1,3)' -o ndjson
{"name":"Chai","price":18}
{"name":"Chang","price":19}
{"name":"Aniseed Syrup","price":10}
```

```sh
# raw: read the values in the shell
dgw x 'Products.filter(p => p.price > 100).map(p => [p.name, p.price])' -o raw |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done

# a single value
count=$(dgw x 'Orders.map(p => count(p.id))' -o raw)

# jq on ndjson
dgw query Northwind.customersOf -v country=Germany -o ndjson | jq -r .name
```

`dgw stream` escribe `ndjson` por defecto, a medida que llegan las filas ([Comandos de datos](Data.md#stream)). Los
comandos de un stage, sin `-o`, dicen en palabras lo que hicieron; con `-o json` dan el resultado del gateway
([Schema y stages](Schema.md#preview)).

## Errores {#errors}

Los errores van a stderr, con el código del error primero, su nombre y estado, el código de la base de datos cuando
lo hay, y el mensaje; para un nombre que no existe, los más parecidos:

```text
dgw: forbidden (ForbiddenError, 403): …
dgw: not_found (NotFoundError, 404): …
  Prodcts doesn't exist; did you mean Products?
```

Los códigos son los mismos que los de los errores de todos los clientes:

| Código | Cuándo |
| --- | --- |
| `invalid` | 400, 415 o 422: la consulta, el modelo o un valor están mal |
| `unauthorized` | 401: sin credencial, o una incorrecta |
| `forbidden` | 403: a la credencial le falta el permiso |
| `not_found` | 404: un nombre que el schema no tiene |
| `unique`, `foreign_key`, `conflict` | 409: una clave única, una clave foránea, cualquier otro conflicto |
| `timeout` | 408 o 504, o se agotó `--timeout` |
| `too_large`, `rate_limited`, `unavailable`, `internal` | 413, 429, 503 (el schema no está listo), cualquier otro estado |
| `truncated` | MCP: la lista se cortó en `mcp.maxRows` (`--truncated` toma las filas cortadas) |
| `unsupported` | la operación no está en ese transporte |
| `transport` | la conexión falló |

```sh
if ! out=$(dgw x 'Categories.insert()' -d @category.json 2>&1); then
  case "$out" in
    "dgw: unique"*) echo "already there" ;;
    *) echo "$out" >&2; exit 1 ;;
  esac
fi
```

## Códigos de salida {#exit}

| Código de salida | |
| --- | --- |
| `0` | hecho |
| `1` | el gateway respondió un error, o una comprobación es falsa: `stage exists` de un stage sin estado, `fetch` con diferencias, `health` no está bien, `schema file validate` con problemas, `schema file put` de una versión que cambió, `test` con un fallo, un job que falló, una confirmación respondida que no |
| `2` | uso: un comando o un flag que no existe, un argumento que falta, datos que no son JSON, un perfil que no existe, sin URL, una confirmación necesaria sin terminal (`--yes`) |
| `3` | sin conexión: no se puede llegar al gateway (rechazada, cerrada, un handshake rechazado) |

```sh
dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
dgw fetch > /dev/null || echo "the database drifted from the schema"
until dgw ping > /dev/null 2>&1; do sleep 2; done
```

## En un pipeline {#pipeline}

- Las credenciales desde los secretos del CI, como `DATA_GATEWAY_API_KEY`, `DATA_GATEWAY_TOKEN` o
  `DATA_GATEWAY_USER` + `DATA_GATEWAY_PASSWORD`: nunca como flags.
- Sin `dgw login`: sin una sesión, la credencial abre una para cada comando de management y la cierra al terminar; o
  `DATA_GATEWAY_SESSION` con una abierta antes.
- `--yes` en los comandos que preguntan (`push`, `pull`, `import`, `seed`, `migrate --to`…), `--confirm <stage>` en
  `drop`; `--dry-run` para ver la vista previa en un pull request sin cambiar nada.
- `--wait` cuando puede haber otro job del schema en ejecución.

```yaml
# GitHub Actions
jobs:
  schema:
    runs-on: ubuntu-latest
    env:
      DATA_GATEWAY_URL: ${{ vars.GATEWAY_URL }}
      DATA_GATEWAY_ADMIN_URL: ${{ vars.GATEWAY_ADMIN_URL }}
      DATA_GATEWAY_TOKEN: ${{ secrets.GATEWAY_TOKEN }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-go@v5
        with: { go-version: stable }
      - name: Install dgw
        run: go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
      - name: Wait for the gateway
        run: timeout 60 bash -c 'until dgw ping > /dev/null 2>&1; do sleep 2; done'
      - name: What the push would run
        run: dgw push --dry-run
      - name: Bring the databases to the schema
        run: dgw push --yes --wait
      - name: Seed the stage if empty
        run: dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
      - name: Check that the database didn't drift
        run: dgw fetch
      - name: Run the tests of the schema
        run: dgw test
      - name: Check the data
        run: |
          count=$(dgw x 'Orders.filter(p => p.customerId == id).map(p => count(p.id))' -v id=ALFKI -o raw)
          test "$count" -gt 0
```

```sh
# a backup of a stage, every night
dgw -p prod export --stage default --compact > "backup-$(date +%F).json"

# the generated code is up to date with the schema
dgw build -l go -m --out domain && git diff --exit-code domain
```

## Viniendo del comando lambdaorm {#lambdaorm}

Cada comando de `lambdaorm` y su lugar en `dgw`. dgw le pregunta al gateway por la red: el workspace es del gateway,
elegido por la ruta del schema.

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
| `-w <workspace>`, `-s <stage>`, `-e <envfile>` | la ruta del schema (`--url`, `--schema`), `--stage`, las variables del workspace (`dgw schema variables set`) |
