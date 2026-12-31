# Konfiguration {#configuration}

Alles, was das Gateway tut, entscheidet **eine YAML-Datei**, die in den Container eingebunden und nie in das Image
eingebaut wird: welche Schemas es unter welchen Routen bereitstellt, welche Transporte es öffnet, wer sie nutzen darf
und mit welchen Limits. Diese Seite erklärt jeden Teil und endet mit der [Referenz](#reference) aller Schlüssel; der
[Erste Schritte](GettingStarted.md) enthalten eine vollständige kleine Datei.

- Pfad: `DATA_GATEWAY_CONFIG_PATH` (Standard `/config/data-gateway.config.yaml`). Sie ist **obligatorisch**: Ohne sie
  protokolliert das Gateway den Fehler und beendet sich mit Code 1. Ein ungültiger Wert (ein Port, der keine Zahl ist,
  eine unbekannte Aktion oder ein unbekanntes Tool) verhindert ebenfalls den Start, mit der Liste der Probleme;
  ein unbekannter Abschnitt oder Schlüssel wird gemeldet und ignoriert.
- `$VAR` und `${VAR}` werden an jeder Stelle der Datei durch Umgebungsvariablen ersetzt, auch innerhalb eines Textes
  (`"${HOST}:${PORT}"`). Eine nicht definierte Variable gilt als **nicht gesetzt**: Ein Transport, dessen `port: $VAR`
  nicht definiert ist, wird nicht bereitgestellt; ein Schlüssel oder ein Passwort eines Benutzers, dessen Wert nicht
  definiert ist, verhindert den Start.
- Die λORM-Schemas (`lambdaORM.yaml`, Quellen, Mappings, Stages, Warteschlange) bleiben in ihren Workspaces. Die Datei
  des Gateways gibt an, wo sie sich befinden, wie jedes erreicht wird und wie es bereitgestellt wird.

## Transporte und Ports {#transports-and-ports}

Ein Transport wird **nur bereitgestellt, wenn er einen Port hat**. Es gibt keine Standardports, weder im Code noch im
Image:

| `transports.<name>` | Ergebnis |
| --- | --- |
| fehlt | nicht bereitgestellt |
| vorhanden ohne `port`, oder `port: $VAR` mit nicht definierter Variable | nicht bereitgestellt (protokolliert: `mcpHttp not exposed: no port configured`) |
| `port`, der keine Ganzzahl 1–65535 ist | Konfigurationsfehler: Das Gateway startet nicht |
| zwei Transporte auf demselben `host:port` | Konfigurationsfehler |
| überhaupt kein Transport bereitgestellt | Konfigurationsfehler |

So kann dieselbe Datei MCP nur dort bereitstellen, wo `DATA_GATEWAY_MCP_PORT` definiert ist. Die Transporte werden unter
[Transporte](Transports.md) beschrieben.

## Schemas {#schemas}

Ein **Schema** ist ein λORM-Workspace (ein Ordner mit `lambdaORM.yaml`), der unter einer **Route** (`iot/v1`)
bereitgestellt wird. Schemas werden auf zwei Arten deklariert, die kombiniert werden können.

**Erkannt (`orm.workspacePath`).** Der Ordner wird beim Start durchlaufen: Jeder Ordner mit einer `lambdaORM.yaml` ist ein
Schema, und sein relativer Pfad ist seine Route. Unterhalb eines Schemas endet der Durchlauf (ein Workspace hat eigene
Ordner).

```
/workspace                          (orm.workspacePath)
├── iot/
│   ├── v1/lambdaORM.yaml    →  schema "iot/v1"       →  /iot/v1/...
│   └── v2/lambdaORM.yaml    →  schema "iot/v2"       →  /iot/v2/...
└── accounts/
    └── v1/lambdaORM.yaml    →  schema "accounts/v1"  →  /accounts/v1/...
```

**Deklariert (`orm.schemas[]` mit `workspace`).** Die Route hängt nicht davon ab, wo der Ordner liegt: ein Volume pro
Schema oder eine Instanz, die nur einige Schemas bereitstellt.

```yaml
orm:
  workspacePath: /workspace
  schemas:
    - path: accounts/v1
      workspace: /mnt/accounts          # a folder with lambdaORM.yaml, or the file itself
```

**Angepasst.** Ein Eintrag in `orm.schemas[]` ohne `workspace` passt ein erkanntes Schema an (sein `path` muss mit einem
übereinstimmen). Was ein Schema anpassen kann:

| Schlüssel eines Schemas | Wirkung | Wenn nicht gesetzt |
| --- | --- | --- |
| `transports` | die Transporte, die es bereitstellen; auf den anderen existieren seine Routen nicht (`404`) | alle bereitgestellten Transporte |
| `authentication` | ersetzt die Authentifizierung (wie ein Benutzer hereinkommt) für dieses Schema, auf allen seinen Transporten | die des Transports, sonst die globale |
| `authorization` | `roles`: was das Gateway seinen [Rollen von λORM](Security.md#roles) hinzufügt (`stages`, `actions`, die Limits, `approval`); `context`: die [Schlüssel des Kontexts](Security.md#context), die der Client wählt | keine Aktionen, die Stage des Schemas; keine Schlüssel |
| `env` | Variablen, die sein Worker erhält (siehe unten) | seine `.env` und die Basisvariablen |
| `scripts` | `enabled` und die Limits für Skripte | `scripts` |
| `mcp.maxRows`, `mcp.tools` | Zeilenlimit und Tools seines MCP-Servers | `mcp` |
| `server.timeout`, `server.maxConcurrent`, `server.maxStreams`, `server.maxResponseBytes` | Timeout, gleichzeitige Operationen, gleichzeitige Lesevorgänge im Streaming und Antwortgröße | `server` |
| `cache`, `outbox` | der [Cache](#cache) seiner Lesevorgänge; wohin seine [Outbox](Changes.md#the-outbox) geht | `cache`, `outbox` |
| `runtime.mode`, `runtime.maxMemoryMb`, `runtime.checkConnections`, `runtime.workers` | `thread` / `process`, Speicher seines Workers, ob seine Verbindungen beim Start geprüft werden, wie viele Worker es hat | **noch nicht verfügbar**; `runtime` |

Die spezifischste Angabe gewinnt immer und **ersetzt** die anderen: Schema → Transport → global.

**Regeln:**

- Mindestens eines von `orm.workspacePath` oder ein `orm.schemas[]` mit `workspace`. Mit `orm.watch` (dem Standard)
  startet ein leeres Volume und wartet auf sein erstes Schema, und eine Anpassung eines Schemas, das noch nicht da ist,
  wird gemeldet und angewendet, sobald es erscheint; ohne `orm.watch` muss mindestens ein Schema gefunden werden.
- Zwei Schemas mit derselben Route oder eine Route, die Präfix einer anderen ist (`iot` und `iot/v1`), sind ein Fehler.
- Jedes Segment einer Route: `[a-zA-Z0-9_.-]`, und keiner der reservierten Namen: `health`, `ping`, `metrics`, `version`,
  `schemas`, `mcp`, `sse`, `messages`, `status`, `doc`, `api-docs`, `swagger`, `asyncapi`, `ui`, `whoami`, `typings`, `admin`.
- **Ein Schema an der Wurzel:** Wenn `workspacePath` selbst eine `lambdaORM.yaml` enthält (oder ein deklariertes Schema
  `path: ""` verwendet), wird es an der Wurzel bereitgestellt (`/execute`). Nur wenn es das einzige Schema ist.
- **Hot Reload** (`orm.watch`, standardmäßig an): ein neuer Ordner mit einer `lambdaORM.yaml` ist ein neues Schema,
  eine geänderte `lambdaORM.yaml` oder `.env` lädt ihr Schema blue-green neu (die zuletzt gestartete Version antwortet
  weiter, wenn die neue nicht startet), ein verschwundener Ordner nimmt sein Schema mit. Siehe [Administration](Admin.md#workspaces-in-the-volume).
- Jedes Schema verwendet die `infrastructure.queue` (Kafka) seiner eigenen `lambdaORM.yaml`, falls vorhanden.

## Umgebung jedes Schemas {#environment-of-each-schema}

λORM ersetzt die `$VAR` einer `lambdaORM.yaml` durch die Umgebung. Damit ein Schema weder die Zugangsdaten eines anderen
noch die Secrets des Gateways lesen kann, **erhält jeder Schema-Worker nur seine eigenen Variablen**, von höchster zu
niedrigster Priorität:

| Quelle | Beispiel |
| --- | --- |
| `schemas[].env` in der Datei des Gateways (die Werte können die Variablen des Gateways verwenden) | `DB_CONNECTION: $IOT_V1_DB` |
| eine `.env`-Datei im Workspace des Schemas (optional) | `/workspace/iot/v1/.env` |
| die Basisvariablen: `PATH`, `HOME`, `TZ`, `LANG`, `NODE_*`, `LD_LIBRARY_PATH`, `ORACLE_*` und `runtime.env.passthrough` | `TZ=UTC` |

Jede `lambdaORM.yaml` kann dieselben Namen verwenden, und das Gateway ordnet jeden davon seinem tatsächlichen Secret zu:

```yaml
orm:
  workspacePath: /workspace
  schemas:
    - path: iot/v1
      env: { DB_CONNECTION: $IOT_V1_DB }
    - path: iot/v2
      env: { DB_CONNECTION: $IOT_V2_DB }      # iot/v2 can be an exact copy of iot/v1
runtime:
  env:
    isolate: true                           # false: every schema gets the whole environment (local development)
    passthrough: [ KAFKA_BROKER ]           # variables every schema receives
```

Eine in `schemas[].env` verwendete Variable, die nicht definiert ist, bleibt undefiniert: Dieses Schema kann sich nicht
verbinden und wird mit dem Grund als `error` angezeigt; die anderen starten.

## Laufzeit {#runtime}

Der Abschnitt `runtime` ist noch nicht verfügbar: Das Gateway warnt davor und ignoriert ihn. Das Gateway ist ein
Prozess, in Rust geschrieben, der jedes Schema bedient; um Schemas zu trennen (verschiedene Teams oder Kunden, ein
kritisches Schema), betreiben Sie sie in getrennten Instanzen.

## Vollständiges Beispiel {#complete-example}

```yaml
# data-gateway.config.yaml
orm:
  workspacePath: /workspace
  schemas:
    - path: iot/v1                      # discovered: only adjustments
      transports: [ http ]              # not exposed by MCP
      env: { DB_CONNECTION: $IOT_V1_DB }
      scripts: { enabled: false }
    - path: iot/v2
      env: { DB_CONNECTION: $IOT_V2_DB }
      mcp: { maxRows: 100 }
      runtime: { maxMemoryMb: 1024, workers: 2 }   # two workers: a heavy query doesn't hold back the others
    - path: accounts/v1                 # declared: defines and adjusts
      workspace: /mnt/accounts
      env: { DB_CONNECTION: $ACCOUNTS_DB }
      runtime: { mode: process }
      authorization:                    # was das Gateway den Rollen von λORM seiner lambdaORM.yaml hinzufügt
        roles:
          shop.backend: { stages: [ '*' ], actions: [ script, queue, stage.import ] }

runtime:
  schemas: thread
  maxMemoryMb: 512

server:
  timeout: 120000                  # ms per request, message or tool call
  maxConcurrent: 64                # not available yet: simultaneous operations per schema; above it, 429
  requestBodySize: 14MB
  maxResponseBytes: 256MB          # not available yet: 0 = no limit
  compression: { enabled: true, threshold: 8KB }   # br or gzip, as the client accepts (http, management)
  keepAliveTimeout: 65000          # ms an idle connection stays open: longer than the balancer's

logger: { level: info, format: text }   # format json: the log data model of OpenTelemetry on stdout
metrics: { enabled: true }
audit: { enabled: true, includeData: false }

authorization:                     # die Benutzer und ihre Rollen von λORM in jedem Schema
  roles:                           # die Rollen der Administration
    admin: { actions: [ roles, observability, persist, schema.admin, session.admin ] }
  users:
    agent:
      roles: [ iot/v1.iot.reader, iot/v2.iot.reader ]
      keys: [ { name: agent, value: $AGENT_KEY } ]
    backend:
      roles: [ accounts/v1.shop.backend ]
      context: { username: backend }
      keys: [ { name: backend, value: $BACKEND_KEY } ]

authentication:                    # for every schema and transport that doesn't set its own
  adapter: local
  type: apikey
  header: X-Api-Key

rateLimit: { windowMs: 30000, max: 600 } # http and mcpHttp, per client address; max: 0 = no rate limit

scripts: { enabled: true, maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }

mcp:
  name: data-gateway
  tools: { include: [], exclude: [] }
  pageSize: 50                     # not available yet
  maxRows: 500

transports:
  http:
    port: $DATA_GATEWAY_HTTP_PORT
    trustedProxies: [ 10.0.0.0/8 ] # the balancer: its X-Forwarded-For gives the client's address (rate limit)
  mcpHttp:
    port: $DATA_GATEWAY_MCP_HTTP_PORT
    trustedProxies: [ 10.0.0.0/8 ]
  mcpWebSocket:
    port: $DATA_GATEWAY_MCP_WS_PORT
  webSocket:
    port: $DATA_GATEWAY_WS_PORT
  management:                      # the API of the IDE; without the variable, not exposed (production)
    port: $DATA_GATEWAY_MANAGEMENT_PORT
    trustedProxies: [ 10.0.0.0/8 ] # the network of the IDE: its X-Forwarded-For gives the browser's address
    sessions: { idleTimeout: 30m, maxLifetime: 12h }
```

## Beobachtbarkeit (OpenTelemetry) {#observability}

Das Gateway exportiert Traces, Metriken und Logs per OTLP, sobald es einen Endpoint gibt: die Standardvariablen
`OTEL_*` genügen ([Betrieb](Operations.md#opentelemetry) führt sie alle auf), und der Abschnitt `observability` ist
optional. Er hat die Form von `infrastructure.observability` einer `lambdaORM.yaml`
([Beobachtbarkeit](../schema/Observability.md)); die Variablen haben Vorrang. Ein einziges SDK dient dem Gateway und
seinen Schemas, sodass eine Anfrage und die Anweisungen von λORM eine einzige Trace bilden; ein Schema mit eigenem
`infrastructure.observability` behält seine Trace-Regeln.

```yaml
observability:
  serviceName: data-gateway                              # der Standard; OTEL_SERVICE_NAME hat Vorrang
  resource: { deployment.environment.name: production }  # OTEL_RESOURCE_ATTRIBUTES ergänzt es
  exporter: { type: otlp, endpoint: http://alloy:4318 }  # OTEL_EXPORTER_OTLP_ENDPOINT hat Vorrang; http/protobuf (oder http/json, grpc)
  traces:
    enabled: true                                        # der Standard
    sampler: { ratio: 1, parentBased: true }             # der Standard; OTEL_TRACES_SAMPLER hat Vorrang
    queryText: sanitized                                 # db.query.text ohne Werte (none: ohne es)
  metrics: { enabled: true }                             # der Standard: per OTLP und unter /metrics
  logs:
    adapters: [ { type: opentelemetry } ]                # der Standard: das Log und das Audit per OTLP
```

Ohne Endpoint wird nichts exportiert (die Metriken bleiben unter `/metrics`); `OTEL_SDK_DISABLED=true` schaltet alles
ab. Die Header des Exporters enthalten Tokens: Sie gehören nur in `OTEL_EXPORTER_OTLP_HEADERS` (`exporter.headers` in
der Datei verhindert den Start).

**Wo es gesehen wird** (`explore`): das Grafana der Installation, damit die IDE dort die Traces einer
Entität, ihre Metriken und ihre Logs öffnet. `management` nennt es unter `GET /observability` (ohne Zugangsdaten); es
erreicht das SDK von λORM nicht.

```yaml
observability:
  explore:
    grafana: https://grafana.example.com   # the URL of Grafana
    tempo: tempo                           # the uids of its datasources (these by default)
    prometheus: prometheus
    loki: loki
    orgId: 1
```

Die Observability aus der [Administration](Admin.md#observability) (`/admin/observability`) zu ändern, ist in
diesem Gateway noch nicht verfügbar: Sie wird beim Start aus diesem Abschnitt und den Variablen gelesen.

## Der Cache der Lesevorgänge {#cache}

**Noch nicht verfügbar**: Das Gateway warnt vor diesem Abschnitt und ignoriert ihn.
Das Folgende beschreibt, wie er funktionieren soll.

Ein Lesevorgang, der wiederholt wird, solange sich nichts geändert hat, was er liest, geht
nicht zurück zur Datenbank. Er ist aus, bis `cache.enabled: true` (global oder pro Schema): Ein Client kann ein
Ergebnis sehen, das bis zu `ttl` alt ist, wenn eine andere Anwendung in die Datenbank schreibt.

```yaml
cache:                      # auch orm.schemas[].cache
  enabled: true
  ttl: 60s                  # wie lange ein Ergebnis lebt
  maxEntries: 10000         # im Speicher; die am wenigsten genutzten gehen zuerst
  maxRowBytes: 1MB          # ein größeres Ergebnis wird nicht behalten
  entities:
    Prices: { ttl: 5s }               # ein anderes ttl für das, was sie liest
    AuditLogs: { enabled: false }     # was sie liest, wird nie behalten
```

- **Was behalten wird:** das Ergebnis eines `execute`, das nur liest, und einer
  [benannten Abfrage](Rest.md#named-queries), die nur liest; nie ein Schreibvorgang, ein Skript oder ein
  `execute-queued`.
- **Wessen:** Ein Ergebnis gehört zu seiner Abfrage, seinen `data`, seiner Stage und **der Rolle und dem Kontext dessen,
  der gefragt hat**: Zwei Identitäten mit einer anderen Rolle oder einem anderen Mandanten teilen nie eines; und
  `includeNull` / `includeEmpty`.
- **Bis wann:** Ein Schreibvorgang über λORM entfernt sofort alle Ergebnisse, die seine Entität lesen (auch über ein
  `include` oder eine Relation); was eine andere Anwendung schreibt, wird höchstens nach `ttl` gesehen.
- Bei mehreren Replikas hat jede ihren eigenen Cache; mit [`cluster.valkey`](#cluster) entfernt ein
  Schreibvorgang über eine beliebige Replika die Ergebnisse aller; ohne ihn sieht jede ihre eigenen: dort ein kurzes `ttl`.
- `/metrics` hat `data_gateway_cache_requests{result="hit|miss"}`, `data_gateway_cache_invalidations` und
  `data_gateway_cache_entries`; REST antwortet mit [`ETag` und `304`](Rest.md#execute).

## Replikas gemeinsam (Valkey) {#cluster}

**Noch nicht verfügbar**: Das Gateway warnt vor diesem Abschnitt und ignoriert ihn.
Das Folgende beschreibt, wie er funktionieren soll.

Mit einem geteilten Valkey (oder Redis: dasselbe Protokoll) meldet jede Replika den
anderen die Schreibvorgänge, die über sie laufen: Der [Cache](#cache) aller entfernt, was sie ändern, die
[Abonnements](Changes.md#subscriptions) aller erfahren davon, und die [Outbox](Changes.md#the-outbox) stellt eine
einzige Replika zu, die einen Lease hält (eine andere übernimmt, wenn sie geht).

```yaml
cluster:
  valkey:
    url: $VALKEY_URL           # valkey://[user:password@]host:6379[/db], valkeys:// (TLS); redis://, rediss://
    prefix: data-gateway
```

Nur Entität, Aktion, Schlüssel und Zeilenzahl reisen, nie die Daten. Fällt der Valkey aus, macht jede Replika mit ihren
eigenen Schreibvorgängen weiter (im Log und in `data_gateway_cluster_connected` gemeldet), und niemand stellt die Outbox
zu, bis er zurück ist.

## Der Zustand des Gateways {#state}

Was das Gateway von sich selbst speichert (die Sitzungen von `management`, den Zustand der
UI jeder Zugangsdaten, die [wartenden Schreibvorgänge](Security.md#approvals), die über die Administration geänderten
[Benutzer und Rollen](Security.md#roles)), liegt an einem Ort:

```yaml
state:
  source:
    dialect: SQLite                       # eine Instanz: eine Datei
    connection: /data/.data-gateway/state.sqlite
  # mehrere Replikas: eine Datenbank
  # source:
  #   dialect: PostgreSQL                 # auch MySQL, MariaDB, SqlServer, Oracle
  #   connection: $DATA_GATEWAY_STATE_URL # postgres://benutzer:passwort@host:5432/gateway
  refresh: 30s                            # wie oft eine Replika prüft, ob sich die Benutzer und Rollen geändert haben
  required: false                         # true: ohne seine Datenbank startet das Gateway nicht
```

- **Ohne `state`** ein SQLite des Volumes (`<orm.workspacePath>/.data-gateway/state.sqlite`), wie vor 4.4.0; ohne
  `orm.workspacePath` der Speicher.
- **Eine Datenbank** wird über λORM genutzt: Ihre Tabellen (`dg_sessions`, `dg_approvals`, `dg_access_items`…) werden beim
  Start des Gateways angelegt, und eine neue Version fügt hinzu, was sie braucht (sie löscht nie).
- **Mehrere Replikas** (`cluster.valkey`) mit dem Zustand in SQLite sind ein Fehler: Sie würden Daten verlieren.
- **Ohne seine Datenbank beim Start** startet das Gateway nur mit den Benutzern und Rollen der Konfiguration (nie
  eine Aktion mehr) und versucht es erneut; `required: true` (es startet nicht) ist noch nicht verfügbar.
- **`state.mapping`** (noch nicht verfügbar) nennt die Tabellen und Spalten des Systemschemas in einer Datenbank, pro Entität
  (`{ AccessItems: { table: gw_access, columns: { updatedBy: updated_by } } }`); ohne es `dg_` und seine Namen.
- **Aus der Administration** (noch nicht verfügbar; Berechtigung `persist`): [eine andere Datenbank oder ein anderes
  Mapping](Admin.md#persist), mit dem dorthin kopierten Zustand; gespeichert in `.data-gateway/persist.yaml`, über
  `state.source` und `state.mapping`.

## Die Geheimnisse des Deployments {#secrets}

Seit 9.47.0. Die Dateien der Konfiguration enthalten die Variablen (`$NAME`); das Deployment gibt ihnen ihre Werte. In der
Umgebung braucht ein neuer Wert einen Neustart. In einem **Ordner mit Geheimnissen** nicht: eine Datei pro Variable, mit dem
Namen der Variable und dem Wert als Inhalt. So binden Docker und Kubernetes sie ein, und so schreibt sie ein Agent von OpenBao
oder Vault.

| | |
| --- | --- |
| `DATA_GATEWAY_SECRETS_DIR` | der Ordner; ohne sie `/run/secrets`, wenn es ihn gibt. Ein angegebener, der nicht gelesen werden kann, stoppt den Start |

- **Eine Variable nimmt ihren Wert** aus dem Ordner, dann aus der Umgebung des Gateways, dann aus der `.env` des Schemas.
- **Der Ordner wird alle 2 Sekunden gelesen.** Ändert sich ein Geheimnis, werden die Schemas neu geladen, die es verwenden (in
  ihrer `lambdaORM.yaml` oder im Storage ihrer Backups); die anderen bleiben unberührt. Das bisherige antwortet, bis das
  neue bereit ist.
- **Wenn eine Datenbank das Passwort ablehnt** oder nicht erreichbar ist, wird der Ordner sofort gelesen. Eine Abfrage wird
  mit dem neuen Passwort wiederholt; ein Schreibvorgang nicht, weil ein Teil davon schon in einer anderen Source erledigt
  sein kann: Er schlägt fehl, und der nächste funktioniert.
- Die Storages und das Repository nehmen den neuen Wert, wenn sie das nächste Mal verwendet werden. Was nur beim Start des
  Gateways gelesen wird (die Benutzer und ihre Schlüssel, `state`, die Transporte), arbeitet bis dahin mit dem vorherigen:
  **Sicherheit → Variablen** der IDE sagt, welche warten.
- Eine Datei, die verschwindet oder leer ist, ändert nichts: Der bisherige Wert gilt weiter.
- Die Namen der geänderten Geheimnisse werden protokolliert, nie ihre Werte.

Mit dem Agenten von [OpenBao](https://openbao.org) eine Vorlage pro Variable, in einem Ordner, den beide Container
einbinden:

```hcl
template {
  destination = "/run/secrets/SHOP_DB_PASSWORD"
  contents    = "{{ with secret \"secret/data/shop\" }}{{ .Data.data.password }}{{ end }}"
}
```

Binden Sie den **Ordner** ein, nicht jede Datei: Ein Agent ersetzt die Datei, und eine einzeln eingebundene bleibt die alte.

Um das Passwort einer Datenbank ohne fehlgeschlagene Anfrage zu rotieren, verwenden Sie zwei Benutzer im Wechsel: Das neue
Passwort bekommt der, der gerade nicht verwendet wird, und die Variable der Verbindung wechselt zu ihm. Mit nur einem Benutzer
schlägt fehl, was zwischen der Änderung in der Datenbank und der im Ordner angefragt wird.

## Die Storages {#storages}

Seit 9.47.0. Wo das Gateway Dateien ablegt, an einer einzigen Stelle angegeben: Was sie verwendet, nennt nur einen Storage und
einen seiner Pfade. Das sind die Backups und die [Abfragen, die in Dateien gehen](Rest.md#exports).

```yaml
storages:
  - name: archive
    type: s3                      # file | ftp | s3
    bucket: acme-backups
    region: eu-west-1
    accessKeyId: $S3_KEY
    secretAccessKey: $S3_SECRET
    paths:
      - { name: daily, path: backups/daily }
  - name: disk
    type: file                    # ein Ordner des Gateways: in einem Container ein eingebundenes Volume
    path: /backups
    paths:
      - { name: daily, path: daily }
```

In der `lambdaORM.yaml` steht `backup: { storage: archive, path: daily, folder: erp/night }` einer Source. `path` ist der Name
eines seiner Pfade (ohne ihn der Storage selbst) und `folder`, optional, ein Ordner darin. Jedes Schema hat dort seinen eigenen
Ordner (`backups/daily/erp/night/<route>`). Die Pfade sind relativ zum Storage und verlassen ihn nie. Die Schlüssel jedes Typs
stehen unten; seine Zugangsdaten sind immer Variablen.

| `type` | Nötig | Optional |
| --- | --- | --- |
| `file` | `path` | |
| `ftp` | `host` | `port`, `user` (`anonymous`), `password`, `path`, `tls` (`true`: FTPS) |
| `s3` | `bucket` | `region` (`us-east-1`), `accessKeyId`, `secretAccessKey`, `path`; bei einem anderen S3 (MinIO, R2…) `endpoint` und `pathStyle` (`true` mit `endpoint`) |

(9.48.0) Mit `encryption` wird verschlüsselt und signiert, was ein Storage aufbewahrt:

```yaml
    encryption:
      recipients: [age1pq1…, age1pq1…]     # öffentliche Schlüssel: Betrieb und Wiederherstellung
      signingKey: ${BACKUP_SIGNING_KEY}    # womit das Gateway signiert
      trustedKeys: [ed25519:…]             # weitere akzeptierte Signaturen, um wiederherzustellen, was ein anderes erstellt hat
      required: true                       # nichts wird unverschlüsselt aufbewahrt
```

`lambdaorm backup-keys` erzeugt die Schlüssel. Die privaten, die die Backups öffnen, sind nicht für das Gateway: Sie werden
[beim Wiederherstellen](Rest.md#backup-encryption) angegeben. Ohne mindestens einen von ihnen kann niemand die Backups öffnen:
Bewahren Sie einen offline auf.

Es wird an drei Stellen angegeben, vom Allgemeinen zum Besonderen:

| Wo | Was es sagt |
| --- | --- |
| der Storage | `encryption`: die Schlüssel und die Regel für alles, was darin aufbewahrt wird |
| einer seiner Pfade | nichts: wie der Storage. `encryption: { … }`: seine eigenen Schlüssel oder seine eigene Regel; was er nicht sagt, kommt vom Storage. `encryption: false`: Er verschlüsselt nicht und signiert weiterhin |
| `backup` einer Source | `encrypt: true` oder `false` für ihre Backups; ohne es, wie der Storage und der Pfad es sagen. Jedes Backup kann [es ändern](Rest.md#backup-encryption) |

```yaml
    paths:
      - { name: daily, path: daily }
      - { name: legal, path: legal, encryption: { recipients: [age1pq1…], required: true } }
      - { name: public, path: public, encryption: false }
```

Die Komprimierung wird an denselben drei Stellen angegeben, mit `compression`: nur der Algorithmus (`zstd`) oder mit seiner
Stufe (`{ algorithm: zstd, level: 9 }`). Die der Source geht der des Pfads vor, und diese der des Storage. Auch jedes Backup kann
eine andere wählen.

| `algorithm` | `level` | |
| --- | --- | --- |
| `gzip` | 1 bis 9, standardmäßig 1 | was verwendet wird, wenn nichts anderes angegeben ist |
| `zstd` | 1 bis 19, standardmäßig 3 | braucht meist weniger Platz und weniger Zeit |
| `none` | | für einen Storage, der schon komprimiert |

Was oben `required` ist, lässt sich unten nicht lockern: Mit `required` im Storage wird ein Pfad mit `encryption: false`
abgelehnt, und `encrypt: false` ebenso.

## Das Repository {#repository}

Seit 9.47.0. Ein Git-Repository mit der Konfiguration, für `pull` und `push` ([Einstellungen](Admin.md#settings)):

```yaml
repository:
  url: https://github.com/acme/gateways.git
  branch: main                    # Standard
  folder: production              # standardmäßig seine Wurzel
  username: git                   # Standard
  password: $GIT_TOKEN
```

### Andere Orte, um sie aufzubewahren {#repository-types}

!!! note "Noch nicht verfügbar"
    Das Folgende, bis zum Start aus dem Repository, und der [Vault](#vault) brauchen ein Gateway nach 9.52.2, das noch nicht veröffentlicht ist.

`type` sagt, wo die Konfiguration aufbewahrt wird; ohne ihn `git`:

| `type` | Seine Felder | |
| --- | --- | --- |
| `git` | `url`, `branch`, `username`, `password` | jeder `push` ist ein Commit |
| `spring-cloud-config` | `url`, `application`, `profile` (`default`), `label` (`main`), `username`, `password` | nur lesend: Änderungen gehen in das Repository, das dieser Server ausliefert |
| `s3` | `bucket`, `region`, `accessKeyId`, `secretAccessKey`, `sessionToken`, `endpoint`, `pathStyle` | S3 oder was seine API spricht |
| `azure-blob` | `account`, `container`, `accountKey` oder `sasToken`, `endpoint` | das Token (SAS) muss lesen, schreiben, löschen und auflisten dürfen |
| `google-cloud-storage` | `bucket`, `serviceAccountKey`, `endpoint` | der Schlüssel ist das ganze JSON, das Google gibt |
| `ftp` | `host`, `port`, `user`, `password`, `tls` | |
| `sftp` | `host`, `port`, `user`, `password` oder `privateKey` (`passphrase`), `hostKey` | ohne `hostKey` sagt der Test, welchen der Server hat, und ihm wird nichts gesendet |
| `directory` | `path` | ein Ordner, wo das Gateway läuft: ein Volume. Er muss existieren |

Alle Arten haben außerdem:

- `folder`: der Pfad der Konfiguration darin. Dort liegen `data-gateway.config.yaml` und `schemas/<Route>/`, und alles wird von dort gelesen.
- `compress: true`: Jede Datei wird komprimiert abgelegt (zstd).
- `encrypt: true`: Jede Datei wird verschlüsselt abgelegt (age), mit dem Schlüssel von `encryptionKey`, einer Variable. **Neuer Schlüssel** in der IDE erzeugt einen: Bewahre eine
  Kopie auf, denn ohne ihn öffnet niemand die Konfiguration. Die Namen der Dateien sind nicht verschlüsselt.

Zugangsdaten sind immer eine Variable: In der Datei geschriebene halten `push` an.

### Aus dem Repository starten {#start-from-the-repository}

Ein Gateway kann seine Konfiguration holen, bevor es sie liest, auf zwei Arten:

- **`repository.loadOnStart: true`** in der Datei, die es hat. Das Repository muss es auch sagen, denn seine Datei ersetzt diese.
- **Aus seinem Deployment**, für ein Gateway ohne Dateien: die Variablen `DATA_GATEWAY_REPOSITORY_*`, eine pro Feld (`DATA_GATEWAY_REPOSITORY_SECRET_ACCESS_KEY`).
  Sie haben Vorrang vor `repository` der Datei, und die IDE zeigt sie, ohne sie zu ändern.

```sh
DATA_GATEWAY_REPOSITORY_TYPE=git
DATA_GATEWAY_REPOSITORY_URL=https://github.com/acme/gateways.git
DATA_GATEWAY_REPOSITORY_FOLDER=production
DATA_GATEWAY_REPOSITORY_PASSWORD='$GIT_TOKEN'       # ihr Wert oder der Name der Variable, die ihn hat
```

Die Dateien kommen dorthin, wo sie immer liegen, also müssen die Datei der Konfiguration und `orm.workspacePath` beschreibbar sein. In einem Volume sind sie
die letzte gute Kopie:

- Antwortet das Repository nicht innerhalb von 30 s oder hat es etwas, mit dem das Gateway nicht starten würde, startet es mit dieser Kopie, und das Log und die IDE
  sagen es. Ohne Kopie startet es nicht.
- Was hier geändert und nicht gepusht wurde, wird nicht ersetzt.
- Das Ersetzte bleibt in `.data-gateway/settings`. Eine Änderung im Repository gilt ab dem nächsten Start oder mit `pull`.

## Der Vault {#vault}

Das Gateway kann die Werte seiner Variablen in einem Vault suchen. Dessen Werte kommen zuerst; was er nicht hat, wird im
[Ordner der Secrets](#secrets), in der Umgebung und in der `.env` des Schemas gesucht. Sie sind nur im Speicher.

```yaml
vault:
  type: hashicorp            # HashiCorp Vault oder OpenBao
  url: https://vault.acme.com:8200
  path: data-gateway/production
  auth: approle              # token (Standard), approle oder kubernetes
  roleId: data-gateway
  secretId: $VAULT_SECRET_ID
```

| `type` | Seine Felder | Die Variablen |
| --- | --- | --- |
| `hashicorp` | `url`, `path`; `mount`, `kvVersion`, `namespace` | die Schlüssel des Secrets `path` |
| `aws-secrets-manager` | `region`, `path`; `endpoint` | die im Secret `path` |
| `azure-key-vault` | `url`; `path` oder `prefix` | die im Secret `path` oder, ohne ihn, ein Secret pro Variable |
| `google-secret-manager` | `project`; `path` oder `prefix`, `endpoint` | dasselbe |

- Ein Secret mit den Variablen darin hat sie in JSON oder in Zeilen `NAME=Wert`. Mit einem Secret pro Variable wird `-` als `_` gelesen: mit `prefix: gw-` ist
  `gw-LAB-GIT-TOKEN` `LAB_GIT_TOKEN`.
- **In einer Cloud** ist `auth` entweder `identity`, die Identität, die die Cloud der Maschine oder dem Pod gibt und die keine Zugangsdaten braucht; oder `credential`, mit seinen Schlüsseln.
- **`refresh`** sagt, wie oft er erneut gelesen wird: `30s`, oder `5m` in einer Cloud, wo jedes Lesen bezahlt wird. Die Schemas, deren Variable sich geändert hat, werden ohne
  Neustart neu geladen. Antwortet der Vault nicht mehr, gelten die bisherigen Werte weiter.
- **Was den Vault öffnet, kann nicht in ihm liegen:** Seine Zugangsdaten sind eine Variable des Deployments. Ein Gateway ohne Dateien nimmt den ganzen Vault von dort, in `DATA_GATEWAY_VAULT_TYPE`,
  `_URL`, `_PATH`, `_AUTH`, `_TOKEN`…, und dann können die Zugangsdaten des Repositorys im Vault liegen.
- Auf einen, der nicht antwortet, wird 15 s gewartet, dann startet das Gateway nicht; abgelehnte Zugangsdaten halten es sofort an.

**Konfigurations-Repository** und **Vault**, in den [Einstellungen der IDE](../ide/Administration.md#settings), füllen all das aus und testen es.

## Dateien von Eigenschaften {#files}

Eine Eigenschaft kann den Schlüssel einer Datei in einem Speicher halten (S3 — AWS oder
ein anderes mit seinem `endpoint` — oder Azure Blob): Das Gateway signiert kurzlebige URLs zum Hochladen und Lesen, und
die Bytes gehen direkt zwischen Client und Speicher, nie über das Gateway. Global oder pro Schema:

```yaml
files:
  storages:
    images:
      type: s3
      bucket: shop-images
      region: eu-west-1
      # endpoint: https://minio.example.com
      accessKeyId: $S3_KEY
      secretAccessKey: $S3_SECRET
      prefix: products/
      maxBytes: 10MB
      types: [ image/png, image/jpeg ]
      expires: 5m
    invoices:
      type: azureBlob
      account: shopfiles
      container: invoices
      accountKey: $AZURE_KEY
  properties:
    Products.photo: images
    Orders.invoice: invoices
```

Die Routen stehen in der [REST API](Rest.md#files). Eine URL zum Lesen wird nur für einen Schlüssel signiert, den eine
Zeile der [Rolle](Security.md#views) des Aufrufers hält. S3 signiert Typ und Größe eines Uploads; Azure kann das nicht,
daher prüft das Gateway sie beim Signieren. Der Speicher muss den Origin der IDE erlauben (CORS), damit die
[IDE](../ide/Entities.md#data) hochlädt und liest.

## Referenz {#reference}

| Schlüssel | Standard | Hinweise |
| --- | --- | --- |
| `orm.workspacePath` | — | der Ordner, in dem Schemas erkannt werden |
| `orm.schemas[]` | `[]` | `path` (obligatorisch), `workspace` (definiert ein Schema) und Anpassungen |
| `orm.watch` | `true` | **noch nicht verfügbar**; Hot Reload der Workspaces; `false`, oder `{ enabled, intervalMs, debounceMs }` |
| `orm.watch.intervalMs` / `debounceMs` | `5000` / `300` | **noch nicht verfügbar**; der Durchlauf der Workspaces; wie lange Änderungen gesammelt werden |
| `admin.enabled` | — | **in 4.0.0 entfernt** (mit Warnung ignoriert): die [Administration](Admin.md) ist aktiv, wenn `transports.management` einen Port hat |
| `admin.allowAnonymous` | `false` | mit `authentication: none` administriert jeder (nur lokale Entwicklung) |
| `admin.maxFileBytes` | `2MB` | die größte geschriebene Datei |
| `admin.commandTimeoutMs` | `1800000` | **noch nicht verfügbar**; wie lange ein Befehl dauern darf: heute immer 30 Minuten |
| `admin.model` | `update` | **noch nicht verfügbar**; 8.1.0: das `model.ts` jedes Workspaces (`src/node/domain`, das von `dgw build`), mit seiner Domäne im Einklang gehalten, geschrieben jedes Mal, wenn eine Version des Schemas startet: `update` schreibt das vorhandene neu, `create` schreibt es auch, wenn keines da ist, `off` nie. Die Repositories werden nicht angetastet |
| `runtime.transports` | `shared` | **noch nicht verfügbar**; alle Transporte in einem Edge-Worker; `thread` und `process` werden gemeldet und laufen als `shared` |
| `runtime.schemas` | `thread` | **noch nicht verfügbar**; `thread` / `process` |
| `runtime.maxMemoryMb` | `512` | **noch nicht verfügbar**; pro Worker |
| `runtime.workers` | `1` | **noch nicht verfügbar**; Worker pro Schema, 1 bis 64; auch `orm.schemas[].runtime.workers` — [mehrere Worker](#runtime) |
| `runtime.checkConnections` | `true` | **noch nicht verfügbar**; eine nicht erreichbare Datenbank lässt das Schema in `error` (mit erneuten Versuchen), statt bei der ersten Abfrage fehlzuschlagen |
| `runtime.threadpoolSize` | `auto` | **noch nicht verfügbar**; `max(4, 2 × schemas in thread mode)`, höchstens 64 |
| `runtime.heartbeat.intervalMs` / `timeoutMs` | `5000` / `30000` | **noch nicht verfügbar** |
| `runtime.restart.initialDelayMs` / `maxDelayMs` | `1000` / `300000` | **noch nicht verfügbar**; wachsende Wartezeit zwischen Neustarts |
| `runtime.env.isolate` / `passthrough` | `true` / `[]` | **noch nicht verfügbar** |
| `server.timeout` | `120000` | pro HTTP-Anfrage, WebSocket-Nachricht und MCP-Tool-Aufruf; darüber `504` |
| `server.maxConcurrent` | `64` | **noch nicht verfügbar**; gleichzeitige Operationen pro Schema; darüber `429`; `0` = kein Limit |
| `server.maxStreams` | `0` | **noch nicht verfügbar**; gleichzeitig offene Lesevorgänge im Streaming in jedem Worker eines Schemas; darüber sofort `429 TooManyRequestsError` mit `Retry-After`, gezählt in `data_gateway_throttled_total`; `0` = kein Limit. Jeder Stream belegt eine Verbindung des Pools, solange er läuft: unter das `max` des Pools setzen. Auch pro Schema |
| `server.requestBodySize` | `14MB` | |
| `server.maxResponseBytes` | `256MB` | **noch nicht verfügbar**; darüber `413`; `0` = kein Limit. Während der Serialisierung des Ergebnisses geprüft, Zeile für Zeile |
| `server.compression.enabled` / `threshold` | `true` / `8KB` | **noch nicht verfügbar**; die Antworten von `http` und `management` ab dieser Größe gehen komprimiert, wenn der Client `Accept-Encoding` sendet: `br`, sonst `gzip`, auf der schnellsten Stufe |
| `server.keepAliveTimeout` / `headersTimeout` | `65000` / `keepAliveTimeout + 1000` | **noch nicht verfügbar**; ms, die eine ruhende Verbindung offen bleibt (länger als die eines Load Balancers); ms, die die Header einer Anfrage dauern dürfen (mehr als `keepAliveTimeout`); für die Server aller Transporte |
| `logger.level` | `info` | `error`, `warn`, `info`, `debug` |
| `logger.format` | `text` | `text` (eine Zeile auf stderr) oder `json` (das Log-Datenmodell von OpenTelemetry auf stdout): [Logs](Operations.md#logs) |
| `metrics.enabled` | `true` | **noch nicht verfügbar** |
| `audit.enabled` | `true` | das Audit von Schreibvorgängen ([Sicherheit](Security.md#audit)); `false` deaktiviert es |
| `audit.includeData` | `false` | `true` fügt die Parameter (`data`) hinzu, die personenbezogene Daten enthalten können |
| `authentication` | `{ adapter: none }` | [Sicherheit](Security.md) |
| `authentication.header` | `X-Api-Key` | der Header von `type: apikey` |
| `authentication.adapter: jwt` | — | die Tokens eines Identitätsanbieters: `issuer`, `audience`, `jwksUri`, `jwksHost` (9.44.0), `secret`, `algorithms`, `clockTolerance`, `principal.name`, `principal.roles.claim` (Standard `roles`), `principal.roles.map` (9.44.0), `context` ([Sicherheit](Security.md#jwt)) |
| `authentication.type` / `header` | — | `local`: `apikey`, `bearer` oder `basic`; die Schlüssel und Passwörter gehören zu `authorization.users` (`keys`, `tokens`, `users` in einer Methode stoppen das Gateway) |
| `authorization.users.<name>` | — | `roles` (`<schema>.<view>.<role>`, `<schema>.<view>.*`, `<schema>.*`, eine Rolle der Administration), `context` (Variable → ein Text, eine Zahl oder ein Boolean), `password`, `keys` (`{ name, value }`) — [Benutzer](Security.md#users) |
| `authentication.methods` | — | mehrere Authentifizierungen der Reihe nach: `jwt` und `local` ([Sicherheit](Security.md#jwt)) |
| `orm.schemas[].view` | `default` | die Rolle von λORM (`view.role`) eines Aufrufers ohne Rollen (`adapter: none`) |
| `orm.schemas[].queries.<name>` | — | **noch nicht verfügbar**; `maxRows`, `timeout` einer [benannten Abfrage](Rest.md#named-queries), nach ihrem Namen `[namespace.]name` |
| `cluster.valkey.url` / `prefix` | — / `data-gateway` | **noch nicht verfügbar**; der Valkey der [Replikas](#cluster) |
| `files.storages.<name>` | — | `type: s3` (`bucket`, `region`, `endpoint`, `accessKeyId`, `secretAccessKey`) oder `type: azureBlob` (`account`, `container`, `accountKey`, `endpoint`); `prefix`, `maxBytes` (10MB), `types`, `expires` (5m) — [Dateien](#files) |
| `files.properties.<Entität.Eigenschaft>` | — | der Speicher ihrer Dateien; auch `orm.schemas[].files` |
| `authorization.agents` | `true` | `false`: ohne die [Benutzer der Agenten](../ai/Roles.md) und die Rolle `agent_admin`; `orm.schemas[].authorization.agents`, ohne ihre Rollen in einem Schema |
| `authorization.roles.<name>` | — | eine Rolle der Administration: `actions` (`roles`, `observability`, `persist`, `schema.admin`, `session.admin`, `settings`; `'*'`) — [Rollen](Security.md#roles) |
| `orm.schemas[].authorization.roles.<view.role>` | — | nach `view.role` oder nach View: `stages` (`'*'` jede), `actions` (`'*'`, `<prefix>.*`), `maxRows`, `maxTotalRows`, `maxBytes`, `maxQueriesPerMinute`, `timeout`, `approval` — [Rollen eines Schemas](Security.md#roles) |
| `orm.schemas[].authorization.context.<key>` | — | `query`, `ttl` (`60`): ein Schlüssel des Kontexts, den der Client wählt, geprüft — [der Kontext](Security.md#context) |
| `orm.schemas[].stage` | — | die Stage einer Rolle ohne `stages` |
| `state.source` | das SQLite des Volumes | `dialect` (`SQLite`, `PostgreSQL`, `MySQL`, `MariaDB`, `SqlServer`, `Oracle`) und `connection` — [der Zustand](#state) |
| `state.refresh` | `30s` | wie oft eine Replika die Benutzer und Rollen der Administration neu liest |
| `state.required` | `false` | **noch nicht verfügbar**; ob das Gateway ohne seine Datenbank startet |
| `state.mapping.<Entity>` | `dg_…` | **noch nicht verfügbar**; `table`, `columns`: die Tabellen des Systemschemas in einer Datenbank |
| `observability.explore` | — | `grafana`, `tempo`, `prometheus`, `loki`, `orgId`: [wo es gesehen wird](#observability) |
| `mcp.approval` / `mcp.approvalExpires` | `none` / `1h` | **noch nicht verfügbar**; `writes`: jeder Schreibvorgang über MCP [wartet auf eine Person](Security.md#approvals); auch pro Schema |
| `orm.schemas[].authorization.roles.<view.role>.approval` | — | **noch nicht verfügbar**; `writes`: die Schreibvorgänge dieser Rolle warten, auf jedem Transport |
| `cache.enabled` | `false` | **noch nicht verfügbar**; der [Cache der Lesevorgänge](#cache); auch pro Schema |
| `cache.ttl` / `maxEntries` / `maxRowBytes` | `60s` / `10000` / `1MB` | **noch nicht verfügbar**; |
| `cache.entities.<entity>` | — | **noch nicht verfügbar**; `{ ttl }` oder `{ enabled: false }` für das, was sie liest |
| `outbox.destinations[]` | `[]` | **noch nicht verfügbar**; wohin die [Outbox](Changes.md#the-outbox) geht: `type: webhook` (`url`, `secret`, `timeout`, `entities`) oder `type: kafka` (`topic`, `entities`); auch pro Schema |
| `outbox.interval` / `batch` | `1s` / `100` | **noch nicht verfügbar**; wie oft nach ausstehenden Ereignissen gesucht wird; wie viele pro Runde |
| `outbox.dispatch` | `true` | **noch nicht verfügbar**; diese Replika stellt zu; `false` (oder `DATA_GATEWAY_OUTBOX_DISPATCH=false`) in allen Replikas außer einer |
| `transports.<t>.authentication` | `authentication` | ersetzt die globale für diesen Transport |
| `rateLimit.windowMs` / `rateLimit.max` | `30000` / `600` | **noch nicht verfügbar**; `http` und `mcpHttp`, pro Adresse des Clients; `max: 0` deaktiviert es. Vor 8.2.0 war `max` `30` |
| `scripts.enabled` | `false` | `POST /script` sowie das zugehörige Tool und die Methode |
| `scripts.maxLength` / `timeoutMs` / `maxIterations` | `20000` / `30000` / `100000` | eine Anfrage kann weniger anfordern, nie mehr |
| `transactions.enabled` | `false` | die [interaktiven Transaktionen](../usage/Transaction.md); eine Rolle braucht auch die Aktion `transaction` |
| `transactions.idleTimeout` / `maxLifetime` | `30s` / `5m` | ohne Anfragen, und insgesamt: danach wird sie zurückgerollt |
| `transactions.maxPerCredential` / `maxTotal` | `5` / `100` | gleichzeitig offen pro Benutzer, und in einem Schema |
| `mcp.name` | `lambdaorm-data-gateway` | der Name der MCP-Server der Schemas; der von management ist immer `data-gateway-management` |
| `mcp.tools.include` / `exclude` | `[]` / `[]` | Namen von [Tools](Mcp.md#tools) |
| `mcp.pageSize` | `50` | **noch nicht verfügbar**; Seitengröße von `tools/list` und `resources/list`: heute kommt jede Liste vollständig |
| `mcp.maxRows` | `500` | Zeilen von `orm_execute` / `orm_execute_script`; `0` = kein Limit. `orm_execute` liest höchstens `maxRows + 1` ([MCP](Mcp.md#results-and-errors)) |
| `mcp.freeQueries` | `true` | `false`: ein Agent nur mit den [benannten Abfragen](Mcp.md#named-queries); auch pro Schema |
| `mcp.workWrites` | `false` | `true`: Das MCP eines Schemas hat auch die [schreibenden Tools](Mcp.md#tools) (Modell, Projekte, Workbench, Befehle, Backups, Exporte) |
| `mcp.adminWrites` | `false` | `true`: Das MCP von management hat auch seine schreibenden Tools |
| `transports.http.trustedProxies` / `transports.mcpHttp.trustedProxies` | `[]` | **noch nicht verfügbar**; Adressen oder Netze (CIDR), deren `X-Forwarded-For` geglaubt wird: der Load Balancer, damit das Rate Limit nach der Adresse jedes Clients geht |
| `transports.<t>.port` | **keiner** | ohne Port wird der Transport nicht bereitgestellt |
| `transports.<t>.host` | `0.0.0.0` | |
| `transports.<t>.basePath` | `''` | ein Präfix vor der Route des Schemas (`/data-gateway`), hinter einem Ingress mit Pfad |
| `transports.<t>.publicUrl` | — | wo man den Transport von außen erreicht, mit seinem Base Path (`https://api.example.com/data`): was die IDE zeigt und öffnet (9.52.0). Ohne ihn der Host der Verbindung der IDE und der Port |
| `transports.<t>.maxConnections` | `1000` | die gleichzeitigen Verbindungen von `webSocket` und `mcpWebSocket`, und in `management` die des WebSocket und des HTTP+SSE seines MCP; eine mehr ergibt `503` |
| `transports.http.swagger.enabled` | `true` | **noch nicht verfügbar**; `/doc` und `/api-docs`; heute werden sie immer ausgeliefert |
| `transports.http.ui` | — | **in 4.0.0 entfernt** (mit Warnung ignoriert): die [UI](../ide/index.md) ist die data-gateway-ide |
| `transports.management.port` | **keiner** | die API der [IDE](../ide/index.md) und die [Administration](Admin.md) ([Transporte](Transports.md#management)) |
| `transports.management.sessions.idleTimeout` / `maxLifetime` | `30m` / `12h` | wann eine [Sitzung](Transports.md#sessions) endet: ohne Anfragen bzw. nach der Anmeldung; `30s`, `30m`, `12h`, `7d` oder Millisekunden |
| `transports.management.sessions.maxPerCredential` | `0` | gleichzeitige Sitzungen pro Benutzer; `0` = kein Limit; darüber schließt eine Anmeldung die älteste |
| `transports.management.sessions.store` | `auto` | `auto`: `<orm.workspacePath>/.data-gateway/state.sqlite` (von den Replikas geteilt); `memory`: nur diese Replika |
| `transports.management.trustedProxies` | `[]` | **noch nicht verfügbar**; Adressen oder Netzwerke (CIDR), deren `X-Forwarded-For` geglaubt wird: die IDE, damit die Adresse des Browsers sichtbar ist |
| `transports.mcpHttp.legacySse` | `false` | zusätzlich zu Streamable HTTP das ältere HTTP+SSE für ältere Clients |
| `transports.mcpHttp.stateful` | `false` | zustandsloses Streamable HTTP: Jede Replika beantwortet jede Anfrage; `true` (zustandsbehaftetes MCP) ist **noch nicht verfügbar** |
| `transports.<ws>.asyncapi.enabled` | `true` | **noch nicht verfügbar**; `GET /asyncapi` und `/asyncapi.json` von `webSocket` und `mcpWebSocket`; heute werden sie immer ausgeliefert |
| `observability` | — | OpenTelemetry, [oben](#observability); die Variablen `OTEL_*` haben Vorrang |
