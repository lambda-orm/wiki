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
    image: flaviorita/data-gateway:9.15.0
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
    image: flaviorita/data-gateway:9.15.0
    # … wie oben, mit transports.management.port: 9090 in seiner Konfiguration und ohne veröffentlichten Port 9090
  ide:
    image: flaviorita/data-gateway-ide:1.20.0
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

!!! note "Hinweis"
    Noch nicht verfügbar: `/metrics` antwortet mit einem leeren Text. Dieser Abschnitt beschreibt die Metriken, wie sie
    vorgesehen sind ([Noch nicht verfügbar](Comparison.md#not-yet)).

`GET /metrics` liefert die Metriken aller Worker im Prometheus-Format (`GET /{schema}/metrics` die eines Schemas), jeweils
mit dem Label `worker` (`edge`, `schema:iot/v1`):

| Metrik | Labels |
| --- | --- |
| `data_gateway_requests_total` | `transport`, `schema`, `method`, `status`, `credential` |
| `data_gateway_request_duration_seconds` | `transport`, `schema`, `method` |
| `data_gateway_forbidden_total` | `credential`, `permission` |
| `data_gateway_throttled_total` | `schema`, `transport` (Antworten `429` durch `maxConcurrent`) |
| `data_gateway_connections` | `transport` (offene WebSocket-Verbindungen, SSE-Streams, zustandsbehaftete MCP-Sitzungen) |
| `data_gateway_schema_status` | `schema`, `status` |
| `data_gateway_schema_restarts` | `schema` |
| `data_gateway_management_sessions` | `state` (die Sitzungen von `management` und die mit verbundener IDE) |
| `data_gateway_cache_requests` | `schema`, `result` (`hit`, `miss`: der [Cache](Configuration.md#cache), 4.2.0) |
| `data_gateway_cache_invalidations` / `data_gateway_cache_entries` | `schema` |
| `data_gateway_outbox_events` | `schema`, `result` (`delivered`, `failed`: die [Outbox](Changes.md#the-outbox), 4.2.0) |
| `data_gateway_cluster_connected` | `schema` (1: erreicht den [Valkey](Configuration.md#cluster) der Replikas, 4.3.0) |
| `data_gateway_outbox_leader` | `schema` (1: diese Replika stellt die Outbox zu, 4.3.0) |
| `http_request_duration_seconds` | `method`, `route`, `code`, `credential` (die HTTP-Anfragen) |

`metrics.enabled: false` deaktiviert sie.

## Logs {#logs}

Das Gateway schreibt eine Zeile pro Ereignis auf die Standardfehlerausgabe, mit Zeit, Level und, bei einer Anfrage,
`trace=<id>`: der Start, die Transporte, die es bedient, die Warnungen der Konfiguration (ein noch nicht verfügbarer
Abschnitt wird mit einer Warnung ignoriert) und die Zustände der Schemas. `logger.level`: `error`, `warn`, `info`,
`debug`.

Das [Audit](Security.md#audit) der Schreibvorgänge ist noch nicht verfügbar.

## OpenTelemetry {#opentelemetry}

!!! note "Hinweis"
    Das Gateway setzt den Kontext einer W3C-Trace fort (`traceparent`, `traceresponse`, `trace=<id>` in seinen
    Logzeilen), aber der Export der Spans ist noch nicht verfügbar: Dieser Abschnitt beschreibt, wie er funktionieren
    soll.

Um zu sehen, was λORM für eine Abfrage getan hat (ihre Kompilierung, die Verbindungen, jede Anweisung und ihre
Includes, mit ihren Zeiten), fragt man in der Anfrage danach: [`options.trace`](Rest.md#trace). Es braucht keine
`observability`.

Mit dem Abschnitt [`observability`](Configuration.md#observability)
(oder den Variablen `OTEL_*`):

- **Traces:** ein `SERVER`-Span pro HTTP-Anfrage (benannt nach ihrer Routenvorlage, `POST /{schema}/execute`),
  WebSocket-Nachricht und MCP-Aufruf, Kind des `traceparent` des Aufrufers; die Trace setzt sich im Worker des Schemas
  und in den Spans von λORM fort (`lambdaorm.execute`, seine Sätze).
- **Der Akteur:** die Zugangsdaten (und bei `management` die Sitzung, die IDE und die Adresse) erreichen λORM, für
  seine Regeln und Ereignisse; ein von einem Client gesendetes `options.actor` wird ersetzt.
- **Die Metriken von λORM in `/metrics`**, mit den Namen der Kompatibilität OpenTelemetry → Prometheus
  (`db_client_operation_duration_seconds`, `lambdaorm_query_duration_seconds`, …), und
  `http_server_request_duration_seconds` (`http_request_method`, `http_route`, `http_response_status_code`); dieselben
  Namen per OTLP.
- **Das Audit** geht auch als OpenTelemetry-Log-Record, verknüpft mit der Trace seiner Anfrage, und jede Änderung der
  Administration als Ereignis `schema.change` (die [Historie](Admin.md#since-4-1-0)).
