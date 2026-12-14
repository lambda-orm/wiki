# Command line: dgw {#dgw}

`dgw` (0.6.0) is the command line of the Data Gateway: the queries of λORM and the operations of a gateway from a
terminal, a script or a pipeline, and the work on a schema that the old `lambdaorm` CLI did (push, pull, import,
export, build…), now run by the gateway. It is one static binary for Linux, macOS and Windows, with nothing to install
alongside it. It is built on the [Go client](../go/index.md): the same transports, operations and error codes, and it passes
the same conformance suite, each operation run as its command.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

## It replaces the lambdaorm CLI {#lambdaorm}

The `lambdaorm` command (`@lambdaorm/cli`) ran λORM in Node on a local workspace. It is deprecated: the schema is
served by the Data Gateway, and `dgw` asks the gateway, over the network and with the credential of a user. The
commands that change a stage run in the gateway as jobs, with a preview first.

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
| `-w <workspace>`, `-s <stage>`, `-e <envfile>` | the route of the schema in the URL (`--url`, `--schema`), `--stage`, the variables of the workspace (`dgw schema variables set`) |

## Install {#install}

| How | |
| --- | --- |
| A binary | Linux, macOS and Windows, amd64 and arm64: [Downloads](../../Downloads.md#dgw), or the releases `packages/cli/v<version>` of [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, with `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` (it lands in `$(go env GOPATH)/bin`) |

```sh
tar -xzf dgw_0.6.0_linux_amd64.tar.gz
sudo install dgw_0.6.0_linux_amd64/dgw /usr/local/bin/
dgw version --client
```

The binaries are not signed yet: macOS says it can't verify the developer (`xattr -d com.apple.quarantine dgw`), and
Windows SmartScreen may warn. Shell completion: `dgw completion bash|zsh|fish|powershell --help`.

## The connection {#connection}

A gateway has two ports: the data (`http`, `webSocket`, `mcpHttp`: the queries) and `management` (the sessions and the
administration: the workspaces and the commands of a stage).

| Flag | Environment | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | the URL of the schema: `http(s)://` REST, `ws(s)://` WebSocket, `mcp+http(s)://` MCP. Without the schema (`http://host:8080`), the root of the gateway (`schemas`) |
| `--api-key` | `DATA_GATEWAY_API_KEY` | sent as `X-Api-Key` |
| `--token` | `DATA_GATEWAY_TOKEN` | sent as `Authorization: Bearer` |
| | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | a user and its password, as `Authorization: Basic` (the password only from the environment) |
| `--admin-url` | `DATA_GATEWAY_ADMIN_URL` | the URL of `management` |
| `--schema` | `DATA_GATEWAY_SCHEMA` | the schema of the commands of management (by default, the path of `--url`) |
| `--profile`, `-p` | `DGW_PROFILE` | a gateway known by a name (below) |
| `--stage`, `--timeout`, `--header "Name: value"` | | the stage, how long an operation can take (30s), another header |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (default), `yaml`, `table`, `ndjson` or `raw` |

A credential is never part of the URL. A flag stays in the history of the shell, so prefer the environment: in a
pipeline, the secrets of the CI as `DATA_GATEWAY_API_KEY` or `DATA_GATEWAY_TOKEN`.

### Profiles and sessions {#profiles}

A profile names a gateway: its URLs and the **names** of the variables that have its credentials, never the
credentials. They are kept in `~/.config/dgw/config.yaml` (`DGW_CONFIG` or `--config` for another file). Each setting
comes from the first source that has it: the flags, the profile chosen with `--profile` or `DGW_PROFILE`, the
environment, the current profile.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab       # the current one
dgw login                 # a session of management: only its token is kept (sessions.yaml, 0600)
dgw whoami                # the credential, its roles, stages and actions
dgw logout
```

`dgw login` takes the credential of the profile, or `--user` (its password asked without echo, or
`--password-stdin`), `--api-key-env`, `--token-env`. In a pipeline without a session, the API key or the token opens
one for the command and closes it at its end. `dgw session current|list|revoke` show and end sessions.

## Commands {#commands}

### Data {#data-commands}

| Command | |
| --- | --- |
| `execute <query>` (`exec`, `x`) | runs a query of λORM: its rows, or what a write answers |
| `stream <query>` (`st`) | reads a query in streaming, its rows as the gateway reads them ([below](#stream)) |
| `query <name>` (`q`), `queries` | a named query (`Northwind.customersOf`); the ones the credential can use |
| `script <script>` | a script of λORM in one transaction (`scripts.enabled`) |
| `plan`, `metadata`, `model`, `parameters`, `constraints <query>` | what a query would run, read, return, need and check, without running it |
| `schema get\|version\|domain\|views`, `schema entities\|enums\|sources\|stages [name]`, `schema mappings [mapping [entity]]` | the schema as the gateway loaded it |
| `schema search <text>`, `schema describe <entity>…`, `schema typings` | names that contain a text; some entities, two lines each; the TypeScript declarations |
| `stage exists\|export\|import <stage>` | the data of a stage over the data port (`exists` exits with 1 when the stage doesn't exist) |
| `version [--client]`, `health`, `ping`, `schemas`, `whoami` | the gateway |
| `profile list\|show\|set\|use\|remove`, `completion` | the configuration |

`queued`, `approval`, `subscribe`, `listen` and `files` are commands of the Node gateway: the gateway in Rust answers
them with 501 (not yet): the queue of `execute`, the approvals, the subscriptions (SSE) and the files.

### Management {#management}

With a session (`dgw login`) or a credential, on the `management` port:

| Command | |
| --- | --- |
| `schema list`, `schema create <route>`, `schema delete <route> --confirm <route>` | the workspaces of the gateway |
| `schema file get\|put\|validate` | the `lambdaORM.yaml`, whole (`put` with the version of the last `get`; a conflict shows the diff) |
| `schema set\|add\|remove\|rename <at> …`, `schema references <at>` | an element of the `lambdaORM.yaml` by its path, and what uses it |
| `schema variables [set NAME[=value]…] [remove NAME…]` | the variables of the workspace (never a value shown) |
| `push`, `pull`, `fetch`, `read`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`, `seed`, `test`, `jobs [id]` | the commands of λORM on a stage, run by the gateway as jobs |
| `build` | the code of the domain for a language ([below](#build)) |

The commands that change the databases show their preview (on stderr) and ask; `--yes` runs without asking, `--dry-run`
only shows it. Without a terminal nor `--yes` they exit with 2. `--source` and `--entities` limit them, `--wait` waits
for a command the schema is already running. Without `-o` they say in words what they did; with `-o json` they give
the result of the gateway. `--stage` chooses the stage (by default, the stage `default` of the schema). What each one does:
[Schema synchronization](../../schema/SchemaSynchronization.md).

```sh
dgw push                                       # the tables of the stage, as the schema says
dgw execute 'Countries.bulkInsert().include(p => p.states)' -d @data.json > /dev/null
dgw export > default-export.json
dgw import -d @default-export.json
dgw drop --confirm default
```

### Build {#build}

`dgw build` writes the code of the domain of the schema, generated by the gateway, only inside `--out`: the model and a
repository per entity, and the metamodels of the [typed queries](../index.md#typed).

| `-l` | What it writes | For |
| --- | --- | --- |
| `node` (default) | `model.ts`, a repository per entity | [Node.js](../node/index.md) |
| `java`, `kotlin` | a class per entity, its repository and its metamodel; `--jpa`: the classes with the annotations of JPA | [Java](../java/index.md) |
| `csharp` | `Model.cs`, `Metamodel.cs`, a repository per entity | [C#](../csharp/index.md) |
| `python` | `model.py`, a repository per entity, `__init__.py` | [Python](../python/index.md) |
| `go` | `model.go`, `metamodel.go`, a repository per entity | [Go](../go/index.md) |
| `rust` | `model.rs`, a repository per entity, `mod.rs` | [Rust](../rust/index.md) |

`--namespace` is the package or namespace (Go, C#, Java, Kotlin), `--view` the domain of one `view.role`, `-m` only the
model, `-r` only the repositories. The model is rewritten on each build; a repository is yours once written.

```sh
dgw build -l java --out src/main/java/countries/domain
```

## The query and its data {#data}

The query, or the script, is the text of the argument, a file (`@query.txt`) or stdin (`-`). Its data is `--data`
(`-d`): JSON, `@data.json` or `-`; and `--var name=value` (`-v`), repeated as needed, read as JSON when it is valid
JSON and as a text otherwise. The options of the query: `--view`, `--context name=value`, `--include-null`,
`--include-empty`, `--stage`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw query Northwind.customersOf -v country=Germany -o ndjson | jq -r .name
```

## Output and exit codes {#output}

| `-o` | |
| --- | --- |
| `json` | indented (`--compact` for one line) |
| `yaml` | |
| `table` | a list of objects in columns; an object as key and value |
| `ndjson` | one element of a list per line (for `jq`, `split`, a queue) |
| `raw` | for the shell: one element per line, its values separated by tabs |

```sh
dgw x 'Products.filter(p => p.price > 100).map(p => [p.name, p.price])' -o raw |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

Errors go to stderr, with their code first (`dgw: forbidden (ForbiddenError, 403): …`): the [codes of the
clients](../index.md#errors).

| Exit code | |
| --- | --- |
| `0` | done |
| `1` | the gateway answered an error, or a check is false (`stage exists`, `fetch` with differences) |
| `2` | usage: a command, a flag, data that is not JSON, a profile that doesn't exist, a confirmation missing |
| `3` | no connection: the gateway can't be reached |

## Reading in streaming {#stream}

`dgw stream` (`st`) reads a query in streaming over `http(s)://` or `ws(s)://`: it writes the rows as the gateway reads
them, one per line with `-o ndjson` (its default) or `raw`, without the whole result in memory. `--batch-size` is the
rows of each batch (1 to 10 000), `--max-rows` the most rows the query may give, and `--limit` stops the read in the
gateway after that many rows.

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
```

## In a pipeline {#pipeline}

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

The [CLI labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli), each one a gateway in docker
compose and `dgw`:

| Lab | |
| --- | --- |
| [Simple](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple) | serve a schema, push, bulkInsert from a file, export and import |
| [Extend Model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) | abstract entities; filters, includes, projections and groups |
| [Two stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages) | two sources with different mappings, `--stage` |
| [Two data sources, the same query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) | a stage over two databases, `dgw plan` |
| [Northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind) | the Northwind database, queries with `--var` and `-o table` |
| [Northwind, multiple data sources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) | MariaDB, PostgreSQL and MongoDB in one query |
| [Northwind, multiple stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages) | several sources and stages, export and import between them |
| [Northwind, CQRS](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) | three stages and a listener that keeps one in step |
| [Client](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/09-client) | the gateway as a service: `dgw` and `curl` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) | `dgw read` and `dgw fetch` |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) | `dgw pull` |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) | `dgw introspect` |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) | `dgw incorporate` |
