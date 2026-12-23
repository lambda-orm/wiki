# Command line: dgw {#dgw}

`dgw` (0.7.0) is the command line of the Data Gateway: the queries of λORM and the operations of a gateway from a
terminal, a script or a pipeline, and the work on a schema (push, pull, import, export,
build…), run by the gateway. It is one static binary for Linux, macOS and Windows, with nothing to install
alongside it. It is built on the [Go client](../go/index.md): the same transports, operations and
error codes, and it passes the same conformance suite, each operation run as its command.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/northwind
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

| Page | |
| --- | --- |
| Overview (this page) | install, versions, the connection, the global flags, profiles, sessions |
| [Data commands](Data.md) | `execute`, `stream`, `query`, `script`, `plan`, `metadata`…, the schema as the gateway loaded it, `stage exists\|export\|import`, the gateway |
| [Schema and stages](Schema.md) | the workspaces, the `lambdaORM.yaml` and its variables, and the commands of λORM on a stage: `push`, `pull`, `fetch`, `read`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`, `seed`, `test`, `jobs` |
| [Build](Build.md) | `dgw build`: the code of the domain for each client |
| [Scripting](Scripting.md) | output formats, errors and exit codes, pipelines and CI, coming from the `lambdaorm` command |
| [Labs](Labs.md) | the 13 labs of dgw |

## How it works {#how}

The Data Gateway, written in Rust like λORM, its engine, serves the schemas, and `dgw` asks it over the network with
the credential of a user. The queries go to the data port; the commands that change a stage run in the gateway as
jobs, with a preview first. Coming from the `lambdaorm` command: [Scripting](Scripting.md#lambdaorm).

## Install {#install}

| How | |
| --- | --- |
| A binary | Linux, macOS and Windows, amd64 and arm64: [Downloads](../../Downloads.md#dgw), or the releases `packages/cli/v<version>` of [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, with `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` (it lands in `$(go env GOPATH)/bin`: add it to the `PATH`) |
| From the source | `cd packages/cli && go build -o dgw ./cmd/dgw` in a checkout of [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway) |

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

The binaries are not signed yet: macOS says it can't verify the developer (`xattr -d com.apple.quarantine dgw`), and
Windows SmartScreen may warn.

Shell completion (the commands, the flags, the profiles and the formats): `dgw completion bash|zsh|fish|powershell
--help` says how to load it in each shell.

```sh
source <(dgw completion bash)                # this shell
dgw completion zsh > "${fpath[1]}/_dgw"      # every zsh
```

### Versions {#versions}

| dgw | Gateway | What came |
| --- | --- | --- |
| 0.7.0 | ≥ 9.6 | `TRACEPARENT`: the context of the trace of who runs `dgw`, sent with each request |
| 0.6.0 | ≥ 9.6 | `build -l python`, `build -l rust`; a user and its password (`DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD`) |
| 0.5.0 | ≥ 9.3 | `build -l go\|csharp\|java\|kotlin`, `--namespace`, `--jpa` |
| 0.4.1 | ≥ 9.1 | the commands of a stage say what they did in words |
| 0.4.0 | ≥ 9.1 | sessions of management (`login`, `logout`, `session`), the workspaces (`schema create\|file\|set…`), the commands of a stage, `build`, `read` |
| 0.3.0 | | the module moved to `github.com/lambda-orm/data-gateway/packages/cli` |
| 0.2.0 | ≥ 8.2 | `dgw stream` |
| 0.1.0 | | the first one: the queries, the schema, profiles, the five transports |

`dgw version` gives the versions of dgw, of its Go client and of the gateway; `--client` only the first two, without
connecting.

```sh
dgw version
{
  "dgw": "0.7.0",
  "client": "0.12.0",
  "gateway": "9.38.2"
}
```

## The connection {#connection}

A gateway has two kinds of ports: the data (`http`, `webSocket`, `mcpHttp`: the queries and the schema as it was
loaded) and `management` (the sessions and the administration: the workspaces, the commands of a stage, the code).
`dgw` needs the URL of the first for the [data commands](Data.md), and the URL of the second for
[Schema and stages](Schema.md) and [Build](Build.md). The ports of a gateway: [Transports](../../data-gateway/Transports.md).

### The URL of the data {#url}

`--url` (`-u`) or `DATA_GATEWAY_URL` is the URL of a schema: its scheme chooses the transport, its path names the
schema.

| Scheme | Transport |
| --- | --- |
| `http://`, `https://` | REST |
| `ws://`, `wss://` | JSON-RPC over WebSocket |
| `mcp+http://`, `mcp+https://` | MCP Streamable HTTP |
| `mcp+sse://`, `mcp+sses://` | MCP HTTP+SSE (the legacy one) |
| `mcp+ws://`, `mcp+wss://` | MCP over WebSocket |

