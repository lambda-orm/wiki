# Command line: dgw {#dgw}

`dgw` runs the queries of λORM and the operations of a Data Gateway from a terminal, a script or a pipeline. It is one
static binary, with nothing to install alongside it (no Node, no runtime), for Linux, macOS and Windows. It is built
on the [Go client](ClientGo.md), so it has the same five transports (the scheme of the URL chooses REST, WebSocket or
MCP), the same operations and the same error codes, and it passes the same conformance suite, each operation run as
its command.

It is not the [CLI of λORM](../cli/index.md) (`lambdaorm`), which works on a schema and its databases from a project;
`dgw` works on a gateway, over the network, with the credential of a user.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

## Install {#install}

| How | |
| --- | --- |
| A binary | Linux, macOS and Windows, amd64 and arm64: [Downloads](../Downloads.md#dgw), or the releases of [`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, with `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest` |

On Linux and macOS, unpack it and put `dgw` in the `PATH` (on Windows, the `dgw.exe` of the `.zip` in a folder of the `PATH`):

```sh
tar -xzf dgw_0.2.0_linux_amd64.tar.gz          # a folder dgw_0.2.0_linux_amd64/ with dgw, README.md and LICENSE
sudo install dgw_0.2.0_linux_amd64/dgw /usr/local/bin/
dgw version --client
```

The binaries are not signed yet: macOS says it can't verify the developer (`xattr -d com.apple.quarantine dgw`), and
Windows SmartScreen may warn (**More info** → **Run anyway**). `checksums.txt` has the SHA-256 of each file
(`sha256sum -c checksums.txt --ignore-missing`).

Shell completion: `dgw completion bash|zsh|fish|powershell --help`.

## The connection {#connection}

| Flag | Environment | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | the URL of the schema: `http(s)://` REST, `ws(s)://` JSON-RPC over WebSocket, `mcp+http(s)://` MCP Streamable HTTP, `mcp+sse(s)://` MCP HTTP+SSE, `mcp+ws(s)://` MCP over WebSocket. Without the schema (`http://host:8080`), the root of the gateway (`schemas`) |
| `--api-key` | `DATA_GATEWAY_API_KEY` | sent as `X-Api-Key` (or `--api-key-header`) |
| `--token` | `DATA_GATEWAY_TOKEN` | sent as `Authorization: Bearer` |
| `--profile`, `-p` | `DGW_PROFILE` | a gateway known by a name (below) |
| `--stage`, `--timeout`, `--header "Name: value"` | | the stage of the queries, how long an operation can take (default 30s), another header |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (default), `yaml`, `table`, `ndjson` or `raw` |

A credential is never part of the URL (`?apiKey=` or `user:pass@` is an error). A flag stays in the history of the
shell, so prefer the environment: in a pipeline, the secrets of the CI as `DATA_GATEWAY_API_KEY` or
`DATA_GATEWAY_TOKEN`.

### Profiles {#profiles}

A profile names a gateway: its URL and the **names** of the variables that have its credentials, never the
credentials themselves. They are kept in `~/.config/dgw/config.yaml` (`DGW_CONFIG` or `--config` for another file),
which only its user can read.

```sh
dgw profile set local --url http://localhost:8080/ --api-key-env NORTHWIND_KEY
dgw profile set prod  --url https://api.example.com/data/northwind --token-env PROD_TOKEN --output table
dgw profile use local          # the current one
dgw profile list
dgw -p prod schema entities    # another one, for one command
```

Each setting comes from the first source that has it: the flags, then the profile chosen with `--profile` or
`DGW_PROFILE`, then the environment, then the current profile.

## Commands {#commands}

| Command | |
| --- | --- |
| `execute <query>` (`exec`, `x`) | runs a query of λORM: its rows, or what a write answers |
| `stream <query>` (`st`) | reads a query in streaming: its rows as the gateway reads them, one per line (gateway ≥ 8.2) |
| `query <name>` (`q`), `queries` | a query of the projects of the schema by its name (`Northwind.customersOf`); the ones the credential can use |
| `script <script>` | a script of λORM in one transaction (`scripts.enabled`) |
| `queued <query> --topic <topic>` | queues a query: the gateway runs it in the background |
| `plan`, `metadata`, `model`, `parameters`, `constraints <query>` | what a query would run, read, return, need and check, without running it |
| `approval <id> [--wait]` | the state of a write that waits for a person to approve it |
| `subscribe --entity <e> \| --query <q> \| --name <n>` | the writes of an entity, or the result of a query each time it changes, as NDJSON (`ws://`) |
| `listen <event>…` | the notifications of the gateway (`schema.statusChanged`, `queue.completed`, `queue.failed`) as NDJSON (`ws://`) |
| `schema get\|version\|domain\|views` | the schema as the gateway loaded it |
| `schema entities\|enums\|sources\|stages [name]`, `schema mappings [mapping [entity]]` | all of them, or one |
| `schema search <text>`, `schema describe <entity>…` | names that contain a text; some entities, two lines each |
| `schema typings` | the TypeScript declarations of the domain (`> model.d.ts`) |
| `stage exists\|export\|import <stage>` | the data of a stage (`exists` exits with 1 when the stage doesn't exist) |
| `files list`, `files upload <entity> <property> <file>`, `files url <entity> <property> <key>` | the files of a property: upload one (dgw sends its bytes to the storage and prints its key), a URL to read one |
| `version [--client]`, `health`, `ping`, `schemas`, `whoami` | the gateway: its version, whether it is well, whether it answers, its schemas (on its root), the credential |
| `profile list\|show\|set\|use\|remove`, `completion` | the configuration |

`dgw <command> --help` has the flags and examples of each one.

### The query and its data {#data}

The query, or the script, is the text of the argument, the content of a file (`@query.txt`) or stdin (`-`). Its data
is `--data` (`-d`): JSON, `@data.json` or `-`. You can add `--var name=value` (`-v`), repeated as needed: the value is
read as JSON when it is valid JSON (`50`, `true`, `null`, `[1,2]`, `"50"`), and as a text otherwise. The options of
the query: `--view`, `--context name=value`, `--include-null`, `--include-empty`, `--stage`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw query Northwind.customersOf -v country=Germany -o ndjson | jq -r .name
```

A write that waits for approval (`approval.required` in the gateway) answers `{ approval, status: "pending" }`. With
`--wait`, dgw asks until a person decides, prints the result, and exits with 1 when the write is rejected or expires.

### Output for scripts {#output}

| `-o` | |
| --- | --- |
| `json` | indented (`--compact` for one line); the keys in the order the gateway gives them |
| `yaml` | |
| `table` | a list of objects in columns; an object as key and value |
| `ndjson` | one element of a list per line (for `jq`, `split`, a queue) |
| `raw` | for the shell: one element of a list per line, its values separated by tabs (`while IFS=$'\t' read -r name price`); an object alone, one value per line |

```sh
dgw x 'Products.filter(p => p.price > 100).map(p => [p.name, p.price])' -o raw |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

Errors go to stderr, with their code first (`dgw: forbidden (ForbiddenError, 403): …`). The codes are the same as the
clients' errors (`invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`, `conflict`, `timeout`, …).

| Exit code | |
| --- | --- |
| `0` | done |
| `1` | the gateway answered an error, or a check is false (`stage exists`, an approval rejected) |
| `2` | usage: a command, a flag, data that is not JSON, a profile that doesn't exist |
| `3` | no connection: the gateway can't be reached |

### Reading in streaming {#stream}

Since 0.2.0, `dgw stream` (`st`) reads a query in streaming, from a gateway 8.2 or later over `http(s)://` or
`ws(s)://`: it writes the rows as the gateway reads them, one per line with `-o ndjson` (its default) or `raw`,
without the whole result in memory; `json`, `yaml` and `table` wait for all of them. `--batch-size` is the rows of
each batch (1 to 10 000), `--max-rows` the most rows the query may give (more is an error), and `--limit` stops the
read in the gateway after that many rows. An error after the first rows comes after them, with its exit code.

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
dgw st 'Products.map(p => [p.name, p.price])' -o raw --limit 10 |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

### In a pipeline {#pipeline}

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

The suite of the clients, the source and the change log of `dgw` are in
[`packages/cli`](https://github.com/lambda-orm/data-gateway/tree/main/packages/cli) of the repository of the gateway;
[`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli) is its mirror, with the releases.
