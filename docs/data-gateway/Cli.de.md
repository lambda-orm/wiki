# Kommandozeile: dgw {#dgw}

`dgw` führt die Abfragen von λORM und die Operationen eines Data Gateway aus einem Terminal, einem Skript oder einer
Pipeline aus. Es ist eine statische Binärdatei, ohne etwas, das daneben installiert werden muss (kein Node, keine
Laufzeitumgebung), für Linux, macOS und Windows. Es ist auf dem [Go-Client](ClientGo.md) gebaut, hat also dieselben
fünf Transporte (das Schema der URL wählt REST, WebSocket oder MCP), dieselben Operationen und dieselben Fehlercodes,
und es besteht dieselbe Konformitätssuite, jede Operation als ihr Befehl ausgeführt.

Es ist nicht die [CLI von λORM](../cli/index.md) (`lambdaorm`), die von einem Projekt aus an einem Schema und seinen
Datenbanken arbeitet; `dgw` arbeitet an einem Gateway, über das Netzwerk, mit den Anmeldedaten eines Benutzers.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

## Installieren {#install}

| Wie | |
| --- | --- |
| Eine Binärdatei | Linux, macOS und Windows, amd64 und arm64: [Downloads](../Downloads.md#dgw), oder die Releases von [`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, mit `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest` |

Unter Linux und macOS entpacke es und lege `dgw` in den `PATH` (unter Windows die `dgw.exe` aus der `.zip` in einen Ordner des `PATH`):

```sh
tar -xzf dgw_0.2.0_linux_amd64.tar.gz          # ein Ordner dgw_0.2.0_linux_amd64/ mit dgw, README.md und LICENSE
sudo install dgw_0.2.0_linux_amd64/dgw /usr/local/bin/
dgw version --client
```

Die Binärdateien sind noch nicht signiert: macOS meldet, dass es den Entwickler nicht überprüfen kann
(`xattr -d com.apple.quarantine dgw`), und Windows SmartScreen kann warnen (**Weitere Informationen** → **Trotzdem
ausführen**). `checksums.txt` enthält den SHA-256 jeder Datei (`sha256sum -c checksums.txt --ignore-missing`).

Vervollständigung in der Shell: `dgw completion bash|zsh|fish|powershell --help`.

## Die Verbindung {#connection}

| Flag | Umgebung | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | die URL des Schemas: `http(s)://` REST, `ws(s)://` JSON-RPC über WebSocket, `mcp+http(s)://` MCP Streamable HTTP, `mcp+sse(s)://` MCP HTTP+SSE, `mcp+ws(s)://` MCP über WebSocket. Ohne das Schema (`http://host:8080`) die Wurzel des Gateways (`schemas`) |
| `--api-key` | `DATA_GATEWAY_API_KEY` | gesendet als `X-Api-Key` (oder `--api-key-header`) |
| `--token` | `DATA_GATEWAY_TOKEN` | gesendet als `Authorization: Bearer` |
| `--profile`, `-p` | `DGW_PROFILE` | ein Gateway, unter einem Namen bekannt (unten) |
| `--stage`, `--timeout`, `--header "Name: value"` | | die Stage der Abfragen, wie lange eine Operation dauern darf (standardmäßig 30s), ein weiterer Header |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (Standard), `yaml`, `table`, `ndjson` oder `raw` |

Anmeldedaten sind nie Teil der URL (`?apiKey=` oder `user:pass@` ist ein Fehler). Ein Flag bleibt im Verlauf der
Shell, also bevorzuge die Umgebung: in einer Pipeline die Secrets der CI als `DATA_GATEWAY_API_KEY` oder
`DATA_GATEWAY_TOKEN`.

### Profile {#profiles}

Ein Profil benennt ein Gateway: seine URL und die **Namen** der Variablen, die seine Anmeldedaten enthalten, nie die
Anmeldedaten selbst. Sie werden in `~/.config/dgw/config.yaml` gespeichert (`DGW_CONFIG` oder `--config` für eine andere
Datei), die nur ihr Benutzer lesen kann.

```sh
dgw profile set local --url http://localhost:8080/ --api-key-env NORTHWIND_KEY
dgw profile set prod  --url https://api.example.com/data/northwind --token-env PROD_TOKEN --output table
dgw profile use local          # das aktuelle
dgw profile list
dgw -p prod schema entities    # ein anderes, für einen Befehl
```

Jede Einstellung kommt aus der ersten Quelle, die sie hat: den Flags, dann dem mit `--profile` oder `DGW_PROFILE`
gewählten Profil, dann der Umgebung, dann dem aktuellen Profil.

## Befehle {#commands}

| Befehl | |
| --- | --- |
| `execute <query>` (`exec`, `x`) | führt eine Abfrage von λORM aus: ihre Zeilen, oder was ein Schreibvorgang antwortet |
| `stream <query>` (`st`) | liest eine Abfrage im Streaming: ihre Zeilen, so wie das Gateway sie liest, eine pro Zeile (Gateway ≥ 8.2) |
| `query <name>` (`q`), `queries` | eine Abfrage der Projekte des Schemas über ihren Namen (`Northwind.customersOf`); die, die die Anmeldedaten nutzen dürfen |
| `script <script>` | ein Skript von λORM in einer Transaktion (`scripts.enabled`) |
| `queued <query> --topic <topic>` | stellt eine Abfrage in die Warteschlange: das Gateway führt sie im Hintergrund aus |
| `plan`, `metadata`, `model`, `parameters`, `constraints <query>` | was eine Abfrage ausführen, lesen, liefern, brauchen und prüfen würde, ohne sie auszuführen |
| `approval <id> [--wait]` | der Zustand eines Schreibvorgangs, der darauf wartet, dass eine Person ihn genehmigt |
| `subscribe --entity <e> \| --query <q> \| --name <n>` | die Schreibvorgänge einer Entität, oder das Ergebnis einer Abfrage jedes Mal, wenn es sich ändert, als NDJSON (`ws://`) |
| `listen <event>…` | die Benachrichtigungen des Gateways (`schema.statusChanged`, `queue.completed`, `queue.failed`) als NDJSON (`ws://`) |
| `schema get\|version\|domain\|views` | das Schema, wie das Gateway es geladen hat |
| `schema entities\|enums\|sources\|stages [name]`, `schema mappings [mapping [entity]]` | alle, oder eines |
| `schema search <text>`, `schema describe <entity>…` | Namen, die einen Text enthalten; einige Entitäten, je zwei Zeilen |
| `schema typings` | die TypeScript-Deklarationen der Domäne (`> model.d.ts`) |
| `stage exists\|export\|import <stage>` | die Daten einer Stage (`exists` endet mit 1, wenn die Stage nicht existiert) |
| `files list`, `files upload <entity> <property> <file>`, `files url <entity> <property> <key>` | die Dateien einer Eigenschaft: eine hochladen (dgw sendet ihre Bytes an den Speicher und gibt ihren Schlüssel aus), eine URL, um eine zu lesen |
| `version [--client]`, `health`, `ping`, `schemas`, `whoami` | das Gateway: seine Version, ob es gesund ist, ob es antwortet, seine Schemas (an seiner Wurzel), die Anmeldedaten |
| `profile list\|show\|set\|use\|remove`, `completion` | die Konfiguration |

`dgw <command> --help` enthält die Flags und Beispiele jedes Befehls.

### Die Abfrage und ihre Daten {#data}

Die Abfrage, oder das Skript, ist der Text des Arguments, der Inhalt einer Datei (`@query.txt`) oder stdin (`-`). Ihre
Daten sind `--data` (`-d`): JSON, `@data.json` oder `-`. Du kannst `--var name=value` (`-v`) hinzufügen, so oft wie
nötig: Der Wert wird als JSON gelesen, wenn er gültiges JSON ist (`50`, `true`, `null`, `[1,2]`, `"50"`), und sonst
als Text. Die Optionen der Abfrage: `--view`, `--context name=value`, `--include-null`, `--include-empty`, `--stage`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw query Northwind.customersOf -v country=Germany -o ndjson | jq -r .name
```

Ein Schreibvorgang, der auf eine Genehmigung wartet (`approval.required` im Gateway), antwortet
`{ approval, status: "pending" }`. Mit `--wait` fragt dgw nach, bis eine Person entscheidet, gibt das Ergebnis aus und
endet mit 1, wenn der Schreibvorgang abgelehnt wird oder abläuft.

### Ausgabe für Skripte {#output}

| `-o` | |
| --- | --- |
| `json` | eingerückt (`--compact` für eine Zeile); die Schlüssel in der Reihenfolge, in der das Gateway sie liefert |
| `yaml` | |
| `table` | eine Liste von Objekten in Spalten; ein Objekt als Schlüssel und Wert |
| `ndjson` | ein Element einer Liste pro Zeile (für `jq`, `split`, eine Warteschlange) |
| `raw` | für die Shell: ein Element einer Liste pro Zeile, seine Werte durch Tabs getrennt (`while IFS=$'\t' read -r name price`); ein einzelnes Objekt, ein Wert pro Zeile |

```sh
dgw x 'Products.filter(p => p.price > 100).map(p => [p.name, p.price])' -o raw |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

Fehler gehen nach stderr, mit ihrem Code zuerst (`dgw: forbidden (ForbiddenError, 403): …`). Die Codes sind dieselben
wie die der Fehler der Clients (`invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`,
`conflict`, `timeout`, …).

| Exit-Code | |
| --- | --- |
| `0` | erledigt |
| `1` | das Gateway hat einen Fehler geantwortet, oder eine Prüfung ist falsch (`stage exists`, eine abgelehnte Genehmigung) |
| `2` | Verwendung: ein Befehl, ein Flag, Daten, die kein JSON sind, ein Profil, das nicht existiert |
| `3` | keine Verbindung: das Gateway ist nicht erreichbar |

### Lesen im Streaming {#stream}

Seit 0.2.0 liest `dgw stream` (`st`) eine Abfrage im Streaming, von einem Gateway 8.2 oder neuer über `http(s)://`
oder `ws(s)://`: es schreibt die Zeilen, so wie das Gateway sie liest, eine pro Zeile mit `-o ndjson` (sein
Standard) oder `raw`, ohne das ganze Ergebnis im Speicher; `json`, `yaml` und `table` warten auf alle. `--batch-size`
sind die Zeilen jedes Batches (1 bis 10 000), `--max-rows` die meisten Zeilen, die die Abfrage geben darf (mehr ist
ein Fehler), und `--limit` beendet das Lesen im Gateway nach so vielen Zeilen. Ein Fehler nach den ersten Zeilen
kommt nach ihnen, mit seinem Exit-Code.

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
dgw st 'Products.map(p => [p.name, p.price])' -o raw --limit 10 |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

### In einer Pipeline {#pipeline}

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

Die Suite der Clients, der Quellcode und das Änderungsprotokoll von `dgw` liegen in
[`packages/cli`](https://github.com/lambda-orm/data-gateway/tree/main/packages/cli) des Repositorys des Gateways;
[`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli) ist sein Spiegel, mit den Releases.
