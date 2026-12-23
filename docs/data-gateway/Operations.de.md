# Betrieb {#operations}

Wie das Gateway in der Produktion betrieben wird: sein Image, Kubernetes, seine Gesundheit, seine Metriken und seine
Logs.

## Docker {#docker}

Das Image ist [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway): ein in Rust geschriebenes Binary, `data-gateway`
(mit [λORM](LambdaOrm.md) darin), und der Oracle Instant Client. Es läuft als Benutzer 1000, liest die Konfiguration aus
`/config/data-gateway.config.yaml` (`DATA_GATEWAY_CONFIG_PATH`) und die Workspaces von dort, wo die Konfiguration es
angibt (per Konvention `/workspace`). Es hat kein `EXPOSE`: Die Ports stehen nur in der Konfiguration.

```yaml
# docker-compose.yml
services:
  data-gateway:
    image: flaviorita/data-gateway:9.38.1
    environment:
      DATA_GATEWAY_HTTP_PORT: "8080"
      DATA_GATEWAY_MCP_PORT: "8081"
      READER_KEY: ${READER_KEY}
      BACKEND_KEY: ${BACKEND_KEY}
      NORTHWIND_DB: ${NORTHWIND_DB}
    volumes:
      - ./data-gateway.config.yaml:/config/data-gateway.config.yaml:ro
      - ./workspace:/workspace:ro
    ports: [ "8080:8080", "8081:8081" ]
```

Das Image hat kein Werkzeug für einen Healthcheck von Docker (weder `curl` noch `node`): prüfen Sie `GET /health` von
außen, wie es die Probes von Kubernetes tun.

Der Workspace wird schreibgeschützt eingebunden: Ohne `management` schreibt das Gateway nicht hinein. Mit `management`
(die IDE, die Administration) muss er für den Benutzer 1000 (oder den in `user:` angegebenen) beschreibbar sein: Das
Gateway legt dort die Sitzungen und den Zustand der IDE (`.data-gateway/`) und die Dateien ab, die es bearbeitet.

Die Versionen `3.0.0-rc.*` sind Vorabversionen: Sie verschieben `latest` nicht.

### Mit der IDE {#with-the-ide}

Die [IDE](../ide/index.md) ist ein anderes Image, `flaviorita/data-gateway-ide`, neben dem Gateway: Der Browser spricht
mit ihr, und sie erreicht den `management`-Port, der für niemanden sonst veröffentlicht wird.

```yaml
services:
  data-gateway:
    image: flaviorita/data-gateway:9.38.1
    # … wie oben, mit transports.management.port: 9090 in seiner Konfiguration und ohne veröffentlichten Port 9090
  ide:
    image: flaviorita/data-gateway-ide:1.38.0
    environment:
      DATA_GATEWAY_IDE_TARGETS: "http://data-gateway:9090,http://data-gateway:8080,http://data-gateway:8081"
    ports: [ "127.0.0.1:8090:8080" ]
```

`DATA_GATEWAY_IDE_TARGETS` listet auf, was die IDE erreichen darf (`*`: alles, nur für eine IDE auf Ihrem Rechner).

## Kubernetes {#kubernetes}

- **Probes:** `livenessProbe` auf `GET /ping` (das Gateway antwortet). `GET /health` antwortet mit `200`, solange das
  Gateway antwortet, mit `DEGRADED`, wenn irgendein Schema nicht `ready` ist; um einen Pod aus dem Service zu halten,
  bis ein Schema bereit ist, geht die `readinessProbe` auf `GET /{schema}/health` (`503`, solange es nicht `ready` ist).
  Mit einem einzigen Schema an der Wurzel ist `GET /health` das dieses Schemas.
- **`management`:** ein interner `Service` ohne Ingress, nur von der IDE erreicht; oder weggelassen.
- **Konfiguration** in einer `ConfigMap`, die unter `/config` eingebunden wird, Secrets als Umgebungsvariablen aus einem
  `Secret` (`value: $READER_KEY` in der Datei).
