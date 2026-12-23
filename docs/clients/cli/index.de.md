# Kommandozeile: dgw {#dgw}

`dgw` (0.7.0) ist die Kommandozeile des Data Gateways: die Abfragen von λORM und die Operationen eines Gateways aus
einem Terminal, einem Skript oder einer Pipeline, und die Arbeit an einem Schema (push, pull, import,
export, build…), vom Gateway ausgeführt. Es ist ein einziges statisches Binary für Linux,
macOS und Windows, ohne etwas, das daneben installiert werden muss. Es baut auf dem
[Go-Client](../go/index.md) auf: dieselben Transporte, Operationen und Fehlercodes, und es besteht dieselbe
Konformitätssuite, jede Operation als ihr Befehl.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/northwind
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

| Seite | |
| --- | --- |
| Überblick (diese Seite) | Installation, Versionen, die Verbindung, die globalen Flags, Profile, Sitzungen |
| [Datenbefehle](Data.md) | `execute`, `stream`, `query`, `script`, `plan`, `metadata`…, das Schema, wie das Gateway es geladen hat, `stage exists\|export\|import`, das Gateway |
| [Schema und Stages](Schema.md) | die Workspaces, die `lambdaORM.yaml` und ihre Variablen, und die Befehle von λORM auf einem Stage: `push`, `pull`, `fetch`, `read`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`, `seed`, `test`, `jobs` |
| [Build](Build.md) | `dgw build`: der Code der Domäne für jeden Client |
| [Scripting](Scripting.md) | Ausgabeformate, Fehler und Exit-Codes, Pipelines und CI, vom Befehl `lambdaorm` kommend |
| [Labs](Labs.md) | die 13 Labs von dgw |

## Wie es funktioniert {#how}

Das Data Gateway, wie λORM, seine Engine, in Rust geschrieben, stellt die Schemas bereit, und `dgw` fragt es über das
Netz mit den Zugangsdaten eines Benutzers. Die Abfragen gehen an den Datenport; die Befehle, die einen Stage ändern,
laufen im Gateway als Jobs, zuerst mit einer Vorschau. Vom Befehl `lambdaorm` kommend: [Scripting](Scripting.md#lambdaorm).

## Installation {#install}

| Wie | |
| --- | --- |
| Ein Binary | Linux, macOS und Windows, amd64 und arm64: [Downloads](../../Downloads.md#dgw), oder die Releases `packages/cli/v<version>` von [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, mit `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` (es landet in `$(go env GOPATH)/bin`: füge es dem `PATH` hinzu) |
| Aus dem Quellcode | `cd packages/cli && go build -o dgw ./cmd/dgw` in einem Checkout von [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway) |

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

Die Binaries sind noch nicht signiert: macOS sagt, es könne den Entwickler nicht überprüfen
(`xattr -d com.apple.quarantine dgw`), und Windows SmartScreen kann warnen.

Shell-Vervollständigung (die Befehle, die Flags, die Profile und die Formate): `dgw completion
bash|zsh|fish|powershell --help` sagt, wie man sie in jeder Shell lädt.

```sh
source <(dgw completion bash)                # this shell
dgw completion zsh > "${fpath[1]}/_dgw"      # every zsh
```

### Versionen {#versions}

| dgw | Gateway | Was kam |
| --- | --- | --- |
| 0.7.0 | ≥ 9.6 | `TRACEPARENT`: der Kontext des Traces dessen, der `dgw` ausführt, mit jeder Anfrage gesendet |
| 0.6.0 | ≥ 9.6 | `build -l python`, `build -l rust`; ein Benutzer und sein Passwort (`DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD`) |
| 0.5.0 | ≥ 9.3 | `build -l go\|csharp\|java\|kotlin`, `--namespace`, `--jpa` |
| 0.4.1 | ≥ 9.1 | die Befehle eines Stage sagen in Worten, was sie getan haben |
| 0.4.0 | ≥ 9.1 | Sitzungen von management (`login`, `logout`, `session`), die Workspaces (`schema create\|file\|set…`), die Befehle eines Stage, `build`, `read` |
| 0.3.0 | | das Modul zog nach `github.com/lambda-orm/data-gateway/packages/cli` |
| 0.2.0 | ≥ 8.2 | `dgw stream` |
| 0.1.0 | | die erste: die Abfragen, das Schema, Profile, die fünf Transporte |

`dgw version` gibt die Versionen von dgw, seines Go-Clients und des Gateways; `--client` nur die ersten beiden, ohne
Verbindung.

```sh
dgw version
{
  "dgw": "0.7.0",
  "client": "0.12.0",
  "gateway": "9.38.2"
}
```

## Die Verbindung {#connection}

Ein Gateway hat zwei Arten von Ports: die Daten (`http`, `webSocket`, `mcpHttp`: die Abfragen und das Schema, wie es
geladen wurde) und `management` (die Sitzungen und die Administration: die Workspaces, die Befehle eines Stage, der
Code). `dgw` braucht die URL des ersten für die [Datenbefehle](Data.md) und die URL des zweiten für
[Schema und Stages](Schema.md) und [Build](Build.md). Die Ports eines Gateways: [Transporte](../../data-gateway/Transports.md).

### Die URL der Daten {#url}

`--url` (`-u`) oder `DATA_GATEWAY_URL` ist die URL eines Schemas: Ihr Präfix wählt den Transport, ihr Pfad benennt das
Schema.

| Präfix | Transport |
| --- | --- |
| `http://`, `https://` | REST |
| `ws://`, `wss://` | JSON-RPC über WebSocket |
| `mcp+http://`, `mcp+https://` | MCP Streamable HTTP |
| `mcp+sse://`, `mcp+sses://` | MCP HTTP+SSE (das ältere) |
| `mcp+ws://`, `mcp+wss://` | MCP über WebSocket |

