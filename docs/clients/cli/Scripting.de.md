# dgw in Skripten und Pipelines {#scripting}

dgw ist dafür gemacht, aus einem Shell-Skript, einem `Makefile` oder einer Pipeline aufgerufen zu werden: Die
Ergebnisse gehen im gewünschten Format nach stdout, die Fehler mit ihrem Code zuerst nach stderr, und der Exit-Code
sagt, was passiert ist.

## Ausgabeformate {#output}

`-o` (`--output`), das `output` des Profils oder `DGW_OUTPUT` wählen das Format; standardmäßig `json`.

| `-o` | |
| --- | --- |
| `json` | eingerückt, mit den Schlüsseln in der Reihenfolge, in der das Gateway sie liefert; `--compact` für eine Zeile |
| `yaml` | YAML in Blöcken, die Schlüssel in derselben Reihenfolge |
| `table` | eine Liste von Objekten in Spalten (die Schlüssel aller, in der Reihenfolge ihres Auftretens); ein Objekt in zwei Spalten, Schlüssel und Wert; ein Wert, der ein Objekt oder eine Liste ist, als JSON |
| `ndjson` | ein Element einer Liste pro Zeile (für `jq`, `split`, eine Queue) |
| `raw` | für die Shell: ein Element einer Liste pro Zeile, seine Werte durch Tabs getrennt; ein einzelnes Objekt, ein Wert pro Zeile; `null` leer |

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

`dgw stream` schreibt standardmäßig `ndjson`, während die Zeilen kommen ([Datenbefehle](Data.md#stream)). Die Befehle
eines Stage sagen ohne `-o` in Worten, was sie getan haben; mit `-o json` liefern sie das Ergebnis des Gateways
([Schema und Stages](Schema.md#preview)).

## Fehler {#errors}

Fehler gehen nach stderr, mit dem Code des Fehlers zuerst, seinem Namen und Status, dem Code der Datenbank, wenn es
einen gibt, und der Meldung; für einen Namen, den es nicht gibt, die ähnlichsten:

```text
dgw: forbidden (ForbiddenError, 403): …
dgw: not_found (NotFoundError, 404): …
  Prodcts doesn't exist; did you mean Products?
```

Die Codes sind dieselben wie bei den Fehlern aller Clients:

| Code | Wann |
| --- | --- |
| `invalid` | 400, 415 oder 422: die Abfrage, das Modell oder ein Wert ist falsch |
| `unauthorized` | 401: keine Zugangsdaten, oder falsche |
| `forbidden` | 403: den Zugangsdaten fehlt die Berechtigung |
| `not_found` | 404: ein Name, den das Schema nicht hat |
| `unique`, `foreign_key`, `conflict` | 409: ein eindeutiger Schlüssel, ein Fremdschlüssel, ein anderer Konflikt |
| `timeout` | 408 oder 504, oder `--timeout` ist abgelaufen |
| `too_large`, `rate_limited`, `unavailable`, `internal` | 413, 429, 503 (das Schema ist nicht bereit), jeder andere Status |
| `truncated` | MCP: die Liste wurde bei `mcp.maxRows` abgeschnitten (`--truncated` nimmt die abgeschnittenen Zeilen) |
| `unsupported` | die Operation gibt es auf diesem Transport nicht |
| `transport` | die Verbindung ist gescheitert |

```sh
if ! out=$(dgw x 'Categories.insert()' -d @category.json 2>&1); then
  case "$out" in
    "dgw: unique"*) echo "already there" ;;
    *) echo "$out" >&2; exit 1 ;;
  esac
fi
```

## Exit-Codes {#exit}

| Exit-Code | |
| --- | --- |
| `0` | erledigt |
| `1` | das Gateway hat einen Fehler geantwortet, oder eine Prüfung ist falsch: `stage exists` eines Stage ohne Zustand, `fetch` mit Unterschieden, `health` nicht in Ordnung, `schema file validate` mit Problemen, `schema file put` einer Version, die sich geändert hat, `test` mit einem Fehlschlag, ein gescheiterter Job, eine mit Nein beantwortete Bestätigung |
| `2` | Bedienung: ein Befehl oder Flag, das es nicht gibt, ein fehlendes Argument, Daten, die kein JSON sind, ein Profil, das es nicht gibt, keine URL, eine nötige Bestätigung ohne Terminal (`--yes`) |
| `3` | keine Verbindung: das Gateway ist nicht erreichbar (abgelehnt, geschlossen, ein abgelehnter Handshake) |

```sh
dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
dgw fetch > /dev/null || echo "the database drifted from the schema"
until dgw ping > /dev/null 2>&1; do sleep 2; done
```

## In einer Pipeline {#pipeline}

- Die Zugangsdaten aus den Secrets des CI, als `DATA_GATEWAY_API_KEY`, `DATA_GATEWAY_TOKEN` oder
  `DATA_GATEWAY_USER` + `DATA_GATEWAY_PASSWORD`: nie als Flags.
- Kein `dgw login`: Ohne Sitzung öffnen die Zugangsdaten für jeden Befehl von management eine und schließen sie an
  seinem Ende; oder `DATA_GATEWAY_SESSION` mit einer vorher geöffneten.
- `--yes` bei den Befehlen, die fragen (`push`, `pull`, `import`, `seed`, `migrate --to`…), `--confirm <stage>` bei
  `drop`; `--dry-run`, um die Vorschau in einem Pull Request zu sehen, ohne etwas zu ändern.
- `--wait`, wenn ein anderer Job des Schemas laufen könnte.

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

## Vom Befehl lambdaorm kommend {#lambdaorm}

Jeder Befehl von `lambdaorm` und sein Platz in `dgw`. dgw fragt das Gateway über das Netz: Der Workspace gehört dem
Gateway, gewählt über die Route des Schemas.

| `lambdaorm` | `dgw` |
| --- | --- |
| `lambdaorm init` | `dgw schema create <route> [--dialect … --connection-var …]` |
| `lambdaorm version` | `dgw version` |
| `lambdaorm schema` | `dgw schema get\|domain\|entities\|mappings\|stages\|views…`; die `lambdaORM.yaml`: `dgw schema file get\|put\|validate` |
| `lambdaorm build -l <language>` | `dgw build -l node\|java\|kotlin\|csharp\|python\|go\|rust --out <folder>` |
| `lambdaorm push` | `dgw push [--allow-destructive]` |
| `lambdaorm pull` | `dgw pull [--keep]` |
| `lambdaorm fetch` | `dgw fetch` (Exit 1, wenn sich die Datenbanken und das Schema unterscheiden) |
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
| `-w <workspace>`, `-s <stage>`, `-e <envfile>` | die Route des Schemas (`--url`, `--schema`), `--stage`, die Variablen des Workspaces (`dgw schema variables set`) |
