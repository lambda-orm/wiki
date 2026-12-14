# dgw in scripts and pipelines {#scripting}

dgw is made to be called from a shell script, a `Makefile` or a pipeline: the results go to stdout in the format
asked for, the errors to stderr with their code first, and the exit code says what happened.

## Output formats {#output}

`-o` (`--output`), the `output` of the profile or `DGW_OUTPUT` choose the format; `json` by default.

| `-o` | |
| --- | --- |
| `json` | indented, with the keys in the order the gateway gives them; `--compact` for one line |
| `yaml` | YAML in blocks, the keys in the same order |
| `table` | a list of objects in columns (the keys of all of them, in the order they appear); an object in two columns, key and value; a value that is an object or a list, as JSON |
| `ndjson` | one element of a list per line (for `jq`, `split`, a queue) |
| `raw` | for the shell: one element of a list per line, its values separated by tabs; an object alone, one value per line; `null` empty |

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

`dgw stream` writes `ndjson` by default, as the rows come ([Data commands](Data.md#stream)). The commands of a stage,
without `-o`, say in words what they did; with `-o json` they give the result of the gateway
([Schema and stages](Schema.md#preview)).

## Errors {#errors}

Errors go to stderr, with the code of the error first, its name and status, the code of the database when there is
one, and the message; for a name that doesn't exist, the closest ones:

```text
dgw: forbidden (ForbiddenError, 403): …
dgw: not_found (NotFoundError, 404): …
  Prodcts doesn't exist; did you mean Products?
```

The codes are the same as the errors of every client:

| Code | When |
| --- | --- |
| `invalid` | 400, 415 or 422: the query, the model or a value is wrong |
| `unauthorized` | 401: no credential, or a wrong one |
| `forbidden` | 403: the credential lacks the permission |
| `not_found` | 404: a name the schema doesn't have |
| `unique`, `foreign_key`, `conflict` | 409: a unique key, a foreign key, any other conflict |
| `timeout` | 408 or 504, or `--timeout` ran out |
| `too_large`, `rate_limited`, `unavailable`, `internal` | 413, 429, 503 (the schema is not ready), any other status |
| `truncated` | MCP: the list was cut at `mcp.maxRows` (`--truncated` takes the rows cut) |
| `unsupported` | the operation is not on that transport |
| `transport` | the connection failed |

```sh
if ! out=$(dgw x 'Categories.insert()' -d @category.json 2>&1); then
  case "$out" in
    "dgw: unique"*) echo "already there" ;;
    *) echo "$out" >&2; exit 1 ;;
  esac
fi
```

## Exit codes {#exit}

| Exit code | |
| --- | --- |
| `0` | done |
| `1` | the gateway answered an error, or a check is false: `stage exists` of a stage without state, `fetch` with differences, `health` not well, `schema file validate` with issues, `schema file put` of a version that changed, `test` with a failure, a job that failed, a confirmation answered no |
| `2` | usage: a command or a flag that doesn't exist, a missing argument, data that is not JSON, a profile that doesn't exist, no URL, a confirmation needed without a terminal (`--yes`) |
| `3` | no connection: the gateway can't be reached (refused, closed, a handshake rejected) |

```sh
dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
dgw fetch > /dev/null || echo "the database drifted from the schema"
until dgw ping > /dev/null 2>&1; do sleep 2; done
```

## In a pipeline {#pipeline}

- The credentials from the secrets of the CI, as `DATA_GATEWAY_API_KEY`, `DATA_GATEWAY_TOKEN` or
  `DATA_GATEWAY_USER` + `DATA_GATEWAY_PASSWORD`: never as flags.
- No `dgw login`: without a session, the credential opens one for each command of management and closes it at its
  end; or `DATA_GATEWAY_SESSION` with one opened before.
- `--yes` on the commands that ask (`push`, `pull`, `import`, `seed`, `migrate --to`…), `--confirm <stage>` on `drop`;
  `--dry-run` to see the preview in a pull request without changing anything.
- `--wait` when another job of the schema may be running.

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

## Coming from the lambdaorm command {#lambdaorm}

Each command of `lambdaorm` and its place in `dgw`. dgw asks the gateway over the network: the workspace is the
gateway's, chosen by the route of the schema.

| `lambdaorm` | `dgw` |
| --- | --- |
| `lambdaorm init` | `dgw schema create <route> [--dialect … --connection-var …]` |
| `lambdaorm version` | `dgw version` |
| `lambdaorm schema` | `dgw schema get\|domain\|entities\|mappings\|stages\|views…`; the `lambdaORM.yaml`: `dgw schema file get\|put\|validate` |
| `lambdaorm build -l <language>` | `dgw build -l node\|java\|kotlin\|csharp\|python\|go\|rust --out <folder>` |
| `lambdaorm push` | `dgw push [--allow-destructive]` |
| `lambdaorm pull` | `dgw pull [--keep]` |
| `lambdaorm fetch` | `dgw fetch` (exit 1 when the databases and the schema differ) |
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
| `-w <workspace>`, `-s <stage>`, `-e <envfile>` | the route of the schema (`--url`, `--schema`), `--stage`, the variables of the workspace (`dgw schema variables set`) |