```sh
dgw schema entities --url http://localhost:8080/northwind       # REST
dgw schema entities --url ws://localhost:8083/northwind         # WebSocket
dgw schema entities --url mcp+http://localhost:8081/northwind   # MCP
dgw schemas --url http://localhost:8080 -o table                # the root of the gateway: its schemas
```

Without the schema in the path (`http://host:8080`), the URL is the root of the gateway: `schemas`, `version`,
`health` and `ping` work there. A few operations are not on every transport: `schemas`, `queries`, `schema typings`
and `stream` need REST or WebSocket, and fail elsewhere with the code `unsupported`. Over MCP, a list longer than
`mcp.maxRows` is an error (`truncated`), unless `--truncated` asks for the rows cut.

### Credentials {#credentials}

| Flag | Environment | |
| --- | --- | --- |
| `--api-key` | `DATA_GATEWAY_API_KEY` | sent as `X-Api-Key` (another header with `--api-key-header`) |
| `--token` | `DATA_GATEWAY_TOKEN` | sent as `Authorization: Bearer` (a JWT of the gateway or of an identity provider) |
| | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | a user of the gateway and its password, sent as `Authorization: Basic`; the password only from the environment, never from a profile; a token goes before them |
| `--session` | `DATA_GATEWAY_SESSION` | the token of a session of management already open ([below](#sessions)) |

A credential is never part of the URL: `?apiKey=` or `user:pass@` is an error. A flag stays in the history of the
shell, so prefer the environment: in a pipeline, the secrets of the CI as `DATA_GATEWAY_API_KEY` or
`DATA_GATEWAY_TOKEN`. What each credential is in the gateway: [Security](../../data-gateway/Security.md#authentication).

### Global flags {#flags}

Every command takes them:

| Flag | Environment | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | the URL of the schema, or of the root of the gateway |
| `--admin-url` | `DATA_GATEWAY_ADMIN_URL` | the URL of `management` (sessions, administration) |
| `--schema` | `DATA_GATEWAY_SCHEMA` | the route of the schema of a command of management; by default, the path of `--url` |
| `--session` | `DATA_GATEWAY_SESSION` | the token of a session of management |
| `--api-key`, `--api-key-header` | `DATA_GATEWAY_API_KEY` | the API key, and its header (default `X-Api-Key`) |
| `--token` | `DATA_GATEWAY_TOKEN` | the token, as `Authorization: Bearer` |
| `--profile`, `-p` | `DGW_PROFILE` | a gateway known by a name ([below](#profiles)) |
| `--config` | `DGW_CONFIG` | the file of the profiles |
| `--stage` | | the stage of the queries, or of the command of a stage (by default, the `default` stage of the schema) |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (default), `yaml`, `table`, `ndjson` or `raw` ([Scripting](Scripting.md#output)) |
| `--timeout` | | how long an operation can take (default `30s`; `2m`, `500ms`…) |
| `--header`, `-H` | | another header of the requests, `"Name: value"` (repeatable) |
| `--truncated` | | MCP: the rows of a list cut at `mcp.maxRows` instead of failing |
| | `TRACEPARENT` | the W3C context of the trace of who runs dgw (a pipeline, a script: the carrier of OpenTelemetry in the environment), sent with each request so that the gateway continues it |
| `--compact` | | JSON in one line |
| `--help`, `-h`; `--version` | | the help of a command, with its flags and examples; the version of dgw |

Each setting comes from the first source that has it: the flags, then the profile chosen with `--profile` or
`DGW_PROFILE`, then the environment, then the current profile. A profile chosen by name wins over the environment; the
environment wins over the current profile.

## Profiles {#profiles}

A profile names a gateway: its URLs and the **names** of the variables that have its credentials, never the
credentials themselves. They are kept in `config.yaml`, in the folder of configuration of the user (`~/.config/dgw`
on Linux, `~/Library/Application Support/dgw` on macOS, `%AppData%\dgw` on Windows), readable only by its user;
`DGW_CONFIG` or `--config` choose another file.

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

| `dgw profile set <name>` | In the file | |
| --- | --- | --- |
| `--url` | `url` | the URL of the schema, or of the root of the gateway (required) |
| `--admin-url` | `adminUrl` | the URL of management |
| `--user` | `user` | the user of `dgw login`, and of `DATA_GATEWAY_PASSWORD` |
| `--api-key-env` | `apiKeyEnv` | the variable of the environment that has the API key |
| `--api-key-header` | `apiKeyHeader` | the header of the API key, when it is not `X-Api-Key` |
| `--token-env` | `tokenEnv` | the variable of the environment that has the token |
| `--stage` | `stage` | the stage of the queries |
| `--timeout` | `timeout` | how long an operation can take (`30s`, `2m`) |
| `--output` | `output` | the format of the results |

`set` changes only the flags given; the first profile set becomes the current one. When the variable of
`--api-key-env` is empty as a command runs, dgw warns.

```yaml
# ~/.config/dgw/config.yaml
current: lab
profiles:
  lab:
    url: http://localhost:9291/lab
    adminUrl: http://localhost:9292
    apiKeyEnv: LAB_API_KEY
```

## Sessions of management {#sessions}

The commands of management (the workspaces, the commands of a stage, `build`, `read`, `jobs`) go to `--admin-url` with
a session of the gateway. `dgw login` opens one and keeps only its token, in `sessions.yaml` next to the profiles
(readable only by its user; `DGW_SESSIONS` for another file), by the URL of management. The session is the gateway's:
it keeps it in its state, the IDE lists it and can revoke it, and it expires (`sessions.idleTimeout`, `maxLifetime` of
the gateway): then `dgw login` again. A session the gateway says ended is forgotten.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login                 # with the API key of the profile
dgw whoami                # the credential, its roles and, by schema, its roles, stages and actions
dgw session current
dgw logout
```

| Command | |
| --- | --- |
| `login` | opens a session; the credential is the first given: `--user` (its password asked without echo, or `--password-stdin`), `--api-key-env`, `--token-env`; else the API key or the token of the profile or the environment; else the `user` of the profile |
| `logout [--all]` | closes the session in the gateway and forgets its token; `--all`, every session of the credential, in any machine |
| `session current` | this session as the gateway lists it |
| `session list [--all]` | the sessions of the credential; `--all`, every credential's (the action `session.admin`) |
| `session revoke <id>…` | ends sessions by their id (of the credential, or any with `session.admin`) |
| `whoami` | with a URL of management, `/admin/me`: its roles of the administration and, by schema, its roles, stages and actions; without one, the data port says who the credential is |

```sh
dgw login --user modeler                                    # its password asked
echo "$MODELER_PASSWORD" | dgw login --user modeler --password-stdin
dgw login --api-key-env NORTHWIND_ADMIN_KEY
dgw -p prod login
dgw session list --all -o table
dgw session revoke 7f3c…
```

In a pipeline there is no need to log in: without a session, the API key or the token opens one for the command and
closes it at its end; `DATA_GATEWAY_SESSION` uses one already open. The sessions in the gateway:
[Transports](../../data-gateway/Transports.md#sessions).

## Reading in streaming {#stream}

`dgw stream` writes the rows of a read as the gateway reads them, one per line, without the whole result in memory:
[Data commands](Data.md#stream).

## Build {#build}

`dgw build` writes the code of the domain of a schema (the model, a repository per entity, the metamodels of the typed
queries) for the clients of Node.js, Java, Kotlin, C#, Python, Go and Rust: [Build](Build.md).

## Not available yet {#not-yet}

A few commands of dgw are not available yet in the Data Gateway, which answers them with 501: `queued` (the queue),
`approval` and the `--wait` of an approval, and `listen` of `queue.completed` / `queue.failed`. The details:
[Data commands](Data.md#not-yet). `subscribe`, `listen schema.statusChanged` ([over WebSocket](Data.md#subscribe)) and
[`files`](Data.md#files) work.