- **Replikas:** REST, WebSocket und zustandsloses MCP (`stateful: false`) brauchen keine Session-Affinität. Mit einer
  [`state.source`](Configuration.md#state) teilen sich die Replikas die Sitzungen von `management`, den Zustand der IDE
  und die Benutzer und Rollen der Administration. Die [Abonnements](Changes.md#subscriptions) einer Replika hören die
  Schreibvorgänge, die über sie laufen. Der [Cache](Configuration.md#cache), die Zustellung der
  [Outbox](Changes.md#the-outbox) und [`cluster.valkey`](Configuration.md#cluster) sind noch nicht verfügbar.
- **Hinter einem Ingress mit Pfad:** `transports.<t>.basePath: /data-gateway`.
- **Hinter einem Load Balancer:** `trustedProxies` und die Rate Limits sind noch nicht verfügbar: Das Gateway sieht die
  Adresse des Load Balancers.
- **Herunterfahren:** `SIGTERM` stoppt die Transporte, wartet bis zu 10 s, bis sie geschlossen sind, schließt die Pools
  und beendet sich. Setzen Sie `terminationGracePeriodSeconds` auf mehr als diese Zeit.

## Health {#health}

| Route | Antwortet |
| --- | --- |
| `GET /ping` | `{ "message": "pong", "time" }`: das Gateway antwortet |
| `GET /health` | `200`, `{ "message": "OK" }`, wenn jedes Schema `ready` ist, sonst `"DEGRADED"`, mit dem Zustand jedes einzelnen |
| `GET /schemas` | jedes Schema mit `status` (`starting`, `ready`, `error`), `reason`, `since` und `restarts` |
| `GET /{schema}/health` | `200`, wenn dieses Schema `ready` ist, sonst `503` |
| `GET /status` | in `mcpHttp` und `mcpWebSocket`: der Zustand des Transports |

Ein Schema im Zustand `error` bleibt dort, bis es erneut geladen wird: Eine Änderung seines Schemas über die
[Administration](Admin.md) lädt es neu. Ein fehlgeschlagenes Neuladen behält die Version im Dienst und gibt seinen
Fehler als `pending` an.

## Metriken {#metrics}

`GET /metrics` liefert die Metriken im Textformat von Prometheus (`GET /{schema}/metrics` auch, derselbe Text: das
Gateway und seine Schemas teilen sich ein OpenTelemetry-SDK), mit den Namen der Kompatibilität OpenTelemetry →
Prometheus (wie der Collector und Prometheus 3 sie benennen), sodass ein Dashboard für das Gescrapte und für das per
OTLP Gesendete dient:

| Metrik | Attribute (Labels) |
| --- | --- |
| `http_server_request_duration_seconds` | `http_request_method`, `http_route` (die Vorlage: `/{schema}/execute`), `http_response_status_code`, `url_scheme`, `error_type` (ein 5xx) |
| `db_client_operation_duration_seconds` | `db_system_name`, `db_operation_name`, `db_collection_name`, `db_namespace`, `server_address`, `lambdaorm_dialect`, `lambdaorm_source`, `lambdaorm_stage`, `error_type` (jede Anweisung von λORM) |
| `db_client_response_returned_rows` | dieselben (die Zeilen eines Lesevorgangs) |
| `db_client_connection_wait_time_seconds`, `db_client_connection_count` | `db_client_connection_pool_name`, `db_client_connection_state` (die Pools von λORM) |
| `lambdaorm_query_duration_seconds`, `lambdaorm_query_compile_duration_seconds` | `lambdaorm_entity`, `lambdaorm_action`, `lambdaorm_category` (ein ganzer Ausdruck; seine Kompilierung) |
| `lambdaorm_transaction_duration_seconds`, `lambdaorm_stage_operation_duration_seconds`, `lambdaorm_constraint_violations_total`, `lambdaorm_schema_load_duration_seconds`, `lambdaorm_schema_changes_total` | ihre Stage, Aktion, Entität, Constraint |

`observability.metrics.enabled: false` oder `OTEL_SDK_DISABLED=true` deaktiviert sie (`/metrics` antwortet leer).

## Logs {#logs}

Das Gateway schreibt eine Zeile pro Ereignis: seinen Start, die Transporte, die es bedient, die Warnungen der
Konfiguration (ein noch nicht verfügbarer Abschnitt wird mit einer Warnung ignoriert) und die Zustände der Schemas.
`logger.level`: `error`, `warn`, `info`, `debug` (mit `debug` eine Zeile pro Anfrage mit ihrem Status und ihrer Zeit).

- `logger.format: text` (der Standard): eine Zeile auf der Standardfehlerausgabe mit Zeit, Level und, bei einer
  Anfrage, `trace=<id>`.
- `logger.format: json`: das [Log-Datenmodell von OpenTelemetry](https://opentelemetry.io/docs/specs/otel/logs/data-model/)
  auf der Standardausgabe, ein JSON pro Zeile, für einen Collector, der die Ausgabe der Container liest:

```json
{ "Timestamp": "1797847200000000000", "TraceId": "4bf92f3577b34da6a3ce929d0e0e4736", "SpanId": "53995c3f42cd8ad8",
  "TraceFlags": "01", "SeverityText": "WARN", "SeverityNumber": 13, "Body": "…",
  "Resource": { "service.name": "data-gateway" },
  "InstrumentationScope": { "Name": "lambdaorm-data-gateway", "Version": "9.37.0" } }
```

Mit einem OTLP-Endpoint geht jede Zeile auch als Log-Record, verknüpft mit dem Span ihrer Anfrage.

Das [Audit](Security.md#audit) der Schreibvorgänge ist eine eigene JSON-Zeile auf der Standardausgabe
(`"type": "audit"`) und, mit einem Endpoint, ein Log-Record `audit`, verknüpft mit der Trace seiner Anfrage.

## OpenTelemetry {#opentelemetry}

Um zu sehen, was λORM für eine Abfrage getan hat (ihre Kompilierung, die Verbindungen, jede Anweisung und ihre
Includes, mit ihren Zeiten), fragt man in der Anfrage danach: [`options.trace`](Rest.md#trace). Es braucht keine
`observability`.

Für einen Collector (Tempo, Jaeger, Grafana Alloy, ein OpenTelemetry Collector) exportiert das Gateway Traces, Metriken
und Logs per OTLP. Es wird über die Standardvariablen konfiguriert, wie jeder Dienst mit OpenTelemetry, und der
Abschnitt [`observability`](Configuration.md#observability) ist optional (die Variablen haben Vorrang):

| Variable | |
| --- | --- |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | wohin sie gehen (`http://collector:4318`: `/v1/traces`, `/v1/metrics`, `/v1/logs`); ohne sie, und ohne die eines Signals, **wird nichts exportiert** |
| `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`, `…_METRICS_ENDPOINT`, `…_LOGS_ENDPOINT` | die URL eines Signals, vollständig; ein Signal ohne Endpoint wird nicht exportiert |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `http/protobuf` (der Standard), `http/json`, `grpc` |
| `OTEL_EXPORTER_OTLP_HEADERS` (und `…_TRACES_HEADERS`…) | die Header des Exporters (Tokens): nur hier, nie in einer Datei |
| `OTEL_SERVICE_NAME`, `OTEL_RESOURCE_ATTRIBUTES` | die Ressource (standardmäßig `data-gateway`) |
| `OTEL_TRACES_SAMPLER`, `OTEL_TRACES_SAMPLER_ARG` | standardmäßig `parentbased_always_on`: die Entscheidung des Aufrufers gilt (hat er gesampelt, sampelt das Gateway auch) |
| `OTEL_METRIC_EXPORT_INTERVAL` | ms zwischen zwei Exporten der Metriken (60000) |
| `OTEL_BSP_*`, `OTEL_BLRP_*` | die Warteschlangen und Batches der Spans und der Log-Records (die Standardwerte des SDK) |
| `OTEL_TRACES_EXPORTER`, `OTEL_METRICS_EXPORTER`, `OTEL_LOGS_EXPORTER` | `none` deaktiviert ein Signal |
| `OTEL_SDK_DISABLED=true` | kein SDK: nichts wird exportiert oder gemessen |

```bash
docker run -e OTEL_EXPORTER_OTLP_ENDPOINT=http://alloy:4318 -e OTEL_SERVICE_NAME=data-gateway … flaviorita/data-gateway
```

- **Traces:** ein `SERVER`-Span pro HTTP-Anfrage, benannt nach ihrer Routenvorlage (`POST /{schema}/execute`, mit
  `http.request.method`, `http.route`, `http.response.status_code`), pro WebSocket-Nachricht (`query.execute`, mit
  `rpc.system: jsonrpc`, `rpc.method`) und pro MCP-Aufruf (`tools/call orm_execute`, mit `mcp.method.name`,
  `gen_ai.tool.name`). Er ist Kind des `traceparent` des Aufrufers: der HTTP-Header oder `params._meta.traceparent`
  einer JSON-RPC-Nachricht (WebSocket, MCP), wie die [Clients](../clients/index.md) ihn senden. `traceresponse`
  beantwortet ihn.
- **Die Spans von λORM** liegen darunter: `lambdaorm.execute` (der Ausdruck, ohne die darin geschriebenen Werte) und
  ein `CLIENT`-Span pro an eine Datenbank gesendete Anweisung (`SELECT Orders`), mit `db.system.name`,
  `db.namespace`, `db.operation.name`, `db.collection.name`, `db.query.summary` und `db.query.text` mit seinen
  Parametern als Platzhaltern: **nie die Werte der Parameter**. Die gleichzeitig laufenden Includes und die Lesevorgänge
  im Streaming bleiben in derselben Trace. Ein Schema mit eigenem `infrastructure.observability` behält seine eigenen
  Regeln (welche Ausdrücke getraced werden); eines ohne wird getraced, wie das Gateway es sagt.
- **Der Akteur:** die Zugangsdaten (und bei `management` die Sitzung, die IDE und die Adresse) erreichen λORM
  (`enduser.id`, die Variable `user` seiner Regeln); ein von einem Client gesendetes `options.actor` wird ersetzt.
- **Metriken** per OTLP, dieselben wie [`/metrics`](#metrics), unter ihren OpenTelemetry-Namen
  (`http.server.request.duration`, `db.client.operation.duration`, …).
- **Logs** per OTLP: jede Zeile des [Logs](#logs) und das [Audit](Security.md#audit) (`event: audit`), verknüpft mit
  der Trace ihrer Anfrage.
- **Der Export hält nie eine Abfrage auf:** die Spans und die Records gehen in Batches aus eigenen Threads, über
  begrenzte Warteschlangen (standardmäßig 2048 Spans, `OTEL_BSP_MAX_QUEUE_SIZE`); ist eine Warteschlange voll, werden
  sie verworfen und gezählt, und ein ausgefallener Collector verlangsamt die Anfragen nicht.
