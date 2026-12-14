# Kommandozeile: dgw {#dgw}

`dgw` (0.6.0) ist die Kommandozeile des Data Gateways: die Abfragen von λORM und die Operationen eines Gateways aus
einem Terminal, einem Skript oder einer Pipeline, und die Arbeit an einem Schema, die die alte CLI `lambdaorm` machte
(push, pull, import, export, build…), jetzt vom Gateway ausgeführt. Es ist ein einziges statisches Binary für Linux,
macOS und Windows, ohne etwas, das daneben installiert werden muss. Es baut auf dem [Go-Client](../go/index.md) auf: dieselben
Transporte, Operationen und Fehlercodes, und es besteht dieselbe Konformitätssuite, jede Operation als ihr Befehl.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

## Es ersetzt die CLI lambdaorm {#lambdaorm}

Der Befehl `lambdaorm` (`@lambdaorm/cli`) führte λORM in Node auf einem lokalen Workspace aus. Er ist veraltet: Das
Schema stellt das Data Gateway bereit, und `dgw` fragt das Gateway, über das Netz und mit den Zugangsdaten eines
Benutzers. Die Befehle, die einen Stage ändern, laufen im Gateway als Jobs, mit einer Vorschau zuerst.

| `lambdaorm` | `dgw` |
| --- | --- |
| `lambdaorm init` | `dgw schema create <route> [--dialect … --connection-var …]` |
| `lambdaorm version` | `dgw version` |
| `lambdaorm schema` | `dgw schema get\|domain\|entities\|mappings\|stages\|views…`; die `lambdaORM.yaml`: `dgw schema file get\|put\|validate` |
| `lambdaorm build -l <language>` | `dgw build -l node\|java\|kotlin\|csharp\|python\|go\|rust --out <folder>` |
| `lambdaorm push` | `dgw push [--allow-destructive]` |
| `lambdaorm pull` | `dgw pull [--keep]` |
| `lambdaorm fetch` | `dgw fetch` (Exit 1, wenn Datenbanken und Schema sich unterscheiden) |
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
| `-w <workspace>`, `-s <stage>`, `-e <envfile>` | die Route des Schemas in der URL (`--url`, `--schema`), `--stage`, die Variablen des Workspace (`dgw schema variables set`) |

## Installation {#install}