```sh
dgw schema entities --url http://localhost:8080/northwind       # REST
dgw schema entities --url ws://localhost:8083/northwind         # WebSocket
dgw schema entities --url mcp+http://localhost:8081/northwind   # MCP
dgw schemas --url http://localhost:8080 -o table                # the root of the gateway: its schemas
```

Ohne das Schema im Pfad (`http://host:8080`) ist die URL die Wurzel des Gateways: Dort funktionieren `schemas`,
`version`, `health` und `ping`. Einige Operationen gibt es nicht auf jedem Transport: `schemas`, `queries`,
`schema typings` und `stream` brauchen REST oder WebSocket und scheitern anderswo mit dem Code `unsupported`. Über MCP
ist eine Liste, die länger als `mcp.maxRows` ist, ein Fehler (`truncated`), es sei denn, `--truncated` verlangt die
abgeschnittenen Zeilen.

### Zugangsdaten {#credentials}

| Flag | Umgebung | |
| --- | --- | --- |
| `--api-key` | `DATA_GATEWAY_API_KEY` | gesendet als `X-Api-Key` (ein anderer Header mit `--api-key-header`) |
| `--token` | `DATA_GATEWAY_TOKEN` | gesendet als `Authorization: Bearer` (ein JWT des Gateways oder eines Identity Providers) |
| | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | ein Benutzer des Gateways und sein Passwort, gesendet als `Authorization: Basic`; das Passwort nur aus der Umgebung, nie aus einem Profil; ein Token geht ihnen vor |
| `--session` | `DATA_GATEWAY_SESSION` | das Token einer bereits offenen Sitzung von management ([unten](#sessions)) |

Zugangsdaten sind nie Teil der URL: `?apiKey=` oder `user:pass@` ist ein Fehler. Ein Flag bleibt in der Historie der
Shell, also nimm lieber die Umgebung: in einer Pipeline die Secrets des CI als `DATA_GATEWAY_API_KEY` oder
`DATA_GATEWAY_TOKEN`. Was jede Art von Zugangsdaten im Gateway ist: [Sicherheit](../../data-gateway/Security.md#authentication).

### Globale Flags {#flags}

Jeder Befehl nimmt sie:

| Flag | Umgebung | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | die URL des Schemas oder der Wurzel des Gateways |
| `--admin-url` | `DATA_GATEWAY_ADMIN_URL` | die URL von `management` (Sitzungen, Administration) |
| `--schema` | `DATA_GATEWAY_SCHEMA` | die Route des Schemas eines Befehls von management; standardmäßig der Pfad von `--url` |
| `--session` | `DATA_GATEWAY_SESSION` | das Token einer Sitzung von management |
| `--api-key`, `--api-key-header` | `DATA_GATEWAY_API_KEY` | der API-Schlüssel und sein Header (Standard `X-Api-Key`) |
| `--token` | `DATA_GATEWAY_TOKEN` | das Token, als `Authorization: Bearer` |
| `--profile`, `-p` | `DGW_PROFILE` | ein Gateway, bekannt unter einem Namen ([unten](#profiles)) |
| `--config` | `DGW_CONFIG` | die Datei der Profile |
| `--stage` | | der Stage der Abfragen oder des Befehls eines Stage (standardmäßig der Stage `default` des Schemas) |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (Standard), `yaml`, `table`, `ndjson` oder `raw` ([Scripting](Scripting.md#output)) |
| `--timeout` | | wie lange eine Operation dauern darf (Standard `30s`; `2m`, `500ms`…) |
| `--header`, `-H` | | ein weiterer Header der Anfragen, `"Name: value"` (wiederholbar) |
| `--truncated` | | MCP: die Zeilen einer Liste, abgeschnitten bei `mcp.maxRows`, statt zu scheitern |
| | `TRACEPARENT` | der W3C-Kontext des Traces dessen, der dgw ausführt (eine Pipeline, ein Skript: der Carrier von OpenTelemetry in der Umgebung), mit jeder Anfrage gesendet, damit das Gateway ihn fortsetzt |
| `--compact` | | JSON in einer Zeile |
| `--help`, `-h`; `--version` | | die Hilfe eines Befehls, mit seinen Flags und Beispielen; die Version von dgw |

Jede Einstellung kommt aus der ersten Quelle, die sie hat: die Flags, dann das mit `--profile` oder `DGW_PROFILE`
gewählte Profil, dann die Umgebung, dann das aktuelle Profil. Ein namentlich gewähltes Profil gewinnt gegen die
Umgebung; die Umgebung gewinnt gegen das aktuelle Profil.

## Profile {#profiles}

Ein Profil benennt ein Gateway: seine URLs und die **Namen** der Variablen, die seine Zugangsdaten enthalten, nie die
Zugangsdaten selbst. Sie liegen in `config.yaml`, im Konfigurationsordner des Benutzers (`~/.config/dgw` unter Linux,
`~/Library/Application Support/dgw` unter macOS, `%AppData%\dgw` unter Windows), nur für seinen Benutzer lesbar;
`DGW_CONFIG` oder `--config` wählen eine andere Datei.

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

| `dgw profile set <name>` | In der Datei | |
| --- | --- | --- |
| `--url` | `url` | die URL des Schemas oder der Wurzel des Gateways (Pflicht) |
| `--admin-url` | `adminUrl` | die URL von management |
| `--user` | `user` | der Benutzer von `dgw login` und von `DATA_GATEWAY_PASSWORD` |
| `--api-key-env` | `apiKeyEnv` | die Umgebungsvariable, die den API-Schlüssel enthält |
| `--api-key-header` | `apiKeyHeader` | der Header des API-Schlüssels, wenn er nicht `X-Api-Key` ist |
| `--token-env` | `tokenEnv` | die Umgebungsvariable, die das Token enthält |
| `--stage` | `stage` | der Stage der Abfragen |
| `--timeout` | `timeout` | wie lange eine Operation dauern darf (`30s`, `2m`) |
| `--output` | `output` | das Format der Ergebnisse |

`set` ändert nur die angegebenen Flags; das erste angelegte Profil wird das aktuelle. Ist die Variable von
`--api-key-env` leer, wenn ein Befehl läuft, warnt dgw.

```yaml
# ~/.config/dgw/config.yaml
current: lab
profiles:
  lab:
    url: http://localhost:9291/lab
    adminUrl: http://localhost:9292
    apiKeyEnv: LAB_API_KEY
```

## Sitzungen von management {#sessions}

Die Befehle von management (die Workspaces, die Befehle eines Stage, `build`, `read`, `jobs`) gehen an `--admin-url`,
mit einer Sitzung des Gateways. `dgw login` öffnet eine und behält nur ihr Token, in `sessions.yaml` neben den
Profilen (nur für seinen Benutzer lesbar; `DGW_SESSIONS` für eine andere Datei), nach der URL von management. Die
Sitzung gehört dem Gateway: Es hält sie in seinem Zustand, die IDE listet sie und kann sie widerrufen, und sie läuft ab
(`sessions.idleTimeout`, `maxLifetime` des Gateways): dann erneut `dgw login`. Eine Sitzung, die laut Gateway beendet
ist, wird vergessen.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login                 # with the API key of the profile
dgw whoami                # the credential, its roles and, by schema, its roles, stages and actions
dgw session current
dgw logout
```

| Befehl | |
| --- | --- |
| `login` | öffnet eine Sitzung; die Zugangsdaten sind die ersten angegebenen: `--user` (sein Passwort ohne Echo abgefragt, oder `--password-stdin`), `--api-key-env`, `--token-env`; sonst der API-Schlüssel oder das Token des Profils oder der Umgebung; sonst der `user` des Profils |
| `logout [--all]` | schließt die Sitzung im Gateway und vergisst ihr Token; `--all`, jede Sitzung der Zugangsdaten, auf jeder Maschine |
| `session current` | diese Sitzung, wie das Gateway sie listet |
| `session list [--all]` | die Sitzungen der Zugangsdaten; `--all`, die aller Zugangsdaten (die Aktion `session.admin`) |
| `session revoke <id>…` | beendet Sitzungen nach ihrer ID (der Zugangsdaten, oder jede mit `session.admin`) |
| `whoami` | mit einer URL von management `/admin/me`: ihre Rollen der Administration und, pro Schema, ihre Rollen, Stages und Aktionen; ohne sie sagt der Datenport, wer die Zugangsdaten sind |

```sh
dgw login --user modeler                                    # its password asked
echo "$MODELER_PASSWORD" | dgw login --user modeler --password-stdin
dgw login --api-key-env NORTHWIND_ADMIN_KEY
dgw -p prod login
dgw session list --all -o table
dgw session revoke 7f3c…
```

In einer Pipeline braucht es kein Login: Ohne Sitzung öffnet der API-Schlüssel oder das Token eine für den Befehl und
schließt sie an seinem Ende; `DATA_GATEWAY_SESSION` nutzt eine bereits offene. Die Sitzungen im Gateway:
[Transporte](../../data-gateway/Transports.md#sessions).

## Lesen im Streaming {#stream}

`dgw stream` schreibt die Zeilen eines Lesevorgangs, während das Gateway sie liest, eine pro Zeile, ohne das ganze
Ergebnis im Speicher: [Datenbefehle](Data.md#stream).

## Build {#build}

`dgw build` schreibt den Code der Domäne eines Schemas (das Modell, ein Repository pro Entität, die Metamodelle der
typisierten Abfragen) für die Clients von Node.js, Java, Kotlin, C#, Python, Go und Rust: [Build](Build.md).

## Noch nicht verfügbar {#not-yet}

Einige Befehle von dgw sind im Data Gateway noch nicht verfügbar; es beantwortet sie mit 501: `queued` (die Queue),
`approval` und das `--wait` einer Freigabe, und `listen` von `queue.completed` / `queue.failed`. Die Details:
[Datenbefehle](Data.md#not-yet). `subscribe`, `listen schema.statusChanged` ([über WebSocket](Data.md#subscribe)) und
[`files`](Data.md#files) funktionieren.