| Wie | |
| --- | --- |
| Ein Binary | Linux, macOS und Windows, amd64 und arm64: [Downloads](../../Downloads.md#dgw), oder die Releases `packages/cli/v<version>` von [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, mit `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` (landet in `$(go env GOPATH)/bin`) |

```sh
tar -xzf dgw_0.6.0_linux_amd64.tar.gz
sudo install dgw_0.6.0_linux_amd64/dgw /usr/local/bin/
dgw version --client
```

Die Binaries sind noch nicht signiert: macOS sagt, es könne den Entwickler nicht überprüfen
(`xattr -d com.apple.quarantine dgw`), und Windows SmartScreen kann warnen. Shell-Vervollständigung:
`dgw completion bash|zsh|fish|powershell --help`.

## Die Verbindung {#connection}

Ein Gateway hat zwei Ports: die Daten (`http`, `webSocket`, `mcpHttp`: die Abfragen) und `management` (die Sitzungen
und die Administration: die Workspaces und die Befehle eines Stage).

| Flag | Umgebung | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | die URL des Schemas: `http(s)://` REST, `ws(s)://` WebSocket, `mcp+http(s)://` MCP. Ohne Schema (`http://host:8080`) die Wurzel des Gateways (`schemas`) |
| `--api-key` | `DATA_GATEWAY_API_KEY` | gesendet als `X-Api-Key` |
| `--token` | `DATA_GATEWAY_TOKEN` | gesendet als `Authorization: Bearer` |
| | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | ein Benutzer und sein Passwort, als `Authorization: Basic` (das Passwort nur aus der Umgebung) |
| `--admin-url` | `DATA_GATEWAY_ADMIN_URL` | die URL von `management` |
| `--schema` | `DATA_GATEWAY_SCHEMA` | das Schema der Befehle von management (standardmäßig der Pfad von `--url`) |
| `--profile`, `-p` | `DGW_PROFILE` | ein Gateway, bekannt unter einem Namen (unten) |
| `--stage`, `--timeout`, `--header "Name: value"` | | der Stage, wie lange eine Operation dauern darf (30s), ein weiterer Header |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (Standard), `yaml`, `table`, `ndjson` oder `raw` |

Zugangsdaten sind nie Teil der URL. Ein Flag bleibt in der Historie der Shell, also nimm lieber die Umgebung: in einer
Pipeline die Secrets des CI als `DATA_GATEWAY_API_KEY` oder `DATA_GATEWAY_TOKEN`.

### Profile und Sitzungen {#profiles}

Ein Profil benennt ein Gateway: seine URLs und die **Namen** der Variablen, die seine Zugangsdaten enthalten, nie die
Zugangsdaten selbst. Sie liegen in `~/.config/dgw/config.yaml` (`DGW_CONFIG` oder `--config` für eine andere Datei).
Jede Einstellung kommt aus der ersten Quelle, die sie hat: die Flags, das mit `--profile` oder `DGW_PROFILE` gewählte
Profil, die Umgebung, das aktuelle Profil.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab       # the current one
dgw login                 # a session of management: only its token is kept (sessions.yaml, 0600)
dgw whoami                # the credential, its roles, stages and actions
dgw logout
```

`dgw login` nimmt die Zugangsdaten des Profils, oder `--user` (sein Passwort ohne Echo abgefragt, oder
`--password-stdin`), `--api-key-env`, `--token-env`. In einer Pipeline ohne Sitzung öffnet der API-Schlüssel oder das
Token eine für den Befehl und schließt sie an seinem Ende. `dgw session current|list|revoke` zeigen und beenden
Sitzungen.

## Befehle {#commands}

### Daten {#data-commands}

| Befehl | |
| --- | --- |
| `execute <query>` (`exec`, `x`) | führt eine Abfrage von λORM aus: ihre Zeilen, oder was ein Schreibvorgang antwortet |
| `stream <query>` (`st`) | liest eine Abfrage im Streaming, ihre Zeilen, so wie das Gateway sie liest ([unten](#stream)) |
| `query <name>` (`q`), `queries` | eine benannte Abfrage (`Northwind.customersOf`); die, die die Zugangsdaten nutzen dürfen |
| `script <script>` | ein Skript von λORM in einer Transaktion (`scripts.enabled`) |
| `plan`, `metadata`, `model`, `parameters`, `constraints <query>` | was eine Abfrage ausführen, lesen, zurückgeben, brauchen und prüfen würde, ohne sie auszuführen |
| `schema get\|version\|domain\|views`, `schema entities\|enums\|sources\|stages [name]`, `schema mappings [mapping [entity]]` | das Schema, wie das Gateway es geladen hat |
| `schema search <text>`, `schema describe <entity>…`, `schema typings` | Namen, die einen Text enthalten; einige Entitäten, je zwei Zeilen; die TypeScript-Deklarationen |
| `stage exists\|export\|import <stage>` | die Daten eines Stage über den Datenport (`exists` endet mit 1, wenn der Stage nicht existiert) |
| `version [--client]`, `health`, `ping`, `schemas`, `whoami` | das Gateway |
| `profile list\|show\|set\|use\|remove`, `completion` | die Konfiguration |

`queued`, `approval`, `subscribe`, `listen` und `files` sind Befehle des Node-Gateways: Das Gateway in Rust antwortet
darauf mit 501 (noch nicht): die Warteschlange von `execute`, die Freigaben, die Abonnements (SSE) und die Dateien.

### Management {#management}

Mit einer Sitzung (`dgw login`) oder Zugangsdaten, auf dem Port `management`:

| Befehl | |
| --- | --- |
| `schema list`, `schema create <route>`, `schema delete <route> --confirm <route>` | die Workspaces des Gateways |
| `schema file get\|put\|validate` | die `lambdaORM.yaml`, ganz (`put` mit der Version des letzten `get`; ein Konflikt zeigt den Diff) |
| `schema set\|add\|remove\|rename <at> …`, `schema references <at>` | ein Element der `lambdaORM.yaml` über seinen Pfad, und was es nutzt |
| `schema variables [set NAME[=value]…] [remove NAME…]` | die Variablen des Workspace (nie wird ein Wert gezeigt) |
| `push`, `pull`, `fetch`, `read`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`, `seed`, `test`, `jobs [id]` | die Befehle von λORM auf einem Stage, vom Gateway als Jobs ausgeführt |
| `build` | der Code der Domäne für eine Sprache ([unten](#build)) |

Die Befehle, die die Datenbanken ändern, zeigen ihre Vorschau (auf stderr) und fragen; `--yes` führt ohne Nachfrage
aus, `--dry-run` zeigt sie nur. Ohne Terminal und ohne `--yes` enden sie mit 2. `--source` und `--entities` grenzen
sie ein, `--wait` wartet auf einen Befehl, den das Schema schon ausführt. Ohne `-o` sagen sie in Worten, was sie
getan haben; mit `-o json` geben sie das Ergebnis des Gateways. `--stage` wählt den Stage (standardmäßig den Stage `default` des Schemas). Was jeder tut:
[Schema-Synchronisation](../../schema/SchemaSynchronization.md).

```sh
dgw push                                       # the tables of the stage, as the schema says
dgw execute 'Countries.bulkInsert().include(p => p.states)' -d @data.json > /dev/null
dgw export > default-export.json
dgw import -d @default-export.json
dgw drop --confirm default
```

### Build {#build}

`dgw build` schreibt den Code der Domäne des Schemas, vom Gateway generiert, nur in `--out`: das Modell und ein
Repository pro Entität, und die Metamodelle der [typisierten Abfragen](../index.md#typed).

| `-l` | Was es schreibt | Für |
| --- | --- | --- |
| `node` (Standard) | `model.ts`, ein Repository pro Entität | [Node.js](../node/index.md) |
| `java`, `kotlin` | eine Klasse pro Entität, ihr Repository und ihr Metamodell; `--jpa`: die Klassen mit den Annotationen von JPA | [Java](../java/index.md) |
| `csharp` | `Model.cs`, `Metamodel.cs`, ein Repository pro Entität | [C#](../csharp/index.md) |
| `python` | `model.py`, ein Repository pro Entität, `__init__.py` | [Python](../python/index.md) |
| `go` | `model.go`, `metamodel.go`, ein Repository pro Entität | [Go](../go/index.md) |
| `rust` | `model.rs`, ein Repository pro Entität, `mod.rs` | [Rust](../rust/index.md) |

`--namespace` ist das Paket oder der Namespace (Go, C#, Java, Kotlin), `--view` die Domäne einer `view.role`, `-m` nur
das Modell, `-r` nur die Repositories. Das Modell wird bei jedem Build neu geschrieben; ein Repository gehört dir,
sobald es geschrieben ist.

```sh
dgw build -l java --out src/main/java/countries/domain
```

## Die Abfrage und ihre Daten {#data}

Die Abfrage, oder das Skript, ist der Text des Arguments, eine Datei (`@query.txt`) oder stdin (`-`). Ihre Daten sind
`--data` (`-d`): JSON, `@data.json` oder `-`; und `--var name=value` (`-v`), so oft wie nötig wiederholt, als JSON
gelesen, wenn es gültiges JSON ist, sonst als Text. Die Optionen der Abfrage: `--view`, `--context name=value`,
`--include-null`, `--include-empty`, `--stage`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw query Northwind.customersOf -v country=Germany -o ndjson | jq -r .name
```

## Ausgabe und Exit-Codes {#output}

| `-o` | |
| --- | --- |
| `json` | eingerückt (`--compact` für eine Zeile) |
| `yaml` | |
| `table` | eine Liste von Objekten in Spalten; ein Objekt als Schlüssel und Wert |
| `ndjson` | ein Element einer Liste pro Zeile (für `jq`, `split`, eine Queue) |
| `raw` | für die Shell: ein Element pro Zeile, seine Werte durch Tabs getrennt |

```sh
dgw x 'Products.filter(p => p.price > 100).map(p => [p.name, p.price])' -o raw |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

Fehler gehen nach stderr, mit ihrem Code zuerst (`dgw: forbidden (ForbiddenError, 403): …`): die [Codes der
Clients](../index.md#errors).

| Exit-Code | |
| --- | --- |
| `0` | erledigt |
| `1` | das Gateway antwortete mit einem Fehler, oder eine Prüfung ist falsch (`stage exists`, `fetch` mit Unterschieden) |
| `2` | Verwendung: ein Befehl, ein Flag, Daten, die kein JSON sind, ein Profil, das es nicht gibt, eine fehlende Bestätigung |
| `3` | keine Verbindung: das Gateway ist nicht erreichbar |

## Lesen im Streaming {#stream}

`dgw stream` (`st`) liest eine Abfrage im Streaming über `http(s)://` oder `ws(s)://`: Es schreibt die Zeilen, so wie
das Gateway sie liest, eine pro Zeile mit `-o ndjson` (sein Standard) oder `raw`, ohne das ganze Ergebnis im
Speicher. `--batch-size` sind die Zeilen jedes Stapels (1 bis 10 000), `--max-rows` die meisten Zeilen, die die
Abfrage geben darf, und `--limit` stoppt das Lesen im Gateway nach so vielen Zeilen.

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
```

## In einer Pipeline {#pipeline}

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

Die [CLI-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli), jedes ein Gateway in docker compose
und `dgw`:

| Lab | |
| --- | --- |
| [Simple](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple) | ein Schema bereitstellen, push, bulkInsert aus einer Datei, Export und Import |
| [Extend Model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) | abstrakte Entitäten; Filter, Includes, Projektionen und Gruppierungen |
| [Two stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages) | zwei Sources mit verschiedenen Mappings, `--stage` |
| [Two data sources, the same query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) | ein Stage über zwei Datenbanken, `dgw plan` |
| [Northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind) | die Datenbank Northwind, Abfragen mit `--var` und `-o table` |
| [Northwind, multiple data sources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) | MariaDB, PostgreSQL und MongoDB in einer Abfrage |
| [Northwind, multiple stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages) | mehrere Sources und Stages, Export und Import zwischen ihnen |
| [Northwind, CQRS](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) | drei Stages und ein Listener, der einen auf Stand hält |
| [Client](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/09-client) | das Gateway als Dienst: `dgw` und `curl` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) | `dgw read` und `dgw fetch` |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) | `dgw pull` |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) | `dgw introspect` |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) | `dgw incorporate` |
